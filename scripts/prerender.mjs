// Prerender (SSG): genera un HTML estático por ruta pública + sitemap.xml + robots.txt.
// Se ejecuta después de `vite build` (cliente) y `vite build --ssr` (dist-ssr/entry-server.js).
//
// Salida pensada para Cloudflare Pages:
//   /            -> dist/index.html
//   /posts       -> dist/posts.html        (Pages sirve /posts sin extensión ni barra final)
//   /post/<slug> -> dist/post/<slug>.html
//   rutas desconocidas -> dist/404.html con estado HTTP 404 real
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { DOMParser } from 'linkedom';
import { loadEnv } from 'vite';

// El resaltado de código y la optimización de imágenes usan DOMParser también en Node.
globalThis.DOMParser = DOMParser;

const DIST = 'dist';
const env = loadEnv('production', process.cwd(), 'VITE_');
const siteUrl = (env.VITE_SITE_URL || '').replace(/\/+$/, '');

if (!siteUrl) {
  const msg = '[prerender] VITE_SITE_URL no está definida: canonical y Open Graph quedarán relativos y no habrá sitemap.';
  if (process.env.CF_PAGES) {
    console.error(`${msg} Definila en Cloudflare Pages > Settings > Environment variables.`);
    process.exit(1);
  }
  console.warn(msg);
}

const { render, loadInitialData, listPublishedArticles, postPath } = await import(
  '../dist-ssr/entry-server.js'
);

const template = await readFile(join(DIST, 'index.html'), 'utf8');

function serializeData(data) {
  // `<` escapado: el contenido no puede cerrar el <script>.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function buildPage(head, body, data) {
  return template
    .replace(/<title>[\s\S]*?<\/title>/, head)
    .replace(
      '<div id="root"></div>',
      `<div id="root">${body}</div><script>window.__INITIAL_DATA__=${serializeData(data)}</script>`
    );
}

function outputFile(path) {
  if (path === '/') return join(DIST, 'index.html');
  return join(DIST, `${path.replace(/^\//, '')}.html`);
}

async function prerender(path, file = outputFile(path)) {
  const data = await loadInitialData(path);
  const { head, body } = render(path, data);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, buildPage(head, body, data));
  return data;
}

const articles = await listPublishedArticles();
const postPaths = articles.map((a) => postPath(a));

const routes = ['/', '/posts', '/about', ...postPaths];
for (const path of routes) {
  const data = await prerender(path);
  if (data.post && !data.post.post) {
    throw new Error(`[prerender] ${path}: el artículo está en el listado pero no se pudo leer.`);
  }
}

// Área privada: solo el "cascarón" (el JS carga el resto). Nunca indexable.
await prerender('/login');
await prerender('/admin');
// Ruta inexistente -> página 404 real.
await prerender('/__not-found__', join(DIST, '404.html'));

console.log(`[prerender] ${routes.length} páginas públicas generadas (${postPaths.length} artículos).`);

// robots.txt
const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /login'];
if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
await writeFile(join(DIST, 'robots.txt'), robots.join('\n') + '\n');

// sitemap.xml
if (siteUrl) {
  const xmlEscape = (s) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const latest = articles
    .map((a) => a.updated_at || a.published_at || a.created_at)
    .sort()
    .at(-1);
  const urls = [
    { loc: `${siteUrl}/`, lastmod: latest },
    { loc: `${siteUrl}/posts`, lastmod: latest },
    { loc: `${siteUrl}/about` },
    ...articles.map((a) => ({
      loc: `${siteUrl}${postPath(a)}`,
      lastmod: a.updated_at || a.published_at || a.created_at,
    })),
  ];
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${xmlEscape(u.loc)}</loc>${
          u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''
        }</url>`
    )
    .join('\n');
  await writeFile(
    join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
  );
  console.log(`[prerender] sitemap.xml con ${urls.length} URLs.`);
}

await rm('dist-ssr', { recursive: true, force: true });
