import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { IconButton, TagChip } from "@/components/common";
import type { Bluray } from "@/types/bluray";
import type { Tag } from "@/types/tag";
import { formatPurchaseDate, isValidPurchaseDate } from "@/lib/bluray-utils";

interface OwnerNotesProps {
  bluray: Bluray;
  allTags: Tag[];
  canModify: boolean;
  onEditPurchase: () => void;
  onEditTags: () => void;
  onSearch: (query: string) => void;
}

/** Purchase info (for editors) and the bluray's tags. */
export default function OwnerNotes({
  bluray,
  allTags,
  canModify,
  onEditPurchase,
  onEditTags,
  onSearch,
}: OwnerNotesProps) {
  const t = useTranslations();
  const tags = (bluray.tags ?? [])
    .map((id) => allTags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined);

  const purchase = [
    [t("details.purchasePrice"), bluray.purchase_price > 0 ? `€${bluray.purchase_price.toFixed(2)}` : "-"],
    [
      t("details.purchaseDate"),
      isValidPurchaseDate(bluray.purchase_date) ? formatPurchaseDate(bluray.purchase_date) : "-",
    ],
  ];

  return (
    <div className="grid sm:grid-cols-2 gap-10 sm:gap-12 mt-12">
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-4xl">{t("details.tags")}</h2>
          {canModify && (
            <IconButton label={t("add.editTags")} onClick={onEditTags}>
              <Pencil />
            </IconButton>
          )}
        </div>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => onSearch(`tag:${tag.name}`)}
                className="rounded-md hover:opacity-80 transition-opacity"
                title={t("details.searchForTag", { tag: tag.name })}
              >
                <TagChip name={tag.name} color={tag.color} />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">{t("details.noTags")}</p>
        )}
      </section>

      {canModify && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-4xl">{t("details.libraryInfo")}</h2>
            <IconButton label={t("details.editPurchaseInfo")} onClick={onEditPurchase}>
              <Pencil />
            </IconButton>
          </div>
          <dl className="space-y-2">
            {purchase.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
