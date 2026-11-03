interface IPaymentMethod {
  id: string
  type: 'card' | 'paypal' | 'bank' | 'wallet'
  last4?: string
  brand?: string
  expiryMonth?: number
  expiryYear?: number
  isDefault?: boolean
  isActive?: boolean
}

