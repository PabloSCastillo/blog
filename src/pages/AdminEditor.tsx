import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RichTextEditor } from '../components/RichTextEditor';
import { supabase } from '../lib/supabaseClient';
import { clearSessionVerified } from '../lib/session';
import { highlightHtml } from '../lib/highlightCode';
import { Seo } from '../components/Seo';

type AdminTab = 'drafts' | 'published' | 'analytics' | 'library';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

interface ArticleListItem {
  id: string;
  title: string;
  slug: string | null;
  content: string;
  excerpt: string;
  category_id: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  categories: { name: string } | null;
  article_tags: { tags: { name: string } | null }[];
}

interface MediaAssetItem {
  id: string;
  file_name: string;
  public_url: string;
  created_at: string;
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `post-${Date.now()}`
  );
}

export function AdminEditor() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>('drafts');
  const [articleId, setArticleId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [category, setCategory] = useState('Technology');
  const [tags, setTags] = useState<string[]>(['UI Design', 'Minimalism']);
  const [tagInput, setTagInput] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [status, setStatus] = useState<'Unsaved' | 'Draft Saved' | 'Published'>('Unsaved');
  const [isPreview, setIsPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [subscriberCount, setSubscriberCount] = useState<number>(0);

  const loadWorkspaceData = useCallback(async () => {
    const [catRes, artRes, mediaRes, subRes] = await Promise.all([
      supabase.from('categories').select('id, name, slug').order('name'),
      supabase
        .from('articles')
        .select(
          `
          id,
          title,
          slug,
          content,
          excerpt,
          category_id,
          published,
          published_at,
          created_at,
          updated_at,
          categories ( name ),
          article_tags ( tags ( name ) )
        `
        )
        .order('updated_at', { ascending: false }),
      supabase
        .from('media_assets')
        .select('id, file_name, public_url, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('newsletter_subscribers')
        .select('id', { count: 'exact', head: true })
        .eq('active', true),
    ]);

    if (catRes.data) {
      setCategories(catRes.data);
    }
    if (artRes.data) {
      setArticles(artRes.data as unknown as ArticleListItem[]);
    }
    if (mediaRes.data) {
      setMediaAssets(mediaRes.data);
    }
    if (typeof subRes.count === 'number') {
      setSubscriberCount(subRes.count);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const highlightedPreviewHtml = useMemo(
    () => highlightHtml(content),
    [content]
  );

  const handleSignOut = async () => {
    clearSessionVerified();
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  };

  const handleNewPost = () => {
    setArticleId(null);
    setTitle('');
    setSlug('');
    setContent('');
    setCategory(categories[0]?.name || 'Technology');
    setTags(['UI Design', 'Minimalism']);
    setTagInput('');
    setPublishDate('');
    setExcerpt('');
    setStatus('Unsaved');
    setIsPreview(false);
    setFeedback(null);
    setActiveTab('drafts');
  };

  const handleSelectArticle = (item: ArticleListItem) => {
    setArticleId(item.id);
    setTitle(item.title);
    setSlug(item.slug || '');
    setContent(item.content);
    setExcerpt(item.excerpt || '');
    setPublishDate(item.published_at ? item.published_at.slice(0, 10) : '');
    setCategory(item.categories?.name || categories[0]?.name || 'Technology');

    const loadedTags = (item.article_tags || [])
      .map((rel) => rel.tags?.name)
      .filter((t): t is string => Boolean(t));
    setTags(loadedTags);

    setStatus(item.published ? 'Published' : 'Draft Saved');
    setIsPreview(false);
    setFeedback(null);
    setActiveTab('drafts');
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
      setStatus('Unsaved');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
    setStatus('Unsaved');
  };

  const syncArticleTags = async (targetArticleId: string, tagNames: string[]) => {
    const cleanNames = Array.from(
      new Set(tagNames.map((t) => t.trim()).filter(Boolean))
    );

    const tagIds: string[] = [];

    for (const name of cleanNames) {
      const tagSlug = slugify(name);
      const { data: upsertedTag, error: tagError } = await supabase
        .from('tags')
        .upsert({ name, slug: tagSlug }, { onConflict: 'slug' })
        .select('id')
        .single();

      if (!tagError && upsertedTag?.id) {
        tagIds.push(upsertedTag.id);
      }
    }

    await supabase.from('article_tags').delete().eq('article_id', targetArticleId);

    if (tagIds.length > 0) {
      await supabase.from('article_tags').insert(
        tagIds.map((tag_id) => ({
          article_id: targetArticleId,
          tag_id,
        }))
      );
    }
  };

  const handleSave = async (publish: boolean) => {
    setSaving(true);
    setFeedback(null);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setFeedback('No hay sesión activa en Supabase. Inicia sesión de nuevo.');
      setSaving(false);
      return;
    }

    const selectedCategory = categories.find(
      (c) => c.name.toLowerCase() === category.toLowerCase()
    );

    const cleanTitle = title.trim() || 'Untitled Post';
    const finalSlug = slug.trim() ? slugify(slug) : slugify(cleanTitle);
    setSlug(finalSlug);

    const articlePayload = {
      title: cleanTitle,
      slug: finalSlug,
      content,
      excerpt: excerpt.trim(),
      category_id: selectedCategory?.id ?? null,
      published: publish,
      published_at: publish
        ? publishDate
          ? new Date(`${publishDate}T12:00:00Z`).toISOString()
          : new Date().toISOString()
        : publishDate
          ? new Date(`${publishDate}T12:00:00Z`).toISOString()
          : null,
    };

    let savedId = articleId;

    if (articleId) {
      const { error } = await supabase
        .from('articles')
        .update(articlePayload)
        .eq('id', articleId);

      if (error) {
        setFeedback(`Error al actualizar: ${error.message}`);
        setSaving(false);
        return;
      }
    } else {
      const { data, error } = await supabase
        .from('articles')
        .insert(articlePayload)
        .select('id')
        .single();

      if (error || !data) {
        setFeedback(`Error al guardar: ${error?.message || 'Sin respuesta'}`);
        setSaving(false);
        return;
      }
      savedId = data.id;
      setArticleId(data.id);
    }

    if (savedId) {
      await syncArticleTags(savedId, tags);
    }

    setStatus(publish ? 'Published' : 'Draft Saved');
    setFeedback(publish ? 'Artículo publicado en Supabase.' : 'Borrador guardado en Supabase.');
    setSaving(false);
    await loadWorkspaceData();
  };

  const draftArticles = articles.filter((a) => !a.published);
  const publishedArticles = articles.filter((a) => a.published);

  const navItemClass = (tab: AdminTab) =>
    `w-full flex items-center px-gutter py-3 transition-colors duration-150 ${activeTab === tab
      ? 'bg-primary text-on-primary font-bold'
      : 'text-secondary hover:bg-surface-container'
    }`;

  return (
    <div className="bg-background text-on-background font-body-md h-screen flex overflow-hidden no-corners">
      <Seo title="Admin" description="Restricted area." path="/admin" noindex />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        precedence="default"
      />
      {/* SideNavBar */}
      <nav className="bg-surface h-screen w-64 border-r border-tertiary fixed left-0 top-0 hidden md:flex flex-col z-50">
        <div className="p-gutter border-b border-tertiary">
          <h1 className="font-headline-md text-headline-md font-bold text-primary">
            Minimalist Tech
          </h1>
          <p className="font-body-md text-body-md text-secondary mt-1">
            Managing Content
          </p>
        </div>

        <ul className="flex-1 overflow-y-auto py-stack-md">
          <li>
            <button
              type="button"
              onClick={() => setActiveTab('drafts')}
              className={navItemClass('drafts')}
            >
              <span
                className="material-symbols-outlined mr-3"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                edit_note
              </span>
              <span className="font-label-caps text-label-caps">
                Drafts ({draftArticles.length})
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setActiveTab('published')}
              className={navItemClass('published')}
            >
              <span className="material-symbols-outlined mr-3">article</span>
              <span className="font-label-caps text-label-caps">
                Published ({publishedArticles.length})
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={navItemClass('analytics')}
            >
              <span className="material-symbols-outlined mr-3">leaderboard</span>
              <span className="font-label-caps text-label-caps">Analytics</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={navItemClass('library')}
            >
              <span className="material-symbols-outlined mr-3">book</span>
              <span className="font-label-caps text-label-caps">Library</span>
            </button>
          </li>
        </ul>

        <div className="p-gutter border-t border-tertiary flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-surface-variant border border-tertiary flex items-center justify-center mr-3 no-corners">
              <span className="material-symbols-outlined text-secondary">person</span>
            </div>
            <div>
              <p className="font-label-caps text-label-caps text-primary">Editor</p>
              <p className="font-label-caps text-label-caps text-secondary text-[10px]">
                User Profile
              </p>
            </div>
          </div>
          <button
            type="button"
            title="Cerrar sesión"
            onClick={() => void handleSignOut()}
            className="font-label-caps text-label-caps text-secondary hover:text-primary border border-tertiary px-2 py-1 no-corners"
          >
            Exit
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:ml-64 h-full relative">
        {/* Top Actions Bar */}
        <header className="w-full h-16 border-b border-tertiary bg-surface flex justify-between items-center px-gutter shrink-0 z-40">
          <div className="flex items-center gap-3">
            <h1 className="font-headline-md text-headline-md font-bold text-primary capitalize">
              {activeTab}
            </h1>
            <button
              type="button"
              onClick={handleNewPost}
              className="font-label-caps text-label-caps border border-tertiary px-3 py-1.5 text-primary hover:bg-primary hover:text-on-primary transition-colors no-corners"
            >
              + New Post
            </button>
          </div>

          <div className="hidden md:flex items-center">
            <span className="font-label-caps text-label-caps text-secondary mr-2">
              Status:
            </span>
            <span className="font-label-caps text-label-caps text-primary border border-tertiary px-2 py-1 no-corners">
              {status}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('drafts');
                setIsPreview((prev) => !prev);
              }}
              className={`font-label-caps text-label-caps border border-tertiary px-4 py-2 transition-colors no-corners ${isPreview
                  ? 'bg-primary text-on-primary'
                  : 'text-primary hover:bg-primary hover:text-on-primary'
                }`}
            >
              {isPreview ? 'Edit' : 'Preview'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="font-label-caps text-label-caps text-primary border border-tertiary px-4 py-2 hover:bg-primary hover:text-on-primary disabled:opacity-50 transition-colors no-corners hidden sm:block"
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="font-label-caps text-label-caps bg-primary text-on-primary border border-tertiary px-4 py-2 hover:bg-surface hover:text-primary disabled:opacity-50 transition-colors no-corners flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
              Publish
            </button>
          </div>
        </header>

        {/* Editor Workspace */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          {/* Progress Bar */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-tertiary-fixed z-50">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: title && content ? '100%' : title ? '50%' : '15%' }}
            />
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto px-margin-mobile md:px-gutter py-stack-lg w-full">
            <div className="max-w-[800px] mx-auto w-full">
              {feedback && (
                <div className="mb-6 border border-tertiary bg-surface-container px-4 py-3 font-label-caps text-label-caps text-primary no-corners">
                  {feedback}
                </div>
              )}

              {activeTab === 'published' && (
                <div className="mb-8 border border-tertiary p-4 bg-surface-container-low no-corners space-y-3">
                  <p className="font-label-caps text-label-caps text-primary">
                    Published Articles ({publishedArticles.length})
                  </p>
                  {publishedArticles.length === 0 ? (
                    <p className="text-secondary text-sm">No published articles yet.</p>
                  ) : (
                    publishedArticles.map((art) => (
                      <div
                        key={art.id}
                        className="flex items-center justify-between border-b border-tertiary/30 pb-2 last:border-b-0 last:pb-0"
                      >
                        <div>
                          <p className="font-bold text-primary">{art.title || 'Untitled'}</p>
                          <p className="text-xs text-secondary">
                            {art.categories?.name || 'Uncategorized'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectArticle(art)}
                          className="font-label-caps text-label-caps border border-tertiary px-3 py-1 hover:bg-primary hover:text-on-primary no-corners"
                        >
                          Edit
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'drafts' && draftArticles.length > 0 && !isPreview && (
                <div className="mb-8 border border-tertiary p-4 bg-surface-container-low no-corners space-y-2">
                  <p className="font-label-caps text-label-caps text-secondary">
                    Saved Drafts ({draftArticles.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {draftArticles.map((draft) => (
                      <button
                        key={draft.id}
                        type="button"
                        onClick={() => handleSelectArticle(draft)}
                        className={`font-label-caps text-label-caps border border-tertiary px-3 py-1.5 no-corners transition-colors ${articleId === draft.id
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface text-primary hover:bg-primary hover:text-on-primary'
                          }`}
                      >
                        {draft.title || 'Untitled Draft'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'analytics' && (
                <div className="mb-8 border border-tertiary p-6 bg-surface-container-lowest no-corners space-y-4">
                  <h2 className="font-headline-md text-headline-md font-bold text-primary">
                    Overview & Newsletter
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="border border-tertiary p-4 no-corners">
                      <p className="font-label-caps text-label-caps text-secondary">
                        Published Posts
                      </p>
                      <p className="font-headline-lg text-headline-lg font-bold text-primary mt-1">
                        {publishedArticles.length}
                      </p>
                    </div>
                    <div className="border border-tertiary p-4 no-corners">
                      <p className="font-label-caps text-label-caps text-secondary">
                        Drafts
                      </p>
                      <p className="font-headline-lg text-headline-lg font-bold text-primary mt-1">
                        {draftArticles.length}
                      </p>
                    </div>
                    <div className="border border-tertiary p-4 no-corners">
                      <p className="font-label-caps text-label-caps text-secondary">
                        Subscribers
                      </p>
                      <p className="font-headline-lg text-headline-lg font-bold text-primary mt-1">
                        {subscriberCount}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'library' && (
                <div className="mb-8 border border-tertiary p-6 bg-surface-container-lowest no-corners space-y-4">
                  <h2 className="font-headline-md text-headline-md font-bold text-primary">
                    Media Library ({mediaAssets.length})
                  </h2>
                  {mediaAssets.length === 0 ? (
                    <p className="text-secondary text-sm">
                      No uploaded images in Supabase Storage yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {mediaAssets.map((asset) => (
                        <div
                          key={asset.id}
                          className="border border-tertiary p-2 bg-surface no-corners space-y-2"
                        >
                          <img
                            src={asset.public_url}
                            alt={asset.file_name}
                            className="w-full h-28 object-cover border border-tertiary"
                          />
                          <p className="text-xs font-mono truncate text-primary">
                            {asset.file_name}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setStatus('Unsaved');
                }}
                className="w-full bg-transparent border-0 border-b border-tertiary font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary placeholder:text-secondary-fixed-dim pb-4 mb-stack-lg no-corners focus:ring-0 px-0"
                placeholder="Article Title..."
                type="text"
              />

              {isPreview ? (
                <article className="min-h-[400px] w-full space-y-6">
                  {excerpt && (
                    <p className="font-body-lg text-body-lg text-secondary border-b border-tertiary pb-4">
                      {excerpt}
                    </p>
                  )}
                  <div
                    className="preview-content font-body-md text-body-md text-on-surface"
                    dangerouslySetInnerHTML={{
                      __html:
                        highlightedPreviewHtml ||
                        '<p class="text-secondary">Nothing to preview yet.</p>',
                    }}
                  />
                </article>
              ) : (
                <RichTextEditor
                  value={content}
                  onChange={(newContent) => {
                    setContent(newContent);
                    setStatus('Unsaved');
                  }}
                  onMediaUploaded={() => void loadWorkspaceData()}
                />
              )}
            </div>
          </div>

          {/* Metadata Sidebar */}
          <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-tertiary bg-surface-container-lowest shrink-0 overflow-y-auto p-gutter">
            <h3 className="font-headline-md text-headline-md text-primary font-bold mb-stack-md border-b border-tertiary pb-4">
              Metadata
            </h3>

            <div className="space-y-stack-md">
              {/* Slug */}
              <div>
                <label className="block font-label-caps text-label-caps text-secondary mb-2">
                  Slug (URL)
                </label>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setStatus('Unsaved');
                  }}
                  className="w-full border border-tertiary bg-surface text-primary font-mono text-xs p-3 no-corners focus:ring-0"
                  placeholder="auto-generated-from-title"
                  type="text"
                />
              </div>

              {/* Categories */}
              <div>
                <label className="block font-label-caps text-label-caps text-secondary mb-2">
                  Category
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setStatus('Unsaved');
                    }}
                    className="w-full border border-tertiary bg-surface text-primary font-body-md text-body-md p-3 no-corners focus:ring-0 cursor-pointer appearance-none"
                  >
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Technology">Technology</option>
                        <option value="Programming">Programming</option>
                        <option value="Design">Design</option>
                        <option value="Architecture">Architecture</option>
                      </>
                    )}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-primary">
                    <span className="material-symbols-outlined">expand_more</span>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block font-label-caps text-label-caps text-secondary mb-2">
                  Tags
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="font-label-caps text-label-caps text-primary border border-tertiary px-3 py-1 flex items-center gap-1 no-corners"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="flex items-center"
                      >
                        <span className="material-symbols-outlined text-[14px] cursor-pointer">
                          close
                        </span>
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex border border-tertiary no-corners">
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && (e.preventDefault(), handleAddTag())
                    }
                    className="flex-1 border-0 bg-transparent focus:ring-0 font-body-md text-body-md p-2"
                    placeholder="Add tag..."
                    type="text"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="border-l border-tertiary px-3 hover:bg-surface-variant transition-colors text-primary flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[20px]">add</span>
                  </button>
                </div>
              </div>

              {/* Publication Date */}
              <div>
                <label className="block font-label-caps text-label-caps text-secondary mb-2">
                  Publish Date
                </label>
                <div className="flex border border-tertiary no-corners bg-surface relative">
                  <input
                    value={publishDate}
                    onChange={(e) => {
                      setPublishDate(e.target.value);
                      setStatus('Unsaved');
                    }}
                    className="w-full border-0 bg-transparent focus:ring-0 font-body-md text-body-md p-3 text-primary appearance-none [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                    type="date"
                  />
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-secondary border-l border-tertiary">
                    <span className="material-symbols-outlined">calendar_month</span>
                  </div>
                </div>
              </div>

              {/* Excerpt */}
              <div>
                <label className="block font-label-caps text-label-caps text-secondary mb-2">
                  Excerpt
                </label>
                <textarea
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    setStatus('Unsaved');
                  }}
                  className="w-full border border-tertiary bg-surface text-primary font-body-md text-body-md p-3 no-corners focus:ring-0 resize-none"
                  placeholder="Brief summary for indexing..."
                  rows={4}
                />
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}