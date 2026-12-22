import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Button } from "@/components/common";
import type { Season } from "@/types/bluray";

interface SeasonsPanelProps {
  seasons: Season[];
  canModify: boolean;
  onEdit: () => void;
}

/** The owned seasons standing side by side, with a gap where one is missing. */
export default function SeasonsPanel({ seasons, canModify, onEdit }: SeasonsPanelProps) {
  const t = useTranslations();
  const owned = new Map(seasons.map((season) => [season.number, season]));
  const last = Math.max(0, ...owned.keys());
  // Specials (season 0) only take a place when owned
  const numbers = Array.from({ length: last + 1 }, (_, i) => i).filter((n) => n > 0 || owned.has(n));
  const episodes = seasons.reduce((sum, season) => sum + season.episode_count, 0);

  return (
    <section className="mt-12">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-4xl">{t("details.seasons")}</h2>
          {episodes > 0 && (
            <p className="mt-1 text-muted-foreground">
              {episodes} {t("details.episodes")}
            </p>
          )}
        </div>
        {canModify && (
          <Button variant="secondary" size="sm" inline onClick={onEdit} icon={<Pencil />}>
            {t("details.manageSeasons")}
          </Button>
        )}
      </div>

      {seasons.length === 0 ? (
        <p className="text-muted-foreground">{t("details.noSeasons")}</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-2 gap-y-5">
          {numbers.map((number) => {
            const season = owned.get(number);
            return (
              <li key={number} className="min-w-0">
                <span
                  className={`flex items-end h-28 p-2.5 rounded-case font-display text-5xl ${
                    season
                      ? "bg-brand text-white border-t-18 border-white/25"
                      : "border-2 border-dashed border-input text-muted-foreground"
                  }`}
                >
                  <span className="sr-only">{t("details.season")} </span>
                  {number}
                </span>
                <span className="block mt-2 text-sm leading-tight text-muted-foreground">
                  {season ? (
                    <>
                      {season.episode_count} {t("details.episodes")}
                      {season.year ? <span className="block">{season.year}</span> : null}
                    </>
                  ) : (
                    t("details.seasonMissing")
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
