import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import ScrollReveal from '../../../components/animation/ScrollReveal'
import lapangF1 from '../../../assets/images/lapang/Lapang F1.webp'
import { useIsMobile } from '../../../hooks/useIsMobile'
import { getBookingDetails, type BookingDetails } from '../../../services/bookingService'
import { getMembershipDetail, type MembershipDetail } from '../../../services/membershipService'
import { useTranslation } from 'react-i18next'
import SuccessMobileView from './SuccessMobileView'
import { formatRupiah } from '../../../utils/formatters'

const TestimonialModal = lazy(() => import('../../../components/ui/TestimonialModal'))

/*  Tipe data */
interface SuccessState {
  bookingId?: string
  bookingIds?: string[]
  membershipId?: string
  transactionNumber?: string
  paidAt?: string
  method?: string
  facility?: string
  schedule?: string
  duration?: string
  subtotal?: number
  serviceFee?: number
  promoLabel?: string
  promo?: number
  bookingCode?: string
}

type MembershipSuccessSession = {
  id: string
  sessionNumber: number
  bookingDate: string
  startTime: string
  endTime: string
}

const FONT_MONTSERRAT = "font-['Montserrat',sans-serif]"

const DEFAULTS = {
  transactionNumber: 'TX-88201992',
  paidAt: '12 Mar 2026, 08:32 WIB',
  method: 'QRIS Dinamis Otomatis',
  facility: 'Futsal Premium Hall A',
  schedule: 'Sabtu, 14 Mar (16:00 - 18:00)',
  duration: '2 Jam',
  subtotal: 250000,
  serviceFee: 2500,
  promoLabel: 'Promo Diskon Akhir Pekan',
  promo: 25000,
  bookingCode: 'OBC-FUT-9021',
}

function SuccesOrder() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useIsMobile()
  const state = (location.state as SuccessState | null) ?? {}
  const membershipId = state.membershipId ?? new URLSearchParams(location.search).get('membershipId') ?? ''
  const queryBookingIds = new URLSearchParams(location.search).get('bookingIds')?.split(',').filter(Boolean) ?? []
  const bookingIds = state.bookingIds?.length ? state.bookingIds : queryBookingIds.length ? queryBookingIds : [state.bookingId ?? new URLSearchParams(location.search).get('bookingId') ?? ''].filter(Boolean)
  const bookingIdsKey = bookingIds.join('|')
  const bookingId = bookingIds[0] ?? ''
  const [booking, setBooking] = useState<BookingDetails | null>(null)
  const [membership, setMembership] = useState<MembershipDetail | null>(null)
  const [membershipSessionsExpanded, setMembershipSessionsExpanded] = useState(false)
  const reviewStorageKey = `obc:review:${membershipId || bookingId}`
  const [reviewStatus, setReviewStatus] = useState(
    () => membershipId ? 'reviewed' : localStorage.getItem(reviewStorageKey) ?? 'unreviewed',
  )
  const [isTestimonialOpen, setIsTestimonialOpen] = useState(
    () => !membershipId && localStorage.getItem(reviewStorageKey) !== 'reviewed',
  )
  const [isPaymentDetailsOpen, setIsPaymentDetailsOpen] = useState(false)

  useEffect(() => {
    if (membershipId) {
      let active = true
      let timeout: number | undefined
      const refreshMembership = async () => {
        try {
          const detail = await getMembershipDetail(membershipId)
          if (!active) return
          const paymentStatus = detail.payments[0]?.status ?? ''
          if (['paid', 'settlement', 'capture'].includes(paymentStatus)) {
            setMembership(detail)
            return
          }
          if (['cancelled', 'expired', 'refunded', 'deny', 'failure', 'failed'].includes(paymentStatus) || detail.status === 'cancelled') {
            navigate(`/membership/my/${encodeURIComponent(detail.id)}`, { replace: true })
            return
          }
        } catch {
          // Keep checking until the membership payment status is available.
        }
        if (active) timeout = window.setTimeout(() => void refreshMembership(), 4000)
      }
      void refreshMembership()
      return () => {
        active = false
        if (timeout) window.clearTimeout(timeout)
      }
    }
    if (!bookingId) {
      navigate('/home', { replace: true })
      return
    }
    let active = true
    const effectBookingIds = bookingIdsKey.split('|').filter(Boolean)
    Promise.all(effectBookingIds.map((id) => getBookingDetails(id)))
      .then((details) => {
        if (!active) return
        const unpaid = details.find((item) => item.status !== 'fully_paid' && item.status !== 'completed')
        if (unpaid) {
          navigate('/information-order', { replace: true, state: { bookingId: unpaid.id, bookingIds: effectBookingIds } })
          return
        }
        setBooking(details[0] ?? null)
      })
      .catch(() => {
        if (active) navigate('/information-order', { replace: true, state: { bookingId } })
      })
    return () => { active = false }
  }, [bookingId, bookingIdsKey, membershipId, navigate])

  const latestPayment = booking?.payments[0]
  const membershipPayment = membership?.payments[0]
  const defaultData = {
    ...DEFAULTS,
    method: t('payment.midtrans'),
    duration: t('booking.durationHours', { count: 2 }),
    promoLabel: t('paymentResult.promoDefault'),
  }
  const paymentMethod = membershipPayment?.method ?? latestPayment?.method
  const method = paymentMethod === 'qris'
    ? t('payment.methods.qris.name')
    : paymentMethod === 'ewallet'
      ? t('paymentResult.methodEwallet')
      : paymentMethod === 'credit_card'
        ? t('payment.methods.credit_card.name')
        : paymentMethod === 'convenience_store'
          ? t('paymentResult.methodRetail')
      : paymentMethod === 'bank_transfer'
        ? t('paymentResult.methodVirtual')
        : defaultData.method
  const storedMembershipDetails = membershipPayment?.paymentDetails as {
    schedules?: Array<{ bookingDate: string; startTime: string; endTime: string }>
  } | null | undefined
  const membershipSessions: MembershipSuccessSession[] = (membership?.sessions ?? []).map((session) => {
    const plannedSchedule = storedMembershipDetails?.schedules?.[session.sessionNumber - 1]
    const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
    return {
      id: session.id,
      sessionNumber: session.sessionNumber,
      bookingDate: session.booking?.bookingDate ?? plannedSchedule?.bookingDate ?? '-',
      startTime: session.booking ? toTime(session.booking.startMinute) : plannedSchedule?.startTime ?? '-',
      endTime: session.booking ? toTime(session.booking.endMinute) : plannedSchedule?.endTime ?? '-',
    }
  })
  const isMembership = Boolean(membershipId)
  const data = {
    ...defaultData,
    ...state,
    ...(booking ? {
      transactionNumber: latestPayment?.midtransOrderId ?? booking.id,
      paidAt: booking.paidAt ? new Date(booking.paidAt).toLocaleString(i18n.language) : defaultData.paidAt,
      method,
      facility: booking.resource.name,
      schedule: `${booking.bookingDate} (${booking.startTime} - ${booking.endTime})`,
      duration: t('booking.durationHours', { count: booking.durationMinutes / 60 }),
      subtotal: booking.pricing.basePrice || latestPayment?.amount || 0,
      serviceFee: booking.pricing.adminFee,
      promo: booking.pricing.discountAmount,
      bookingCode: booking.id.slice(-8).toUpperCase(),
    } : {}),
    ...(membership ? {
      transactionNumber: membershipPayment?.midtransOrderId ?? membership.id,
      paidAt: membershipPayment?.paidAt ? new Date(membershipPayment.paidAt).toLocaleString(i18n.language) : defaultData.paidAt,
      method,
      facility: membership.package.name,
      schedule: t('membership.payment.selectedSessions', { count: membership.totalSessions }),
      duration: t('membership.sessions', { count: membership.totalSessions }),
      subtotal: membershipPayment?.amount ?? membership.package.memberPrice,
      serviceFee: membershipPayment?.adminFee ?? 0,
      promo: 0,
      promoLabel: t('paymentResult.promo'),
      bookingCode: membership.id.slice(-8).toUpperCase(),
    } : {}),
    bookingCode: membership?.id.slice(-8).toUpperCase() ?? booking?.id.slice(-8).toUpperCase() ?? state.bookingCode ?? DEFAULTS.bookingCode,
  }

  const total = membershipPayment?.totalAmount
    ?? (booking?.pricing.totalPrice || latestPayment?.amount || data.subtotal + data.serviceFee - data.promo)

  const handleDeferReview = () => {
    localStorage.setItem(reviewStorageKey, 'pending')
    setReviewStatus('pending')
    setIsTestimonialOpen(false)
  }

  const handleReviewSubmitted = () => {
    localStorage.setItem(reviewStorageKey, 'reviewed')
    setReviewStatus('reviewed')
  }

  if (!booking && !membership) return <div role="status" className="px-4 py-8 text-center text-sm text-[#6B6B6B]">{t('paymentResult.loading')}</div>

  return (
    <>
      {isMobile && (
        <SuccessMobileView
          data={data}
          total={total}
          bookingCount={isMembership ? membership?.totalSessions ?? 0 : bookingIds.length}
          isMembership={isMembership}
          membershipSessions={membershipSessions}
          membershipSessionsExpanded={membershipSessionsExpanded}
          onToggleMembershipSessions={() => setMembershipSessionsExpanded((expanded) => !expanded)}
          isReviewPending={reviewStatus === 'pending'}
          isPaymentDetailsOpen={isPaymentDetailsOpen}
          onWriteReview={() => setIsTestimonialOpen(true)}
          onTogglePaymentDetails={() => setIsPaymentDetailsOpen((open) => !open)}
          onOpenHistory={() => navigate('/history')}
          onBackHome={() => navigate('/home')}
        />
      )}

      {!isMobile && (
        <div className={`flex flex-col bg-white font-body text-[#343133] ${isMembership && !membershipSessionsExpanded ? 'h-screen overflow-hidden' : 'min-h-screen'}`}>
        <main className={`mx-auto flex w-full max-w-[1068px] flex-1 items-center px-6 py-12 ${isMembership && !membershipSessionsExpanded ? 'overflow-hidden' : ''}`}>
          <ScrollReveal className="w-full">
          <div className="grid w-full items-center gap-12 lg:grid-cols-[1fr_480px]">
            {/* Kiri: konfirmasi */}
            <div>
              <span className="inline-block rounded-full bg-[#E6F0E0] px-3 py-2 font-heading text-[11px] font-bold leading-none text-[#265021]">
                {t('paymentResult.approved')}
              </span>

              <h1
                className={`${FONT_MONTSERRAT} mt-5 text-[38px] font-bold leading-[48px] text-[#343133]`}
              >
                {t(isMembership ? 'paymentResult.membershipSuccessTitle' : 'paymentResult.successTitle')}
              </h1>

              <p className="mt-5 font-heading text-[15px] leading-6 text-[#343133]">
                {t(isMembership ? 'paymentResult.membershipSuccessDescription' : 'paymentResult.successDescription')}
              </p>

              {/* Kode booking */}
              <div className="mt-5 flex items-center gap-5 rounded-xl border border-[#E5E5E5] bg-white p-4">
                <img
                  src={lapangF1}
                  alt={data.facility}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  width={172}
                  height={78}
                  className="h-[78px] w-[172px] shrink-0 rounded-lg object-cover"
                />
                <div>
                  <p className="font-heading text-[11px] uppercase leading-4 text-[#343133]">
                    {t(isMembership ? 'paymentResult.membershipCode' : 'paymentResult.bookingCode')}
                  </p>
                  <p className={`${FONT_MONTSERRAT} text-[22px] font-bold leading-8 text-[#404F14]`}>
                    {data.bookingCode}
                  </p>
                  <p className="font-heading text-[11px] leading-4 text-[#265021]">
                    {isMembership ? t('membership.payment.sessionCount') : t('paymentResult.showQr')}
                  </p>
                </div>
              </div>

              {isMembership && membershipSessions.length > 0 && (
                <section className="mt-5 rounded-xl border border-[#D4D4D4] bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-heading text-sm font-bold text-[#343133]">{t('membership.payment.selectedSessions', { count: membershipSessions.length })}</h2>
                    {membershipSessions.length > 2 && <button type="button" onClick={() => setMembershipSessionsExpanded((expanded) => !expanded)} aria-expanded={membershipSessionsExpanded} className="flex shrink-0 items-center gap-1 font-heading text-xs font-bold text-[#404F14]">{t(membershipSessionsExpanded ? 'paymentResult.collapse' : 'paymentResult.expand')}<ChevronDown size={15} className={`transition-transform ${membershipSessionsExpanded ? 'rotate-180' : ''}`} /></button>}
                  </div>
                  <div className="mt-3 space-y-2">
                    {(membershipSessionsExpanded ? membershipSessions : membershipSessions.slice(0, 2)).map((session) => (
                      <div key={session.id} className="flex items-center justify-between gap-4 rounded-lg bg-[#FDFCF7] px-3 py-2.5 text-xs">
                        <span><strong className="text-[#404F14]">{t('membership.schedule.session', { number: session.sessionNumber })}</strong><span className="ml-2 text-[#6F6B6E]">{session.bookingDate}</span></span>
                        <span className="shrink-0 font-bold text-[#343133]">{session.startTime}–{session.endTime}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {reviewStatus === 'pending' && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#D4D4D4] bg-[#FDFCF7] p-4">
                  <p className="text-sm font-heading font-semibold text-[#343133]">{t('paymentResult.reviewPending')}</p>
                  <button
                    type="button"
                    onClick={() => setIsTestimonialOpen(true)}
                    className="shrink-0 font-heading text-sm font-bold text-[#404F14] underline underline-offset-2"
                  >
                    {t('paymentResult.writeReview')}
                  </button>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/history')}
                  className="h-9 w-[249px] max-w-full cursor-pointer rounded-lg bg-[#CDF178] font-heading text-xs text-[#404F14] transition-colors hover:bg-[#9AAD3E]"
                >
                  {t('common.transactionHistory')}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/home')}
                  className="h-[45px] w-[192px] cursor-pointer rounded-lg border border-[#404F14] bg-white font-heading text-sm font-bold text-[#404F14] transition-colors hover:bg-[#F5FAF3]"
                >
                  {t('paymentResult.backHome')}
                </button>
              </div>
            </div>

            {/* Kanan: rincian pembayaran */}
            <section className="rounded-2xl border border-[#D4D4D4] bg-white p-8 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
              <h2 className={`${FONT_MONTSERRAT} text-xl font-semibold leading-7 text-[#343133]`}>
                {t('paymentResult.paymentDetails')}
              </h2>

              <dl className="mt-3 space-y-2.5 font-heading text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t('paymentResult.transactionNumber')}</dt>
                  <dd className="font-bold text-[#121212]">{data.transactionNumber}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t('paymentResult.paidAt')}</dt>
                  <dd className="font-bold text-[#121212]">{data.paidAt}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t('paymentResult.paymentMethod')}</dt>
                  <dd className="font-bold text-[#404F14]">{data.method}</dd>
                </div>
              </dl>

              <hr className="my-2.5 border-[#D4D4D4]" />

              <dl className="space-y-2.5 font-heading text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t(isMembership ? 'membership.package' : 'paymentResult.facility')}</dt>
                  <dd className="font-bold text-[#121212]">{data.facility}</dd>
                </div>
                {!isMembership && <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t('paymentResult.schedule')}</dt>
                  <dd className="font-bold text-[#121212]">{data.schedule}</dd>
                </div>}
                {!isMembership && <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t('paymentResult.duration')}</dt>
                  <dd className="font-bold text-[#121212]">{data.duration}</dd>
                </div>}
              </dl>

              <hr className="my-2.5 border-[#D4D4D4]" />

              <dl className="space-y-2.5 font-heading text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t(isMembership ? 'membership.package' : 'paymentResult.subtotal')}</dt>
                  <dd className="text-[#343133]">{formatRupiah(data.subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#343133]">{t('paymentResult.serviceFee')}</dt>
                  <dd className="text-[#343133]">{formatRupiah(data.serviceFee)}</dd>
                </div>
                {!isMembership && <div className="flex items-center justify-between gap-3">
                  <dt className="font-bold text-[#265021]">{data.promoLabel}</dt>
                  <dd className="font-bold text-[#265021]">- {formatRupiah(data.promo)}</dd>
                </div>}
              </dl>

              <hr className="my-3 border-[#D4D4D4]" />

              <div className="flex items-center justify-between">
                <span className="font-heading text-sm font-bold text-[#121212]">{t('paymentResult.amountPaid')}</span>
                <span className={`${FONT_MONTSERRAT} text-[22px] font-bold text-[#404F14]`}>
                  {formatRupiah(total)}
                </span>
              </div>
            </section>
          </div>
          </ScrollReveal>
        </main>

        </div>
      )}

      {isTestimonialOpen && booking && (
        <Suspense fallback={null}>
          <TestimonialModal
            isOpen
            onClose={() => setIsTestimonialOpen(false)}
            onDefer={handleDeferReview}
            facilityName={data.facility}
            dateLabel={data.schedule}
            resourceId={booking.resource.id}
            bookingId={booking.id}
            onSubmit={handleReviewSubmitted}
          />
        </Suspense>
      )}
    </>
  )
}

export default SuccesOrder