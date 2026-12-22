/** Reading a source ref (`q:2:255`, `bukhari:8`) into something a page can label and link. Pure. */
import { guideHadith } from '../../data/guide/hadith'
import type { Ref } from '../../data/guide/types'
import { COLLECTIONS, type CollectionSlug } from '../hadith/collections'

export type GuideRef =
  | { kind: 'quran'; ref: string; surah: number; from: number; to: number }
  | { kind: 'hadith'; collection: CollectionSlug; number: number; name: { en: string; bn: string; ar: string }; grade?: 'sahih' | 'hasan'; disputed: boolean }

const registry = new Map(guideHadith.map((h) => [h.id, h]))
const known = new Set<string>(COLLECTIONS.map((c) => c.slug))

/** Short names for the source chips ("Bukhari 8"); the full title stays in the hadith library. */
const CHIP: Record<string, { en: string; bn: string; ar: string }> = {
  bukhari: { en: 'Bukhari', bn: 'বুখারী', ar: 'البخاري' },
  muslim: { en: 'Muslim', bn: 'মুসলিম', ar: 'مسلم' },
  abudawud: { en: 'Abu Dawud', bn: 'আবু দাউদ', ar: 'أبو داود' },
  tirmidhi: { en: 'Tirmidhi', bn: 'তিরমিযী', ar: 'الترمذي' },
  nasai: { en: 'Nasa’i', bn: 'নাসাঈ', ar: 'النسائي' },
  ibnmajah: { en: 'Ibn Majah', bn: 'ইবনে মাজাহ', ar: 'ابن ماجه' },
  malik: { en: 'Muwatta Malik', bn: 'মুয়াত্তা মালিক', ar: 'الموطأ' },
}

export function parseGuideRef(ref: Ref): GuideRef | null {
  const q = /^q:(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(ref)
  if (q) return { kind: 'quran', ref: ref.slice(2), surah: +q[1], from: +q[2], to: +(q[3] ?? q[2]) }
  const h = /^([a-z]+):(\d+)$/.exec(ref)
  if (!h || !known.has(h[1]) || !CHIP[h[1]]) return null
  const meta = registry.get(ref)
  return { kind: 'hadith', collection: h[1] as CollectionSlug, number: +h[2], name: CHIP[h[1]], grade: meta?.grade, disputed: !!meta?.disputed }
}
