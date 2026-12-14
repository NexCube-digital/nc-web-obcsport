import { lazy, Suspense } from 'react'
import { MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LandingNavbar from '../../../components/layout/LandingNavbar'
import type { SportsFacility } from '../../../services/facilityService'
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
  selectedSlot: SelectedBookingSlot | null
  locale: string
  onSelectDate: (date: string) => void
  onSelectSport: (sport: string) => void
  onCloseSlot: () => void
}

export default function BookingMobileView({
  selectedDate,
  dateLabel,
  sports,
  activeSport,
  visibleFacilities,
  selectedSlot,
  locale,
  onSelectDate,
  onSelectSport,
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
              min={new Date().toISOString().slice(0, 10)}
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
          <div className="mt-4 divide-y divide-[#E1E8DD] border-y border-[#E1E8DD]">
            {visibleFacilities.slice(0, 4).map((facility) => (
              <article key={facility.id} className="py-4">
                <h2 className="font-heading text-sm font-bold text-[#263626]">{facility.name}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#687269]">
                  <MapPin size={13} className="shrink-0" aria-hidden="true" />
                  {facility.location ? `${facility.location.name}, ${facility.location.city}` : t('bookingPage.locationUnavailable')}
                </p>
                <p className="mt-2 text-xs text-[#687269]">{t('bookingPage.noSchedule')}</p>
              </article>
            ))}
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
