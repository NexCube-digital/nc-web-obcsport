import { useEffect, useMemo, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarDays } from 'lucide-react'
import { toast } from 'sonner'
import BookingScheduleSelector from '../../orders/checkout/BookingScheduleSelector'
import lapangF1 from '../../../assets/images/lapang/Lapang F1.webp'
import NavbarDashboard from '../../../components/layout/Navbar'
import DeferredFooter from '../../../components/layout/DeferredFooter'
import { getFacilityAvailability, getFacilityCalendar, getSportsFacilities, type FacilityAvailability, type SportsFacility } from '../../../services/facilityService'
import { getAdditionalPricingPackages, type AdditionalPricingPackage, type MembershipPackage, type MembershipSchedule } from '../../../services/membershipService'
import { queryKeys } from '../../../utils/queryKeys'
import { isDateAllowedForMembership, isPastSlot, timeToMinutes, toDateKey } from '../../../utils/orders/checkoutDateUtils'

const SPORT_LABELS: Record<string, string> = {
  futsal: 'Futsal',
  badminton: 'Badminton',
  basketball: 'Basket',
  volleyball: 'Voli',
  pickleball: 'Pickleball',
  tennis: 'Tenis',
  table_tennis: 'Tenis Meja',
  billiard: 'Biliard',
  swimming: 'Renang',
  sepakbola: 'Sepak Bola',
  event: 'Event',
  other: 'Olahraga Lainnya',
}

const formatDayOption = (dayOption: AdditionalPricingPackage['dayOption']) => {
  if (dayOption === 'weekday') return 'Hari kerja (Senin-Jumat)' 
  if (dayOption === 'weekend') return 'Akhir pekan (Sabtu-Minggu)' 
  return 'Semua hari'
}

const formatDuration = (durationMinutes: number) => {
  const hours = durationMinutes / 60
  return Number.isInteger(hours) ? `${hours} jam` : `${hours.toFixed(1)} jam`
}

interface SessionMembershipProps {
  selectedPackage: MembershipPackage
  schedules: MembershipSchedule[]
  facilities: SportsFacility[]
  initialAdditionalPackages?: AdditionalPricingPackage[]
  onUpdateSchedule: (index: number, patch: Partial<MembershipSchedule>) => void
  onAllSessionsReady: (additionalPackages: AdditionalPricingPackage[]) => void
}

export function SessionMembership({ selectedPackage, schedules, facilities, initialAdditionalPackages = [], onUpdateSchedule, onAllSessionsReady }: SessionMembershipProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en-US' : 'id-ID'
  const today = new Date()
  const membershipStartKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const [activeSession, setActiveSession] = useState(0)
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [currentTime, setCurrentTime] = useState(() => new Date())
  const [showAdditionalPackages, setShowAdditionalPackages] = useState(false)
  const [selectedAdditionalPackages, setSelectedAdditionalPackages] = useState<AdditionalPricingPackage[]>(initialAdditionalPackages)
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const [selectedDate, setSelectedDate] = useState(schedules[0]?.bookingDate || '')
  const initialWindowDate = schedules.find((schedule) => schedule.bookingDate)?.bookingDate ?? ''
  const [membershipWindowStartKey, setMembershipWindowStartKey] = useState(initialWindowDate)
  const additionalPackagesQuery = useQuery({
    queryKey: ['additional-pricing-packages', selectedPackage.tenant.slug, selectedPackage.sportType],
    queryFn: () => getAdditionalPricingPackages({ tenant: selectedPackage.tenant.slug, sportType: selectedPackage.sportType }),
  })
  const membershipWindowExpiry = useMemo(() => {
    if (!membershipWindowStartKey) return ''
    const start = new Date(`${membershipWindowStartKey}T00:00:00`)
    start.setDate(start.getDate() + selectedPackage.validityDays)
    return toDateKey(start.getFullYear(), start.getMonth(), start.getDate())
  }, [membershipWindowStartKey, selectedPackage.validityDays])

  const compatibilityTimeToMinutes = (time: string | null) => time ? timeToMinutes(time) : null
  const availableAdditionalPackages = useMemo(() => (additionalPackagesQuery.data ?? []).filter((candidate) => {
    if (candidate.sportType && candidate.sportType !== selectedPackage.sportType) return false
    if (selectedPackage.dayOption !== 'no_preference' && candidate.dayOption !== 'no_preference' && selectedPackage.dayOption !== candidate.dayOption) return false
    const baseStart = compatibilityTimeToMinutes(selectedPackage.startTime)
    const baseEnd = compatibilityTimeToMinutes(selectedPackage.endTime)
    const candidateStart = compatibilityTimeToMinutes(candidate.startTime)
    const candidateEnd = compatibilityTimeToMinutes(candidate.endTime)
    if (baseStart !== null && baseEnd !== null && candidateStart !== null && candidateEnd !== null) {
      if (baseStart >= candidateEnd || candidateStart >= baseEnd) return false
    }
    return true
  }), [additionalPackagesQuery.data, selectedPackage])

  const schedule = schedules[activeSession]
  const selectedFacility = facilities.find((facility) => facility.id === schedule?.resourceId) ?? null
  const facilityImage = selectedFacility?.imageUrl ?? lapangF1
  const sportType = schedule?.sportType ?? selectedPackage.sportType
  const normalizedSportType = sportType.toLowerCase().replace(/[^a-z0-9]/g, '')
  const isSoccer = ['sepakbola', 'soccer', 'football'].includes(normalizedSportType)
  const sessionMinutes = isSoccer ? 120 : 60
  const basePackageName = i18n.resolvedLanguage?.startsWith('en')
    ? selectedPackage.nameEn || selectedPackage.name
    : selectedPackage.name
  const packageNameParts = [basePackageName]
  if (selectedPackage.dayOption === 'weekday') packageNameParts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Weekday' : 'Hari Kerja')
  if (selectedPackage.dayOption === 'weekend') packageNameParts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Weekend' : 'Akhir Pekan')
  if (selectedPackage.equipmentOption === 'with_equipment') packageNameParts.push(i18n.resolvedLanguage?.startsWith('en') ? 'With Equipment' : 'Dengan Peralatan')
  if (selectedPackage.equipmentOption === 'without_equipment') packageNameParts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Without Equipment' : 'Tanpa Peralatan')
  if (selectedPackage.startTime && selectedPackage.endTime) packageNameParts.push(`${selectedPackage.startTime}-${selectedPackage.endTime}`)
  const packageName = packageNameParts.join(' ')
  const availabilitySportType = isSoccer ? 'sepakbola' : sportType
  const packageStartMinutes = selectedPackage.startTime ? timeToMinutes(selectedPackage.startTime) : null
  const packageEndMinutes = selectedPackage.endTime ? timeToMinutes(selectedPackage.endTime) : null
  const monthStart = toDateKey(viewYear, viewMonth, 1)
  const monthEnd = toDateKey(viewYear, viewMonth, new Date(viewYear, viewMonth + 1, 0).getDate())
  const monthCalendarQuery = useQuery({
    queryKey: ['membership-calendar', schedule?.resourceId ?? '', monthStart, monthEnd, availabilitySportType],
    queryFn: () => getFacilityCalendar(schedule!.resourceId, monthStart, monthEnd),
    enabled: Boolean(schedule?.resourceId),
    staleTime: 10_000,
  })
  const detailedCalendarDates = (monthCalendarQuery.data?.dates ?? []).filter((item) =>
    item.status === 'available' || item.status === 'partial',
  )
  const detailedCalendarQueries = useQueries({
    queries: detailedCalendarDates.map((item) => ({
      queryKey: queryKeys.facilityAvailability(schedule?.resourceId ?? '', item.date, availabilitySportType),
      queryFn: () => getFacilityAvailability(schedule!.resourceId, item.date, availabilitySportType),
      enabled: Boolean(schedule?.resourceId),
      staleTime: 10_000,
    })),
  })
  const detailedFullDates = detailedCalendarDates.filter((item, index) => {
    const result = detailedCalendarQueries[index]
    if (!result?.isSuccess || !result.data) return false
    const availability = result.data
    const intervalMinutes = availability.startIntervalMinutes || availability.slots[0]?.endMinute - availability.slots[0]?.startMinute || 30
    const startSlots = availability.slots.filter((slot, slotIndex, slots) =>
      slot.startMinute % intervalMinutes === 0
      && slots.findIndex((candidate) => candidate.startMinute === slot.startMinute) === slotIndex,
    )
    const hasContiguousSlot = startSlots.some((slot) => {
      const endMinute = slot.startMinute + sessionMinutes
      let cursor = slot.startMinute
      while (cursor < endMinute) {
        const candidate = availability.slots.find((entry) => entry.startMinute === cursor)
        if (!candidate || !candidate.available) return false
        cursor = candidate.endMinute
      }
      if (cursor !== endMinute) return false
      if (packageStartMinutes !== null && slot.startMinute < packageStartMinutes) return false
      if (packageEndMinutes !== null && endMinute > packageEndMinutes) return false
      const conflictsWithAnotherSession = schedules.some((otherSchedule, scheduleIndex) => {
        if (scheduleIndex === activeSession || otherSchedule.bookingDate !== item.date || !otherSchedule.startTime || !otherSchedule.endTime) return false
        const otherStart = timeToMinutes(otherSchedule.startTime)
        const otherEnd = timeToMinutes(otherSchedule.endTime)
        return slot.startMinute < otherEnd && endMinute > otherStart
      })
      if (conflictsWithAnotherSession) return false
      return !isPastSlot(item.date, slot.startTime, currentTime)
    })
    return !hasContiguousSlot
  }).map((item) => item.date)
  const calendarFullDates = (monthCalendarQuery.data?.dates ?? [])
    .filter((item) => item.status === 'full' || item.status === 'closed' || item.status === 'maintenance')
    .map((item) => item.date)
  const fullCalendarDates = [...new Set([...calendarFullDates, ...detailedFullDates])]

  const availabilityQuery = useQuery({
    queryKey: queryKeys.facilityAvailability(schedule?.resourceId ?? '', selectedDate, availabilitySportType),
    queryFn: () => getFacilityAvailability(schedule!.resourceId, selectedDate, availabilitySportType),
    enabled: Boolean(schedule?.resourceId && selectedDate),
    staleTime: 10_000,
    select: (availability: FacilityAvailability) => {
      const intervalMinutes = availability.startIntervalMinutes || availability.slots[0]?.endMinute - availability.slots[0]?.startMinute || 30
      const startSlots = availability.slots.filter((slot, index, slots) =>
        slot.startMinute % intervalMinutes === 0
        && slots.findIndex((candidate) => candidate.startMinute === slot.startMinute) === index,
      )
      const hasContiguousAvailability = (startMinute: number) => {
        const endMinute = startMinute + sessionMinutes
        let cursor = startMinute
        while (cursor < endMinute) {
          const slot = availability.slots.find((candidate) => candidate.startMinute === cursor)
          if (!slot || !slot.available) return false
          cursor = slot.endMinute
        }
        return cursor === endMinute
      }
      const availableSlots = startSlots
        .filter((slot) => hasContiguousAvailability(slot.startMinute))
        .map((slot) => slot.startTime)
      return {
        allSlots: startSlots.map((slot) => slot.startTime),
        availableSlots,
        bookedSlots: startSlots
          .filter((slot) => !availableSlots.includes(slot.startTime))
          .map((slot) => slot.startTime),
      }
    },
  })
  const rawAvailableSlots = availabilityQuery.data?.allSlots ?? []
  const contiguousAvailableSlots = availabilityQuery.data?.availableSlots ?? []
  const displaySlots = rawAvailableSlots.filter((time) => {
    const startMinutes = timeToMinutes(time)
    const endMinutes = startMinutes + sessionMinutes
    const startsWithinPackage = packageStartMinutes === null || startMinutes >= packageStartMinutes
    const endsWithinPackage = packageEndMinutes === null || endMinutes <= packageEndMinutes
    return startsWithinPackage && endsWithinPackage
  })
  const availableSlots = contiguousAvailableSlots.filter((time) => {
    const startMinutes = timeToMinutes(time)
    const endMinutes = startMinutes + sessionMinutes
    const conflictsWithAnotherSession = schedules.some((otherSchedule, index) => {
      if (index === activeSession || otherSchedule.bookingDate !== selectedDate || !otherSchedule.startTime || !otherSchedule.endTime) return false
      const otherStart = timeToMinutes(otherSchedule.startTime)
      const otherEnd = timeToMinutes(otherSchedule.endTime)
      return startMinutes < otherEnd && endMinutes > otherStart
    })
    const fitsPackageWindow = (packageStartMinutes === null || startMinutes >= packageStartMinutes)
      && (packageEndMinutes === null || endMinutes <= packageEndMinutes)
    return !conflictsWithAnotherSession && fitsPackageWindow && !isPastSlot(selectedDate, time, currentTime)
  })
  const bookedSlots = [...new Set([
    ...(availabilityQuery.data?.bookedSlots ?? []),
    ...displaySlots.filter((time) => !availableSlots.includes(time)),
  ])].filter((time) => displaySlots.includes(time) && !isPastSlot(selectedDate, time, currentTime))
  const availabilityEnabled = Boolean(schedule?.resourceId && selectedDate)
  const isLoading = availabilityEnabled && (availabilityQuery.isFetching || availabilityQuery.isPending)

  const selectedSessionLabel = useMemo(() => {
    const bookingDate = schedule?.bookingDate
    if (!bookingDate) return '-'
    return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      .format(new Date(`${bookingDate}T00:00:00`))
  }, [locale, schedule?.bookingDate])

  const selectSession = (index: number) => {
    setActiveSession(index)
    setSelectedDate(schedules[index]?.bookingDate ?? '')
  }

  const chooseFacility = (facilityId: string) => {
    setSelectedDate('')
    onUpdateSchedule(activeSession, { resourceId: facilityId, bookingDate: '', startTime: '', endTime: '' })
  }

  const chooseDate = (day: number) => {
    if (!schedule?.resourceId) {
      toast.error(t('membership.schedule.chooseFacilityFirst'))
      return
    }
    const date = toDateKey(viewYear, viewMonth, day)
    if (!isDateAllowedForMembership(date, selectedPackage.dayOption)) {
      toast.error(selectedPackage.dayOption === 'weekday'
        ? t('membership.schedule.weekdayOnly')
        : t('membership.schedule.weekendOnly'))
      return
    }
    const windowStart = membershipWindowStartKey || date
    const windowExpiry = new Date(`${windowStart}T00:00:00`)
    windowExpiry.setDate(windowExpiry.getDate() + selectedPackage.validityDays)
    const windowExpiryKey = toDateKey(windowExpiry.getFullYear(), windowExpiry.getMonth(), windowExpiry.getDate())

    if (!membershipWindowStartKey) {
      setMembershipWindowStartKey(date)
    } else if (date < membershipWindowStartKey || date > windowExpiryKey) {
      toast.error(t('membership.schedule.validityRange', { date: windowExpiryKey }))
      return
    }
    setSelectedDate(date)
    onUpdateSchedule(activeSession, { bookingDate: date })
  }

  const chooseTime = (time: string) => {
    if (isPastSlot(selectedDate, time, new Date())) {
      toast.error(t('membership.schedule.pastTime'))
      return
    }
    const startMinutes = timeToMinutes(time)
    if (packageStartMinutes !== null && startMinutes < packageStartMinutes) {
      toast.error(t('membership.schedule.outsidePackageTime'))
      return
    }
    const endMinutes = startMinutes + sessionMinutes
    if (packageEndMinutes !== null && endMinutes > packageEndMinutes) {
      toast.error(t('membership.schedule.outsidePackageTime'))
      return
    }
    const conflictsWithAnotherSession = schedules.some((otherSchedule, index) => {
      if (index === activeSession || otherSchedule.bookingDate !== selectedDate || !otherSchedule.startTime || !otherSchedule.endTime) return false
      const otherStart = timeToMinutes(otherSchedule.startTime)
      const otherEnd = timeToMinutes(otherSchedule.endTime)
      return startMinutes < otherEnd && endMinutes > otherStart
    })
    if (conflictsWithAnotherSession) {
      toast.error(t('membership.schedule.slotAlreadySelected'))
      return
    }
    const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`
    onUpdateSchedule(activeSession, { startTime: time, endTime })
  }

  const confirmSession = () => {
    if (!schedule?.bookingDate || !schedule.startTime || !schedule.endTime) {
      toast.error(t('membership.schedule.completeSession'))
      return
    }
    if (activeSession < schedules.length - 1) {
      setActiveSession((current) => current + 1)
      setSelectedDate(schedules[activeSession + 1]?.bookingDate ?? '')
    } else {
      toast.success(t('membership.schedule.allSessionsReady'))
      onAllSessionsReady(selectedAdditionalPackages)
    }
  }

  const changeMonth = (step: number) => {
    const next = new Date(viewYear, viewMonth + step, 1)
    const current = new Date(today.getFullYear(), today.getMonth(), 1)
    if (next < current) return
    if (membershipWindowExpiry) {
      const expiry = new Date(`${membershipWindowExpiry}T00:00:00`)
      const expiryMonth = new Date(expiry.getFullYear(), expiry.getMonth(), 1)
      if (next > expiryMonth) return
    }
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  return (
    <section className="rounded-2xl border border-[#D4D4D4] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.05)] md:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E5E5] pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#404F14]">{t('membership.schedule.heading')}</p>
          <h4 className="mt-1 font-heading text-base font-bold text-[#343133]">{t('membership.schedule.sessions', { count: selectedPackage.totalSessions })}</h4>
        </div>
        <span className="rounded-full bg-[#EFF6EC] px-3 py-1 text-xs font-bold text-[#404F14]">
          {t('membership.schedule.filled', { booked: schedules.filter((item) => item.bookingDate).length, total: selectedPackage.totalSessions })}
        </span>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {schedules.map((item, index) => (
          <button
            key={`${selectedPackage.id}-${index}`}
            type="button"
            onClick={() => selectSession(index)}
            className={`h-10 shrink-0 rounded-lg px-4 text-xs font-heading font-bold ${activeSession === index ? 'bg-[#404F14] text-white' : item.bookingDate ? 'border border-[#404F14] bg-[#F5FAF3] text-[#404F14]' : 'border border-[#D4D4D4] bg-white text-[#6F6B6E]'}`}
          >
            {t('membership.schedule.session', { number: index + 1 })}
          </button>
        ))}
      </div>

      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(240px,360px)_minmax(0,1fr)]">
        <div>
          <img src={facilityImage} alt={selectedFacility?.name ?? t('membership.schedule.facility')} loading="eager" fetchPriority="high" decoding="async" width={360} height={220} className="h-[220px] w-full rounded-xl object-cover md:h-[280px]" />
          <h5 className="mt-4 font-heading text-lg font-bold text-[#343133]">
            {selectedPackage.resource?.name ?? selectedFacility?.name ?? t('membership.schedule.chooseFacility')}
          </h5>
          <p className="mt-1 text-xs text-[#6F6B6E]">{selectedFacility?.location?.name ?? 'OBC Sport Center'}</p>

          <div className="mt-4 rounded-lg border border-[#DDE2D7] bg-[#F7F9F2] p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#657A2C]">
              {t('membership.selectedPackage')}
            </p>
            <p className="mt-1.5 font-heading text-base font-bold leading-snug text-[#343133]">
              {packageName}
            </p>

            <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-[#DDE2D7] pt-3">
              <div className="min-w-0 pr-3">
                <dt className="text-[10px] text-[#6F6B6E]">{t('membership.package')}</dt>
                <dd className="mt-0.5 text-xs font-bold leading-snug text-[#343133]">
                  {t('membership.packageDuration', { sessions: selectedPackage.totalSessions, days: selectedPackage.validityDays })}
                </dd>
              </div>
              <div className="border-l border-[#DDE2D7] pl-3">
                <dt className="text-[10px] text-[#6F6B6E]">{t('membership.validPrice')}</dt>
                <dd className="mt-0.5 text-sm font-bold text-[#404F14]">
                  {selectedPackage.memberPriceFormatted}
                </dd>
              </div>
            </dl>
          </div>

          {!selectedPackage.resource && (
            <label className="mt-4 block">
              <span className="mb-1 block text-[10px] font-bold text-[#6F6B6E]">{t('membership.schedule.sessionFacility', { number: activeSession + 1 })}</span>
              <select
                value={schedule?.resourceId ?? ''}
                onChange={(event) => chooseFacility(event.target.value)}
                className="h-11 w-full rounded-lg border border-[#D4D4D4] bg-white px-3 text-xs text-[#343133]"
              >
                <option value="">{t('membership.schedule.chooseFacility')}</option>
                {facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}
              </select>
            </label>
          )}
        </div>

        <div className="min-w-0">
          <h5 className="flex items-center gap-2 font-heading text-lg font-bold text-[#343133]">
            <CalendarDays size={18} /> {t('membership.schedule.chooseDateTime')}
          </h5>
          <p className="mt-1 text-xs text-[#6F6B6E]">{t('membership.schedule.availabilityHint')}</p>

          <BookingScheduleSelector
            viewYear={viewYear}
            viewMonth={viewMonth}
            selectedDate={selectedDate || null}
            selectedDateLabel={selectedSessionLabel}
            selectedDateText={t('membership.schedule.selectedDate')}
            changeDateText={t('membership.schedule.changeDate')}
            bookedDates={fullCalendarDates}
            bookedSlotsToday={bookedSlots}
            availableTimeSlots={displaySlots}
            isLoading={isLoading}
            isDateBooked={availabilityQuery.isSuccess && !isLoading && availableSlots.length === 0}
            selectedStartTime={schedule?.startTime ?? null}
            durationMinutes={sessionMinutes}
            sessionCount={schedule?.startTime ? 1 : 0}
            durationLabel={sessionMinutes === 120 ? t('booking.durationHours', { count: 2 }) : t('membership.schedule.oneHour')}
            startTime={schedule?.startTime ?? ''}
            endTime={schedule?.endTime ?? ''}
            maxSessionHours={sessionMinutes / 60}
            allowDurationChange={false}
            onChangeMonth={changeMonth}
            onSelectDate={chooseDate}
            onToggleTime={chooseTime}
            onChangeDuration={() => undefined}
            onResetDate={() => setSelectedDate('')}
            onConfirmSchedule={confirmSession}
            minDate={membershipWindowStartKey || membershipStartKey}
            maxDate={membershipWindowExpiry || undefined}
            allowedDayOption={selectedPackage.dayOption}
          />

          <div className="mt-4 rounded-lg border border-[#DDE2D7] p-3">
            <button type="button" onClick={() => setShowAdditionalPackages((current) => !current)} className="flex w-full items-center justify-between gap-3 text-left">
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-[#343133]">Paket tambahan</span>
                {selectedAdditionalPackages.length ? (
                  <span className="mt-1 block text-[10px] leading-4 text-[#6F6B6E]">
                    <span className="font-bold text-[#404F14]">{selectedAdditionalPackages.length} paket dipilih</span>
                    <span className="mt-0.5 block wrap-break-word">
                      {selectedAdditionalPackages.map((pkg) => pkg.name).join(', ')}
                    </span>
                  </span>
                ) : (
                  <span className="mt-0.5 block text-[10px] text-[#6F6B6E]">Lihat paket yang sesuai</span>
                )}
              </span>
              <span className="shrink-0 text-xs font-bold text-[#404F14]">{showAdditionalPackages ? 'Tutup' : 'Pilih'}</span>
            </button>
            {showAdditionalPackages && (
              <div className="mt-3 space-y-2">
                {additionalPackagesQuery.isPending && <p className="text-[11px] text-[#6F6B6E]">Memuat paket...</p>}
                {!additionalPackagesQuery.isPending && availableAdditionalPackages.length === 0 && <p className="text-[11px] text-[#6F6B6E]">Tidak ada paket tambahan yang sesuai.</p>}
                {availableAdditionalPackages.map((pkg) => {
                  const selected = selectedAdditionalPackages.some((item) => item.id === pkg.id)
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedAdditionalPackages((current) => selected ? current.filter((item) => item.id !== pkg.id) : [...current, pkg])}
                      className={`w-full rounded-lg border p-3 text-left ${selected ? 'border-[#404F14] bg-[#F5FAF3]' : 'border-[#D4D4D4] bg-white'}`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="text-xs font-bold text-[#343133]">{pkg.name}</span>
                        <span className="shrink-0 text-xs font-bold text-[#404F14]">{pkg.packagePriceFormatted}</span>
                      </span>
                      {pkg.description && <span className="mt-1.5 block text-[10px] leading-4 text-[#6F6B6E]">{pkg.description}</span>}
                      <dl className="mt-2 grid gap-1.5 border-t border-[#E5E5E5] pt-2 text-[10px] sm:grid-cols-2">
                        <div><dt className="text-[#8A8588]">Waktu</dt><dd className="mt-0.5 font-bold text-[#343133]">{pkg.startTime && pkg.endTime ? `${pkg.startTime}-${pkg.endTime}` : 'Semua waktu'}</dd></div>
                        <div><dt className="text-[#8A8588]">Hari</dt><dd className="mt-0.5 font-bold text-[#343133]">{formatDayOption(pkg.dayOption)}</dd></div>
                        <div><dt className="text-[#8A8588]">Olahraga</dt><dd className="mt-0.5 font-bold text-[#343133]">{pkg.sportType ? (SPORT_LABELS[pkg.sportType] ?? pkg.sportType) : 'Semua olahraga'}</dd></div>
                        <div><dt className="text-[#8A8588]">Durasi</dt><dd className="mt-0.5 font-bold text-[#343133]">{formatDuration(pkg.durationMinutes)}</dd></div>
                        {pkg.resource?.name && <div className="sm:col-span-2"><dt className="text-[#8A8588]">Lapangan</dt><dd className="mt-0.5 font-bold text-[#343133]">{pkg.resource.name}</dd></div>}
                      </dl>
                    </button>
                  )
                })}
                <button type="button" onClick={() => setShowAdditionalPackages(false)} className="h-10 w-full rounded-lg bg-[#404F14] text-xs font-bold text-white">
                  Simpan paket tambahan
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

interface SessionPageState {
  package: MembershipPackage
  schedules?: MembershipSchedule[]
  additionalPackages?: AdditionalPricingPackage[]
}

export default function SessionMembershipPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const state = location.state as SessionPageState | null
  const [facilities, setFacilities] = useState<SportsFacility[]>([])
  const [schedules, setSchedules] = useState<MembershipSchedule[]>(() => state?.schedules ??
    (state?.package ? Array.from({ length: state.package.totalSessions }, () => ({
      resourceId: state.package.resource?.id ?? '',
      bookingDate: '',
      startTime: '',
      endTime: '',
      sportType: state.package.sportType,
    })) : []))

  useEffect(() => {
    if (!state?.package) return
    getSportsFacilities()
      .then((items) => {
        const sportFacilities = items.filter((item) => item.sportTypes.includes(state.package.sportType))
        if (state.package.resource?.id) {
          setFacilities(sportFacilities.filter((item) => item.id === state.package.resource?.id))
        } else {
          setFacilities(sportFacilities)
        }
      })
      .catch(() => toast.error(t('membership.schedule.facilitiesLoadError')))
  }, [state?.package, t])

  if (!state?.package) return <Navigate to="/membership" replace />

  const updateSchedule = (index: number, patch: Partial<MembershipSchedule>) => {
    setSchedules((current) => current.map((schedule, scheduleIndex) =>
      scheduleIndex === index ? { ...schedule, ...patch } : schedule,
    ))
  }

  const schedulesComplete = schedules.length === state.package.totalSessions && schedules.every((schedule) =>
    schedule.resourceId && schedule.bookingDate && schedule.startTime && schedule.endTime && schedule.endTime > schedule.startTime,
  )

  const continueToPayment = (additionalPackages: AdditionalPricingPackage[] = []) => {
    if (!schedulesComplete) {
      toast.error(t('membership.schedule.completeAll'))
      return
    }
    navigate('/pay-membership', { state: { package: state.package, schedules, additionalPackages } })
  }

  return (
    <div className="min-h-screen bg-white font-body text-[#343133]">
      <NavbarDashboard />
      <main className="mx-auto max-w-[1248px] px-4 pb-16 pt-5 md:px-6 md:pt-8">
        <header>
          <p className="text-xs text-[#6F6B6E]">{t('membership.schedule.breadcrumb')}</p>
          <h1 className="mt-1 font-heading text-xl font-bold text-[#343133] md:text-2xl">{t('membership.schedule.pageTitle')}</h1>
        </header>
        <div className="mt-5">
          <SessionMembership
            selectedPackage={state.package}
            schedules={schedules}
            facilities={facilities}
            initialAdditionalPackages={state.additionalPackages}
            onUpdateSchedule={updateSchedule}
            onAllSessionsReady={continueToPayment}
          />
        </div>
      </main>
      <DeferredFooter />
    </div>
  )
}
