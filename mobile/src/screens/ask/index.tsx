import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, ZoomIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { topicBySlug } from '@shared/data/content/topics'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Button, Glyph, Icon, NoorLoader, PressableScale, Skeleton, StateView, Txt } from '@/components/ui'
import { AskError, askQuran, type AskHit } from '@/features/ask/api'
import { useRecentQuestions } from '@/features/ask/recent'
import { searchQuran, type SearchHit } from '@/data/search'
import { useQuranDb } from '@/data/quran-db'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { AnimatedBar, GlassButton } from '../_shared/glass-controls'
import { ActionPill, ArabicText, FeatureHero, Pill, enter, shareText, useCopy } from '../more/kit'

const EXAMPLES = {
  en: ['What does Allah say about people who are patient in hardship?', 'Verses that comfort a grieving person', 'How should I treat my parents?', 'Can Allah forgive all my sins?', 'Does Allah answer when I call on Him?'],
  bn: ['বাবা-মায়ের সাথে আচরণ নিয়ে কুরআনে কী আছে', 'দুশ্চিন্তায় মন শান্ত হবে কীভাবে', 'কষ্টের পরে কি স্বস্তি আসে?', 'দান-সদকার পুরস্কার কী?'],
  ar: ['الصبر عند المصيبة', 'الإحسان إلى الوالدين', 'التوبة والمغفرة'],
}

export function AskScreen() {
  const { t, lang } = useI18n()
  const { c } = useTheme()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  const [local, setLocal] = useState(false)
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null)
  const addRecent = useRecentQuestions((s) => s.add)
  const recent = useRecentQuestions((s) => s.items)
  const removeRecent = useRecentQuestions((s) => s.remove)
  const clearRecent = useRecentQuestions((s) => s.clear)
  const focus = useSharedValue(0)
  const ring = useAnimatedStyle(() => ({ borderColor: focus.value ? c.primary : c.border }))

  const q = useQuery({ queryKey: ['ask', asked, lang], queryFn: ({ signal }) => askQuran(asked, lang, signal), enabled: !!asked && !local, staleTime: 10 * 60_000, gcTime: 30 * 60_000, retry: false })

  const submit = (s = text) => {
    const v = s.trim()
    if (v.length < 2) return haptic.warn()
    haptic.tap()
    inputRef.current?.blur()
    setText(v)
    setLocal(false)
    setAsked(v)
    addRecent(v)
  }
  // "model still loading" answers are lexical; re-ask once after a few seconds so the user gets the semantic one
  const retried = useRef('')
  useEffect(() => {
    if (q.data?.fallback === 'model_loading' && retried.current !== asked) {
      retried.current = asked
      const id = setTimeout(() => q.refetch(), 6000)
      return () => clearTimeout(id)
    }
  }, [q.data?.fallback, asked, q])

  const examples = EXAMPLES[lang]
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="sparkle" eyebrow={t({ en: 'Search by meaning', bn: 'অর্থ অনুযায়ী অনুসন্ধান', ar: 'بحث بالمعنى' })} title={t({ en: 'Ask the Quran', bn: 'কুরআনে প্রশ্ন করুন', ar: 'اسأل القرآن' })} subtitle={t({ en: 'Type a question or a feeling in your own words. We find the verses closest in meaning.', bn: 'নিজের ভাষায় প্রশ্ন বা অনুভূতি লিখুন। অর্থে সবচেয়ে কাছের আয়াতগুলো খুঁজে দেব।', ar: 'اكتب سؤالًا أو شعورًا بكلماتك.' })} />
      <View style={{ paddingHorizontal: gutter, marginTop: space.lg, gap: space.md }}>
        <Animated.View style={[{ backgroundColor: c.card, borderRadius: radius.xl, borderWidth: 1.5, padding: space.md, paddingBottom: space.sm, borderCurve: 'continuous' }, ring]}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={300}
            placeholder={t({ en: 'e.g. How can I find peace when I am anxious?', bn: 'যেমন: দুশ্চিন্তায় মনের শান্তি কীভাবে পাব?', ar: 'مثال: كيف أجد السكينة؟' })}
            placeholderTextColor={c.mutedForeground}
            selectionColor={c.primary}
            returnKeyType="search"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => submit()}
            onFocus={() => (focus.value = withSpring(1, spring.snappy))}
            onBlur={() => (focus.value = withSpring(0, spring.snappy))}
            accessibilityLabel={t({ en: 'Your question', bn: 'আপনার প্রশ্ন', ar: 'سؤالك' })}
            style={[{ minHeight: 64, maxHeight: 140, fontFamily: uiFont(lang, 'medium'), fontSize: 17, lineHeight: lang === 'bn' ? 26 : 24, color: c.foreground, textAlignVertical: 'top', paddingTop: 2 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
              {text.length}/300
            </Txt>
            <GlassButton size="md" icon="arrowUp" label={t({ en: 'Ask', bn: 'জিজ্ঞাসা', ar: 'اسأل' })} loading={q.isFetching && !!asked} disabled={text.trim().length < 2} onPress={() => submit()} haptics={false} style={{ minWidth: 112 }} />
          </View>
        </Animated.View>

        {!asked ? (
          <Animated.View entering={enter(1)} style={{ gap: space.sm }}>
            <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
              {t({ en: 'Try asking', bn: 'জিজ্ঞাসা করে দেখুন', ar: 'جرّب أن تسأل' })}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {examples.map((e, i) => (
                <Animated.View key={e} entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness).delay(120 + stagger(i, 45))} style={{ maxWidth: '100%' }}>
                <PressableScale haptics="select" scaleTo={0.96} accessibilityLabel={e} onPress={() => submit(e)} style={{ paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.lg, backgroundColor: c.accent, borderWidth: 1, borderColor: c.border, maxWidth: '100%' }}>
                  <Txt variant="caption" weight="semi" tone="primary" script={lang === 'bn' ? 'bn' : lang === 'ar' ? 'ar' : 'en'}>
                    {e}
                  </Txt>
                </PressableScale>
                </Animated.View>
              ))}
            </View>
          </Animated.View>
        ) : null}

        {!asked && recent.length ? (
          <Animated.View entering={enter(2)} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                {t({ en: 'Recent', bn: 'সাম্প্রতিক', ar: 'الأخيرة' })}
              </Txt>
              <PressableScale haptics="select" hitSlop={8} onPress={clearRecent} accessibilityLabel={t({ en: 'Clear history', bn: 'ইতিহাস মুছুন', ar: 'مسح السجل' })}>
                <Txt variant="caption" weight="bold" tone="primary">
                  {t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })}
                </Txt>
              </PressableScale>
            </View>
            {recent.map((r) => (
              <View key={r} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <PressableScale haptics="select" onPress={() => submit(r)} accessibilityLabel={r} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
                  <Glyph name="clock" size={14} color={c.mutedForeground} />
                  <Txt variant="callout" numberOfLines={1} style={{ flex: 1 }}>
                    {r}
                  </Txt>
                </PressableScale>
                <PressableScale haptics={false} hitSlop={10} onPress={() => removeRecent(r)} accessibilityLabel={t({ en: 'Remove', bn: 'সরান', ar: 'حذف' })}>
                  <Glyph name="close" size={12} color={c.mutedForeground} />
                </PressableScale>
              </View>
            ))}
          </Animated.View>
        ) : null}

        {asked ? <Results q={q} asked={asked} local={local} setLocal={setLocal} /> : <HowItWorks />}
      </View>
    </Animated.ScrollView>
  )
}

function Results({ q, asked, local, setLocal }: { q: ReturnType<typeof useQuery<Awaited<ReturnType<typeof askQuran>>, Error>>; asked: string; local: boolean; setLocal: (v: boolean) => void }) {
  const { t } = useI18n()
  const { c } = useTheme()
  if (local) return <LocalResults q={asked} />
  if (q.isFetching && !q.data) return <Waiting />
  if (q.isError) {
    const e = q.error as AskError
    const offline = e.kind === 'offline'
    return (
      <View>
        <StateView icon={offline ? 'lantern' : 'hands'} title={offline ? t({ en: 'You are offline', bn: 'আপনি অফলাইনে আছেন', ar: 'أنت غير متصل' }) : e.kind === 'rate' ? t({ en: 'Too many questions', bn: 'অনেক বেশি প্রশ্ন', ar: 'أسئلة كثيرة' }) : t({ en: 'The server is not answering', bn: 'সার্ভার সাড়া দিচ্ছে না', ar: 'الخادم لا يستجيب' })} body={e.kind === 'rate' ? t({ en: 'Please wait a minute, then ask again.', bn: 'এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।', ar: 'انتظر دقيقة ثم حاول.' }) : t({ en: 'Meaning-based answers need the internet. You can still search the Quran text on this device by words.', bn: 'অর্থভিত্তিক উত্তরের জন্য ইন্টারনেট লাগে। তবে ফোনেই শব্দ দিয়ে কুরআন খুঁজতে পারেন।', ar: 'تحتاج الإجابة بالمعنى إلى الإنترنت. يمكنك البحث بالكلمات على جهازك.' })} action={t({ en: 'Try again', bn: 'আবার চেষ্টা করুন', ar: 'أعد المحاولة' })} onAction={() => q.refetch()} />
        <Button label={t({ en: 'Search on this device', bn: 'ফোনেই খুঁজুন', ar: 'ابحث على الجهاز' })} icon="search" kind="primary" onPress={() => setLocal(true)} style={{ alignSelf: 'center' }} />
      </View>
    )
  }
  const d = q.data
  if (!d) return null
  return (
    <View style={{ gap: space.md }}>
      {d.mode === 'lexical' ? (
        <Animated.View entering={FadeIn} style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft, alignItems: 'center' }}>
          <Icon name="info" size={22} />
          <View style={{ flex: 1 }}>
            <Txt variant="caption" weight="bold" tone="gold">
              {d.fallback === 'model_loading' ? t({ en: 'Smart search is warming up…', bn: 'স্মার্ট অনুসন্ধান প্রস্তুত হচ্ছে…', ar: 'البحث الذكي قيد التحضير…' }) : t({ en: 'Showing word matches', bn: 'শব্দ মিলিয়ে দেখানো হচ্ছে', ar: 'نتائج مطابقة الكلمات' })}
            </Txt>
            <Txt variant="caption" tone="muted">
              {d.fallback === 'model_loading' ? t({ en: 'These are keyword results; better, meaning-based ones will replace them in a few seconds.', bn: 'এগুলো কীওয়ার্ড ফলাফল; কয়েক সেকেন্ডে আরও ভালো অর্থভিত্তিক ফলাফল আসবে।', ar: 'ستحلّ نتائج المعنى محلها بعد ثوانٍ.' }) : t({ en: 'The meaning model is unavailable right now, so results match shared words only.', bn: 'অর্থ-মডেল এখন অনুপলব্ধ, তাই কেবল মিল থাকা শব্দ দিয়ে ফলাফল।', ar: 'نموذج المعنى غير متاح الآن.' })}
            </Txt>
          </View>
        </Animated.View>
      ) : null}
      {d.results.length ? (
        <>
          <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
            {t({ en: `${d.results.length} verses closest to “${asked}”`, bn: `“${asked}”-এর সবচেয়ে কাছের ${d.results.length}টি আয়াত`, ar: `${d.results.length} آيات` })}
          </Txt>
          {d.results.map((h, i) => (
            <ResultCard key={h.reference} h={h} i={i} top={d.results[0].similarity} semantic={d.mode === 'semantic'} />
          ))}
        </>
      ) : (
        <StateView icon="search" title={t({ en: 'No matching verses', bn: 'মিল পাওয়া আয়াত নেই', ar: 'لا آيات مطابقة' })} body={t({ en: 'Try describing the situation or feeling in different words.', bn: 'পরিস্থিতি বা অনুভূতিটি অন্য শব্দে লিখে দেখুন।', ar: 'جرّب كلمات أخرى.' })} />
      )}
      <Txt variant="micro" tone="muted" center>
        {t({ en: 'Results are the verses themselves — nothing is generated. Read them in context and with tafsir.', bn: 'ফলাফল শুধু আয়াত — কিছুই বানানো নয়। প্রসঙ্গ ও তাফসীরসহ পড়ুন।', ar: 'النتائج هي الآيات نفسها. اقرأها في سياقها.' })}
      </Txt>
    </View>
  )
}

function Waiting() {
  const { t } = useI18n()
  const { c } = useTheme()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(id)
  }, [])
  return (
    <View style={{ gap: space.md }}>
      <NoorLoader size={48} label={slow ? t({ en: 'Waking the meaning model — the first question can take a few seconds…', bn: 'অর্থ-মডেল চালু হচ্ছে — প্রথম প্রশ্নে কয়েক সেকেন্ড লাগতে পারে…', ar: 'جارٍ تشغيل النموذج…' }) : t({ en: 'Finding the closest verses…', bn: 'সবচেয়ে কাছের আয়াত খোঁজা হচ্ছে…', ar: 'جارٍ البحث…' })} delay={0} style={{ paddingVertical: space.lg }} />
      {[0, 1].map((i) => (
        <View key={i} style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm }}>
          <Skeleton h={14} w="35%" />
          <Skeleton h={30} />
          <Skeleton h={30} w="75%" />
          <Skeleton h={14} />
        </View>
      ))}
    </View>
  )
}

function ResultCard({ h, i, top, semantic }: { h: AskHit; i: number; top: number; semantic: boolean }) {
  const { c, shadow } = useTheme()
  const { t, n, lang } = useI18n()
  const { copied, copy } = useCopy()
  const first = h.ayahs[0]
  const [s, a] = first.key.split(':').map(Number)
  const ch = getChapterLite(h.surah.id)
  const name = lang === 'bn' ? ch.nameBn : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const pct = semantic ? Math.max(8, Math.min(100, Math.round((h.similarity / Math.max(top, 0.0001)) * 100))) : 0
  const arabic = h.ayahs.map((x) => x.arabic).join(' ')
  const tr = h.ayahs.map((x) => (lang === 'bn' ? x.bangla ?? x.saheeh : x.saheeh ?? x.bangla)).filter(Boolean).join(' ')
  const topics = h.matched.topics.map((slug) => topicBySlug(slug)).filter((x): x is NonNullable<typeof x> => !!x)
  const text = `${arabic}\n\n${tr}\n\n— ${h.citation}`
  return (
    <Animated.View entering={FadeInDown.springify().damping(24).delay(Math.min(i, 6) * 60)} layout={LinearTransition.springify().damping(26)}>
      <PressableScale scaleTo={0.985} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(a) } })} accessibilityLabel={`${name} ${h.reference}`} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: i === 0 ? c.primary : c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="micro" weight="bold" color={i === 0 ? c.primaryForeground : c.accentForeground} style={{ letterSpacing: 0 }}>
              {n(i + 1)}
            </Txt>
          </View>
          <Txt variant="callout" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
            {name} {n(h.reference)}
          </Txt>
          {semantic ? <Pill label={`${n(pct)}%`} tone={i === 0 ? 'primary' : 'accent'} /> : null}
        </View>
        {semantic ? <AnimatedBar value={pct / 100} height={4} delay={160 + Math.min(i, 6) * 60} track={c.muted} color={i === 0 ? c.primary : c.gold} /> : null}
        <ArabicText size={24}>{arabic}</ArabicText>
        {lang === 'bn' && first.uccharon ? (
          <Txt variant="caption" script="bn" tone="primary">
            {h.ayahs.map((x) => x.uccharon).filter(Boolean).join(' ')}
          </Txt>
        ) : null}
        <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'}>
          {tr}
        </Txt>
        {h.matched.words.length || topics.length ? (
          <View style={{ gap: space.xs + 2, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: c.border }}>
            <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
              {t({ en: 'Why this matched', bn: 'কেন মিলেছে', ar: 'سبب المطابقة' })}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 }}>
              {h.matched.words.slice(0, 6).map((w) => (
                <Pill key={w} label={w} tone="muted" />
              ))}
              {topics.map((tp) => (
                <PressableScale key={tp.slug} haptics="select" onPress={() => router.push({ pathname: '/topics/[slug]', params: { slug: tp.slug } })} accessibilityLabel={tp.en}>
                  <Pill label={`# ${lang === 'bn' ? tp.bn : tp.en}`} tone="gold" />
                </PressableScale>
              ))}
            </View>
          </View>
        ) : semantic ? (
          <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
            {t({ en: 'Matched by meaning, with no shared words.', bn: 'অর্থের মিলে এসেছে, শব্দের মিল নেই।', ar: 'مطابقة بالمعنى.' })}
          </Txt>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <ActionPill glyph={copied ? 'check' : 'copy'} label={copied ? t({ en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم' }) : t({ en: 'Copy', bn: 'কপি', ar: 'نسخ' })} active={copied} onPress={() => copy(text)} />
          <ActionPill glyph="share" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => shareText(text)} />
        </View>
      </PressableScale>
    </Animated.View>
  )
}

function LocalResults({ q }: { q: string }) {
  const db = useQuranDb()
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const res = useQuery<SearchHit[]>({ queryKey: ['ask-local', q], queryFn: () => searchQuran(db, q, 30), staleTime: Infinity })
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center' }}>
        <Icon name="search" size={22} />
        <Txt variant="caption" style={{ flex: 1 }}>
          {t({ en: 'Offline search: verses on this device that contain your words. Connect for meaning-based answers.', bn: 'অফলাইন অনুসন্ধান: আপনার শব্দ আছে এমন আয়াত। অর্থভিত্তিক উত্তরের জন্য ইন্টারনেটে যুক্ত হন।', ar: 'بحث دون اتصال بالكلمات.' })}
        </Txt>
      </View>
      {res.isLoading ? <Waiting /> : null}
      {res.data?.length === 0 ? <StateView icon="search" title={t({ en: 'No verse contains these words', bn: 'এই শব্দগুলো কোনো আয়াতে নেই', ar: 'لا نتائج' })} body={t({ en: 'Try a single keyword like “patience” or “mercy”.', bn: 'একটি শব্দ দিয়ে চেষ্টা করুন, যেমন “ধৈর্য” বা “রহমত”।', ar: 'جرّب كلمة واحدة.' })} /> : null}
      {res.data?.map((v, i) => (
        <Animated.View key={v.id} entering={FadeInDown.springify().damping(24).delay(Math.min(i, 6) * 40)}>
          <PressableScale onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(v.s), ayah: String(v.a) } })} scaleTo={0.985} accessibilityLabel={`${v.s}:${v.a}`} style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm }}>
            <Txt variant="caption" weight="bold" tone="gold">
              {lang === 'bn' ? getChapterLite(v.s).nameBn : getChapterLite(v.s).nameSimple} {n(v.s)}:{n(v.a)}
            </Txt>
            <ArabicText size={22}>{v.ar}</ArabicText>
            <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'} numberOfLines={4}>
              {lang === 'bn' ? v.bn ?? v.en : v.en}
            </Txt>
          </PressableScale>
        </Animated.View>
      ))}
    </View>
  )
}

function HowItWorks() {
  const { t } = useI18n()
  const { c } = useTheme()
  const items = [
    { icon: 'sparkle' as const, title: { en: 'Meaning, not keywords', bn: 'অর্থ, শুধু শব্দ নয়', ar: 'بالمعنى لا بالكلمات' }, body: { en: 'Your question is compared in meaning with all 6,236 ayahs.', bn: 'আপনার প্রশ্ন ৬,২৩৬টি আয়াতের সাথে অর্থে মেলানো হয়।', ar: 'يُقارَن سؤالك بالآيات كلها.' } },
    { icon: 'quran' as const, title: { en: 'Nothing is generated', bn: 'কিছুই বানানো নয়', ar: 'لا شيء مُولَّد' }, body: { en: 'You get the verses themselves, with “why this matched”.', bn: 'আপনি আয়াতগুলোই পান, সাথে “কেন মিলেছে”।', ar: 'تحصل على الآيات نفسها.' } },
    { icon: 'lantern' as const, title: { en: 'Private by design', bn: 'গোপনীয়তা রক্ষা', ar: 'خصوصية' }, body: { en: 'Questions are not stored on the server.', bn: 'প্রশ্ন সার্ভারে সংরক্ষণ করা হয় না।', ar: 'لا تُحفظ الأسئلة.' } },
  ]
  return (
    <View style={{ gap: space.sm, marginTop: space.sm }}>
      {items.map((it, i) => (
        <Animated.View key={i} entering={enter(i + 3)} exiting={FadeOut} style={{ flexDirection: 'row', gap: space.md, padding: space.md + 2, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }}>
          <Icon name={it.icon} size={30} />
          <View style={{ flex: 1 }}>
            <Txt variant="callout" weight="bold">
              {t(it.title)}
            </Txt>
            <Txt variant="caption" tone="muted">
              {t(it.body)}
            </Txt>
          </View>
        </Animated.View>
      ))}
    </View>
  )
}
