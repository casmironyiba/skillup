// hooks/transactions.ts
// Same exports as the old Firebase version, now backed by GET /api/billing.
// The API identifies the student from the session, so the userId argument is only used to skip the request when
// nobody is signed in. Prefer the billing page's own data for new code; this file exists so older imports keep working.
import { useCallback, useEffect, useState } from 'react'

export interface Transaction {
  id: string
  type: 'purchase' | 'subscription' | 'payout'
  status: 'pending' | 'success' | 'failed' | 'refunded'
  amount: number
  currency: string
  courseId?: string
  courseName?: string
  subscriptionType?: string
  instructor?: string
  paymentMethod?: string
  gateway?: string
  invoiceUrl?: string
  paymentIntentId?: string
  nextBilling?: Date
  createdAt: Date
}

interface ApiTx {
  id: string
  type: Transaction['type']
  status: Transaction['status']
  amount: number
  currency: string
  title: string
  subtitle?: string
  courseId?: string
  gateway?: string
  paymentMethod?: string
  reference?: string
  invoiceUrl?: string
  nextBilling?: string
  createdAt?: string
}

interface ApiSummary {
  spent: { currency: string; amount: number }[]
  success: number
  pending: number
  failed: number
  total: number
  coursesOwned: number
}

const toTransaction = (t: ApiTx): Transaction => ({
  id: t.id,
  type: t.type,
  status: t.status,
  amount: t.amount,
  currency: t.currency,
  courseId: t.courseId,
  courseName: t.type === 'purchase' ? t.title : undefined,
  subscriptionType: t.type === 'subscription' ? t.title : undefined,
  instructor: t.subtitle,
  paymentMethod: t.paymentMethod,
  gateway: t.gateway,
  invoiceUrl: t.invoiceUrl,
  paymentIntentId: t.reference,
  nextBilling: t.nextBilling ? new Date(t.nextBilling) : undefined,
  createdAt: t.createdAt ? new Date(t.createdAt) : new Date(0),
})

async function fetchAll(signal?: AbortSignal) {
  const res = await fetch('/api/billing?period=all&limit=5000&page=1', { cache: 'no-store', signal })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.message || `Request failed (${res.status})`)
  return body as { transactions: ApiTx[]; summary: ApiSummary }
}

/** The signed-in student's transactions, newest first. */
export function useGetTransactions(userId?: string) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(!!userId)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!userId) {
      setTransactions([])
      setIsLoading(false)
      return
    }
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)
    fetchAll(controller.signal)
      .then((r) => setTransactions(r.transactions.map(toTransaction)))
      .catch((e) => e?.name !== 'AbortError' && setError(e?.message || 'Failed to load transactions'))
      .finally(() => !controller.signal.aborted && setIsLoading(false))
    return () => controller.abort()
  }, [userId, tick])

  // Unlike the old version, this really reloads the data
  const refetch = useCallback(() => setTick((n) => n + 1), [])

  return { transactions, isLoading, error, refetch }
}

/** One transaction by id, if it belongs to the signed-in student. */
export function useGetTransaction(transactionId?: string) {
  const { transactions, isLoading, error } = useGetTransactions(transactionId ? 'me' : '')
  const transaction = transactionId ? transactions.find((t) => t.id === transactionId) ?? null : null
  return { transaction, isLoading, error: error ?? (!isLoading && transactionId && !transaction ? 'Transaction not found' : null) }
}

/** Totals across all time. totalSpent is in the student's main currency. */
export function useTransactionStats(userId?: string) {
  const [stats, setStats] = useState({
    totalSpent: 0,
    totalTransactions: 0,
    successfulTransactions: 0,
    pendingTransactions: 0,
    failedTransactions: 0,
    activeSubscriptions: 0,
    activeCourses: 0,
  })
  const [isLoading, setIsLoading] = useState<boolean>(!!userId)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setIsLoading(false)
      return
    }
    const controller = new AbortController()
    setIsLoading(true)
    fetchAll(controller.signal)
      .then(({ transactions, summary }) => {
        const paid = transactions.filter((t) => t.status === 'success')
        setStats({
          totalSpent: summary.spent[0]?.amount ?? 0,
          totalTransactions: summary.total,
          successfulTransactions: summary.success,
          pendingTransactions: summary.pending,
          failedTransactions: summary.failed,
          activeSubscriptions: paid.filter((t) => t.type === 'subscription').length,
          activeCourses: summary.coursesOwned,
        })
      })
      .catch((e) => e?.name !== 'AbortError' && setError(e?.message || 'Failed to calculate statistics'))
      .finally(() => !controller.signal.aborted && setIsLoading(false))
    return () => controller.abort()
  }, [userId])

  return { stats, isLoading, error }
}

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(amount)
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`
  }
}

export const formatTransactionDate = (date: Date | string): string =>
  new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(date))
