//## 6. Payment Hook

//Create `hooks/useStripePayment.ts`:

//```typescript
// import { useState } from 'react';
// import { useStripe } from '@stripe/react-stripe-js';
// import { createCheckoutSession } from '@/actions/stripe-actions';
// import { ICheckoutSessionData } from '@/types/course';

export function useStripePayment() {
  // const [loading, setLoading] = useState(false);
  // const [error, setError] = useState<string | null>(null);
  // const stripe = useStripe();
  //
  // const processPayment = async (checkoutData: ICheckoutSessionData) => {
  //   if (!stripe) {
  //     setError('Stripe not initialized');
  //     return;
  //   }
  //
  //   setLoading(true);
  //   setError(null);
  //
  //   try {
  //     const { sessionId } = await createCheckoutSession(checkoutData);
  //     
  //     const { error: stripeError } = await stripe.redirectToCheckout({
  //       sessionId,
  //     });
  //
  //     if (stripeError) {
  //       setError(stripeError.message || 'Payment failed');
  //     }
  //   } catch (err) {
  //     setError(err instanceof Error ? err.message : 'Payment failed');
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  //
  // return {
  //   processPayment,
  //   loading,
  //   error,
  // };
}
