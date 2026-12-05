/** @type {Readonly<Record<string, string>>} Lucide icons for the site's topic categories. */
export const TOPIC_CATEGORY_ICONS = Object.freeze({
  Landscape: 'lucide:mountain',
  Settlement: 'lucide:houses',
  Region: 'lucide:map',
  Polity: 'lucide:castle',
  Site: 'lucide:landmark',
  Realm: 'lucide:orbit',
  Deity: 'lucide:sparkles',
  Person: 'lucide:user-round',
  Group: 'lucide:users-round',
  'Supernatural being': 'lucide:cloud-fog',
  Work: 'lucide:book-open',
  Tradition: 'lucide:flame',
  Event: 'lucide:calendar-days',
  Object: 'lucide:gem',
});

/** @param {string | null | undefined} category */
export function getTopicCategoryIcon(category) {
  return typeof category === 'string' && Object.prototype.hasOwnProperty.call(TOPIC_CATEGORY_ICONS, category)
    ? TOPIC_CATEGORY_ICONS[category]
    : undefined;
}
