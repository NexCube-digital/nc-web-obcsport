import { api } from './apiService'

const SPORT_CATEGORIES = new Set([
	'futsal',
	'badminton',
	'basketball',
	'volleyball',
	'pickleball',
	'tennis',
	'table_tennis',
	'billiard',
	'swimming',
	'sepakbola',
])

export interface PublicPromo {
	id: string
	code: string
	name: string
	description: string | null
	discountType: 'percentage' | 'fixed'
	discountValue: number
	maxDiscount: number | null
	startDate: string
	endDate: string
	applicableSports: string[] | null
	bannerUrl: string | null
	tenant: { id: string; name: string; slug: string } | null
}

interface ApiSuccess<T> {
	data: T
}

export async function getPublicSportPromos(signal?: AbortSignal): Promise<PublicPromo[]> {
	const response = await api.get<ApiSuccess<PublicPromo[]>>('/public/promos', {
		params: { tenant: 'obc-sport' },
		signal,
	})

	return response.data.data.filter((promo) => {
		const categories = promo.applicableSports ?? []
		return categories.length === 0 || categories.some((category) => SPORT_CATEGORIES.has(category))
	})
}
