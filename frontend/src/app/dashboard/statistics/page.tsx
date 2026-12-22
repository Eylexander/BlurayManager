"use client";

import { useEffect, useState, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { Star } from "lucide-react";

import { apiClient } from "@/lib/api-client";
import useRouteProtection, { ROUTES } from "@/hooks/useRouteProtection";
import { Statistics } from "@/types/statistics";
import { getTitle } from "@/lib/bluray-utils";
import { toSortedData, Panel, BarList, SplitBar, Fact, StatisticsSkeleton } from "./widgets";

export default function StatisticsPage() {
  const t = useTranslations();
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale() as "en-US" | "fr-FR";
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);

  useRouteProtection(pathname);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await apiClient.getStatistics();
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch statistics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const genreData = useMemo(() => toSortedData(stats?.genre_distribution), [stats]);
  const tagData = useMemo(() => toSortedData(stats?.tag_distribution), [stats]);

  const typeData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: t("nav.movies"), value: stats.total_movies || 0, search: "type:movie" },
      { name: t("nav.series"), value: stats.total_series || 0, search: "type:series" },
    ];
  }, [stats, t]);

  if (loading) return <StatisticsSkeleton />;

  if (!stats)
    return <p className="py-24 text-center text-muted-foreground">{t("statistics.loadFailed")}</p>;

  const totalBlurays = stats.total_blurays || 0;
  const runtime = stats.total_runtime_minutes || 0;
  const openBluray = (id?: string) => {
    if (id) router.push(ROUTES.DASHBOARD.BLURAYS.DETAIL.replace("[id]", id));
  };
  // Opens the collection filtered on what was clicked, e.g. "genre:Action"
  const searchFor = (query: string) =>
    router.push(`${ROUTES.DASHBOARD.HOME}?search=${encodeURIComponent(query)}`);

  const milestones = [
    { label: t("statistics.oldest"), item: stats.oldest_bluray },
    { label: t("statistics.newest"), item: stats.newest_bluray },
  ];

  return (
    <div className="max-w-6xl mx-auto pt-2 space-y-16 sm:space-y-20">
      <section>
        <h1 className="font-display font-black text-7xl sm:text-9xl leading-[0.85]! mb-8">
          {t("statistics.headline", { count: totalBlurays })}
        </h1>
        {totalBlurays > 0 && <SplitBar data={typeData} onSelect={(d) => d.search && searchFor(d.search)} />}
      </section>

      <dl className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
        <Fact
          label={t("statistics.totalRuntime")}
          value={`${Math.floor(runtime / 60)}h`}
          caption={t("statistics.nonstopPlayback", { value: (runtime / 1440).toFixed(1) })}
        />
        <Fact
          label={t("statistics.estimatedValue")}
          value={`€${Math.round(stats.total_spent || 0).toLocaleString(locale)}`}
          caption={t("statistics.estimatedValueSubtitle", { value: (stats.average_price || 0).toFixed(2) })}
        />
        <Fact label={t("statistics.averageRating")} value={(stats.average_rating || 0).toFixed(1)} />
        <Fact label={t("statistics.totalSeasons")} value={stats.total_seasons || 0} />
        <Fact label={t("statistics.totalEpisodes")} value={(stats.total_episodes || 0).toLocaleString(locale)} />
        <Fact
          label={t("statistics.dataStorage")}
          value={t("statistics.terabytes", { value: ((stats.physical_storage_gb || 0) / 1024).toFixed(1) })}
        />
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
        <Panel title={t("statistics.genreDistribution")} className={tagData.length === 0 ? "lg:col-span-2" : ""}>
          <BarList
            data={genreData}
            total={totalBlurays}
            emptyLabel={t("statistics.noData")}
            onSelect={(genre) => searchFor(`genre:${genre}`)}
            selectLabel={(genre) => t("statistics.showGenre", { genre })}
          />
        </Panel>

        {tagData.length > 0 && (
          <Panel title={t("statistics.tagDistribution")}>
            <BarList
              data={tagData}
              total={totalBlurays}
              emptyLabel={t("statistics.noData")}
              onSelect={(tag) => searchFor(`tag:${tag}`)}
              selectLabel={(tag) => t("statistics.showTag", { tag })}
            />
          </Panel>
        )}

        <Panel title={t("statistics.topRated")}>
          {stats.top_rated?.length ? (
            <ol>
              {stats.top_rated.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => openBluray(item.id)}
                    className="group flex items-baseline gap-4 w-full min-h-11 py-1.5 text-left"
                  >
                    <span className="flex-1 min-w-0 font-display text-3xl font-bold leading-none! truncate group-hover:text-primary transition-colors">
                      {getTitle(item, locale)}
                    </span>
                    <span className="shrink-0 flex items-center gap-1.5 font-semibold tabular-nums">
                      <Star className="w-4 h-4 fill-current text-primary" />
                      {item.rating?.toFixed(1)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted-foreground">{t("statistics.noData")}</p>
          )}
        </Panel>

        <Panel title={t("statistics.timelineMilestones")}>
          <div className="space-y-6">
            {milestones.map(({ label, item }) => (
              <button
                key={label}
                onClick={() => openBluray(item?.id)}
                disabled={!item}
                className="group flex items-end gap-5 w-full text-left"
              >
                <span className="shrink-0 font-display font-black text-7xl leading-[0.8]! tabular-nums">
                  {item?.release_year || "-"}
                </span>
                <span className="min-w-0">
                  <span className="block text-muted-foreground">{label}</span>
                  <span className="block font-semibold truncate group-hover:text-primary transition-colors">
                    {item ? getTitle(item, locale) : ""}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
