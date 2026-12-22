'use client'
/** Soft paper rustle, synthesised (filtered noise with two swells). No audio file; only used when the reader turns it on. */
let ctx: AudioContext | null = null
export function pageSound() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const len = 0.42
    const n = Math.floor(ctx.sampleRate * len)
    const buf = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = buf.getChannelData(0)
    let grain = 1
    for (let i = 0; i < n; i++) {
      const t = i / n
      if (i % 220 === 0) grain = 0.55 + Math.random() * 0.45
      const swell = Math.sin(Math.PI * Math.min(1, t * 1.7)) ** 2 * 0.7 + Math.max(0, Math.sin(Math.PI * (t * 2 - 1))) ** 3 * 0.5
      d[i] = (Math.random() * 2 - 1) * swell * grain
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.6
    band.frequency.setValueAtTime(1500, ctx.currentTime)
    band.frequency.linearRampToValueAtTime(3400, ctx.currentTime + len)
    const gain = ctx.createGain()
    gain.gain.value = 0.11
    src.connect(band).connect(gain).connect(ctx.destination)
    src.start()
  } catch {}
}
