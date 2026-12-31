// pages/MembershipPage.tsx
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarDays, Check, Clock3, CreditCard, RefreshCcw, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import NavbarDashboard from '../../../components/layout/Navbar'
import DeferredSection from '../../../components/layout/DeferredSection'
import DeferredFooter from '../../../components/layout/DeferredFooter'
import ScrollReveal from '../../../components/animation/ScrollReveal'
import { getApiErrorMessage } from '../../../services/apiService'
import { getMembershipPackages, type MembershipPackage, type MembershipSchedule } from '../../../services/membershipService'
import { queryKeys } from '../../../utils/queryKeys'

const EMPTY_MEMBERSHIP_PACKAGES: MembershipPackage[] = []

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

function createMembershipSchedules(
  membershipPackage: MembershipPackage | null,
  previous: MembershipSchedule[] = [],
): MembershipSchedule[] {
  if (!membershipPackage) return []
  return Array.from({ length: membershipPackage.totalSessions }, (_, index) => ({
    resourceId: membershipPackage.resource?.id ?? previous[index]?.resourceId ?? '',
    bookingDate: previous[index]?.bookingDate ?? '',
    startTime: previous[index]?.startTime ?? '',
    endTime: previous[index]?.endTime ?? '',
    sportType: membershipPackage.sportType,
  }))
}

/* Section showcase membership (menggantikan foto hero) */
function MembershipShowcase() {
  const { t } = useTranslation()
  const ruleIcons = [CreditCard, CalendarDays, RefreshCcw, ShieldCheck, Clock3]
  const rules = t('membership.showcase.rules', { returnObjects: true }) as Array<{ title: string; detail: string }>

  return (
    <section
      id="membership"
      className="grid overflow-hidden rounded-lg bg-[#123A32] text-[#FFFFF7] lg:grid-cols-[1.08fr_0.92fr]"
    >
      <div className="order-1 flex min-w-0 flex-col px-5 py-7 sm:px-7 sm:py-9 lg:order-none lg:px-10 lg:py-10 xl:px-12">
        <span className="inline-flex items-center gap-3 font-['Montserrat'] text-[11px] font-bold uppercase text-[#CDF178] md:text-xs">
          <span aria-hidden="true" className="h-px w-7 bg-[#CDF178]" />
          {t('membership.showcase.badge')}
        </span>
        <h2 className="mt-4 max-w-[560px] whitespace-pre-line font-['Montserrat'] text-[28px] font-semibold leading-[1.12] text-white md:mt-5 md:text-[38px]">
          {t('membership.showcase.title')}
        </h2>
        <p className="mt-4 max-w-[560px] font-['Montserrat'] text-sm leading-6 text-white/75 md:mt-5 md:text-[15px]">
          {t('membership.showcase.description')}
        </p>

        <ul className="mt-5 grid grid-cols-1 gap-x-5 sm:grid-cols-2">
          {(t('membership.showcase.benefits', { returnObjects: true }) as string[]).map((benefit) => (
            <li
              className="flex min-h-11 items-center gap-3 border-t border-white/15 py-2.5 pr-3 font-body text-[13px] leading-5 text-white md:text-sm"
              key={benefit}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#CDF178] text-[#123A32]">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {benefit}
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <p className="font-['Montserrat'] text-[11px] font-bold uppercase text-[#CDF178] md:text-xs">
            {t('membership.showcase.rulesTitle')}
          </p>
          <ol className="mt-3 grid grid-cols-1 gap-0 sm:grid-cols-5">
            {rules.map((rule, index) => {
              const RuleIcon = ruleIcons[index] ?? ShieldCheck
              return (
                <li key={rule.title} className="relative min-w-0 px-0 pb-4 sm:px-2 sm:pb-0">
                  {index < rules.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-4 top-4 hidden h-px w-[calc(100%-32px)] bg-[#CDF178]/30 sm:block"
                    />
                  )}
                  <div className="relative z-10 grid h-8 w-8 place-items-center rounded-full border border-[#CDF178]/70 bg-[#123A32] text-[#CDF178]">
                    <RuleIcon className="h-4 w-4" strokeWidth={1.8} />
                  </div>
                  <p className="mt-3 font-['Montserrat'] text-[11px] font-bold leading-4 text-white">
                    {rule.title}
                  </p>
                  <p className="mt-1 font-body text-[10px] leading-4 text-white/55">
                    {rule.detail}
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      <div className="relative order-0 flex min-h-[390px] flex-col overflow-hidden bg-[#EDF2DF] px-5 py-7 text-[#123A32] sm:min-h-[430px] sm:px-8 lg:order-none lg:min-h-[560px] lg:px-10 lg:py-9">
        <div aria-hidden="true" className="absolute right-[-90px] top-[-90px] h-[260px] w-[260px] rounded-full border-[42px] border-[#123A32]/[0.05]" />

        <div className="relative flex items-center justify-between border-b border-[#123A32]/15 pb-5">
          <p className="font-['Montserrat'] text-[10px] font-bold uppercase text-[#657A2C]">
            {t('membership.showcase.badge')}
          </p>
          <ShieldCheck className="h-7 w-7 text-[#657A2C]" strokeWidth={1.5} />
        </div>

        <div className="relative flex flex-1 items-center">
          <div className="w-full">
            <p className="font-['Montserrat'] text-xs font-bold uppercase text-[#657A2C]">
              {t('membership.showcase.memberBenefitCard')}
            </p>
            <div className="mt-3 flex items-end gap-3">
              <strong className="font-['Montserrat'] text-[112px] font-bold leading-[0.78] sm:text-[132px] lg:text-[150px]">20</strong>
              <span className="mb-2 font-['Montserrat'] text-4xl font-bold text-[#657A2C] sm:text-5xl">%</span>
            </div>
          </div>
        </div>

        <div className="relative grid grid-cols-[1fr_auto] items-end gap-5 border-t border-[#123A32]/15 pt-5">
          <p className="max-w-[250px] font-['Montserrat'] text-sm font-bold leading-5">
            {t('membership.showcase.fixedSchedule')}
          </p>
          <p className="font-['Montserrat'] text-right text-xl font-bold leading-none sm:text-2xl">
            {t('membership.showcase.duration')}
          </p>
        </div>
      </div>
    </section>
  )
}

type MembershipPackageFilter = 'all' | 'with' | 'without' | 'bundling'

function getMembershipCategory(membershipPackage: MembershipPackage) {
  const equipment: MembershipPackageFilter | null = membershipPackage.equipmentOption === 'with_equipment'
    ? 'with'
    : membershipPackage.equipmentOption === 'without_equipment'
      ? 'without'
      : membershipPackage.equipmentOption === 'bundling_mizone'
        ? 'bundling'
        : null
  return { equipment }
}

function MembershipOptions() {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null)
  const [scheduleOverrides, setScheduleOverrides] = useState<MembershipSchedule[] | null>(null)
  const [packageFilter, setPackageFilter] = useState<MembershipPackageFilter>('all')
  const [sportFilter, setSportFilter] = useState<string | 'all' | null>('all')
  const packageQuery = useQuery({
    queryKey: queryKeys.membershipPackages(),
    queryFn: () => getMembershipPackages(),
    staleTime: 5 * 60_000,
  })
  const packages = packageQuery.data ?? EMPTY_MEMBERSHIP_PACKAGES
  const isLoading = packageQuery.isPending

  useEffect(() => {
    if (packageQuery.isError) {
      toast.error(getApiErrorMessage(packageQuery.error, t('membership.loadError')))
    }
  }, [packageQuery.error, packageQuery.isError, t])

  const sportTypes = Array.from(new Set(packages.map((membershipPackage) => membershipPackage.sportType)))
  const activeSportFilter = sportFilter === 'all' || (sportFilter && sportTypes.includes(sportFilter))
    ? sportFilter
    : 'all'
  const sportPackages = activeSportFilter === 'all'
    ? packages
    : packages.filter((membershipPackage) => membershipPackage.sportType === activeSportFilter)
  const availablePackageFilters = Array.from(new Set(
    sportPackages.map((membershipPackage) => getMembershipCategory(membershipPackage).equipment).filter((value): value is Exclude<MembershipPackageFilter, 'all'> => value !== null),
  ))
  const packageFilterCounts = {
    all: sportPackages.length,
    with: sportPackages.filter((membershipPackage) => getMembershipCategory(membershipPackage).equipment === 'with').length,
    without: sportPackages.filter((membershipPackage) => getMembershipCategory(membershipPackage).equipment === 'without').length,
    bundling: sportPackages.filter((membershipPackage) => getMembershipCategory(membershipPackage).equipment === 'bundling').length,
  }
  const showPackageFilter = true
  const activePackageFilter = packageFilter === 'all' || availablePackageFilters.includes(packageFilter as Exclude<MembershipPackageFilter, 'all'>)
    ? packageFilter
    : availablePackageFilters[0] ?? null
  const filteredPackages = sportPackages.filter((membershipPackage) => {
    const category = getMembershipCategory(membershipPackage)
    return activePackageFilter === 'all' || category.equipment === activePackageFilter
  })
  const selectedPackage = filteredPackages.find((item) => item.id === selectedPackageId) ?? filteredPackages[0] ?? null
  const schedules = scheduleOverrides ?? createMembershipSchedules(selectedPackage)
  const getPackageName = (membershipPackage: MembershipPackage) => {
    const baseName = i18n.resolvedLanguage?.startsWith('en')
      ? membershipPackage.nameEn || membershipPackage.name
      : membershipPackage.name
    const parts = [baseName]
    if (membershipPackage.dayOption === 'weekday') parts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Weekday' : 'Hari Kerja')
    if (membershipPackage.dayOption === 'weekend') parts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Weekend' : 'Akhir Pekan')
    if (membershipPackage.equipmentOption === 'with_equipment') parts.push(i18n.resolvedLanguage?.startsWith('en') ? 'With Equipment' : 'Dengan Peralatan')
    if (membershipPackage.equipmentOption === 'without_equipment') parts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Without Equipment' : 'Tanpa Peralatan')
    if (membershipPackage.equipmentOption === 'bundling_mizone') parts.push(i18n.resolvedLanguage?.startsWith('en') ? 'Mizone Bundle' : 'Bundling Mizone')
    return parts.join(' ')
  }

  const getPackageTime = (membershipPackage: MembershipPackage) =>
    membershipPackage.startTime && membershipPackage.endTime
      ? `${membershipPackage.startTime}–${membershipPackage.endTime}`
      : null

  const selectPackage = (membershipPackage: MembershipPackage) => {
    setSelectedPackageId(membershipPackage.id)
    setScheduleOverrides(createMembershipSchedules(membershipPackage))
  }

  const handleSubmitMembership = () => {
    if (!selectedPackage) {
      toast.error(t('membership.selectPackageError'))
      return
    }
    navigate('/membership/sessions', {
      state: { package: selectedPackage, schedules },
    })
  }

  return (
    <section id="membership-details" className="mt-6 scroll-mt-20 border-t border-[#E5E5E5] pt-6">
      <h3 className="font-heading text-xl font-bold leading-snug text-[#121212] md:text-2xl">
        {t('membership.sectionTitleMobile')}
      </h3>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-[#6F6B6E]">
        {t('membership.sectionDescription')}
      </p>

      {isLoading ? (
        <p className="mt-6 text-sm text-[#6F6B6E]">{t('membership.loading')}</p>
      ) : packages.length === 0 ? (
        <p className="mt-6 border-y border-[#E5E5E5] py-5 text-sm text-[#6F6B6E]">{t('membership.empty')}</p>
      ) : (
        <div className="mt-6">
          <div>
            <p className="mb-2 font-heading text-xs font-bold uppercase text-[#6F6B6E]">{t('membership.sportType')}</p>
            <div className="flex gap-2 overflow-x-auto border-b border-[#DDE2D7] pb-2">
              <button
                type="button"
                onClick={() => { setSportFilter('all'); setSelectedPackageId(null); setScheduleOverrides(null) }}
                className={`h-9 shrink-0 rounded-full border px-4 text-[12px] font-bold transition-colors ${activeSportFilter === 'all' ? 'border-[#404F14] bg-[#404F14] text-white' : 'border-[#DDE2D7] bg-white text-[#6F6B6E] hover:border-[#404F14] hover:text-[#404F14]'}`}
              >
                {t('membership.allSports')}
              </button>
              {sportTypes.map((sportType) => (
                <button
                  key={sportType}
                  type="button"
                  onClick={() => { setSportFilter(sportType); setSelectedPackageId(null); setScheduleOverrides(null) }}
                  className={`h-9 shrink-0 rounded-full border px-4 text-[12px] font-bold transition-colors ${activeSportFilter === sportType ? 'border-[#404F14] bg-[#404F14] text-white' : 'border-[#DDE2D7] bg-white text-[#6F6B6E] hover:border-[#404F14] hover:text-[#404F14]'}`}
                >
                  {SPORT_LABELS[sportType] ?? sportType}
                </button>
              ))}
            </div>
          </div>

          {showPackageFilter && (
            <div className="mt-4">
              <p className="mb-2 font-heading text-xs font-bold uppercase text-[#6F6B6E]">{t('membership.filter.package')}</p>
              <div className="grid grid-cols-2 gap-2 border-b border-[#DDE2D7] sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => { setPackageFilter('all'); setSelectedPackageId(null); setScheduleOverrides(null) }}
                  className={`h-11 border-b-2 px-2 font-heading text-sm font-bold transition-colors ${activePackageFilter === 'all' ? 'border-[#404F14] text-[#404F14]' : 'border-transparent text-[#8A888A] hover:text-[#404F14]'}`}
                >
                  {t('membership.filter.all')} ({packageFilterCounts.all})
                </button>
                {(['with', 'without', 'bundling'] as Exclude<MembershipPackageFilter, 'all'>[])
                  .map((value) => (
                    <button
                      key={value}
                      type="button"
                      disabled={packageFilterCounts[value] === 0}
                      onClick={() => { setPackageFilter(value); setSelectedPackageId(null); setScheduleOverrides(null) }}
                      className={`h-11 border-b-2 px-2 font-heading text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${activePackageFilter === value ? 'border-[#404F14] text-[#404F14]' : 'border-transparent text-[#8A888A] hover:text-[#404F14]'}`}
                    >
                      {t(`membership.filter.${value}`)} ({packageFilterCounts[value]})
                    </button>
                  ))}
              </div>
            </div>
          )}

          {filteredPackages.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPackages.map((membershipPackage) => {
                const selected = selectedPackage?.id === membershipPackage.id
                return (
                  <button
                    key={membershipPackage.id}
                    type="button"
                    onClick={() => selectPackage(membershipPackage)}
                    className={`min-w-0 rounded-lg border p-4 text-left transition-colors ${selected ? 'border-2 border-[#404F14] bg-[#F5FAF3]' : 'border-[#DDE2D7] bg-white hover:border-[#404F14]'}`}
                  >
                    <p className="font-heading text-sm font-bold leading-snug text-[#121212]">{getPackageName(membershipPackage)}</p>
                    <p className="mt-1 text-[11px] text-[#6F6B6E]">{SPORT_LABELS[membershipPackage.sportType] ?? membershipPackage.sportType}</p>
                    {getPackageTime(membershipPackage) && (
                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[#F0F3EC] px-2 py-1 text-[11px] font-semibold text-[#404F14]">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('membership.packageTime')}: {getPackageTime(membershipPackage)}
                      </span>
                    )}
                    <p className="mt-3 font-heading text-base font-bold text-[#404F14]">{membershipPackage.memberPriceFormatted}</p>
                    <p className="mt-1 text-[10px] text-[#6F6B6E]">{t('membership.packageDuration', { sessions: membershipPackage.totalSessions, days: membershipPackage.validityDays })}</p>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="mt-5 border-y border-[#E5E5E5] py-5 text-sm text-[#6F6B6E]">{t('membership.categoryEmpty')}</p>
          )}

          {selectedPackage ? (
            <div className="mt-5 border-y border-[#E5E5E5] py-5">
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <button type="button" onClick={() => selectPackage(selectedPackage)} className="text-left">
                  <p className="text-[11px] font-bold uppercase text-[#657A2C]">{t('membership.selectedPackage')}</p>
                  <p className="mt-1 font-heading text-lg font-bold text-[#121212]">{getPackageName(selectedPackage)}</p>
                  {getPackageTime(selectedPackage) && (
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[#F0F3EC] px-2 py-1 text-[11px] font-semibold text-[#404F14]">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('membership.packageTime')}: {getPackageTime(selectedPackage)}
                    </span>
                  )}
                  <span className="mt-2 inline-flex rounded-full border border-[#DDE2D7] bg-[#F7F9F2] px-3 py-1 text-[11px] font-bold text-[#404F14]">
                    {SPORT_LABELS[selectedPackage.sportType] ?? selectedPackage.sportType}
                  </span>
                </button>

                <div className="flex items-end justify-between gap-8 md:justify-end">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#8A888A]">{t('membership.validPrice')}</p>
                    <p className="mt-1 font-heading text-2xl font-bold text-[#404F14]">{selectedPackage.memberPriceFormatted}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmitMembership}
                    className="h-12 shrink-0 cursor-pointer rounded-lg bg-[#CDF178] px-6 font-heading text-sm font-bold text-[#404F14] transition-colors hover:bg-[#B8CF64]"
                  >
                    {t('membership.selectSchedule', { count: selectedPackage.totalSessions })}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}

function MembershipPage() {
  return (
    <div className="min-h-screen bg-white font-body text-[#343133]">
      <NavbarDashboard />
      <main className="mx-auto max-w-[1288px] px-6 pb-32 pt-4 md:pb-16 md:pt-10">
        <ScrollReveal>
          <MembershipShowcase />
        </ScrollReveal>
        <DeferredSection placeholderClassName="mt-6 min-h-[520px] md:min-h-[460px]">
          <MembershipOptions />
        </DeferredSection>
      </main>
      <DeferredFooter />
    </div>
  )
}

export default MembershipPage