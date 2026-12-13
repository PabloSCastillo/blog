import { NavLink, Link } from 'react-router-dom';

export function Navbar() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `font-label-caps text-label-caps px-2.5 py-1.5 transition-colors no-corners ${
      isActive
        ? 'bg-primary text-on-primary font-bold'
        : 'text-secondary hover:text-primary'
    }`;

  return (
    <header className="w-full border-b border-tertiary bg-surface">
      <div className="max-w-[800px] mx-auto px-margin-mobile md:px-gutter py-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <Link
          to="/"
          className="font-headline-md text-headline-md font-bold text-primary text-center tracking-tight"
        >
          THE BIT CAVERN
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center justify-center gap-2 sm:gap-4"
        >
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/posts" className={linkClass}>
            Posts
          </NavLink>
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
        </nav>
      </div>
    </header>
  );
}