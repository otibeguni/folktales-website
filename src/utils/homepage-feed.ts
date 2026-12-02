import type { HomepageCatalogItem, HomepageResolvedTile } from '@/types/homepage';

export function getChronologicalBlogTiles(
  catalog: HomepageCatalogItem[],
  featuredTiles: HomepageResolvedTile[],
): HomepageResolvedTile[] {
  const featuredKeys = new Set(featuredTiles.map((tile) => tile.sourceKey));

  return catalog
    .filter((item) => item.source.type === 'blogPost' && !featuredKeys.has(item.sourceKey))
    .sort((left, right) => {
      const leftDate = Date.parse(left.publishedAt ?? '') || 0;
      const rightDate = Date.parse(right.publishedAt ?? '') || 0;
      return rightDate - leftDate || left.title.localeCompare(right.title);
    })
    .map((item) => ({
      ...item,
      id: `recent-${item.sourceKey}`,
      defaultTitle: item.title,
      defaultDescription: item.description,
      defaultImage: item.image,
    }));
}
