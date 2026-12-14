import { lazy, Suspense } from 'react'
import { MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LandingNavbar from '../../../components/layout/LandingNavbar'
import { getTodayKey, isPastSlot } from '../../../utils/orders/checkoutDateUtils'
import type { AvailabilitySlot, FacilityAvailability, SportsFacility } from '../../../services/facilityService'
import type { SelectedBookingSlot } from './Modal'

const BookingModal = lazy(() => import('./Modal'))

function humanize(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

type BookingMobileViewProps = {
  selectedDate: string
  dateLabel: string
  sports: string[]
  activeSport: string
  visibleFacilities: SportsFacility[]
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

function formatSlotTime(value: string) {
  return value.replace(':', '.')
}

export default function BookingMobileView({
  selectedDate,
  dateLabel,
  sports,
  activeSport,
  visibleFacilities,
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
}: BookingMobileViewProps) {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-[#FDFCF7] font-body text-[#343133]">
      <LandingNavbar />
      <main>
        <section className="border-b border-[#DDE5D5] bg-[#F3F6EE] px-4 py-6">
          <p className="font-heading text-[10px] font-bold uppercase tracking-[0.18em] text-[#62751E]">OBC Sport Center</p>
          <h1 className="mt-1 font-heading text-xl font-bold leading-tight text-[#243523]">{t('bookingPage.title')}</h1>
          <p className="mt-1 text-xs leading-5 text-[#59635A]">{t('bookingPage.subtitle')}</p>
        </section>
        <section className="px-4 py-5">
          <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-[#62751E]">
            {t('bookingPage.chooseDate')}
            <input
              type="date"
              value={selectedDate}
              min={getTodayKey()}
              onChange={(event) => onSelectDate(event.target.value)}
              className="mt-2 block h-11 w-full rounded-lg border border-[#D8E1D2] bg-white px-3 text-sm text-[#263626]"
            />
          </label>
          {sports.length > 0 && (
            <div role="tablist" aria-label={t('bookingPage.sportCategories')} className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {sports.map((sport) => (
                <button
                  key={sport}
                  type="button"
                  role="tab"
                  aria-selected={activeSport === sport}
                  onClick={() => onSelectSport(sport)}
                  className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold capitalize ${activeSport === sport ? 'border-[#1F5A2A] bg-[#1F5A2A] text-white' : 'border-[#D8E1D2] bg-white text-[#59635A]'}`}
                >
                  {humanize(sport)}
                </button>
              ))}
            </div>
          )}
          {availabilityStatus === 'loading' && (
            <p role="status" className="mt-4 text-xs text-[#687269]">{t('bookingPage.loadingSchedule')}</p>
          )}
          {availabilityStatus === 'error' && (
            <div role="alert" className="mt-4 border-y border-[#E4D7D1] py-4">
              <p className="text-xs text-[#73564D]">{t('bookingPage.loadError')}</p>
              <button type="button" onClick={onRetry} className="mt-2 rounded-lg bg-[#1F5A2A] px-3 py-2 text-xs font-semibold text-white">
                {t('bookingPage.retry')}
              </button>
            </div>
          )}
          <div className="mt-4 divide-y divide-[#E1E8DD] border-y border-[#E1E8DD]">
            {visibleFacilities.slice(0, 4).map((facility) => {
              const schedule = availability[facility.id]
              const openMinute = schedule?.operatingHours
                ? Number(schedule.operatingHours.openTime.slice(0, 2)) * 60 + Number(schedule.operatingHours.openTime.slice(3, 5))
                : 0
              const slots = schedule?.slots.filter((slot) =>
                (slot.startMinute - openMinute) % Math.max(facility.slotMinutes, 15) === 0,
              ) ?? []

              return (
                <article key={facility.id} className="py-4">
                  <h2 className="font-heading text-sm font-bold text-[#263626]">{facility.name}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#687269]">
                    <MapPin size={13} className="shrink-0" aria-hidden="true" />
                    {facility.location ? `${facility.location.name}, ${facility.location.city}` : t('bookingPage.locationUnavailable')}
                  </p>
                  {availabilityStatus === 'ready' && (!schedule || schedule.isClosed || slots.length === 0) && (
                    <p className="mt-2 text-xs text-[#687269]">{t('bookingPage.noSchedule')}</p>
                  )}
                  {availabilityStatus === 'ready' && slots.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {slots.map((slot: AvailabilitySlot) => {
                        const past = isPastSlot(selectedDate, slot.startTime, currentTime)
                        const status = past
                          ? t('bookingPage.past')
                          : slot.status === 'available'
                            ? t('bookingPage.available')
                            : slot.status === 'booked'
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
                            aria-label={`${formatSlotTime(slot.startTime)}, ${status}`}
                            onClick={() => onSelectSlot({ facility, slot, sport: activeSport })}
                            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center ${slot.status === 'available' && !past ? 'border-[#D8E1D2] bg-[#F3F8E8] text-[#1F5A2A]' : slot.status === 'booked' ? 'border-[#EBCBC7] bg-[#FDF2F2] text-[#A53B3B]' : 'border-[#E1E2DA] bg-[#F1EFE8] text-[#687269]'} disabled:cursor-not-allowed disabled:opacity-60`}
                          >
                            <span className="text-xs font-bold">{formatSlotTime(slot.startTime)}</span>
                            <span className="text-[10px]">{status}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      </main>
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
