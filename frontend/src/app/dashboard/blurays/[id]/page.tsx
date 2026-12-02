"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { ArrowLeft } from "lucide-react";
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
import DetailSidebar from "./DetailSidebar";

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
    // Mirrors the hero: backdrop, poster, then badges, title and director
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20" aria-busy>
        <div className="py-6">
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="relative rounded-3xl overflow-hidden border border-border bg-card px-6 sm:px-12 pt-40 sm:pt-64 pb-12">
          <div className="absolute inset-x-0 top-0 h-[450px] sm:h-[550px] bg-muted/60 noise" />
          <div className="relative flex flex-col md:flex-row gap-10 items-center md:items-end">
            <Skeleton className="w-44 sm:w-56 md:w-64 lg:w-72 aspect-2/3 rounded-2xl shadow-xl" />
            <div className="flex-1 w-full flex flex-col items-center md:items-start gap-4">
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-14" />
              </div>
              <Skeleton className="h-12 sm:h-16 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!bluray) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center">
        <p className="text-muted-foreground">{t("details.notFound")}</p>
        <Button variant="primary" onClick={() => router.push(ROUTES.DASHBOARD.HOME)} className="mt-4">
          {t("details.backToDashboard")}
        </Button>
      </div>
    );
  }

  const title = getTitle(bluray, locale);

  return (
    <div className="relative min-h-screen text-foreground pb-20">
      {/* Background Ambient Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] opacity-50" />
        <div className="absolute top-[40%] left-[-10%] w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] opacity-50" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

        <div className="py-6">
          <Button variant="ghost" inline onClick={() => router.back()} icon={<ArrowLeft />} className="-ml-3">
            {t("common.back")}
          </Button>
        </div>

        <DetailHero
          bluray={bluray}
          locale={locale}
          jellyfinUrl={user?.settings?.jellyfin_url}
          canModify={canModify}
          refreshing={refreshing}
          deleting={deleting}
          onRefresh={handleRefreshFromTMDB}
          onDelete={handleDelete}
          onSearch={search}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {bluray.description && (
              <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 backdrop-blur-xs shadow-xs">
                <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                  <div className="w-1 h-6 bg-primary rounded-full"></div>
                  {t("details.synopsis")}
                </h2>
                <p className="text-foreground/80 leading-relaxed text-lg">
                  {/* Very old entries stored a plain string */}
                  {typeof bluray.description === "string"
                    ? bluray.description
                    : getLocalizedText(bluray.description, locale)}
                </p>
              </div>
            )}

            {bluray.type === "series" && (
              <SeasonsPanel
                seasons={bluray.seasons || []}
                canModify={canModify}
                onEdit={() => setEditingSeasons(true)}
              />
            )}
          </div>

          <DetailSidebar
            bluray={bluray}
            allTags={allTags}
            canModify={canModify}
            onEditPurchase={() => setEditingPurchaseInfo(true)}
            onEditTags={() => setEditingTags(true)}
            onSearch={search}
          />
        </div>
      </div>
    </div>
  );
}
