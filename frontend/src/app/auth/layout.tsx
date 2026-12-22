import { LogoMark } from '@/components/common/Logo';

// Widths of the blank cases, in pixels; the wide ones are box sets
const CASES = [30, 30, 44, 30, 30, 30, 58, 30, 30, 36, 30, 30, 30, 50, 30, 30, 30, 30, 40, 30];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col lg:grid lg:grid-cols-[1.2fr_1fr] bg-background">
      {/* The printed logo over a shelf still waiting for its covers. Plain
          CSS: there is nothing to download before signing in. */}
      <div className="relative flex flex-col justify-between gap-6 lg:gap-12 overflow-hidden bg-brand text-white pt-[calc(env(safe-area-inset-top)+1.75rem)] lg:pt-14">
        <p className="px-6 lg:px-14 flex items-end gap-3 lg:gap-6">
          <span className="font-display font-black italic text-6xl sm:text-7xl lg:text-[clamp(6rem,11vw,12rem)] leading-[0.82]!">
            Bluray
            <br />
            Manager
          </span>
          <LogoMark className="self-start h-14 sm:h-16 lg:h-[clamp(5rem,9.5vw,10rem)] w-auto shrink-0" />
        </p>
        <div aria-hidden className="flex items-end gap-[3px] pl-6 lg:pl-14 border-b-12 border-white/20">
          {CASES.map((width, i) => (
            <span
              key={i}
              style={{ width }}
              className={`shrink-0 h-20 lg:h-[34vh] rounded-t-case border-t-10 lg:border-t-18 border-white/40 ${
                i % 5 === 1 ? 'bg-white/25' : i % 3 === 0 ? 'bg-white/15' : 'bg-white/20'
              } ${i === 9 ? 'ml-4 lg:ml-12 origin-bottom-left -rotate-10' : ''}`}
            />
          ))}
        </div>
      </div>

      <main className="flex-1 flex justify-center lg:items-center px-6 py-8 lg:py-14">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
