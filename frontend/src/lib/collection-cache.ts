import type { Bluray } from '@/types/bluray';
import type { SimplifiedStatistics } from '@/types/statistics';

/**
 * What the home page last showed, kept in memory so that coming back from a
 * title is instant and lands on the same scroll position. Anything that
 * changes the collection drops it (see api-client).
 */
export interface CollectionList {
  items: Bluray[];
  hasMore: boolean;
  /** How many of the items are on screen */
  shown: number;
}

interface Cache {
  lists: Map<string, CollectionList>;
  stats?: SimplifiedStatistics;
  /** `id` tells one load from the next */
  shelf?: { id: number; items: Bluray[]; active: number };
}

export const collectionCache: Cache = { lists: new Map() };

export function clearCollectionCache() {
  collectionCache.lists.clear();
  collectionCache.stats = undefined;
  collectionCache.shelf = undefined;
}
