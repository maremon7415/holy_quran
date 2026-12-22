import { GuideHubPage } from '@/components/guide/hub-page'
import { hubMeta } from '@/components/guide/meta'

export const metadata = hubMeta('bn')
export default function Page() {
  return <GuideHubPage locale="bn" />
}
