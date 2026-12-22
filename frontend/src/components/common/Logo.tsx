/** The mark: a ball and its ring-shaped shadow. Takes the text colour. */
export const LogoMark = ({ className = '' }: { className?: string }) => (
  <svg viewBox="100 48 432 476" fill="currentColor" aria-hidden className={className}>
    <path
      fillRule="evenodd"
      d="M295 55a168 168 0 1 0 0 336 168 168 0 1 0 0-336ZM221.5 222c7 60 38 98 95 92-59 28-116 17-95-92Z"
    />
    <path
      fillRule="evenodd"
      d="M174 364c25 22 53 35 84 40l-19 25c25-4 54-6 82-6 115 0 203 21 203 47s-88 46-208 46c-124 0-208-20-208-43 0-3 1-5 2-7 20-38 41-71 64-102Zm142 91c-56 0-100 7-100 15s44 15 100 15 99-7 99-15-43-15-99-15Z"
    />
  </svg>
);

/** Mark and name on one line, in the slanted heavy type of the printed logo. */
export const Wordmark = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex items-center gap-2 whitespace-nowrap mt-2 ${className}`}>
    <LogoMark className="h-[1.35em] w-auto" />
    <span className="font-display font-black italic leading-none">Bluray Manager</span>
  </span>
);
