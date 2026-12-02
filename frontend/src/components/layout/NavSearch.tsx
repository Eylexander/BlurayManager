"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Film, Search, Tv } from "lucide-react";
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
  "absolute top-full left-0 right-0 mt-2 bg-card rounded-lg shadow-2xl border border-border z-50";

/**
 * Collection search with live results. Supports `field:value` filters,
 * suggests tag names after "tag:", and mirrors the dashboard's ?search=.
 */
export default function NavSearch() {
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
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useClickOutside(ref, () => {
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
  };
  const showAllResults = () => {
    router.push(`${ROUTES.DASHBOARD.HOME}?search=${encodeURIComponent(query.trim())}`);
    setShowResults(false);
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
    <div className="flex flex-1 max-w-2xl mx-2 sm:mx-8" ref={ref}>
      <form onSubmit={handleSubmit} className="relative w-full">
        <Search className="absolute left-2 sm:left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          placeholder={t("common.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            setFocused(true);
            if (results.length > 0) setShowResults(true);
            else setShowTips(true);
          }}
          className="w-full pl-8 sm:pl-10 pr-2 sm:pr-4 py-2 text-sm sm:text-base rounded-lg border border-border bg-background focus:outline-hidden focus:ring-2 focus:ring-ring"
        />

        {showTips && !showResults && query.trim() === "" && (
          <div className={`${dropdown} p-4`}>
            <h4 className="font-semibold text-foreground mb-2 text-sm">{t("common.searchTips.title")}</h4>
            <div className="text-xs text-muted-foreground space-y-1">
              {SEARCH_TIPS.map(([key, example, label]) => (
                <p key={key}>
                  <button
                    type="button"
                    onClick={() => applyTip(key)}
                    className="bg-muted px-1 rounded font-mono hover:bg-primary/10 hover:text-primary transition-colors"
                  >
                    {key}:{example}
                  </button>{" "}
                  - {t(`common.searchTips.${label}`)}
                </p>
              ))}
              <p className="pt-1 text-xs">
                <span className="font-medium">{t("common.searchTips.combine")}:</span>{" "}
                <code className="bg-muted px-1 rounded">title:dark tag:action</code>
              </p>
            </div>
          </div>
        )}

        {showTagSuggestions && (
          <div className={`${dropdown} p-3 flex flex-wrap gap-2`}>
            {tagSuggestions.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => applyTag(tag.name)}
                className="rounded-full hover:opacity-80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <TagChip name={tag.name} color={tag.color} />
              </button>
            ))}
          </div>
        )}

        {showResults && !showTagSuggestions && results.length > 0 && (
          <div className={`${dropdown} max-h-96 overflow-y-auto py-2`}>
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
              className="w-full px-4 py-3 text-sm text-primary hover:bg-accent border-t border-border font-medium text-center"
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
  const tags = (bluray.tags ?? [])
    .map((id) => allTags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined)
    .slice(0, 3);
  const genres = getLocalizedTextArray(bluray.genre, locale).slice(0, 2);
  const chip = "px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary";

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3 hover:bg-accent flex items-center gap-3 transition-colors text-left"
    >
      {bluray.cover_image_url ? (
        <Image src={bluray.cover_image_url} alt={title} width={40} height={56} className="object-cover rounded" />
      ) : (
        <div className="w-10 h-14 bg-muted rounded flex items-center justify-center">
          {bluray.type === "movie" ? (
            <Film className="w-5 h-5 text-muted-foreground" />
          ) : (
            <Tv className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-foreground truncate">{title}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="capitalize">{bluray.type}</span>
          {bluray.release_year && (
            <>
              <span>•</span>
              <span>{bluray.release_year}</span>
            </>
          )}
          {bluray.director && (
            <>
              <span>•</span>
              <span className="truncate">{bluray.director}</span>
            </>
          )}
        </div>
        {(tags.length > 0 || genres.length > 0) && (
          <div className="flex items-center gap-1 mt-1 flex-wrap">
            {tags.map((tag) => (
              <span key={tag.id} className={chip}>
                {tag.name}
              </span>
            ))}
            {genres.map((genre) => (
              <span key={genre} className={chip}>
                {genre}
              </span>
            ))}
          </div>
        )}
      </div>
    </button>
  );
}
