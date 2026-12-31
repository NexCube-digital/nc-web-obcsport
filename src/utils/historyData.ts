import type { BookingSummary } from '../services/bookingService'
import type { MyMembership } from '../services/membershipService'

export type TransactionStatus = 'success' | 'failed' | 'pending'
export type FilterType = 'all' | 'success' | 'pending' | 'failed'

export const PAGE_SIZE = 10

export interface Transaction {
  id: string
  kind: 'booking' | 'membership'
  code: string
  paymentMethod: string | null
  date: string
  facility: string
  total: string
  status: TransactionStatus
  sortTimestamp: number
}

export interface MobileTransaction {
  id: string
  kind: 'booking' | 'membership'
  paymentMethod: string | null
  date: string
  title: string
  time: string
  durationHours?: number
  remainingSessions?: number
  totalSessions?: number
  total: string
  status: TransactionStatus
  sortTimestamp: number
}

interface FilterOption {
  id: FilterType
  label: string
}

interface Facility {
  id: string
  nameKey: string
  price: number
}

export const FILTERS: FilterOption[] = [
  { id: 'all', label: 'history.filters.all' },
  { id: 'success', label: 'history.filters.success' },
  { id: 'pending', label: 'history.filters.pending' },
  { id: 'failed', label: 'history.filters.failed' },
]

export const MOBILE_FILTERS: FilterOption[] = [
  { id: 'all', label: 'history.filters.all' },
  { id: 'pending', label: 'history.filters.active' },
  { id: 'success', label: 'history.filters.completed' },
  { id: 'failed', label: 'history.filters.failed' },
]

export const FACILITIES: Facility[] = [
  { id: 'futsal-premium', nameKey: 'history.facilities.futsal', price: 125000 },
  { id: 'badminton-vip', nameKey: 'history.facilities.badminton', price: 80000 },
  { id: 'billiard-premium', nameKey: 'history.facilities.billiard', price: 60000 },
]

export const STATUS_BADGE: Record<TransactionStatus, { label: string; className: string }> = {
  success: { label: 'success', className: 'bg-[#10B95B] text-white' },
  failed: { label: 'failed', className: 'bg-[#E53E3E] text-white' },
  pending: { label: 'pending', className: 'bg-[#FFA31A] text-white' },
}

export const MOBILE_STATUS_BADGE: Record<TransactionStatus, { label: string; className: string }> = {
  success: { label: 'success', className: 'border-[#10B95B] text-[#10B95B]' },
  pending: { label: 'pending', className: 'border-[#E53E3E] text-[#E53E3E]' },
  failed: { label: 'failed', className: 'border-[#6F6B6E] text-[#6F6B6E]' },
}

function toTransactionStatus(status: string, paymentStatus?: string | null): TransactionStatus {
  if (['paid', 'settlement', 'capture', 'fully_paid', 'completed'].includes(paymentStatus ?? '')
    || ['fully_paid', 'completed', 'rescheduled'].includes(status)) return 'success'
  if (['cancelled', 'expired', 'refunded', 'failed', 'failure', 'deny'].includes(paymentStatus ?? '')
    || ['cancelled', 'expired', 'refunded'].includes(status)) return 'failed'
  return 'pending'
}

function minutesToTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

export function mapBooking(booking: BookingSummary, locale: string): { desktop: Transaction; mobile: MobileTransaction } {
  const status = toTransactionStatus(booking.status, booking.latestPayment?.status)
  const sortTimestamp = Date.parse(booking.createdAt)
  const paymentTotal = booking.latestPayment?.totalAmount ?? 0
  const total = paymentTotal > 0
    ? paymentTotal
    : booking.totalPrice
  const totalFormatted = `Rp ${total.toLocaleString(locale)}`
  const date = new Date(`${booking.bookingDate}T00:00:00`).toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const startTime = minutesToTime(booking.startMinute)
  const endTime = minutesToTime(booking.endMinute)
  const durationHours = (booking.endMinute - booking.startMinute) / 60
  const code = `BOOK-${booking.id.slice(-8).toUpperCase()}`

  return {
    desktop: {
      id: booking.id,
      kind: 'booking',
      code,
      paymentMethod: booking.latestPayment?.method ?? null,
      date,
      facility: booking.resource.name,
      total: totalFormatted,
      status,
      sortTimestamp,
    },
    mobile: {
      id: booking.id,
      kind: 'booking',
      paymentMethod: booking.latestPayment?.method ?? null,
      date,
      title: `${booking.resource.name} - ${booking.sportType}`,
      time: `${startTime} - ${endTime}`,
      durationHours,
      total: totalFormatted,
      status,
      sortTimestamp,
    },
  }
}

function membershipStatus(membership: MyMembership): TransactionStatus {
  const paymentStatus = membership.latestPayment?.status
  if (['paid', 'settlement', 'capture'].includes(paymentStatus ?? '')) return 'success'
  if (['cancelled', 'expired', 'refunded', 'failed', 'deny'].includes(paymentStatus ?? '')) return 'failed'
  if (membership.status === 'active') return 'pending'
  if (membership.status === 'depleted' || membership.status === 'expired') return 'success'
  return 'failed'
}

export function mapMembership(membership: MyMembership, locale: string): { desktop: Transaction; mobile: MobileTransaction } {
  const date = new Date(`${membership.purchaseDate}T00:00:00`).toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const status = membershipStatus(membership)
  const code = `MEM-${membership.id.slice(-8).toUpperCase()}`
  const paymentTotal = membership.latestPayment?.totalAmount ?? 0
  const total = paymentTotal > 0
    ? paymentTotal
    : membership.package.memberPrice
  const totalFormatted = `Rp ${total.toLocaleString(locale)}`
  const sortTimestamp = Date.parse(membership.createdAt)
  const packageNameParts = [membership.package.name]
  if (membership.package.dayOption === 'weekday') packageNameParts.push(locale.startsWith('en') ? 'Weekday' : 'Hari Kerja')
  if (membership.package.dayOption === 'weekend') packageNameParts.push(locale.startsWith('en') ? 'Weekend' : 'Akhir Pekan')
  if (membership.package.equipmentOption === 'with_equipment') packageNameParts.push(locale.startsWith('en') ? 'With Equipment' : 'Dengan Peralatan')
  if (membership.package.equipmentOption === 'without_equipment') packageNameParts.push(locale.startsWith('en') ? 'Without Equipment' : 'Tanpa Peralatan')
  if (membership.package.equipmentOption === 'bundling_mizone') packageNameParts.push('Bundling Mizone')
  if (membership.package.startTime && membership.package.endTime) packageNameParts.push(`${membership.package.startTime}-${membership.package.endTime}`)
  const packageDisplayName = packageNameParts.join(' ')

  return {
    desktop: {
      id: membership.id,
      kind: 'membership',
      code,
      paymentMethod: 'Midtrans',
      date,
      facility: packageDisplayName,
      total: totalFormatted,
      status,
      sortTimestamp,
    },
    mobile: {
      id: membership.id,
      kind: 'membership',
      paymentMethod: 'Midtrans',
      date,
      title: packageDisplayName,
      time: '',
      remainingSessions: membership.remainingSessions,
      totalSessions: membership.totalSessions,
      total: totalFormatted,
      status,
      sortTimestamp,
    },
  }
}