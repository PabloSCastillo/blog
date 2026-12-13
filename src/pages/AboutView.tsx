import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { SITE_NAME } from '../lib/site';

export function AboutView() {
  return (
    <section className="w-full space-y-stack-md">
      <Seo
        title="About"
        description={`Software developer and functional analyst with 10+ years of experience in backend, APIs, automation and AI. The person behind ${SITE_NAME}.`}
        path="/about"
      />
      <div className="flex items-center justify-between border-b border-tertiary pb-4">
        <Link
          to="/"
          className="font-label-caps text-label-caps text-secondary hover:text-primary transition-colors"
        >
          ← Back to Home
        </Link>
        <span className="font-label-caps text-label-caps text-secondary">
          Profile
        </span>
      </div>

      <header className="space-y-2 border-b border-tertiary pb-6">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-primary">
          About Me
        </h1>
      </header>

      <div className="space-y-5 font-body-lg text-body-lg text-on-surface leading-relaxed">
        <p>
          I&apos;m a Software Developer and Functional Analyst passionate about
          technology, problem-solving, and building meaningful software solutions.
        </p>

        <p>
          With over 10 years of experience in software development, I&apos;ve
          worked across backend development, API integrations, automation, and
          business analysis.
        </p>

        <p>
          I&apos;m particularly interested in Artificial Intelligence, Machine
          Learning, and how emerging technologies can transform the way we build
          software and solve real-world problems.
        </p>

        <p>
          Through this blog, I share what I learn, explore new technologies,
          experiment with ideas, and document my journey as a developer.
        </p>

        <p>
          I believe in continuous learning, sharing knowledge, and understanding
          technology beyond just using it.
        </p>
      </div>
    </section>
  );
}