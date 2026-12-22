"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutGrid, Plus, Rows3, X } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import BlurayCard from "@/components/bluray/BlurayCard";
import BlurayListItem from "@/components/bluray/BlurayListItem";
import Shelf, { ShelfSkeleton } from "@/components/bluray/Shelf";
import SortDropdown, { type SortOption } from "@/components/common/SortDropdown";
import { BlurayCardSkeleton, BluraySpineSkeleton, Button } from "@/components/common";
import { collectionCache } from "@/lib/collection-cache";
import { useCollection, useShelf } from "@/hooks/useCollection";
import useRouteProtection, { ROUTES } from "@/hooks/useRouteProtection";

const GRID =
  "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-7 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 3xl:grid-cols-10 4xl:grid-cols-12";
const PILE = "flex flex-col gap-[3px]";

const searchHref = (query: string) => `${ROUTES.DASHBOARD.HOME}?search=${encodeURIComponent(query)}`;

export default function DashboardPage() {
  const t = useTranslations();
  const locale = useLocale() as "en-US" | "fr-FR";
  const pathname = usePathname();
  const search = useSearchParams().get("search")?.trim() ?? "";
  const { user, viewMode, setViewMode } = useAuthStore();
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const { items, total, loading, failed, hasMore, showMore, refresh, stats } = useCollection(search, sortBy, locale);
  const shelf = useShelf(stats?.total_blurays, locale);
  const canAdd = user?.role === "admin" || user?.role === "moderator";

  useRouteProtection(pathname);

  // Infinite scroll
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasMore) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && showMore(), {
      rootMargin: "800px",
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasMore, showMore]);

  // The three ways to split the collection; a search of anything else replaces them
  const tabs = [
    { label: t("shelf.all"), count: stats?.total_blurays, query: "" },
    { label: t("nav.movies"), count: stats?.total_movies, query: "type:movie" },
    { label: t("nav.series"), count: stats?.total_series, query: "type:series" },
  ];
  const isTab = tabs.some((tab) => tab.query === search);
  const isEmpty = !loading && !failed && items.length === 0;

  if (isEmpty && !search) {
    return (
      <div className="flex flex-col items-center text-center pt-[12vh]">
        <div aria-hidden className="flex items-end gap-[3px] px-8 border-b-12 border-foreground/15">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="w-7 h-40 rounded-case bg-brand border-t-18 border-white/25" />
          ))}
          <span className="w-7 h-40 ml-8 rounded-case bg-brand border-t-18 border-white/25 origin-bottom-left -rotate-12" />
        </div>
        <h1 className="mt-10 font-display text-5xl">{t("shelf.emptyTitle")}</h1>
        {canAdd && (
          <>
            <p className="mt-3 max-w-sm text-muted-foreground">{t("shelf.emptyDescription")}</p>
            <Link href={ROUTES.DASHBOARD.ADD.ADD} className="mt-6">
              <Button size="lg" inline icon={<Plus />} tabIndex={-1}>
                {t("nav.add")}
              </Button>
            </Link>
          </>
        )}
      </div>
    );
  }

  const Item = viewMode === "grid" ? BlurayCard : BlurayListItem;
  const Placeholder = viewMode === "grid" ? BlurayCardSkeleton : BluraySpineSkeleton;

  return (
    <>
      {!search &&
        (shelf.items ? (
          shelf.items.length > 0 && (
            <Shelf
              key={shelf.id}
              items={shelf.items}
              initialActive={collectionCache.shelf?.active ?? Math.floor(shelf.items.length / 2)}
              arrive={!shelf.restored}
              onActiveChange={(active) => {
                if (collectionCache.shelf) collectionCache.shelf.active = active;
              }}
            />
          )
        ) : (
          <ShelfSkeleton />
        ))}

      <section className={search ? "pt-2" : "pt-8 sm:pt-12"}>
        {!isTab && (
          <div className="flex items-start gap-3 mb-6">
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-4xl sm:text-5xl wrap-anywhere">{search}</h1>
              {!loading && <p className="mt-2 text-muted-foreground">{t("shelf.found", { count: total })}</p>}
            </div>
            <Link
              href={ROUTES.DASHBOARD.HOME}
              className="shrink-0 inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-secondary text-secondary-foreground text-sm font-semibold hover:bg-border transition-colors"
            >
              <X className="w-4 h-4" />
              {t("common.clearSearch")}
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-4 sm:mb-6">
          {isTab && (
            <nav aria-label={t("common.filter")} className="flex items-baseline gap-5 sm:gap-7">
              {tabs.map((tab) => {
                const active = tab.query === search;
                return (
                  <Link
                    key={tab.label}
                    href={tab.query ? searchHref(tab.query) : ROUTES.DASHBOARD.HOME}
                    aria-current={active ? "page" : undefined}
                    scroll={false}
                    className={`flex items-baseline gap-1.5 py-1.5 font-display text-3xl sm:text-4xl transition-colors ${
                      active ? "text-foreground" : "text-muted-foreground/75 hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                    <span className="font-sans text-sm font-semibold tabular-nums">{tab.count ?? ""}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-1 sm:ml-auto max-sm:w-[calc(100%+1.5rem)] max-sm:-mx-3">
            <div className="max-sm:mr-auto">
              <SortDropdown sortBy={sortBy} setSortBy={setSortBy} />
            </div>
            {(
              [
                ["grid", t("shelf.gridView"), LayoutGrid],
                ["list", t("shelf.listView"), Rows3],
              ] as const
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                aria-pressed={viewMode === mode}
                aria-label={label}
                title={label}
                className={`grid place-items-center w-11 h-11 sm:w-10 sm:h-10 rounded-lg transition-colors ${
                  viewMode === mode ? "text-primary bg-accent" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
              </button>
            ))}
          </div>
        </div>

        {failed ? (
          <div className="py-12 text-center">
            <p className="text-muted-foreground">{t("shelf.loadError")}</p>
            <Button variant="secondary" inline className="mt-4" onClick={refresh}>
              {t("shelf.retry")}
            </Button>
          </div>
        ) : isEmpty ? (
          <p className="py-12 text-center text-muted-foreground">{t("shelf.noMatch")}</p>
        ) : (
          <ul className={viewMode === "grid" ? GRID : PILE} aria-busy={loading}>
            {loading
              ? Array.from({ length: 18 }, (_, i) => (
                  <li key={i}>
                    <Placeholder />
                  </li>
                ))
              : items.map((bluray) => <Item key={bluray.id} bluray={bluray} onUpdate={refresh} />)}
          </ul>
        )}

        <div ref={endRef} aria-hidden className="h-px" />
      </section>
    </>
  );
}
