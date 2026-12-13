import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="w-full bottom-0 bg-background border-t border-tertiary mt-auto">
      <div className="flex flex-col md:flex-row justify-between items-center max-w-[800px] mx-auto px-margin-mobile py-stack-lg transition-opacity duration-200">
        <div className="mb-4 md:mb-0">
          <span className="font-label-caps text-label-caps font-bold text-primary">
            © {new Date().getFullYear()} The Bit Cavern. All rights reserved.
          </span>
        </div>
        <nav aria-label="Footer" className="flex gap-6 items-center">
          <Link to="/posts" className="text-secondary font-label-caps text-label-caps hover:text-primary transition-colors duration-200">
            Articles
          </Link>
          <Link to="/#newsletter" className="text-secondary font-label-caps text-label-caps hover:text-primary transition-colors duration-200">
            Newsletter
          </Link>
          <Link to="/about" className="text-secondary font-label-caps text-label-caps hover:text-primary transition-colors duration-200">
            About
          </Link>
        </nav>
      </div>
    </footer>
  );
}