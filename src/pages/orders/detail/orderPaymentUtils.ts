import type { BookingDetails } from '../../../services/bookingService'
import { formatRupiah } from '../../../utils/formatters'

export { formatRupiah }

export const isPaidBooking = (booking: BookingDetails | null) => {
  const bookingStatus = booking?.status.toLowerCase()
  const paymentStatus = booking?.payments[0]?.status.toLowerCase()
  return ['fully_paid', 'completed', 'paid'].includes(bookingStatus ?? '')
    || ['paid', 'settlement', 'capture'].includes(paymentStatus ?? '')
}

export function deriveOrderPaymentValues(booking: BookingDetails | null, bookingId: string) {
  const payment = booking?.payments[0]
  const isPaid = isPaidBooking(booking)
  const canChangePaymentMethod = booking?.status === 'unpaid' && !isPaid
  const paymentChannel = payment?.paymentDetails?.obc_payment_channel
  const canPayByCreditCard = Boolean(
    booking?.status === 'unpaid'
    && paymentChannel === 'credit_card'
    && ['pending', 'failed'].includes(payment?.status ?? ''),
  )

  return {
    isPaid,
    canChangePaymentMethod,
    paymentChannel,
    canPayByCreditCard,
    total: payment?.amount ?? booking?.pricing.totalPrice ?? 0,
    transactionId: payment?.midtransOrderId ?? booking?.id ?? bookingId,
    expiresAt: payment?.expiredAt ?? booking?.lockedUntil ?? undefined,
    redirectUrl: payment?.redirectUrl,
  }
}
