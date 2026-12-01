import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import '@/styles/vintage-gallery.css';

const ILLUSTRATIONS_API_URL =
  'https://otibeguni-illustrations-api.dry-glitter-f649.workers.dev/api/images?limit=500';

interface IllustrationItem {
  key: string;
  filename: string;
  thumbnailUrl: string;
  fullUrl: string;
}

interface GalleryResponse {
  items?: IllustrationItem[];
}

type ImageSize = { width: number; height: number };

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const tileToDialogTransform = (tile: DOMRect, pane: DOMRect) => {
  const x = tile.left + tile.width / 2 - pane.left - pane.width / 2;
  const y = tile.top + tile.height / 2 - pane.top - pane.height / 2;
  return `translate(${x}px, ${y}px) scale(${tile.width / pane.width}, ${tile.height / pane.height})`;
};

const VintageIllustrationsGallery = () => {
  const [items, setItems] = useState<IllustrationItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const activeTileRef = useRef<HTMLButtonElement | null>(null);
  const tileRefs = useRef(new Map<number, HTMLButtonElement>());
  const dimensionsRef = useRef(new Map<string, ImageSize>());
  const movingRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    const loadImages = async () => {
      try {
        const response = await fetch(ILLUSTRATIONS_API_URL, { signal: controller.signal });
        if (!response.ok) throw new Error(`Illustrations request failed: ${response.status}`);
        const data = (await response.json()) as GalleryResponse;
        const nextItems = Array.isArray(data.items) ? data.items : [];
        setItems(nextItems);
        setStatus(nextItems.length ? 'ready' : 'empty');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    };

    void loadImages();
    return () => controller.abort();
  }, [reloadToken]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [selectedIndex]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      activeTileRef.current?.style.removeProperty('visibility');
    };
  }, []);

  const loadFullImage = (item: IllustrationItem): Promise<ImageSize> => {
    const cached = dimensionsRef.current.get(item.key);
    if (cached) return Promise.resolve(cached);

    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        const size = { width: image.naturalWidth, height: image.naturalHeight };
        dimensionsRef.current.set(item.key, size);
        resolve(size);
      };
      image.onerror = () => reject(new Error('Illustration could not be loaded'));
      image.src = item.fullUrl;
    });
  };

  const sizeDialog = ({ width, height }: ImageSize) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const scale = Math.min((window.innerWidth - 24) / width, (window.innerHeight - 24) / height);
    dialog.style.width = `${Math.round(width * scale)}px`;
    dialog.style.height = `${Math.round(height * scale)}px`;
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const selected = items[selectedIndex];
    const size = selected && dimensionsRef.current.get(selected.key);
    if (!size) return;
    const onResize = () => sizeDialog(size);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [selectedIndex, items]);

  const openIllustration = async (index: number, tile: HTMLButtonElement) => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open || movingRef.current) return;
    movingRef.current = true;
    const requestId = ++requestIdRef.current;
    setLoadingIndex(index);
    setLoadError('');

    try {
      const size = await loadFullImage(items[index]);
      if (requestId !== requestIdRef.current) return;
      sizeDialog(size);
      const tileRect = tile.getBoundingClientRect();
      activeTileRef.current = tile;
      flushSync(() => {
        setSelectedIndex(index);
        setLoadingIndex(null);
      });
      tile.style.visibility = 'hidden';
      dialog.showModal();
      closeButtonRef.current?.focus();

      if (!reducedMotion()) {
        const paneRect = dialog.getBoundingClientRect();
        const motion = dialog.animate([
          { transform: tileToDialogTransform(tileRect, paneRect), opacity: .65 },
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        ], { duration: 480, easing: 'cubic-bezier(.18,.8,.18,1)', fill: 'both' });
        await motion.finished.catch(() => {});
        motion.cancel();
      }
    } catch {
      setLoadingIndex(null);
      setLoadError('This illustration could not be opened. Please try again.');
    } finally {
      movingRef.current = false;
    }
  };

  const closeIllustration = async () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || movingRef.current) return;
    movingRef.current = true;
    const tile = activeTileRef.current;
    const tileRect = tile?.getBoundingClientRect();
    const tileVisible = tileRect && tileRect.bottom > 0 && tileRect.top < window.innerHeight;

    if (!reducedMotion()) {
      dialog.classList.add('is-closing');
      const paneRect = dialog.getBoundingClientRect();
      const motion = dialog.animate(tileVisible && tileRect ? [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: tileToDialogTransform(tileRect, paneRect), opacity: .65 },
      ] : [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(.96)' },
      ], { duration: 380, easing: 'cubic-bezier(.65,0,.8,.2)', fill: 'both' });
      await motion.finished.catch(() => {});
      motion.cancel();
      dialog.classList.remove('is-closing');
    }

    dialog.close();
    if (tile) {
      tile.style.visibility = '';
      tile.focus();
    }
    activeTileRef.current = null;
    setSelectedIndex(null);
    setLoadError('');
    movingRef.current = false;
  };

  const stepIllustration = async (direction: number) => {
    const dialog = dialogRef.current;
    if (!dialog?.open || selectedIndex === null || movingRef.current || items.length < 2) return;
    movingRef.current = true;
    const nextIndex = (selectedIndex + direction + items.length) % items.length;
    const requestId = ++requestIdRef.current;
    setLoadingIndex(nextIndex);
    setLoadError('');

    try {
      const size = await loadFullImage(items[nextIndex]);
      if (requestId !== requestIdRef.current) return;
      activeTileRef.current?.style.removeProperty('visibility');
      const nextTile = tileRefs.current.get(nextIndex) ?? null;
      nextTile?.style.setProperty('visibility', 'hidden');
      activeTileRef.current = nextTile;
      sizeDialog(size);
      setSelectedIndex(nextIndex);
      setLoadingIndex(null);
    } catch {
      setLoadingIndex(null);
      setLoadError('This illustration could not be loaded. Please try again.');
    } finally {
      movingRef.current = false;
    }
  };

  const selectedItem = selectedIndex === null ? null : items[selectedIndex];

  return (
    <section className="vintage-gallery" aria-label="Vintage Illustrations">
      <div className="vintage-gallery__header">
        <h1>Vintage Illustrations</h1>
        {status === 'ready' && <span>{items.length} illustrations</span>}
      </div>

      {status === 'loading' && <div className="vintage-gallery__status" role="status">Loading illustrations…</div>}
      {status === 'error' && (
        <div className="vintage-gallery__status" role="alert">
          <p>Illustrations could not be loaded.</p>
          <button type="button" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </div>
      )}
      {status === 'empty' && <div className="vintage-gallery__status" role="status">No illustrations found.</div>}
      {loadError && selectedIndex === null && <p className="vintage-gallery__load-error" role="alert">{loadError}</p>}

      {status === 'ready' && (
        <div className="vintage-gallery__field">
          <div className="vintage-gallery__grid" aria-label="Illustration thumbnails">
            {items.map((item, index) => (
              <button key={item.key} type="button"
                ref={(element) => {
                  if (element) tileRefs.current.set(index, element);
                  else tileRefs.current.delete(index);
                }}
                className={`vintage-gallery__tile${loadingIndex === index ? ' is-loading' : ''}`}
                aria-label={`Open illustration ${index + 1} of ${items.length}`}
                aria-busy={loadingIndex === index}
                onClick={(event) => void openIllustration(index, event.currentTarget)}>
                <img src={item.thumbnailUrl} alt="" loading={index < 18 ? 'eager' : 'lazy'} decoding="async" />
                {loadingIndex === index && <span className="vintage-gallery__tile-loading">Loading…</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <dialog ref={dialogRef} className="vintage-gallery__dialog"
        aria-label={selectedIndex === null ? 'Vintage illustration' : `Illustration ${selectedIndex + 1} of ${items.length}`}
        onCancel={(event) => {
          event.preventDefault();
          void closeIllustration();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) void closeIllustration();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            void stepIllustration(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}>
        {selectedItem && (
          <>
            <img key={selectedItem.key} src={selectedItem.fullUrl} alt={`Vintage illustration ${selectedIndex! + 1}`} />
            <button ref={closeButtonRef} type="button" className="vintage-gallery__dialog-close"
              aria-label="Close illustration" onClick={() => void closeIllustration()}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            {items.length > 1 && (
              <>
                <button type="button" className="vintage-gallery__dialog-arrow vintage-gallery__dialog-arrow--previous"
                  aria-label="Previous illustration" onClick={() => void stepIllustration(-1)}>
                  <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                </button>
                <button type="button" className="vintage-gallery__dialog-arrow vintage-gallery__dialog-arrow--next"
                  aria-label="Next illustration" onClick={() => void stepIllustration(1)}>
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
              </>
            )}
            <span className="vintage-gallery__dialog-count" aria-live="polite">
              {loadingIndex !== null ? 'Loading…' : `${selectedIndex! + 1} / ${items.length}`}
            </span>
            {loadError && <p className="vintage-gallery__dialog-error" role="alert">{loadError}</p>}
          </>
        )}
      </dialog>
    </section>
  );
};

export default VintageIllustrationsGallery;
