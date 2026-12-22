'use client'
import { useMemo, useState, useSyncExternalStore } from 'react'
import Link from '@/lib/i18n/link'
import { AnimatePresence, motion } from 'framer-motion'
import { useLang, useMounted, useTx } from '@/lib/lang'
import { useAppStore } from '@/lib/store'
import { usePlans, selectActivePlan } from '@/lib/stores/plans'
import { chapters, readerHref, surahNamesBn } from '@/lib/quran/chapters'
import { dateStr } from '@/lib/hifz/srs'
import {
  TOTAL_AYAHS, daysForPreset, juzSpan, minutesFor, ordToAyah, planCalendar, planStatus, portionEnds, schedule, startAyah,
  type CalendarDay, type Plan, type PlanPreset, type Portion,
} from '@/lib/plans'
import { UiIcon } from '@/components/ui-icon'
import { StarBurst } from '@/components/hifz/star-burst'
import { onRovingKeys, rovingTab } from '@/lib/roving'
import { cn } from '@/lib/utils'

const calm = { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const }
const fadeUp = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: calm }

/** today's local date; re-renders when the day changes (checked every minute and whenever the tab becomes visible) */
function subscribeDay(onChange: () => void) {
  const id = setInterval(onChange, 60_000)
  document.addEventListener('visibilitychange', onChange)
  return () => {
    clearInterval(id)
    document.removeEventListener('visibilitychange', onChange)
  }
}
function useToday(): string {
  return useSyncExternalStore(subscribeDay, dateStr, dateStr)
}

function useSurahName() {
  const lang = useLang()
  return (s: number) => (lang === 'bn' ? surahNamesBn[s - 1] : lang === 'ar' ? chapters[s - 1].nameArabic : chapters[s - 1].nameSimple)
}

function Ring({ pct, size = 120, children }: { pct: number; size?: number; children?: React.ReactNode }) {
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={10} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--primary)" strokeWidth={10} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, pct / 100)) }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

/** "Juz 5" / "Juz 5–6" */
function useJuzLabel() {
  const t = useTx()
  return (p: Pick<Portion, 'from' | 'to'>) => {
    const [a, b] = juzSpan(p)
    const j = t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })
    return a === b ? `${j} ${a}` : `${j} ${a}–${b}`
  }
}

function PortionRange({ p }: { p: Pick<Portion, 'from' | 'to'> }) {
  const sn = useSurahName()
  const { start, end } = portionEnds(p)
  return (
    <span>
      {sn(start[0])} {start[1]} <span className="inline-block text-muted-foreground rtl:rotate-180">→</span> {sn(end[0])} {end[1]}
    </span>
  )
}

const input = 'h-11 w-full rounded-2xl border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'

/* ------------------------------ picker ------------------------------ */
function Picker({ onCreated }: { onCreated?: () => void }) {
  const t = useTx()
  const create = usePlans((s) => s.create)
  const today = useToday()
  const [preset, setPreset] = useState<PlanPreset>('d30')
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(() => new Date(Date.now() + 44 * 86400000).toLocaleDateString('en-CA'))
  const days = daysForPreset(preset, { endDate: end, today, start })
  const sched = useMemo(() => schedule(days), [days])
  const avg = Math.round(TOTAL_AYAHS / days)
  const mins = minutesFor({ ayahs: avg })
  const juz = useJuzLabel()
  const options: { id: PlanPreset; label: string; sub?: string }[] = [
    { id: 'd7', label: t({ en: '7 days', bn: '৭ দিন', ar: '٧ أيام' }) },
    { id: 'd15', label: t({ en: '15 days', bn: '১৫ দিন', ar: '١٥ يومًا' }) },
    { id: 'd30', label: t({ en: '30 days', bn: '৩০ দিন', ar: '٣٠ يومًا' }), sub: t({ en: 'Ramadan · a juz a day', bn: 'রমজান · দিনে এক পারা', ar: 'رمضان · جزء يوميًا' }) },
    { id: 'd60', label: t({ en: '60 days', bn: '৬০ দিন', ar: '٦٠ يومًا' }), sub: t({ en: 'half a juz a day', bn: 'দিনে অর্ধ পারা', ar: 'نصف جزء يوميًا' }) },
    { id: 'd365', label: t({ en: '1 year', bn: '১ বছর', ar: 'سنة' }), sub: t({ en: 'a page-and-a-bit a day', bn: 'দিনে প্রায় দেড় পৃষ্ঠা', ar: 'نحو صفحة ونصف يوميًا' }) },
    { id: 'custom', label: t({ en: 'By a date', bn: 'নির্দিষ্ট তারিখে', ar: 'بحلول تاريخ' }) },
  ]
  return (
    <div>
      <div role="radiogroup" onKeyDown={onRovingKeys} aria-label={t({ en: 'Plan length', bn: 'পরিকল্পনার দৈর্ঘ্য', ar: 'مدة الخطة' })} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <button type="button"
            key={o.id}
            role="radio"
            aria-checked={preset === o.id}
            tabIndex={rovingTab(preset === o.id)}
            onClick={() => setPreset(o.id)}
            className={cn('rounded-2xl border p-3 text-start transition-colors', preset === o.id ? 'border-primary bg-primary/10' : 'border-border bg-surface-2 hover:border-primary/40')}
          >
            <span className="block font-display text-lg leading-tight">{o.label}</span>
            {o.sub && <span className="mt-0.5 block text-xs text-muted-foreground">{o.sub}</span>}
          </button>
        ))}
      </div>

      <div className="mt-4 grid max-w-md gap-3 sm:grid-cols-2">
        <label className="block text-xs text-muted-foreground">
          {t({ en: 'Start date', bn: 'শুরুর তারিখ', ar: 'تاريخ البدء' })}
          <input type="date" min={today} value={start} onChange={(e) => setStart(e.target.value || today)} className={cn(input, 'mt-1 text-foreground')} />
        </label>
        {preset === 'custom' && (
          <label className="block text-xs text-muted-foreground">
            {t({ en: 'Finish by', bn: 'শেষ করার তারিখ', ar: 'الإنهاء بحلول' })}
            <input type="date" min={start} value={end} onChange={(e) => setEnd(e.target.value || start)} className={cn(input, 'mt-1 text-foreground')} />
          </label>
        )}
      </div>

      <p className="mt-4 rounded-2xl bg-surface-2 p-4 text-sm">
        {t({
          en: `${days} day${days === 1 ? '' : 's'} · about ${avg} ayahs (≈ ${mins} min) a day. Day 1: ${juz(sched[0])}.`,
          bn: `${days} দিন · দৈনিক প্রায় ${avg}টি আয়াত (≈ ${mins} মিনিট)। ১ম দিন: ${juz(sched[0])}।`,
          ar: `${days} يومًا · نحو ${avg} آية يوميًا (≈ ${mins} دقيقة). اليوم الأول: ${juz(sched[0])}.`,
        })}
      </p>
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          create({ preset, start, endDate: preset === 'custom' ? end : undefined })
          onCreated?.()
        }}
        className="mt-4 h-12 rounded-full bg-primary px-7 font-semibold text-primary-foreground shadow-lg shadow-primary/25"
      >
        {t({ en: 'Start this plan', bn: 'এই পরিকল্পনা শুরু করুন', ar: 'ابدأ هذه الخطة' })}
      </motion.button>
    </div>
  )
}

/* ------------------------------ today ------------------------------ */
function TodayCard({ plan }: { plan: Plan }) {
  const t = useTx()
  const juz = useJuzLabel()
  const checkOff = usePlans((s) => s.checkOff)
  const extend = usePlans((s) => s.extend)
  const archive = usePlans((s) => s.archive)
  const incrementVersesRead = useAppStore((s) => s.incrementVersesRead)
  const [burst, setBurst] = useState<string | null>(null)
  const today = useToday()
  const st = useMemo(() => planStatus(plan, today), [plan, today])
  const [s, a] = startAyah(st, plan.doneOrd)
  const portion = st.portion

  const markDone = () => {
    if (!portion) return
    incrementVersesRead(portion.ayahs)
    checkOff(plan.id, portion.to)
    setBurst(`d${Date.now()}`)
  }

  if (st.finished) {
    return (
      <motion.div {...fadeUp} className="rounded-3xl bg-gold-soft p-5">
        <StarBurst burst={burst} />
        <div className="flex items-center gap-3">
          <UiIcon name="khatam" size={48} />
          <div>
            <p className="font-display text-xl">{t({ en: 'Khatm complete — barakAllahu feek!', bn: 'খতম সম্পূর্ণ — বারাকাল্লাহু ফীক!', ar: 'تمّت الختمة — بارك الله فيك!' })}</p>
            <p className="text-sm text-muted-foreground">{t({ en: 'May Allah accept it. Start another when you are ready.', bn: 'আল্লাহ কবুল করুন। প্রস্তুত হলে আরেকটি শুরু করুন।', ar: 'تقبّلها الله. ابدأ ختمة أخرى متى شئت.' })}</p>
          </div>
        </div>
        <button type="button" onClick={() => archive(plan.id)} className="mt-4 h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">{t({ en: 'Plan a new khatm', bn: 'নতুন খতম পরিকল্পনা', ar: 'خطّط لختمة جديدة' })}</button>
      </motion.div>
    )
  }

  return (
    <div>
      <StarBurst burst={burst} />
      <AnimatePresence mode="wait" initial={false}>
        {portion ? (
          <motion.div key="today" {...fadeUp} exit={{ opacity: 0 }} className="rounded-3xl border border-primary/30 bg-accent/60 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {st.notStarted ? t({ en: `Starts ${plan.start}`, bn: `শুরু ${plan.start}`, ar: `يبدأ ${plan.start}` }) : t({ en: "Today's portion", bn: 'আজকের অংশ', ar: 'ورد اليوم' })}
              {' · '}
              {t({ en: `Day ${Math.min(st.dayIndex + 1, plan.days)} of ${plan.days}`, bn: `${plan.days} দিনের ${Math.min(st.dayIndex + 1, plan.days)} তম দিন`, ar: `اليوم ${Math.min(st.dayIndex + 1, plan.days)} من ${plan.days}` })}
            </p>
            <p className="mt-1 font-display text-2xl">{juz(portion)}</p>
            <p className="mt-1 text-sm"><PortionRange p={portion} /></p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t({ en: `${portion.ayahs} ayahs · about ${minutesFor(portion)} min`, bn: `${portion.ayahs}টি আয়াত · প্রায় ${minutesFor(portion)} মিনিট`, ar: `${portion.ayahs} آية · نحو ${minutesFor(portion)} دقيقة` })}
              {st.rebalanced && ` · ${t({ en: 're-balanced to catch up', bn: 'পূরণ করতে নতুন করে সাজানো', ar: 'أُعيد توزيعه للّحاق' })}`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={readerHref(s, a)} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition active:scale-95">
                <UiIcon name="read" size={20} /> {t({ en: 'Read now', bn: 'এখনই পড়ুন', ar: 'اقرأ الآن' })}
              </Link>
              <motion.button whileTap={{ scale: 0.97 }} onClick={markDone} className="h-11 rounded-full border border-primary px-5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground">
                {t({ en: 'Mark as read ✓', bn: 'পড়া হয়েছে ✓', ar: 'تمت القراءة ✓' })}
              </motion.button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t({ en: 'Your reading in the reader ticks this off automatically.', bn: 'রিডারে পড়লে এটি নিজে থেকেই টিক পড়ে।', ar: 'تُسجَّل قراءتك في القارئ تلقائيًا.' })}</p>
          </motion.div>
        ) : (
          <motion.div key="done" {...fadeUp} exit={{ opacity: 0 }} className="rounded-3xl border border-border bg-surface-2 p-5">
            <p className="font-display text-xl">{t({ en: 'Today is complete — well done.', bn: 'আজকের অংশ সম্পন্ন — মাশাআল্লাহ।', ar: 'اكتمل ورد اليوم — أحسنت.' })}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {st.aheadDays > 0 ? t({ en: `You are ${st.aheadDays} day${st.aheadDays === 1 ? '' : 's'} ahead of schedule.`, bn: `আপনি সময়সূচির ${st.aheadDays} দিন এগিয়ে।`, ar: `أنت متقدم على الخطة بـ${st.aheadDays} يومًا.` }) : t({ en: 'Come back tomorrow for the next portion.', bn: 'পরের অংশের জন্য আগামীকাল আসুন।', ar: 'عُد غدًا للورد التالي.' })}
            </p>
            <Link href={readerHref(...ordToAyah(plan.doneOrd))} className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">{t({ en: 'Keep reading ahead', bn: 'এগিয়ে পড়তে থাকুন', ar: 'تابع القراءة' })}</Link>
          </motion.div>
        )}
      </AnimatePresence>

      {(st.behindDays > 0 || st.overdue) && (
        <div className="mt-4 rounded-3xl border border-gold/50 bg-gold-soft p-5">
          <p className="font-semibold">
            {st.overdue
              ? t({ en: 'Your plan has passed its end date', bn: 'পরিকল্পনার সময় শেষ হয়ে গেছে', ar: 'تجاوزت خطتك تاريخ انتهائها' })
              : t({ en: `${st.behindDays} day${st.behindDays === 1 ? '' : 's'} behind — no worry, catch up gently.`, bn: `${st.behindDays} দিন পিছিয়ে — চিন্তা নেই, ধীরে ধীরে পূরণ করুন।`, ar: `متأخر ${st.behindDays} يومًا — لا بأس، تدارك ذلك بهدوء.` })}
          </p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {!st.overdue && (
              <li>• {t({ en: `The ${st.remainingAyahs.toLocaleString()} ayahs left are spread over the ${st.remainingDays} day${st.remainingDays === 1 ? '' : 's'} that remain, so today's portion is a little bigger.`, bn: `বাকি ${st.remainingAyahs.toLocaleString()}টি আয়াত অবশিষ্ট ${st.remainingDays} দিনে ভাগ করা হয়েছে, তাই আজকের অংশ একটু বড়।`, ar: `وُزّعت الآيات المتبقية (${st.remainingAyahs.toLocaleString()}) على الأيام الـ${st.remainingDays} الباقية، لذا ورد اليوم أكبر قليلًا.` })}</li>
            )}
            <li>• {t({ en: `Or add ${Math.max(1, st.extendBy)} day${st.extendBy === 1 ? '' : 's'} and keep your original pace.`, bn: `অথবা ${Math.max(1, st.extendBy)} দিন বাড়িয়ে আগের গতিতে চলুন।`, ar: `أو أضف ${Math.max(1, st.extendBy)} يومًا وحافظ على وتيرتك.` })}</li>
          </ul>
          <button type="button" onClick={() => extend(plan.id, Math.max(1, st.extendBy))} className="mt-3 h-10 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
            {t({ en: `Add ${Math.max(1, st.extendBy)} days`, bn: `${Math.max(1, st.extendBy)} দিন যোগ করুন`, ar: `أضف ${Math.max(1, st.extendBy)} يومًا` })}
          </button>
        </div>
      )}
    </div>
  )
}

/* ----------------------------- calendar ----------------------------- */
const CELL: Record<CalendarDay['state'], string> = {
  done: 'bg-primary text-primary-foreground',
  partial: 'bg-primary/35 text-foreground',
  today: 'border-2 border-gold bg-gold-soft text-foreground',
  missed: 'bg-destructive/15 text-destructive',
  future: 'bg-muted text-muted-foreground',
}

function Calendar({ plan }: { plan: Plan }) {
  const t = useTx()
  const juz = useJuzLabel()
  const [sel, setSel] = useState<number | null>(null)
  const today = useToday()
  const cells = useMemo(() => planCalendar(plan, today), [plan, today])
  const dense = plan.days > 62
  const chosen = sel != null ? cells[sel] : null
  const stateName: Record<CalendarDay['state'], string> = {
    done: t({ en: 'done', bn: 'সম্পন্ন', ar: 'تم' }),
    partial: t({ en: 'partly read', bn: 'আংশিক', ar: 'جزئي' }),
    today: t({ en: 'today', bn: 'আজ', ar: 'اليوم' }),
    missed: t({ en: 'missed', bn: 'বাদ', ar: 'فائت' }),
    future: t({ en: 'upcoming', bn: 'আসন্ন', ar: 'قادم' }),
  }
  return (
    <section aria-label={t({ en: 'Progress calendar', bn: 'অগ্রগতির ক্যালেন্ডার', ar: 'تقويم التقدّم' })}>
      <div className={cn('flex flex-wrap', dense ? 'gap-1' : 'gap-1.5')}>
        {cells.map((c) => (
          <button type="button"
            key={c.index}
            onClick={() => setSel(sel === c.index ? null : c.index)}
            aria-pressed={sel === c.index}
            aria-label={`${t({ en: 'Day', bn: 'দিন', ar: 'يوم' })} ${c.index + 1}, ${c.date}, ${juz(c.portion)}, ${stateName[c.state]}`}
            title={`${c.index + 1} · ${c.date}`}
            className={cn('grid place-items-center rounded-lg text-[10px] font-medium tabular-nums transition-shadow', dense ? 'h-3.5 w-3.5 rounded-[4px]' : 'h-8 min-w-8 px-1', CELL[c.state], sel === c.index && 'ring-2 ring-ring ring-offset-1 ring-offset-background')}
          >
            {dense ? '' : c.index + 1}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        {(['done', 'partial', 'today', 'missed', 'future'] as const).map((k) => (
          <span key={k}><i className={cn('me-1 inline-block h-2.5 w-2.5 rounded align-middle', CELL[k].split(' ')[0], k === 'today' && 'border border-gold')} />{stateName[k]}</span>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {chosen && (
          <motion.div key={chosen.index} {...fadeUp} exit={{ opacity: 0 }} className="mt-3 rounded-2xl border border-border bg-surface-2 p-4 text-sm">
            <p className="font-semibold">{t({ en: `Day ${chosen.index + 1}`, bn: `দিন ${chosen.index + 1}`, ar: `اليوم ${chosen.index + 1}` })} · {chosen.date} · {stateName[chosen.state]}</p>
            <p className="mt-1">{juz(chosen.portion)} · <PortionRange p={chosen.portion} /></p>
            <Link href={readerHref(...ordToAyah(chosen.portion.from))} className="mt-2 inline-block text-primary underline-offset-4 hover:underline">{t({ en: 'Open in the reader', bn: 'রিডারে খুলুন', ar: 'افتح في القارئ' })}</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ------------------------------ active ------------------------------ */
function Active({ plan }: { plan: Plan }) {
  const t = useTx()
  const archive = usePlans((s) => s.archive)
  const remove = usePlans((s) => s.remove)
  const [confirmDel, setConfirmDel] = useState(false)
  const today = useToday()
  const st = useMemo(() => planStatus(plan, today), [plan, today])
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
        <div className="flex items-center gap-5">
          <Ring pct={st.percent} size={128}>
            <div>
              <p className="font-display text-3xl tabular-nums leading-none">{st.percent}%</p>
              <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">{plan.doneOrd.toLocaleString()}/{TOTAL_AYAHS.toLocaleString()}</p>
            </div>
          </Ring>
          <div className="text-sm">
            <p className="text-muted-foreground">{t({ en: 'Day', bn: 'দিন', ar: 'يوم' })}</p>
            <p className="font-display text-2xl tabular-nums">{Math.min(st.dayIndex + 1, plan.days)}<span className="text-base text-muted-foreground"> / {plan.days}</span></p>
            <p className="mt-1 text-xs text-muted-foreground">{t({ en: `${st.remainingAyahs.toLocaleString()} ayahs left`, bn: `${st.remainingAyahs.toLocaleString()}টি আয়াত বাকি`, ar: `بقيت ${st.remainingAyahs.toLocaleString()} آية` })}</p>
          </div>
        </div>
        <TodayCard plan={plan} />
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">{t({ en: 'Progress calendar', bn: 'অগ্রগতির ক্যালেন্ডার', ar: 'تقويم التقدّم' })}</h3>
        <Calendar plan={plan} />
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4 text-xs">
        <span className="ms-auto" />
        <button type="button" onClick={() => archive(plan.id)} className="text-muted-foreground hover:text-foreground">{t({ en: 'Archive', bn: 'আর্কাইভ', ar: 'أرشفة' })}</button>
        {confirmDel ? (
          <button type="button" onClick={() => remove(plan.id)} className="font-semibold text-destructive">{t({ en: 'Confirm delete', bn: 'মুছে ফেলুন', ar: 'تأكيد الحذف' })}</button>
        ) : (
          <button type="button" onClick={() => setConfirmDel(true)} className="text-muted-foreground hover:text-destructive">{t({ en: 'Delete', bn: 'মুছুন', ar: 'حذف' })}</button>
        )}
      </div>
    </div>
  )
}

export function PlanHome() {
  const t = useTx()
  const mounted = useMounted()
  const plans = usePlans((s) => s.plans)
  const activeId = usePlans((s) => s.activeId)
  const restore = usePlans((s) => s.restore)
  const [creating, setCreating] = useState(false)
  if (!mounted) return <div className="shimmer h-64 rounded-3xl" />
  const active = selectActivePlan({ plans, activeId })
  const past = plans.filter((p) => p.id !== active?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <div>
      <div className="card-soft relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-7">
        <div className="bg-pattern pointer-events-none absolute inset-0" />
        <div className="relative">
          {active && !creating ? (
            <Active plan={active} />
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground">{t({ en: 'Choose how fast you would like to finish the Quran.', bn: 'কত দিনে কুরআন শেষ করতে চান তা বেছে নিন।', ar: 'اختر المدة التي تريد أن تختم فيها القرآن.' })}</p>
              <Picker onCreated={() => setCreating(false)} />
              {active && <button type="button" onClick={() => setCreating(false)} className="mt-3 block text-xs text-muted-foreground underline">{t({ en: 'Back to my current plan', bn: 'চলমান পরিকল্পনায় ফিরুন', ar: 'العودة إلى خطتي الحالية' })}</button>}
            </>
          )}
        </div>
      </div>
      {active && !creating && (
        <button type="button" onClick={() => setCreating(true)} className="mt-3 text-xs text-muted-foreground underline-offset-4 hover:underline">{t({ en: 'Start a different plan (archives this one)', bn: 'ভিন্ন পরিকল্পনা শুরু করুন (এটি আর্কাইভ হবে)', ar: 'ابدأ خطة أخرى (تُؤرشف هذه)' })}</button>
      )}
      {past.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold">{t({ en: 'Earlier plans', bn: 'আগের পরিকল্পনা', ar: 'الخطط السابقة' })}</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {past.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="flex items-center gap-2"><UiIcon name="khatam" size={24} className={p.finishedAt ? '' : 'opacity-40 grayscale'} />{p.days} {t({ en: 'days', bn: 'দিন', ar: 'يومًا' })} · {p.start}</span>
                <span className={p.finishedAt ? 'font-medium text-gold' : 'text-muted-foreground'}>{p.finishedAt ? t({ en: 'Completed', bn: 'সম্পন্ন', ar: 'مكتملة' }) : `${Math.round((p.doneOrd / TOTAL_AYAHS) * 100)}%`}</span>
                {!p.finishedAt && <button type="button" onClick={() => { restore(p.id); setCreating(false) }} className="text-xs text-primary hover:underline">{t({ en: 'Resume', bn: 'চালু করুন', ar: 'متابعة' })}</button>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
