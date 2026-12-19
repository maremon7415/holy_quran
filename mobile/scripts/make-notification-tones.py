#!/usr/bin/env python3
"""
Synthesises Noor Quran's two notification tones from scratch (no samples, no recordings):

  noor_azan  ~20 s  a call-like melodic line in maqam Hijaz on D, played by a soft additive
                    "ney" voice over a quiet D/A drone, opened and closed by a bell strike
  noor_chime ~4 s   two soft bell strikes (A5 → D5)

Everything is generated from sine partials with envelopes, a gentle vibrato and a synthetic
reverb (exponentially decaying noise impulse response), so the result is original and
royalty-free. Output: 44.1 kHz mono 16-bit WAV masters in a temp dir, converted by ffmpeg to
  assets/sounds/<name>.caf          (iOS, IMA4)
  assets/sounds/<name>_android.mp3  (Android, res/raw — different base name so the two
                                     platforms' copies never collide in res/raw)

Usage (from mobile/):  python3 scripts/make-notification-tones.py
Requires numpy and ffmpeg. Deterministic (fixed RNG seed).
"""
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(786)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')

D4 = 293.66
# maqam Hijaz on D (12-TET approximations): D Eb F# G A Bb C D
SEMI = {'D4': 0, 'Eb4': 1, 'F#4': 4, 'G4': 5, 'A4': 7, 'Bb4': 8, 'C5': 10, 'D5': 12, 'A3': -5, 'D3': -12}


def hz(name):
    return D4 * 2 ** (SEMI[name] / 12)


def env_adsr(n, a, r):
    """attack / release in seconds, flat sustain in between (raised-cosine edges)"""
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    na, nr = min(na, n // 2), min(nr, n // 2)
    if na:
        e[:na] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    if nr:
        e[-nr:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nr))
    return e


def ney(notes, gain=0.32):
    """legato additive voice: notes = [(name, seconds, glide_to_next_seconds)]"""
    total = sum(d for _, d, _ in notes)
    n = int(total * SR)
    f = np.zeros(n)
    i = 0
    for k, (name, dur, glide) in enumerate(notes):
        m = int(dur * SR)
        f[i:i + m] = hz(name)
        g = int(glide * SR)
        if g and k + 1 < len(notes):
            f[i + m - g:i + m] = np.linspace(hz(name), hz(notes[k + 1][0]), g)
        i += m
    t = np.arange(n) / SR
    vib = 1 + 0.0042 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / 0.6, 0, 1)
    phase = 2 * np.pi * np.cumsum(f * vib) / SR
    y = np.sin(phase) + 0.34 * np.sin(2 * phase + 0.3) + 0.14 * np.sin(3 * phase + 1.1) + 0.05 * np.sin(4 * phase + 2.0)
    # breath: band-limited noise riding the amplitude
    breath = np.convolve(rng.standard_normal(n), np.hanning(64) / 32, mode='same') * 0.035
    y = y + breath * np.sin(phase) ** 2
    # phrase-level swell
    y *= env_adsr(n, 0.12, 0.9) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t))
    return y * gain


def bell(freq, dur, gain=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    # inharmonic bell partials (ratio, amplitude, decay seconds)
    parts = [(0.5, 0.35, 3.2), (1.0, 1.0, 2.6), (1.19, 0.42, 1.8), (1.56, 0.3, 1.3), (2.0, 0.45, 1.5), (2.74, 0.22, 0.9), (3.76, 0.12, 0.55), (5.4, 0.06, 0.3)]
    y = np.zeros(n)
    for r, a, d in parts:
        y += a * np.sin(2 * np.pi * freq * r * t + rng.uniform(0, np.pi)) * np.exp(-t / d)
    y *= np.clip(t / 0.004, 0, 1)  # 4 ms strike
    return y * gain / 2.2


def drone(dur, gain=0.07):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * hz('D3') * t) + 0.6 * np.sin(2 * np.pi * hz('A3') * t) + 0.25 * np.sin(2 * np.pi * hz('D4') * t + 0.7)
    y *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.07 * t)
    return y * env_adsr(n, 2.0, 3.0) * gain


def reverb(x, seconds=2.4, wet=0.28):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / (seconds / 6.9))
    ir = np.convolve(ir, np.hanning(24) / 12, mode='same')  # darken
    ir /= np.sqrt(np.sum(ir ** 2))
    pad = len(x) + n
    size = 1 << (pad - 1).bit_length()
    w = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[:pad]
    out = np.concatenate([x, np.zeros(n)]) * (1 - wet) + w * wet
    return out


def place(buf, y, at):
    i = int(at * SR)
    end = min(len(buf), i + len(y))
    buf[i:end] += y[:end - i]


def master(y, seconds):
    y = y[:int(seconds * SR)]
    y = y * env_adsr(len(y), 0.005, 1.2)
    y = np.tanh(1.2 * y) / np.tanh(1.2)  # soft limiter
    return y / np.max(np.abs(y)) * 0.89  # ≈ -1 dBFS


def azan():
    total = 20.0
    buf = np.zeros(int((total + 3) * SR))
    place(buf, drone(total), 0.0)
    place(buf, bell(hz('D5'), 4.0, 0.55), 0.0)
    phrase1 = [('A4', 1.4, 0.18), ('Bb4', 0.45, 0.12), ('A4', 0.9, 0.15), ('G4', 0.55, 0.1), ('F#4', 1.3, 0.14), ('G4', 0.45, 0.1), ('F#4', 0.5, 0.12), ('Eb4', 0.6, 0.14), ('D4', 2.2, 0.0)]
    place(buf, ney(phrase1), 0.9)
    phrase2 = [('D4', 0.6, 0.12), ('F#4', 0.6, 0.12), ('A4', 0.7, 0.2), ('D5', 1.6, 0.18), ('C5', 0.45, 0.1), ('Bb4', 0.5, 0.12), ('A4', 2.6, 0.0)]
    place(buf, ney(phrase2, 0.29), 10.2)
    place(buf, bell(hz('A4'), 5.0, 0.32), 17.1)
    return master(reverb(buf), total)


def chime():
    total = 4.2
    buf = np.zeros(int((total + 1) * SR))
    place(buf, bell(hz('A4') * 2, 3.6, 0.6), 0.0)
    place(buf, bell(hz('D5'), 3.8, 0.55), 0.42)
    return master(reverb(buf, 1.8, 0.24), total)


def write_wav(path, y):
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *args], check=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, fn in (('noor_azan', azan), ('noor_chime', chime)):
            wav = os.path.join(tmp, f'{name}.wav')
            write_wav(wav, fn())
            ffmpeg('-i', wav, '-c:a', 'adpcm_ima_qt', '-f', 'caf', os.path.join(OUT, f'{name}.caf'))
            ffmpeg('-i', wav, '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-ac', '1', os.path.join(OUT, f'{name}_android.mp3'))
            print('wrote', name)


if __name__ == '__main__':
    main()
