import { useEffect, useRef, useState, type CSSProperties } from "react";
import type Muuri from "muuri";
import TileCarousel from "@/components/blog/TileCarousel";

import type { HomepageResolvedTile } from "@/types/homepage";
import "@/styles/homepage-masonry.css";

type HomepageMasonryProps = {
  tiles: HomepageResolvedTile[];
  recentTiles?: HomepageResolvedTile[];
  editable?: boolean;
  onEdit?: (tileId: string) => void;
  onRemove?: (tileId: string) => void;
  onReorder?: (tileIds: string[]) => void;
  ariaLabel?: string;
  emptyMessage?: string;
};

export default function HomepageMasonry({
  tiles,
  recentTiles = [],
  editable = false,
  onEdit,
  onRemove,
  onReorder,
  ariaLabel,
  emptyMessage = 'No homepage tiles have been selected yet.',
}: HomepageMasonryProps) {
  const gridElementRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<Muuri | null>(null);
  const onReorderRef = useRef(onReorder);
  const enteredRef = useRef(false);
  const [isMuuriActive, setIsMuuriActive] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const tileOrderKey = tiles.map((tile) => tile.id).join("|");
  const tileContentKey = tiles
    .map((tile) => `${tile.id}:${tile.title}:${tile.description}:${tile.image ?? ""}`)
    .join("|");

  useEffect(() => {
    onReorderRef.current = onReorder;
  }, [onReorder]);

  useEffect(() => {
    const gridElement = gridElementRef.current;
    if (!gridElement) return;

    if (!editable) {
      gridElement.classList.remove("is-muuri");
      setIsMuuriActive(false);
      setIsReady(true);
      return;
    }

    let cancelled = false;
    let grid: Muuri | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeTimer: number | undefined;

    void import("muuri").then(({ default: MuuriConstructor }) => {
      if (cancelled) return;

      // Muuri can temporarily move elements outside React's expected order
      // during a drag. Remove any obsolete or duplicate nodes before creating
      // the next grid instance so a simultaneous edit cannot leave a ghost tile.
      const expectedTileIds = new Set(tiles.map((tile) => tile.id));
      const mountedTileIds = new Set<string>();
      gridElement.querySelectorAll<HTMLElement>(".homepage-masonry-item").forEach((item) => {
        const tileId = item.dataset.tileId;
        if (!tileId || !expectedTileIds.has(tileId) || mountedTileIds.has(tileId)) {
          item.remove();
          return;
        }
        mountedTileIds.add(tileId);
      });

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gridElement.classList.add("is-muuri");
      setIsMuuriActive(true);
      grid = new MuuriConstructor(gridElement, {
        items: ".homepage-masonry-item",
        dragEnabled: editable,
        dragHandle: ".homepage-tile-shell",
        dragStartPredicate: (item, event) => {
          const target = event.srcEvent?.target;
          if (target instanceof Element && target.closest(".homepage-tile-actions, .homepage-tile-bookmark-link")) {
            return false;
          }
          return MuuriConstructor.ItemDrag.defaultStartPredicate(item, event, {
            distance: 5,
            delay: 0,
          });
        },
        dragSort: true,
        dragSortPredicate: {
          threshold: 50,
          action: "move",
        },
        dragRelease: {
          duration: reducedMotion ? 0 : 260,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
        layout: {
          fillGaps: false,
          horizontal: false,
          alignRight: false,
          alignBottom: false,
          rounding: false,
        },
        layoutDuration: reducedMotion ? 0 : 360,
        layoutEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
        layoutOnResize: 120,
      });

      gridRef.current = grid;

      const markReady = () => {
        if (!enteredRef.current) {
          enteredRef.current = true;
          setIsReady(true);
        }
      };

      grid.on("layoutEnd", markReady);
      grid.on("dragEnd", () => {
        if (!grid) return;
        grid.synchronize();
        const nextOrder = grid.getItems().flatMap((item) => {
          const id = item.getElement()?.getAttribute("data-tile-id");
          return id ? [id] : [];
        });
        onReorderRef.current?.(nextOrder);
      });

      grid.refreshItems().layout(true, markReady);

      // The site navigation changes the content column width without resizing
      // the browser window. Muuri only observes window resizes itself, so watch
      // the grid as well and recompute item widths after its container settles.
      if (typeof ResizeObserver !== "undefined") {
        let previousWidth = gridElement.getBoundingClientRect().width;
        resizeObserver = new ResizeObserver(([entry]) => {
          const nextWidth = entry?.contentRect.width ?? 0;
          if (!grid || Math.abs(nextWidth - previousWidth) < 0.5) return;
          previousWidth = nextWidth;
          window.clearTimeout(resizeTimer);
          resizeTimer = window.setTimeout(() => {
            grid?.refreshItems().layout();
          }, 100);
        });
        resizeObserver.observe(gridElement);
      }
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      window.clearTimeout(resizeTimer);
      // Keep React-owned elements in the DOM. Removing them here leaves React
      // holding stale nodes with Muuri transforms after an effect restart.
      grid?.destroy();
      gridRef.current = null;
      gridElement.classList.remove("is-muuri");
    };
  }, [editable, tileOrderKey]);

  useEffect(() => {
    gridRef.current?.refreshItems().layout();
  }, [tileContentKey]);

  const refreshLayout = () => {
    gridRef.current?.refreshItems().layout();
  };

  if (tiles.length === 0 && recentTiles.length === 0) {
    return (
      <div className="rounded-[1.75rem] border border-dashed border-line bg-panel/70 px-6 py-16 text-center text-muted">
        {emptyMessage}
      </div>
    );
  }

  const renderTile = (tile: HomepageResolvedTile, index: number, featured: boolean) => {
    const publishedDate = tile.publishedAt && Number.isFinite(Date.parse(tile.publishedAt))
      ? new Date(tile.publishedAt).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
        })
      : '';

    return (
      <div
        key={tile.id}
        className="homepage-masonry-item"
        data-tile-id={tile.id}
        style={{ "--tile-enter-index": Math.min(index, 8) } as CSSProperties}
      >
        <article className="homepage-tile-shell homepage-tile-card">
          {editable && featured && (
            <div className="homepage-tile-actions" aria-label={`Edit ${tile.title}`}>
              <button type="button" className="homepage-tile-action-button"
                onClick={() => onEdit?.(tile.id)} aria-label={`Edit ${tile.title}`} title="Edit tile">
                <iconify-icon icon="lucide:pencil" aria-hidden="true"></iconify-icon>
              </button>
              <button type="button" className="homepage-tile-action-button homepage-tile-remove-button"
                onClick={() => onRemove?.(tile.id)} aria-label={`Remove ${tile.title}`} title="Remove tile">
                <iconify-icon icon="lucide:trash-2" aria-hidden="true"></iconify-icon>
              </button>
            </div>
          )}

          <div className="homepage-tile-media">
            {(!editable || !featured) && tile.images && tile.images.length > 1 ? (
              <TileCarousel images={tile.images} href={tile.href} title={tile.title} eager={index < 3} />
            ) : <a href={tile.href} target={tile.isExternal ? '_blank' : undefined}
              rel={tile.isExternal ? 'noreferrer noopener' : undefined}
              className="homepage-tile-image-link" aria-label={`Open ${tile.title}`}>
              <div className={`homepage-tile-image-frame${tile.image ? '' : ' is-fallback'}`}>
                {tile.image ? (
                  <img src={tile.image} alt="" loading={index < 3 ? 'eager' : 'lazy'}
                    className="homepage-tile-image" onLoad={refreshLayout} onError={refreshLayout} />
                ) : (
                  <span className="homepage-tile-image-fallback" aria-hidden="true">Otibeguni</span>
                )}
              </div>
            </a>}
            {featured ? (
              <span className="homepage-tile-pin-badge" aria-label="Pinned post" title="Pinned post">
                <iconify-icon icon="lucide:pin" aria-hidden="true"></iconify-icon>
              </span>
            ) : publishedDate ? (
              <span className="design-badge design-badge--meta homepage-tile-date-badge">{publishedDate}</span>
            ) : null}
            {tile.bookmarkLink && (
              <a href={tile.bookmarkLink.href} target="_blank" rel="noreferrer noopener"
                className="homepage-tile-bookmark-link"
                aria-label={`Open original ${tile.bookmarkLink.icon === 'facebook' ? 'Facebook post' :
                  tile.bookmarkLink.icon === 'youtube' ? 'YouTube video' : 'website'} for ${tile.title}`}
                title="Open original link">
                <iconify-icon icon={tile.bookmarkLink.icon === 'facebook' ? 'fa6-brands:facebook-f' : tile.bookmarkLink.icon === 'youtube' ? 'fa6-brands:youtube' : 'lucide:link'} aria-hidden="true"></iconify-icon>
              </a>
            )}
          </div>
          <a href={tile.href} target={tile.isExternal ? '_blank' : undefined}
            rel={tile.isExternal ? 'noreferrer noopener' : undefined}
            className="homepage-tile-body">
              <h2 className="homepage-tile-title">{tile.title}</h2>
              <p className="homepage-tile-description">{tile.description}</p>
          </a>
        </article>
      </div>
    );
  };

  const grid = (
    <div
      ref={gridElementRef}
      className={`homepage-masonry-grid${isMuuriActive ? " is-muuri" : ""}${isReady ? " is-ready" : ""}`}
      aria-label={ariaLabel ?? (editable ? 'Featured Otibeguni content' : 'Featured content and latest blog posts')}
    >
      {tiles.map((tile, index) => renderTile(tile, index, true))}
      {!editable && recentTiles.map((tile, index) => renderTile(tile, tiles.length + index, false))}
    </div>
  );

  return editable && recentTiles.length > 0 ? (
    <div className="homepage-feed">
      {grid}
      <div className="homepage-masonry-grid homepage-masonry-grid--recent" aria-label="Latest blog posts">
        {recentTiles.map((tile, index) => renderTile(tile, tiles.length + index, false))}
      </div>
    </div>
  ) : grid;
}
