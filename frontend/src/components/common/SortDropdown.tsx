import { ArrowUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type SortOption = 'recent' | 'name' | 'release_date' | 'rating';

type SortDropdownProps = {
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
};

/** A native select, so phones open their own picker. */
export default function SortDropdown({ sortBy, setSortBy }: SortDropdownProps) {
  const t = useTranslations();

  return (
    <label className="relative inline-flex items-center h-11 sm:h-10 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent focus-within:outline-2 focus-within:outline-ring">
      <ArrowUpDown className="absolute left-3 w-4 h-4 pointer-events-none" />
      <span className="sr-only">{t('filter.sortBy')}</span>
      <select
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value as SortOption)}
        className="h-full pl-9 pr-3 appearance-none bg-transparent text-foreground outline-hidden cursor-pointer field-sizing-content [&>option]:bg-card"
      >
        <option value="recent">{t('filter.recentlyAdded')}</option>
        <option value="name">{t('filter.name')}</option>
        <option value="release_date">{t('filter.releaseDate')}</option>
        <option value="rating">{t('filter.rating')}</option>
      </select>
    </label>
  );
}
