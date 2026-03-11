/**
 * Storefront Local Cache — SWR (Stale-While-Revalidate) pattern.
 *
 * Persists the last-fetched store + content data in localStorage so that
 * the next visit renders **instantly** from cache, then silently refreshes
 * in the background via React Query.
 *
 * Used by apps like iFood, Uber Eats, Instagram for perceived zero-load.
 */

const CACHE_PREFIX = "sf_cache_";
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24h — after that we skip cache

interface CacheEntry<T> {
  data: T;
  ts: number; // timestamp when cached
}

function getKey(slug: string, type: "store" | "content") {
  return `${CACHE_PREFIX}${type}_${slug}`;
}

export function getCachedStore(slug: string) {
  try {
    const raw = localStorage.getItem(getKey(slug, "store"));
    if (!raw) return null;
    const entry: CacheEntry<any> = JSON.parse(raw);
    if (Date.now() - entry.ts > CACHE_TTL) {
      localStorage.removeItem(getKey(slug, "store"));
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

export function setCachedStore(slug: string, data: any) {
  try {
    const entry: CacheEntry<any> = { data, ts: Date.now() };
    localStorage.setItem(getKey(slug, "store"), JSON.stringify(entry));
  } catch {
    // quota exceeded — silent
  }
}

export function getCachedContent(storeId: string) {
  try {
    const raw = localStorage.getItem(getKey(storeId, "content"));
    if (!raw) return null;
    const entry: CacheEntry<any> = JSON.parse(raw);
    if (Date.now() - entry.ts > CACHE_TTL) {
      localStorage.removeItem(getKey(storeId, "content"));
      return null;
    }
    // Restore Map from serialized form
    if (entry.data?.categoryHasOptions && !(entry.data.categoryHasOptions instanceof Map)) {
      entry.data.categoryHasOptions = new Map(Object.entries(entry.data.categoryHasOptions));
    }
    if (entry.data?.inventoryProductIds && !(entry.data.inventoryProductIds instanceof Set)) {
      entry.data.inventoryProductIds = new Set(entry.data.inventoryProductIds);
    }
    if (entry.data?.standardCategoryIds && !(entry.data.standardCategoryIds instanceof Set)) {
      entry.data.standardCategoryIds = new Set(entry.data.standardCategoryIds);
    }

    return entry.data;
  } catch {
    return null;
  }
}

export function setCachedContent(storeId: string, data: any) {
  try {
    const serializable = {
      ...data,
      categoryHasOptions: data.categoryHasOptions instanceof Map
        ? Object.fromEntries(data.categoryHasOptions)
        : data.categoryHasOptions,
      inventoryProductIds: data.inventoryProductIds instanceof Set
        ? Array.from(data.inventoryProductIds)
        : data.inventoryProductIds,
      standardCategoryIds: data.standardCategoryIds instanceof Set
        ? Array.from(data.standardCategoryIds)
        : data.standardCategoryIds,
    };
    const entry: CacheEntry<any> = { data: serializable, ts: Date.now() };
    localStorage.setItem(getKey(storeId, "content"), JSON.stringify(entry));
  } catch {
    // quota exceeded — silent
  }
}

/**
 * Clean up old cache entries (call periodically or on app start)
 */
export function cleanupStorefrontCache() {
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIX));
    keys.forEach(key => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const entry: CacheEntry<any> = JSON.parse(raw);
        if (Date.now() - entry.ts > CACHE_TTL) {
          localStorage.removeItem(key);
        }
      } catch {
        localStorage.removeItem(key);
      }
    });
  } catch {}
}
