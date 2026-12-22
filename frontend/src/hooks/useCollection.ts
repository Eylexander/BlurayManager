import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { getTitle } from "@/lib/bluray-utils";
import { collectionCache, type CollectionList } from "@/lib/collection-cache";
import type { SortOption } from "@/components/common/SortDropdown";
import type { Bluray } from "@/types/bluray";
import type { SimplifiedStatistics } from "@/types/statistics";

const PAGE = 36;
/** Collections up to this size stand on the shelf whole. Divisible by 3, see useShelf. */
const SHELF_SIZE = 300;

/** Sorts by the title shown in that language, "Rocky 2" before "Rocky 10". */
const sortedByTitle = (items: Bluray[], locale: "en-US" | "fr-FR"): Bluray[] => {
  const { compare } = new Intl.Collator(locale, { numeric: true });
  return [...items].sort((a, b) => compare(getTitle(a, locale), getTitle(b, locale)));
};

/**
 * Loads a list. The API pages by date added only, so "recent" is paged while
 * the other orders fetch everything: sorting page by page would interleave
 * the pages and reshuffle the grid while scrolling.
 */
async function loadList(search: string, sort: SortOption, locale: "en-US" | "fr-FR", limit: number): Promise<CollectionList> {
  if (!search && sort === "recent") {
    const items: Bluray[] = await apiClient.getSimplifiedBlurays({ skip: 0, limit });
    return { items, hasMore: items.length === limit, shown: items.length };
  }

  const items: Bluray[] = search
    ? await apiClient.searchBlurays(search, 0, 500)
    : await apiClient.getSimplifiedBlurays({ skip: 0, limit: 10000 });
  if (sort === "name") {
    return { items: sortedByTitle(items, locale), hasMore: false, shown: limit };
  } else if (sort === "release_date") {
    items.sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
  } else if (sort === "rating") {
    items.sort((a, b) => b.rating - a.rating);
  }
  return { items, hasMore: false, shown: limit };
}

/** The titles of the home page for a search and an order, with infinite scroll. */
export function useCollection(search: string, sort: SortOption, locale: "en-US" | "fr-FR") {
  const key = `${locale}|${sort}|${search}`;
  // Tagged with its key: while it differs from the current one, a load is pending
  const [state, setState] = useState<{ key: string; list: CollectionList; failed?: boolean } | null>(() => {
    const list = collectionCache.lists.get(key);
    return list ? { key, list } : null;
  });
  const [stats, setStats] = useState<SimplifiedStatistics | undefined>(collectionCache.stats);
  const loadingMore = useRef(false);
  const latestKey = useRef(key);

  const store = useCallback((listKey: string, list: CollectionList) => {
    collectionCache.lists.set(listKey, list);
    if (latestKey.current === listKey) setState({ key: listKey, list });
  }, []);

  const load = useCallback(
    async (limit = PAGE) => {
      const refreshStats = async () => {
        const fresh = await apiClient.getSimplifiedStatistics();
        collectionCache.stats = fresh;
        setStats(fresh);
      };
      if (!collectionCache.stats) refreshStats().catch((error) => console.error("Failed to fetch statistics:", error));
      try {
        store(key, await loadList(search, sort, locale, limit));
      } catch (error) {
        console.error("Failed to fetch the collection:", error);
        if (latestKey.current === key) {
          setState({ key, list: { items: [], hasMore: false, shown: 0 }, failed: true });
        }
      }
    },
    [key, search, sort, locale, store],
  );

  useEffect(() => {
    latestKey.current = key;
    const cached = collectionCache.lists.get(key);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restores a list kept in memory
    if (cached) setState({ key, list: cached });
    else load();
  }, [key, load]);

  const current = state?.key === key ? state : null;
  const list = current?.list;

  const showMore = useCallback(async () => {
    if (!list || loadingMore.current) return;
    if (list.shown < list.items.length) {
      store(key, { ...list, shown: list.shown + PAGE });
      return;
    }
    if (!list.hasMore) return;
    loadingMore.current = true;
    try {
      const more: Bluray[] = await apiClient.getSimplifiedBlurays({ skip: list.items.length, limit: PAGE });
      const known = new Set(list.items.map((b) => b.id));
      const items = [...list.items, ...more.filter((b) => !known.has(b.id))];
      store(key, { items, hasMore: more.length === PAGE, shown: items.length });
    } catch (error) {
      console.error("Failed to load more blurays:", error);
    } finally {
      loadingMore.current = false;
    }
  }, [key, list, store]);

  return {
    items: list?.items.slice(0, list.shown) ?? [],
    total: list?.items.length ?? 0,
    loading: !current,
    failed: current?.failed ?? false,
    hasMore: !!list && (list.hasMore || list.shown < list.items.length),
    showMore,
    /** Reloads in place, keeping as many titles on screen */
    refresh: () => load(Math.max(list?.shown ?? 0, PAGE)),
    stats,
  };
}

/**
 * Titles for the shelf in alphabetical order: the whole collection, or a few
 * stretches picked anywhere in a very large one.
 */
export function useShelf(total: number | undefined, locale: "en-US" | "fr-FR") {
  const [restored] = useState(() => collectionCache.shelf);
  const [loaded, setLoaded] = useState<{ id: number; items: Bluray[] } | undefined>(restored);
  const items = useMemo(() => loaded && sortedByTitle(loaded.items, locale), [loaded, locale]);

  useEffect(() => {
    if (total === undefined || collectionCache.shelf) return;
    let cancelled = false;
    const stretches =
      total <= SHELF_SIZE
        ? [{ skip: 0, limit: SHELF_SIZE }]
        : Array.from({ length: 3 }, (_, i) => {
            const limit = SHELF_SIZE / 3;
            const span = Math.floor(total / 3);
            return { skip: i * span + Math.floor(Math.random() * Math.max(span - limit + 1, 1)), limit };
          });
    Promise.all(stretches.map((s) => apiClient.getSimplifiedBlurays(s)))
      .then((found: Bluray[][]) => {
        if (cancelled) return;
        const unique = [...new Map(found.flat().map((b) => [b.id, b])).values()];
        const shelf = { id: Date.now(), items: unique, active: Math.floor(unique.length / 2) };
        collectionCache.shelf = shelf;
        setLoaded(shelf);
      })
      .catch((error) => {
        console.error("Failed to fetch the shelf:", error);
        if (!cancelled) setLoaded({ id: 0, items: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [total]);

  return { items, id: `${locale}|${loaded?.id}`, restored: !!restored };
}
