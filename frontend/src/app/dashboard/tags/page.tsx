'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '@/lib/api-client';
import useRouteProtection, { ROUTES } from '@/hooks/useRouteProtection';
import { getTitle, isValidPurchaseDate } from '@/lib/bluray-utils';
import type { Bluray } from '@/types/bluray';
import { Tag } from '@/types/tag';
import { Cover } from '@/components/bluray/Case';
import { Button, IconButton, PageHeader, SearchInput, useConfirm } from '@/components/common';
import { Loader } from '@/components/common/Loader';
import TagEditorModal from '@/components/modals/TagEditorModal';

/** How many covers stand for a tag */
const COVERS = 4;

const searchHref = (tag: Tag) => `${ROUTES.DASHBOARD.HOME}?search=${encodeURIComponent(`tag:${tag.name}`)}`;

export default function TagsPage() {
  const t = useTranslations();
  const locale = useLocale() as 'en-US' | 'fr-FR';
  const pathname = usePathname();
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();
  const [tags, setTags] = useState<Tag[]>([]);
  // undefined until loaded; the page works without it
  const [blurays, setBlurays] = useState<Bluray[] | undefined>();
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  // undefined: editor closed, null: creating, Tag: editing
  const [editing, setEditing] = useState<Tag | null | undefined>(undefined);

  useRouteProtection(pathname);

  const fetchTags = useCallback(async () => {
    apiClient
      .getSimplifiedBlurays({ skip: 0, limit: 10000 })
      .then(setBlurays)
      .catch((error) => console.error('Failed to fetch what the tags are used on:', error));
    try {
      const data = await apiClient.getTags();
      setTags(Array.isArray(data) ? data : []);
    } catch {
      toast.error(t('add.failedToLoadTags'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    fetchTags();
  }, [fetchTags]);

  const handleDelete = async (tag: Tag) => {
    const ok = await confirm({
      title: t('tags.confirmDelete', { name: tag.name }),
      message: t('tags.deleteWarning'),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (!ok) return;
    try {
      await apiClient.deleteTag(tag.id);
      toast.success(t('tags.deleteSuccess'));
      fetchTags();
    } catch {
      toast.error(t('tags.deleteError'));
    }
  };

  const usage = useMemo(() => {
    const byTag = new Map<string, Bluray[]>();
    for (const bluray of blurays ?? []) {
      for (const id of bluray.tags ?? []) byTag.set(id, [...(byTag.get(id) ?? []), bluray]);
    }
    return byTag;
  }, [blurays]);
  const untagged = blurays?.filter((b) => !b.tags?.length).length;

  const q = searchQuery.toLowerCase();
  const filteredTags = tags.filter(
    (tag) => tag.name.toLowerCase().includes(q) || tag.description?.toLowerCase().includes(q),
  );

  if (loading) return <Loader />;

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader
        title={t('tags.title')}
        description={[`${tags.length} ${t('tags.totalTags')}`, untagged !== undefined && t('tags.untagged', { count: untagged })]
          .filter(Boolean)
          .join(', ')}
        actions={
          <Button onClick={() => setEditing(null)} icon={<Plus />}>
            {t('tags.createTag')}
          </Button>
        }
      />

      <SearchInput
        className="mb-6"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={t('tags.searchPlaceholder')}
      />

      {filteredTags.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">
          {tags.length === 0 ? t('tags.noTags') : t('tags.noTagsFound')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTags.map((tag) => {
            const titles = usage.get(tag.id) ?? [];
            const movies = titles.filter((b) => b.type === 'movie').length;
            const series = titles.length - movies;
            return (
              <div
                key={tag.id}
                className="card relative overflow-hidden p-5 pl-7 flex flex-col"
              >
                {/* Colour strip */}
                <span aria-hidden className="absolute inset-y-0 left-0 w-2.5" style={{ backgroundColor: tag.color }} />

                <div className="flex items-start justify-between gap-2 mb-2">
                  <h2 className="min-w-0 font-display text-3xl wrap-anywhere">{tag.name}</h2>
                  <div className="flex shrink-0 -mr-3 -mt-2">
                    <IconButton
                      label={t('details.searchForTag', { tag: tag.name })}
                      onClick={() => router.push(searchHref(tag))}
                    >
                      <Search />
                    </IconButton>
                    <IconButton label={t('tags.editTag')} onClick={() => setEditing(tag)}>
                      <Pencil />
                    </IconButton>
                    <IconButton label={t('common.delete')} variant="danger" onClick={() => handleDelete(tag)}>
                      <Trash2 />
                    </IconButton>
                  </div>
                </div>

                <p className="flex-1 text-muted-foreground line-clamp-2">
                  {tag.description}
                </p>

                {titles.length > 0 && (
                  <Link
                    href={searchHref(tag)}
                    aria-label={t('details.searchForTag', { tag: tag.name })}
                    className="mt-4 flex gap-1.5 w-fit rounded-case"
                  >
                    {titles.slice(0, COVERS).map((bluray) => (
                      <span key={bluray.id} className="relative w-11 aspect-2/3 overflow-hidden rounded-case bg-muted">
                        {bluray.cover_image_url && (
                          <Cover src={bluray.cover_image_url} title={getTitle(bluray, locale)} sizes="44px" />
                        )}
                      </span>
                    ))}
                    {titles.length > COVERS && (
                      <span className="grid place-items-center w-11 aspect-2/3 rounded-case bg-muted text-sm font-semibold text-muted-foreground tabular-nums">
                        +{titles.length - COVERS}
                      </span>
                    )}
                  </Link>
                )}

                <div className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
                  {blurays && (
                    <p className={titles.length > 0 ? 'font-semibold tabular-nums' : 'text-muted-foreground'}>
                      {titles.length === 0
                        ? t('tags.unused')
                        : [movies > 0 && t('tags.movies', { count: movies }), series > 0 && t('tags.series', { count: series })]
                            .filter(Boolean)
                            .join(', ')}
                    </p>
                  )}
                  {isValidPurchaseDate(tag.created_at) && (
                    <p className="text-muted-foreground">
                      {t('tags.createdOn', { date: new Date(tag.created_at).toLocaleDateString(locale, { dateStyle: 'medium' }) })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing !== undefined && (
        <TagEditorModal tag={editing} onClose={() => setEditing(undefined)} onSave={() => fetchTags()} />
      )}
      {confirmDialog}
    </div>
  );
}
