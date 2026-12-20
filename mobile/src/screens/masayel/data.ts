import raw from '@shared/public/data/masayel.json'
import type { Masala } from '@shared/lib/content/masayel'
import type { IconName } from '@/components/ui'

/** bundled copy of the website's masayel.json (public/data), so it works offline */
export const masayel = raw as Masala[]
export const masalaById = (id: string) => masayel.find((m) => m.id === id)
export const categoryIcon = (cat: string): IconName => (cat === 'Salah' ? 'prayer' : cat === 'Sawm' ? 'moon' : cat === 'Zakat' ? 'chart' : cat === 'Hajj' ? 'kaaba' : 'heart')
