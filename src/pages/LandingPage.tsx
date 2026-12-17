import { lazy, useEffect, useState } from 'react'
import ScrollReveal from '../components/animation/ScrollReveal'
import Navbar from '../components/layout/LandingNavbar'
import BtnStart from '../components/ui/BtnStart'
import DeferredSection from '../components/layout/DeferredSection'
import Hero from './landing/Hero'

const Footer = lazy(() => import('../components/layout/Footer'))
const Promo = lazy(() => import('./landing/Promo'))
const Highlight = lazy(() => import('./landing/Highlight'))
const Court = lazy(() => import('./landing/Court'))
const Booking = lazy(() => import('./landing/Sections'))
const Testimoni = lazy(() => import('./landing/Testimoni'))
const UnitBisnis = lazy(() => import('./landing/UnitBisnis'))

function LandingPage() {
  const [hasScrolled, setHasScrolled] = useState(false)
  const [isFooterVisible, setIsFooterVisible] = useState(false)

  useEffect(() => {
    const updateScrollState = () => {
      if (window.scrollY === 0) return
      setHasScrolled(true)
      window.removeEventListener('scroll', updateScrollState)
    }
    const footer = document.getElementById('landing-footer')
    const footerObserver = footer
      ? new IntersectionObserver(([entry]) => setIsFooterVisible(entry.isIntersecting))
      : null

    updateScrollState()
    if (footer) footerObserver?.observe(footer)
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateScrollState)
      footerObserver?.disconnect()
    }
  }, [])

  return (
    <>
      <div className="min-h-screen overflow-x-clip bg-[#FDFCF7] font-body text-[#343133]">
        <Navbar />

        <ScrollReveal>
          <Hero />
        </ScrollReveal>

        <DeferredSection
          placeholderClassName="min-h-[280px] sm:min-h-[320px]"
        >
          <Promo />
        </DeferredSection>

        <DeferredSection
          id="lapangan"
          className="scroll-mt-24"
          placeholderClassName="min-h-[720px] sm:min-h-[640px]"
        >
			<Court />
		</DeferredSection>

        <DeferredSection
          placeholderClassName="min-h-[150px] sm:min-h-[180px]"
        >
          <Highlight />
        </DeferredSection>

        <DeferredSection
          placeholderClassName="min-h-[540px] lg:min-h-[640px]"
        >
          <Booking />
        </DeferredSection>

        <DeferredSection
          id="testimoni"
          placeholderClassName="min-h-[420px] md:min-h-[480px] lg:min-h-[500px]"
        >
          <Testimoni />
        </DeferredSection>

        <DeferredSection
          id="layanan"
          placeholderClassName="min-h-[620px] md:min-h-[700px]"
        >
          <UnitBisnis />
        </DeferredSection>

        {/* Footer + spacer setinggi tombol sticky (mobile) supaya footer tidak tertutup */}
        <DeferredSection
          id="landing-footer"
          placeholderClassName="min-h-[100svh] lg:min-h-[590px]"
        >
          <Footer />
        </DeferredSection>

        <BtnStart isVisible={hasScrolled && !isFooterVisible} />
      </div>
    </>
  )
}

export default LandingPage