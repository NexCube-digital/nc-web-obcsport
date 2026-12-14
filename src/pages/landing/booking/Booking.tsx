import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SelectedBookingSlot } from './Modal'
import BookingMobileView from './BookingMobileView'

const BookingDesktopView = lazy(() => import('./BookingDesktopView'))
import { getLocalSportsFacilities } from '../../../services/localFacilityService'
import type { FacilityAvailability, SportsFacility } from '../../../services/facilityService'

type LoadStatus = 'loading' | 'ready' | 'error'

function localDateValue(date = new Date()) {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

export default function Booking() {
	const { i18n } = useTranslation()
	const [facilities, setFacilities] = useState<SportsFacility[]>(() => getLocalSportsFacilities())
	const [facilityStatus, setFacilityStatus] = useState<LoadStatus>('ready')
	const [usingLocalFacilities, setUsingLocalFacilities] = useState(true)
	const [availabilityResult, setAvailabilityResult] = useState<{
		key: string
		data: Record<string, FacilityAvailability>
		error: boolean
	} | null>(null)
	const [selectedDate, setSelectedDate] = useState(localDateValue)
	const [currentTime, setCurrentTime] = useState(() => new Date())
	const [selectedSport, setSelectedSport] = useState('')
	const [selectedSlot, setSelectedSlot] = useState<SelectedBookingSlot | null>(null)
	const [refreshVersion, setRefreshVersion] = useState(0)

	useEffect(() => {
		if (window.matchMedia('(max-width: 767px)').matches) return
		let active = true
		const sync = () => {
		void import('../../../services/facilityService').then(({ getSportsFacilities }) => getSportsFacilities())
			.then((items) => {
				if (active) {
					const localIds = new Set(getLocalSportsFacilities().map((item) => item.id))
					setUsingLocalFacilities(items.every((item) => localIds.has(item.id)))
					setFacilities(items)
					setFacilityStatus('ready')
				}
			})
			.catch(() => {
				if (active) setFacilityStatus('error')
			})
		}
		const idleId = typeof window.requestIdleCallback === 'function'
			? window.requestIdleCallback(sync, { timeout: 1500 })
			: window.setTimeout(sync, 500)
		return () => {
			active = false
			if (typeof window.requestIdleCallback === 'function' && typeof idleId === 'number') {
				window.cancelIdleCallback(idleId)
			} else {
				window.clearTimeout(idleId)
			}
		}
	}, [])

	useEffect(() => {
		const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
		return () => window.clearInterval(timer)
	}, [])

	const sports = Array.from(new Set(facilities.flatMap((facility) => facility.sportTypes)))
	const activeSport = sports.includes(selectedSport) ? selectedSport : sports[0]
	const visibleFacilities = facilities.filter((facility) => activeSport && facility.sportTypes.includes(activeSport))
	const resourceKey = visibleFacilities.map((facility) => facility.id).join(',')
	const scheduleKey = `${selectedDate}|${activeSport ?? ''}|${resourceKey}|${refreshVersion}`
	const currentAvailability = availabilityResult?.key === scheduleKey ? availabilityResult : null
	const availability = currentAvailability?.data ?? {}
	const availabilityStatus: LoadStatus = usingLocalFacilities
		? 'ready'
		: facilityStatus !== 'ready'
		? facilityStatus
		: !activeSport || currentAvailability
			? currentAvailability?.error ? 'error' : 'ready'
			: 'loading'

	useEffect(() => {
		let active = true
		if (facilityStatus !== 'ready' || !activeSport || usingLocalFacilities) {
			return () => { active = false }
		}

		void import('../../../services/facilityService').then(({ getFacilityAvailability }) =>
			Promise.all(facilities
				.filter((facility) => activeSport && facility.sportTypes.includes(activeSport))
				.map(async (facility) => [
					facility.id,
					await getFacilityAvailability(facility.id, selectedDate, activeSport),
				] as const)),
		)
			.then((results) => {
				if (active) {
					setAvailabilityResult({ key: scheduleKey, data: Object.fromEntries(results), error: false })
				}
			})
			.catch(() => {
				if (active) setAvailabilityResult({ key: scheduleKey, data: {}, error: true })
			})

		return () => { active = false }
	}, [activeSport, facilities, facilityStatus, resourceKey, scheduleKey, selectedDate, usingLocalFacilities])

	const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'id-ID'
	const dateLabel = selectedDate
		? new Intl.DateTimeFormat(locale, {
				weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
			}).format(new Date(`${selectedDate}T00:00:00`))
		: ''

	const retry = () => {
		if (facilityStatus === 'error') {
			setFacilityStatus('loading')
			void import('../../../services/facilityService').then(({ getSportsFacilities }) => getSportsFacilities())
				.then((items) => {
					setFacilities(items)
					setFacilityStatus('ready')
				})
				.catch(() => setFacilityStatus('error'))
			return
		}
		setRefreshVersion((version) => version + 1)
	}

	const isMobileViewport = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches

	if (isMobileViewport) {
		return (
			<BookingMobileView
				selectedDate={selectedDate}
				dateLabel={dateLabel}
				sports={sports}
				activeSport={activeSport}
				visibleFacilities={visibleFacilities}
				selectedSlot={selectedSlot}
				locale={locale}
				onSelectDate={setSelectedDate}
				onSelectSport={setSelectedSport}
				onCloseSlot={() => setSelectedSlot(null)}
			/>
		)
	}

	return (
		<Suspense fallback={null}>
			<BookingDesktopView
				selectedDate={selectedDate}
				dateLabel={dateLabel}
				sports={sports}
				activeSport={activeSport}
				visibleFacilities={visibleFacilities}
				facilityStatus={facilityStatus}
				availabilityStatus={availabilityStatus}
				availability={availability}
				currentTime={currentTime}
				selectedSlot={selectedSlot}
				locale={locale}
				onSelectDate={setSelectedDate}
				onSelectSport={setSelectedSport}
				onSelectSlot={setSelectedSlot}
				onRetry={retry}
				onCloseSlot={() => setSelectedSlot(null)}
			/>
		</Suspense>
	)
}

