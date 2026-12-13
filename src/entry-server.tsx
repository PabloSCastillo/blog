/**
 * Punto de entrada del prerender (SSG). Lo compila `vite build --ssr` y lo usa
 * `scripts/prerender.mjs` para generar un HTML estático por ruta pública.
 */
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import {
  fetchPost,
  fetchPostsIndex,
  fetchRecentPosts,
  postPath,
  type ArticleSummary,
} from './lib/content';
import { optimizeImages } from './lib/contentHtml';
import { highlightHtml } from './lib/highlightCode';
import { InitialDataContext, type InitialData } from './lib/initialData';

export { postPath };
export type { ArticleSummary };

/** Todos los artículos publicados (rutas a prerenderizar y sitemap). */
export async function listPublishedArticles(): Promise<ArticleSummary[]> {
  return (await fetchPostsIndex()).articles;
}

/** Datos que necesita la ruta. Lanza si Supabase falla: mejor un build roto que HTML vacío. */
export async function loadInitialData(path: string): Promise<InitialData> {
  if (path === '/') return { path, home: await fetchRecentPosts(4) };
  if (path === '/posts') return { path, posts: await fetchPostsIndex() };

  const postMatch = path.match(/^\/post\/([^/]+)$/);
  if (postMatch) {
    const slug = decodeURIComponent(postMatch[1]);
    const post = await fetchPost(slug);
    if (post) {
      // Resaltado e imágenes resueltos en el build: el lector no descarga el resaltador.
      post.content = highlightHtml(optimizeImages(post.content));
      post.preprocessed = true;
    }
    return { path, post: { slug, post } };
  }

  return { path };
}

/** Renderiza la ruta. React 19 emite <title>/<meta>/<link> al inicio: se separan para el <head>. */
export function render(path: string, data: InitialData): { head: string; body: string } {
  const html = renderToString(
    <StrictMode>
      <InitialDataContext value={data}>
        <StaticRouter location={path}>
          <App />
        </StaticRouter>
      </InitialDataContext>
    </StrictMode>
  );

  const headMatch = html.match(/^(?:<title>[\s\S]*?<\/title>|<meta [^>]*\/?>|<link [^>]*\/?>)*/);
  const head = headMatch ? headMatch[0] : '';
  return { head, body: html.slice(head.length) };
}
