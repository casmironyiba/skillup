import Stripe from 'stripe'

if (typeof window !== 'undefined') {
  throw new Error('lib/stripe.ts is server-only. Never import it from a client component.')
}

let client: Stripe | null = null

// Created on first use, so merely importing this file can't fail `next build` when the key isn't set
export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set')
    client = new Stripe(key, {
      // apiVersion: '2025-07-30.basil',
      maxNetworkRetries: 2, // retries transient network errors, which matters on a flaky connection
      timeout: 20_000,
    })
  }
  return client
}

// Kept so any existing `import { stripe } from '@/lib/stripe'` (for example your webhook) keeps working
export const stripe: Stripe = new Proxy({} as Stripe, {
  get: (_target, prop) => Reflect.get(getStripe(), prop),
})

// Stripe wants integers in the currency's smallest unit
const ZERO_DECIMAL = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
])
const THREE_DECIMAL = new Set(['BHD', 'JOD', 'KWD', 'OMR', 'TND'])

export function toMinorUnits(amount: number, currency: string): number {
  const value = Number(amount)
  if (!Number.isFinite(value) || value < 0) throw new Error(`Invalid amount: ${amount}`)
  const c = String(currency).toUpperCase()
  if (ZERO_DECIMAL.has(c)) return Math.round(value)
  if (THREE_DECIMAL.has(c)) return Math.round(value * 100) * 10 // Stripe requires the last digit to be 0
  return Math.round(value * 100)
}

// The reverse, for checking amounts in your webhook
export function fromMinorUnits(minor: number, currency: string): number {
  const c = String(currency).toUpperCase()
  if (ZERO_DECIMAL.has(c)) return minor
  if (THREE_DECIMAL.has(c)) return minor / 1000
  return minor / 100
}


