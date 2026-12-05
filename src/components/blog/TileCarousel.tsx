import { useRef, useState, type PointerEvent } from "react";

type Image = { src: string; alt: string };

export default function TileCarousel({ images, href, title, eager }: {
  images: Image[];
  href: string;
  title: string;
  eager: boolean;
}) {
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const move = (step: number) => setIndex((current) => (current + step + images.length) % images.length);
  const onPointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    suppressClick.current = false;
    if (event.pointerType !== "mouse") start.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      suppressClick.current = true;
      move(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div className="homepage-tile-carousel" role="group" aria-label={`${title} photos`} aria-roledescription="carousel">
      <a href={href} className="homepage-tile-image-link" aria-label={`Open ${title}`}
        onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { start.current = null; }}
        onClick={(event) => { if (suppressClick.current) { event.preventDefault(); suppressClick.current = false; } }}>
        <div className="homepage-tile-image-frame">
          <img src={images[index].src} alt={images[index].alt} loading={eager ? "eager" : "lazy"} className="homepage-tile-image" draggable={false} />
        </div>
      </a>
      <button type="button" className="homepage-carousel-arrow homepage-carousel-arrow--previous" aria-label={`Previous photo for ${title}`} onClick={() => move(-1)}>
        <iconify-icon icon="lucide:chevron-left" aria-hidden="true"></iconify-icon>
      </button>
      <button type="button" className="homepage-carousel-arrow homepage-carousel-arrow--next" aria-label={`Next photo for ${title}`} onClick={() => move(1)}>
        <iconify-icon icon="lucide:chevron-right" aria-hidden="true"></iconify-icon>
      </button>
      <div className="homepage-carousel-dots" aria-label="Choose photo">
        {images.map((image, imageIndex) => (
          <button key={`${image.src}-${imageIndex}`} type="button" className="homepage-carousel-dot" aria-label={`Show photo ${imageIndex + 1} of ${images.length} for ${title}`} aria-current={index === imageIndex ? "true" : undefined} onClick={() => setIndex(imageIndex)} />
        ))}
      </div>
      <span className="sr-only" aria-live="polite">Photo {index + 1} of {images.length}</span>
    </div>
  );
}
