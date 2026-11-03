'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Wallet, TrendingUp, Receipt, ShoppingCart } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { formatMoney } from '@/lib/money'

type Range = '30d' | '90d' | '12m' | 'all'

const RANGES: { value: Range; label: string }[] = [
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '12m', label: '12 months' },
  { value: 'all', label: 'All time' },
]

interface EarningsData {
  totals: {
    gross: number; fees: number; net: number; sales: number
    refundedCount: number; refundedAmount: number
  }
  byCourse: { courseId: string; title: string; sales: number; gross: number; net: number }[]
  monthly: { label: string; net: number; sales: number }[]
  recent: { id: string; title: string; net: number; status: 'paid' | 'refunded'; createdAt: string }[]
}

const STATUS_STYLE: Record<string, string> = {
  paid: 'bg-green-100 text-green-700',
  refunded: 'bg-orange-100 text-orange-700',
}

export default function EarningsDashboard() {
  const { loading: authLoading, userType } = useAuth()
  const router = useRouter()
  const [range, setRange] = useState<Range>('30d')
  const [data, setData] = useState<EarningsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading && userType !== 'instructor') router.push('/dashboard')
  }, [authLoading, userType, router])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/instructor/earnings?range=${range}`)
      const json = await res.json().catch(() => null)
      if (!res.ok) throw new Error(json?.error ?? 'Failed to load earnings')
      setData(json)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load earnings')
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => {
    if (userType === 'instructor') load()
  }, [userType, load])

  if (authLoading || userType !== 'instructor') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-green-600" />
      </div>
    )
  }

  const t = data?.totals
  const cards = [
    { label: 'Net earnings', value: t ? formatMoney(t.net) : '—', icon: Wallet, box: 'bg-green-100', ico: 'text-green-600' },
    { label: 'Gross sales', value: t ? formatMoney(t.gross) : '—', icon: TrendingUp, box: 'bg-blue-100', ico: 'text-blue-600' },
    { label: 'Platform fees', value: t ? formatMoney(t.fees) : '—', icon: Receipt, box: 'bg-purple-100', ico: 'text-purple-600' },
    { label: 'Sales', value: t ? String(t.sales) : '—', icon: ShoppingCart, box: 'bg-orange-100', ico: 'text-orange-600' },
  ]
  const maxNet = Math.max(1, ...(data?.monthly.map((m) => m.net) ?? [1]))

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white rounded-xl shadow-lg p-6 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Earnings</h1>
            <p className="text-gray-600">Revenue from your courses. Student payment details are never shown.</p>
          </div>
          <div className="flex gap-2">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRange(r.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  range === r.value ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="p-4 rounded-lg bg-red-50 text-red-800">{error}</div>}

        {loading && !data ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
          </div>
        ) : (
          data && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {cards.map(({ label, value, icon: Icon, box, ico }) => (
                  <div key={label} className="bg-white rounded-xl shadow p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm">{label}</p>
                        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
                      </div>
                      <div className={`${box} p-3 rounded-lg`}>
                        <Icon className={`w-6 h-6 ${ico}`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {data.totals.refundedCount > 0 && (
                <p className="text-sm text-gray-500">
                  {data.totals.refundedCount} refunded sale{data.totals.refundedCount !== 1 ? 's' : ''} (
                  {formatMoney(data.totals.refundedAmount)}) are not included in your earnings.
                </p>
              )}

              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Net earnings by month</h2>
                {data.monthly.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No sales in this period</p>
                ) : (
                  <div className="flex items-end gap-2 h-48 overflow-x-auto">
                    {data.monthly.map((m) => (
                      <div key={m.label} className="flex flex-col items-center justify-end h-full min-w-[48px] flex-1">
                        <span className="text-[10px] text-gray-500 mb-1">{formatMoney(m.net)}</span>
                        <div
                          className="w-full bg-green-500 rounded-t"
                          style={{ height: `${Math.max(4, (m.net / maxNet) * 100)}%` }}
                          title={`${m.sales} sale${m.sales !== 1 ? 's' : ''}`}
                        />
                        <span className="text-xs text-gray-500 mt-1">{m.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">By course</h2>
                  {data.byCourse.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No sales yet</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-gray-500 border-b">
                            <th className="py-2 pr-4 font-medium">Course</th>
                            <th className="py-2 pr-4 font-medium text-right">Sales</th>
                            <th className="py-2 font-medium text-right">Net</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.byCourse.map((c) => (
                            <tr key={c.courseId} className="border-b last:border-b-0">
                              <td className="py-2 pr-4 text-gray-900">{c.title}</td>
                              <td className="py-2 pr-4 text-right text-gray-600">{c.sales}</td>
                              <td className="py-2 text-right font-medium text-gray-900">{formatMoney(c.net)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Recent sales</h2>
                  {data.recent.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No sales yet</p>
                  ) : (
                    <ul className="divide-y">
                      {data.recent.map((s) => (
                        <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{s.title}</p>
                            <p className="text-xs text-gray-500">{new Date(s.createdAt).toLocaleString()}</p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${STATUS_STYLE[s.status]}`}>
                              {s.status}
                            </span>
                            <span className="text-sm font-semibold text-gray-900">{formatMoney(s.net)}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )
        )}
      </div>
    </div>
  )
}
