"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { ROUTES } from "@/hooks/useRouteProtection";
import { useClickOutside } from "@/hooks/useClickOutside";
import { getLocalizedTextArray, getTitle } from "@/lib/bluray-utils";
import { TagChip } from "@/components/common";
import type { Bluray } from "@/types/bluray";
import type { Tag } from "@/types/tag";

const SEARCH_TIPS = [
  ["title", "inception", "searchByTitle"],
  ["director", "nolan", "searchByDirector"],
  ["tag", "action", "searchByTag"],
  ["genre", "thriller", "searchByGenre"],
  ["year", "2010", "searchByYear"],
  ["type", "movie", "filterByType"],
] as const;

const dropdown =
  "absolute top-full inset-x-0 mt-2 bg-card rounded-xl shadow-[0_8px_32px_rgb(4_7_28/0.35)] z-50";

/**
 * Collection search with live results. Supports `field:value` filters,
 * suggests tag names after "tag:", and mirrors the dashboard's ?search=.
 * In the bar results drop down over the page; as a `sheet` they fill it.
 */
export default function NavSearch({ sheet = false, onDone }: { sheet?: boolean; onDone?: () => void }) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = pathname === ROUTES.DASHBOARD.HOME ? searchParams.get("search") ?? "" : "";
  const [query, setQuery] = useState(urlSearch);
  // Keep the active search in the bar so it can be edited
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setQuery(urlSearch);
  }

  const [results, setResults] = useState<Bluray[]>([]);
  // Query the current results belong to; they lag behind the input while debouncing
  const [resultsQuery, setResultsQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [focused, setFocused] = useState(false);
  const panel = sheet ? "mt-4" : dropdown;
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useClickOutside(ref, () => {
    if (sheet) return;
    setShowResults(false);
    setShowTips(false);
    setFocused(false);
  });

  useEffect(() => {
    apiClient
      .getTags()
      .then(setAllTags)
      .catch((error) => console.error("Failed to fetch tags:", error));
  }, []);

  // Debounced live search; a dangling "field:" waits for its value
  useEffect(() => {
    const timer = setTimeout(async () => {
      const trimmed = query.trim();
      if (/\w+:$/.test(trimmed)) return;
      if (!trimmed) {
        setResults([]);
        setShowResults(false);
        return;
      }
      setShowTips(false);
      try {
        const found = await apiClient.searchBlurays(query.toLowerCase(), 0, 8);
        setResults(found);
        setResultsQuery(query);
        setShowResults(found.length > 0 && document.activeElement === inputRef.current);
      } catch (error) {
        console.error("Search failed:", error);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Suggest tag names while a "tag:" value is being typed at the end of the query
  const tagMatch = query.match(/(?:^|\s)tag:([^:]*)$/i);
  const tagPartial = tagMatch?.[1].trim().toLowerCase() ?? "";
  const tagSuggestions = tagMatch
    ? allTags
        .filter((tag) => {
          const name = tag.name.toLowerCase();
          return name.includes(tagPartial) && name !== tagPartial;
        })
        .slice(0, 8)
    : [];
  const showTagSuggestions = focused && tagSuggestions.length > 0;

  const applyTip = (key: string) => {
    setQuery(`${key}:`);
    inputRef.current?.focus();
  };
  const applyTag = (name: string) => {
    setQuery(`${query.slice(0, query.length - tagMatch![1].length)}${name} `);
    inputRef.current?.focus();
  };

  const openBluray = (id: string) => {
    router.push(ROUTES.DASHBOARD.BLURAYS.DETAIL.replace("[id]", id));
    setShowResults(false);
    setQuery("");
    onDone?.();
  };
  const showAllResults = () => {
    router.push(`${ROUTES.DASHBOARD.HOME}?search=${encodeURIComponent(query.trim())}`);
    setShowResults(false);
    onDone?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    // A single match opens directly; otherwise list everything on the dashboard
    if (resultsQuery === query && results.length === 1) {
      openBluray(results[0].id);
    } else {
      showAllResults();
    }
  };

  return (
    <div ref={ref}>
      <form onSubmit={handleSubmit} role="search" className="relative">
        <Search className={`absolute left-3 w-5 h-5 text-muted-foreground pointer-events-none ${sheet ? "top-4" : "top-2.5"}`} />
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          autoFocus={sheet}
          aria-label={t("common.search")}
          placeholder={t("shelf.searchPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            setFocused(true);
            if (results.length > 0) setShowResults(true);
            else setShowTips(true);
          }}
          className={`w-full pl-10 pr-3 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground outline-hidden focus:ring-2 focus:ring-ring ${sheet ? "h-13" : "h-10"}`}
        />

        {(showTips || sheet) && !showResults && query.trim() === "" && (
          <div className={`${panel} ${sheet ? "" : "p-4"}`}>
            <h2 className="mb-2 font-semibold text-foreground">{t("common.searchTips.title")}</h2>
            <ul className="text-sm text-muted-foreground">
              {SEARCH_TIPS.map(([key, example, label]) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => applyTip(key)}
                    className="flex items-center gap-3 w-full min-h-11 sm:min-h-9 px-2 -mx-2 rounded-lg text-left hover:bg-accent transition-colors"
                  >
                    <span className="w-32 font-semibold text-primary">
                      {key}:{example}
                    </span>
                    {t(`common.searchTips.${label}`)}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("common.searchTips.combine")}{" "}
              <span className="font-semibold text-foreground">title:dark tag:action</span>
            </p>
          </div>
        )}

        {showTagSuggestions && (
          <div className={`${panel} ${sheet ? "" : "p-3"} flex flex-wrap gap-2`}>
            {tagSuggestions.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => applyTag(tag.name)}
                className="rounded-md hover:opacity-80"
              >
                <TagChip name={tag.name} color={tag.color} />
              </button>
            ))}
          </div>
        )}

        {showResults && !showTagSuggestions && results.length > 0 && (
          <div className={sheet ? "mt-2 -mx-4" : `${dropdown} max-h-[70vh] overflow-y-auto py-2`}>
            {results.map((bluray) => (
              <SearchResultRow
                key={bluray.id}
                bluray={bluray}
                allTags={allTags}
                onClick={() => openBluray(bluray.id)}
              />
            ))}
            <button
              type="button"
              onClick={showAllResults}
              className="w-full px-4 py-4 text-primary hover:bg-accent font-semibold text-left"
            >
              {t("welcome.viewAllResults", { searchQuery: query })}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

function SearchResultRow({ bluray, allTags, onClick }: { bluray: Bluray; allTags: Tag[]; onClick: () => void }) {
  const locale = useLocale() as "en-US" | "fr-FR";
  const title = getTitle(bluray, locale);
  const labels = [
    ...(bluray.tags ?? []).map((id) => allTags.find((tag) => tag.id === id)?.name).slice(0, 3),
    ...getLocalizedTextArray(bluray.genre, locale).slice(0, 2),
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-2 hover:bg-accent focus-visible:bg-accent focus-visible:-outline-offset-2 flex items-center gap-4 transition-colors text-left"
    >
      <span className="relative w-12 h-18 shrink-0 overflow-hidden rounded-case bg-brand">
        {bluray.cover_image_url && (
          <Image src={bluray.cover_image_url} alt="" fill sizes="48px" className="object-cover" />
        )}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-foreground truncate">{title}</span>
        <span className="block text-sm text-muted-foreground truncate">
          {[bluray.release_year, bluray.director].filter(Boolean).join(", ")}
        </span>
        <span className="block text-sm text-muted-foreground truncate">{labels.join(", ")}</span>
      </span>
    </button>
  );
}
