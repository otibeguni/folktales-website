import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { IMazarTraditionListItem } from '@/types';
import '@/styles/mazar-gallery.css';

type Tradition = Pick<IMazarTraditionListItem, 'slug' | 'title' | 'summary'>;
const ACCENTS = ['purple', 'blue', 'magenta', 'yellow'];

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const detailTransform = (tile: DOMRect, pane: DOMRect) => {
  const x = tile.left + tile.width / 2 - (pane.left + pane.width / 2);
  const y = tile.top + tile.height / 2 - (pane.top + pane.height / 2);
  return `translate(${x}px, ${y}px) scale(${tile.width / pane.width}, ${tile.height / pane.height})`;
};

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

    const tileRect = tile.getBoundingClientRect();
    activeTileRef.current = tile;
    // The template contains Markdown rendered by Astro from this repository.
    flushSync(() => {
      setActiveTradition(tradition);
      setActiveIndex(index);
      setBodyHtml(template.innerHTML);
    });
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
    const copyMotion = dialog.querySelector<HTMLElement>('.mazar-gallery__dialog-scroll')
      ?.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }],
        { duration: 500, easing: 'ease-out', fill: 'both' },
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
      const paneRect = dialog.getBoundingClientRect();
      const tileRect = tile.getBoundingClientRect();
      const copyMotion = dialog.querySelector<HTMLElement>('.mazar-gallery__dialog-scroll')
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
    setActiveTradition(null);
    setBodyHtml('');
  };

  return (
    <section className="mazar-gallery" aria-label={title}>
      <div className="mazar-gallery__header">
        <h1>{title}</h1>
        <span className="mazar-gallery__count">
          {traditions.length} {traditions.length === 1 ? 'tradition' : 'traditions'}
        </span>
      </div>

      {traditions.length > 0 ? (
        <div className="mazar-gallery__field">
          <div className="mazar-gallery__grid" aria-label="Mazar tradition covers">
            {traditions.map((tradition, index) => (
              <button
                key={tradition.slug}
                type="button"
                className={`mazar-gallery__tile mazar-gallery__tile--${ACCENTS[index % ACCENTS.length]}`}
                aria-label={`Read ${tradition.title}`}
                onClick={(event) => openTradition(tradition, index, event.currentTarget)}
              >
                <span className="mazar-gallery__tile-title">{tradition.title}</span>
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
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            <div className="mazar-gallery__dialog-scroll">
              <p className="mazar-gallery__dialog-label">Mazar tradition</p>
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
