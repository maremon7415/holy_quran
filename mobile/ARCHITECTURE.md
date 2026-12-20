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

## Native extras (development / store builds only)
None of this exists in Expo Go or on web — `src/features/native/availability.ts` checks for each native module and every caller no-ops without it. Pure logic lives in `src/features/native/model.ts` + `links.ts` (unit-tested: `tests/unit/mobile-native-*.test.ts`); `native-extras.tsx` (mounted in the root layout) wires it to the OS.

| Feature | Where | Notes |
| --- | --- | --- |
| Home-screen widgets "Next prayer" (iOS small/medium + lock-screen circular/rectangular/inline; Android 4×2) and "Ayah of the day" (iOS medium/large; Android 4×2) | `src/widgets/*.ios.tsx` / `*.android.tsx` (`expo-widgets`, `'widget'` functions: only `@expo/ui` components, no hooks, no outside variables), data in `features/native/widgets-sync.ts` | iOS gets a WidgetKit timeline (each prayer, 30 min before, midnight, ~3 days, then a "open the app" entry). Android Glance has no timeline: the widget gets every upcoming time and picks "next" when drawn. Re-synced on launch, foreground, location/method/madhab/language/theme change and by the background task. |
| Live prayer countdown | iOS: `src/widgets/prayer-countdown.ios.tsx` (Live Activity: lock screen + Dynamic Island compact/expanded/minimal). Android: `native-modules/PrayerCountdownModule.kt` (inline Expo module, ongoing notification with a counting-down chronometer, Android 16 "Live Update" chip) + `plugins/with-prayer-countdown.js` (alarm receiver). Logic: `features/native/countdown.ts`; UI: `screens/prayer/live-countdown-card.tsx` | "Start automatically" = 30 min before each prayer. Android posts it from AlarmManager even when the app is closed; iOS can only start a Live Activity while the app is in the foreground (no push server), so there it starts whenever the app is open inside that window. Ends ~10 min after the prayer time. |
| Siri / Shortcuts / Spotlight | `app-intents/*.swift` (`expo-app-intents`, inline Swift): "Next prayer" (spoken answer, no app launch), "Open Qibla", "Open Tasbih", "Continue reading", "Play Surah <name>" | JS side in `native-extras.tsx` (`useAppIntents`), catalogs `surah` (114, en/ar/bn names) and `prayer` (next times, refreshed each sync). |
| App-icon quick actions | `expo-quick-actions` (iOS + Android): Continue reading, Qibla, Tasbih, Prayer times | Android icons: `assets/shortcuts/` (app.json `androidIcons`). Links are parsed through `links.ts` allow-list. |
| Notification sounds | `assets/sounds/noor_azan.caf` / `noor_azan_android.mp3`, `noor_chime.*` — original tones generated by `scripts/make-notification-tones.py` (numpy + ffmpeg, no third-party audio) | Registered via the expo-notifications `sounds` plugin option; `CUSTOM_SOUND_FILE` in `features/notifications/scheduler.ts`. Android channels are immutable: if a channel was created before with the default sound, reinstall (or clear app data) to hear the new one. |
| Background refresh | `features/native/background.ts` (`expo-background-task`, ~hourly at the OS's discretion) | Extends the widget timeline, redraws Android widgets, rebuilds countdown alarms, ends stale Live Activities. |

Build a dev client: `npx eas-cli@latest build --profile development --platform ios` (or `android`), install it, then `npx expo start --dev-client`. Local alternative: `npx expo run:ios` / `run:android` (needs Xcode / Android SDK; do not commit the generated `ios/` `android/`).

Test on device:
- Widgets: set a location in the app, background it, add "Next prayer" / "Ayah of the day" from the home-screen widget gallery (iOS also the lock screen). Change language/theme in the app → widgets follow after returning to the home screen. Leave the phone for a few hours → the "next prayer" should advance on its own.
- Live countdown: Prayer tab → "Start live countdown" → lock the phone (iOS: also check the Dynamic Island on a Pro model). Turn on "Start automatically", then open the app within 30 min of a prayer (iOS) / just wait with the app closed (Android, allow exact alarms if asked by the system).
- Siri: "Hey Siri, next prayer time in Noor Quran", "Play Surah Yaseen in Noor Quran", or the Shortcuts app → Noor Quran.
- Quick actions: long-press the app icon.
- Sounds: Prayer tab → settings → enable a reminder with Azan/Chime → "send test notification".

## Release checklist
- **EAS project**: run `eas init` in `mobile/` (writes `extra.eas.projectId`), then `eas update:configure` (adds `updates.url`). `app.json` ships with `updates.enabled: false` so builds work without a projectId — remove that key once the url exists. `runtimeVersion` uses the `appVersion` policy: bump `version` whenever native code changes. Channels: `development`, `preview`, `production` (eas.json); simulator builds use the `development-simulator` profile.
- **Store credentials**: Apple Developer team + App Store Connect API key, Google Play service account (`eas credentials`, `eas submit`). Production Android builds are `.aab`.
- **Privacy policy URL**: required by both stores (and for the account/sync feature); `ios.privacyManifests` already declares required-reason APIs and email + user ID collection (linked, app functionality, no tracking). Keep the store "data safety" / "App privacy" answers in line with it.
- **Universal / App Links** (web `app/.well-known/*`, served by the Next.js app on noorquran.io):
  - `APPLE_TEAM_ID` — Apple Team ID, used in `/.well-known/apple-app-site-association` (placeholder `TEAMID_PLACEHOLDER` until set).
  - `ANDROID_SHA256_CERT_FINGERPRINTS` — comma-separated SHA-256 fingerprints of the Play App Signing key (and upload key when testing), used in `/.well-known/assetlinks.json`.
  - Paths are mapped to screens by `src/features/native/web-links.ts` via `src/app/+native-intent.tsx`; keep `ios.associatedDomains`, android `intentFilters` and the web route handlers in sync.
- **Android exact alarms**: the countdown / azan alarms use `SCHEDULE_EXACT_ALARM` and fall back to inexact alarms when the user has not granted it (`canScheduleExactAlarms()`); declare the permission use in Play Console. `USE_EXACT_ALARM` was not chosen because it needs Play's alarm/clock-app policy approval.
- **Localization**: system dialogs and the app name come from `locales/{en,bn,ar}.json` (`CFBundleAllowMixedLocalizations`).
