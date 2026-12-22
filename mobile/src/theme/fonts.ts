// one import per face: a package's index requires every weight and italic, and each of those would ship in the app
import type { ArabicFont } from '@shared/lib/stores/reader'
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular'
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium'
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold'
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold'
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold'
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold'
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold'
import { HindSiliguri_400Regular } from '@expo-google-fonts/hind-siliguri/400Regular'
import { HindSiliguri_500Medium } from '@expo-google-fonts/hind-siliguri/500Medium'
import { HindSiliguri_600SemiBold } from '@expo-google-fonts/hind-siliguri/600SemiBold'
import { HindSiliguri_700Bold } from '@expo-google-fonts/hind-siliguri/700Bold'
import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran/400Regular'
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular'
import { Amiri_700Bold } from '@expo-google-fonts/amiri/700Bold'
import { ScheherazadeNew_400Regular } from '@expo-google-fonts/scheherazade-new/400Regular'
import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular'
import { NotoNaskhArabic_500Medium } from '@expo-google-fonts/noto-naskh-arabic/500Medium'
import { NotoNaskhArabic_600SemiBold } from '@expo-google-fonts/noto-naskh-arabic/600SemiBold'
import { NotoNaskhArabic_700Bold } from '@expo-google-fonts/noto-naskh-arabic/700Bold'
import { Lateef_400Regular } from '@expo-google-fonts/lateef/400Regular'

/** Loaded behind the splash screen: everything the first screen can need. */
const coreFonts = {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  HindSiliguri_400Regular,
  HindSiliguri_500Medium,
  HindSiliguri_600SemiBold,
  HindSiliguri_700Bold,
  AmiriQuran_400Regular,
  Amiri_700Bold,
}
const arabicUiFonts = { NotoNaskhArabic_400Regular, NotoNaskhArabic_500Medium, NotoNaskhArabic_600SemiBold, NotoNaskhArabic_700Bold }
/** the other Quran faces of the reader settings, and the tafsir / mushaf jump list */
const readerFonts = { ScheherazadeNew_400Regular, Lateef_400Regular, Amiri_400Regular }

/** Every face the app uses. */
export const appFonts = { ...coreFonts, ...arabicUiFonts, ...readerFonts }

/** What has to be ready before the first frame for this reader's language and Quran font (the rest follows right after). */
export function launchFonts(p: { lang: string; quranFont: ArabicFont; onboarded: boolean }): Partial<typeof appFonts> {
  // the welcome tour shows every language
  if (!p.onboarded) return appFonts
  return {
    ...coreFonts,
    ...(p.lang === 'ar' || p.quranFont === 'noto-naskh' ? arabicUiFonts : null),
    ...(p.quranFont === 'scheherazade' ? { ScheherazadeNew_400Regular } : p.quranFont === 'indopak' ? { Lateef_400Regular } : null),
  }
}
