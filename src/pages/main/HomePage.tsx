import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, ZoomIn, ZoomOut } from 'lucide-react'
import NavbarDashboard from '../../components/layout/Navbar'
import DeferredFooter from '../../components/layout/DeferredFooter'
import ScrollReveal from '../../components/animation/ScrollReveal'
import DeferredSection from '../../components/layout/DeferredSection'
import type { OrderModalFacility } from '../../components/ui/OrderModal'
import Hero from './home/Hero'
import type { FacilityCard } from './home/Court'
import { getSportsFacilities } from '../../services/facilityService'
import { useAuth } from '../../hooks/useAuth'
import type { SportsFacility } from '../../services/facilityService'
import { getImageUrl } from '../../utils/imageUrl'
import { useIsMobile } from '../../hooks/useIsMobile'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'

const Court = lazy(() => import('./home/Court'))
const Information = lazy(() => import('./home/Information'))
const Event = lazy(() => import('./home/Event'))
const OrderModal = lazy(() => import('../../components/ui/OrderModal'))

/* Tipe data  */
const AMENITY_ICONS: Record<string, 'toilet' | 'led' | 'foodcourt' | 'mushola' | 'parkir'> = {
  toilet: 'toilet',
  led: 'led',
  foodcourt: 'foodcourt',
  mushola: 'mushola',
  musholla: 'mushola',
  parkir: 'parkir',
  parkir_luas: 'parkir',
}

function HomePage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isMobile = useIsMobile()
  const userName = user?.name ?? t('common.myAccount')
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [selectedFacility, setSelectedFacility] = useState<FacilityCard | null>(null)
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(null)
  const [isImageZoomed, setIsImageZoomed] = useState(false)
  const [apiFacilities, setApiFacilities] = useState<FacilityCard[]>([])
  const [facilityLoadStatus, setFacilityLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [facilityRetry, setFacilityRetry] = useState(0)
  const [hasScrolled, setHasScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > 0)
  const navigate = useNavigate()

  useEffect(() => {
    if (hasScrolled) return

    const handleScroll = () => {
      if (window.scrollY <= 0) return
      setHasScrolled(true)
      window.removeEventListener('scroll', handleScroll)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [hasScrolled])

  useEffect(() => {
    if (isMobile && !hasScrolled) return

    let active = true
    getSportsFacilities()
      .then((resources) => {
        if (!active) return
        setApiFacilities(toFacilityCards(resources, t))
        setFacilityLoadStatus('ready')
      })
      .catch(() => {
        if (!active) return
        setApiFacilities([])
        setFacilityLoadStatus('error')
      })

    return () => { active = false }
  }, [facilityRetry, hasScrolled, isMobile, t])

  useEffect(() => {
    if (!previewImage) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewImage(null)
    }
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      setIsImageZoomed(false)
    }
  }, [previewImage])

  useEffect(() => {
    const debounceTimer = window.setTimeout(() => {
      setSubmittedSearch(searchQuery.trim())
    }, 300)

    return () => window.clearTimeout(debounceTimer)
  }, [searchQuery])

  const handleSearch = () => {
    setSubmittedSearch(searchQuery.trim())
  }

  const modalFacility: OrderModalFacility | null = selectedFacility
    ? {
        id: selectedFacility.id,
        name: selectedFacility.name,
        image: selectedFacility.image,
        sports: (selectedFacility.bookingOptions ?? selectedFacility.sportTypes?.map((sport) => toSportOption(sport, t)).filter((sport) => sport.id !== 'volleyball') ?? []).map((sport) => ({
          ...sport,
          label: sport.id.startsWith('meja-')
            ? t('home.facilities.table', { number: sport.id.replace('meja-', '') })
            : t(`home.sports.${('sportType' in sport ? sport.sportType : undefined) ?? sport.id}`, { defaultValue: sport.label }),
        })),
        specification: selectedFacility.description || '',
        selectionTitle: selectedFacility.selectionTitle,
        amenities: selectedFacility.amenities?.length
          ? selectedFacility.amenities.map((amenity, index) => ({
              id: `${amenity}-${index}`,
              label: t(`home.amenities.${amenity === 'musholla' ? 'mushola' : amenity}`, { defaultValue: amenity.replaceAll('_', ' ') }),
              icon: AMENITY_ICONS[amenity] ?? 'parkir',
            }))
          : [],
      }
    : null

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white font-body text-[#343133]">
      <NavbarDashboard userName={userName} />

      <main className="mx-auto w-full max-w-[1248px] flex-1 px-3 pt-4 pb-10 min-[360px]:px-4 sm:px-6 sm:pt-6 sm:pb-16">
        <ScrollReveal>
          <Hero
            userName={userName}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onSearch={handleSearch}
          />
        </ScrollReveal>

        <DeferredSection
          className="min-h-[164px] sm:min-h-[190px]"
          placeholderClassName="min-h-[164px] sm:min-h-[190px]"
        >
          <Information />
        </DeferredSection>

        <DeferredSection
          className="min-h-[260px] min-[833px]:min-h-[190px]"
          placeholderClassName="min-h-[260px] min-[833px]:min-h-[190px]"
        >
          <Event onPreviewImage={setPreviewImage} />
        </DeferredSection>

        <DeferredSection
          startAfterScroll={isMobile}
          className="min-h-[1213px] md:min-h-[1000px] lg:min-h-[720px]"
          placeholderClassName="min-h-[1213px] md:min-h-[1000px] lg:min-h-[720px]"
        >
          <Court
            submittedSearch={submittedSearch}
            onPreviewImage={setPreviewImage}
            onSelectFacility={setSelectedFacility}
            facilities={apiFacilities}
            loadStatus={facilityLoadStatus}
            onRetry={() => {
              setFacilityLoadStatus('loading')
              setFacilityRetry((current) => current + 1)
            }}
          />
        </DeferredSection>
      </main>

      <DeferredFooter />

      {/* Modal pemesanan */}
      {modalFacility && (
        <Suspense fallback={null}>
          <OrderModal
            facility={modalFacility}
            onClose={() => setSelectedFacility(null)}
            onOrder={(facilityId, sportType) => {
              const facility = selectedFacility
              setSelectedFacility(null)
              navigate('/checkout', {
                state: { resourceId: facilityId, sportType, facility },
              })
            }}
          />
        </Suspense>
      )}

      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewImage.alt}
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreviewImage(null)
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
        >
          <div className="absolute right-4 top-4 flex gap-2">
            <button
              type="button"
              onClick={() => setIsImageZoomed((zoomed) => !zoomed)}
              aria-label={isImageZoomed ? t('landing.zoomOut') : t('landing.zoomIn')}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              {isImageZoomed ? <ZoomOut size={22} /> : <ZoomIn size={22} />}
            </button>
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label={t('landing.closeImage')}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X size={22} />
            </button>
          </div>
          <div className="max-h-[90vh] max-w-[94vw] overflow-auto">
            <img
              src={previewImage.src}
              alt={previewImage.alt}
              className={isImageZoomed ? 'w-[140vw] max-w-[1400px]' : 'max-h-[88vh] max-w-[94vw]'}
            />
          </div>
        </div>
      )}
    </div>
  )
}

const SPORT_ICONS = {
  futsal: 'futsal',
  badminton: 'badminton',
  basketball: 'basket',
  volleyball: 'basket',
  pickleball: 'pickleball',
  tennis: 'sepakbola',
  billiard: 'biliard',
  sepakbola: 'sepakbola',
  swimming: 'sepakbola',
  event: 'sepakbola',
  other: 'sepakbola',
} as const

function toSportOption(sportType: string, t: TFunction) {
  return {
    id: sportType,
    label: t(`home.sports.${sportType}`, { defaultValue: sportType }),
    icon: SPORT_ICONS[sportType as keyof typeof SPORT_ICONS] ?? 'sepakbola',
  }
}

function toFacilityCard(resource: SportsFacility, t: TFunction): FacilityCard {
  const sportNames = resource.sportTypes
    .filter((sport) => sport !== 'volleyball')
    .map((sport) => t(`home.sports.${sport}`, { defaultValue: sport }))
  const image = getImageUrl(resource.imageUrl ?? resource.gallery?.[0]) ?? ''

  return {
    id: resource.id,
    name: resource.name,
    description: sportNames.join(', ') || resource.description || resource.resourceType,
    badge: t('booking.available'),
    buttonLabel: t('booking.bookCourt'),
    image,
    sportTypes: resource.sportTypes,
    slotMinutes: resource.slotMinutes,
    fromPrice: resource.fromPrice,
    fromPriceFormatted: resource.fromPriceFormatted,
    amenities: resource.amenities ?? [],
    location: resource.location,
  }
}

function toFacilityCards(resources: SportsFacility[], t: TFunction): FacilityCard[] {
  const resourcesBySlug = new Map(resources.map((resource) => [resource.slug, resource]))
  const facilities: FacilityCard[] = []
  const appendResource = (slug: string, name: string, sportTypes?: string[], description?: string) => {
    const aliases = slug === 'lapangan-f1'
      ? ['lapangan-f1', 'futsal-f1']
      : slug === 'lapangan-f2'
        ? ['lapangan-f2', 'futsal-f2']
        : slug === 'lapang-sepak-bola'
          ? ['lapang-sepak-bola', 'lapangan-sepak-bola', 'sepak-bola', 'sepakbola-f2']
          : [slug]
    const resource = aliases.map((alias) => resourcesBySlug.get(alias)).find(Boolean)
      ?? resources.find((item) => {
        const text = `${item.slug} ${item.name} ${item.description ?? ''} ${item.sportTypes.join(' ')}`.toLocaleLowerCase('id-ID')
        if (slug === 'lapangan-f1') return /lapangan[- ]?f1|futsal[- ]?f1/.test(text) || (/futsal/.test(text) && /f1|utama/.test(text))
        if (slug === 'lapangan-f2') return /lapangan[- ]?f2|futsal[- ]?f2/.test(text) || (/futsal/.test(text) && /f2/.test(text))
        if (slug === 'lapang-sepak-bola') return /sepak|soccer|football|lapang[- ]?bola/.test(text) || item.sportTypes.includes('sepakbola')
        return false
      })
    if (!resource) return
    const card = toFacilityCard(resource, t)
    card.name = name
    if (sportTypes) {
      card.sportTypes = sportTypes
      card.description = sportTypes.map((sport) => t(`home.sports.${sport}`, { defaultValue: sport })).join(', ')
    }
    if (description) card.description = description
    facilities.push(card)
  }

  appendResource('lapangan-f1', t('home.facilities.courtF1'))
  appendResource('lapangan-f2', t('home.facilities.courtF2'))
  appendResource('lapang-sepak-bola', t('home.facilities.soccerField'), undefined, t('home.facilities.soccerDescription'))

  const appendTableRoom = (slugs: string[], name: string, sportType: string, icon: 'biliard' | 'tenismeja') => {
    const tables = resources
      .filter((resource) => slugs.some((slug) => resource.slug === slug || resource.slug.startsWith(`${slug}-`)))
      .sort((left, right) => left.slug.localeCompare(right.slug, 'id'))
    const roomResource = tables.find((resource) => slugs.includes(resource.slug)) ?? tables[0]
    if (!roomResource) return

    const tableCount = roomResource.parallelUnits ?? tables.length
    const room = toFacilityCard(roomResource, t)
    room.name = name
    room.description = t('home.facilities.tablesAvailable', { count: tableCount })
    room.sportTypes = [sportType]
    room.selectionTitle = t('orderModal.chooseTableTitle')
    room.bookingOptions = Array.from({ length: tableCount }, (_, index) => {
      const table = tables.length > 1 ? tables[index] : roomResource
      const number = table?.slug.match(/-(\d+)$/)?.[1] ?? String(index + 1)
      return {
        id: `meja-${number}`,
        label: t('home.facilities.table', { number }),
        icon,
        resourceId: table?.id ?? roomResource.id,
        sportType,
      }
    })
    facilities.push(room)
  }

  appendTableRoom(['ruang-biliard', 'biliard'], t('home.facilities.billiardsRoom'), 'billiard', 'biliard')
  appendTableRoom(['tenis-meja'], t('home.facilities.tableTennisRoom'), 'table_tennis', 'tenismeja')

  return facilities
}

export default HomePage