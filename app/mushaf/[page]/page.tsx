import { MushafPageView, mushafMeta, mushafParams, type MushafProps } from '@/components/mushaf/pages'

export const dynamicParams = true
export const revalidate = 604800
export const generateStaticParams = mushafParams
export const generateMetadata = (p: MushafProps) => mushafMeta(p)
export default function Page(p: MushafProps) {
  return <MushafPageView {...p} />
}
