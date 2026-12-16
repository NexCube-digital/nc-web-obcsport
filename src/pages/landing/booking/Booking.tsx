import '../../../components/style/booking.css'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getTodayKey } from '../../../utils/orders/checkoutDateUtils'
import type { SelectedBookingSlot } from './Modal'
import BookingDesktopView from './BookingDesktopView'
import { getLocalSportsFacilities } from '../../../services/localFacilityService'
import type { FacilityAvailability, SportsFacility } from '../../../services/facilityService'

type LoadStatus = 'loading' | 'ready' | 'error'

export default function Booking() {
	const { i18n } = useTranslation()
	const [facilities, setFacilities] = useState<SportsFacility[]>(() => getLocalSportsFacilities())
	const [facilityStatus, setFacilityStatus] = useState<LoadStatus>('loading')
	const [usingLocalFacilities, setUsingLocalFacilities] = useState(true)
	const [availabilityResult, setAvailabilityResult] = useState<{
		key: string
		data: Record<string, FacilityAvailability>
		error: boolean
	} | null>(null)
	const [selectedDate, setSelectedDate] = useState(() => getTodayKey())
	const [currentTime, setCurrentTime] = useState(() => new Date())
	const [selectedSport, setSelectedSport] = useState('')
	const [selectedSlot, setSelectedSlot] = useState<SelectedBookingSlot | null>(null)
	const [refreshVersion, setRefreshVersion] = useState(0)

	useEffect(() => {
		let active = true
		void import('../../../services/facilityService').then(({ getSportsFacilitiesFromApi }) => getSportsFacilitiesFromApi())
			.then((items) => {
				if (!active) return
				const localIds = new Set(getLocalSportsFacilities().map((item) => item.id))
				setUsingLocalFacilities(items.length > 0 && items.every((item) => localIds.has(item.id)))
				setFacilities(items)
				setFacilityStatus('ready')
			})
			.catch(() => {
				if (!active) return
				setUsingLocalFacilities(true)
				setFacilityStatus('error')
			})
		return () => {
			active = false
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
	const availabilityStatus: LoadStatus = facilityStatus !== 'ready'
		? facilityStatus
		: usingLocalFacilities
		? 'error'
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
			void import('../../../services/facilityService').then(({ getSportsFacilitiesFromApi }) => getSportsFacilitiesFromApi())
				.then((items) => {
					const localIds = new Set(getLocalSportsFacilities().map((item) => item.id))
					setUsingLocalFacilities(items.length > 0 && items.every((item) => localIds.has(item.id)))
					setFacilities(items)
					setFacilityStatus('ready')
				})
				.catch(() => {
					setUsingLocalFacilities(true)
					setFacilityStatus('error')
				})
			return
		}
		setRefreshVersion((version) => version + 1)
	}

	return (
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
	)
}

