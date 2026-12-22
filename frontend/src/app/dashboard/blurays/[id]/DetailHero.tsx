import { ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowLeft, ExternalLink, Play, RefreshCw, Trash2 } from "lucide-react";
import Billing, { type Credit } from "@/components/bluray/Billing";
import { caseStyle, Cover, Spine } from "@/components/bluray/Case";
import { IconButton } from "@/components/common";
import type { Bluray } from "@/types/bluray";
import { formatRuntime, getJellyfinSearchUrl, getLocalizedTextArray, getTitle } from "@/lib/bluray-utils";

const linkButton =
  "inline-flex items-center gap-2 h-11 px-3 sm:px-4 rounded-lg text-sm font-semibold transition-colors [&_svg]:w-4 [&_svg]:h-4";

interface DetailHeroProps {
  bluray: Bluray;
  locale: "en-US" | "fr-FR";
  jellyfinUrl?: string;
  canModify: boolean;
  refreshing: boolean;
  deleting: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onDelete: () => void;
  /** Searches the collection, e.g. "director:Christopher Nolan" */
  onSearch: (query: string) => void;
  /** The rest of the page, beside the case on wide screens */
  children?: ReactNode;
}

/** The case, turning to face you, with its title, credits and actions. */
export default function DetailHero({
  bluray,
  locale,
  jellyfinUrl,
  canModify,
  refreshing,
  deleting,
  onBack,
  onRefresh,
  onDelete,
  onSearch,
  children,
}: DetailHeroProps) {
  const t = useTranslations();
  const title = getTitle(bluray, locale);
  const genres = getLocalizedTextArray(bluray.genre, locale);

  const credits: Credit[] = [];
  if (bluray.director) {
    credits.push({
      lead: t("billing.directedBy"),
      value: bluray.director,
      onClick: () => onSearch(`director:${bluray.director}`),
      hint: t("details.searchForDirector", { director: bluray.director }),
    });
  }
  if (bluray.release_year) {
    credits.push({
      lead: t("billing.releasedIn"),
      value: bluray.release_year,
      onClick: () => onSearch(`year:${bluray.release_year}`),
      hint: t("details.searchForYear", { year: bluray.release_year }),
    });
  }
  if (bluray.runtime && bluray.runtime > 0) {
    credits.push({ lead: t("billing.runs"), value: formatRuntime(bluray.runtime) });
  }
  if (bluray.rating > 0) {
    credits.push({ lead: t("billing.rated"), value: `${bluray.rating.toFixed(1)} / 10` });
  }
  genres.forEach((genre, i) =>
    credits.push({
      lead: i === 0 ? t("billing.genres") : undefined,
      value: genre,
      onClick: () => onSearch(`genre:${genre}`),
      hint: t("details.searchForGenre", { genre }),
    }),
  );

  return (
    <div>
      {/* The film, projected on the wall behind the case */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[26rem] sm:h-[34rem] overflow-hidden pointer-events-none opacity-60 mask-b-from-30% mask-b-to-100%"
      >
        {bluray.backdrop_url && (
          <Image src={bluray.backdrop_url} alt="" fill sizes="100vw" className="object-cover" priority />
        )}
      </div>

      <div className="relative">
        <div className="pt-2 pb-4">
          <button
            type="button"
            onClick={onBack}
            className={`${linkButton} text-foreground ${bluray.backdrop_url ? "bg-background hover:bg-accent" : "-ml-3 sm:-ml-4 hover:bg-accent"}`}
          >
            <ArrowLeft />
            {t("common.back")}
          </button>
        </div>

        <div className="lg:grid lg:grid-cols-[auto_1fr] lg:gap-16 lg:items-start lg:pt-6">
          <div
            style={caseStyle(bluray)}
            className="flex justify-center pt-2 pb-8 lg:sticky lg:top-24 [--cover-w:11.5rem] [--case-h:17.25rem] sm:[--cover-w:15rem] sm:[--case-h:22.5rem] lg:[--cover-w:20rem] lg:[--case-h:30rem]"
          >
            <div className="case case-turn">
              <span className="case-cover shadow-[0_24px_48px_-12px_rgb(4_7_28/0.55)]">
                <Cover src={bluray.cover_image_url} title={title} alt={title} sizes="(max-width: 640px) 114px, 320px" eager />
              </span>
              <Spine bluray={bluray} title={title} className="case-spine" />
            </div>
          </div>

          <div className="min-w-0">
            <h1 className="font-display font-black text-6xl sm:text-7xl xl:text-8xl leading-[0.88]! wrap-break-word">
              {title}
            </h1>
            <Billing credits={credits} className="mt-5" />

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-6">
              {jellyfinUrl && (
                <a
                  href={getJellyfinSearchUrl(jellyfinUrl, bluray.title)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${linkButton} bg-primary text-primary-foreground hover:bg-primary/90`}
                >
                  <Play className="fill-current" />
                  {t("details.openInJellyfin")}
                </a>
              )}
              <a
                href={
                  bluray.tmdb_id
                    ? `https://www.themoviedb.org/${bluray.type === "movie" ? "movie" : "tv"}/${bluray.tmdb_id}`
                    : `https://www.themoviedb.org/search?query=${encodeURIComponent(bluray.title)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className={`${linkButton} bg-secondary text-secondary-foreground hover:bg-border`}
              >
                <ExternalLink />
                {t("details.tmdb")}
              </a>
              {canModify && (
                <div className="flex">
                  <IconButton
                    label={t("details.refreshFromTmdb")}
                    onClick={onRefresh}
                    disabled={refreshing || !bluray.tmdb_id}
                    size="lg"
                  >
                    <RefreshCw className={refreshing ? "animate-spin" : ""} />
                  </IconButton>
                  <IconButton
                    label={t("details.delete")}
                    variant="danger"
                    onClick={onDelete}
                    disabled={deleting}
                    size="lg"
                  >
                    <Trash2 />
                  </IconButton>
                </div>
              )}
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
