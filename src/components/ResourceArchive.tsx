import { useEffect, useMemo, useRef, useState } from 'react';
import { groupArchiveResources, RESOURCE_CONTENT_TYPES } from '@/utils/resource-presentation.mjs';
import '@/styles/topic-gallery.css';
import '@/styles/resource-archive.css';
import { t } from '@/utils/site-text';

type Resource = {
  slug: string; title: string; link: { href: string; external: boolean }; type?: string; medium?: string;
  resource_type?: string; description?: string; language?: string; creator?: string;
  publisher?: string; published_date?: string; thumbnail?: string; duration?: string;
  typeLabel?: string; details: string[]; stories: { title: string; url: string }[];
};
const PAGE_SIZE = 24;
const mediumNames: Record<string, string> = { video: 'Video', article: 'Article', audio: 'Audio', pdf: 'PDF', website: 'Website' };
type FilterPanel = 'type' | 'medium' | 'language' | null;

export default function ResourceArchive({ resources }: { resources: Resource[] }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [medium, setMedium] = useState('');
  const [language, setLanguage] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<FilterPanel>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const filterRefs = useRef<Record<Exclude<FilterPanel, null>, HTMLButtonElement | null>>({ type: null, medium: null, language: null });
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);
  useEffect(() => {
    if (!activePanel) return;
    const closeOutside = (event: PointerEvent) => {
      if (!controlsRef.current?.contains(event.target as Node)) setActivePanel(null);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [activePanel]);
  const availableTypes = useMemo(() => RESOURCE_CONTENT_TYPES.filter(({ value }) => resources.some((item) => item.resource_type === value)), [resources]);
  const availableMedia = useMemo(() => Array.from(new Set(resources.map((item) => item.medium).filter(Boolean) as string[])).sort(), [resources]);
  const availableLanguages = useMemo(() => Array.from(new Set(resources.map((item) => item.language).filter(Boolean) as string[])).sort(), [resources]);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return resources.filter((item) => {
      if (type && item.resource_type !== type) return false;
      if (medium && item.medium !== medium) return false;
      if (language && item.language !== language) return false;
      return !term || [item.title, item.description, item.creator, item.publisher, item.language, item.typeLabel, ...item.stories.map((story) => story.title)]
        .some((value) => value?.toLocaleLowerCase().includes(term));
    });
  }, [resources, query, type, medium, language]);
  const clearFilters = () => { setQuery(''); setType(''); setMedium(''); setLanguage(''); setVisibleCount(PAGE_SIZE); setActivePanel(null); setSearchOpen(false); };
  const activeFilters = Boolean(query || type || medium || language);
  const filterGroups = [
    { id: 'type' as const, label: 'Type', selected: type, all: 'All types', options: availableTypes, select: setType },
    { id: 'medium' as const, label: 'Medium', selected: medium, all: 'All media', options: availableMedia.map((value) => ({ value, label: mediumNames[value] ?? value })), select: setMedium },
    { id: 'language' as const, label: 'Language', selected: language, all: 'All languages', options: availableLanguages.map((value) => ({ value, label: value })), select: setLanguage },
  ];
  const archiveGroups = activeFilters ? [] : groupArchiveResources(filtered);
  const renderResource = (item: Resource, grouped: boolean) => {
    const Heading = grouped ? 'h3' : 'h2';
    return (
      <article className="resource-archive__item" key={item.slug}>
        <a href={item.link.href} target={item.link.external ? "_blank" : undefined} rel={item.link.external ? "noopener noreferrer" : undefined} className="resource-archive__resource-link">
          {item.thumbnail ? <img className="resource-archive__thumbnail" src={item.thumbnail} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} /> : null}
          <div className="resource-archive__copy">
            <Heading className="resource-archive__title">{item.title}</Heading>
            {item.details.length > 0 && <span className="resource-archive__details">{item.details.join(' · ')}</span>}
            {item.description && <span className="resource-archive__description">{item.description}</span>}
            {(item.creator || item.publisher || item.published_date) && <span className="resource-archive__credit">{[item.creator, item.publisher, item.published_date].filter(Boolean).join(' · ')}</span>}
          </div>
        </a>
      </article>
    );
  };

  return (
    <section className="resource-archive" aria-labelledby="resource-archive-title">
      <header className="resource-archive__header">
        <h1 id="resource-archive-title">{t("header.navResources")}</h1>
        <p>Explore folklore through stage performances, films and TV series, recordings, interactive maps, research and living traditions.</p>
      </header>
      <div ref={controlsRef} className="resource-archive__filter-area" role="search" aria-label="Find resources" onKeyDown={(event) => {
        if (event.key === 'Escape' && activePanel) {
          event.preventDefault();
          filterRefs.current[activePanel]?.focus();
          setActivePanel(null);
        }
      }}>
        <div className="resource-archive__controls">
          <div className={`topic-gallery__search${searchOpen ? ' is-open' : ''}${query ? ' has-query' : ''}`}>
            <button type="button" className="topic-gallery__search-trigger" aria-label="Search resources" aria-expanded={searchOpen} aria-controls="resource-archive-search" onClick={() => { setActivePanel(null); setSearchOpen(true); searchRef.current?.focus(); }}>
              <iconify-icon icon="lucide:search" aria-hidden="true"></iconify-icon>
            </button>
            <input ref={searchRef} id="resource-archive-search" type="search" aria-label="Search resources" placeholder="Search resources…" value={query} disabled={!searchOpen} onChange={(event) => { setQuery(event.target.value); setVisibleCount(PAGE_SIZE); }} onKeyDown={(event) => { if (event.key === 'Escape') { setQuery(''); setSearchOpen(false); setVisibleCount(PAGE_SIZE); } }} />
            <button type="button" className="topic-gallery__search-close" aria-label="Close and clear search" disabled={!searchOpen} onClick={() => { setQuery(''); setSearchOpen(false); setVisibleCount(PAGE_SIZE); }}>
              <iconify-icon icon="lucide:x" aria-hidden="true"></iconify-icon>
            </button>
          </div>
          {filterGroups.map((group) => (
            <button key={group.id} ref={(element) => { filterRefs.current[group.id] = element; }} type="button" className="topic-gallery__filter-trigger resource-archive__filter-trigger" aria-label={`${group.label}: ${group.options.find((option) => option.value === group.selected)?.label ?? group.all}`} aria-expanded={activePanel === group.id} aria-controls={`resource-archive-${group.id}-options`} onClick={() => { setSearchOpen(false); setActivePanel(activePanel === group.id ? null : group.id); }}>
              {group.options.find((option) => option.value === group.selected)?.label ?? group.all}
            </button>
          ))}
        </div>
        {filterGroups.map((group) => (
          <div key={group.id} id={`resource-archive-${group.id}-options`} className={`topic-gallery__options${activePanel === group.id ? ' is-open' : ''}`} role="group" aria-label={group.label} aria-hidden={activePanel !== group.id}>
            {[{ value: '', label: group.all }, ...group.options].map((option) => (
              <button key={option.value || 'all'} type="button" className="design-badge design-badge--filter" aria-pressed={group.selected === option.value} disabled={activePanel !== group.id} onClick={() => { group.select(option.value); setVisibleCount(PAGE_SIZE); setActivePanel(null); filterRefs.current[group.id]?.focus(); }}>
                {option.label}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="resource-archive__results-bar">
        <p role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'resource' : 'resources'}{activeFilters ? ' found' : ''}</p>
        {activeFilters && <button type="button" onClick={clearFilters}>Clear filters</button>}
      </div>
      {filtered.length ? activeFilters ? (
        <div className="resource-archive__grid">
          {filtered.slice(0, visibleCount).map((item) => renderResource(item, false))}
        </div>
      ) : (
        <div className="resource-archive__groups">
          {archiveGroups.map((group) => (
            <section className="resource-archive__group" key={group.title}>
              <h2 className="resource-archive__group-title">{group.title}</h2>
              <div className="resource-archive__grid">{group.items.map((item: Resource) => renderResource(item, true))}</div>
            </section>
          ))}
        </div>
      ) : <div className="resource-archive__empty"><p>No resources match these filters.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
      {activeFilters && visibleCount < filtered.length && <div className="resource-archive__more"><button type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>Show more resources</button><span>Showing {Math.min(visibleCount, filtered.length)} of {filtered.length}</span></div>}
    </section>
  );
}
