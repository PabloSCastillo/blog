/**
 * Capa de contenido: única fuente de las consultas públicas a Supabase.
 * La usan tanto las vistas (navegación en el cliente) como el prerender del build.
 */
import { restSelect } from './publicApi';

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string | null;
  excerpt: string;
  category_id: string | null;
  published_at: string | null;
  updated_at: string | null;
  created_at: string;
}

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface PostsIndex {
  articles: ArticleSummary[];
  categories: CategoryOption[];
  categoryMap: Record<string, string>;
  tagsByArticle: Record<string, string[]>;
}

export interface PostRecord {
  id: string;
  title: string;
  slug: string | null;
  content: string;
  excerpt: string;
  published_at: string | null;
  created_at: string;
  updated_at: string | null;
  categoryName: string | null;
  tags: string[];
  /** true si el HTML ya viene con resaltado e imágenes optimizadas (prerender). */
  preprocessed?: boolean;
}

type NameRel = { name: string } | { name: string }[] | null;

interface PostRow extends Omit<PostRecord, 'categoryName' | 'tags' | 'preprocessed'> {
  categories: NameRel;
  article_tags: { tags: NameRel }[] | null;
}

const SUMMARY_SELECT = 'id,title,slug,excerpt,category_id,published_at,updated_at,created_at';
const PUBLISHED_ORDER = 'published_at.desc.nullslast,created_at.desc';
const POST_SELECT =
  'id,title,slug,content,excerpt,published_at,created_at,updated_at,categories(name),article_tags(tags(name))';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function postPath(article: { slug: string | null; id: string }): string {
  return `/post/${article.slug || article.id}`;
}

export function fetchRecentPosts(limit: number, signal?: AbortSignal): Promise<ArticleSummary[]> {
  return restSelect<ArticleSummary>(
    'articles',
    { select: SUMMARY_SELECT, published: 'eq.true', order: PUBLISHED_ORDER, limit: String(limit) },
    signal
  );
}

export async function fetchPostsIndex(): Promise<PostsIndex> {
  const [articles, categories, relations, tags] = await Promise.all([
    restSelect<ArticleSummary>('articles', {
      select: SUMMARY_SELECT,
      published: 'eq.true',
      order: PUBLISHED_ORDER,
    }),
    restSelect<CategoryOption>('categories', { select: 'id,name,slug', order: 'name' }).catch(
      () => []
    ),
    restSelect<{ article_id: string; tag_id: string }>('article_tags', {
      select: 'article_id,tag_id',
    }).catch(() => []),
    restSelect<{ id: string; name: string }>('tags', { select: 'id,name' }).catch(() => []),
  ]);

  const categoryMap: Record<string, string> = {};
  for (const c of categories) categoryMap[c.id] = c.name;

  const tagNameById: Record<string, string> = {};
  for (const t of tags) tagNameById[t.id] = t.name;

  const tagsByArticle: Record<string, string[]> = {};
  for (const rel of relations) {
    const tagName = tagNameById[rel.tag_id];
    if (!tagName) continue;
    const list = (tagsByArticle[rel.article_id] ??= []);
    if (!list.includes(tagName)) list.push(tagName);
  }

  return { articles, categories, categoryMap, tagsByArticle };
}

function firstName(rel: NameRel): string | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0]?.name ?? null) : rel.name;
}

/** Una sola petición: artículo + categoría + tags. Busca por id solo si el parámetro es un UUID. */
export async function fetchPost(param: string): Promise<PostRecord | null> {
  const rows = await restSelect<PostRow>('articles', {
    select: POST_SELECT,
    [UUID_RE.test(param) ? 'id' : 'slug']: `eq.${param}`,
    published: 'eq.true',
    limit: '1',
  });
  const row = rows[0];
  if (!row) return null;

  const { categories, article_tags, ...rest } = row;
  return {
    ...rest,
    categoryName: firstName(categories),
    tags: (article_tags ?? [])
      .map((rel) => firstName(rel.tags))
      .filter((t): t is string => Boolean(t)),
  };
}
