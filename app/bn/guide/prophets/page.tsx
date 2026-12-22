import { prophetsMeta } from '@/components/guide/meta'
import { ProphetsPage } from '@/components/guide/prophet-pages'

export const metadata = prophetsMeta('bn')
export default function Page() {
  return <ProphetsPage locale="bn" />
}
