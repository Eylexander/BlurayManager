import { ReactNode } from "react";
import { Skeleton } from "@/components/common";

export type Datum = { name: string; value: number; search?: string };

// Two-slot categorical pair for the movies/seasons split, validated for CVD
// separation and 3:1 contrast on the card surface in both themes.
export const SPLIT_COLORS = ["bg-primary", "bg-[#eb6834] dark:bg-[#d95926]"];

export const TOP_N = 8;

export const toSortedData = (distribution?: Record<string, number>): Datum[] =>
  Object.entries(distribution || {})
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, TOP_N);

export const percent = (value: number, total: number) =>
  total > 0 ? Math.round((value / total) * 100) : 0;

/** Card with a small uppercase label, shared by every section of the page. */
export const Panel = ({
  icon,
  title,
  subtitle,
  children,
  className = "",
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) => (
  <section className={`card p-4 sm:p-6 flex flex-col min-w-0 ${className}`}>
    <header className="mb-5">
      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground [&_svg]:w-4 [&_svg]:h-4 [&_svg]:text-primary">
        {icon}
        {title}
      </h3>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </header>
    {children}
  </section>
);

/**
 * Horizontal bars as plain HTML: names truncate instead of colliding, and the
 * exact count is always visible, so nothing depends on hover.
 */
export const BarList = ({
  data,
  total,
  emptyLabel,
  onSelect,
  selectLabel,
}: {
  data: Datum[];
  total: number;
  emptyLabel: string;
  /** Called with a bar's name; makes every bar a button */
  onSelect: (name: string) => void;
  selectLabel: (name: string) => string;
}) => {
  if (data.length === 0) {
    return (
      <p className="flex-1 grid place-items-center py-8 text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  const max = data[0].value;

  return (
    <ul className="space-y-1">
      {data.map((d, index) => (
        <li key={d.name}>
          <button
            type="button"
            onClick={() => onSelect(d.name)}
            title={selectLabel(d.name)}
            className="group w-full text-left rounded-md px-2 py-1.5 -mx-2 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40 transition-colors"
          >
            <div className="flex items-baseline justify-between gap-3 mb-1.5 text-sm">
              <span className="font-medium text-foreground truncate group-hover:text-primary transition-colors">{d.name}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                <span className="font-semibold text-foreground">{d.value}</span>
                <span className="ml-1.5 text-xs">{percent(d.value, total)}%</span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary origin-left motion-safe:animate-grow-x"
                style={{
                  width: `${Math.max((d.value / max) * 100, 2)}%`,
                  animationDelay: `${index * 40}ms`,
                }}
              />
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
};

/** Single 100% bar split into segments, with a legend carrying the numbers. */
export const SplitBar = ({ data, onSelect }: { data: Datum[]; onSelect: (d: Datum) => void }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        {data.map((d, index) => (
          <button
            type="button"
            key={d.name}
            onClick={() => onSelect(d)}
            className="group min-w-0 text-left rounded-md p-2 -m-2 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${SPLIT_COLORS[index]}`} />
              <span className="truncate">{d.name}</span>
            </div>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums">
              {percent(d.value, total)}
              <span className="text-base font-semibold text-muted-foreground">%</span>
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">{d.value}</p>
          </button>
        ))}
      </div>

      <div className="flex gap-0.5 h-3 rounded-full overflow-hidden bg-muted">
        {total > 0 &&
          data.map((d, index) =>
            d.value > 0 ? (
              <div
                key={d.name}
                className={`h-full rounded-sm origin-left motion-safe:animate-grow-x ${SPLIT_COLORS[index]}`}
                style={{ width: `${(d.value / total) * 100}%` }}
              />
            ) : null,
          )}
      </div>
    </div>
  );
};

/** Compact metric card: icon chip, label, big value and a caption. */
export const MetricCard = ({
  icon,
  label,
  value,
  caption,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  caption: string;
}) => (
  <div className="card p-4 sm:p-6 flex flex-col justify-between gap-4">
    <div className="flex items-center gap-3">
      <div className="grid place-items-center w-9 h-9 rounded-lg bg-primary/10 text-primary [&_svg]:w-5 [&_svg]:h-5">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-muted-foreground">{label}</h4>
    </div>
    <div>
      <p className="text-3xl font-bold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{caption}</p>
    </div>
  </div>
);

/** Mirrors the page layout while the statistics load. */
export function StatisticsSkeleton() {
  const panel = (rows: number, className = "") => (
    <div className={`card p-4 sm:p-6 space-y-4 ${className}`}>
      <Skeleton className="h-3 w-32" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3" style={{ width: `${70 - i * 8}%` }} />
          <Skeleton className="h-2 rounded-full" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 pb-12" aria-busy>
      <div className="flex items-center gap-4 mb-6 sm:mb-8">
        <Skeleton className="w-12 h-12 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72 max-w-[60vw]" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 sm:h-28 rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {panel(6)}
        {panel(6)}
        {panel(2)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
