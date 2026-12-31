import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { getPublicSportPromos, type PublicPromo } from '../../services/publicPromoService'
import { getImageUrl } from '../../utils/imageUrl'

const SLIDE_MS = 650
// Mulai pelan, cepat di tengah, lalu melambat saat berhenti
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

function Promo() {
	const { t } = useTranslation()
	const [promos, setPromos] = useState<PublicPromo[]>([])
	const [isLoading, setIsLoading] = useState(true)
	const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(null)
	const [isImageZoomed, setIsImageZoomed] = useState(false)

	const dialogRef = useRef<HTMLDivElement>(null)
	const closeButtonRef = useRef<HTMLButtonElement>(null)
	const carouselRef = useRef<HTMLDivElement>(null)
	const frameRef = useRef(0)

	// Hentikan animasi, misalnya saat pengguna menggeser sendiri
	const stopSlide = () => {
		cancelAnimationFrame(frameRef.current)
		if (carouselRef.current) carouselRef.current.style.scrollSnapType = ''
	}

	useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

	// Geser satu kartu; di ujung akan kembali ke sisi sebaliknya
	const slide = (direction: 1 | -1) => {
		const el = carouselRef.current
		const card = el?.firstElementChild as HTMLElement | null
		if (!el || !card) return
		stopSlide()

		const step = card.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0)
		const max = el.scrollWidth - el.clientWidth
		const from = el.scrollLeft
		let to = Math.min(max, Math.max(0, (Math.round(from / step) + direction) * step))
		if (direction === 1 && from >= max - 2) to = 0
		if (direction === -1 && from <= 2) to = max

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			el.scrollLeft = to
			return
		}

		el.style.scrollSnapType = 'none' // snap dimatikan sementara agar tidak patah-patah
		const startTime = performance.now()
		const animate = (now: number) => {
			const progress = Math.min(1, Math.max(0, (now - startTime) / SLIDE_MS))
			el.scrollLeft = from + (to - from) * easeInOutCubic(progress)
			if (progress < 1) frameRef.current = requestAnimationFrame(animate)
			else el.style.scrollSnapType = ''
		}
		frameRef.current = requestAnimationFrame(animate)
	}

	const closePreview = useCallback(() => {
		setPreviewImage(null)
		setIsImageZoomed(false)
	}, [])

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

	// Klik area kosong (bukan gambar/tombol) menutup modal
	const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget) closePreview()
	}

	useEffect(() => {
		if (!previewImage) return

		const previouslyFocused = document.activeElement as HTMLElement | null
		const previousOverflow = document.body.style.overflow

		document.body.style.overflow = 'hidden'
		closeButtonRef.current?.focus()

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				closePreview()
				return
			}

			if (event.key === 'Tab' && dialogRef.current) {
				const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
					'button, [href], [tabindex]:not([tabindex="-1"])',
				)
				if (focusable.length === 0) return

				const first = focusable[0]
				const last = focusable[focusable.length - 1]

				if (event.shiftKey && document.activeElement === first) {
					event.preventDefault()
					last.focus()
				} else if (!event.shiftKey && document.activeElement === last) {
					event.preventDefault()
					first.focus()
				}
			}
		}

		window.addEventListener('keydown', handleKeyDown)

		return () => {
			document.body.style.overflow = previousOverflow
			window.removeEventListener('keydown', handleKeyDown)
			previouslyFocused?.focus()
		}
	}, [previewImage, closePreview])

	if (!isLoading && promos.length === 0) return null

	return (
		<section className="mx-auto max-w-[1248px] px-4 pt-10 sm:px-6 sm:pt-12">
			<div className="flex items-center justify-between gap-3">
				<h2 className="font-['Montserrat',sans-serif] text-base font-bold text-[#265021] min-[360px]:text-lg sm:text-xl">
					{t('landing.promoTitle')}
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
				<div className="mt-4 flex gap-4 overflow-hidden" aria-hidden="true">
					{[0, 1, 2].map((item) => (
						<div key={item} className="h-[174px] w-[min(360px,88vw)] shrink-0 animate-pulse rounded-lg bg-[#E8EDE3] sm:h-[184px] min-[1024px]:basis-[calc((100%_-_2rem)_/_3)] min-[1024px]:min-w-0" />
					))}
				</div>
			) : (
			<div ref={carouselRef} onPointerDown={stopSlide} onWheel={stopSlide} className="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pt-1 pb-4 scrollbar-none">
				{promos.map((promo) => {
					const imageUrl = getImageUrl(promo.bannerUrl)
					return (
					<article
						key={promo.id}
						className="flex w-[min(360px,88vw)] min-w-[300px] shrink-0 snap-start items-center gap-4 rounded-lg border border-[#E5E5E5] bg-white p-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md sm:gap-5 sm:p-4 min-[1024px]:basis-[calc((100%_-_2rem)_/_3)] min-[1024px]:min-w-0"
					>
						<div className="h-[160px] w-[120px] shrink-0 overflow-hidden rounded-md bg-white sm:h-[168px] sm:w-[126px] min-[1200px]:h-[160px] min-[1200px]:w-[120px]">
							{imageUrl ? (
								<button
									type="button"
									onClick={() => {
										setIsImageZoomed(false)
										setPreviewImage({ src: imageUrl, alt: promo.name })
									}}
									aria-label={t('landing.zoomImage', { title: promo.name })}
									className="h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#404F14]"
								>
									<img
										src={imageUrl}
										alt=""
										className="h-full w-full object-contain object-center"
										loading="lazy"
										decoding="async"
									/>
								</button>
							) : (
								<div className="grid h-full place-items-center text-xs text-[#687269]">
									{t('landing.promoImageUnavailable', { defaultValue: 'Gambar tidak tersedia' })}
								</div>
							)}
						</div>
						<div className="min-w-0 flex-1">
							<span className="inline-block rounded bg-[#E6F0E0] px-2.5 py-1.5 text-[11px] font-bold leading-none text-[#404F14] font-heading">
								{t('landing.promoBadge')}
							</span>
							<h3 className="mt-2 break-words font-['Montserrat',sans-serif] text-sm font-semibold leading-snug text-[#265021] sm:text-base">
								{promo.name}
							</h3>
							<p className="mt-1 break-words text-sm text-[#343133] font-heading">
								{promo.description || t('landing.promoBadge')}
							</p>
						</div>
					</article>
					)
				})}
			</div>
			)}

			{previewImage &&
				createPortal(
					<div
						ref={dialogRef}
						role="dialog"
						aria-modal="true"
						aria-label={previewImage.alt}
						onClick={handleBackdropClick}
						className="fixed inset-0 z-[9999] bg-black/90"
					>
						<div className="absolute right-4 top-4 z-10 flex gap-2">
							<button
								type="button"
								onClick={() => setIsImageZoomed((zoomed) => !zoomed)}
								aria-label={isImageZoomed ? t('landing.zoomOut') : t('landing.zoomIn')}
								className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
							>
								{isImageZoomed ? <ZoomOut size={22} /> : <ZoomIn size={22} />}
							</button>
							<button
								ref={closeButtonRef}
								type="button"
								onClick={closePreview}
								aria-label={t('landing.closeImage')}
								className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
							>
								<X size={22} />
							</button>
						</div>

						<div className="h-full w-full overflow-auto overscroll-contain" onClick={handleBackdropClick}>
							<div
								className="flex min-h-full w-max min-w-full items-center justify-center p-4 pt-20"
								onClick={handleBackdropClick}
							>
								<img
									src={previewImage.src}
									alt={previewImage.alt}
									onClick={() => setIsImageZoomed((zoomed) => !zoomed)}
									draggable={false}
									className={
										isImageZoomed
											? 'w-[min(200vw,1600px)] max-w-none cursor-zoom-out select-none'
											: 'max-h-[calc(100vh-6rem)] max-w-full cursor-zoom-in select-none object-contain'
									}
								/>
							</div>
						</div>
					</div>,
					document.body,
				)}
		</section>
	)
}

export default Promo