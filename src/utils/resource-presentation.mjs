const types = {
  screen_adaptation: ['Screen adaptation', 'Performances & adaptations'],
  interactive_tool: ['Maps & Interactive Tools', 'Maps & Interactive Tools'],
  stage_performance: ['Stage performance', 'Performances & adaptations'],
  traditional_recital: ['Traditional recital', 'Performances & adaptations'],
  oral_storytelling: ['Oral storytelling', 'Performances & adaptations'],
  story_summary: ['Story summary', 'Story summaries'],
  musical_adaptation: ['Musical adaptation', 'Performances & adaptations'],
  documentary: ['Documentary', 'Places & living traditions'],
  travel_exploration: ['Travel & site exploration', 'Places & living traditions'],
  ritual_documentation: ['Ritual documentation', 'Places & living traditions'],
  news_coverage: ['News coverage', 'Reading & perspectives'],
  cultural_commentary: ['Cultural commentary', 'Reading & perspectives'],
  academic_research: ['Academic research', 'Reading & perspectives'],
  interview: ['Interview', 'Reading & perspectives'],
};
export const RESOURCE_CONTENT_TYPES = Object.entries(types).map(([value, [label]]) => ({ value, label }));

const groupOrder = ['Performances & adaptations', 'Story summaries', 'Places & living traditions', 'Maps & Interactive Tools', 'Reading & perspectives', 'More resources'];
const mediumLabels = { video: 'Video', audio: 'Audio', article: 'Article', pdf: 'PDF', website: 'Website' };

export function getArchiveResourceLink(url, site) {
  const destination = new URL(url);
  const internal = site && destination.origin === site.origin && !destination.pathname.startsWith('//');
  return {
    href: internal ? destination.pathname + destination.search + destination.hash : url,
    external: !internal,
  };
}

export function presentResource(data) {
  const type = types[data.resource_type];
  // Legacy labels can describe a channel or website rather than the linked medium.
  const medium = data.medium;
  return {
    ...data,
    typeLabel: type?.[0],
    group: type?.[1] || 'More resources',
    details: [type?.[0], mediumLabels[medium], data.language, data.duration].filter(Boolean),
  };
}

export function groupStoryResources(resources) {
  const items = resources.map(presentResource);
  return groupOrder.map((title) => ({ title, items: items.filter((item) => item.group === title) })).filter((group) => group.items.length);
}

export function groupArchiveResources(resources) {
  const knownTypes = new Set(RESOURCE_CONTENT_TYPES.map(({ value }) => value));
  const groups = RESOURCE_CONTENT_TYPES.map(({ value, label }) => ({
    title: label,
    items: resources.filter((resource) => resource.resource_type === value),
  }));
  groups.push({ title: 'More resources', items: resources.filter((resource) => !knownTypes.has(resource.resource_type)) });
  return groups.filter((group) => group.items.length > 0);
}
