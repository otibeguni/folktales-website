import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';

import type { IStory, IStoryList } from '@/types';
import CollectionHighlights, { type CollectionHighlight } from '@/components/CollectionHighlights';
import '@/styles/story-gallery.css';

const VALID_LANGUAGES = new Set(['en', 'bn']);
const CATEGORY_LABELS: Record<string, string> = {
  'Bengali Folktale': 'Folktales',
  'Bengal Legend': 'Legends',
  'Indigenous Folktale': 'Indigenous',
  'Puthi Literature': 'Puthi',
  'Bengali Translation': 'Translations',
  'Hindu Mythology': 'Mythology',
};
const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);

type StoryListState = {
  selectedLanguage: string;
  selectedCategory: string;
  searchQuery: string;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

const parseStoryListState = ({
  search,
  defaultLanguage,
  validCategories,
}: {
  search: string;
  defaultLanguage: string;
  validCategories: Set<string>;
}): StoryListState => {
  const params = new URLSearchParams(search);
  const language = params.get('language');
  const category = params.get('category');

  return {
    selectedLanguage:
      language && VALID_LANGUAGES.has(language) ? language : defaultLanguage,
    selectedCategory: category && validCategories.has(category) ? category : '',
    searchQuery: params.get('q')?.trim() ?? '',
  };
};

const coverUrl = (url: string | undefined, size: number) => {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com/') || !url.includes('/image/upload/')) {
    return url;
  }
  return url.replace(
    '/image/upload/',
    `/image/upload/f_auto,q_auto,w_${size},h_${size},c_fill/`,
  );
};

const storyHref = (story: IStory, path: string) =>
  `${story.language === 'bn' ? '/bn' : ''}/${path}/${story.slug}`;

const transitionName = (story: IStory) =>
  `story-${story.language}-${story.slug.replace(/[^a-z0-9-]/gi, '-')}`;

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const updateGalleryWithMotion = (update: () => void) => {
  const viewDocument = document as ViewTransitionDocument;
  if (!viewDocument.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }

  document.documentElement.classList.add('story-gallery-transition');
  const transition = viewDocument.startViewTransition(() => flushSync(update));
  void transition.finished.catch(() => {}).finally(() => {
    document.documentElement.classList.remove('story-gallery-transition');
  });
};

const detailTransform = (tile: DOMRect, pane: DOMRect) => {
  const x = tile.left + tile.width / 2 - (pane.left + pane.width / 2);
  const y = tile.top + tile.height / 2 - (pane.top + pane.height / 2);
  return `translate(${x}px, ${y}px) scale(${tile.width / pane.width}, ${tile.height / pane.height})`;
};

const StoryList = ({
  stories,
  collections,
  lang,
  labels,
  path,
}: {
  stories: IStoryList[];
  collections: CollectionHighlight[];
  lang: string;
  labels: { [key: string]: string };
  path: string;
}) => {
  const defaultLanguage = VALID_LANGUAGES.has(lang) ? lang : 'en';
  const categories = useMemo(() => {
    const values = new Set(
      stories.map(({ frontmatter }) => frontmatter.category).filter(Boolean),
    );
    return [...values].sort((left, right) => {
      const leftIndex = CATEGORY_ORDER.indexOf(left);
      const rightIndex = CATEGORY_ORDER.indexOf(right);
      return (leftIndex < 0 ? Infinity : leftIndex) -
        (rightIndex < 0 ? Infinity : rightIndex) || left.localeCompare(right);
    });
  }, [stories]);
  const validCategories = useMemo(() => new Set(categories), [categories]);
  const initialState = useRef<StoryListState | null>(null);
  if (!initialState.current) {
    initialState.current = parseStoryListState({
      search: typeof window === 'undefined' ? '' : window.location.search,
      defaultLanguage,
      validCategories,
    });
  }

  const [selectedLanguage, setSelectedLanguage] = useState(
    initialState.current.selectedLanguage,
  );
  const [selectedCategory, setSelectedCategory] = useState(
    initialState.current.selectedCategory,
  );
  const [searchQuery, setSearchQuery] = useState(initialState.current.searchQuery);
  const [visibleQuery, setVisibleQuery] = useState(
    initialState.current.searchQuery.toLocaleLowerCase(),
  );
  const [searchOpen, setSearchOpen] = useState(Boolean(initialState.current.searchQuery));
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeStory, setActiveStory] = useState<IStory | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const filterOptionsRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeTileRef = useRef<HTMLButtonElement | null>(null);
  const detailMovingRef = useRef(false);

  const filteredStories = useMemo(() => {
    const query = visibleQuery.trim().toLocaleLowerCase();
    return stories
      .map(({ frontmatter }) => frontmatter)
      .filter((story) => story.language === selectedLanguage)
      .filter((story) => !selectedCategory || story.category === selectedCategory)
      .filter((story) => {
        if (!query) return true;
        return [story.title, story.teaser, story.slug, story.category]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query);
      });
  }, [stories, selectedLanguage, selectedCategory, visibleQuery]);

  useEffect(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (query === visibleQuery) return;
    const timeout = window.setTimeout(() => {
      updateGalleryWithMotion(() => setVisibleQuery(query));
    }, 130);
    return () => window.clearTimeout(timeout);
  }, [searchQuery, visibleQuery]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedLanguage !== defaultLanguage) params.set('language', selectedLanguage);
    if (selectedCategory) params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    const nextUrl = params.size
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [defaultLanguage, searchQuery, selectedCategory, selectedLanguage]);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseStoryListState({
        search: window.location.search,
        defaultLanguage,
        validCategories,
      });
      setSelectedLanguage(next.selectedLanguage);
      setSelectedCategory(next.selectedCategory);
      setSearchQuery(next.searchQuery);
      setVisibleQuery(next.searchQuery.toLocaleLowerCase());
      setSearchOpen(Boolean(next.searchQuery));
      setFilterOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [defaultLanguage, validCategories]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (filterOpen) {
      filterOptionsRef.current
        ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        ?.focus();
    }
  }, [filterOpen]);

  const closeSearch = () => {
    updateGalleryWithMotion(() => {
      setSearchQuery('');
      setVisibleQuery('');
    });
    setSearchOpen(false);
  };

  const selectCategory = (category: string) => {
    updateGalleryWithMotion(() => setSelectedCategory(category));
    setFilterOpen(false);
    window.requestAnimationFrame(() => filterButtonRef.current?.focus());
  };

  const openStory = (story: IStory, tile: HTMLButtonElement) => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open || detailMovingRef.current) return;
    const tileRect = tile.getBoundingClientRect();
    activeTileRef.current = tile;
    flushSync(() => setActiveStory(story));
    tile.style.visibility = 'hidden';
    dialog.showModal();
    if (prefersReducedMotion()) return;

    detailMovingRef.current = true;
    const paneRect = dialog.getBoundingClientRect();
    const paneMotion = dialog.animate(
      [
        { transform: detailTransform(tileRect, paneRect), borderRadius: '4px' },
        { transform: 'translate(0, 0) scale(1)', borderRadius: '17px' },
      ],
      { duration: 500, easing: 'cubic-bezier(.18,.8,.18,1)', fill: 'both' },
    );
    const copyMotion = dialog.querySelector<HTMLElement>('.story-gallery__dialog-copy')
      ?.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.48 }, { opacity: 1 }],
        { duration: 500, easing: 'ease-out', fill: 'both' },
      );
    void paneMotion.finished.catch(() => {}).finally(() => {
      paneMotion.cancel();
      copyMotion?.cancel();
      detailMovingRef.current = false;
    });
  };

  const closeStory = async () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || detailMovingRef.current) return;
    const tile = activeTileRef.current;

    if (tile && !prefersReducedMotion()) {
      detailMovingRef.current = true;
      dialog.classList.add('is-closing');
      const paneRect = dialog.getBoundingClientRect();
      const tileRect = tile.getBoundingClientRect();
      const copyMotion = dialog.querySelector<HTMLElement>('.story-gallery__dialog-copy')
        ?.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 160, easing: 'ease-in', fill: 'forwards' },
        );
      const paneMotion = dialog.animate(
        [
          { transform: 'translate(0, 0) scale(1)', borderRadius: '17px' },
          { transform: detailTransform(tileRect, paneRect), borderRadius: '4px' },
        ],
        { duration: 400, easing: 'cubic-bezier(.65,0,.8,.2)', fill: 'both' },
      );
      await paneMotion.finished.catch(() => {});
      paneMotion.cancel();
      copyMotion?.cancel();
      dialog.classList.remove('is-closing');
    }

    dialog.close();
    if (tile) {
      tile.style.visibility = '';
      tile.focus();
    }
    activeTileRef.current = null;
    detailMovingRef.current = false;
    setActiveStory(null);
  };

  const selectedCategoryLabel = selectedCategory
    ? CATEGORY_LABELS[selectedCategory] ?? selectedCategory
    : 'All stories';

  return (
    <section className="story-gallery" aria-label="Stories">
      <div className={`story-gallery__header${searchOpen ? ' is-search-open' : ''}${filterOpen ? ' is-filter-open' : ''}`}>
        <div className="story-gallery__heading-row">
          <h1>Stories</h1>
        </div>

        <CollectionHighlights collections={collections} itemName="story" />
        <h2 className="collection-highlights__listing-heading">All stories</h2>
        <div className="story-gallery__controls">
          <div className={`story-gallery__search${searchOpen ? ' is-open' : ''}${searchQuery.trim() ? ' has-query' : ''}`}>
            <button
              type="button"
              className="story-gallery__search-trigger"
              aria-label={labels.searchLabel}
              aria-expanded={searchOpen}
              aria-controls="story-gallery-search-input"
              onClick={() => {
                setFilterOpen(false);
                if (searchOpen) searchRef.current?.focus();
                else setSearchOpen(true);
              }}
            >
              <iconify-icon icon="lucide:search" aria-hidden="true"></iconify-icon>
            </button>
            <input
              ref={searchRef}
              id="story-gallery-search-input"
              type="search"
              aria-label={labels.searchLabel}
              placeholder="Search stories…"
              value={searchQuery}
              disabled={!searchOpen}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  closeSearch();
                }
              }}
            />
            <button
              type="button"
              className="story-gallery__search-close"
              aria-label="Close search"
              disabled={!searchOpen}
              onClick={closeSearch}
            >
              <iconify-icon icon="lucide:x" aria-hidden="true"></iconify-icon>
            </button>
          </div>

          <div className={`story-gallery__filter${filterOpen ? ' is-open' : ''}`}>
            <button
              ref={filterButtonRef}
              type="button"
              className="story-gallery__filter-current"
              aria-label={`${labels.categoryLabel}: ${selectedCategoryLabel}`}
              aria-expanded={filterOpen}
              disabled={filterOpen}
              onClick={() => {
                setSearchOpen(false);
                setFilterOpen(true);
              }}
            >
              {selectedCategoryLabel}
            </button>
            <div ref={filterOptionsRef} className="story-gallery__filter-options" role="group" aria-label={labels.categoryLabel}>
              {['', ...categories].map((category) => (
                <button
                  key={category || 'all'}
                  type="button"
                  className="design-badge design-badge--filter"
                  aria-pressed={selectedCategory === category}
                  disabled={!filterOpen}
                  onClick={() => selectCategory(category)}
                >
                  {category ? CATEGORY_LABELS[category] ?? category : 'All stories'}
                </button>
              ))}
            </div>
          </div>

          <div className="story-gallery__language" role="group" aria-label={labels.languageLabel}>
            <button
              type="button"
              className={selectedLanguage === 'en' ? 'is-active' : ''}
              aria-pressed={selectedLanguage === 'en'}
              onClick={() => updateGalleryWithMotion(() => setSelectedLanguage('en'))}
            >
              <span className="story-gallery__language-full">English</span>
              <span className="story-gallery__language-short">EN</span>
            </button>
            <button
              type="button"
              className={selectedLanguage === 'bn' ? 'is-active' : ''}
              aria-pressed={selectedLanguage === 'bn'}
              onClick={() => updateGalleryWithMotion(() => setSelectedLanguage('bn'))}
            >
              বাংলা
            </button>
          </div>
        </div>
      </div>

      {filteredStories.length > 0 ? (
        <div className="story-gallery__image-field">
          <div className="story-gallery__grid" aria-label="Story covers">
            {filteredStories.map((story) => (
              <button
                key={`${story.language}-${story.slug}`}
                type="button"
                className="story-gallery__tile"
                style={{ viewTransitionName: transitionName(story) } as CSSProperties}
                aria-label={`Preview ${story.title}`}
                onClick={(event) => openStory(story, event.currentTarget)}
              >
                {story.cover_image ? (
                  <img src={coverUrl(story.cover_image, 480)} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="story-gallery__image-fallback" aria-hidden="true">{story.title}</span>
                )}
                <span className="story-gallery__tile-caption">
                  <span className="story-gallery__tile-title">{story.title}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="story-gallery__empty" role="status">
          <p>{labels.noStoriesFoundLabel}</p>
          <button
            type="button"
            onClick={() => {
              updateGalleryWithMotion(() => {
                setSelectedCategory('');
                setSearchQuery('');
                setVisibleQuery('');
              });
              setSearchOpen(false);
              setFilterOpen(false);
            }}
          >
            {labels.clearFiltersLabel}
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="story-gallery__dialog"
        aria-labelledby="story-gallery-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          void closeStory();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) void closeStory();
        }}
      >
        {activeStory && (
          <>
            <img src={coverUrl(activeStory.cover_image, 920)} alt="" />
            <button
              type="button"
              className="story-gallery__dialog-close"
              aria-label="Close story preview"
              onClick={() => void closeStory()}
            >
              <iconify-icon icon="lucide:x" aria-hidden="true"></iconify-icon>
            </button>
            <div className="story-gallery__dialog-copy">
              <h2 id="story-gallery-dialog-title">{activeStory.title}</h2>
              <p className="story-gallery__dialog-category">{activeStory.category}</p>
              <p className="story-gallery__dialog-teaser">{activeStory.teaser}</p>
              <a href={storyHref(activeStory, path)} className="story-gallery__read-link">
                <iconify-icon icon="lucide:book-open-text" aria-hidden="true"></iconify-icon> Read story
              </a>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
};

export default StoryList;
