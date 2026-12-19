import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { WeightUnit } from '@shared/lib/zakat/calc'

export interface ZakatForm {
  currency: string
  basis: 'gold' | 'silver'
  cash: string
  bank: string
  goldAmount: string
  goldUnit: WeightUnit
  goldPrice: string
  silverAmount: string
  silverUnit: WeightUnit
  silverPrice: string
  business: string
  receivables: string
  investments: string
  liabilities: string
}
const empty: ZakatForm = { currency: '৳', basis: 'silver', cash: '', bank: '', goldAmount: '', goldUnit: 'vori', goldPrice: '', silverAmount: '', silverUnit: 'vori', silverPrice: '', business: '', receivables: '', investments: '', liabilities: '' }

interface Store extends ZakatForm {
  set: (p: Partial<ZakatForm>) => void
  clear: () => void
}
/** The form is remembered on the device (prices and currency especially), never synced. */
export const useZakatForm = create<Store>()(
  persist(
    (set, get) => ({
      ...empty,
      set: (p) => set(p),
      clear: () => set({ ...empty, currency: get().currency, goldPrice: get().goldPrice, silverPrice: get().silverPrice, basis: get().basis }),
    }),
    { name: 'noor-zakat', version: 1 },
  ),
)
