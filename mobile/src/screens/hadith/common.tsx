import { View } from 'react-native'
import type { Grade, GradeCategory } from '@shared/lib/hadith/grades'
import { GRADE_LABEL } from '@shared/lib/hadith/grades'
import type { CollectionMeta } from '@shared/lib/hadith/collections'
import { HadithFetchError } from '@/features/hadith/api'
import { StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { Pill } from '../more/kit'

export function HadithError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useI18n()
  const offline = error instanceof HadithFetchError && error.offline
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <StateView
        icon={offline ? 'lantern' : 'hands'}
        title={offline ? t({ en: 'You seem to be offline', bn: 'আপনি অফলাইনে আছেন', ar: 'يبدو أنك غير متصل' }) : t({ en: 'Could not load this hadith', bn: 'হাদিসটি লোড করা যায়নি', ar: 'تعذّر تحميل الحديث' })}
        body={offline ? t({ en: 'Hadith texts are fetched on demand. Connect to the internet and try again — hadiths you have opened before stay available.', bn: 'হাদিসের টেক্সট প্রয়োজনমতো ডাউনলোড হয়। ইন্টারনেটে সংযুক্ত হয়ে আবার চেষ্টা করুন — আগে খোলা হাদিস অফলাইনেও পাবেন।', ar: 'تُحمَّل نصوص الأحاديث عند الطلب. اتصل بالإنترنت وأعد المحاولة.' }) : t({ en: 'The hadith server did not answer. Please try again in a moment.', bn: 'হাদিস সার্ভার সাড়া দেয়নি। একটু পরে আবার চেষ্টা করুন।', ar: 'لم يستجب الخادم. حاول مجددًا.' })}
        action={t({ en: 'Try again', bn: 'আবার চেষ্টা করুন', ar: 'أعد المحاولة' })}
        onAction={onRetry}
      />
    </View>
  )
}

const TONE: Record<GradeCategory, 'primary' | 'gold' | 'danger' | 'muted'> = { sahih: 'primary', hasan: 'gold', daif: 'danger', other: 'muted' }

export function GradePills({ grades }: { grades: Grade[] }) {
  const { t } = useI18n()
  const { c } = useTheme()
  if (!grades.length) return null
  return (
    <View style={{ gap: space.xs + 2 }}>
      {grades.slice(0, 4).map((g, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          <Pill label={t(GRADE_LABEL[g.category])} tone={TONE[g.category]} />
          <Txt variant="caption" tone="muted" style={{ flexShrink: 1, color: c.mutedForeground }}>
            {g.grader}
            {g.grade && !/^(sahih|hasan|da['’]?if)/i.test(g.grade) ? ` · ${g.grade}` : ''}
          </Txt>
        </View>
      ))}
    </View>
  )
}

export const AUTH_LABEL = {
  consensus: { en: 'Authentic by consensus', bn: 'ঐকমত্যে সহীহ', ar: 'صحيح بالإجماع' },
  graded: { en: 'Graded individually', bn: 'আলাদা মান সহ', ar: 'مُدرجة الأحكام' },
  mixed: { en: 'Mixed strength', bn: 'মিশ্র মান', ar: 'متفاوتة' },
  selection: { en: 'Selected hadith', bn: 'নির্বাচিত হাদিস', ar: 'مختارات' },
} as const

export const cardRadius = radius.xl
export const collName = (m: CollectionMeta, t: (v: CollectionMeta['name']) => string) => t(m.name)
