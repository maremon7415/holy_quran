/** What Siri / Shortcuts can resolve: the 114 surahs (spoken names in three languages) and the next prayers. */
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { siriPrayerCatalog } from './model'
import { prayerInput } from './snapshot'

export function surahCatalog() {
  return chapters.map((ch) => {
    const synonyms = [ch.nameArabic, surahNamesBn[ch.id - 1], ch.meaning, ch.nameBn, `Surah ${ch.nameSimple}`, ch.slug.replace(/-/g, ' '), `Surah ${ch.id}`]
      .filter((s): s is string => !!s && s.trim().length > 0)
      .filter((s, i, all) => all.indexOf(s) === i && s !== ch.nameSimple)
    return { id: String(ch.id), title: ch.nameSimple, subtitle: `${ch.id} · ${ch.meaning}`, synonyms }
  })
}

export function prayerCatalog(now = Date.now()) {
  const input = prayerInput(now)
  return input ? siriPrayerCatalog(input.days, input.tz, input.lang, now, input.city) : []
}
