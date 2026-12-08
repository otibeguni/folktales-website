import type { CSSProperties } from 'react';
import type { WikidataItemAlt } from '@/types';
import { getTopicCategoryIcon } from '@/utils/topic-icons.mjs';

const CATEGORY_ACCENTS: Record<string, string> = {
  Landscape: 'blue', Settlement: 'yellow', Region: 'purple', Polity: 'magenta',
  Site: 'yellow', Realm: 'purple', Deity: 'yellow', Person: 'magenta',
  Group: 'blue', 'Supernatural being': 'purple', Work: 'blue',
  Tradition: 'magenta', Event: 'yellow', Object: 'blue',
};

export default function TopicCard({ topic, category, headingLevel: Heading = 'h2', transition = false }: {
  topic: WikidataItemAlt;
  category: string;
  headingLevel?: 'h2' | 'h3';
  transition?: boolean;
}) {
  const icon = getTopicCategoryIcon(category);
  return (
    <a href={'/topics/' + topic.slug} className="topic-gallery__item"
      style={transition ? { viewTransitionName: 'topic-' + topic.slug.replace(/[^a-z0-9-]/gi, '-') } as CSSProperties : undefined}>
      <span className={'topic-gallery__item-icon topic-gallery__item-icon--' + (CATEGORY_ACCENTS[category] ?? 'purple')} title={category} aria-hidden="true">
        {icon && <iconify-icon icon={icon} width="30" height="30" aria-hidden="true"></iconify-icon>}
      </span>
      <span className="topic-gallery__item-copy">
        <Heading className="topic-gallery__item-title">{topic.item}</Heading>
        <span className="topic-gallery__item-subtitle">{topic.description?.trim() || topic.item_bn || ''}</span>
      </span>
    </a>
  );
}
