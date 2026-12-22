"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/common";
import { ROUTES } from "@/hooks/useRouteProtection";
import { getTitle } from "@/lib/bluray-utils";
import { sizedImage } from "@/lib/image-loader";
import type { Bluray } from "@/types/bluray";
import { caseStyle, Cover, Spine } from "./Case";

/**
 * Cases this close to the middle stand in 3D, the others are drawn as flat
 * spines. The window moves in blocks, so most steps of a swipe change nothing.
 */
const SOLID_RANGE = 9;
const SOLID_BLOCK = 4;
/** Sharp covers load this far around the case the shelf comes to rest on. */
const COVER_RANGE = 2;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface SlotProps {
  bluray: Bluray;
  title: string;
  index: number;
  middle: number;
  side: "before" | "active" | "after";
  solid: boolean;
  sharp: boolean;
  onPick: (e: MouseEvent, index: number) => void;
}

const Slot = memo(function Slot({ bluray, title, index, middle, side, solid, sharp, onPick }: SlotProps) {
  return (
    <li
      data-side={side}
      data-flat={solid ? undefined : ""}
      className="shelf-slot"
      style={{ ...caseStyle(bluray), "--from-middle": Math.min(Math.abs(index - middle), 18) } as CSSProperties}
    >
      <Link
        href={ROUTES.DASHBOARD.BLURAYS.DETAIL.replace("[id]", bluray.id)}
        prefetch={false}
        draggable={false}
        aria-label={title}
        tabIndex={side === "active" ? 0 : -1}
        onClick={(e) => onPick(e, index)}
        className="case"
      >
        <span className="case-cover">
          {solid && (
            <>
              {/* Already loaded for the spine; stands in until the cover arrives */}
              {bluray.cover_image_url && (
                <Image
                  src={sizedImage(bluray.cover_image_url, 92)}
                  alt=""
                  fill
                  unoptimized
                  draggable={false}
                  className="object-cover"
                />
              )}
              {(sharp || !bluray.cover_image_url) && (
                <Cover src={bluray.cover_image_url} title={title} sizes="(max-width: 640px) 114px, 240px" eager />
              )}
            </>
          )}
        </span>
        <Spine bluray={bluray} title={title} className="case-spine" />
      </Link>
    </li>
  );
});

/** The picture of a title spread behind the shelf, as if projected on the wall. */
function Projection({ bluray }: { bluray?: Bluray }) {
  const src = bluray?.backdrop_url || bluray?.cover_image_url;
  // The previous picture stays underneath while the next one fades in
  const [pictures, setPictures] = useState<string[]>(src ? [src] : []);
  if (src && src !== pictures[pictures.length - 1]) {
    setPictures([...pictures.filter((p) => p !== src).slice(-1), src]);
  }

  return (
    <div
      aria-hidden
      className="absolute inset-0 overflow-hidden pointer-events-none opacity-45 dark:opacity-55 mask-b-from-20% mask-b-to-100%"
    >
      {pictures.map((picture) => (
        <Image
          key={picture}
          src={sizedImage(picture, 342)}
          alt=""
          fill
          unoptimized
          className="object-cover scale-110 blur-xl saturate-200 animate-[fade-in_0.8s_ease-out]"
        />
      ))}
    </div>
  );
}

interface ShelfProps {
  items: Bluray[];
  /** Which case faces out first */
  initialActive: number;
  /** Plays the entrance; off when coming back to the page */
  arrive: boolean;
  onActiveChange?: (index: number) => void;
}

/**
 * Cases standing on a shelf. Swiping brings one after the other round to face
 * you; choosing a spine pulls that case out, choosing the open case opens it.
 */
export default function Shelf({ items, initialActive, arrive, onActiveChange }: ShelfProps) {
  const t = useTranslations();
  const locale = useLocale() as "en-US" | "fr-FR";
  const shelfRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(initialActive);
  const activeRef = useRef(initialActive);
  // Middle of every slot along the scroller, so scrolling never reads layout
  const centers = useRef<number[]>([]);
  const spin = useRef(0);
  // Where the shelf last came to rest. Pictures follow this rather than
  // `active`, so riffling past thirty titles doesn't download them all.
  const [settled, setSettled] = useState(initialActive);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(active), 160);
    return () => clearTimeout(timer);
  }, [active]);

  const scrollLeftFor = useCallback((index: number) => {
    const shelf = shelfRef.current;
    return shelf ? centers.current[index] - shelf.clientWidth / 2 : 0;
  }, []);

  // Measure, and keep the same case in the middle when the width changes
  useLayoutEffect(() => {
    const shelf = shelfRef.current;
    if (!shelf) return;
    const measure = () => {
      centers.current = Array.from(shelf.children, (slot) => {
        const el = slot as HTMLElement;
        return el.offsetLeft + el.offsetWidth / 2;
      });
      shelf.scrollLeft = scrollLeftFor(activeRef.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shelf);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(spin.current);
    };
  }, [items, scrollLeftFor]);

  const activate = (index: number) => {
    if (index === activeRef.current) return;
    activeRef.current = index;
    setActive(index);
    onActiveChange?.(index);
  };

  const handleScroll = () => {
    const shelf = shelfRef.current;
    if (!shelf) return;
    const middle = shelf.scrollLeft + shelf.clientWidth / 2;
    let nearest = 0;
    centers.current.forEach((center, i) => {
      if (Math.abs(center - middle) < Math.abs(centers.current[nearest] - middle)) nearest = i;
    });
    activate(nearest);
  };

  // Riffles through the shelf and slows down on the chosen case
  const spinTo = useCallback(
    (index: number, duration: number) => {
      const shelf = shelfRef.current;
      if (!shelf) return;
      cancelAnimationFrame(spin.current);
      const from = shelf.scrollLeft;
      const to = scrollLeftFor(index);
      if (prefersReducedMotion()) {
        shelf.scrollLeft = to;
        return;
      }
      // Snapping would fight every step of the way
      shelf.style.scrollSnapType = "none";
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min((now - start) / duration, 1);
        shelf.scrollLeft = from + (to - from) * (1 - Math.pow(1 - p, 4));
        if (p < 1) spin.current = requestAnimationFrame(step);
        else shelf.style.scrollSnapType = "";
      };
      spin.current = requestAnimationFrame(step);
    },
    [scrollLeftFor],
  );

  const stopSpin = () => {
    cancelAnimationFrame(spin.current);
    if (shelfRef.current) shelfRef.current.style.scrollSnapType = "";
  };

  const handlePick = useCallback(
    (e: MouseEvent, index: number) => {
      const newTab = e.metaKey || e.ctrlKey || e.shiftKey;
      if (index === activeRef.current || newTab) return;
      e.preventDefault();
      spinTo(index, 450);
    },
    [spinTo],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = Math.min(Math.max(activeRef.current + step, 0), items.length - 1);
    spinTo(next, 250);
    shelfRef.current?.children[next].querySelector("a")?.focus({ preventScroll: true });
  };

  const surprise = () => {
    // Far enough away that the shelf visibly goes looking for it
    const far = items.map((_, i) => i).filter((i) => Math.abs(i - activeRef.current) > Math.min(6, items.length / 4));
    if (far.length > 0) spinTo(far[Math.floor(Math.random() * far.length)], 1800);
  };

  const solidMiddle = Math.round(active / SOLID_BLOCK) * SOLID_BLOCK;
  const current = items[active] ?? items[0];
  const facts = [current.release_year, current.director].filter(Boolean).join(", ");

  return (
    <section
      aria-label={t("shelf.label")}
      className="relative -mx-4 sm:-mx-6 lg:-mx-10 [--case-h:clamp(13rem,38svh,17rem)] sm:[--case-h:19rem] lg:[--case-h:clamp(17rem,42svh,23rem)]"
    >
      <Projection bluray={items[settled]} />

      <div className="relative">
        {/* The board the cases stand on */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3 bg-foreground/15" />
        <ul
          ref={shelfRef}
          onScroll={handleScroll}
          onPointerDown={stopSpin}
          onWheel={stopSpin}
          onKeyDown={handleKeyDown}
          className={`shelf hide-scrollbar relative pb-3! ${arrive ? "shelf-arrive" : ""}`}
        >
          {items.map((bluray, i) => (
            <Slot
              key={bluray.id}
              bluray={bluray}
              title={getTitle(bluray, locale)}
              index={i}
              middle={initialActive}
              side={i < active ? "before" : i > active ? "after" : "active"}
              solid={Math.abs(i - solidMiddle) <= SOLID_RANGE}
              sharp={Math.abs(i - settled) <= COVER_RANGE}
              onPick={handlePick}
            />
          ))}
        </ul>
      </div>

      <div className="relative px-4 pt-8 pb-2 flex flex-col items-center text-center">
        <p className="w-full font-display text-4xl sm:text-5xl leading-[1.1]! truncate">{getTitle(current, locale)}</p>
        <p className="w-full mt-1 min-h-6 text-muted-foreground truncate">{facts}</p>
        {items.length > 4 && (
          <Button variant="secondary" inline onClick={surprise} icon={<Shuffle />} className="mt-4">
            {t("shelf.surprise")}
          </Button>
        )}
      </div>
    </section>
  );
}

/** Blank cases, while the collection loads. */
export function ShelfSkeleton() {
  return (
    <div
      aria-hidden
      className="relative -mx-4 sm:-mx-6 lg:-mx-10 [--case-h:clamp(13rem,38svh,17rem)] sm:[--case-h:19rem] lg:[--case-h:clamp(17rem,42svh,23rem)]"
    >
      <div className="relative flex justify-center gap-[6px] pt-14 pb-3 overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-3 bg-foreground/15" />
        {Array.from({ length: 60 }, (_, i) => (
          <div key={i} className="relative flex-none w-[30px] h-(--case-h) rounded-case bg-muted border-t-18 border-brand/25" />
        ))}
      </div>
      <div className="h-[10.5rem] sm:h-[11.25rem]" />
    </div>
  );
}
