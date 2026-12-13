/**
 * Utilidades sobre el HTML de los artículos. Funcionan en el navegador y en el prerender
 * (Node, con `DOMParser` de linkedom); el fragmento se envuelve en un documento completo
 * para que ambos entornos lo parseen igual.
 */
export function parseFragment(html: string): Document | null {
  if (typeof DOMParser === 'undefined') return null;
  return new DOMParser().parseFromString(
    `<!doctype html><html><head></head><body>${html}</body></html>`,
    'text/html'
  );
}

/** Imágenes del cuerpo: la primera se carga normal (posible LCP), el resto en diferido. */
export function optimizeImages(html: string): string {
  if (!html.includes('<img')) return html;
  const doc = parseFragment(html);
  if (!doc) return html;
  doc.querySelectorAll('img').forEach((img, i) => {
    img.setAttribute('decoding', 'async');
    if (i > 0) img.setAttribute('loading', 'lazy');
  });
  return doc.body.innerHTML;
}

/** Texto plano para meta description cuando el artículo no tiene excerpt. */
export function plainTextSummary(html: string, maxLength = 155): string {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

/** Fecha legible estable entre build (UTC) y navegador: evita desajustes de hidratación. */
export function formatDate(iso: string, month: 'long' | 'short' = 'long'): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month,
    day: 'numeric',
    timeZone: 'UTC',
  });
}
