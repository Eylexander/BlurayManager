/**
 * A row of spines, each pulled out in turn. Centered in the viewport by
 * default; `inline` centers it in its container instead.
 */
export const Loader = ({ inline = false }: { inline?: boolean }) => (
  <div
    role="status"
    aria-label="Loading"
    className={`flex items-center justify-center gap-[3px] animate-fade-in ${inline ? 'py-16' : 'min-h-[60vh]'}`}
  >
    {[0, 1, 2, 3, 4].map((i) => (
      <span
        key={i}
        style={{ '--i': i } as React.CSSProperties}
        className="loader-spine w-2 h-10 rounded-[2px] bg-primary"
      />
    ))}
  </div>
);
