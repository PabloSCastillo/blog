import { useState, type FormEvent } from 'react';
import { ApiError, restInsert } from '../lib/publicApi';

interface NewsletterFormProps {
  /** Origen del suscriptor para segmentar secuencias, p. ej. `blog_home` o `post:mi-slug`. */
  source: string;
}

type Status = 'idle' | 'submitting' | 'success' | 'duplicate' | 'error';

export function NewsletterForm({ source }: NewsletterFormProps) {
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;

    // Anti-spam: los bots rellenan el campo oculto. Se simula éxito sin guardar.
    if (honeypot) {
      setStatus('success');
      return;
    }

    setStatus('submitting');

    try {
      await restInsert('newsletter_subscribers', { email: cleanEmail, active: true, source });
    } catch (err) {
      if (err instanceof ApiError && err.code === '23505') {
        setStatus('duplicate');
      } else {
        console.error('Newsletter subscription failed:', err);
        setStatus('error');
      }
      return;
    }

    setEmail('');
    setStatus('success');
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 pt-2">
        <label htmlFor={`newsletter-email-${source}`} className="sr-only">
          Email address
        </label>
        <input
          id={`newsletter-email-${source}`}
          type="email"
          name="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="flex-1 border border-tertiary bg-surface px-3.5 py-2.5 font-body-md text-body-md text-primary no-corners focus:ring-0"
        />
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="font-label-caps text-label-caps bg-primary text-on-primary border border-tertiary px-5 py-2.5 hover:bg-surface hover:text-primary disabled:opacity-50 transition-colors no-corners"
        >
          {status === 'submitting' ? 'Sending...' : 'Subscribe'}
        </button>
      </form>

      <p role="status" aria-live="polite" className="font-label-caps text-label-caps min-h-[1em]">
        {status === 'success' && (
          <span className="text-primary">You&apos;re in. Thanks for subscribing.</span>
        )}
        {status === 'duplicate' && (
          <span className="text-primary">This email is already subscribed.</span>
        )}
        {status === 'error' && (
          <span className="text-error">
            Something went wrong. Please try again in a moment.
          </span>
        )}
      </p>
    </>
  );
}
