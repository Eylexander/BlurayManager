"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MoreVertical, Star } from "lucide-react";
import { Bluray } from "@/types/bluray";
import { useBlurayTools } from "@/hooks/useBlurayTools";
import { sizedImage } from "@/lib/image-loader";

/**
 * The cover is stretched over the whole row, so it needs far more pixels than a
 * thumbnail. Capped at w780 whatever the screen density: w1280 looks the same
 * here and weighs up to 1 MB per row.
 */
const coverLoader = ({ src, width }: { src: string; width: number }) => sizedImage(src, Math.min(width, 780));

interface BlurayListItemProps {
  bluray: Bluray;
  onUpdate?: () => void;
}

/** A title as a case lying flat, spine towards you. Rows stack into a pile. */
export default function BlurayListItem({ bluray, onUpdate }: BlurayListItemProps) {
  const t = useTranslations();
  const { currentBluray, title, canModify, detailHref, openMenu, overlays } = useBlurayTools(bluray, onUpdate);
  const seasons = currentBluray.seasons?.length ?? 0;
  const facts = [
    currentBluray.release_year,
    currentBluray.type === "series" && seasons > 0 ? t("shelf.seasons", { count: seasons }) : currentBluray.director,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <li onContextMenu={openMenu} className="relative group [content-visibility:auto] [contain-intrinsic-size:auto_3.5rem]">
      <Link
        href={detailHref}
        prefetch={false}
        className={`relative flex items-center gap-4 h-14 pl-8 overflow-hidden rounded-case bg-brand text-white focus-visible:-outline-offset-2 focus-visible:outline-white ${canModify ? "pr-12" : "pr-4"}`}
      >
        {currentBluray.cover_image_url && (
          <Image
            src={currentBluray.cover_image_url}
            alt=""
            width={185}
            height={278}
            loader={coverLoader}
            sizes="(max-width: 640px) 160px, 780px"
            loading="lazy"
            className="absolute inset-y-0 left-4 w-[calc(100%-1rem)] h-full object-cover brightness-[0.45] saturate-125 transition-[filter] group-hover:brightness-[0.6]"
          />
        )}
        <span className="relative min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
          <span className="block font-display font-bold text-[1.625rem] leading-none! truncate">{title}</span>
          <span className="block text-[0.8125rem] sm:text-sm leading-tight text-white/85 truncate sm:shrink-0 sm:max-w-[45%]">{facts}</span>
        </span>
        {currentBluray.rating > 0 && (
          <span className="relative flex items-center gap-1 text-sm font-semibold tabular-nums">
            <Star className="w-3.5 h-3.5 fill-current" />
            {currentBluray.rating.toFixed(1)}
          </span>
        )}
      </Link>

      {canModify && (
        <button
          onClick={(e) => openMenu(e, -100)}
          aria-label={`${t("common.moreOptions")}, ${title}`}
          className="absolute right-0 inset-y-0 grid place-items-center w-11 text-white/85 hover:text-white focus-visible:-outline-offset-2 focus-visible:outline-white"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      )}

      {overlays}
    </li>
  );
}
