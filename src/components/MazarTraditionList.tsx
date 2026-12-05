import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { IMazarTraditionListItem } from '@/types';
import '@/styles/mazar-gallery.css';

type Tradition = Pick<IMazarTraditionListItem, 'slug' | 'title' | 'summary'>;
const ACCENTS = ['purple', 'blue', 'magenta', 'yellow'];

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const MazarTraditionList = ({
  traditions,
  title,
}: {
  traditions: Tradition[];
  title: string;
}) => {
  const [activeTradition, setActiveTradition] = useState<Tradition | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [bodyHtml, setBodyHtml] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeTileRef = useRef<HTMLButtonElement | null>(null);
  const detailMovingRef = useRef(false);

  const openTradition = (tradition: Tradition, index: number, tile: HTMLButtonElement) => {
    const dialog = dialogRef.current;
    const template = document.getElementById(`mazar-tradition-body-${tradition.slug}`);
    if (!dialog || dialog.open || detailMovingRef.current ||
      !(template instanceof HTMLTemplateElement)) return;

    activeTileRef.current = tile;
    // The template contains Markdown rendered by Astro from this repository.
    flushSync(() => {
      setActiveTradition(tradition);
      setActiveIndex(index);
      setBodyHtml(template.innerHTML);
    });
    dialog.showModal();
    if (prefersReducedMotion()) return;

    detailMovingRef.current = true;
    const paneMotion = dialog.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 240, easing: 'ease-out', fill: 'both' },
    );
    const copyMotion = dialog.querySelector<HTMLElement>('.mazar-gallery__dialog-scroll')
      ?.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }],
        { duration: 240, easing: 'ease-out', fill: 'both' },
      );
    void paneMotion.finished.catch(() => {}).finally(() => {
      paneMotion.cancel();
      copyMotion?.cancel();
      detailMovingRef.current = false;
    });
  };

  const closeTradition = async () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || detailMovingRef.current) return;
    const tile = activeTileRef.current;

    if (tile && !prefersReducedMotion()) {
      detailMovingRef.current = true;
      dialog.classList.add('is-closing');
      const copyMotion = dialog.querySelector<HTMLElement>('.mazar-gallery__dialog-scroll')
        ?.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 160, easing: 'ease-in', fill: 'forwards' },
        );
      const paneMotion = dialog.animate(
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(8px)' },
        ],
        { duration: 180, easing: 'ease-in', fill: 'both' },
      );
      await paneMotion.finished.catch(() => {});
      paneMotion.cancel();
      copyMotion?.cancel();
      dialog.classList.remove('is-closing');
    }

    dialog.close();
    if (tile) {
      tile.focus();
    }
    activeTileRef.current = null;
    detailMovingRef.current = false;
    setActiveTradition(null);
    setBodyHtml('');
  };

  return (
    <section className="mazar-gallery" aria-label={title}>
      <div className="mazar-gallery__header">
        <h1>{title}</h1>
      </div>

      {traditions.length > 0 ? (
        <div className="mazar-gallery__field">
          <div className="mazar-gallery__grid" aria-label="Mazar traditions">
            {traditions.map((tradition, index) => (
              <button
                key={tradition.slug}
                type="button"
                className="mazar-gallery__tile"
                aria-label={`Read ${tradition.title}`}
                onClick={(event) => openTradition(tradition, index, event.currentTarget)}
              >
                <span className="mazar-gallery__item-copy">
                  <span className="mazar-gallery__tile-title">{tradition.title}</span>
                  <span className="mazar-gallery__item-summary">{tradition.summary}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="mazar-gallery__empty">No traditions are available yet.</p>
      )}

      <dialog
        ref={dialogRef}
        className={`mazar-gallery__dialog mazar-gallery__dialog--${ACCENTS[activeIndex % ACCENTS.length]}`}
        aria-labelledby="mazar-gallery-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          void closeTradition();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) void closeTradition();
        }}
      >
        {activeTradition && (
          <>
            <button
              type="button"
              className="mazar-gallery__dialog-close"
              aria-label="Close tradition"
              onClick={() => void closeTradition()}
            >
              <iconify-icon icon="lucide:x" aria-hidden="true"></iconify-icon>
            </button>
            <div className="mazar-gallery__dialog-scroll">
              <h2 id="mazar-gallery-dialog-title">{activeTradition.title}</h2>
              <p className="mazar-gallery__dialog-summary">{activeTradition.summary}</p>
              <div
                className="mazar-gallery__dialog-body"
                dangerouslySetInnerHTML={{ __html: bodyHtml }}
              />
            </div>
          </>
        )}
      </dialog>
    </section>
  );
};

export default MazarTraditionList;
