import { api } from './apiService'
import { getLocalSportsFacilities } from './localFacilityService'

export { getLocalSportsFacilities } from './localFacilityService'

interface ApiSuccess<T> {
	success: true
	data: T
}

export interface SportsFacility {
	id: string
	name: string
	slug: string
	description: string | null
	resourceType: string
	sportTypes: string[]
	capacity: number | null
	parallelUnits?: number
	amenities: string[]
	imageUrl: string | null
	gallery: string[] | null
	slotMinutes: number
	tenantId: string
	tenant: { id: string; name: string; slug: string }
	location: { id: string; name: string; city: string; address: string } | null
	fromPrice: number | null
	fromPriceFormatted: string | null
}

export interface FacilityPriceTier {
	id: string
	dayType: 'weekday' | 'weekend' | 'holiday'
	tierStart: number
	tierEnd: number
	sportTypes?: string[] | null
	pricePerHour: number
	pricePerHourFormatted: string
	priority: number
}

export async function getFacilityPriceTiers(resourceId: string, sportType?: string) {
	const response = await api.get<ApiSuccess<FacilityPriceTier[]>>(`/sports/resources/${resourceId}/pricing`, {
		params: sportType ? { sportType } : undefined,
	})
	return response.data.data
}

export interface AvailabilitySlot {
	startMinute: number
	endMinute: number
	startTime: string
	endTime: string
	status: 'available' | 'booked' | 'locked' | 'maintenance' | 'closed'
	available: boolean
	price: number | null
	priceFormatted: string | null
	lockExpiresAt: string | null
}

export interface FacilityAvailability {
	resourceId: string
	resourceName: string
	date: string
	dayOfWeek: string
	slotMinutes: number
	startIntervalMinutes: number
	isClosed: boolean
	operatingHours: { openTime: string; closeTime: string } | null
	slots: AvailabilitySlot[]
	counts: { total: number; available: number; booked: number; locked: number }
}

export interface FacilityCalendarDate {
	date: string
	status: 'available' | 'partial' | 'full' | 'closed' | 'maintenance'
	availableCount: number
	totalCount: number
	hasBookings: boolean
}

export interface FacilityCalendar {
	resourceId: string
	from: string
	to: string
	dates: FacilityCalendarDate[]
}

export interface AvailabilitySummaryResource {
	id: string
	name: string
	slug: string
	status: 'available' | 'partial' | 'full' | 'closed'
	available: boolean
	availableCount: number
	totalCount: number
}

export interface AvailabilitySummary {
	date: string
	hasFullDayAvailabilityIssue: boolean
	messages: string[]
	resources: AvailabilitySummaryResource[]
}

export async function getAvailabilitySummary(date?: string, tenant = 'obc-sport') {
	const response = await api.get<ApiSuccess<AvailabilitySummary>>('/sports/availability/summary', {
		params: { ...(date ? { date } : {}), tenant },
	})
	return response.data.data
}

export async function getSportsFacilitiesFromApi(tenant = 'obc-sport') {
	const response = await api.get<ApiSuccess<SportsFacility[]>>('/sports/resources', {
		params: { tenant },
		timeout: 30_000,
	})
	return response.data.data
}

export async function getSportsFacilities(tenant = 'obc-sport') {
	try {
		return await getSportsFacilitiesFromApi(tenant)
	} catch {
		return getLocalSportsFacilities()
	}
}

export function normalizeSportsFacilities(resources: SportsFacility[]): SportsFacility[] {
	const text = (resource: SportsFacility) => `${resource.slug} ${resource.name} ${resource.description ?? ''} ${resource.sportTypes.join(' ')}`.toLocaleLowerCase('id-ID')
	const find = (matcher: (resource: SportsFacility) => boolean) => resources.find(matcher)

	const categories: Array<(resource: SportsFacility) => boolean> = [
		(resource) => /lapangan[- ]?f1|futsal[- ]?f1|lapang[- ]?f1/.test(text(resource)) || (/futsal/.test(text(resource)) && /f1|utama/.test(text(resource))),
		(resource) => /lapangan[- ]?f2|futsal[- ]?f2|lapang[- ]?f2/.test(text(resource)) || (/futsal/.test(text(resource)) && /f2/.test(text(resource))),
		(resource) => /sepak|soccer|football|lapang[- ]?bola/.test(text(resource)) || resource.sportTypes.some((sport) => sport === 'sepakbola'),
		(resource) => /biliard|billiard/.test(text(resource)) || resource.sportTypes.some((sport) => sport === 'biliard'),
		(resource) => /tenis[- ]?meja|table[- ]?tennis|table_tennis/.test(text(resource)) || resource.sportTypes.some((sport) => sport === 'tenis-meja' || sport === 'table_tennis'),
	]

	return categories.map((matcher) => find(matcher)).filter((resource): resource is SportsFacility => Boolean(resource))
}

export async function getFacilityAvailability(
	resourceId: string,
	date: string,
	sportType?: string,
) {
	const response = await api.get<ApiSuccess<FacilityAvailability>>('/sports/availability', {
		params: { resourceId, date, ...(sportType ? { sportType } : {}) },
	})
	return response.data.data
}

export async function getFacilityCalendar(resourceId: string, from: string, to: string) {
	const response = await api.get<ApiSuccess<FacilityCalendar>>('/sports/availability/calendar', {
		params: { resourceId, from, to },
	})
	return response.data.data
}
