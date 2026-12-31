import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import busyIllustration from "../../assets/errors/Busy.svg";
import emptyIllustration from "../../assets/errors/Empty.svg";
import mailIllustration from "../../assets/errors/Mail.svg";
import maintenanceIllustration from "../../assets/errors/Maintenance.svg";
import missingIllustration from "../../assets/errors/Missing.svg";
import noInternetIllustration from "../../assets/errors/NoInternet.svg";
import notFoundIllustration from "../../assets/errors/NotFound.svg";
import permissionIllustration from "../../assets/errors/Permission.svg";
import restrictIllustration from "../../assets/errors/Restrict.svg";
import systemErrorIllustrationSvg from "../../assets/errors/SystemError.svg?raw";

const systemErrorIllustration = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(systemErrorIllustrationSvg)}`;

/* ---------------------------------------------------------------
 * Base: StatePage (card 544x540)
 * --------------------------------------------------------------- */
export interface StatePageProps {
  title: string;
  description: string;
  buttonLabel: string;
  onAction?: () => void;
  /** Ilustrasi opsional untuk menggantikan ilustrasi bawaan. */
  illustration?: ReactNode;
}

function StateIllustration({ src }: { src: string }) {
  return (
    <img
      src={src}
      alt=""
      width={180}
      height={180}
      loading="eager"
      decoding="sync"
      className="h-[180px] w-[180px] object-contain"
    />
  );
}

function RestrictionIllustration() {
  return (
    <div className="flex items-center justify-center gap-2">
      <StateIllustration src={permissionIllustration} />
      <StateIllustration src={restrictIllustration} />
    </div>
  );
}

export function StatePage({
  title,
  description,
  buttonLabel,
  onAction,
  illustration,
}: StatePageProps) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-white p-4 font-['Montserrat']">
      <section
        className="flex h-[540px] w-[544px] max-w-full flex-col items-center justify-center gap-6 rounded-[48px] bg-[var(--White,#FFFFFF)] px-8 py-12 shadow-[0px_16px_64px_0px_#0000000D]"
      >
        {/* Ilustrasi */}
        <div className="flex h-[220px] w-full items-center justify-center">
          {illustration ?? (
            <div className="flex h-full w-[260px] items-center justify-center rounded-2xl border border-dashed border-slate-300 text-xs text-slate-400">
              Illustration
            </div>
          )}
        </div>

        {/* Judul + deskripsi */}
        <div className="flex w-full max-w-[480px] flex-col items-center gap-2">
          <h1 className="text-center text-2xl font-semibold capitalize leading-8 tracking-[-0.0075em] text-[var(--Text-Primary,#0F172A)]">
            {title}
          </h1>
          <p className="text-center text-sm font-normal leading-[22px] tracking-normal text-[var(--Text-Secondary,#7B899D)]">
            {description}
          </p>
        </div>

        {/* Button */}
        <button
          type="button"
          onClick={onAction}
          className="inline-flex h-10 w-[151px] items-center justify-center gap-2 rounded-md bg-[#004000] px-4 py-2.5 text-sm font-bold leading-5 tracking-normal text-[var(--White,#FFFFFF)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004000] focus-visible:ring-offset-2"
        >
          {buttonLabel}
        </button>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------
 * Pages
 * Semua halaman menerima: onAction?, illustration?
 * --------------------------------------------------------------- */
type PageProps = Pick<StatePageProps, "onAction" | "illustration">;

type StateKey =
  | "noMessage"
  | "noInternet"
  | "failedToLoad"
  | "underMaintenance"
  | "userRestriction"
  | "notFound"
  | "tooManyRequests"
  | "noSearchResults"
  | "empty";

function LocalizedStatePage({
  state,
  fallbackIllustration,
  onAction,
  illustration,
}: PageProps & { state: StateKey; fallbackIllustration: ReactNode }) {
  const { t } = useTranslation();
  const translationKey = `errorState.${state}`;

  return (
    <StatePage
      onAction={onAction}
      illustration={illustration ?? fallbackIllustration}
      title={t(`${translationKey}.title`)}
      description={t(`${translationKey}.description`)}
      buttonLabel={t(`${translationKey}.buttonLabel`)}
    />
  );
}

export const NoMessagePage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="noMessage" fallbackIllustration={<StateIllustration src={mailIllustration} />} />
);

export const NoInternetPage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="noInternet" fallbackIllustration={<StateIllustration src={noInternetIllustration} />} />
);

export const FailedToLoadPage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="failedToLoad" fallbackIllustration={<StateIllustration src={systemErrorIllustration} />} />
);

export const UnderMaintenancePage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="underMaintenance" fallbackIllustration={<StateIllustration src={maintenanceIllustration} />} />
);

export const UserRestrictionPage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="userRestriction" fallbackIllustration={<RestrictionIllustration />} />
);

export const PageNotFoundPage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="notFound" fallbackIllustration={<StateIllustration src={notFoundIllustration} />} />
);

export const TooManyRequestPage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="tooManyRequests" fallbackIllustration={<StateIllustration src={busyIllustration} />} />
);

export const NoSearchResultPage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="noSearchResults" fallbackIllustration={<StateIllustration src={missingIllustration} />} />
);

export const EmptyStatePage = (p: PageProps) => (
  <LocalizedStatePage {...p} state="empty" fallbackIllustration={<StateIllustration src={emptyIllustration} />} />
);

/* ---------------------------------------------------------------
 * Contoh routing (react-router-dom) — opsional
 * ---------------------------------------------------------------
 *
 * import { useNavigate } from "react-router-dom";
 *
 * export function NotFoundRoute() {
 *   const navigate = useNavigate();
 *   return <PageNotFoundPage onAction={() => navigate(-1)} />;
 * }
 *
 * <Route path="*" element={<NotFoundRoute />} />
 *
 * Maintenance / Failed / Too many request:
 *   <UnderMaintenancePage onAction={() => window.location.reload()} />
 *
 * Tambah ilustrasi nanti:
 *   <NoMessagePage illustration={<img src={img} alt="" className="h-full" />} />
 */