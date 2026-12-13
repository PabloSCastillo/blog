import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchRecentPosts, postPath, type ArticleSummary } from '../lib/content';
import { useInitialData } from '../lib/initialData';
import { Seo } from '../components/Seo';
import { NewsletterForm } from '../components/NewsletterForm';
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from '../lib/site';

// Caché de sesión: volver a la home no repite la petición.
let recentPostsCache: ArticleSummary[] | null = null;

const DIGITAL_WORLD_AREAS = [
  {
    title: 'Artificial Intelligence',
    description:
      'Explore the technologies behind intelligent systems, Large Language Models, Machine Learning, Generative AI, RAG architectures, and AI agents.',
  },
  {
    title: 'Software Development',
    description:
      'Dive into programming languages, backend engineering, software architecture, APIs, databases, and development practices.',
  },
  {
    title: 'Automation & Integration',
    description:
      'Discover workflow automation, intelligent agents, system integrations, APIs, and tools that help simplify complex processes.',
  },
  {
    title: 'Emerging Technologies',
    description:
      'Explore new ideas, technological trends, digital transformation, cloud computing, cybersecurity, and the innovations shaping tomorrow.',
  },
  {
    title: 'Science & Technology',
    description:
      'Understand the scientific discoveries and engineering breakthroughs behind modern technology, from robotics to connected devices.',
  },
  {
    title: 'Experiments & Projects',
    description:
      'Go beyond theory. Explore practical implementations, technical experiments, personal projects, and lessons learned along the way.',
  },
];

export function HomeView() {
  const initial = useInitialData().home;
  const [recentPosts, setRecentPosts] = useState<ArticleSummary[] | null>(
    () => initial ?? recentPostsCache
  );

  useEffect(() => {
    if (recentPosts) {
      recentPostsCache = recentPosts;
      return;
    }
    const controller = new AbortController();

    fetchRecentPosts(4, controller.signal)
      .then(setRecentPosts)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) console.error('Error loading recent posts:', err);
      });

    return () => controller.abort();
  }, [recentPosts]);

  return (
    <div className="w-full space-y-stack-lg">
      <Seo
        description={SITE_DESCRIPTION}
        path="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_NAME,
          url: absoluteUrl('/'),
          description: SITE_DESCRIPTION,
          publisher: { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') },
        }}
      />
      {/* Hero / Intro */}
      <section className="space-y-4 border-b border-tertiary pb-8">
        <p className="font-label-caps text-label-caps text-secondary">
          THE BIT CAVERN
        </p>
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-primary">
          Explore Technology. Understand Innovation. Build the Future.
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface leading-relaxed">
          A space for curious minds passionate about technology, software
          development, and the ideas shaping our digital world.
        </p>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          From Artificial Intelligence and Machine Learning to software
          engineering, emerging technologies, and digital innovation — explore
          concepts, discover new perspectives, and understand the technology
          behind tomorrow.
        </p>
        <p className="font-body-md text-body-md text-primary font-bold">
          Technology is constantly evolving. Let&apos;s explore it together.
        </p>
      </section>

      {/* Explore the Digital World */}
      <section className="space-y-4 border-b border-tertiary pb-8">
        <div className="space-y-2">
          <h2 className="font-headline-md text-headline-md font-bold text-primary">
            Explore the Digital World
          </h2>
          <p className="font-body-md text-body-md text-secondary">
            Discover different areas of technology, from fundamental concepts to
            advanced applications.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {DIGITAL_WORLD_AREAS.map((area) => (
            <article
              key={area.title}
              className="border border-tertiary p-5 bg-surface-container-lowest no-corners space-y-2"
            >
              <h3 className="font-headline-sm text-headline-sm font-bold text-primary">
                {area.title}
              </h3>
              <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                {area.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Discover New Ideas + Recent Posts */}
      <section className="space-y-5 border-b border-tertiary pb-8">
        <div className="space-y-3">
          <h2 className="font-headline-md text-headline-md font-bold text-primary">
            Discover New Ideas
          </h2>
          <p className="font-body-md text-body-md text-on-surface leading-relaxed">
            Technology moves fast. Stay curious and explore articles, tutorials,
            explanations, and technical insights covering the topics that matter.
          </p>
          <p className="font-body-md text-body-md text-secondary leading-relaxed">
            From understanding the fundamentals of Artificial Intelligence to
            exploring software architecture and building real-world applications,
            every article is an opportunity to learn something new.
          </p>
          <p className="font-body-md text-body-md text-primary font-bold">
            Explore ideas. Expand your knowledge. Keep building.
          </p>
        </div>

        {recentPosts && recentPosts.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="font-label-caps text-label-caps text-secondary">
                Latest Articles
              </span>
              <Link
                to="/posts"
                className="font-label-caps text-label-caps text-primary underline underline-offset-4"
              >
                View all posts →
              </Link>
            </div>
            <div className="space-y-3">
              {recentPosts.map((post) => {
                const postUrl = postPath(post);
                return (
                  <div
                    key={post.id}
                    className="border border-tertiary p-4 bg-surface-container-low no-corners flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <Link
                        to={postUrl}
                        className="font-bold text-primary hover:underline underline-offset-4"
                      >
                        {post.title}
                      </Link>
                      {post.excerpt && (
                        <p className="text-sm text-secondary mt-1">{post.excerpt}</p>
                      )}
                    </div>
                    <Link
                      to={postUrl}
                      className="font-label-caps text-label-caps text-primary shrink-0"
                    >
                      Read →
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Going Deeper into Artificial Intelligence */}
      <section className="space-y-3 border-b border-tertiary pb-8">
        <h2 className="font-headline-md text-headline-md font-bold text-primary">
          Going Deeper into Artificial Intelligence
        </h2>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          Artificial Intelligence is transforming industries, redefining software
          development, and opening new possibilities for innovation.
        </p>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          But beyond the hype, there is a fascinating world of algorithms,
          mathematical models, neural networks, and intelligent systems worth
          understanding.
        </p>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          At The Bit Cavern, we explore AI from its foundations to its
          real-world applications.
        </p>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          Discover how Machine Learning works, understand the architecture behind
          Large Language Models, experiment with Generative AI, and explore how
          to build intelligent applications.
        </p>
        <p className="font-body-md text-body-md text-primary font-bold">
          Don&apos;t just use AI. Understand it. Build with it.
        </p>
      </section>

      {/* Beyond Today's Technology */}
      <section className="space-y-3 border-b border-tertiary pb-8">
        <h2 className="font-headline-md text-headline-md font-bold text-primary">
          Beyond Today&apos;s Technology
        </h2>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          The future of technology is being built today.
        </p>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          From cloud computing and robotics to the Internet of Things,
          automation, and renewable energy, innovation continues to challenge
          what we thought was possible.
        </p>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          We explore emerging technologies, interesting ideas, and real-world
          applications to understand not only what is changing, but why it
          matters.
        </p>
        <p className="font-body-md text-body-md text-primary font-bold">
          Curiosity is the starting point of every discovery.
        </p>
      </section>

      {/* Behind The Bit Cavern */}
      <section className="space-y-3 border-b border-tertiary pb-8">
        <h2 className="font-headline-md text-headline-md font-bold text-primary">
          Behind The Bit Cavern
        </h2>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          I&apos;m a Software Developer and Functional Analyst passionate about
          technology, problem-solving, and continuous learning.
        </p>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          With over 10 years of experience in software development, I&apos;ve
          worked with different technologies, explored software architectures,
          and built solutions focused on real-world problems.
        </p>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          I&apos;m particularly interested in Artificial Intelligence, backend
          engineering, automation, and the intersection between technology and
          innovation.
        </p>
        <p className="font-body-md text-body-md text-secondary leading-relaxed">
          The Bit Cavern is my personal space to share knowledge, document
          experiments, explore new ideas, and learn by building.
        </p>
        <p className="font-body-md text-body-md text-on-surface leading-relaxed">
          I believe that understanding technology requires more than following
          trends. It requires curiosity, experimentation, and a willingness to
          keep learning.
        </p>
        <p className="font-body-md text-body-md text-primary font-bold">
          Always curious. Always building.
        </p>
      </section>

      {/* Stay Ahead of the Curve + Newsletter */}
      <section
        id="newsletter"
        className="border border-tertiary p-6 bg-surface-container-low no-corners space-y-4 scroll-mt-8"
      >
        <div className="space-y-2">
          <h2 className="font-headline-md text-headline-md font-bold text-primary">
            Stay Ahead of the Curve
          </h2>
          <p className="font-body-md text-body-md text-on-surface leading-relaxed">
            Technology never stops evolving. Neither should your curiosity.
          </p>
          <p className="font-body-md text-body-md text-secondary leading-relaxed">
            Subscribe to The Bit Cavern newsletter and receive selected articles,
            technical insights, interesting discoveries, and updates about
            software development and Artificial Intelligence.
          </p>
          <p className="font-body-md text-body-md text-secondary leading-relaxed">
            No unnecessary noise. Just technology, ideas, and knowledge worth
            exploring.
          </p>
          <p className="font-body-md text-body-md text-primary font-bold">
            Stay curious. Stay informed.
          </p>
        </div>

        <NewsletterForm source="blog_home" />
      </section>
    </div>
  );
}