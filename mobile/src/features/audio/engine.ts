/**
 * AudioEngine — the native counterpart of the web's lib/audio/engine.ts, on expo-audio.
 *
 * One long-lived AudioPlayer (created lazily, never released while the app runs) driven by the
 * shared player store. Two modes, exactly like the web:
 *  - chapter: one mp3 per surah + verse/word timings (qurancdn). Word-synced highlighting.
 *  - ayah:    one mp3 per ayah (everyayah.com). Everyayah-only reciters, and the error fallback.
 *
 * The store says *what* should play; the engine reports back *what is playing* and only writes
 * to a store when a value really changes. Position is pushed to UI-thread shared values so
 * progress bars animate at display rate without re-rendering React.
 *
 * Background playback + lock-screen / notification controls: `setAudioModeAsync({
 * shouldPlayInBackground, interruptionMode: 'doNotMix' })` + `setActiveForLockScreen` (required on
 * Android for sustained background playback). The config plugin (app.json) enables the
 * background mode / foreground service.
 */
import { Platform } from 'react-native'
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio'
import * as Network from 'expo-network'
import { Easing, withTiming } from 'react-native-reanimated'
import { useReader } from '@shared/lib/stores/reader'
import { useAppStore } from '@shared/lib/store'
import { audioBridge } from '@shared/lib/audio/bridge'
import { afterAyah, afterRange, shouldAutoNext, sleepFadeVolume, sanitizeGap } from '@shared/lib/audio/playback-logic'
import { useLoopRun } from '@shared/lib/audio/prefs'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { pick, num, type Lang, type Tr } from '@shared/lib/i18n/t'
import { getReciter, everyAyahUrl, type Reciter } from '@shared/lib/audio/reciters'
import { usePlayer, useClock, useSleep, usePlayerPrefs, ayahCount, progress, ayahProgress, type PlayerState } from './store'
import { fetchChapterAudio, prefetchChapterAudio, type ChapterAudio } from './api'
import { toast } from './toast'
import { localChapter, markBroken, reconcile } from '@/features/downloads/manager'
import { useDownloads } from '@/features/downloads/store'
import { dlKey } from '@/features/downloads/model'

const EPS = 30 // ms: an ayah counts as finished slightly before its end timestamp
const TICK_MS = 50
const ARTWORK = 'https://noorquran.io/apple-icon.png'
const lang = () => ((useAppStore.getState().language as Lang) || 'en') as Lang
const tr = (v: Tr) => pick(lang(), v)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const MSG = {
  offline: { en: 'You’re offline — connect to listen, or download surahs to play them offline.', bn: 'আপনি অফলাইনে আছেন — শুনতে ইন্টারনেটে যুক্ত হন, অথবা সূরা ডাউনলোড করে অফলাইনে শুনুন।', ar: 'أنت غير متصل — اتصل للاستماع، أو نزّل السور لتشغيلها دون اتصال.' },
  perAyah: { en: 'Switching to per-ayah audio for a steadier stream', bn: 'আয়াত অনুযায়ী অডিওতে যাচ্ছি', ar: 'التحويل إلى الصوت آية بآية لبثٍّ أكثر ثباتًا' },
  hiccup: { en: 'Audio hiccup — switching to per-ayah audio', bn: 'অডিও লোড হয়নি — আয়াত অনুযায়ী অডিওতে যাচ্ছি', ar: 'تعذّر تحميل الصوت — التحويل إلى الصوت آية بآية' },
  fallback: { en: 'That recitation is unavailable — playing Mishary Alafasy', bn: 'এই তিলাওয়াত পাওয়া যায়নি — মিশারী আলাফাসী চলছে', ar: 'هذه التلاوة غير متاحة — التحويل إلى مشاري العفاسي' },
  failed: { en: 'Could not load audio. Check your connection.', bn: 'অডিও লোড করা যায়নি। ইন্টারনেট সংযোগ দেখুন।', ar: 'تعذّر تحميل الصوت. تحقق من اتصالك.' },
  sleep: { en: 'Sleep timer — recitation stopped', bn: 'স্লিপ টাইমার — তিলাওয়াত থেমেছে', ar: 'مؤقّت النوم — توقفت التلاوة' },
} satisfies Record<string, Tr>

async function isOffline() {
  if (Platform.OS === 'web') return typeof navigator !== 'undefined' && navigator.onLine === false
  try {
    const s = await Network.getNetworkStateAsync()
    return s.isConnected === false
  } catch {
    return false
  }
}

class AudioEngine {
  private player: AudioPlayer | null = null
  private mode: 'chapter' | 'ayah' = 'chapter'
  private ch: ChapterAudio | null = null
  /** the current chapter plays from a downloaded file */
  private local = false
  /** finishQueue is choosing the next surah (async) */
  private advancing = false
  private loaded: { surah: number; reciter: number } | null = null
  private loading = false
  private token = 0
  private reportedKey: string | null = null
  private ayahNo = 1
  private repeatLeft = 1
  /** 1-based pass over the A–B range while looping */
  private pass = 1
  private gapTimer: ReturnType<typeof setTimeout> | null = null
  private gapAction: (() => void) | null = null
  private finished = false
  private lastWord: number | null = null
  private lastClock = 0
  private lastFraction = -1
  private wasPlaying = false
  private internalPauseUntil = 0
  private seekingUntil = 0
  private seekTarget = 0
  private lastError: string | null = null
  private endedAt = 0
  private lockActive = false
  private iv: ReturnType<typeof setInterval> | null = null
  private ayahOnly = new Set<string>()
  private altReciter = new Set<string>()
  private modeSet = false

  constructor() {
    reconcile()
    usePlayer.subscribe((s, p) => this.onPlayer(s, p))
    useReader.subscribe((s, p) => {
      if (s.playbackRate !== p.playbackRate) this.applyRate()
      if (s.repeatAyah !== p.repeatAyah) this.repeatLeft = Math.max(1, s.repeatAyah)
      if (s.reciterId !== p.reciterId) this.onReciterChange()
    })
    usePlayerPrefs.subscribe((s, p) => {
      if (s.loopCount !== p.loopCount) this.resetPass()
    })
    useAppStore.subscribe((s, p) => {
      if (s.language !== p.language) this.updateMetadata()
    })
    setInterval(() => this.sleepTick(), 1000)
    audioBridge.seekFraction = (f) => this.seekFraction(f)
  }

  /* ------------------------------------------------------------ player */

  private ensure(): AudioPlayer {
    if (!this.modeSet) {
      this.modeSet = true
      setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {})
    }
    if (!this.player) {
      this.player = createAudioPlayer(null, { updateInterval: 100 })
      this.player.addListener('playbackStatusUpdate', (st) => this.onStatus(st))
    }
    return this.player
  }

  /* ------------------------------------------------------------ store → engine */

  private onPlayer(s: PlayerState, p: PlayerState) {
    if (s.status === 'idle' && p.status !== 'idle') return this.teardown()
    if (!s.queue) return
    if (s.loop !== p.loop) this.resetPass()
    if (s.queue !== p.queue || s.seekNonce !== p.seekNonce) {
      this.finished = false
      this.cancelGap()
      this.resetPass()
      void this.sync(s.seekNonce !== p.seekNonce)
      return
    }
    if (s.currentKey !== p.currentKey && s.currentKey !== this.reportedKey) {
      void this.sync(false)
      return
    }
    if (s.status !== p.status && this.loaded && !this.loading) {
      if (s.status === 'playing') {
        if (this.gapAction) this.runGap() // resumed during the pause between repeats → go straight on
        else if (this.finished) {
          this.finished = false
          this.resetPass()
          this.seekToKey(`${s.queue.surah}:${s.queue.from}`)
        } else if (!this.player?.playing) this.play()
      } else if (s.status === 'paused') {
        if (this.player?.playing) this.safePause()
      }
    }
  }

  private async sync(force: boolean) {
    const s = usePlayer.getState()
    const q = s.queue
    if (!q || !s.currentKey) return
    const rid = useReader.getState().reciterId
    const stale = !this.loaded || this.loaded.surah !== q.surah || this.loaded.reciter !== rid
    if (!stale) {
      if (force || s.currentKey !== this.reportedKey) this.seekToKey(s.currentKey)
      return
    }
    const token = ++this.token
    const ok = await this.load(q.surah, rid, token)
    if (!ok || token !== this.token) return
    const now = usePlayer.getState()
    this.seekToKey(now.currentKey ?? `${q.surah}:${q.from}`)
  }

  private onReciterChange() {
    const s = usePlayer.getState()
    if (!s.queue || !s.currentKey) return
    this.loaded = null
    if (s.status !== 'paused') usePlayer.getState()._set({ status: 'loading' })
    void this.sync(false)
  }

  /** a new range / explicit seek / loop change starts counting passes from one again */
  // does NOT cancel a pending gap: a loop / loop-count change mid-pause must still resume playback.
  // Queue changes, seeks and teardown cancel the gap themselves before reloading.
  private resetPass() {
    this.pass = 1
    if (useLoopRun.getState().pass !== 1) useLoopRun.getState().set(1)
  }

  /** run `action` now, or after the user's pause gap (0–5 s of silence between repeats) */
  private replay(action: () => void) {
    const ms = sanitizeGap(usePlayerPrefs.getState().gapSec) * 1000
    if (!ms) return action()
    this.cancelGap()
    this.safePause()
    this.gapAction = action
    this.gapTimer = setTimeout(() => {
      this.gapTimer = null
      const st = usePlayer.getState().status
      if (st === 'playing' || st === 'loading') this.runGap()
    }, ms)
  }
  private runGap() {
    if (this.gapTimer) clearTimeout(this.gapTimer)
    this.gapTimer = null
    const a = this.gapAction
    this.gapAction = null
    a?.()
  }
  private cancelGap() {
    if (this.gapTimer) clearTimeout(this.gapTimer)
    this.gapTimer = null
    this.gapAction = null
  }

  private teardown() {
    this.cancelGap()
    this.resetPass()
    this.token++
    this.stopTicker()
    const pl = this.player
    if (pl) {
      this.safePause()
      try {
        if (this.lockActive) pl.setActiveForLockScreen(false)
      } catch {}
      try {
        pl.replace(null)
      } catch {}
      pl.volume = 1
    }
    this.lockActive = false
    this.loaded = null
    this.ch = null
    this.local = false
    this.loading = false
    this.reportedKey = null
    this.lastWord = null
    this.finished = false
    this.wasPlaying = false
    progress.value = 0
    ayahProgress.value = 0
    useClock.getState().set({ fraction: 0, ayahFraction: 0, time: 0, duration: 0, ticks: [], buffering: false })
    useSleep.getState().set(null)
  }

  /* ------------------------------------------------------------ loading */

  private applyRate() {
    const r = useReader.getState().playbackRate || 1
    const pl = this.player
    if (!pl) return
    try {
      if (Math.abs(pl.playbackRate - r) > 0.001) pl.setPlaybackRate(r)
    } catch {}
  }

  private setSource(url: string) {
    const pl = this.ensure()
    this.lastError = null
    this.internalPauseUntil = Date.now() + 1500 // the swap itself pauses the player
    pl.replace({ uri: url })
  }

  private async load(surah: number, rid: number, token: number): Promise<boolean> {
    const r = getReciter(rid)
    const clock = useClock.getState()
    clock.set({ buffering: true, fraction: 0, ayahFraction: 0, time: 0 })
    progress.value = 0
    this.loaded = null
    this.loading = true
    if (this.player?.playing) this.safePause()
    const count = ayahCount(surah)

    const start = async (ch: ChapterAudio, local: boolean) => {
      this.ch = ch
      this.local = local
      this.mode = 'chapter'
      this.setSource(ch.url)
      const ready = await this.whenReady(token)
      if (!ready || token !== this.token) return false
      this.loaded = { surah, reciter: rid }
      this.loading = false
      this.applyRate()
      clock.set({ mode: 'chapter', duration: ch.duration / 1000, ticks: ch.timings.map((t) => t.from / ch.duration), buffering: false })
      prefetchChapterAudio(rid, surah + 1)
      return true
    }
    this.local = false

    // a downloaded surah plays from disk — offline, instantly, no toast
    if (r.chapter) {
      const local = await localChapter(rid, surah)
      if (token !== this.token) return false
      if (local) {
        try {
          return await start(local, true)
        } catch {
          if (token !== this.token) return false
          markBroken(rid, surah) // unreadable file: forget it and stream instead
          this.local = false
        }
      }
    }

    if (r.chapter && !this.ayahOnly.has(`${rid}:${surah}`)) {
      try {
        const ch = await fetchChapterAudio(rid, surah)
        if (token !== this.token) return false
        return await start(ch, false)
      } catch {
        if (token !== this.token) return false
        if (await isOffline()) {
          toast(tr(MSG.offline), { kind: 'error', icon: 'globe' })
          this.loading = false
          clock.set({ buffering: false })
          usePlayer.getState()._set({ status: 'paused' })
          return false
        }
        this.ayahOnly.add(`${rid}:${surah}`)
        toast(tr(MSG.perAyah))
      }
    }
    // per-ayah mode
    this.mode = 'ayah'
    this.ch = null
    this.local = false
    this.ensure()
    this.loaded = { surah, reciter: rid }
    this.loading = false
    clock.set({ mode: 'ayah', duration: 0, ticks: Array.from({ length: count }, (_, i) => i / count), buffering: false })
    return true
  }

  /** resolves true once the current source can play; throws on error/timeout */
  private async whenReady(token: number) {
    const start = Date.now()
    while (token === this.token) {
      const pl = this.player
      if (pl?.isLoaded) return true
      if (this.lastError) throw new Error(this.lastError)
      if (Date.now() - start > 20000) throw new Error('timeout')
      await sleep(60)
    }
    return false
  }

  private reciter(): Reciter {
    const rid = useReader.getState().reciterId
    const surah = this.loaded?.surah ?? 1
    return this.altReciter.has(`${rid}:${surah}`) ? getReciter(7) : getReciter(rid)
  }

  /* ------------------------------------------------------------ seeking / ayah changes */

  private report(key: string, word: number | null = null) {
    const changed = this.reportedKey !== key
    this.reportedKey = key
    const st = usePlayer.getState()
    if (st.currentKey !== key || st.currentWord !== word) st._set({ currentKey: key, currentWord: word })
    this.lastWord = word
    if (changed) this.updateMetadata()
  }

  private seekTo(sec: number) {
    const pl = this.player
    if (!pl) return
    this.seekTarget = sec * 1000
    this.seekingUntil = Date.now() + 1500
    pl.seekTo(sec)
      .then(() => {
        this.seekingUntil = Date.now() + 120
      })
      .catch(() => {
        this.seekingUntil = 0
      })
  }

  private seekToKey(key: string) {
    const q = usePlayer.getState().queue
    if (!q || !this.loaded) return
    const n = Math.max(1, Math.min(Number(key.split(':')[1]) || 1, ayahCount(q.surah)))
    this.cancelGap()
    this.ayahNo = n
    this.repeatLeft = Math.max(1, useReader.getState().repeatAyah)
    this.finished = false
    if (this.player) this.player.volume = this.sleepVolume()
    if (this.mode === 'chapter' && this.ch) {
      const t = this.ch.timings[n - 1] ?? this.ch.timings[0]
      this.seekTo(t.from / 1000)
    } else {
      this.loadAyahSrc(n)
    }
    this.report(`${q.surah}:${n}`)
    this.tick(true)
    if (usePlayer.getState().status !== 'paused') this.play()
  }

  private loadAyahSrc(n: number) {
    const q = usePlayer.getState().queue
    if (!q) return
    this.setSource(everyAyahUrl(this.reciter(), q.surah, n))
  }

  seekFraction(f: number) {
    const st = usePlayer.getState()
    const q = st.queue
    if (!q || !this.loaded) return
    const count = ayahCount(q.surah)
    let n: number
    if (this.mode === 'chapter' && this.ch) {
      const t = f * this.ch.duration
      n = this.findIdx(t) + 1
      this.seekTo(t / 1000)
    } else {
      n = Math.min(count, Math.floor(f * count) + 1)
    }
    if (n < q.from || n > Math.min(q.to, count)) {
      st._set({ queue: { surah: q.surah, from: Math.min(q.from, n), to: Math.max(q.to, n) } })
    }
    this.cancelGap()
    this.ayahNo = n
    if (this.mode === 'ayah') this.loadAyahSrc(n)
    this.repeatLeft = Math.max(1, useReader.getState().repeatAyah)
    this.finished = false
    progress.value = f
    this.report(`${q.surah}:${n}`)
    this.tick(true)
    if (st.status === 'playing' || st.status === 'loading') this.play()
  }

  private play() {
    const pl = this.ensure()
    if (pl.volume < 1 && !useSleep.getState().endsAt) pl.volume = 1
    this.applyRate()
    try {
      pl.play()
    } catch {
      void this.onAudioError()
      return
    }
    this.activateLockScreen()
    this.startTicker()
  }

  private safePause() {
    this.internalPauseUntil = Date.now() + 600
    try {
      this.player?.pause()
    } catch {}
  }

  /* ------------------------------------------------------------ lock screen */

  private meta() {
    const q = usePlayer.getState().queue
    const c = chapters[(q?.surah ?? 1) - 1]
    const l = lang()
    const name = l === 'ar' ? c.nameArabic : l === 'bn' ? surahNamesBn[c.id - 1] || c.nameSimple : c.nameSimple
    const r = getReciter(useReader.getState().reciterId)
    return {
      title: `${name} · ${tr({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} ${num(l, this.ayahNo)}`,
      artist: l === 'ar' ? r.ar : r.name,
      albumTitle: `Noor Quran — ${c.nameArabic}`,
      artworkUrl: ARTWORK,
    }
  }

  private activateLockScreen() {
    const pl = this.player
    if (!pl || this.lockActive || !usePlayer.getState().queue) return
    try {
      pl.setActiveForLockScreen(true, this.meta(), { showSeekForward: true, showSeekBackward: true })
      this.lockActive = true
    } catch {}
  }

  private updateMetadata() {
    if (!this.lockActive || !this.player) return
    try {
      this.player.updateLockScreenMetadata(this.meta())
    } catch {}
  }

  /* ------------------------------------------------------------ status from expo-audio */

  private onStatus(st: AudioStatus) {
    if (st.error && st.error !== this.lastError) {
      this.lastError = st.error
      if (!this.loading) void this.onAudioError()
      return
    }
    const clock = useClock.getState()
    const buffering = !!st.isBuffering && !this.loading
    if (clock.buffering !== buffering && usePlayer.getState().status !== 'paused') clock.set({ buffering })

    if (st.playing && !this.wasPlaying) {
      const ps = usePlayer.getState()
      if (ps.queue && ps.status !== 'playing') ps._set({ status: 'playing' })
      this.startTicker()
    } else if (!st.playing && this.wasPlaying) {
      this.stopTicker()
      const external = Date.now() > this.internalPauseUntil && !st.didJustFinish && !this.loading && !st.isBuffering && Date.now() - this.endedAt > 800
      // paused from the lock screen, headphones unplugged, a call…
      if (external && usePlayer.getState().status === 'playing') usePlayer.getState()._set({ status: 'paused' })
    }
    this.wasPlaying = st.playing
    if (st.didJustFinish) {
      if (Date.now() - this.endedAt < 250) return
      this.endedAt = Date.now()
      this.onEnded()
      return
    }
    this.tick()
  }

  /* ------------------------------------------------------------ ticking */

  private startTicker() {
    if (this.iv) return
    this.iv = setInterval(() => this.tick(), TICK_MS)
  }
  private stopTicker() {
    if (this.iv) clearInterval(this.iv)
    this.iv = null
  }

  private findIdx(t: number) {
    const tm = this.ch!.timings
    let lo = 0
    let hi = tm.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (tm[mid].from <= t) lo = mid
      else hi = mid - 1
    }
    return lo
  }

  private tick(force = false) {
    const st = usePlayer.getState()
    const q = st.queue
    const pl = this.player
    if (!q || !this.loaded || this.loading || !pl) return
    const count = ayahCount(q.surah)
    const endN = Math.min(q.to, count)
    const playing = pl.playing
    const seeking = Date.now() < this.seekingUntil
    let ayahFraction = 0
    let fraction = 0
    let time = 0

    if (this.mode === 'chapter' && this.ch) {
      const tm = this.ch.timings
      const t = seeking ? this.seekTarget : pl.currentTime * 1000
      time = t / 1000
      let cur = tm[this.ayahNo - 1]
      if (!cur) return
      // while a repeat waits out its pause gap the player may still report playing for a tick: don't count it twice
      if (playing && !seeking && !this.gapAction) {
        const rate = useReader.getState().playbackRate || 1
        // look ahead by one status interval so repeats/stops don't bleed into the next ayah
        const look = EPS + 70 * rate
        if (t >= cur.to - look && t < cur.to + 600 && (this.repeatLeft > 1 || this.ayahNo >= endN)) {
          const d = afterAyah({ ayah: this.ayahNo, from: q.from, to: q.to, count, repeatLeft: this.repeatLeft })
          if (d.type === 'repeat') {
            this.repeatLeft = d.repeatLeft
            const from = cur.from / 1000
            this.replay(() => {
              this.seekTo(from)
              this.setWord(null)
              this.play()
            })
            return
          }
          return this.finishQueue()
        }
        if (t >= cur.to - EPS && t < cur.to + 600) {
          this.ayahNo++
          this.repeatLeft = Math.max(1, useReader.getState().repeatAyah)
          cur = tm[this.ayahNo - 1] ?? cur
          this.report(`${q.surah}:${this.ayahNo}`)
        } else if (t < cur.from - 250 || t >= cur.to + 600) {
          // playhead moved elsewhere (lock-screen seek, OS hiccup) → resync
          const i = this.findIdx(t)
          if (i + 1 > endN) return this.finishQueue()
          this.ayahNo = i + 1
          this.repeatLeft = Math.max(1, useReader.getState().repeatAyah)
          cur = tm[i]
          this.report(`${q.surah}:${this.ayahNo}`)
        }
      }
      let w: number | null = null
      for (let i = 0; i < cur.words.length; i++) {
        if (cur.words[i][1] <= t) w = cur.words[i][0]
        else break
      }
      if (t < cur.from - 150) w = null
      this.setWord(w)
      ayahFraction = Math.max(0, Math.min(1, (t - cur.from) / Math.max(1, cur.to - cur.from)))
      fraction = Math.max(0, Math.min(1, t / this.ch.duration))
    } else {
      const d = pl.duration
      time = pl.currentTime
      ayahFraction = isFinite(d) && d > 0 ? Math.min(1, pl.currentTime / d) : 0
      fraction = (this.ayahNo - 1 + ayahFraction) / count
    }

    // UI-thread mirrors: glide linearly to the new value over one tick → 60/120 fps bars
    if (force || Math.abs(fraction - this.lastFraction) > 0.00005) {
      const anim = playing && !force && !seeking && Math.abs(fraction - this.lastFraction) < 0.02
      progress.value = anim ? withTiming(fraction, { duration: TICK_MS + 30, easing: Easing.linear }) : fraction
      ayahProgress.value = anim ? withTiming(ayahFraction, { duration: TICK_MS + 30, easing: Easing.linear }) : ayahFraction
      this.lastFraction = fraction
    }
    const now = Date.now()
    if (force || now - this.lastClock > 250) {
      this.lastClock = now
      const c = useClock.getState()
      if (force || Math.abs(c.fraction - fraction) > 0.0005 || Math.abs(c.ayahFraction - ayahFraction) > 0.003 || Math.floor(c.time) !== Math.floor(time)) {
        c.set({ fraction, ayahFraction, time })
      }
    }
  }

  private setWord(w: number | null) {
    if (w === this.lastWord) return
    this.lastWord = w
    usePlayer.getState()._set({ currentWord: w })
  }

  /* ------------------------------------------------------------ end of ayah / queue */

  private onEnded() {
    if (this.mode === 'chapter') return this.finishQueue()
    const q = usePlayer.getState().queue
    if (!q || this.loading) return
    const d = afterAyah({ ayah: this.ayahNo, from: q.from, to: q.to, count: ayahCount(q.surah), repeatLeft: this.repeatLeft })
    if (d.type === 'repeat') {
      this.repeatLeft = d.repeatLeft
      this.replay(() => {
        this.seekTo(0)
        this.play()
      })
      return
    }
    if (d.type === 'range-end') return this.finishQueue()
    this.ayahNo = d.ayah
    this.repeatLeft = Math.max(1, useReader.getState().repeatAyah)
    this.loadAyahSrc(this.ayahNo)
    this.report(`${q.surah}:${this.ayahNo}`)
    this.play()
  }

  private finishQueue() {
    const st = usePlayer.getState()
    const q = st.queue
    if (!q) return
    if (this.gapAction) return // a repeat is already waiting out its pause
    const sl = useSleep.getState()
    if (sl.mode === 'end') {
      sl.set(null)
      this.endPlayback()
      toast(tr(MSG.sleep), { icon: 'moon' })
      return
    }
    if (st.loop) {
      const r = afterRange({ loop: true, loopCount: usePlayerPrefs.getState().loopCount, pass: this.pass })
      if (r.type === 'loop') {
        this.pass = r.pass
        useLoopRun.getState().set(r.pass)
        this.replay(() => this.seekToKey(`${q.surah}:${q.from}`))
        return
      }
      // the requested number of passes is done — stop (no auto-next out of a range drill)
      this.endPlayback()
      return
    }
    if (shouldAutoNext({ autoNext: usePlayerPrefs.getState().autoNext, loop: st.loop, surah: q.surah, to: q.to, count: ayahCount(q.surah) })) {
      const rid = useReader.getState().reciterId
      if (useDownloads.getState().items[dlKey(rid, q.surah + 1)]) {
        usePlayer.getState().playSurah(q.surah + 1, 1)
        return
      }
      // hold here (no status change) while we check the connection
      this.safePause()
      this.stopTicker()
      if (this.advancing) return
      this.advancing = true
      void this.nextSurah(q.surah).then((next) => {
        this.advancing = false
        const now = usePlayer.getState()
        if (now.queue !== q) return // the user started something else meanwhile
        if (next) now.playSurah(next, 1)
        else this.endPlayback()
      })
      return
    }
    this.endPlayback()
  }

  /** the surah auto-play continues into: the next one, or offline the next *downloaded* one */
  private async nextSurah(surah: number): Promise<number | null> {
    const rid = useReader.getState().reciterId
    const items = useDownloads.getState().items
    if (items[dlKey(rid, surah + 1)] || !(await isOffline())) return surah + 1
    for (let s = surah + 2; s <= 114; s++) if (items[dlKey(rid, s)]) return s
    return null
  }

  private endPlayback() {
    this.finished = true
    this.safePause()
    this.setWord(null)
    this.stopTicker()
    usePlayer.getState()._set({ status: 'paused', currentWord: null })
    useClock.getState().set({ ayahFraction: 1 })
  }

  private async onAudioError() {
    const pl = this.player
    if (this.loading || !pl) return
    const st = usePlayer.getState()
    const q = st.queue
    if (!q || !this.loaded) return
    const rid = this.loaded.reciter
    const k = `${rid}:${q.surah}`
    const key = st.currentKey ?? `${q.surah}:${q.from}`
    if (this.mode === 'chapter' && this.local) {
      // the downloaded file failed mid-play: drop it and reload (streams when online)
      markBroken(rid, q.surah)
      this.local = false
      this.loaded = null
      usePlayer.getState()._set({ status: 'loading' })
      const token = ++this.token
      if (await this.load(q.surah, rid, token)) this.seekToKey(key)
      return
    }
    if (await isOffline()) {
      toast(tr(MSG.offline), { kind: 'error', icon: 'globe' })
      this.stopTicker()
      usePlayer.getState()._set({ status: 'error' })
      this.loaded = null
      return
    }
    if (this.mode === 'chapter') {
      toast(tr(MSG.hiccup))
      this.ayahOnly.add(k)
      this.loaded = null
      usePlayer.getState()._set({ status: 'loading' })
      const token = ++this.token
      if (await this.load(q.surah, rid, token)) this.seekToKey(key)
      return
    }
    if (!this.altReciter.has(k) && getReciter(rid).folder !== 'Alafasy_128kbps') {
      toast(tr(MSG.fallback))
      this.altReciter.add(k)
      this.loadAyahSrc(this.ayahNo)
      this.play()
      return
    }
    toast(tr(MSG.failed), { kind: 'error' })
    this.stopTicker()
    this.loaded = null
    usePlayer.getState()._set({ status: 'error' })
    useClock.getState().set({ buffering: false })
  }

  /* ------------------------------------------------------------ sleep timer */

  private sleepVolume() {
    const { endsAt } = useSleep.getState()
    return sleepFadeVolume(endsAt ? endsAt - Date.now() : null)
  }

  private sleepTick() {
    const pl = this.player
    if (!pl) return
    const sl = useSleep.getState()
    if (!sl.endsAt) {
      if (pl.volume < 1 && sl.mode === null) pl.volume = 1
      return
    }
    const left = sl.endsAt - Date.now()
    if (left <= 0) {
      sl.set(null)
      this.cancelGap()
      this.safePause()
      pl.volume = 1
      if (usePlayer.getState().queue) usePlayer.getState()._set({ status: 'paused' })
      toast(tr(MSG.sleep), { icon: 'moon' })
    } else if (pl.playing) {
      pl.volume = this.sleepVolume()
    }
  }
}

let engine: AudioEngine | null = null
/** Start the engine once (idempotent). Mounted by the tab layout and every audio screen. */
export function ensureAudioEngine() {
  engine ??= new AudioEngine()
  return engine
}
