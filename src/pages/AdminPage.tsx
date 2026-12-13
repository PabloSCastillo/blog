import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import {
  clearSessionVerified,
  isSessionVerifiedInCurrentLoad,
  markSessionVerified,
} from '../lib/session';
import { AdminEditor } from './AdminEditor';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const [checking, setChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyCurrentSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      setIsAuthenticated(Boolean(data.session) && isSessionVerifiedInCurrentLoad());
      setChecking(false);
    };

    void verifyCurrentSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === 'SIGNED_IN' && session) {
        markSessionVerified();
        setIsAuthenticated(true);
      } else if (event === 'SIGNED_OUT' || !session) {
        clearSessionVerified();
        setIsAuthenticated(false);
      } else {
        setIsAuthenticated(Boolean(session) && isSessionVerifiedInCurrentLoad());
      }
      setChecking(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface font-label-caps text-label-caps">
        Verifying session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

/** Ruta /admin completa (guardia + editor) en un único chunk cargado bajo demanda. */
export function AdminPage() {
  return (
    <ProtectedRoute>
      <AdminEditor />
    </ProtectedRoute>
  );
}
