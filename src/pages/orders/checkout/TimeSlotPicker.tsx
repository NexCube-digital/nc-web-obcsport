import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isPastSlot } from '../../../utils/orders/checkoutDateUtils'

interface TimeSlotPickerProps {
  variant: 'desktop' | 'mobile'
  selectedDate?: string | null
  isDateBooked: boolean
  bookedSlotsToday: string[]
  blockedSlotStatuses?: Record<string, string>
  availableTimeSlots?: string[]
  isLoading?: boolean
  selectedStartTime: string | null
  durationMinutes: number
  sessionCount: number
  durationLabel?: string
  selectedDateLabel: string
  startTime: string
  endTime: string
  maxSessionHours: number
  durationStepHours?: number
  allowDurationChange?: boolean
  onToggleTime: (time: string) => void
  onChangeDuration: (durationMinutes: number) => void
  onConfirmSchedule?: () => void
  onResetSearch?: () => void
}

function TimeSlotPicker({
  variant,
  selectedDate,
  isDateBooked,
  bookedSlotsToday,
  blockedSlotStatuses,
  availableTimeSlots,
  isLoading = false,
  selectedStartTime,
  durationMinutes,
  sessionCount,
  durationLabel,
  selectedDateLabel,
  startTime,
  endTime,
  maxSessionHours,
  durationStepHours = 1,
  allowDurationChange = true,
  onToggleTime,
  onChangeDuration,
  onConfirmSchedule,
  onResetSearch,
}: TimeSlotPickerProps) {
  const { t } = useTranslation()
  const [currentTime, setCurrentTime] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const timeSlots = availableTimeSlots ?? []
  const startTimeLabel = durationStepHours === 2 ? t('booking.chooseStartTimeTwoHour') : t('booking.chooseStartTime')
  const resolvedDurationLabel = durationLabel ?? t('booking.durationHours', { count: sessionCount })
  const availableSlotStyle = variant === 'mobile'
    ? 'border-[#E5E5E5] bg-white'
    : 'border-[#E5E5E5] bg-[#FDFCF7]'
  const durationControl = allowDurationChange ? (
    <label className="mt-3 flex items-center justify-between gap-3 text-sm text-[#343133]">
      <span>{t('booking.duration')}</span>
      <select
        value={durationMinutes}
        onChange={(event) => onChangeDuration(Number(event.target.value))}
        className="h-10 rounded-md border border-[#D4D4D4] bg-white px-3 font-heading font-bold text-[#265021]"
      >
        {Array.from({ length: Math.floor(maxSessionHours / durationStepHours) }, (_, index) => (index + 1) * durationStepHours * 60).map((minutes) => (
          <option key={minutes} value={minutes}>
            {minutes / 60} {t('booking.hourOption')}
          </option>
        ))}
      </select>
    </label>
  ) : (
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-[#343133]">
      <span>{t('booking.duration')}</span>
      <strong className="font-heading text-[#265021]">{resolvedDurationLabel}</strong>
    </div>
  )
  const statusLegend = (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-[#6F6B6E] md:text-xs">
      <span className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm border ${availableSlotStyle}`} />{t('booking.availableOrEmpty')}</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-[#E02424] bg-[#FDE8E8]" />{t('booking.booked')}</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-[#9AAD3E] bg-[#CDF178]" />{t('booking.selected')}</span>
    </div>
  )

  if (variant === 'mobile') {
    return (
      <>
        <h3 className="mt-8 font-heading text-xs font-bold text-[#121212] md:text-sm">
          {startTimeLabel}
        </h3>
        {durationControl}
        {isLoading ? (
          <p role="status" className="mt-3 text-sm text-[#6F6B6E]">{t('booking.loadingAvailability')}</p>
        ) : isDateBooked ? (
          <p className="mt-3 text-sm leading-relaxed text-[#E02424]">
            {t('booking.noTimesForDuration')}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2.5 min-[600px]:grid-cols-[repeat(auto-fill,minmax(96px,1fr))] md:gap-3">
            {timeSlots.map((time) => {
              const isBooked = bookedSlotsToday.includes(time)
              const isPast = Boolean(selectedDate && isPastSlot(selectedDate, time, currentTime))
              const slotStatus = blockedSlotStatuses?.[time]
              const isSelected = selectedStartTime === time
              let style = `${availableSlotStyle} text-[#121212]`
              if (isBooked) style = 'bg-[#FDE8E8] border-[#E02424] text-[#C00000]'
              if (isPast) style = 'bg-[#F1F1F1] border-[#D4D4D4] text-[#9A9A9A]'
              if (isSelected) style = 'bg-[#CDF178] border-[#9AAD3E] text-[#404F14]'

              return (
                <button
                  key={time}
                  type="button"
                  disabled={isBooked || isPast}
                  title={isPast ? 'Waktu sudah lewat' : isBooked ? `Slot tidak tersedia${slotStatus ? ` (${slotStatus})` : ''}` : undefined}
                  onClick={() => { if (!isPast) onToggleTime(time) }}
                  className={`h-10 min-w-0 rounded-md border text-xs font-heading font-bold transition-colors md:h-11 md:text-sm ${style} ${isBooked || isPast ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {time}
                </button>
              )
            })}
          </div>
        )}

        {statusLegend}
      </>
    )
  }

  if (isLoading) {
    return (
      <section className="mt-3 w-full rounded-2xl border border-[#D4D4D4] bg-white p-5 md:p-6">
        <h3 className="font-heading text-lg font-bold text-[#343133] md:text-xl">{t('booking.choosePlayingTime')}</h3>
        {durationControl}
        <p role="status" className="mt-4 text-sm text-[#6F6B6E]">{t('booking.loadingAvailability')}</p>
      </section>
    )
  }

  if (isDateBooked) {
    return (
      <section className="mt-3 w-full rounded-2xl border border-[#D4D4D4] bg-white p-5 md:p-6">
        <h3 className="font-heading text-lg font-bold text-[#E02424] md:text-xl">{t('booking.scheduleUnavailable')}</h3>
        {durationControl}
        <p className="mt-4 max-w-full text-sm leading-relaxed text-[#343133] md:mt-6 md:max-w-[420px]">
          {t('booking.noTimesForDuration')}
        </p>
        <button type="button" onClick={onResetSearch} className="mt-5 h-10 w-full rounded-md bg-[#E8302F] text-sm font-heading font-medium text-white hover:bg-[#C41717] transition-colors cursor-pointer md:h-11">
          {t('booking.searchAgain')}
        </button>
      </section>
    )
  }

  return (
    <section className="mt-3 w-full min-w-0 rounded-2xl border border-[#D4D4D4] bg-white p-4 md:p-5">
      <h3 className="font-heading text-base font-bold text-[#343133] md:text-lg">{startTimeLabel}</h3>
      {durationControl}
      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2 md:gap-2.5">
          {timeSlots.map((time) => {
          const isBooked = bookedSlotsToday.includes(time)
          const isPast = Boolean(selectedDate && isPastSlot(selectedDate, time, currentTime))
          const slotStatus = blockedSlotStatuses?.[time]
          const isSelected = selectedStartTime === time
          let style = `${availableSlotStyle} text-[#121212] hover:border-[#9AAD3E]`
          if (isBooked) style = 'bg-[#FDE8E8] border-[#E02424] text-[#C00000]'
          if (isPast) style = 'bg-[#F1F1F1] border-[#D4D4D4] text-[#9A9A9A]'
          if (isSelected) style = 'bg-[#CDF178] border-[#9AAD3E] text-[#404F14] font-bold'

          return (
            <button key={time} type="button" disabled={isBooked || isPast} title={isPast ? 'Waktu sudah lewat' : isBooked ? `Slot tidak tersedia${slotStatus ? ` (${slotStatus})` : ''}` : undefined} onClick={() => { if (!isPast) onToggleTime(time) }} className={`h-9 min-w-0 rounded-md border text-xs font-heading transition-colors md:h-10 md:text-sm ${style} ${isBooked || isPast ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
              {time}
            </button>
          )
        })}
      </div>
      {statusLegend}

      <div className="mt-6 space-y-3 border-t border-[#D4D4D4] pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 text-[#343133]">{t('booking.duration')}:</span>
          <span className="min-w-0 text-right font-heading font-bold text-[#121212]">
            {sessionCount > 0 ? resolvedDurationLabel : '-'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 text-[#343133]">{t('booking.date')}</span>
          <span className="min-w-0 break-words text-right font-heading font-bold text-[#265021]">{selectedDateLabel}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 text-[#343133]">{t('booking.time')}</span>
          <span className="min-w-0 text-right font-heading font-bold text-[#265021]">
            {sessionCount > 0 ? `${startTime} - ${endTime}` : '-'}
          </span>
        </div>
      </div>

      <button type="button" onClick={onConfirmSchedule} className="mt-4 h-10 w-full rounded-md bg-[#CDF178] text-xs font-heading font-bold text-[#121212] hover:bg-[#9AAD3E] transition-colors cursor-pointer md:h-11 md:text-sm">
        {t('booking.confirmSchedule')}
      </button>
    </section>
  )
}

export default TimeSlotPicker