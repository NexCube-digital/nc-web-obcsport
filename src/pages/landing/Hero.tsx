import { useEffect, useState } from 'react'
import { preload } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useIsMobile } from '../../hooks/useIsMobile'
import lapangF1 from '../../assets/images/lapang/Lapang F1.webp'
import lapangF1Mobile from '../../assets/images/lapang/Lapang F1-mobile.webp'
import futsalF2 from '../../assets/images/lapang/academy2.webp'
import futsalF2Mobile from '../../assets/images/lapang/academy2-mobile.webp'
import lapangF2 from '../../assets/images/lapang/Lapang F2.webp'
import lapangF2Mobile from '../../assets/images/lapang/Lapang F2-mobile.webp'
import mejaBilliard from '../../assets/images/lapang/Meja Billiard.webp'
import mejaBilliardMobile from '../../assets/images/lapang/Meja Billiard-mobile.webp'

const HERO_IMAGES = [lapangF1, futsalF2, lapangF2, mejaBilliard]
const MOBILE_HERO_IMAGES = [lapangF1Mobile, futsalF2Mobile, lapangF2Mobile, mejaBilliardMobile]
const HERO_IMAGE_DIMENSIONS = [
	{ width: 1050, height: 786 },
	{ width: 1679, height: 937 },
	{ width: 900, height: 1200 },
	{ width: 1448, height: 1086 },
]
const MOBILE_HERO_IMAGE_DIMENSIONS = [
	{ width: 640, height: 479 },
	{ width: 640, height: 357 },
	{ width: 640, height: 853 },
	{ width: 640, height: 480 },
]
type HeroImageStackProps = {
	activeSlide: number
	transitionId: number
	images: string[]
	dimensions: { width: number; height: number }[]
	mobileImages?: string[]
	mobileDimensions?: { width: number; height: number }[]
	alt: string
	imageClassName: string
	incomingClassName: string
	mobile?: boolean
}

function HeroImageStack({
	activeSlide,
	transitionId,
	images,
	dimensions,
	mobileImages,
	mobileDimensions,
	alt,
	imageClassName,
	incomingClassName,
	mobile = false,
}: HeroImageStackProps) {
	const [displayedSlide, setDisplayedSlide] = useState(activeSlide)
	const [loadedIncomingSlide, setLoadedIncomingSlide] = useState<{ slide: number; transitionId: number } | null>(null)
	const incomingSlide = activeSlide === displayedSlide ? null : activeSlide
	const isIncomingVisible = incomingSlide !== null
		&& loadedIncomingSlide?.slide === incomingSlide
		&& loadedIncomingSlide.transitionId === transitionId
	const slidesToRender = incomingSlide === null ? [displayedSlide] : [displayedSlide, incomingSlide]

	return (
		<>
			{slidesToRender.map((slide) => {
				const isIncoming = slide === incomingSlide
				const isVisible = isIncoming ? isIncomingVisible : !isIncomingVisible
				const mobileFocusClass = mobile && dimensions[slide].width > dimensions[slide].height
					? 'scale-[1.32] [transform-origin:center_78%]'
					: ''
				const image = (
					<img
						key={slide}
						src={images[slide]}
						alt={isIncoming ? '' : alt}
						aria-hidden={isIncoming || undefined}
						loading={isIncoming || slide === 0 ? 'eager' : 'lazy'}
						fetchPriority={!isIncoming && slide === 0 ? 'high' : 'auto'}
						decoding="async"
						width={dimensions[slide].width}
						height={dimensions[slide].height}
						className={`hero-crossfade ${isIncoming ? incomingClassName : imageClassName} ${mobileFocusClass}`}
						style={{ opacity: isVisible ? 1 : 0 }}
						onLoad={isIncoming ? () => {
							if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
								setDisplayedSlide(slide)
								return
							}

							window.requestAnimationFrame(() => {
								window.requestAnimationFrame(() => setLoadedIncomingSlide({ slide, transitionId }))
							})
						} : undefined}
						onTransitionEnd={isIncoming ? (event) => {
							if (event.propertyName !== 'opacity' || !isIncomingVisible) return
							setDisplayedSlide(slide)
						} : undefined}
					/>
				)

				return mobile ? (
					<picture key={slide}>
						{mobileImages?.[slide] && (
							<source
								media="(max-width: 767px)"
								srcSet={`${mobileImages[slide]} ${mobileDimensions?.[slide]?.width ?? 640}w, ${images[slide]} ${dimensions[slide].width}w`}
								sizes="100svh"
							/>
						)}
						{image}
					</picture>
				) : image
			})}
		</>
	)
}

function Hero() {
	const [slideState, setSlideState] = useState({ activeSlide: 0, transitionId: 0 })
	const { activeSlide, transitionId } = slideState
	const navigate = useNavigate()
	const { t } = useTranslation()
	const isMobile = useIsMobile()
	preload(HERO_IMAGES[0], {
		as: 'image',
		fetchPriority: 'high',
		...(isMobile ? {
			imageSrcSet: `${MOBILE_HERO_IMAGES[0]} ${MOBILE_HERO_IMAGE_DIMENSIONS[0].width}w, ${HERO_IMAGES[0]} ${HERO_IMAGE_DIMENSIONS[0].width}w`,
			imageSizes: '100svh',
		} : {}),
	})
	const changeSlide = (nextSlide: number) => {
		setSlideState((current) => nextSlide === current.activeSlide
			? current
			: { activeSlide: nextSlide, transitionId: current.transitionId + 1 })
	}

	useEffect(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

		const timer = window.setInterval(() => {
			if (document.visibilityState === 'visible') {
				setSlideState((current) => ({
					activeSlide: (current.activeSlide + 1) % HERO_IMAGES.length,
					transitionId: current.transitionId + 1,
				}))
			}
		}, 6000)

		return () => window.clearInterval(timer)
	}, [])

	return isMobile ? (
		<section className="relative min-h-[calc(100svh-4rem)] min-[360px]:min-h-[calc(100svh-5rem)] sm:min-h-[calc(100svh-6.25rem)] overflow-hidden bg-[#E9E7E0] md:hidden">
			<HeroImageStack
				activeSlide={activeSlide}
				transitionId={transitionId}
				images={HERO_IMAGES}
				dimensions={HERO_IMAGE_DIMENSIONS}
				mobileImages={MOBILE_HERO_IMAGES}
				mobileDimensions={MOBILE_HERO_IMAGE_DIMENSIONS}
				alt={t('landing.heroAlt')}
				imageClassName="absolute inset-0 h-full w-full object-cover"
				incomingClassName="absolute inset-0 h-full w-full object-cover"
				mobile
			/>
				<div
					className="absolute inset-0"
					style={{
						background:
							'linear-gradient(to bottom, #E9E7E0 0%, rgba(233,231,224,0) 38%, rgba(20,61,31,0.92) 100%)',
					}}
				/>

				<div className="absolute inset-x-0 bottom-0 px-6 pb-32 text-center text-white">
					<h1 className="line-clamp-3 font-heading text-2xl font-bold leading-tight">
						{t('landing.heroTitle')}
					</h1>
					<p className="mx-auto mt-3 line-clamp-3 max-w-[340px] text-sm leading-relaxed">
						{t('landing.heroDescription')}
					</p>

					<div className="mt-6 flex justify-center gap-2">
						{HERO_IMAGES.map((_, index) => (
							<button
								key={index}
								type="button"
								aria-label={t('landing.showPhoto', { number: index + 1 })}
								aria-pressed={index === activeSlide}
								onClick={() => changeSlide(index)}
								className="relative h-1.5 w-9 cursor-pointer overflow-hidden rounded-full bg-white/50"
							>
								{index === activeSlide && (
									<span
										key={activeSlide}
										className="hero-progress absolute inset-y-0 left-0 w-full origin-left rounded-full bg-white"
									/>
								)}
							</button>
						))}
					</div>
				</div>
		</section>
	) : (
		<section className="hidden border-y border-[#D4D4D4] bg-[#FDFCF7] md:flex md:min-h-[min(760px,calc(100svh-100px))] md:items-center">
				<div className="mx-auto grid max-w-[1248px] items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 md:py-16 lg:grid-cols-2 lg:gap-16 lg:py-16">
					<div className="text-center lg:text-left">
						<span className="inline-block rounded-full bg-[#E8EDE3] px-3 py-1.5 font-heading text-[10px] font-bold tracking-wide text-[#404F14] sm:px-4 sm:py-2 sm:text-xs">
							{t('landing.heroBadge')}
						</span>

						<h1 className="mt-4 font-heading text-3xl font-bold leading-tight text-[#343133] sm:mt-5 sm:text-4xl lg:text-5xl">
							{t('landing.heroTitle')}
						</h1>

						<p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#343133] sm:mt-5 sm:text-base lg:mx-0">
							{t('landing.heroDescription')}
						</p>

						<div className="mt-6 sm:mt-8">
							<button
								type="button"
								onClick={() => navigate('/register')}
								className="w-full cursor-pointer rounded-lg bg-[#CDF178] px-6 py-3 font-heading font-bold text-[#404F14] transition-colors hover:bg-[#9AAD3E] sm:w-auto"
							>
								{t('landing.startBooking')}
							</button>
						</div>
					</div>

					<div className="relative mx-auto aspect-[534/418] w-full max-w-[580px] overflow-hidden rounded-2xl bg-[#E9E7E0] shadow-[0_18px_40px_rgba(52,49,51,0.08)] sm:rounded-3xl lg:ml-auto lg:mr-0">
						<HeroImageStack
							activeSlide={activeSlide}
							transitionId={transitionId}
							images={HERO_IMAGES}
							dimensions={HERO_IMAGE_DIMENSIONS}
							alt={t('landing.heroAlt')}
							imageClassName="h-full w-full object-cover"
							incomingClassName="absolute inset-0 h-full w-full object-cover"
						/>
						<div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-5">
							{HERO_IMAGES.map((_, index) => (
								<button
									key={index}
									type="button"
									aria-label={t('landing.showPhoto', { number: index + 1 })}
									aria-pressed={index === activeSlide}
									onClick={() => changeSlide(index)}
									className="relative h-1.5 w-7 cursor-pointer overflow-hidden rounded-full bg-white/60 sm:w-9"
								>
									{index === activeSlide && (
										<span
											key={activeSlide}
											className="hero-progress absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[#343133]"
										/>
									)}
								</button>
							))}
						</div>
					</div>
				</div>
		</section>
	)
}

export default Hero
