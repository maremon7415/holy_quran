# Noor Quran — mobile app (iOS + Android)

Expo SDK 58 · React Native 0.88 (New Architecture) · Expo Router (native tabs + native stacks) · Reanimated 4 · React Compiler.
Lives in `mobile/` of the web repo and shares pure TypeScript with noorquran.io.

## Quality bar (non-negotiable)
This app must feel better than every other Quran app. Every screen ships with:
- **Motion**: entering animations (`FadeInDown.springify()` with `stagger()`), press feedback via `PressableScale` (UI-thread spring + haptic), springs from `theme/tokens.ts` (`spring.snappy|soft|bouncy|gentle`) — never ad-hoc numbers. Animate `transform`/`opacity` only (no width/height/top per frame). Honour reduced motion (`useReducedMotion`).
- **Loading**: `NoorLoader` / `LoadingView` (the animated 8-point star) or `Skeleton` shaped like the content. **Never** a bare `ActivityIndicator` or a blank screen. Loaders appear after ~120 ms so fast loads don't flash.
- **Empty / error / offline**: `StateView` with an icon, one sentence and one action (retry, open settings…). Network features degrade gracefully offline.
- **Haptics**: `haptic.select|tap|firm|success|warn` (`lib/haptics.ts`) — one meaning per call; respects the user's setting.
- **i18n**: every string `t({ en, bn, ar })` from `useI18n()`; numbers through `n()` (Bangla digits). Arabic UI is RTL. Content text uses the right face: `<Txt script="bn|ar|en">`.
- **Theming**: only `useTheme().c.*` colours (5 palettes mirroring the web: light/sand/dusk/dark/black). No hex in screens except on the green hero gradient (white/gold `#f6dc90`).
- **Accessibility**: `accessibilityRole`/`accessibilityLabel` on every control, headers marked, touch targets ≥ 44 pt, Dynamic Type friendly (no fixed heights around text).
- **Performance**: lists use `FlashList`; memoised rows; no work in render that could be a query; SQLite/React Query for data; images via `expo-image`.

## Layout
```
mobile/
  index.ts                 entry: installs the SQLite localStorage polyfill, then expo-router
  metro.config.js          shares ../lib + ../data; `@shared/*` → repo root; packages resolve from mobile/node_modules
  scripts/build-quran-db.mjs   builds assets/db/quran-v<N>.db from ../data/quran (npm run build:db)
  assets/db/               bundled offline Quran (6,236 ayahs, uccharon, chapter info, FTS5 search)
  assets/icons/            the custom PNG icon set (same as public/icons/ui on the web)
  src/app/                 routes only (Expo Router). (tabs)/{(home),quran,prayer,journey,more}; surah/[id] etc. on the root stack
  src/screens/<name>/      screen bodies rendered by routes; private components colocated
  src/components/ui/       design system: Txt, PressableScale, Card/PressCard, Button/IconButton, Chip, Glyph, Icon, Skeleton, NoorLoader, StateView, GirihPattern, SectionHeader
  src/components/          shared composites (StarBadge, Segmented…)
  src/features/<area>/     hooks + logic per feature (prayer, audio, sync…)
  src/data/                quran-db.tsx (SQLite provider + queries), queries.ts (React Query hooks), search.ts
  src/theme/               palettes.ts, tokens.ts (space, radius, type, spring, timing), theme.tsx, fonts.ts
  src/stores/              app-only zustand stores (app-settings)
  src/hooks/               use-i18n, use-now, use-stack-options
```

## Sharing with the web
- Import web code with `@shared/lib/...` / `@shared/data/...` (pure modules only — never anything importing `server-only`, `next/*`, or touching `document`).
- **Stores are shared**: `useAppStore` (`@shared/lib/store`, persisted as `quran-store`: language, bookmarks `importantAyahs`, `readingProgress`, `recentlyViewed`, `readingStats`, `location`, `prayerMethod`, `bookmarkedDuas`, `dhikrSessions`…), `useReader` (`noor-reader`), `usePrayerPrefs`, `useHifz`, `useJourney`, `useDhikr`. They persist through `localStorage`, which `index.ts` polyfills with SQLite (`expo-sqlite/localStorage/install`). Same keys and shapes as the web → the sync protocol (lib/sync) works unchanged.
- App-only prefs: `useAppSettings` (`src/stores/app-settings.ts`: theme, haptics, onboarding…).
- `lib/places/hijri.ts` uses a generated Umm al-Qura table (`lib/places/hijri-table.ts`, `node scripts/build-hijri-table.mjs`) because Hermes has no Intl calendars.
- Network: the site's public API at `process.env.EXPO_PUBLIC_API_URL ?? 'https://noorquran.io'` (`/api/v1/*`, see the web's `lib/api/openapi.ts`); Quran.com / qurancdn / everyayah / jsDelivr hadith like the web.

## Navigation
- Tabs (`expo-router/native-tabs`): iOS Liquid Glass / Android Material. `(tabs)/_layout.web.tsx` is a web-preview-only bottom bar.
- Each tab is a native Stack with `useStackOptions()` (large titles on iOS). Feature pages that belong to a tab go in that tab's folder; full-screen experiences (reader, player, qibla) go on the root stack (`src/app/<route>.tsx`) — Expo Router registers them automatically.
- Typed hrefs: `router.push({ pathname: '/surah/[id]', params: { id: '2', ayah: '255' } })`.

## Verify
- `npx tsc --noEmit` (mobile) and `pnpm typecheck && pnpm test` (web, root) must pass.
- `npx expo export --platform ios --platform android` must bundle.
- Visual check on web: `npx expo start --web --port 8091`, then Playwright at 390×844 (all five themes and bn/ar).
- Real devices: Expo Go (everything up to Phase 4) or an EAS development build (widgets, Live Activities).
