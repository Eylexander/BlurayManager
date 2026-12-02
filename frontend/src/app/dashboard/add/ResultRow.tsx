import Image from "next/image";
import { ArrowRight, Film, Hash, Plus, Star, Tv } from "lucide-react";
import { Button } from "@/components/common";
import type { MediaType } from "@/types/bluray";
import type { TMDBResult } from "@/types/tmdb";

/** Shortcut row for a query that looks like an IMDb or TMDB ID. */
export function IdRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card w-full flex items-center gap-3 p-3 sm:p-4 text-left hover:border-primary/40 hover:bg-accent/50 transition-colors"
    >
      <div className="grid place-items-center w-9 h-9 rounded-lg bg-primary/10 text-primary shrink-0">
        <Hash className="w-4 h-4" />
      </div>
      <span className="flex-1 font-medium">{label}</span>
      <ArrowRight className="w-4 h-4 text-muted-foreground" />
    </button>
  );
}

export function ResultRow({
  result,
  type,
  adding,
  disabled,
  onOpen,
  onAdd,
  addLabel,
}: {
  result: TMDBResult;
  type: MediaType;
  adding: boolean;
  disabled: boolean;
  onOpen: () => void;
  onAdd: () => void;
  addLabel: string;
}) {
  const title = result.title || result.name || "";
  const original = result.original_title || result.original_name;
  const year = (result.release_date || result.first_air_date)?.split("-")[0];

  return (
    <li className="group relative flex items-center gap-3 sm:gap-4 p-3 rounded-lg border border-border bg-card hover:border-primary/40 hover:shadow-md hover:shadow-primary/5 transition-all animate-fade-in">
      <div className="relative w-14 h-20 sm:w-16 sm:h-24 shrink-0 overflow-hidden rounded-md bg-muted">
        {result.poster_path ? (
          <Image
            src={`https://image.tmdb.org/t/p/w185${result.poster_path}`}
            alt=""
            fill
            sizes="64px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-muted-foreground/50">
            {type === "movie" ? <Film className="w-6 h-6" /> : <Tv className="w-6 h-6" />}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        {/* The whole row opens the details; the add button sits above this link */}
        <button
          type="button"
          onClick={onOpen}
          className="text-left font-semibold text-foreground truncate max-w-full group-hover:text-primary transition-colors after:absolute after:inset-0"
        >
          {title}
        </button>
        <div className="flex items-center gap-3 text-xs sm:text-sm text-muted-foreground">
          {year && <span className="tabular-nums">{year}</span>}
          {!!result.vote_average && result.vote_average > 0 && (
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-500">
              <Star className="w-3 h-3 fill-current" />
              {result.vote_average.toFixed(1)}
            </span>
          )}
          {original && original !== title && <span className="truncate italic">{original}</span>}
        </div>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground line-clamp-2 hidden vsm:block">{result.overview}</p>
      </div>

      <Button
        inline
        onClick={onAdd}
        loading={adding}
        disabled={disabled}
        aria-label={addLabel}
        title={addLabel}
        className="relative z-10 w-11 h-11 px-0! shrink-0"
      >
        {!adding && <Plus />}
      </Button>
    </li>
  );
}
