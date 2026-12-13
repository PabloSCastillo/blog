import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { NewsletterForm } from '../components/NewsletterForm';
import { AUTHOR_NAME, SITE_NAME, absoluteUrl } from '../lib/site';
import { fetchPost, postPath, type PostRecord } from '../lib/content';
import { formatDate, optimizeImages, plainTextSummary } from '../lib/contentHtml';
import { useInitialData } from '../lib/initialData';

export function PostView() {
  const { slug: rawSlug } = useParams<{ slug: string }>();
  const slug = rawSlug?.trim() ?? '';

  const initialPost = useInitialData().post;

  // Resultados por slug (null = no existe). Se siembra con el artículo prerenderizado.
  const [results, setResults] = useState<Record<string, PostRecord | null>>(() =>
    initialPost ? { [initialPost.slug]: initialPost.post } : {}
  );
  const [highlighted, setHighlighted] = useState<{ source: string; html: string } | null>(
    null
  );

  const hasResult = slug in results;

  useEffect(() => {
    if (!slug || hasResult) return;
    let active = true;

    fetchPost(slug)
      .catch((err: unknown) => {
        console.error('Error loading post:', err);
        return null;
      })
      .then((post) => {
        if (active) setResults((prev) => ({ ...prev, [slug]: post }));
      });

    return () => {
      active = false;
    };
  }, [slug, hasResult]);

  const loading = Boolean(slug) && !hasResult;
  const post = results[slug] ?? null;
  const content = post?.content ?? '';
  const preprocessed = Boolean(post?.preprocessed);

  const baseHtml = useMemo(
    () => (preprocessed ? content : optimizeImages(content)),
    [content, preprocessed]
  );

  // El resaltador se descarga solo si el artículo tiene código y no vino resaltado del build.
  useEffect(() => {
    if (preprocessed || !baseHtml.includes('<pre')) return;
    let active = true;

    void import('../lib/highlightCode').then(({ highlightHtml }) => {
      if (active) setHighlighted({ source: baseHtml, html: highlightHtml(baseHtml) });
    });

    return () => {
      active = false;
    };
  }, [baseHtml, preprocessed]);

  const bodyHtml = highlighted?.source === baseHtml ? highlighted.html : baseHtml;

  if (loading) {
    return (
      <div className="py-stack-md" aria-busy="true">
        <p className="font-label-caps text-label-caps text-secondary">Loading article...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="py-stack-md space-y-4">
        <Seo
          title="Article not found"
          description="This article does not exist or is no longer published."
          path={`/post/${slug}`}
          noindex
        />
        <h1 className="font-headline-lg text-headline-lg font-bold text-primary">
          Article not found
        </h1>
        <p className="font-body-md text-body-md text-secondary">
          This article doesn&apos;t exist or is no longer published.
        </p>
        <Link
          to="/posts"
          className="inline-block font-label-caps text-label-caps border border-tertiary px-4 py-2 text-primary hover:bg-primary hover:text-on-primary transition-colors no-corners"
        >
          Back to Posts
        </Link>
      </div>
    );
  }

  const canonicalPath = postPath(post);
  const publishedIso = new Date(post.published_at || post.created_at).toISOString();
  const modifiedIso = post.updated_at ? new Date(post.updated_at).toISOString() : publishedIso;
  const description = post.excerpt?.trim() || plainTextSummary(post.content);
  const formattedDate = formatDate(publishedIso);

  const author = AUTHOR_NAME
    ? { '@type': 'Person', name: AUTHOR_NAME, url: absoluteUrl('/about') }
    : { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') };

  return (
    <article className="w-full space-y-stack-md">
      <Seo
        title={post.title}
        description={description}
        path={canonicalPath}
        type="article"
        publishedTime={publishedIso}
        modifiedTime={modifiedIso}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description,
            datePublished: publishedIso,
            dateModified: modifiedIso,
            mainEntityOfPage: { '@type': 'WebPage', '@id': absoluteUrl(canonicalPath) },
            author,
            publisher: { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') },
            ...(post.categoryName ? { articleSection: post.categoryName } : {}),
            ...(post.tags.length ? { keywords: post.tags.join(', ') } : {}),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Posts', item: absoluteUrl('/posts') },
              { '@type': 'ListItem', position: 3, name: post.title, item: absoluteUrl(canonicalPath) },
            ],
          },
        ]}
      />

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-tertiary pb-4"
      >
        <Link
          to="/posts"
          className="font-label-caps text-label-caps text-secondary hover:text-primary transition-colors"
        >
          ← All Posts
        </Link>
        <div className="flex items-center gap-3">
          {post.categoryName && (
            <span className="font-label-caps text-label-caps border border-tertiary px-2.5 py-1 text-primary no-corners">
              {post.categoryName}
            </span>
          )}
          <time dateTime={publishedIso} className="font-label-caps text-label-caps text-secondary">
            {formattedDate}
          </time>
        </div>
      </nav>

      <header className="space-y-4">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-primary">
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="font-body-lg text-body-lg text-secondary border-b border-tertiary pb-6">
            {post.excerpt}
          </p>
        )}
      </header>

      <div
        className="preview-content font-body-md text-body-md text-on-surface"
        dangerouslySetInnerHTML={{ __html: bodyHtml }}
      />

      {post.tags.length > 0 && (
        <footer className="pt-6 border-t border-tertiary flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="font-label-caps text-label-caps border border-tertiary px-3 py-1 text-primary no-corners"
            >
              {tag}
            </span>
          ))}
        </footer>
      )}

      <aside
        aria-labelledby="post-newsletter-title"
        className="border border-tertiary p-6 bg-surface-container-low no-corners space-y-3"
      >
        <h2
          id="post-newsletter-title"
          className="font-headline-md text-headline-md font-bold text-primary"
        >
          Get the next article in your inbox
        </h2>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          Practical notes on software, architecture and AI. No noise, unsubscribe anytime.
        </p>
        <NewsletterForm source={`post:${post.slug || post.id}`} />
      </aside>
    </article>
  );
}
