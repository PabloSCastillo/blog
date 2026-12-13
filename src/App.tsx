import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import {
  Routes,
  Route,
  Outlet,
  useLocation,
} from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeView } from './pages/HomeView';
import { PostsView } from './pages/PostsView';
import { PostView } from './pages/PostView';
import { AboutView } from './pages/AboutView';
import { NotFoundView } from './pages/NotFoundView';

// Admin y login (TipTap, ProseMirror, iconos) se descargan solo al visitarlos:
// el lector público nunca paga ese peso.
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const LoginView = lazy(() =>
  import('./pages/LoginView').then((m) => ({ default: m.LoginView }))
);

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <Navbar />
      <main className="flex-grow max-w-[800px] mx-auto w-full px-margin-mobile pt-stack-xl pb-stack-xl">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function FullScreenMessage({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface font-label-caps text-label-caps">
      {children}
    </div>
  );
}

/** Rutas de la app. El router (Browser/Static) lo provee cada punto de entrada. */
export function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<FullScreenMessage>Loading...</FullScreenMessage>}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomeView />} />
            <Route path="/posts" element={<PostsView />} />
            <Route path="/post/:slug" element={<PostView />} />
            <Route path="/about" element={<AboutView />} />
            <Route path="*" element={<NotFoundView />} />
          </Route>

          <Route path="/login" element={<LoginView />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
