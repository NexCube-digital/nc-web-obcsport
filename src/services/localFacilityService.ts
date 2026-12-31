import { COURT_FACILITIES } from '../data/facilitiesData'
import lapangF1Mobile from '../assets/images/lapang/Lapang F1-mobile.webp'
import type { SportsFacility } from './facilityService'

export function getLocalSportsFacilities(): SportsFacility[] {
	return COURT_FACILITIES.map((court, index): SportsFacility => ({
		id: court.id,
		name: court.courtName,
		slug: court.id === 'futsal-f1' ? 'lapangan-f1' : court.id === 'futsal-f2' ? 'lapangan-f2' : court.id,
		description: court.description,
		resourceType: court.category,
		sportTypes: [court.category],
		capacity: null,
		amenities: court.includes,
		imageUrl: court.id === 'futsal-f1' ? lapangF1Mobile : court.image,
		gallery: null,
		slotMinutes: 60,
		tenantId: 'obc-sport',
		tenant: { id: 'obc-sport', name: 'OBC Sport', slug: 'obc-sport' },
		location: {
			id: court.id === 'sepakbola-tugu' ? 'obc-tugu' : 'obc-main',
			name: court.id === 'sepakbola-tugu' ? 'OBC Tugu Laksana' : 'OBC Sport Center',
			city: court.id === 'sepakbola-tugu' ? 'Bandung Barat' : 'Bandung',
			address: court.id === 'sepakbola-tugu' ? 'Jl. Tugulaksana, Wangunsari, Lembang' : 'Jl. Rancabentang I No. 12, Ciumbuleuit, Bandung',
		},
		fromPrice: court.rawPrice,
		fromPriceFormatted: court.priceFormatted,
		parallelUnits: index + 1,
	}))
}