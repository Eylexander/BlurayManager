'use client';

import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';

export interface SeasonOption {
  number: number;
  episode_count: number;
  year?: number;
}

interface SeasonGridProps {
  seasons: SeasonOption[];
  isSelected: (seasonNumber: number) => boolean;
  onToggle: (seasonNumber: number) => void;
  /** Season detected from a barcode scan, highlighted with a badge */
  detectedSeason?: number | null;
  className?: string;
}

/** Toggleable season cards, shared by the add flow and the season editor. */
export default function SeasonGrid({ seasons, isSelected, onToggle, detectedSeason, className = '' }: SeasonGridProps) {
  const t = useTranslations();

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 ${className}`}>
      {seasons.map((season) => {
        const selected = isSelected(season.number);
        const detected = season.number === detectedSeason;
        return (
          <button
            key={season.number}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggle(season.number)}
            className={`relative p-3 sm:p-4 rounded-lg border-2 text-left transition-colors duration-150 ${
              selected ? 'border-primary bg-primary/10' : 'border-transparent bg-secondary hover:bg-accent'
            }`}
          >
            <span
              className={`absolute top-2.5 right-2.5 grid place-items-center w-5 h-5 rounded-full border transition-colors ${
                selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card'
              }`}
            >
              {selected && <Check className="w-3 h-3" strokeWidth={3} />}
            </span>

            <div className={`pr-6 font-display text-2xl`}>
              {t('details.season')} {season.number}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {season.episode_count} {t('details.episodes')}
            </div>
            {season.year ? (
              <div className="text-sm text-muted-foreground">
                {season.year}
              </div>
            ) : null}
            {detected && (
              <span className="mt-1 block text-sm font-semibold text-primary">
                {t('barcode.detected')}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
