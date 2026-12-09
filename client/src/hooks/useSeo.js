import { useEffect } from 'react';
import { useSite } from '../context/SiteContext.jsx';
import { posterUrl } from '../utils/media.js';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) return el?.remove();
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Sets page-specific title, description, canonical URL and Open Graph tags. */
export function useSeo({ title, description, image, noindex = false } = {}) {
  const { settings } = useSite();
  const siteTitle = settings?.site?.title || 'Portfolio';
  useEffect(() => {
    const fullTitle = title ? `${title} | ${siteTitle}` : siteTitle;
    const desc = description || settings?.site?.description || '';
    const base = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    const url = base + window.location.pathname;
    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex,nofollow' : '');
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', url);
    // Social previews need a still image, so a video is represented by one of its frames.
    const shareImage = posterUrl(image) || settings?.site?.ogImage || '';
    setMeta('property', 'og:image', shareImage);
    setMeta('name', 'twitter:card', shareImage ? 'summary_large_image' : 'summary');
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
    const fav = settings?.site?.favicon;
    if (fav) document.head.querySelector('link[rel="icon"]')?.setAttribute('href', fav);
  }, [title, description, image, noindex, siteTitle, settings]);
}
