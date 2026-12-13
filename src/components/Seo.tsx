import { SITE_LOCALE, SITE_NAME, absoluteUrl } from '../lib/site';

type JsonLd = Record<string, unknown>;

interface SeoProps {
  /** Título de la página sin el sufijo del sitio. Omitir en la home. */
  title?: string;
  description: string;
  /** Ruta canónica, p. ej. `/post/mi-articulo`. */
  path: string;
  type?: 'website' | 'article';
  image?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
  jsonLd?: JsonLd | JsonLd[];
}

/**
 * Metadatos por vista usando el soporte nativo de React 19:
 * <title>, <meta> y <link> se elevan automáticamente al <head>.
 */
export function Seo({
  title,
  description,
  path,
  type = 'website',
  image,
  publishedTime,
  modifiedTime,
  noindex = false,
  jsonLd,
}: SeoProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const url = absoluteUrl(path);
  const imageUrl = image ? absoluteUrl(image) : undefined;
  const ldItems = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}
      />
      {!noindex && <link rel="canonical" href={url} />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={SITE_LOCALE} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      {imageUrl && <meta property="og:image" content={imageUrl} />}
      {publishedTime && (
        <meta property="article:published_time" content={publishedTime} />
      )}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}

      <meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {imageUrl && <meta name="twitter:image" content={imageUrl} />}

      {ldItems.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          // `<` escapado para que el contenido no pueda cerrar la etiqueta <script>.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(item).replace(/</g, '\\u003c'),
          }}
        />
      ))}
    </>
  );
}
