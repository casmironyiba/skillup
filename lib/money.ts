export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? 'USD'

export function formatMoney(minor: number, currency = CURRENCY) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format((minor || 0) / 100)
}
