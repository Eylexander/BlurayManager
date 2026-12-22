import { ReactNode } from "react";
import { Skeleton } from "@/components/common";

export type Datum = { name: string; value: number; search?: string };

// Movies and series: the ink and a pale tint of it, told apart by lightness
// so the pair survives any colour blindness. Each part is also labelled.
const SPLIT_COLORS = ["bg-primary", "bg-primary/30"];

const TOP_N = 8;

export const toSortedData = (distribution?: Record<string, number>): Datum[] =>
  Object.entries(distribution || {})
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, TOP_N);

export const percent = (value: number, total: number) =>
  total > 0 ? Math.round((value / total) * 100) : 0;

/** Titled section of the page. */
export const Panel = ({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) => (
  <section className={`min-w-0 ${className}`}>
    <header className="mb-4">
      <h2 className="font-display text-4xl">{title}</h2>
      {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
    </header>
    {children}
  </section>
);

/**
 * Horizontal bars drawn as cases lying in a pile, each as long as its count.
 * The name sits on the bar and the exact count beside it, so nothing depends
 * on hover.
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
  if (data.length === 0) return <p className="text-muted-foreground">{emptyLabel}</p>;

  const max = data[0].value;

  return (
    <ul className="space-y-[3px]">
      {data.map((d, index) => (
        <li key={d.name}>
          <button
            type="button"
            onClick={() => onSelect(d.name)}
            title={selectLabel(d.name)}
            className="group flex items-center gap-4 w-full text-left"
          >
            <span className="relative flex-1 min-w-0 h-11 flex items-center">
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded-case bg-primary/20 border-l-10 border-primary origin-left motion-safe:animate-grow-x group-hover:bg-primary/35 transition-colors"
                style={{
                  width: `${Math.max((d.value / max) * 100, 3)}%`,
                  animationDelay: `${index * 40}ms`,
                }}
              />
              <span className="relative pl-6 pr-2 font-display text-2xl font-bold leading-none! truncate">{d.name}</span>
            </span>
            <span className="shrink-0 w-20 text-right tabular-nums">
              <span className="font-semibold">{d.value}</span>
              <span className="ml-2 text-sm text-muted-foreground">{percent(d.value, total)}%</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
};

/** One full-width bar split into parts, with the numbers above it. */
export const SplitBar = ({ data, onSelect }: { data: Datum[]; onSelect: (d: Datum) => void }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div>
      <div className="flex flex-wrap gap-x-10 gap-y-2 mb-4">
        {data.map((d, index) => (
          <button type="button" key={d.name} onClick={() => onSelect(d)} className="group flex items-center gap-2 min-h-11 text-lg">
            <span aria-hidden className={`w-4 h-4 rounded-case shrink-0 ${SPLIT_COLORS[index]}`} />
            <span className="font-semibold tabular-nums">{d.value}</span>
            <span className="text-muted-foreground group-hover:text-foreground transition-colors">{d.name}</span>
          </button>
        ))}
      </div>
      <div aria-hidden className="flex gap-[3px] h-14">
        {data.map((d, index) =>
          d.value > 0 ? (
            <div
              key={d.name}
              className={`h-full rounded-case origin-left motion-safe:animate-grow-x ${SPLIT_COLORS[index]}`}
              style={{ width: `${(d.value / total) * 100}%` }}
            />
          ) : null,
        )}
      </div>
    </div>
  );
};

/** A figure with what it means next to it. */
export const Fact = ({ label, value, caption }: { label: string; value: ReactNode; caption?: string }) => (
  <div>
    <dt className="text-muted-foreground">{label}</dt>
    <dd>
      <span className="block mt-1 font-display text-5xl sm:text-6xl tabular-nums">{value}</span>
      {caption && <span className="block mt-2 text-sm text-muted-foreground">{caption}</span>}
    </dd>
  </div>
);

/** Mirrors the page layout while the statistics load. */
export function StatisticsSkeleton() {
  return (
    <div className="max-w-6xl mx-auto pt-2 space-y-16" aria-busy>
      <div>
        <Skeleton className="h-20 sm:h-32 w-72 max-w-full" />
        <Skeleton className="mt-10 h-14 w-full rounded-case" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
        {[0, 1].map((panel) => (
          <div key={panel} className="space-y-[3px]">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-11 rounded-case" style={{ width: `${95 - i * 9}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
