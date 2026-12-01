import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { SourceItemAlt } from '@/types';
import '@/styles/book-gallery.css';

const PAGE_SIZE = 36;
const DEFAULT_LANGUAGE = 'bn';
const ACCENTS = ['purple', 'blue', 'magenta', 'yellow'];
const VALID_LANGUAGES = new Set(['bn', 'en']);
const VALID_AVAILABILITY = new Set(['read-online', 'purchase']);

type Filters = {
  language: string;
  availability: string;
  category: string;
  query: string;
  page: number;
};

const defaultFilters: Filters = {
  language: DEFAULT_LANGUAGE,
  availability: '',
  category: '',
  query: '',
  page: 1,
};

const getOptionValue = (value: unknown) => {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'value' in value) {
    const nestedValue = (value as { value?: unknown }).value;
    return typeof nestedValue === 'string' ? nestedValue : '';
  }
  return '';
};

const parseFilters = (search: string, validCategories: Set<string>): Filters => {
  const params = new URLSearchParams(search);
  const language = params.get('language') ?? '';
  const availability = params.get('availability') ?? '';
  const category = params.get('category') ?? '';
  const parsedPage = Number.parseInt(params.get('page') ?? '1', 10);
  return {
    language: VALID_LANGUAGES.has(language) ? language : DEFAULT_LANGUAGE,
    availability: VALID_AVAILABILITY.has(availability) ? availability : '',
    category: validCategories.has(category) ? category : '',
    query: params.get('q')?.trim() ?? '',
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
};

const updateWithMotion = (update: () => void) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  const previous = new Map<string, DOMRect>();
  document.querySelectorAll<HTMLAnchorElement>('.book-gallery__tile').forEach((tile) => {
    previous.set(tile.getAttribute('href') ?? '', tile.getBoundingClientRect());
    tile.getAnimations().forEach((animation) => animation.cancel());
  });
  flushSync(update);
  document.querySelectorAll<HTMLAnchorElement>('.book-gallery__tile').forEach((tile) => {
    const rect = tile.getBoundingClientRect();
    if (rect.bottom < -80 || rect.top > window.innerHeight + 80) return;
    const prior = previous.get(tile.getAttribute('href') ?? '');
    if (!prior) {
      tile.animate([
        { opacity: 0, transform: 'scale(.96)' },
        { opacity: 1, transform: 'scale(1)' },
      ], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' });
      return;
    }
    const x = prior.left - rect.left;
    const y = prior.top - rect.top;
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
    tile.animate([
      { transform: `translate(${x}px, ${y}px)` },
      { transform: 'translate(0, 0)' },
    ], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
  });
};

const bookAccent = (slug: string) => {
  let hash = 0;
  for (const character of slug) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return ACCENTS[Math.abs(hash) % ACCENTS.length];
};

const BookList = ({ books, labels }: {
  books: SourceItemAlt[];
  labels: {
    pageTitle: string;
    resultsLabel: string;
    searchLabel: string;
    searchPlaceholder: string;
    languageLabel: string;
    availabilityLabel: string;
    categoryLabel: string;
    clearFiltersLabel: string;
    allAvailabilityLabel: string;
    freeLabel: string;
    paidLabel: string;
    allCategoryLabel: string;
    noBooksFoundLabel: string;
  };
}) => {
  const categories = useMemo(() => Array.from(new Set(
    books.map((book) => getOptionValue(book.category)).filter(Boolean),
  )).sort((a, b) => a.localeCompare(b)), [books]);
  const validCategories = useMemo(() => new Set(categories), [categories]);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [visibleQuery, setVisibleQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initial = parseFilters(window.location.search, validCategories);
    setFilters(initial);
    setVisibleQuery(initial.query.toLocaleLowerCase());
    setSearchOpen(Boolean(initial.query));
    setReady(true);
  }, [validCategories]);

  useEffect(() => {
    if (!ready) return;
    const normalized = filters.query.trim().toLocaleLowerCase();
    if (normalized === visibleQuery) return;
    const timeout = window.setTimeout(() => updateWithMotion(() => setVisibleQuery(normalized)), 130);
    return () => window.clearTimeout(timeout);
  }, [filters.query, ready, visibleQuery]);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (filters.language !== DEFAULT_LANGUAGE) params.set('language', filters.language);
    if (filters.availability) params.set('availability', filters.availability);
    if (filters.category) params.set('category', filters.category);
    if (filters.query.trim()) params.set('q', filters.query.trim());
    if (filters.page > 1) params.set('page', String(filters.page));
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [filters, ready]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseFilters(window.location.search, validCategories);
      updateWithMotion(() => {
        setFilters(next);
        setVisibleQuery(next.query.toLocaleLowerCase());
      });
      setSearchOpen(Boolean(next.query));
      setCategoriesOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [validCategories]);

  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);

  useEffect(() => {
    if (!categoriesOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!categoriesRef.current?.contains(event.target as Node)) setCategoriesOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCategoriesOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [categoriesOpen]);

  const filteredBooks = useMemo(() => books.filter((book) => {
    if (getOptionValue(book.language) !== filters.language) return false;
    if (filters.availability && getOptionValue(book.availability) !== filters.availability) return false;
    if (filters.category && getOptionValue(book.category) !== filters.category) return false;
    if (!visibleQuery) return true;
    return [book.name, book.slug, book.author ?? '']
      .join(' ').toLocaleLowerCase().includes(visibleQuery);
  }), [books, filters.language, filters.availability, filters.category, visibleQuery]);
  const visibleBooks = filteredBooks.slice(0, filters.page * PAGE_SIZE);

  const changeFilter = (changes: Partial<Filters>) => updateWithMotion(() =>
    setFilters((current) => ({ ...current, ...changes, page: 1 })));
  const clearFilters = () => {
    updateWithMotion(() => {
      setFilters(defaultFilters);
      setVisibleQuery('');
    });
    setSearchOpen(false);
  };

  return (
    <section className="book-gallery" aria-label={labels.pageTitle}>
      <div className="book-gallery__header">
        <div className="book-gallery__heading-row">
          <h1>{labels.pageTitle}</h1>
          <span className="book-gallery__count" aria-live="polite">
            {filteredBooks.length} {labels.resultsLabel}
          </span>
        </div>
        <div className="book-gallery__controls">
          <div className={`book-gallery__search${searchOpen ? ' is-open' : ''}${filters.query ? ' has-query' : ''}`}>
            <button type="button" className="book-gallery__search-trigger"
              aria-label={labels.searchLabel} aria-expanded={searchOpen}
              aria-controls="book-gallery-search-input"
              onClick={() => searchOpen ? searchRef.current?.focus() : setSearchOpen(true)}>
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            </button>
            <input ref={searchRef} id="book-gallery-search-input" type="search"
              aria-label={labels.searchLabel} placeholder={labels.searchPlaceholder}
              value={filters.query} disabled={!searchOpen}
              onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value, page: 1 }))} />
            <button type="button" className="book-gallery__search-close"
              aria-label="Close and clear search" disabled={!searchOpen}
              onClick={() => {
                updateWithMotion(() => {
                  setFilters((current) => ({ ...current, query: '', page: 1 }));
                  setVisibleQuery('');
                });
                setSearchOpen(false);
              }}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>

          <div className="book-gallery__availability" role="group" aria-label={labels.availabilityLabel}>
            {[
              { value: '', label: labels.allAvailabilityLabel },
              { value: 'read-online', label: labels.freeLabel },
              { value: 'purchase', label: labels.paidLabel },
            ].map((option) => (
              <button key={option.value || 'all'} type="button"
                className={filters.availability === option.value ? 'is-active' : ''}
                aria-label={option.label} aria-pressed={filters.availability === option.value}
                onClick={() => changeFilter({ availability: option.value })}>
                {option.label}
              </button>
            ))}
          </div>

          <div className="book-gallery__language" role="group" aria-label={labels.languageLabel}>
            {[
              { value: 'bn', label: 'বাংলা' },
              { value: 'en', label: 'English' },
            ].map((option) => (
              <button key={option.value} type="button" className={filters.language === option.value ? 'is-active' : ''}
                aria-label={option.value === 'bn' ? 'Bengali' : 'English'}
                aria-pressed={filters.language === option.value}
                onClick={() => changeFilter({ language: option.value })}>
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div ref={categoriesRef} className={`book-gallery__categories${categoriesOpen ? ' is-open' : ''}`}>
          <button type="button" className="book-gallery__category-current"
            aria-label={`${labels.categoryLabel}: ${filters.category || labels.allCategoryLabel}`}
            aria-expanded={categoriesOpen} aria-controls="book-gallery-category-options"
            onClick={() => setCategoriesOpen((open) => !open)}>
            {filters.category || labels.allCategoryLabel}
          </button>
          <div id="book-gallery-category-options" className="book-gallery__category-options-wrap"
            aria-hidden={!categoriesOpen}>
            <div className="book-gallery__category-options" role="group" aria-label={labels.categoryLabel}>
              {['', ...categories].filter((category) => category !== filters.category).map((category) => (
                <button key={category || 'all'} type="button" disabled={!categoriesOpen}
                  onClick={() => {
                    changeFilter({ category });
                    setCategoriesOpen(false);
                  }}>
                  {category || labels.allCategoryLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {visibleBooks.length > 0 ? (
        <div className="book-gallery__field">
          <div className="book-gallery__grid" aria-label="Book covers">
            {visibleBooks.map((book, index) => (
              <a key={book.slug} href={book.detailHref || `/books/${book.slug}`}
                className={`book-gallery__tile${book.cover_image ? '' : ` book-gallery__tile--fallback book-gallery__tile--${bookAccent(book.slug)}`}`}
                aria-label={`View ${book.name}`}>
                {book.cover_image ? (
                  <>
                    <img src={book.cover_image} alt="" loading={index < 12 ? 'eager' : 'lazy'} decoding="async" />
                    <span className="book-gallery__caption">
                      <strong>{book.name}</strong>
                      {book.author && <small>{book.author}</small>}
                    </span>
                  </>
                ) : (
                  <span className="book-gallery__fallback">
                    <strong>{book.name}</strong>
                    {book.author && <small>{book.author}</small>}
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div className="book-gallery__empty" role="status">
          <p>{labels.noBooksFoundLabel}</p>
          <button type="button" onClick={clearFilters}>{labels.clearFiltersLabel}</button>
        </div>
      )}

      {visibleBooks.length < filteredBooks.length && (
        <div className="book-gallery__more">
          <button type="button" onClick={() => updateWithMotion(() =>
            setFilters((current) => ({ ...current, page: current.page + 1 })))}>
            Show more books
          </button>
          <span>{visibleBooks.length} of {filteredBooks.length}</span>
        </div>
      )}
    </section>
  );
};

export default BookList;
