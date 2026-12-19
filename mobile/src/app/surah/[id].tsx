import { useLocalSearchParams } from 'expo-router'
import { resolveChapterId } from '@shared/lib/quran/chapters'
import { ReaderScreen } from '@/screens/reader'

/** /surah/2?ayah=255 — also accepts a slug (/surah/al-baqarah) like the website. */
export default function SurahRoute() {
  const { id, ayah } = useLocalSearchParams<{ id: string; ayah?: string }>()
  const s = /^\d+$/.test(id ?? '') ? Number(id) : (resolveChapterId(String(id ?? '')) ?? 0)
  const a = ayah && /^\d+$/.test(ayah) ? Number(ayah) : undefined
  return <ReaderScreen key={`${s}:${a ?? ''}`} surah={s} ayah={a} />
}
