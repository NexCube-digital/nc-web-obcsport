import { lazy } from 'react'
import DeferredSection from './DeferredSection'

const Footer = lazy(() => import('./Footer'))

function DeferredFooter() {
  return (
    <DeferredSection startAfterScroll placeholderClassName="min-h-[min(100svh,820px)] md:min-h-[180px]">
      <Footer />
    </DeferredSection>
  )
}

export default DeferredFooter
