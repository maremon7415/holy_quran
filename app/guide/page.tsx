import { GuideHubPage } from '@/components/guide/hub-page'
import { hubMeta } from '@/components/guide/meta'

export const metadata = hubMeta('en')
export default function Page() {
  return <GuideHubPage locale="en" />
}
