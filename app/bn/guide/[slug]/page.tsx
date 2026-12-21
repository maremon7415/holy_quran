import { GuidePage } from '@/components/guide/guide-page'
import { guideMeta, guideParams, type SlugProps } from '@/components/guide/meta'

export const dynamicParams = false
export const generateStaticParams = guideParams
export const generateMetadata = (p: SlugProps) => guideMeta('bn', p)
export default function Page(p: SlugProps) {
  return <GuidePage locale="bn" {...p} />
}
