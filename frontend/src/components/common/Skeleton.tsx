/** Placeholder block with a moving sheen, sized by className. */
export const Skeleton = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <div
    aria-hidden
    style={style}
    className={`rounded-md bg-muted bg-size-[200%_100%] bg-[linear-gradient(90deg,transparent_25%,hsl(var(--foreground)/0.06)_50%,transparent_75%)] animate-shimmer ${className}`}
  />
);

/** Mirrors BlurayCard: the cover, then its caption. */
export const BlurayCardSkeleton = () => (
  <div>
    <Skeleton className="aspect-2/3 w-full rounded-case" />
    <Skeleton className="mt-2 h-4 w-4/5" />
    <Skeleton className="mt-1.5 h-3 w-1/3" />
  </div>
);

/** Mirrors BlurayListItem: a case lying flat. */
export const BluraySpineSkeleton = () => <Skeleton className="h-14 w-full rounded-case" />;

/** Mirrors the add page's results: cover then text lines. */
export const BlurayRowSkeleton = () => (
  <div className="card flex gap-4 p-3">
    <Skeleton className="w-14 h-[5.25rem] sm:w-16 sm:h-24 shrink-0 rounded-case" />
    <div className="flex-1 flex flex-col justify-center gap-2">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/4" />
      <Skeleton className="h-3 w-full max-w-md" />
    </div>
  </div>
);
