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

function Event({ onPreviewImage }: EventProps) {
	const { t } = useTranslation()
	const [promos, setPromos] = useState<PublicPromo[]>([])
	const [isLoading, setIsLoading] = useState(true)
	const carouselRef = useRef<HTMLDivElement>(null)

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
						<button type="button" onClick={() => carouselRef.current?.scrollBy({ left: -carouselRef.current.clientWidth, behavior: 'smooth' })} aria-label="Geser promo ke kiri" className="grid size-9 place-items-center rounded-full border border-[#DDE4D8] bg-white text-[#265021] transition-colors hover:bg-[#EAF1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]">
							<ChevronLeft size={18} />
						</button>
						<button type="button" onClick={() => carouselRef.current?.scrollBy({ left: carouselRef.current.clientWidth, behavior: 'smooth' })} aria-label="Geser promo ke kanan" className="grid size-9 place-items-center rounded-full border border-[#DDE4D8] bg-white text-[#265021] transition-colors hover:bg-[#EAF1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]">
							<ChevronRight size={18} />
						</button>
					</div>
				)}
			</div>
			{isLoading ? (
				<div className="-mx-3 mt-3 flex gap-3 overflow-hidden px-3 min-[833px]:mx-0 min-[833px]:px-0">
					{[0, 1, 2].map((item) => (
						<div key={item} className="h-[186px] w-[min(260px,88%)] shrink-0 animate-pulse rounded-2xl bg-[#E8EDE3] min-[1024px]:basis-[calc((100%_-_1.5rem)_/_3)] min-[1024px]:min-w-0" />
					))}
				</div>
			) : (
				<div ref={carouselRef} className="-mx-3 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-3 pt-1 pb-3 scrollbar-none min-[360px]:-mx-4 min-[360px]:scroll-px-4 min-[360px]:px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 min-[833px]:mx-0 min-[833px]:px-0">
					{promos.map((promo) => {
						const imageUrl = getImageUrl(promo.bannerUrl)
						return (
							<div
								key={promo.id}
								className="relative flex min-h-[186px] w-[min(260px,88%)] min-w-[210px] shrink-0 snap-start items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white p-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md min-[360px]:gap-3 sm:p-3 min-[833px]:p-3.5 min-[1024px]:basis-[calc((100%_-_1.5rem)_/_3)] min-[1024px]:min-w-0"
							>
								<div className="h-[88px] w-14 shrink-0 overflow-hidden rounded-lg bg-[#F2F4EF] min-[360px]:h-[110px] min-[360px]:w-[72px] min-[833px]:h-[120px] min-[833px]:w-20">
									{imageUrl ? (
										<button
											type="button"
											onClick={() => onPreviewImage({ src: imageUrl, alt: promo.name })}
											aria-label={t('booking.zoomImage', { name: promo.name })}
											className="h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]"
										>
											<img src={imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
										</button>
									) : (
										<div className="grid h-full place-items-center text-[#687269]">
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