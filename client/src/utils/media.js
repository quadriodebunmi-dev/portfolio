const VIDEO_RE = /\.(mp4|webm|mov)(?:[?#].*)?$/i;

/** True when a stored URL points at a video (by extension). */
export const isVideoUrl = (url) => typeof url === 'string' && VIDEO_RE.test(url);

/**
 * An image URL that can stand in for a media item: the image itself, or for a Cloudinary-hosted video a
 * frame of it (Cloudinary serves a still when a video URL ends in .jpg). Returns '' when there is none.
 */
export function posterUrl(url) {
  if (!url) return '';
  if (!isVideoUrl(url)) return url;
  return url.includes('/video/upload/') ? url.replace(VIDEO_RE, '.jpg') : '';
}

export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif';
export const MEDIA_ACCEPT = `${IMAGE_ACCEPT},video/mp4,video/webm,video/quicktime`;
