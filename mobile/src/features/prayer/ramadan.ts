import { hijriOf } from '@shared/lib/places/hijri'
import type { Ymd } from '@shared/lib/places/dates'

/** Ramadan is the 9th Hijri month (Umm al-Qura). Sehri ends at Fajr, iftar is Maghrib. */
export const isRamadan = (v: Ymd) => hijriOf(v).m === 9
