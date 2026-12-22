import { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Buttons aligned to the right on wide screens */
  actions?: ReactNode;
}

/** Title block shared by the dashboard pages. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 mb-6 sm:mb-8">
      <div className="min-w-0">
        <h1 className="font-display text-5xl sm:text-6xl text-foreground">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 sm:gap-3 shrink-0">{actions}</div>}
    </header>
  );
}
