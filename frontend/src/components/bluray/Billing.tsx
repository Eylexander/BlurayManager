export interface Credit {
  /** Small words before the name, e.g. "directed by"; none continues the previous credit */
  lead?: string;
  value: string | number;
  /** Makes the name a button, e.g. to search for it */
  onClick?: () => void;
  hint?: string;
}

/** Facts about a title, set like the credit block at the foot of a film poster. */
export default function Billing({ credits, className = "" }: { credits: Credit[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 font-condensed leading-tight ${className}`}>
      {credits.map(({ lead, value, onClick, hint }) => (
        <li key={`${lead ?? ""}${value}`} className="text-2xl sm:text-[1.75rem] font-bold">
          {lead && <span className="mr-1.5 text-lg sm:text-xl font-medium text-muted-foreground">{lead}</span>}
          {onClick ? (
            <button
              type="button"
              onClick={onClick}
              title={hint}
              className="text-left underline decoration-2 decoration-primary/35 underline-offset-4 hover:decoration-primary hover:text-primary transition-colors"
            >
              {value}
            </button>
          ) : (
            value
          )}
        </li>
      ))}
    </ul>
  );
}
