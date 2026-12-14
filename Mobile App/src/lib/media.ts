import { API_BASE_URL } from '@/config/env';

/**
 * Absolute URL for a server-stored image (profile photo).
 *
 * The API builds photo URLs from the incoming request host. Behind the nginx
 * proxy that can come back as `http://…` (Android blocks cleartext, so the
 * bitmap silently never loads) or as a bare `/files/<key>` path from endpoints
 * that do not pass the request host. Normalising here means every screen can
 * trust the string it puts in <Image>.
 */
export function mediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const origin = API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

  if (/^https?:\/\//i.test(url)) {
    // http → https when the API itself is https; keep path + query.
    if (API_BASE_URL.startsWith('https://') && url.startsWith('http://')) {
      const rest = url.slice(url.indexOf('/', url.indexOf('//') + 2));
      return `${origin}${rest}`;
    }
    return url;
  }

  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}
