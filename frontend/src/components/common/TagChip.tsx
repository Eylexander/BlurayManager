export const TAG_COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B',
  '#8B5CF6', '#EC4899', '#6366F1', '#14B8A6',
];

/**
 * Tag label, shared wherever a tag is displayed. The user's colour fills the
 * edge while the name stays in ink, so any colour is readable in both themes.
 */
export function TagChip({ name, color, className = '' }: { name: string; color?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 h-8 pr-3 overflow-hidden rounded-md bg-secondary text-sm font-medium text-secondary-foreground ${className}`}
    >
      <span aria-hidden className="self-stretch w-1.5" style={{ backgroundColor: color || TAG_COLORS[0] }} />
      {name}
    </span>
  );
}
