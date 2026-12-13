import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { SITE_NAME, absoluteUrl } from '../lib/site';
import { fetchPostsIndex, postPath, type PostsIndex } from '../lib/content';
import { formatDate } from '../lib/contentHtml';
import { useInitialData } from '../lib/initialData';

// Caché de sesión: volver a /posts no repite la petición.
let postsIndexCache: PostsIndex | null = null;

export function PostsView() {
  const initial = useInitialData().posts;
  const [data, setData] = useState<PostsIndex | null>(() => initial ?? postsIndexCache);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    if (data) {
      postsIndexCache = data;
      return;
    }
    let active = true;

    fetchPostsIndex()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Error loading posts:', err);
        setErrorMsg('Articles could not be loaded. Please try again in a moment.');
      });

    return () => {
      active = false;
    };
  }, [data]);

  const articles = useMemo(() => data?.articles ?? [], [data]);
  const categories = data?.categories ?? [];
  const loading = !data && !errorMsg;

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'all' || !data) return articles;
    const target = data.categories.find((c) => c.slug === selectedCategory);
    return target ? articles.filter((a) => a.category_id === target.id) : [];
  }, [articles, data, selectedCategory]);

  const filterButtonClass = (active: boolean) =>
    `font-label-caps text-label-caps border border-tertiary px-3 py-1.5 transition-colors no-corners ${
      active
        ? 'bg-primary text-on-primary'
        : 'bg-transparent text-primary hover:bg-primary hover:text-on-primary'
    }`;

  return (
    <div className="w-full space-y-stack-lg">
      <Seo
        title="All Articles"
        description={`Every article published on ${SITE_NAME}: software development, architecture, Artificial Intelligence, automation and hands-on experiments.`}
        path="/posts"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `All Articles | ${SITE_NAME}`,
          url: absoluteUrl('/posts'),
          ...(articles.length
            ? {
                mainEntity: {
                  '@type': 'ItemList',
                  itemListElement: articles.map((a, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    url: absoluteUrl(postPath(a)),
                    name: a.title,
                  })),
                },
              }
            : {}),
        }}
      />
      <section className="space-y-4 border-b border-tertiary pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-primary">
            Posts
          </h1>
          <span className="font-label-caps text-label-caps text-secondary">
            {filteredArticles.length}{' '}
            {filteredArticles.length === 1 ? 'Article' : 'Articles'}
          </span>
        </div>

        <p className="font-body-lg text-body-lg text-secondary">
          Articles, technical notes, experiments, and insights published in The
          Bit Cavern.
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={filterButtonClass(selectedCategory === 'all')}
          >
            All
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={filterButtonClass(selectedCategory === cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        {loading ? (
          <p className="font-label-caps text-label-caps text-secondary">
            Loading posts...
          </p>
        ) : errorMsg ? (
          <div className="border border-tertiary p-6 bg-surface-container-low no-corners">
            <p className="font-label-caps text-label-caps text-error">{errorMsg}</p>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="border border-tertiary p-6 bg-surface-container-low no-corners">
            <p className="font-body-md text-body-md text-secondary">
              No published articles found in this category yet.
            </p>
          </div>
        ) : (
          filteredArticles.map((post) => {
            const url = postPath(post);
            const publishedIso = post.published_at || post.created_at;
            const catLabel = post.category_id
              ? data?.categoryMap[post.category_id] || 'General'
              : 'General';
            const postTags = data?.tagsByArticle[post.id] || [];

            return (
              <article
                key={post.id}
                className="border border-tertiary p-6 bg-surface-container-lowest no-corners space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label-caps text-label-caps text-secondary">
                    {catLabel} ·{' '}
                    <time dateTime={new Date(publishedIso).toISOString()}>
                      {formatDate(publishedIso, 'short')}
                    </time>
                  </span>
                  <Link
                    to={url}
                    className="font-label-caps text-label-caps text-primary underline underline-offset-4 hover:text-secondary transition-colors"
                    aria-label={`Read article: ${post.title}`}
                  >
                    Read article →
                  </Link>
                </div>

                <h2 className="font-headline-md text-headline-md font-bold text-primary">
                  <Link to={url} className="hover:underline underline-offset-4">
                    {post.title}
                  </Link>
                </h2>

                {post.excerpt && (
                  <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                    {post.excerpt}
                  </p>
                )}

                {postTags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {postTags.map((tag) => (
                      <span
                        key={tag}
                        className="font-label-caps text-label-caps border border-tertiary px-2.5 py-0.5 text-primary no-corners"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
