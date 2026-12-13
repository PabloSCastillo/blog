import { Link, useLocation } from 'react-router-dom';
import { Seo } from '../components/Seo';

export function NotFoundView() {
  const { pathname } = useLocation();

  return (
    <section className="py-stack-md space-y-4">
      <Seo
        title="Page not found"
        description="The page you are looking for does not exist."
        path={pathname}
        noindex
      />
      <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-primary">
        Page not found
      </h1>
      <p className="font-body-md text-body-md text-secondary">
        This page doesn&apos;t exist or was moved.
      </p>
      <Link
        to="/posts"
        className="inline-block font-label-caps text-label-caps border border-tertiary px-4 py-2 text-primary hover:bg-primary hover:text-on-primary transition-colors no-corners"
      >
        Browse all posts
      </Link>
    </section>
  );
}
