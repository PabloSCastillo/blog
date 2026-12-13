export const SITE_NAME = 'The Bit Cavern';

export const SITE_DESCRIPTION =
  'Practical articles on software development, architecture, Artificial Intelligence and automation, written by a software engineer with 10+ years of experience.';

export const SITE_LOCALE = 'en_US';

/** Nombre del autor para JSON-LD `Person` (E-E-A-T). Definir VITE_AUTHOR_NAME. */
export const AUTHOR_NAME = (import.meta.env.VITE_AUTHOR_NAME as string | undefined)?.trim() || '';

/**
 * URL pública canónica del sitio (sin barra final).
 * Definir VITE_SITE_URL en producción: canonical, Open Graph y sitemap dependen de ella.
 */
export const SITE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined) ||
  (typeof window !== 'undefined' ? window.location.origin : '')
).replace(/\/+$/, '');

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
