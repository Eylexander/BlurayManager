"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/authStore";
import useRouteProtection, { ROUTES } from "@/hooks/useRouteProtection";
import { apiClient } from "@/lib/api-client";
import { buildBlurayFromTMDB } from "@/lib/tmdb-utils";
import { getLocalizedText, getTitle } from "@/lib/bluray-utils";
import TagPickerModal from "@/components/modals/TagPickerModal";
import SeasonSelectorModal from "@/components/modals/SeasonSelectorModal";
import PurchaseInfoModal from "@/components/modals/PurchaseInfoModal";
import { Button, Skeleton, useConfirm } from "@/components/common";
import type { Bluray, Season } from "@/types/bluray";
import type { Tag } from "@/types/tag";
import DetailHero from "./DetailHero";
import SeasonsPanel from "./SeasonsPanel";
import OwnerNotes from "./OwnerNotes";

export default function BlurayDetailPage() {
  const router = useRouter();
  const id = useParams().id as string;
  const pathname = usePathname();
  const t = useTranslations();
  const locale = useLocale() as "en-US" | "fr-FR";
  const { user } = useAuthStore();

  const [bluray, setBluray] = useState<Bluray | null>(null);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [editingTags, setEditingTags] = useState(false);
  const [editingSeasons, setEditingSeasons] = useState(false);
  const [editingPurchaseInfo, setEditingPurchaseInfo] = useState(false);

  const canModify = user?.role === "admin" || user?.role === "moderator";
  const { confirm, confirmDialog } = useConfirm();
  const search = (query: string) =>
    router.push(`${ROUTES.DASHBOARD.HOME}?search=${encodeURIComponent(query)}`);

  useRouteProtection(pathname);

  useEffect(() => {
    if (!id) return;
    apiClient
      .getBluray(id)
      .then(setBluray)
      .catch(() => toast.error(t("details.loadError")))
      .finally(() => setLoading(false));
    apiClient
      .getTags()
      .then(setAllTags)
      .catch((error) => console.error("Failed to fetch tags:", error));
  }, [id, t]);

  const handleDelete = async () => {
    const ok = await confirm({
      title: t("details.deleteTitle", { title: bluray ? getTitle(bluray, locale) : "" }),
      message: t("details.deleteWarning"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;

    setDeleting(true);
    try {
      await apiClient.deleteBluray(id);
      toast.success(t("details.deleteSuccess"));
      router.push(ROUTES.DASHBOARD.HOME);
    } catch {
      toast.error(t("details.deleteError"));
    } finally {
      setDeleting(false);
    }
  };

  // Re-reads the TMDB-sourced fields. What the user owns (tags, seasons,
  // purchase info) is kept, as is any field TMDB comes back empty for.
  const handleRefreshFromTMDB = async () => {
    if (!bluray?.tmdb_id) {
      toast.error(t("details.noTmdbId"));
      return;
    }
    const ok = await confirm({
      title: t("details.refreshFromTmdb"),
      message: t("details.confirmRefresh"),
      confirmLabel: t("details.refreshFromTmdb"),
    });
    if (!ok) return;

    setRefreshing(true);
    try {
      const details = await apiClient.getTMDBDetails(bluray.type, parseInt(bluray.tmdb_id));
      const fresh = buildBlurayFromTMDB(details, bluray.type);
      const updated: Bluray = {
        ...bluray,
        title: fresh.title,
        titles: fresh.titles,
        description: fresh.description,
        genre: fresh.genre,
        director: fresh.director || bluray.director,
        runtime: details.runtime || details.episode_run_time?.[0] || bluray.runtime,
        rating: fresh.rating || bluray.rating,
        cover_image_url: fresh.cover_image_url || bluray.cover_image_url,
        backdrop_url: fresh.backdrop_url || bluray.backdrop_url,
        release_year: fresh.release_year ?? bluray.release_year,
      };
      await apiClient.updateBluray(bluray.id, updated);
      setBluray(updated);
      toast.success(t("details.refreshSuccess"));
    } catch {
      toast.error(t("details.refreshError"));
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveSeasons = async (seasons: Season[]) => {
    if (!bluray) return;
    try {
      const updated = { ...bluray, seasons };
      await apiClient.updateBluray(bluray.id, updated);
      setBluray(updated);
      setEditingSeasons(false);
      toast.success(t("bluray.seasonsUpdated"));
    } catch {
      toast.error(t("bluray.seasonsUpdateError"));
    }
  };

  if (loading) {
    return (
      <div className="lg:grid lg:grid-cols-[auto_1fr] lg:gap-16 pt-20 lg:pt-28" aria-busy>
        <Skeleton className="mx-auto w-46 sm:w-60 lg:w-80 aspect-2/3 rounded-case" />
        <div className="pt-8 lg:pt-0">
          <Skeleton className="h-14 sm:h-20 w-3/4" />
          <Skeleton className="mt-6 h-6 w-full max-w-md" />
          <Skeleton className="mt-2 h-6 w-1/2 max-w-xs" />
        </div>
      </div>
    );
  }

  if (!bluray) {
    return (
      <div className="py-24 text-center">
        <h1 className="font-display text-5xl">{t("details.notFound")}</h1>
        <Button variant="primary" inline onClick={() => router.push(ROUTES.DASHBOARD.HOME)} className="mt-6">
          {t("details.backToDashboard")}
        </Button>
      </div>
    );
  }

  const title = getTitle(bluray, locale);

  // Very old entries stored a plain string
  const synopsis =
    typeof bluray.description === "string" ? bluray.description : getLocalizedText(bluray.description, locale);

  return (
    <div className="max-w-7xl mx-auto">
      {editingTags && (
        <TagPickerModal
          blurayId={id}
          initialSelectedTags={bluray.tags ?? []}
          onClose={() => setEditingTags(false)}
          onSave={(tags, available) => {
            setBluray({ ...bluray, tags });
            // Include tags created from the picker so they render right away
            setAllTags(available);
          }}
          blurayTitle={title}
        />
      )}

      {editingSeasons && bluray.type === "series" && (
        <SeasonSelectorModal
          onClose={() => setEditingSeasons(false)}
          onSave={handleSaveSeasons}
          currentSeasons={bluray.seasons || []}
          tmdbId={bluray.tmdb_id}
          title={title}
        />
      )}

      {editingPurchaseInfo && (
        <PurchaseInfoModal
          blurayId={id}
          bluray={bluray}
          onClose={() => setEditingPurchaseInfo(false)}
          onSave={(price, date) => setBluray({ ...bluray, purchase_price: price, purchase_date: date })}
        />
      )}

      {confirmDialog}

      <DetailHero
        bluray={bluray}
        locale={locale}
        jellyfinUrl={user?.settings?.jellyfin_url}
        canModify={canModify}
        refreshing={refreshing}
        deleting={deleting}
        onBack={() => router.back()}
        onRefresh={handleRefreshFromTMDB}
        onDelete={handleDelete}
        onSearch={search}
      >
        {synopsis && (
          <section className="mt-10">
            <h2 className="sr-only">{t("details.synopsis")}</h2>
            <p className="max-w-[65ch] text-lg leading-relaxed">{synopsis}</p>
          </section>
        )}

        {bluray.type === "series" && (
          <SeasonsPanel
            seasons={bluray.seasons || []}
            canModify={canModify}
            onEdit={() => setEditingSeasons(true)}
          />
        )}

        <OwnerNotes
          bluray={bluray}
          allTags={allTags}
          canModify={canModify}
          onEditPurchase={() => setEditingPurchaseInfo(true)}
          onEditTags={() => setEditingTags(true)}
          onSearch={search}
        />
      </DetailHero>
    </div>
  );
}
