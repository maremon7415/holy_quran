import { prophetMeta, prophetParams, type SlugProps } from '@/components/guide/meta'
import { ProphetPage } from '@/components/guide/prophet-pages'

export const dynamicParams = false
export const generateStaticParams = prophetParams
export const generateMetadata = (p: SlugProps) => prophetMeta('bn', p)
export default function Page(p: SlugProps) {
  return <ProphetPage locale="bn" {...p} />
}
