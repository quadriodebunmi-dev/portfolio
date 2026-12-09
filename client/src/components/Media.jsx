import { useEffect, useRef } from 'react';
import { isVideoUrl, posterUrl } from '../utils/media.js';

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Renders an image or a video from a single URL, so every place that shows a picture can show a video too.
 *  - images: a plain <img>
 *  - videos: muted, looping and autoplaying by default (like a GIF); `controls` gives full player controls;
 *    `thumb` shows only the first frame (admin lists, thumbnails) and never plays.
 *  - `active={false}` pauses the video (used by the slideshow for slides that are off screen).
 * Visitors who prefer reduced motion never get autoplay; they get player controls instead.
 */
export default function Media({ src, alt = '', className = '', controls = false, active = true, autoPlay = true, thumb = false, loading = 'lazy', ...rest }) {
  const ref = useRef(null);
  const video = isVideoUrl(src);
  const reduce = video && prefersReducedMotion();
  const showControls = controls || reduce;
  const shouldPlay = autoPlay && !showControls && !thumb;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (active && shouldPlay) el.play?.().catch(() => {});
    else el.pause?.();
  }, [active, shouldPlay, src]);

  if (!src) return null;
  if (!video) return <img src={src} alt={alt} loading={loading} className={className} {...rest} />;

  return (
    <video
      ref={ref}
      src={thumb ? `${src}#t=0.1` : src}
      poster={posterUrl(src) || undefined}
      className={className}
      muted={!showControls || thumb}
      loop={shouldPlay}
      playsInline
      controls={showControls && !thumb}
      preload="metadata"
      aria-label={alt || undefined}
      aria-hidden={thumb ? true : undefined}
      disablePictureInPicture={thumb}
      {...rest}
    />
  );
}
