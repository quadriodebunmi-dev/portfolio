import { useCallback, useEffect, useRef, useState } from 'react';
import Media from './Media.jsx';
import { isVideoUrl, posterUrl } from '../utils/media.js';

/** Cover first, then the gallery (images and/or videos), without duplicates or blanks. */
export function galleryImages(item) {
  return [...new Set([item?.coverImage, ...(item?.images || [])].filter(Boolean))];
}

const Chevron = ({ dir }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
  </svg>
);

/**
 * Image/video slideshow. One item renders on its own; several get arrows, dots, swipe,
 * arrow-key support and optional autoplay (paused on hover/focus and for reduced motion).
 * Videos play muted on loop while their slide is showing; with `controls` (detail pages) they get a
 * full player and the slideshow does not move on by itself while a video is showing.
 */
export default function ImageSlider({
  images = [],
  alt = '',
  ratio = 'aspect-[15/10]',
  fit = 'object-contain',
  autoPlay = false,
  interval = 5000,
  thumbs = false,
  controls = false,
  fallback = null,
  className = '',
}) {
  const list = images.filter(Boolean);
  const n = list.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);

  const holdOnVideo = controls && isVideoUrl(list[index]);

  const go = useCallback((step) => setIndex((i) => (n ? (i + step + n) % n : 0)), [n]);

  useEffect(() => {
    if (index >= n) setIndex(0);
  }, [n, index]);

  useEffect(() => {
    if (!autoPlay || n < 2 || paused) return undefined;
    if (holdOnVideo) return undefined; // let the visitor watch the video
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => go(1), interval);
    return () => clearInterval(t);
  }, [autoPlay, n, paused, interval, go, holdOnVideo]);

  if (n === 0) return fallback;

  if (n === 1) {
    return (
      <div className={`${ratio} w-full overflow-hidden bg-surface ${className}`}>
        <Media src={list[0]} alt={alt} controls={controls} className={`h-full w-full ${fit}`} />
      </div>
    );
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  };
  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; setPaused(true); };
  const onTouchEnd = (e) => {
    if (touchX.current != null) {
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    }
    touchX.current = null;
    setPaused(false);
  };

  const arrow = 'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-soft hover:bg-white focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100';

  return (
    <div className={className}>
      <div
        className={`group relative ${ratio} w-full overflow-hidden bg-surface`}
        role="region"
        aria-roledescription="carousel"
        aria-label={alt ? `${alt} gallery` : 'Slideshow'}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{ touchAction: 'pan-y' }}
      >
        <div className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
          {list.map((src, i) => (
            <div key={src} className="h-full w-full shrink-0" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} aria-hidden={i !== index}>
              <Media src={src} alt={i === index ? alt : ''} loading={i === 0 ? 'eager' : 'lazy'} draggable="false" controls={controls} active={i === index} className={`h-full w-full ${fit}`} />
            </div>
          ))}
        </div>

        <button type="button" className={`${arrow} left-2`} onClick={() => go(-1)} aria-label="Previous"><Chevron dir="left" /></button>
        <button type="button" className={`${arrow} right-2`} onClick={() => go(1)} aria-label="Next"><Chevron dir="right" /></button>

        <div className="absolute inset-x-0 bottom-1 z-10 flex justify-center">
          {list.map((_, i) => (
            <button key={i} type="button" className="p-1.5" onClick={() => setIndex(i)} aria-label={`Show item ${i + 1}`} aria-current={i === index}>
              <span className={`block h-1.5 w-1.5 rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.3)] transition-colors ${i === index ? 'bg-white' : 'bg-white/50'}`} />
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live={autoPlay ? 'off' : 'polite'}>Item {index + 1} of {n}</p>
      </div>

      {thumbs && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Thumbnails">
          {list.map((src, i) => (
            <li key={src} className="shrink-0">
              <button type="button" onClick={() => setIndex(i)} aria-label={`Show item ${i + 1}`} aria-current={i === index}
                className={`block h-14 w-20 overflow-hidden rounded-sm border-2 ${i === index ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                {isVideoUrl(src) && !posterUrl(src) ? <Media src={src} thumb alt="" className="h-full w-full object-cover" /> : <img src={posterUrl(src)} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
