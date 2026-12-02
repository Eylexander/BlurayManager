import Image from "next/image";
import { useTranslations } from "next-intl";
import { Clock, ExternalLink, Film, Play, RefreshCw, Star, Trash2, Tv } from "lucide-react";
import { IconButton } from "@/components/common";
import type { Bluray } from "@/types/bluray";
import { getJellyfinSearchUrl, getLocalizedTextArray, getTitle } from "@/lib/bluray-utils";

// Floating actions over the hero backdrop
const heroAction =
  "rounded-lg bg-card/85 backdrop-blur-sm border border-border shadow-xs transition-colors [&_svg]:w-[18px] [&_svg]:h-[18px]";
// Links can't use IconButton, so they carry its lg size themselves
const heroLink =
  "inline-grid place-items-center w-10 h-10 shrink-0 text-muted-foreground hover:text-foreground";

interface DetailHeroProps {
  bluray: Bluray;
  locale: "en-US" | "fr-FR";
  jellyfinUrl?: string;
  canModify: boolean;
  refreshing: boolean;
  deleting: boolean;
  onRefresh: () => void;
  onDelete: () => void;
  /** Searches the collection, e.g. "director:Christopher Nolan" */
  onSearch: (query: string) => void;
}

/** Backdrop, poster, actions and headline facts of a bluray. */
export default function DetailHero({
  bluray,
  locale,
  jellyfinUrl,
  canModify,
  refreshing,
  deleting,
  onRefresh,
  onDelete,
  onSearch,
}: DetailHeroProps) {
  const t = useTranslations();
  const title = getTitle(bluray, locale);
  const genres = getLocalizedTextArray(bluray.genre, locale);

  return (
    <div className="relative group rounded-3xl overflow-hidden bg-card border border-border shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] mb-12 transition-all duration-500 md:hover:border-border">
      {/* Action Buttons */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex gap-2">
        {jellyfinUrl && (
          <a
            href={getJellyfinSearchUrl(jellyfinUrl, bluray.title)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("details.openInJellyfin")}
            title={t("details.openInJellyfin")}
            className={`${heroAction} ${heroLink}`}
          >
            <Play />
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
          aria-label={t("details.tmdb")}
          title={t("details.tmdb")}
          className={`${heroAction} ${heroLink}`}
        >
          <ExternalLink />
        </a>
        {canModify && (
          <>
            <IconButton
              label={t("details.refreshFromTmdb")}
              onClick={onRefresh}
              disabled={refreshing || !bluray.tmdb_id}
              size="lg"
              className={heroAction}
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
            </IconButton>
            <IconButton
              label={t("details.delete")}
              variant="danger"
              onClick={onDelete}
              disabled={deleting}
              size="lg"
              className={heroAction}
            >
              <Trash2 />
            </IconButton>
          </>
        )}
      </div>

      {/* Hero Backdrop Section */}
      <div className="absolute inset-0 h-[450px] sm:h-[550px] overflow-hidden">
        <div className="relative w-full h-full transition-transform duration-1000 md:group-hover:scale-105 will-change-transform">
          {bluray.backdrop_url ? (
            <Image src={bluray.backdrop_url} alt={title} fill className="object-cover opacity-50" priority />
          ) : (
            <div className="w-full h-full bg-muted noise" />
          )}
        </div>
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/20 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-linear-to-r from-background/80 via-background/5 to-transparent pointer-events-none hidden md:block" />
      </div>

      {/* Main Content */}
      <div className="relative z-20 px-6 sm:px-12 pt-40 sm:pt-64 pb-12">
        <div className="flex flex-col md:flex-row gap-10 items-center md:items-end">
          {/* Poster */}
          <div className="shrink-0 relative -mb-6 md:mb-0">
            <div className="relative w-44 sm:w-56 md:w-64 lg:w-72 aspect-2/3 rounded-2xl overflow-hidden shadow-[0_25px_50px_-12px_rgba(0,0,0,0.7)] ring-1 ring-border/20 transform transition-transform duration-500 md:hover:scale-[1.02] will-change-transform">
              {bluray.cover_image_url ? (
                <Image src={bluray.cover_image_url} alt={title} fill className="object-cover" priority />
              ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">
                  <Film className="w-16 h-16 text-foreground/80" />
                </div>
              )}
            </div>
          </div>

          {/* Info Content */}
          <div className="flex-1 text-center md:text-left space-y-4 sm:space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-center md:justify-start gap-2.5 flex-wrap">
                <button
                  onClick={() => onSearch(`type:${bluray.type}`)}
                  className={`px-3 py-[0.3rem] rounded-lg text-[10px] font-bold uppercase tracking-[0.15em] flex items-center gap-1.5 border transition-colors active:scale-95 ${
                    bluray.type === "movie"
                      ? "bg-primary/10 text-primary border-primary/30 hover:bg-primary/15"
                      : "bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/30 hover:bg-violet-500/15"
                  }`}
                  title={t("details.searchForType", { type: t(`common.${bluray.type}`) })}
                >
                  {bluray.type === "movie" ? <Film className="w-3 h-3" /> : <Tv className="w-3 h-3" />}
                  {t(`common.${bluray.type}`)}
                </button>
                {bluray.release_year && (
                  <button
                    onClick={() => onSearch(`year:${bluray.release_year}`)}
                    className="px-3 py-1 rounded-lg bg-muted/50 border border-border text-muted-foreground text-xs font-bold tracking-wide transition-all hover:scale-[1.02] active:scale-95 hover:bg-accent/50 hover:border-border"
                    title={t("details.searchForYear", { year: bluray.release_year })}
                  >
                    {bluray.release_year}
                  </button>
                )}
                {bluray.runtime && bluray.runtime > 0 && (
                  <span className="px-3 py-1 rounded-lg bg-muted/50 border border-border text-muted-foreground text-xs font-bold flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    {Math.floor(bluray.runtime / 60)}h {bluray.runtime % 60}m
                  </span>
                )}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black text-foreground leading-[1.1] tracking-tighter drop-shadow-2xl">
                {title}
              </h1>

              {bluray.director && (
                <p className="text-lg sm:text-xl text-muted-foreground font-light tracking-wide">
                  {t("details.directedBy")}{" "}
                  <span className="text-foreground font-medium">
                    <button
                      onClick={() => onSearch(`director:${bluray.director}`)}
                      className="underline decoration-gray-400 dark:decoration-slate-600 decoration-2 underline-offset-2 hover:decoration-blue-500 dark:hover:decoration-blue-400 hover:text-primary transition-all duration-200"
                      title={t("details.searchForDirector", { director: bluray.director })}
                    >
                      {bluray.director}
                    </button>
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-col md:flex-row items-center gap-6 pt-2">
              {bluray.rating != null && bluray.rating > 0 && (
                <div className="flex items-center gap-3 bg-muted/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-border">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${star <= Math.round(bluray.rating / 2) ? "text-yellow-400 fill-yellow-400" : "text-border"}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-foreground font-black text-xl leading-none">{bluray.rating}</span>
                    <span className="text-muted-foreground text-xs font-bold uppercase tracking-tighter">/ 10</span>
                  </div>
                </div>
              )}

              {genres.length > 0 && (
                <div className="flex flex-wrap justify-center md:justify-start gap-2">
                  {genres.map((g) => (
                    <button
                      key={g}
                      onClick={() => onSearch(`genre:${g}`)}
                      className="px-4 py-1.5 bg-muted hover:bg-border border border-border hover:border-border rounded-full text-xs font-medium text-foreground/80 transition-all hover:text-foreground hover:scale-[1.02] active:scale-95"
                      title={t("details.searchForGenre", { genre: g })}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
