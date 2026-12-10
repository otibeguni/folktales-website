/**
 * @typedef {{
 *   slug: string,
 *   data: {
 *     title: string,
 *     description?: string,
 *     topics: string[],
 *     stories: string[],
 *     books: string[],
 *     source_texts: string[],
 *   },
 * }} StoryCollection
 */

/**
 * @param {StoryCollection[]} collections
 * @param {ReadonlySet<string>} topicSlugs
 */
export function getTopicCollectionCards(collections, topicSlugs) {
  return collections
    .filter(({ data }) =>
      data.stories.length === 0 &&
      data.books.length === 0 &&
      data.source_texts.length === 0,
    )
    .map(({ slug, data }) => ({
      slug,
      title: data.title,
      description: data.description,
      count: data.topics.filter((topicSlug) => topicSlugs.has(topicSlug)).length,
    }))
    .filter(({ count }) => count > 0);
}
