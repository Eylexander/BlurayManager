import { useTranslations } from "next-intl";
import { Calendar, Edit, Euro, Plus, Tag as TagIcon } from "lucide-react";
import { IconButton, TagChip } from "@/components/common";
import type { Bluray } from "@/types/bluray";
import type { Tag } from "@/types/tag";
import { formatPurchaseDate, isValidPurchaseDate } from "@/lib/bluray-utils";

interface DetailSidebarProps {
  bluray: Bluray;
  allTags: Tag[];
  canModify: boolean;
  onEditPurchase: () => void;
  onEditTags: () => void;
  onSearch: (query: string) => void;
}

/** Purchase info (for editors) and the bluray's tags. */
export default function DetailSidebar({
  bluray,
  allTags,
  canModify,
  onEditPurchase,
  onEditTags,
  onSearch,
}: DetailSidebarProps) {
  const t = useTranslations();
  const tags = (bluray.tags ?? [])
    .map((id) => allTags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined);

  return (
    <div className="space-y-4 sm:space-y-6">
      {canModify && (
        <div className="card rounded-xl p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-muted rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none"></div>

          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Euro className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
              {t("details.libraryInfo")}
            </h3>
            <IconButton label={t("details.editPurchaseInfo")} onClick={onEditPurchase} className="-mr-2">
              <Edit />
            </IconButton>
          </div>

          <div className="space-y-5">
            <div className="flex items-center justify-between group">
              <span className="text-muted-foreground text-sm flex items-center gap-2">
                <Euro className="w-4 h-4 opacity-50" />
                {t("details.purchasePrice")}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-lg">
                {bluray.purchase_price > 0 ? `€${bluray.purchase_price.toFixed(2)}` : "-"}
              </span>
            </div>
            <div className="flex items-center justify-between group">
              <span className="text-muted-foreground text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 opacity-50" />
                {t("details.purchaseDate")}
              </span>
              <span className="text-foreground font-medium">
                {isValidPurchaseDate(bluray.purchase_date) ? formatPurchaseDate(bluray.purchase_date) : "-"}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="card rounded-xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <TagIcon className="w-4 h-4 text-primary" />
            {t("details.tags")}
          </h3>
          {canModify && (
            <IconButton label={t("add.editTags")} onClick={onEditTags} className="-mr-2">
              <Plus />
            </IconButton>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {tags.length > 0 ? (
            tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => onSearch(`tag:${tag.name}`)}
                className="rounded-full transition-transform hover:scale-105 active:scale-95"
                title={t("details.searchForTag", { tag: tag.name })}
              >
                <TagChip name={tag.name} color={tag.color} />
              </button>
            ))
          ) : (
            <p className="text-muted-foreground text-sm italic py-2">{t("details.noTags")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
