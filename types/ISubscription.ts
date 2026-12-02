export interface ISubscription {
  id: string
  planId: string
  status: 'active' | 'cancelled' | 'expired' | 'pending'
  startDate: string
  endDate?: string
  amount?: number
  currency?: string
}

