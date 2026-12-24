import { getLocalSportsFacilities, getSportsFacilities, getSportsFacilitiesFromApi, normalizeSportsFacilities, type SportsFacility } from '../../services/facilityService'
import { getImageUrl } from '../../utils/imageUrl'
import fallbackCourtImage from '../../assets/no-image.webp'

const localCourtImages = import.meta.glob<string>('../../assets/images/lapang/*', {
	eager: true,
	import: 'default',
	query: '?url',
})
const legacyCourtImageAliases: Record<string, string> = {
	'lapang f1': 'lapang f1.webp',
	'lapang f2': 'lapang f2.webp',
	'meja billiard': 'meja billiard.webp',
	'sepak-bola-mockup': 'lapang-bola.webp',
	'tenis-meja-mockup': 'lapang-bola.webp',
}

export type PublicCourt = SportsFacility
export { fallbackCourtImage, normalizeSportsFacilities }

export function getPublicCourts() {
	return getSportsFacilities()
}

export function getPublicCourtsFromApi() {
	return getSportsFacilitiesFromApi()
}

export function getLocalPublicCourts() {
	return normalizeSportsFacilities(getLocalSportsFacilities())
}

function findBundledCourtImage(image: string) {
	const normalizedPath = image.replace(/\\/g, '/')
	const path = normalizedPath.split(/[?#]/, 1)[0]
	const filename = decodeURIComponent(path.slice(path.lastIndexOf('/') + 1)).toLowerCase()
	const extensionlessName = filename.replace(/\.[^.]+$/, '')
	const targetFilename = legacyCourtImageAliases[extensionlessName]
		?? `${extensionlessName}.webp`
	return Object.entries(localCourtImages).find(([assetPath]) =>
		assetPath.toLowerCase().endsWith(`/${targetFilename}`),
	)?.[1] ?? null
}

function resolveCourtImage(image: string) {
	const normalizedPath = image.replace(/\\/g, '/')
	const path = normalizedPath.split(/[?#]/, 1)[0]
	if (path.includes('/src/assets/') || path.startsWith('src/assets/')) {
		return findBundledCourtImage(image) ?? getImageUrl(image)
	}
	return getImageUrl(image)
}

export function getCourtImages(court: PublicCourt) {
	const sourceImages = [court.imageUrl, ...(court.gallery ?? [])]
		.filter((image): image is string => Boolean(image))
	const images = sourceImages
		.map(resolveCourtImage)
		.filter((image): image is string => Boolean(image))
	const localFallbacks = sourceImages
		.filter((image) => image.replace(/\\/g, '/').includes('/assets/layanan/'))
		.map(findBundledCourtImage)
		.filter((image): image is string => Boolean(image))
	const candidates = [...new Set([...images, ...localFallbacks])]
	return candidates.length ? candidates : [fallbackCourtImage]
}

export function formatCourtPrice(price: number | null, formattedPrice: string | null, fallback = 'Harga tersedia saat booking') {
	return formattedPrice ?? (price == null ? fallback : `Mulai ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(price)}`)
}
