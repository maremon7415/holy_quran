'use client'
import { useId } from 'react'
import { useMounted, useTx } from '@/lib/lang'
import { MOON, moonSettingText } from '@/lib/places/moon-text'
import { MOON_SETTINGS } from '@/lib/places/moon'
import { setMoonSetting, useMoonSetting, useMoonShift } from '@/lib/stores/moon'
import { cn } from '@/lib/utils'

/** The Hijri-date setting: one control, used wherever a page shows the reader's own Hijri date. */
export function MoonSettingControl({ className, title = true }: { className?: string; title?: boolean }) {
  const mounted = useMounted()
  const t = useTx()
  const id = useId()
  const setting = useMoonSetting()
  const shift = useMoonShift()
  // the place is only known in the browser; until then nothing is marked as chosen
  const current = mounted ? setting : null
  return (
    <div role="group" aria-labelledby={id} className={className} data-testid="moon-setting">
      <p id={id} className={title ? 'mb-2 text-sm font-semibold' : 'sr-only'}>{t(MOON.title)}</p>
      <div className="flex flex-wrap gap-2">
        {MOON_SETTINGS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={current === s}
            onClick={() => setMoonSetting(s)}
            className={cn('min-h-10 rounded-full border px-4 text-sm font-medium transition-colors', current === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent')}
          >
            {t(moonSettingText(s))}
            {s === 'auto' && current === 'auto' ? <span className="font-normal opacity-85"> · {t(moonSettingText(shift))}</span> : null}
          </button>
        ))}
      </div>
      <p className="mt-2 max-w-prose text-xs leading-relaxed text-muted-foreground">{t(MOON.note)}</p>
    </div>
  )
}
