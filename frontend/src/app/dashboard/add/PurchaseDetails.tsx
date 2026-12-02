import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Calendar, ChevronDown, Euro, ShoppingBag, Tag as TagIcon, Tags } from "lucide-react";
import { Button, Field, TagChip } from "@/components/common";
import type { Tag } from "@/types/tag";

interface PurchaseDetailsProps {
  purchaseDate: string;
  onPurchaseDateChange: (date: string) => void;
  buyingPrice: string;
  onBuyingPriceChange: (price: string) => void;
  tags: Tag[];
  onEditTags: () => void;
}

/** Collapsible purchase date, price and tags, applied to whatever gets added. */
export default function PurchaseDetails({
  purchaseDate,
  onPurchaseDateChange,
  buyingPrice,
  onBuyingPriceChange,
  tags,
  onEditTags,
}: PurchaseDetailsProps) {
  const t = useTranslations();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const summary = [
    purchaseDate && new Date(purchaseDate).toLocaleDateString(locale),
    buyingPrice && `€${buyingPrice}`,
    tags.length > 0 && t("add.tagCount", { count: tags.length }),
  ].filter(Boolean);

  return (
    <section className="card">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 p-4 text-left"
      >
        <div className="grid place-items-center w-9 h-9 rounded-lg bg-primary/10 text-primary shrink-0">
          <ShoppingBag className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground">{t("add.purchaseDetails")}</p>
          <p className="text-xs text-muted-foreground truncate">
            {summary.length > 0 ? summary.join(" · ") : t("add.purchaseDetailsHint")}
          </p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 px-4 pb-5 pt-1 animate-fade-in">
          <Field label={t("add.purchaseDate")} icon={<Calendar />} htmlFor="add-date">
            <div className="flex gap-2">
              <input
                id="add-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => onPurchaseDateChange(e.target.value)}
                className="input min-w-0 flex-1"
              />
              <Button
                variant="secondary"
                inline
                onClick={() => onPurchaseDateChange(new Date().toISOString().split("T")[0])}
              >
                {t("add.today")}
              </Button>
            </div>
          </Field>

          <Field label={t("details.purchasePrice")} icon={<Euro />} htmlFor="add-price">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                €
              </span>
              <input
                id="add-price"
                type="number"
                inputMode="decimal"
                value={buyingPrice}
                onChange={(e) => onBuyingPriceChange(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                className="input pl-8 tabular-nums"
              />
            </div>
          </Field>

          <Field label={t("add.tags")} icon={<TagIcon />} className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              {tags.map((tag) => (
                <TagChip key={tag.id} name={tag.name} color={tag.color} />
              ))}
              <Button variant="secondary" size="sm" inline onClick={onEditTags} icon={<Tags />}>
                {t("add.editTags")}
              </Button>
            </div>
          </Field>
        </div>
      )}
    </section>
  );
}
