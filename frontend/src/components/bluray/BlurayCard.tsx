"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { MoreVertical } from "lucide-react";
import { Bluray } from "@/types/bluray";
import { useBlurayTools } from "@/hooks/useBlurayTools";
import { Cover } from "./Case";

interface BlurayCardProps {
  bluray: Bluray;
  onUpdate?: () => void;
}

/** A title as its cover, with a two-line caption. */
export default function BlurayCard({ bluray, onUpdate }: BlurayCardProps) {
  const t = useTranslations();
  const { currentBluray, title, canModify, detailHref, openMenu, overlays } = useBlurayTools(bluray, onUpdate);
  const seasons = currentBluray.seasons?.length ?? 0;

  return (
    // Cards far off screen are skipped by the browser until they get close
    <li onContextMenu={openMenu} className="relative group [content-visibility:auto] [contain-intrinsic-size:auto_15rem]">
      <Link href={detailHref} prefetch={false} className="block outline-hidden">
        <div className="relative aspect-2/3 overflow-hidden rounded-case bg-muted transition-opacity active:opacity-80 after:absolute after:inset-0 after:rounded-case after:border-3 after:border-transparent group-hover:after:border-primary in-[a:focus-visible]:after:border-primary!">
          {/* Slightly under the real width: phones have 3x screens, and the
              next size up weighs twice as much for no visible gain */}
          <Cover
            src={currentBluray.cover_image_url}
            title={title}
            alt={title}
            sizes="(max-width: 640px) 26vw, 230px"
          />
        </div>
        <div className="pt-2">
          <h3 className={`text-sm font-semibold leading-tight text-foreground line-clamp-2 sm:line-clamp-1 ${canModify ? "pr-5" : ""}`}>
            {title}
          </h3>
          <p className="mt-0.5 text-[0.8125rem] leading-tight text-muted-foreground truncate tabular-nums">
            {[currentBluray.release_year, currentBluray.type === "series" && seasons > 0 && t("shelf.seasons", { count: seasons })]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      </Link>

      {canModify && (
        // As tall as the cover, to hang the button right under it
        <div className="absolute inset-x-0 top-0 aspect-2/3 pointer-events-none">
          <button
            onClick={(e) => openMenu(e, -100)}
            aria-label={`${t("common.moreOptions")}, ${title}`}
            className="absolute top-full right-0 flex justify-end pt-2 w-10 h-11 rounded-md pointer-events-auto text-muted-foreground hover:text-foreground lg:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <MoreVertical className="w-4 h-4 -mr-1" />
          </button>
        </div>
      )}

      {overlays}
    </li>
  );
}
