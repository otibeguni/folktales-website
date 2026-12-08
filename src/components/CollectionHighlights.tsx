import '@/styles/collection-highlights.css';

export type CollectionHighlight = { slug: string; title: string; description?: string; count: number };

export default function CollectionHighlights({ collections, itemName }: {
  collections: CollectionHighlight[];
  itemName: 'story' | 'topic';
}) {
  if (!collections.length) return null;
  return (
    <section className="collection-highlights" aria-labelledby="collections-heading">
      <h2 id="collections-heading">Collections</h2>
      <div className="collection-highlights__list">
        {collections.map((collection) => (
          <a className="collection-highlights__item" key={collection.slug} href={`/collections/${collection.slug}`}>
            <span className="collection-highlights__title">{collection.title}</span>
            <span className="collection-highlights__count">{collection.count} {collection.count === 1 ? itemName : itemName === 'story' ? 'stories' : 'topics'}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
