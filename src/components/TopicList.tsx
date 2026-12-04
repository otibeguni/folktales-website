import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';

import type { WikidataItemAlt } from '@/types';
import { getTopicCategory, getTopicSubtype } from '@/utils/topic-taxonomy.mjs';
import '@/styles/topic-gallery.css';

const PAGE_SIZE = 42;
const CATEGORY_ACCENTS: Record<string, string> = {
  Landscape: 'blue',
  Settlement: 'yellow',
  Region: 'purple',
  Polity: 'magenta',
  Site: 'yellow',
  Realm: 'purple',
  Deity: 'yellow',
  Person: 'magenta',
  Group: 'blue',
  'Supernatural being': 'purple',
  Work: 'blue',
  Tradition: 'magenta',
  Event: 'yellow',
  Object: 'blue',
};
type Panel = 'category' | 'subtype' | null;
type ClassifiedTopic = { topic: WikidataItemAlt; category: string; subtype: string };
type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

const updateGalleryWithMotion = (update: () => void): Promise<void> => {
  const viewDocument = document as ViewTransitionDocument;
  if (!viewDocument.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return Promise.resolve();
  }
  document.documentElement.classList.add('topic-gallery-transition');
  const transition = viewDocument.startViewTransition(() => flushSync(update));
  return transition.finished.catch(() => {}).finally(() =>
    document.documentElement.classList.remove('topic-gallery-transition'));
};

const TopicList = ({ topics, labels }: {
  topics: WikidataItemAlt[];
  labels: {
    pageTitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    categoryLabel: string;
    subtypeLabel: string;
    allCategoriesLabel: string;
    allSubtypesLabel: string;
    clearFiltersLabel: string;
    noTopicsFoundLabel: string;
  };
}) => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubtype, setSelectedSubtype] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleQuery, setVisibleQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<Panel>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLButtonElement>(null);
  const subtypeRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  const classifiedTopics = useMemo<ClassifiedTopic[]>(() => topics.map((topic) => ({
    topic,
    category: getTopicCategory(topic) ?? '',
    subtype: getTopicSubtype(topic) ?? '',
  })), [topics]);
  const categories = useMemo(() => Array.from(new Set(
    classifiedTopics.map(({ category }) => category).filter(Boolean),
  )).sort(), [classifiedTopics]);
  const subtypes = useMemo(() => Array.from(new Set(
    classifiedTopics.filter(({ category }) => category === selectedCategory)
      .map(({ subtype }) => subtype).filter(Boolean),
  )).sort((a, b) => Number(a === 'Other') - Number(b === 'Other') || a.localeCompare(b)),
  [classifiedTopics, selectedCategory]);
  const filteredTopics = useMemo(() => classifiedTopics.filter(({ topic, category, subtype }) => {
    if (selectedCategory && selectedCategory !== category) return false;
    if (selectedSubtype && selectedSubtype !== subtype) return false;
    if (!visibleQuery) return true;
    return [topic.item, topic.item_bn, topic.slug, topic.description, category, subtype]
      .join(' ').toLocaleLowerCase().includes(visibleQuery);
  }), [classifiedTopics, selectedCategory, selectedSubtype, visibleQuery]);

  useEffect(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (query === visibleQuery) return;
    const timeout = window.setTimeout(() => updateGalleryWithMotion(() => {
      setVisibleQuery(query);
      setVisibleCount(PAGE_SIZE);
    }), 130);
    return () => window.clearTimeout(timeout);
  }, [searchQuery, visibleQuery]);

  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);
  useEffect(() => {
    if (!activePanel) return;
    headerRef.current?.querySelector<HTMLButtonElement>(
      `.topic-gallery__options--${activePanel} [aria-pressed="true"]`,
    )?.focus();
  }, [activePanel]);
  useEffect(() => {
    if (!activePanel) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setActivePanel(null);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [activePanel]);

  const clearFilters = () => {
    updateGalleryWithMotion(() => {
      setSelectedCategory('');
      setSelectedSubtype('');
      setSearchQuery('');
      setVisibleQuery('');
      setVisibleCount(PAGE_SIZE);
    });
    setSearchOpen(false);
    setActivePanel(null);
  };
  const selectCategory = (category: string) => {
    updateGalleryWithMotion(() => {
      setSelectedCategory(category);
      setSelectedSubtype('');
      setVisibleCount(PAGE_SIZE);
    });
    setActivePanel(null);
    window.requestAnimationFrame(() => categoryRef.current?.focus());
  };
  const selectSubtype = (subtype: string) => {
    updateGalleryWithMotion(() => {
      setSelectedSubtype(subtype);
      setVisibleCount(PAGE_SIZE);
    });
    setActivePanel(null);
    window.requestAnimationFrame(() => subtypeRef.current?.focus());
  };
  const visibleTopics = filteredTopics.slice(0, visibleCount);

  return (
    <section className="topic-gallery" aria-label={labels.pageTitle} onKeyDown={(event) => {
      if (event.key === 'Escape' && activePanel) {
        setActivePanel(null);
        (activePanel === 'category' ? categoryRef : subtypeRef).current?.focus();
      }
    }}>
      <div ref={headerRef} className="topic-gallery__header">
        <div className="topic-gallery__heading-row">
          <h1>{labels.pageTitle}</h1>
          <span className="topic-gallery__count" aria-live="polite">
            {filteredTopics.length} {filteredTopics.length === 1 ? 'topic' : 'topics'}
          </span>
        </div>
        <div className="topic-gallery__controls">
          <div className={`topic-gallery__search${searchOpen ? ' is-open' : ''}${searchQuery ? ' has-query' : ''}`}>
            <button type="button" className="topic-gallery__search-trigger"
              aria-label={labels.searchLabel} aria-expanded={searchOpen}
              aria-controls="topic-gallery-search-input"
              onClick={() => {
                setActivePanel(null);
                if (searchOpen) searchRef.current?.focus();
                else setSearchOpen(true);
              }}>
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            </button>
            <input ref={searchRef} id="topic-gallery-search-input" type="search"
              aria-label={labels.searchLabel} placeholder={labels.searchPlaceholder}
              value={searchQuery} disabled={!searchOpen}
              onChange={(event) => setSearchQuery(event.target.value)} />
            <button type="button" className="topic-gallery__search-close"
              aria-label="Close and clear search" disabled={!searchOpen}
              onClick={() => {
                updateGalleryWithMotion(() => {
                  setSearchQuery('');
                  setVisibleQuery('');
                  setVisibleCount(PAGE_SIZE);
                });
                setSearchOpen(false);
              }}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
          <div className="topic-gallery__filter-stack">
            <button ref={categoryRef} type="button" className="topic-gallery__filter-trigger"
              aria-label={`${labels.categoryLabel}: ${selectedCategory || labels.allCategoriesLabel}`}
              aria-expanded={activePanel === 'category'} aria-controls="topic-gallery-categories"
              onClick={() => {
                setSearchOpen(false);
                setActivePanel(activePanel === 'category' ? null : 'category');
              }}>
              {selectedCategory || labels.allCategoriesLabel}
            </button>
            <div className={`topic-gallery__subtype-slot${selectedCategory ? ' is-available' : ''}`}
              aria-hidden={!selectedCategory}>
              <button ref={subtypeRef} type="button" className="topic-gallery__filter-trigger"
                aria-label={`${labels.subtypeLabel}: ${selectedSubtype || labels.allSubtypesLabel}`}
                aria-expanded={activePanel === 'subtype'} aria-controls="topic-gallery-subtypes"
                disabled={!selectedCategory || subtypes.length === 0}
                onClick={() => {
                  setSearchOpen(false);
                  setActivePanel(activePanel === 'subtype' ? null : 'subtype');
                }}>
                {selectedSubtype || labels.allSubtypesLabel}
              </button>
            </div>
          </div>
        </div>
        <div id="topic-gallery-categories"
          className={`topic-gallery__options topic-gallery__options--category${activePanel === 'category' ? ' is-open' : ''}`}
          role="group" aria-label={labels.categoryLabel} aria-hidden={activePanel !== 'category'}>
          {['', ...categories].map((category) => (
            <button key={category || 'all'} type="button" className="topic-gallery__option"
              aria-pressed={selectedCategory === category} disabled={activePanel !== 'category'}
              onClick={() => selectCategory(category)}>
              {category || labels.allCategoriesLabel}
            </button>
          ))}
        </div>
        <div id="topic-gallery-subtypes"
          className={`topic-gallery__options topic-gallery__options--subtype${activePanel === 'subtype' ? ' is-open' : ''}`}
          role="group" aria-label={labels.subtypeLabel} aria-hidden={activePanel !== 'subtype'}>
          {['', ...subtypes].map((subtype) => (
            <button key={subtype || 'all'} type="button" className="topic-gallery__option"
              aria-pressed={selectedSubtype === subtype} disabled={activePanel !== 'subtype'}
              onClick={() => selectSubtype(subtype)}>
              {subtype || labels.allSubtypesLabel}
            </button>
          ))}
        </div>
      </div>

      {visibleTopics.length > 0 ? (
        <div className="topic-gallery__field">
          <div className="topic-gallery__list" aria-label="Topics">
            {visibleTopics.map(({ topic, category }) => (
              <a key={topic.slug} href={'/topics/' + topic.slug}
                className="topic-gallery__item"
                style={{ viewTransitionName: 'topic-' + topic.slug.replace(/[^a-z0-9-]/gi, '-') } as CSSProperties}>
                <span className={'topic-gallery__item-icon topic-gallery__item-icon--' +
                  (CATEGORY_ACCENTS[category] ?? 'purple')} title={category} aria-hidden="true">
                  <img src={'/images/topic-categories/' + category.toLowerCase().replace(/\s+/g, '-') + '.png'}
                    alt="" decoding="async" />
                </span>
                <span className="topic-gallery__item-copy">
                  <h2 className="topic-gallery__item-title">{topic.item}</h2>
                  <span className="topic-gallery__item-subtitle">
                    {topic.description?.trim() || topic.item_bn || ''}
                  </span>
                </span>
                <i className="fa-solid fa-arrow-right topic-gallery__item-arrow" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div className="topic-gallery__empty" role="status">
          <p>{labels.noTopicsFoundLabel}</p>
          <button type="button" onClick={clearFilters}>{labels.clearFiltersLabel}</button>
        </div>
      )}
      {visibleCount < filteredTopics.length && (
        <div className="topic-gallery__more">
          <button type="button" onClick={() => updateGalleryWithMotion(() => setVisibleCount((count) => count + PAGE_SIZE))}>
            Show more topics
          </button>
          <span>{visibleTopics.length} of {filteredTopics.length}</span>
        </div>
      )}
    </section>
  );
};

export default TopicList;
