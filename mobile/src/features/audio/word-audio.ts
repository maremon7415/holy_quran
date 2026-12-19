/** Single-word recitation (word-by-word taps). One shared player so taps never overlap. */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio'
import { wordAudioUrl } from '@shared/lib/reader/quran-api'
import { usePlayer } from './store'

let p: AudioPlayer | null = null

export function playWord(path: string | null | undefined) {
  if (!path) return
  try {
    // never talk over the reciter
    const st = usePlayer.getState()
    if (st.status === 'playing') st.pause()
    p ??= createAudioPlayer(null)
    p.replace({ uri: wordAudioUrl(path) })
    p.play()
  } catch {}
}
