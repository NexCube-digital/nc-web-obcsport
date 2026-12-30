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
import { type MembershipPackage, type MembershipSchedule } from '../../../services/membershipService'
import { queryKeys } from '../../../utils/queryKeys'
import { isDateAllowedForMembership, isPastSlot, timeToMinutes, toDateKey } from '../../../utils/orders/checkoutDateUtils'

interface SessionMembershipProps {
  selectedPackage: MembershipPackage
  schedules: MembershipSchedule[]
  facilities: SportsFacility[]
  onUpdateSchedule: (index: number, patch: Partial<MembershipSchedule>) => void
  onAllSessionsReady: () => void
}

export function SessionMembership({ selectedPackage, schedules, facilities, onUpdateSchedule, onAllSessionsReady }: SessionMembershipProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en-US' : 'id-ID'
  const today = new Date()
  const membershipStartKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const activeSession = 0
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [currentTime, setCurrentTime] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const [selectedDate, setSelectedDate] = useState(schedules[0]?.bookingDate || '')
  const initialWindowDate = schedules.find((schedule) => schedule.bookingDate)?.bookingDate ?? ''
  const [membershipWindowStartKey, setMembershipWindowStartKey] = useState(initialWindowDate)
  const membershipWindowExpiry = useMemo(() => {
    if (!membershipWindowStartKey) return ''
    const start = new Date(`${membershipWindowStartKey}T00:00:00`)
    start.setDate(start.getDate() + selectedPackage.validityDays)
    return toDateKey(start.getFullYear(), start.getMonth(), start.getDate())
  }, [membershipWindowStartKey, selectedPackage.validityDays])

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

  const chooseFacility = (facilityId: string) => {
    setSelectedDate('')
    schedules.forEach((_, index) => onUpdateSchedule(index, { resourceId: facilityId, bookingDate: '', startTime: '', endTime: '' }))
  }

  useEffect(() => {
    if (facilities.length !== 1 || schedule?.resourceId) return
    const soleFacilityId = facilities[0]?.id
    if (!soleFacilityId) return
    Array.from({ length: selectedPackage.totalSessions }, (_, index) => onUpdateSchedule(index, {
      resourceId: soleFacilityId,
      bookingDate: '',
      startTime: '',
      endTime: '',
    }))
  }, [facilities, schedule?.resourceId, selectedPackage.totalSessions, onUpdateSchedule])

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
    const windowExpiry = new Date(`${date}T00:00:00`)
    windowExpiry.setDate(windowExpiry.getDate() + selectedPackage.validityDays)
    const windowExpiryKey = toDateKey(windowExpiry.getFullYear(), windowExpiry.getMonth(), windowExpiry.getDate())
    const recurringDates = Array.from({ length: selectedPackage.totalSessions }, (_, index) => {
      const recurringDate = new Date(`${date}T00:00:00`)
      recurringDate.setDate(recurringDate.getDate() + (index * 7))
      return toDateKey(recurringDate.getFullYear(), recurringDate.getMonth(), recurringDate.getDate())
    })
    if (recurringDates.some((recurringDate) => recurringDate > windowExpiryKey)) {
      toast.error(t('membership.schedule.validityRange', { date: windowExpiryKey }))
      return
    }
    setMembershipWindowStartKey(date)
    setSelectedDate(date)
    recurringDates.forEach((bookingDate, index) => onUpdateSchedule(index, { bookingDate, startTime: '', endTime: '' }))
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
    schedules.forEach((_, index) => onUpdateSchedule(index, { startTime: time, endTime }))
  }

  const confirmSession = () => {
    const scheduleComplete = schedules.length === selectedPackage.totalSessions && schedules.every((item) =>
      item.bookingDate && item.startTime && item.endTime && item.endTime > item.startTime,
    )
    if (!scheduleComplete) {
      toast.error(t('membership.schedule.completeSession'))
      return
    }
    toast.success(t('membership.schedule.allSessionsReady'))
    onAllSessionsReady()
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
            <fieldset className="mt-4 block">
              <legend className="mb-2 block text-[10px] font-bold text-[#6F6B6E]">{t('membership.schedule.chooseFacility')}</legend>
              {facilities.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#D4D4D4] p-3 text-[11px] text-[#6F6B6E]">{t('membership.schedule.facilitiesLoadError')}</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {facilities.map((facility) => {
                    const selected = schedule?.resourceId === facility.id
                    return (
                      <label
                        key={facility.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${selected ? 'border-[#404F14] bg-[#F5FAF3]' : 'border-[#D4D4D4] bg-white hover:border-[#404F14]'}`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(event) => {
                            if (event.target.checked) chooseFacility(facility.id)
                          }}
                          className="sr-only"
                        />
                        <span className={`grid size-5 shrink-0 place-items-center rounded border ${selected ? 'border-[#404F14] bg-[#404F14] text-white' : 'border-[#D4D4D4] bg-white text-transparent'}`}>
                          <span className="text-xs font-bold">✓</span>
                        </span>
                        {facility.imageUrl ? (
                          <img src={facility.imageUrl} alt="" loading="lazy" decoding="async" className="size-12 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#EEF1E8] text-[10px] font-bold text-[#657A2C]">OBC</span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-[#343133]">{facility.name}</span>
                          <span className="mt-1 block truncate text-[10px] text-[#6F6B6E]">{facility.location?.name ?? 'OBC Sport Center'}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </fieldset>
          )}
        </div>

        <div className="min-w-0">
          <h5 className="flex items-center gap-2 font-heading text-lg font-bold text-[#343133]">
            <CalendarDays size={18} /> {t('membership.schedule.chooseDateTime')}
          </h5>
          <p className="mt-1 text-xs leading-5 text-[#6F6B6E]">
            {t('membership.schedule.recurringHint', { count: selectedPackage.totalSessions })}
          </p>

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
            minDate={membershipStartKey}
            maxDate={membershipWindowExpiry || undefined}
            allowedDayOption={selectedPackage.dayOption}
          />

        </div>
      </div>
    </section>
  )
}

interface SessionPageState {
  package: MembershipPackage
  schedules?: MembershipSchedule[]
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

  const continueToPayment = () => {
    if (!schedulesComplete) {
      toast.error(t('membership.schedule.completeAll'))
      return
    }
    navigate('/pay-membership', { state: { package: state.package, schedules } })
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
            onUpdateSchedule={updateSchedule}
            onAllSessionsReady={continueToPayment}
          />
        </div>
      </main>
      <DeferredFooter />
    </div>
  )
}
