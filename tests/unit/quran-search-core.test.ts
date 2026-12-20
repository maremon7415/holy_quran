import { describe, it, expect } from 'vitest'
import { normalizeArabic, normalizeBangla, normalizeLatin, toAsciiDigits, detectScript } from '@/lib/quran/normalize'
import { editDistance, highlightSegments, matchSurahNames, matchTopics, parseSearchIntents, pushRecentSearch, surahOfPage, translitKey } from '@/lib/quran/search-core'
import { topics } from '@/data/content/topics'

describe('normalizeArabic', () => {
  it('strips tashkeel, shadda, tanween and dagger alef', () => {
    expect(normalizeArabic('ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ')).toBe('الرحمن الرحيم')
    expect(normalizeArabic('كِتَابٌ')).toBe('كتاب')
  })
  it('unifies alef variants', () => {
    for (const w of ['أحمد', 'إحمد', 'آحمد', 'ٱحمد']) expect(normalizeArabic(w)).toBe('احمد')
  })
  it('unifies ta marbuta / ha and alef maqsura / ya', () => {
    expect(normalizeArabic('رحمة')).toBe(normalizeArabic('رحمه'))
    expect(normalizeArabic('موسى')).toBe(normalizeArabic('موسي'))
  })
  it('hamza carriers', () => {
    expect(normalizeArabic('مؤمن')).toBe('مومن')
    expect(normalizeArabic('شيء')).toBe('شيء')
    expect(normalizeArabic('سائل')).toBe('سايل')
  })
  it('removes tatweel', () => {
    expect(normalizeArabic('الــرحمن')).toBe('الرحمن')
  })
  it('exact mode keeps letter variants but still drops marks', () => {
    expect(normalizeArabic('رَحْمَة', true)).toBe('رحمة')
    expect(normalizeArabic('رحمة', true)).not.toBe(normalizeArabic('رحمه', true))
    expect(normalizeArabic('أَحَد', true)).toBe('أحد')
  })
  it('drops Arabic punctuation and collapses space', () => {
    expect(normalizeArabic('  الله،   الرحمن؟ ')).toBe('الله الرحمن')
  })
  it('leaves empty alone', () => expect(normalizeArabic('')).toBe(''))
})

describe('Bangla / Latin normalisation', () => {
  it('Bangla long/short vowels are unified', () => {
    expect(normalizeBangla('ইয়াসীন')).toBe(normalizeBangla('ইয়াসিন'))
    expect(normalizeBangla('মূসা')).toBe(normalizeBangla('মুসা'))
  })
  it('Bangla zero-width joiners and punctuation vanish', () => {
    expect(normalizeBangla('আল\u200c-বাকারা!')).toBe('আল বাকারা')
  })
  it('Latin is case and accent insensitive', () => {
    expect(normalizeLatin('Allāh  ĀLAMĪN')).toBe('allah alamin')
  })
  it('digits', () => {
    expect(toAsciiDigits('২:২৫৫')).toBe('2:255')
    expect(toAsciiDigits('٢٥٥')).toBe('255')
    expect(toAsciiDigits('۳۰')).toBe('30')
  })
  it('detects script', () => {
    expect(detectScript('رحمة')).toBe('ar')
    expect(detectScript('দয়া')).toBe('bn')
    expect(detectScript('mercy')).toBe('en')
  })
})

describe('editDistance', () => {
  it('basic', () => {
    expect(editDistance('abc', 'abc')).toBe(0)
    expect(editDistance('abc', 'abd')).toBe(1)
    expect(editDistance('ab', 'ba')).toBe(1)
    expect(editDistance('kitten', 'sitting', 5)).toBe(3)
    expect(editDistance('aaaa', 'bbbbbbbb', 2)).toBeGreaterThan(2)
  })
})

describe('surah names (fuzzy, transliteration tolerant)', () => {
  const top = (q: string) => matchSurahNames(q, 1)[0]?.id
  it('Yasin spellings', () => {
    for (const q of ['yasin', 'Ya-Sin', 'ya sin', 'yaseen', 'Yaaseen', 'ইয়াসিন', 'ইয়াসীন', 'يس']) expect(top(q), q).toBe(36)
  })
  it('exact and article-less names', () => {
    expect(top('al-baqarah')).toBe(2)
    expect(top('baqarah')).toBe(2)
    expect(top('Baqara')).toBe(2)
    expect(top('bakara')).toBe(2)
    expect(top('rahman')).toBe(55)
    expect(top('ikhlas')).toBe(112)
    expect(top('البقرة')).toBe(2)
    expect(top('بقره')).toBe(2)
    expect(top('বাকারা')).toBe(2)
    expect(top('কাহফ')).toBe(18)
  })
  it('small typos', () => {
    expect(top('baqrah')).toBe(2)
    expect(top('kahaf')).toBe(18)
    expect(top('yusuff')).toBe(12)
    expect(top('maryem')).toBe(19)
    expect(top('fatiah')).toBe(1)
    expect(top('mulq')).toBe(67)
  })
  it('does not match ordinary words or numbers', () => {
    expect(matchSurahNames('mercy')).toEqual([])
    expect(matchSurahNames('patience')).toEqual([])
    expect(matchSurahNames('255')).toEqual([])
    expect(matchSurahNames('')).toEqual([])
  })
  it('translit key folds long vowels', () => {
    expect(translitKey('Yaseen')).toBe(translitKey('Ya-Sin'))
    expect(translitKey('Yousuf')).toBe(translitKey('Yusuf'))
  })
})

describe('parseSearchIntents', () => {
  const first = (q: string) => parseSearchIntents(q)[0]
  it('verse refs in every form', () => {
    for (const q of ['2:255', '2 255', '2.255', ' 2 : 255 ', '২:২৫৫', '٢:٢٥٥', 'surah 2 ayah 255', '2:255 ', 'baqarah 255', 'Al-Baqarah:255', 'bakara 255', 'বাকারা ২৫৫', 'سورة البقرة 255'])
      expect(first(q), q).toEqual({ kind: 'verse', surah: 2, from: 255, to: 255 })
  })
  it('verse ranges', () => {
    expect(first('2:255-257')).toEqual({ kind: 'verse', surah: 2, from: 255, to: 257 })
    expect(first('94:5-6')).toEqual({ kind: 'verse', surah: 94, from: 5, to: 6 })
  })
  it('out of range verse is not a verse jump', () => {
    expect(first('1:8')?.kind).not.toBe('verse')
    expect(first('115:1')).toBeUndefined()
    expect(first('2:287')?.kind).not.toBe('verse')
  })
  it('juz', () => {
    for (const q of ['juz 30', 'Juz30', 'para 30', 'পারা ৩০', 'জুয ৩০', 'جزء 30', '30 juz', 'juz: ٣٠']) expect(first(q), q).toEqual({ kind: 'juz', juz: 30 })
    expect(parseSearchIntents('juz 31')).toEqual([])
    expect(parseSearchIntents('juz 0')).toEqual([])
  })
  it('pages', () => {
    expect(first('page 50')).toEqual({ kind: 'page', page: 50, surah: 3 })
    expect(first('পৃষ্ঠা ৫০')).toEqual({ kind: 'page', page: 50, surah: 3 })
    expect(first('صفحة 604')).toMatchObject({ kind: 'page', page: 604, surah: 112 })
    expect(parseSearchIntents('page 605')).toEqual([])
    expect(first('300')).toMatchObject({ kind: 'page', page: 300 })
  })
  it('bare numbers are surahs', () => {
    expect(first('36')).toEqual({ kind: 'surah', surah: 36, score: 100 })
    expect(first('surah 18')).toMatchObject({ kind: 'surah', surah: 18 })
  })
  it('names produce surah intents', () => {
    expect(first('yasin')).toMatchObject({ kind: 'surah', surah: 36 })
    expect(first('ইয়াসিন')).toMatchObject({ kind: 'surah', surah: 36 })
  })
  it('plain words produce nothing', () => {
    expect(parseSearchIntents('patience')).toEqual([])
    expect(parseSearchIntents('رحمة')).toEqual([])
    expect(parseSearchIntents('')).toEqual([])
  })
  it('surahOfPage', () => {
    expect(surahOfPage(1)).toBe(1)
    expect(surahOfPage(2)).toBe(2)
    expect(surahOfPage(604)).toBe(112)
  })
})

describe('highlightSegments', () => {
  const joined = (segs: { text: string }[]) => segs.map((s) => s.text).join('')
  it('keeps the original text intact and marks matches (English, case-insensitive)', () => {
    const segs = highlightSegments('The Most Merciful, the Mercy-giving', 'mercy')
    expect(joined(segs)).toBe('The Most Merciful, the Mercy-giving')
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(['Mercy'])
  })
  it('marks diacritised Arabic from a bare query, including its marks', () => {
    const text = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'
    const segs = highlightSegments(text, 'الرحمن')
    expect(joined(segs)).toBe(text)
    expect(segs.filter((s) => s.hit)).toHaveLength(1)
    expect(segs.find((s) => s.hit)!.text).toContain('رَّحْمَـٰنِ')
  })
  it('alef / ta marbuta variants match', () => {
    const segs = highlightSegments('إِنَّ رَحْمَةَ اللَّهِ', 'رحمه')
    expect(segs.some((s) => s.hit && s.text.includes('رَحْمَةَ'))).toBe(true)
  })
  it('exact mode requires whole words', () => {
    expect(highlightSegments('mercy merciful', 'merc', true).some((s) => s.hit)).toBe(false)
    expect(highlightSegments('mercy merciful', 'mercy', true).filter((s) => s.hit).map((s) => s.text)).toEqual(['mercy'])
  })
  it('never treats input as markup or regex', () => {
    const text = '<script>alert(1)</script> a.b'
    const segs = highlightSegments(text, '<script> a.b (')
    expect(joined(segs)).toBe(text) // text only; React escapes it when rendered
    expect(highlightSegments('abc', '.*')).toEqual([{ text: 'abc', hit: false }])
  })
  it('Bangla', () => {
    const segs = highlightSegments('ধৈর্যশীলদের সাথে আল্লাহ আছেন', 'ধৈর্য')
    expect(segs[0]).toEqual({ text: 'ধৈর্য', hit: true })
  })
  it('empty cases', () => {
    expect(highlightSegments('', 'x')).toEqual([])
    expect(highlightSegments('hello', '')).toEqual([{ text: 'hello', hit: false }])
  })
})

describe('topics and recents', () => {
  it('matches topics by title or keyword, tolerating a typo', () => {
    expect(matchTopics('patience', topics).length).toBeGreaterThan(0)
    expect(matchTopics('patiense', topics).length).toBeGreaterThan(0)
    expect(matchTopics('zzzzqq', topics)).toEqual([])
    expect(matchTopics('', topics)).toEqual([])
  })
  it('recents: dedupe by folded form, newest first, capped', () => {
    let l: string[] = []
    l = pushRecentSearch(l, 'Mercy')
    l = pushRecentSearch(l, 'patience')
    l = pushRecentSearch(l, 'mercy ')
    expect(l).toEqual(['mercy', 'patience'])
    for (let i = 0; i < 20; i++) l = pushRecentSearch(l, `word${i}x`)
    expect(l).toHaveLength(8)
    expect(pushRecentSearch(['a b'], 'x')).toEqual(['a b'])
    expect(pushRecentSearch(l, 'رَحْمَة')[0]).toBe('رَحْمَة')
  })
})

describe('review fixes', () => {
  it('surahOfPage uses the page range (overlapping pages pick the first surah)', () => {
    expect(surahOfPage(106)).toBe(4)
    expect(surahOfPage(221)).toBe(10)
    expect(surahOfPage(235)).toBe(11)
    expect(surahOfPage(255)).toBe(13)
  })
  it('control characters fold to spaces in every script', () => {
    expect(normalizeArabic('رحمة\u0000\u001f\u007fالله')).toBe('رحمه الله')
    expect(normalizeBangla('দান\u0000\u0007করুণা')).toBe('দান করুণা')
    expect(normalizeLatin('a\u0000"b')).toBe('a b')
  })
  it('query terms are capped', () => {
    expect(highlightSegments('x', 'a1 b2 c3 d4 e5 f6 g7 h8 i9 j0').length).toBeGreaterThan(0)
  })
  it('db-compatible Bangla highlighting joins hyphens like the mobile index', () => {
    const segs = highlightSegments('আল-হামদু', 'আলহামদু', false, true)
    expect(segs).toEqual([{ text: 'আল-হামদু', hit: true }])
  })
})
