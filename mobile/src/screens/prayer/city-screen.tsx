import { useMemo, useState, useDeferredValue } from 'react'
import { TextInput, View } from 'react-native'
import { Stack, router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cityTitle, countryName, POPULAR_SLUGS, cityBySlug, type City } from '@shared/lib/places/cities'
import { Button, Glyph, Icon, NoorLoader, PressableScale, StateView, Txt, inputText } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, stagger } from '@/theme/tokens'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { useCityName } from '@/hooks/use-city-name'
import { haptic } from '@/lib/haptics'
import { applyCity, applyPlace, useLocate } from '@/features/prayer/use-locate'
import { allCitiesSorted, searchCities, useOnlinePlaces, type OnlinePlace } from '@/features/prayer/places'
import { openSystemSettings } from '@/features/notifications/scheduler'
import { GlassButton } from '../_shared/glass-controls'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

type Item = { type: 'head'; title: string } | { type: 'city'; city: City } | { type: 'place'; place: OnlinePlace } | { type: 'loading' }

const popular = POPULAR_SLUGS.map((s) => cityBySlug(s)).filter((c): c is City => !!c)

export function CityScreen() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const tabInset = useTabBarInset(insets.bottom + 40)
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const current = useCityName()
  const { state, locate } = useLocate(lang, t({ en: 'My location', bn: 'আমার অবস্থান', ar: 'موقعي' }))
  const online = useOnlinePlaces(dq)
  const local = useMemo(() => searchCities(dq), [dq])
  const searching = dq.trim().length > 0

  const items = useMemo<Item[]>(() => {
    if (!searching) return [{ type: 'head', title: t({ en: 'Popular cities', bn: 'জনপ্রিয় শহর', ar: 'مدن شائعة' }) }, ...popular.map((city) => ({ type: 'city' as const, city })), { type: 'head', title: t({ en: 'All cities', bn: 'সব শহর', ar: 'كل المدن' }) }, ...allCitiesSorted.map((city) => ({ type: 'city' as const, city }))]
    const out: Item[] = local.map((city) => ({ type: 'city' as const, city }))
    const seen = new Set(local.map((x) => x.name.en.toLowerCase()))
    const extra = (online.data ?? []).filter((p) => !seen.has(p.name.toLowerCase()))
    if (extra.length) out.push({ type: 'head', title: t({ en: 'More places', bn: 'আরও জায়গা', ar: 'أماكن أخرى' }) }, ...extra.map((place) => ({ type: 'place' as const, place })))
    if (online.isFetching && !extra.length) out.push({ type: 'loading' })
    return out
  }, [searching, local, online.data, online.isFetching, t])

  const done = () => router.canGoBack() ? router.back() : router.replace('/prayer')
  const pickCity = (city: City) => {
    haptic.success()
    applyCity(city, lang)
    done()
  }
  const pickPlace = (p: OnlinePlace) => {
    haptic.success()
    applyPlace({ lat: p.latitude, lon: p.longitude, name: p.name, tz: p.timezone ?? null })
    done()
  }

  const header = (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: space.sm, gap: space.md, backgroundColor: c.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 46, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border }}>
        <Glyph name="search" size={16} color={c.mutedForeground} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t({ en: 'Search any city…', bn: 'যেকোনো শহর খুঁজুন…', ar: 'ابحث عن أي مدينة…' })}
          placeholderTextColor={c.mutedForeground}
          accessibilityLabel={t({ en: 'Search city', bn: 'শহর খুঁজুন', ar: 'ابحث عن مدينة' })}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={[{ flex: 1, fontFamily: uiFont(lang, 'medium'), fontSize: 16, color: c.foreground, paddingVertical: 0, outlineStyle: 'none' } as never, inputText]}
        />
        {q ? (
          <PressableScale haptics="select" onPress={() => setQ('')} hitSlop={10} accessibilityLabel={t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })}>
            <Glyph name="clear" size={18} color={c.mutedForeground} />
          </PressableScale>
        ) : null}
      </View>
      {!searching ? (
        <View style={{ gap: space.sm }}>
          <GlassButton icon="location" label={state === 'locating' ? t({ en: 'Locating…', bn: 'খোঁজা হচ্ছে…', ar: 'جارٍ التحديد…' }) : t({ en: 'Use my current location', bn: 'আমার বর্তমান লোকেশন', ar: 'استخدم موقعي الحالي' })} loading={state === 'locating'} onPress={async () => ((await locate()) ? done() : undefined)} />
          {state !== 'idle' && state !== 'locating' ? (
            <Animated.View entering={FadeInDown.springify().damping(22)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft }}>
              <Txt variant="caption" style={{ flex: 1 }}>
                {state === 'blocked'
                  ? t({ en: 'Location is blocked — allow it in settings, or pick a city below.', bn: 'লোকেশন ব্লক — সেটিংসে চালু করুন, অথবা নিচে শহর বেছে নিন।', ar: 'الموقع محظور — اسمح به من الإعدادات أو اختر مدينة أدناه.' })
                  : t({ en: 'Couldn’t get your location — pick a city below.', bn: 'লোকেশন পাওয়া যায়নি — নিচে শহর বেছে নিন।', ar: 'تعذّر تحديد الموقع — اختر مدينة أدناه.' })}
              </Txt>
              {state === 'blocked' ? <Button size="sm" kind="secondary" label={t({ en: 'Settings', bn: 'সেটিংস', ar: 'الإعدادات' })} onPress={() => void openSystemSettings()} /> : null}
            </Animated.View>
          ) : null}
        </View>
      ) : null}
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* plain View layout (no inset-adjusting scroll view): keep an opaque header so content isn't hidden under it */}
      <Stack.Screen options={{ headerTransparent: false, headerStyle: { backgroundColor: c.background } }} />
      {header}
      {searching && !items.length ? (
        <StateView icon="lantern" title={t({ en: 'No city found', bn: 'কোনো শহর পাওয়া যায়নি', ar: 'لم يتم العثور على مدينة' })} body={t({ en: 'Check the spelling, or try a larger nearby city.', bn: 'বানান দেখুন বা কাছের বড় শহর চেষ্টা করুন।', ar: 'تحقق من الإملاء أو جرّب مدينة كبرى قريبة.' })} />
      ) : (
        <FlashList
          data={items}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingBottom: tabInset, paddingHorizontal: gutter }}
          getItemType={(i) => i.type}
          keyExtractor={(i, idx) => (i.type === 'city' ? i.city.slug : i.type === 'place' ? `p${i.place.id}` : `${i.type}${idx}`)}
          renderItem={({ item, index }) => {
            if (item.type === 'head')
              return (
                <Txt variant="micro" weight="bold" tone="muted" accessibilityRole="header" style={{ marginTop: space.lg, marginBottom: space.xs, textTransform: lang === 'en' ? 'uppercase' : 'none' }}>
                  {item.title}
                </Txt>
              )
            if (item.type === 'loading') return <NoorLoader size={32} style={{ paddingVertical: space.xl }} />
            const title = item.type === 'city' ? cityTitle(item.city, lang === 'bn' ? 'bn' : 'en') : item.place.name
            const sub = item.type === 'city' ? countryName(item.city.country, lang === 'bn' ? 'bn' : 'en') : [item.place.admin1, item.place.country].filter(Boolean).join(', ')
            const sel = item.type === 'city' && current === (lang === 'bn' ? item.city.name.bn : item.city.name.en)
            return (
              <Animated.View entering={index < 8 ? FadeInDown.springify().damping(24).delay(stagger(index, 18, 8)) : undefined}>
                <PressableScale onPress={() => (item.type === 'city' ? pickCity(item.city) : pickPlace(item.place))} haptics="select" accessibilityLabel={`${title}, ${sub}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: c.border }}>
                  <Icon name="mosque" size={28} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="subheading" weight="semi" numberOfLines={1}>
                      {title}
                    </Txt>
                    <Txt variant="caption" tone="muted" numberOfLines={1}>
                      {sub}
                    </Txt>
                  </View>
                  {sel ? <Glyph name="checkCircle" size={20} color={c.primary} /> : null}
                </PressableScale>
              </Animated.View>
            )
          }}
        />
      )}
    </View>
  )
}
