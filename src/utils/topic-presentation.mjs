/** Presentation profiles describe only relationships supported by the topic graph.
 * Paths are ordered steps; each step explicitly names an edge type and direction.
 */
export const TOPIC_PRESENTATION_PROFILES = {
  place: {
    sections: [
      { title: "Located in", categories: ["Region", "Settlement"], paths: [[{ type: "located_in", direction: "outbound" }]] },
      { title: "Districts and regions", categories: ["Region"], paths: [[{ type: "located_in", direction: "inbound" }]] },
      { title: "Cities and settlements", categories: ["Settlement"], paths: [[{ type: "located_in", direction: "inbound" }], [{ type: "located_in", direction: "inbound" }, { type: "located_in", direction: "inbound" }]] },
      { title: "Sites and landscapes", categories: ["Site", "Landscape"], paths: [
        [{ type: "located_in", direction: "inbound" }],
        [{ type: "located_in", direction: "inbound" }, { type: "located_in", direction: "inbound" }],
        [{ type: "located_in", direction: "inbound" }, { type: "located_in", direction: "inbound" }, { type: "located_in", direction: "inbound" }],
      ] },
    ],
  },
  folklore: {
    sections: [
      { title: "Community", categories: ["Group"], paths: [[{ type: "related_to", direction: "inbound" }], [{ type: "related_to", direction: "outbound" }]] },
      { title: "Deities in stories", categories: ["Deity"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
      { title: "Supernatural beings in stories", categories: ["Supernatural being"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
    ],
  },
  religion: {
    sections: [
      { title: "Deities", categories: ["Deity"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
      { title: "Supernatural beings", categories: ["Supernatural being"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
      { title: "People and groups", categories: ["Person", "Group"], paths: [
        [{ type: "part_of_tradition", direction: "inbound" }],
        [{ type: "related_to", direction: "inbound" }],
        [{ type: "related_to", direction: "outbound" }],
      ] },
      { title: "Rituals and traditions", categories: ["Tradition"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
      { title: "Sacred texts and other works", categories: ["Work"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
      { title: "Associated places", categories: ["Landscape", "Settlement", "Region", "Polity", "Site", "Realm"], paths: [[{ type: "part_of_tradition", direction: "inbound" }]] },
    ],
  },
};

// Non-geographic profiles are enabled explicitly while their data is reviewed.
export const TOPIC_PROFILE_OVERRIDES = {
  "hinduism-religion": "religion",
  "islam-religion": "religion",
  buddhism: "religion",
  sanamahism: "religion",
  "sarna-dharam": "religion",
  songsarek: "religion",
  "niam-khasi": "religion",
  "khasi-indigenous-traditions": "folklore",
};

const TOPIC_SECTION_TITLES = {
  "islam-religion": { Deities: "God" },
};

/** Resolve explicitly configured paths at build time, without inferring facts from proximity. */
export function resolveTopicPresentation(topicSlug, topics, relations, profile) {
  const topicsBySlug = new Map(topics.map((topic) => [topic.slug, topic]));
  const topic = topicsBySlug.get(topicSlug);
  const isDistrictOrDivision = topic?.data.category === "Region" && (
    topic.data.subtype === "District" ||
    (topic.data.subtype === "Administrative area" && topicSlug.endsWith("-division"))
  );
  profile ??= TOPIC_PRESENTATION_PROFILES[TOPIC_PROFILE_OVERRIDES[topicSlug]] ??
    (isDistrictOrDivision ? TOPIC_PRESENTATION_PROFILES.place : undefined);
  if (!profile) return [];
  return profile.sections.map((section) => {
    const matches = new Set();
    for (const path of section.paths) {
      let current = new Set([topicSlug]);
      for (const step of path) {
        const next = new Set();
        for (const relation of relations) {
          const edge = relation.data;
          if (edge.type !== step.type) continue;
          const from = step.direction === "inbound" ? edge.target_topic_slug : edge.source_topic_slug;
          const to = step.direction === "inbound" ? edge.source_topic_slug : edge.target_topic_slug;
          if (current.has(from)) next.add(to);
        }
        current = next;
      }
      for (const slug of current) if (slug !== topicSlug) matches.add(slug);
    }
    const items = [...matches].map((slug) => topicsBySlug.get(slug))
      .filter((topic) => topic && section.categories.includes(topic.data.category))
      .sort((a, b) => a.data.item.localeCompare(b.data.item));
    return { title: TOPIC_SECTION_TITLES[topicSlug]?.[section.title] ?? section.title, items };
  }).filter((section) => section.items.length > 0);
}
