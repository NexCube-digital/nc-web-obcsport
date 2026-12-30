import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Image } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getPublicSportPromos, type PublicPromo } from '../../../services/publicPromoService'
import { getImageUrl } from '../../../utils/imageUrl'

interface PreviewImage {
	src: string
	alt: string
}

interface EventProps {
	onPreviewImage: (image: PreviewImage) => void
}

const FONT_MONTSERRAT = "font-['Montserrat',sans-serif]"
const SLIDE_MS = 820
// Gerakan halus dari awal hingga berhenti
const easeInOutQuint = (x: number) => (x < 0.5
	? 16 * x * x * x * x * x
	: 1 - Math.pow(-2 * x + 2, 5) / 2)

function Event({ onPreviewImage }: EventProps) {
	const { t } = useTranslation()
	const [promos, setPromos] = useState<PublicPromo[]>([])
	const [isLoading, setIsLoading] = useState(true)
	const carouselRef = useRef<HTMLDivElement>(null)
	const frameRef = useRef(0)
	const isSlidingRef = useRef(false)
	// Promo yang gambarnya gagal dimuat diganti ikon
	const [brokenImages, setBrokenImages] = useState<string[]>([])

	// Hentikan animasi, misalnya saat pengguna menggeser sendiri
	const stopSlide = () => {
		cancelAnimationFrame(frameRef.current)
		isSlidingRef.current = false
		if (carouselRef.current) carouselRef.current.style.scrollSnapType = ''
	}

	useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

	// Geser satu kartu; di ujung akan kembali ke sisi sebaliknya
	const slide = (direction: 1 | -1) => {
		const el = carouselRef.current
		const card = el?.firstElementChild as HTMLElement | null
		if (!el || !card || isSlidingRef.current) return
		stopSlide()
		isSlidingRef.current = true

		const step = card.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0)
		const max = el.scrollWidth - el.clientWidth
		const from = el.scrollLeft
		let to = Math.min(max, Math.max(0, (Math.round(from / step) + direction) * step))
		if (direction === 1 && from >= max - 2) to = 0
		if (direction === -1 && from <= 2) to = max

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			el.scrollLeft = to
			isSlidingRef.current = false
			return
		}

		el.style.scrollSnapType = 'none' // snap dimatikan sementara agar tidak patah-patah
		const startTime = performance.now()
		const animate = (now: number) => {
			const progress = Math.min(1, Math.max(0, (now - startTime) / SLIDE_MS))
			el.scrollLeft = from + (to - from) * easeInOutQuint(progress)
			if (progress < 1) frameRef.current = requestAnimationFrame(animate)
			else {
				el.style.scrollSnapType = ''
				isSlidingRef.current = false
			}
		}
		frameRef.current = requestAnimationFrame(animate)
	}

	useEffect(() => {
		let active = true
		getPublicSportPromos()
			.then((results) => {
				if (active) setPromos(results)
			})
			.catch(() => {
				if (active) setPromos([])
			})
			.finally(() => {
				if (active) setIsLoading(false)
			})
		return () => { active = false }
	}, [])

	if (!isLoading && promos.length === 0) return null

	return (
		<section className="mt-4 sm:mt-6">
			<div className="flex items-center justify-between gap-3">
				<h2 className={`${FONT_MONTSERRAT} text-base font-bold text-[#265021] min-[360px]:text-lg sm:text-xl`}>
					{t('booking.promotions')}
				</h2>
				{promos.length > 3 && (
					<div className="hidden shrink-0 items-center gap-1 min-[1024px]:flex">
						<button type="button" onClick={() => slide(-1)} aria-label="Geser promo ke kiri" className="grid size-9 place-items-center rounded-full border border-[#DDE4D8] bg-white text-[#265021] transition-colors hover:bg-[#EAF1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]">
							<ChevronLeft size={18} />
						</button>
						<button type="button" onClick={() => slide(1)} aria-label="Geser promo ke kanan" className="grid size-9 place-items-center rounded-full border border-[#DDE4D8] bg-white text-[#265021] transition-colors hover:bg-[#EAF1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]">
							<ChevronRight size={18} />
						</button>
					</div>
				)}
			</div>
			{isLoading ? (
				<div className="mt-3 flex gap-3 overflow-hidden">
					{[0, 1, 2].map((item) => (
						<div key={item} className="h-[186px] w-[min(260px,88%)] shrink-0 animate-pulse rounded-2xl bg-[#E8EDE3] min-[1024px]:basis-[calc((100%_-_1.5rem)_/_3)] min-[1024px]:min-w-0" />
					))}
				</div>
			) : (
				<div ref={carouselRef} onPointerDown={stopSlide} onWheel={stopSlide} className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth pt-1 pb-3 scrollbar-none [scroll-behavior:smooth] [touch-action:pan-x] [will-change:scroll-position] [-webkit-overflow-scrolling:touch]">
					{promos.map((promo) => {
						const imageUrl = getImageUrl(promo.bannerUrl)
						const showImage = imageUrl && !brokenImages.includes(String(promo.id))
						return (
							<div
								key={promo.id}
								className="relative flex min-h-[186px] w-[min(260px,88%)] min-w-[210px] shrink-0 snap-start items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white p-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md min-[360px]:gap-3 sm:p-3 min-[833px]:p-3.5 min-[1024px]:basis-[calc((100%_-_1.5rem)_/_3)] min-[1024px]:min-w-0"
							>
								{/* Bingkai mengikuti rasio gambar: tidak terpotong dan tanpa ruang kosong */}
								<div className="shrink-0">
									{showImage ? (
										<button
											type="button"
											onClick={() => onPreviewImage({ src: imageUrl, alt: promo.name })}
											aria-label={t('booking.zoomImage', { name: promo.name })}
											className="block cursor-zoom-in overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]"
										>
											<img
												src={imageUrl}
												alt=""
												onError={() => setBrokenImages((prev) => [...prev, String(promo.id)])}
												className="block h-auto max-h-[140px] w-auto max-w-[96px] transition-transform duration-300 hover:scale-105 min-[360px]:max-w-[120px] sm:max-h-[160px] sm:max-w-[140px]"
												decoding="async"
											/>
										</button>
									) : (
										<div className="grid h-[120px] w-20 place-items-center rounded-lg bg-[#F2F4EF] text-[#687269]">
											<Image size={20} aria-hidden="true" />
										</div>
									)}
								</div>
								<div className="pointer-events-none relative min-w-0">
									<span className="inline-block rounded bg-[#E6F0E0] px-2 py-1 text-[10px] font-bold leading-none text-[#404F14] font-heading">
										{t('booking.promoBadge')}
									</span>
									<h3 className={`mt-1 ${FONT_MONTSERRAT} break-words text-[13px] font-semibold leading-snug text-[#265021] min-[360px]:text-sm`}>
										{promo.name}
									</h3>
									<p className="mt-0.5 break-words text-xs text-[#343133] font-heading">
										{promo.description || t('booking.promoBadge')}
									</p>
								</div>
							</div>
						)
					})}
				</div>
			)}
		</section>
	)
}

export default Event