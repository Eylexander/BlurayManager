import { useTranslations } from "next-intl";
import { Edit, Film } from "lucide-react";
import { Button } from "@/components/common";
import type { Season } from "@/types/bluray";

interface SeasonsPanelProps {
  seasons: Season[];
  canModify: boolean;
  onEdit: () => void;
}

/** The owned seasons of a series, with their episode counts. */
export default function SeasonsPanel({ seasons, canModify, onEdit }: SeasonsPanelProps) {
  const t = useTranslations();

  return (
    <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 backdrop-blur-xs shadow-xs">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <div className="w-1 h-6 bg-purple-500 rounded-full"></div>
          {t("details.seasons")}
          <span className="ml-2 text-sm font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
            {seasons.length}
          </span>
        </h2>
        {canModify && (
          <Button variant="ghost" size="sm" inline onClick={onEdit} icon={<Edit />}>
            {t("details.manageSeasons")}
          </Button>
        )}
      </div>

      {seasons.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground italic">{t("details.noSeasons")}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {seasons.map((season) => (
              <div
                key={season.number}
                className="relative group bg-background hover:bg-accent border border-border rounded-xl p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:hover:shadow-purple-500/10"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400 font-bold text-lg border border-purple-200 dark:border-purple-500/20 group-hover:border-purple-300 dark:group-hover:border-purple-500/50 transition-colors">
                    {season.number}
                  </div>
                  {season.year && (
                    <span className="text-xs font-semibold text-muted-foreground bg-muted px-2 py-1 rounded">
                      {season.year}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground text-xs uppercase font-bold tracking-wider mb-1">
                    {t("details.season")}
                  </p>
                  <p className="text-foreground text-sm font-medium flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-muted-foreground" />
                    {season.episode_count} {t("details.episodes")}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t border-border flex gap-6 text-sm text-muted-foreground">
            <div>
              <span className="block text-xs uppercase font-bold text-muted-foreground mb-0.5">
                {t("details.totalEpisodes")}
              </span>
              <span className="text-foreground font-mono">
                {seasons.reduce((acc, s) => acc + s.episode_count, 0)}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
