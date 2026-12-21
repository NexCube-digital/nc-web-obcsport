import { lazy, Suspense } from 'react'
import { Clock3, MapPin, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import ScrollReveal from '../../../components/animation/ScrollReveal'
import LandingNavbar from '../../../components/layout/LandingNavbar'
import { isPastSlot } from '../../../utils/orders/checkoutDateUtils'
import type { FacilityAvailability, SportsFacility } from '../../../services/facilityService'
import type { SelectedBookingSlot } from './Modal'

const LandingFooter = lazy(() => import('../../../components/layout/Footer'))
const Kalender = lazy(() => import('./Kalender'))
const BookingModal = lazy(() => import('./Modal'))

function humanize(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatSlotTime(value: string) {
  return value.replace(':', '.')
}

type BookingDesktopViewProps = {
  selectedDate: string
  dateLabel: string
  sports: string[]
  activeSport: string
  visibleFacilities: SportsFacility[]
  facilityStatus: 'loading' | 'ready' | 'error'
  availabilityStatus: 'loading' | 'ready' | 'error'
  availability: Record<string, FacilityAvailability>
  currentTime: Date
  selectedSlot: SelectedBookingSlot | null
  locale: string
  onSelectDate: (date: string) => void
  onSelectSport: (sport: string) => void
  onSelectSlot: (slot: SelectedBookingSlot) => void
  onRetry: () => void
  onCloseSlot: () => void
}

export default function BookingDesktopView({
  selectedDate,
  dateLabel,
  sports,
  activeSport,
  visibleFacilities,
  facilityStatus,
  availabilityStatus,
  availability,
  currentTime,
  selectedSlot,
  locale,
  onSelectDate,
  onSelectSport,
  onSelectSlot,
  onRetry,
  onCloseSlot,
}: BookingDesktopViewProps) {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-[#FDFCF7] font-body text-[#343133]">
      <LandingNavbar />
      <main>
        <ScrollReveal>
          <section className="border-b border-[#DDE5D5] bg-[#F3F6EE] px-4 py-8 sm:px-6 sm:py-12">
            <div className="mx-auto max-w-[1200px]">
              <p className="font-heading text-[11px] font-bold uppercase tracking-[0.18em] text-[#62751E]">OBC Sport Center</p>
              <h1 className="mt-2 font-heading text-2xl font-bold leading-tight text-[#243523] sm:text-3xl">
                {t('bookingPage.title')}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59635A]">
                {t('bookingPage.subtitle')}
              </p>
            </div>
          </section>
        </ScrollReveal>

        <ScrollReveal delay={120}>
          <section className="mx-auto grid max-w-[1200px] items-start gap-5 px-4 py-7 sm:px-6 sm:py-9 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-7">
          <Suspense fallback={<div aria-hidden="true" className="h-[520px] rounded-lg border border-[#D8E1D2] bg-white" />}>
            <Kalender selectedDate={selectedDate} onSelectDate={onSelectDate} />
          </Suspense>
          <div className="min-w-0">
            <div className="flex flex-col gap-4 border-b border-[#E1E8DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#62751E]">
                  {t('bookingPage.schedule')}
                </p>
                <h2 className="mt-1 font-heading text-lg font-bold text-[#263626]">{dateLabel}</h2>
              </div>
              {sports.length > 0 && (
                <div role="tablist" aria-label={t('bookingPage.sportCategories')} className="flex gap-2 overflow-x-auto pb-1">
                  {sports.map((sport) => (
                    <button
                      key={sport}
                      type="button"
                      role="tab"
                      aria-selected={activeSport === sport}
                      onClick={() => onSelectSport(sport)}
                      className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                        activeSport === sport
                          ? 'border-[#1F5A2A] bg-[#1F5A2A] text-white'
                          : 'border-[#D8E1D2] bg-white text-[#59635A] hover:border-[#1F5A2A] hover:text-[#1F5A2A]'
                      }`}
                    >
                      {humanize(sport)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {facilityStatus === 'loading' && (
              <div role="status" className="py-16 text-center text-sm text-[#687269]">{t('bookingPage.loadingFacilities')}</div>
            )}
            {(facilityStatus === 'error' || availabilityStatus === 'error') && (
              <div role="alert" className="mt-6 border-y border-[#E4D7D1] py-8 text-center">
                <p className="text-sm text-[#73564D]">{t('bookingPage.loadError')}</p>
                <button type="button" onClick={onRetry} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1F5A2A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#174622]">
                  <RefreshCw size={14} aria-hidden="true" />{t('bookingPage.retry')}
                </button>
              </div>
            )}
            {facilityStatus === 'ready' && !visibleFacilities.length && (
              <div className="py-16 text-center text-sm text-[#687269]">{t('bookingPage.noFacilities')}</div>
            )}
            {facilityStatus === 'ready' && availabilityStatus === 'loading' && (
              <div role="status" className="py-16 text-center text-sm text-[#687269]">{t('bookingPage.loadingSchedule')}</div>
            )}
            {facilityStatus === 'ready' && availabilityStatus === 'ready' && visibleFacilities.length > 0 && (
              <div className="divide-y divide-[#E1E8DD]">
                {visibleFacilities.map((facility) => {
                  const schedule = availability[facility.id]
                  const openMinute = schedule?.operatingHours
                    ? Number(schedule.operatingHours.openTime.slice(0, 2)) * 60 + Number(schedule.operatingHours.openTime.slice(3, 5))
                    : 0
                  const slots = schedule?.slots.filter((slot) => (slot.startMinute - openMinute) % Math.max(facility.slotMinutes, 15) === 0) ?? []

                  return (
                    <article key={facility.id} className="py-5 first:pt-5 sm:py-6">
                      <header className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-heading text-base font-bold text-[#263626]">{facility.name}</h3>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#687269]">
                            <MapPin size={14} className="shrink-0 text-[#617B28]" aria-hidden="true" />
                            {facility.location ? `${facility.location.name}, ${facility.location.city}` : t('bookingPage.locationUnavailable')}
                          </p>
                        </div>
                        {schedule?.operatingHours && (
                          <p className="flex items-center gap-1.5 text-xs text-[#687269]">
                            <Clock3 size={14} aria-hidden="true" />
                            {formatSlotTime(schedule.operatingHours.openTime)} {t('bookingPage.until')} {formatSlotTime(schedule.operatingHours.closeTime)}
                          </p>
                        )}
                      </header>

                      {!schedule || schedule.isClosed || slots.length === 0 ? (
                        <p className="mt-4 text-sm text-[#687269]">{t('bookingPage.noSchedule')}</p>
                      ) : (
                        <>
                          <div className="mt-4 grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                            {slots.map((slot) => {
                              const available = slot.status === 'available'
                              const occupied = slot.status === 'booked'
                              const past = isPastSlot(selectedDate, slot.startTime, currentTime)
                              const slotStatus = past
                                ? t('bookingPage.past')
                                : available
                                  ? t('bookingPage.available')
                                  : occupied
                                    ? t('bookingPage.occupied')
                                    : slot.status === 'locked'
                                      ? t('bookingPage.processing')
                                      : slot.status === 'maintenance'
                                        ? t('bookingPage.maintenance')
                                        : t('bookingPage.closed')
                              return (
                                <button
                                  key={`${slot.startTime}-${slot.endTime}`}
                                  type="button"
                                  disabled={past}
                                  onClick={() => {
                                    if (isPastSlot(selectedDate, slot.startTime, new Date())) return
                                    onSelectSlot({ facility, slot, sport: activeSport ?? '' })
                                  }}
                                  aria-label={`${formatSlotTime(slot.startTime)}, ${slotStatus}`}
                                  className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5A2A] ${
                                    available && !past
                                      ? 'border-[#D8E1D2] bg-[#F3F8E8] text-[#1F5A2A] hover:border-[#1F5A2A]'
                                      : occupied
                                        ? 'border-[#EBCBC7] bg-[#FDF2F2] text-[#A53B3B] hover:border-[#B42318]'
                                        : 'border-[#E1E2DA] bg-[#F1EFE8] text-[#687269] hover:border-[#899187]'
                                  }`}
                                >
                                  <span className="text-xs font-bold">{formatSlotTime(slot.startTime)}</span>
                                  <span className="text-[10px]">{slotStatus}</span>
                                </button>
                              )
                            })}
                          </div>
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-[#687269]">
                            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#F3F8E8] ring-1 ring-[#D8E1D2]" />{t('bookingPage.available')}</span>
                            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#FDF2F2] ring-1 ring-[#EBCBC7]" />{t('bookingPage.occupied')}</span>
                            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#F1EFE8] ring-1 ring-[#E1E2DA]" />{t('bookingPage.unavailable')}</span>
                          </div>
                        </>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </div>
          </section>
        </ScrollReveal>
      </main>
      <Suspense fallback={null}>
        <LandingFooter />
      </Suspense>
      {selectedSlot && (
        <Suspense fallback={null}>
          <BookingModal
            selected={selectedSlot}
            date={dateLabel}
            bookingDate={selectedDate}
            language={locale}
            onClose={onCloseSlot}
          />
        </Suspense>
      )}
    </div>
  )
}
