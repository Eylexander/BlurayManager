"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import toast from "react-hot-toast";
import useRouteProtection, { ROUTES } from "@/hooks/useRouteProtection";
import { apiClient, getApiError } from "@/lib/api-client";
import { ArrowLeft, Check } from "lucide-react";
import { TMDBDetails } from "@/types/tmdb";
import type { MediaType } from "@/types/bluray";
import { Button, Skeleton } from "@/components/common";
import Billing, { type Credit } from "@/components/bluray/Billing";
import { Cover } from "@/components/bluray/Case";
import SeasonGrid from "@/components/bluray/SeasonGrid";
import { buildBlurayFromTMDB, extractYear } from "@/lib/tmdb-utils";
import { formatRuntime, getTitle } from "@/lib/bluray-utils";


export default function AddResultsPage() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const language = useLocale() as "en-US" | "fr-FR";

  useRouteProtection(pathname);

  const [details, setDetails] = useState<TMDBDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSeasons, setSelectedSeasons] = useState<number[]>([]);

  const type = (searchParams.get("type") as MediaType) || "movie";
  const id = searchParams.get("id");
  const source = searchParams.get("source") || "tmdb"; // 'tmdb' or 'imdb'
  const purchaseDate = searchParams.get("purchaseDate") || "";
  const buyingPrice = searchParams.get("buyingPrice") || "";
  const tags = searchParams.get("tags")?.split(",").filter(Boolean) || [];
  // Season read from a scanned barcode: preselect only that one
  const scannedSeason = parseInt(searchParams.get("season") || "");

  useEffect(() => {
    if (!id) {
      router.push(ROUTES.DASHBOARD.ADD.ADD);
      return;
    }

    const fetchDetails = async () => {
      setLoading(true);
      try {
        let data: TMDBDetails;
        
        // If source is IMDB, first find the TMDB ID
        if (source === "imdb") {
          const findResult = await apiClient.findByExternalID(id, "imdb_id", type);
          const tmdbId = findResult.id;
          const detectedType = findResult.media_type === "tv" ? "series" : findResult.media_type;
          
          // Now fetch full details using the TMDB ID
          data = await apiClient.getTMDBDetails(detectedType, tmdbId);
        } else {
          // Direct TMDB ID lookup
          data = await apiClient.getTMDBDetails(type, parseInt(id));
        }
        
        setDetails(data);

        if (type === "series" && data.seasons) {
          const numbers = data.seasons.filter((s) => s.season_number > 0).map((s) => s.season_number);
          setSelectedSeasons(numbers.includes(scannedSeason) ? [scannedSeason] : numbers);
        }
      } catch (error) {
        console.error("Failed to fetch details:", error);
        toast.error(t("add.failedToFetchDetails"));
        router.push(ROUTES.DASHBOARD.ADD.ADD);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id, type, source, scannedSeason, router, t]);

  const toggleSeason = (seasonNumber: number) => {
    setSelectedSeasons((prev) =>
      prev.includes(seasonNumber)
        ? prev.filter((n) => n !== seasonNumber)
        : [...prev, seasonNumber],
    );
  };

  const handleSubmit = async () => {
    if (!details) return;
    setSubmitting(true);
    try {
      const bluray = buildBlurayFromTMDB(
        details,
        type,
        { purchaseDate, purchasePrice: buyingPrice, tags },
        selectedSeasons,
      );
      const { merged, addedSeasons } = await apiClient.addToCollection(bluray);
      const title = getTitle(bluray, language);
      if (merged && addedSeasons.length === 0) {
        toast(t("bluray.alreadyHasSeasons", { title }), { icon: "ℹ️" });
        return;
      }
      toast.success(
        merged
          ? t("bluray.addedSeasonsToSeries", { seasons: addedSeasons.join(", "), title })
          : t("add.addedToCollection", { title }),
      );
      router.push(ROUTES.DASHBOARD.HOME);
    } catch (error) {
      toast.error(
        getApiError(error, t, "add.failedToAddToCollection"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !details) {
    return (
      <div className="max-w-5xl mx-auto pt-16 lg:grid lg:grid-cols-[auto_1fr] lg:gap-14" aria-busy>
        <Skeleton className="mx-auto w-46 sm:w-60 aspect-2/3 rounded-case" />
        <div className="pt-8 lg:pt-0 space-y-4">
          <Skeleton className="h-14 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  const isFrench = language === "fr-FR";
  const displayTitle = (isFrench && details.fr?.title) || details.title || details.name || "";
  const overview = (isFrench && details.fr?.overview) || details.overview;
  const genres = (isFrench && details.fr?.genres) || details.genres || [];
  const releaseYear = extractYear(details.release_date || details.first_air_date);

  const credits: Credit[] = [];
  if (details.director) credits.push({ lead: t("billing.directedBy"), value: details.director });
  if (releaseYear) credits.push({ lead: t("billing.releasedIn"), value: releaseYear });
  if (details.runtime) credits.push({ lead: t("billing.runs"), value: formatRuntime(details.runtime) });
  if (details.vote_average) credits.push({ lead: t("billing.rated"), value: `${details.vote_average.toFixed(1)} / 10` });
  if (genres.length > 0) credits.push({ lead: t("billing.genres"), value: genres.map((g) => g.name).join(", ") });

  const seasons = (details.seasons ?? [])
    .filter((s) => s.season_number > 0)
    .map((s) => ({ number: s.season_number, episode_count: s.episode_count, year: extractYear(s.air_date) }));

  return (
    <div className="max-w-5xl mx-auto">
      <Button variant="ghost" inline onClick={() => router.back()} icon={<ArrowLeft />} className="-ml-4 mt-2">
        {t("add.backToResults")}
      </Button>

      <div className="mt-4 lg:grid lg:grid-cols-[auto_1fr] lg:gap-14">
        <div className="relative mx-auto w-46 sm:w-60 aspect-2/3 overflow-hidden rounded-case bg-muted">
          <Cover
            src={details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : undefined}
            title={displayTitle}
            alt={displayTitle}
            sizes="240px"
            eager
          />
        </div>

        <div className="min-w-0 pt-8 lg:pt-0">
          <h1 className="font-display font-black text-6xl sm:text-7xl leading-[0.88]! wrap-break-word">{displayTitle}</h1>
          <Billing credits={credits} className="mt-5" />
          {overview && <p className="mt-6 max-w-[65ch] text-lg leading-relaxed">{overview}</p>}
        </div>
      </div>

      {type === "series" && seasons.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5 font-display text-4xl">{t("add.selectSeasons")}</h2>
          <SeasonGrid
            seasons={seasons}
            isSelected={(n) => selectedSeasons.includes(n)}
            onToggle={toggleSeason}
            className="md:grid-cols-4 lg:grid-cols-5"
          />
        </section>
      )}

      {/* Stays within reach above the tab bar while choosing seasons */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-10 flex gap-3 mt-10 py-4 bg-background">
        <Button
          size="lg"
          onClick={handleSubmit}
          loading={submitting}
          loadingText={t("add.adding")}
          disabled={type === "series" && selectedSeasons.length === 0}
          icon={<Check />}
          className="flex-1 sm:flex-none"
        >
          {t("add.addToCollection")}
        </Button>
        <Button size="lg" variant="secondary" inline onClick={() => router.push(ROUTES.DASHBOARD.HOME)}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}
