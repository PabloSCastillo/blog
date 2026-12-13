import { useEffect, useState, type SyntheticEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { isSessionVerifiedInCurrentLoad, markSessionVerified } from '../lib/session';
import { Seo } from '../components/Seo';

export function LoginView() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkAlreadyVerifiedInLoad = async () => {
      if (!isSessionVerifiedInCurrentLoad()) return;
      const { data } = await supabase.auth.getSession();
      if (active && data.session) {
        navigate('/admin', { replace: true });
      }
    };

    void checkAlreadyVerifiedInLoad();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleAuth = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session) {
      setErrorMsg(error?.message || 'Unable to authenticate session.');
      setLoading(false);
      return;
    }

    markSessionVerified();
    navigate('/admin', { replace: true });
  };

  return (
    <div className="bg-surface font-body-md text-on-surface antialiased min-h-screen flex flex-col justify-between">
      <Seo title="Sign in" description="Restricted area." path="/login" noindex />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        precedence="default"
      />
      <header className="w-full py-stack-md">
        <div className="max-w-container-max mx-auto px-gutter flex items-center justify-center">
          <Link
            to="/"
            className="font-label-caps text-label-caps uppercase tracking-widest text-primary hover:text-secondary transition-colors"
          >
            MINIMALIST
          </Link>
        </div>
      </header>

      <main className="w-full flex-1 flex items-center justify-center px-gutter py-stack-md bg-surface">
        <div className="w-full max-w-[420px] mx-auto">
          <div className="flex flex-col w-full">
            <div className="w-full h-0.5 bg-primary mb-stack-md" />

            <div className="bg-surface-container-lowest p-stack-md sm:p-stack-lg rounded-none transition-all duration-200">
              <form className="space-y-stack-md" onSubmit={handleAuth}>
                <div className="space-y-2">
                  <div className="flex justify-between items-baseline">
                    <label
                      htmlFor="username"
                      className="font-label-caps text-label-caps uppercase tracking-wider text-on-surface"
                    >
                      USER
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      id="username"
                      name="username"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@minimalist.blog"
                      className="w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-3.5 py-3 rounded-none placeholder:text-outline-variant focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-baseline">
                    <label
                      htmlFor="password"
                      className="font-label-caps text-label-caps uppercase tracking-wider text-on-surface"
                    >
                      PASS
                    </label>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-surface-container-low text-on-surface font-body-md text-body-md pl-3.5 pr-12 py-3 rounded-none placeholder:text-outline-variant focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-colors"
                    />
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-0 top-0 bottom-0 px-3.5 flex items-center justify-center text-on-surface-variant hover:text-on-surface focus:outline-none"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="font-label-caps text-label-caps text-error">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative w-full bg-primary text-on-primary font-label-caps text-label-caps uppercase tracking-widest py-4 px-6 rounded-none hover:bg-neutral-800 active:bg-neutral-900 disabled:opacity-60 focus:outline-none transition-colors flex items-center justify-center gap-2"
                  >
                    <span>
                      {loading
                        ? 'Authenticating...'
                        : 'SIGN IN'}
                    </span>
                    <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full py-stack-md">
        <div className="max-w-container-max mx-auto px-gutter text-center">
          <p className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">
            © {new Date().getFullYear()} MINIMALIST. ALL RIGHTS RESERVED.
          </p>
        </div>
      </footer>
    </div>
  );
}