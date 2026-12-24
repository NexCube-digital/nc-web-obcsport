import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../hooks/useAuth";
import LandingNavbar from "../../components/layout/LandingNavbar";
import {
  fallbackCourtImage,
  getCourtImages,
  getPublicCourts,
  getLocalPublicCourts,
  formatCourtPrice,
  type PublicCourt,
} from "./publicCourt";
import type { FacilityCard } from "../main/home/Court";

export default function DetailCourt() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isLoggedIn } = useAuth();
  const initialCourt = getLocalPublicCourts().find((resource) => resource.slug === slug) ?? null;
  const [court, setCourt] = useState<PublicCourt | null>(() => initialCourt);
  const [courtImage, setCourtImage] = useState(() =>
    initialCourt ? getCourtImages(initialCourt)[0] ?? fallbackCourtImage : fallbackCourtImage,
  );
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedSportType, setSelectedSportType] = useState(() =>
    initialCourt?.sportTypes.includes("sepakbola")
      ? "sepakbola"
      : initialCourt?.sportTypes[0] ?? "",
  );
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    initialCourt ? "ready" : "loading",
  );

  useEffect(() => {
    let active = true;
    const sync = () => {
      getPublicCourts()
      .then((resources) => {
        if (!active) return;
        const found = resources.find((resource) => resource.slug === slug);
        setCourt(found ?? null);
        setCourtImage(found ? getCourtImages(found)[0] ?? fallbackCourtImage : fallbackCourtImage);
        setImageIndex(0);
        setSelectedSportType(
          found?.sportTypes.includes("sepakbola")
            ? "sepakbola"
            : found?.sportTypes[0] ?? "",
        );
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    }
    const idleId = typeof window.requestIdleCallback === 'function'
      ? window.requestIdleCallback(sync, { timeout: 1500 })
      : window.setTimeout(sync, 500)
    return () => {
      active = false;
      if (typeof window.requestIdleCallback === 'function' && typeof idleId === 'number') {
        window.cancelIdleCallback(idleId)
      } else {
        window.clearTimeout(idleId)
      }
    };
  }, [slug]);

  if (status === "loading")
    return (
      <PageShell>
        <div className="mx-auto max-w-[1180px] px-4 py-20 text-center text-sm text-[#687269]">
          {t("landing.courtLoading")}
        </div>
      </PageShell>
    );
  if (status === "error" || !court)
    return (
      <PageShell>
        <div className="mx-auto max-w-[1180px] px-4 py-20 text-center">
          <p className="text-lg font-semibold text-[#263626]">
            {status === "error"
              ? t("landing.courtError")
              : t("landing.courtNotFound")}
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex rounded-full bg-[#004000] px-5 py-3 text-xs font-bold text-white"
          >
            {t("landing.courtBackHome")}
          </Link>
        </div>
      </PageShell>
    );

  const checkoutFacility: FacilityCard = {
    id: court.id,
    name: court.name,
    description: court.description || court.resourceType,
    badge: t("booking.available"),
    buttonLabel: t("booking.bookCourt"),
    image: courtImage,
    sportTypes: court.sportTypes,
    slotMinutes: court.slotMinutes,
    fromPrice: court.fromPrice,
    fromPriceFormatted: court.fromPriceFormatted,
    amenities: court.amenities,
    location: court.location,
  };
  const checkoutSportType = court.sportTypes.includes(selectedSportType)
    ? selectedSportType
    : court.sportTypes.includes("sepakbola")
      ? "sepakbola"
      : court.sportTypes[0] ?? "futsal";

  return (
    <PageShell>
      <main className="mx-auto flex min-h-0 max-w-[1240px] flex-col px-4 pb-6 pt-5 sm:px-6 sm:pt-7 lg:min-h-[calc(100svh-101px)] lg:pb-4 lg:pt-4">
        <button
          type="button"
          onClick={() => navigate("/#lapangan")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#52634A] transition-colors hover:text-[#004000]"
        >
          <ArrowLeft size={17} />
          {t("landing.courtBack")}
        </button>
        <div className="mt-4 grid flex-1 gap-5 lg:mt-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <section className="min-w-0 lg:mt-8">
            <div className="overflow-hidden rounded-3xl bg-[#E8EDE3] shadow-[0_16px_40px_rgba(47,76,39,0.12)]">
              <div className="aspect-video w-full">
                <img
                    src={getCourtImages(court)[imageIndex] ?? courtImage}
                    alt={court.name}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    width={800}
                    height={450}
                    onError={(event) => {
                      const images = getCourtImages(court);
                      if (imageIndex < images.length - 1) {
                        const nextIndex = imageIndex + 1;
                        setImageIndex(nextIndex);
                        setCourtImage(images[nextIndex] ?? fallbackCourtImage);
                        return;
                      }
                      setCourtImage(fallbackCourtImage);
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = fallbackCourtImage;
                    }}
                    className="h-full w-full object-cover"
                  />
              </div>
            </div>
          </section>
          <section className="min-w-0 lg:flex lg:min-h-0 lg:flex-col lg:justify-center lg:overflow-hidden">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#62751E]">
              {t("landing.courtDetailsEyebrow")}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold leading-tight text-[#263626] sm:text-3xl lg:text-2xl">
              {court.name}
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#687269] lg:mt-2">
              {court.description || t("landing.courtNoDescription")}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm text-[#52634A] lg:mt-3">
              <MapPin size={17} className="text-[#617B28]" />
              {court.location
                ? `${court.location.name}, ${court.location.city}`
                : t("landing.courtLocationUnavailable")}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:mt-3">
              <Info
                icon={<Users size={17} />}
                label={t("landing.courtCapacity")}
                value={
                  court.capacity
                    ? `${court.capacity} ${t("landing.courtPeople")}`
                    : "-"
                }
              />
              <Info
                icon={<Clock3 size={17} />}
                label={t("landing.courtSlot")}
                value={`${court.slotMinutes} menit`}
              />
              <Info
                icon={<CalendarDays size={17} />}
                label={t("landing.courtStartingPrice")}
                value={formatCourtPrice(
                  court.fromPrice,
                  court.fromPriceFormatted,
                  t("landing.courtPriceOnBooking"),
                )}
              />
            </div>
            {isLoggedIn && court.sportTypes.length > 0 && (
              <fieldset className="mt-3 min-w-0">
                <legend className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#687269]">
                  {t("landing.courtSportType")}
                </legend>
                <div role="radiogroup" aria-label={t("landing.courtSportType")} className="flex flex-wrap gap-1.5">
                  {court.sportTypes.map((sportType) => {
                    const selected = checkoutSportType === sportType;
                    return (
                      <button
                        key={sportType}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSelectedSportType(sportType)}
                        className={`min-h-8 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#62751E] ${selected ? "border-[#62751E] bg-[#E8F2D8] text-[#263626]" : "border-[#DCE5D8] bg-white text-[#52634A] hover:border-[#9AAD3E] hover:bg-[#F6F9F1]"}`}
                      >
                        {t(`home.sports.${sportType}`, { defaultValue: sportType })}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
            <div className="mt-4 rounded-2xl border border-[#DCE5D8] bg-[#F6F9F1] p-3 lg:mt-3">
              <h2 className="font-heading text-base font-bold text-[#263626]">
                {t("landing.courtAmenities")}
              </h2>
              {court.amenities.length ? (
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {court.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="flex items-center gap-2 text-xs capitalize text-[#52634A]"
                    >
                      <CheckCircle2 size={15} className="text-[#6C8A2A]" />
                      {amenity.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#687269]">
                  {t("landing.courtNoAmenities")}
                </p>
              )}
            </div>
            <Link
              to={isLoggedIn ? "/checkout" : "/register"}
              state={isLoggedIn ? {
                resourceId: court.id,
                sportType: checkoutSportType,
                facility: checkoutFacility,
              } : undefined}
              className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#CDF178] font-heading text-sm font-bold text-[#34410D] transition-colors hover:bg-[#B5DC52] lg:mt-3"
            >
              {t("landing.courtBookNow")}
            </Link>
          </section>
        </div>
      </main>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="min-h-screen bg-[#FDFCF7] font-body text-[#343133]">
        <LandingNavbar />
        {children}
      </div>
    </>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[#E1E8DD] bg-white p-3">
      <span className="text-[#617B28]">{icon}</span>
      <p className="mt-2 text-[10px] uppercase tracking-wide text-[#899187]">
        {label}
      </p>
      <p className="mt-1 text-xs font-bold text-[#263626]">{value}</p>
    </div>
  );
}
