'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Wallet, Receipt, Users, RotateCcw, Search } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { formatMoney } from '@/lib/money'

interface Payment {
  id: string; buyerName: string; buyerEmail: string; courseTitle: string
  instructorName: string; amount: number; platformFee: number; net: number
  status: 'paid' | 'pending' | 'refunded' | 'failed'; paymentRef: string; createdAt: string
}

interface PaymentsData {
  payments: Payment[]
  total: number
  pages: number
  stats: {
    gross: number; platformFees: number; owedToInstructors: number; paidOrders: number
    refundedCount: number; refundedAmount: number; pendingCount: number; failedCount: number
  }
  topInstructors: { instructorId: string; name: string; sales: number; gross: number; net: number }[]
}

const STATUS_STYLE: Record<string, string> = {
  paid: 'bg-green-100 text-green-700',
  pending: 'bg-yellow-100 text-yellow-700',
  refunded: 'bg-orange-100 text-orange-700',
  failed: 'bg-red-100 text-red-700',
}

export default function PaymentsDashboard() {
  const { loading: authLoading, userType } = useAuth()
  const router = useRouter()
  const [data, setData] = useState<PaymentsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!authLoading && userType !== 'admin') router.push('/dashboard')
  }, [authLoading, userType, router])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (status) params.set('status', status)
      if (search) params.set('search', search)
      const res = await fetch(`/api/admin/payments?${params}`)
      const json = await res.json().catch(() => null)
      if (!res.ok) throw new Error(json?.error ?? 'Failed to load payments')
      setData(json)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load payments')
    } finally {
      setLoading(false)
    }
  }, [page, status, search])

  useEffect(() => {
    if (userType === 'admin') load()
  }, [userType, load])

  if (authLoading || userType !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-green-600" />
      </div>
    )
  }

  const s = data?.stats
  const cards = [
    { label: 'Gross revenue', value: s ? formatMoney(s.gross) : '—', icon: Wallet, box: 'bg-blue-100', ico: 'text-blue-600' },
    { label: 'Platform fees', value: s ? formatMoney(s.platformFees) : '—', icon: Receipt, box: 'bg-green-100', ico: 'text-green-600' },
    { label: 'Owed to instructors', value: s ? formatMoney(s.owedToInstructors) : '—', icon: Users, box: 'bg-purple-100', ico: 'text-purple-600' },
    { label: 'Refunded', value: s ? `${s.refundedCount} (${formatMoney(s.refundedAmount)})` : '—', icon: RotateCcw, box: 'bg-orange-100', ico: 'text-orange-600' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-600">All course purchases, platform fees and instructor earnings</p>
        </div>

        {error && <div className="p-4 rounded-lg bg-red-50 text-red-800">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map(({ label, value, icon: Icon, box, ico }) => (
            <div key={label} className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">{label}</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
                </div>
                <div className={`${box} p-3 rounded-lg`}>
                  <Icon className={`w-6 h-6 ${ico}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {data && data.topInstructors.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Top instructors by earnings</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="py-2 pr-4 font-medium">Instructor</th>
                    <th className="py-2 pr-4 font-medium text-right">Sales</th>
                    <th className="py-2 pr-4 font-medium text-right">Gross</th>
                    <th className="py-2 font-medium text-right">Net to instructor</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topInstructors.map((i) => (
                    <tr key={i.instructorId} className="border-b last:border-b-0">
                      <td className="py-2 pr-4 text-gray-900">{i.name}</td>
                      <td className="py-2 pr-4 text-right text-gray-600">{i.sales}</td>
                      <td className="py-2 pr-4 text-right text-gray-600">{formatMoney(i.gross)}</td>
                      <td className="py-2 text-right font-medium text-gray-900">{formatMoney(i.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-bold text-gray-900">Transactions</h2>
            <div className="flex flex-wrap gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setPage(1)
                  setSearch(searchInput.trim())
                }}
                className="flex gap-2"
              >
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Buyer name, email or payment ref"
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-64 focus:ring-2 focus:ring-green-500"
                />
                <button type="submit" className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  <Search className="w-4 h-4" />
                </button>
              </form>
              <select
                value={status}
                onChange={(e) => {
                  setPage(1)
                  setStatus(e.target.value)
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="">All statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {loading && !data ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            </div>
          ) : !data || data.payments.length === 0 ? (
            <p className="text-gray-500 text-center py-12">No transactions found</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">Buyer</th>
                      <th className="py-2 pr-4 font-medium">Course</th>
                      <th className="py-2 pr-4 font-medium">Instructor</th>
                      <th className="py-2 pr-4 font-medium text-right">Amount</th>
                      <th className="py-2 pr-4 font-medium text-right">Fee</th>
                      <th className="py-2 pr-4 font-medium text-right">Net</th>
                      <th className="py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p.id} className="border-b last:border-b-0 align-top">
                        <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2 pr-4">
                          <p className="text-gray-900">{p.buyerName || '—'}</p>
                          <p className="text-xs text-gray-500">{p.buyerEmail}</p>
                        </td>
                        <td className="py-2 pr-4 text-gray-900">{p.courseTitle}</td>
                        <td className="py-2 pr-4 text-gray-600">{p.instructorName || '—'}</td>
                        <td className="py-2 pr-4 text-right text-gray-900">{formatMoney(p.amount)}</td>
                        <td className="py-2 pr-4 text-right text-gray-600">{formatMoney(p.platformFee)}</td>
                        <td className="py-2 pr-4 text-right text-gray-900">{formatMoney(p.net)}</td>
                        <td className="py-2">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${STATUS_STYLE[p.status]}`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
                <span>{data.total} transaction{data.total !== 1 ? 's' : ''}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span>Page {page} of {data.pages}</span>
                  <button
                    type="button"
                    disabled={page >= data.pages || loading}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
