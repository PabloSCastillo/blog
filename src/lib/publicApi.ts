/**
 * Cliente mínimo de la API REST de Supabase (PostgREST) para las vistas públicas.
 * Evita cargar `@supabase/supabase-js` (auth, realtime, storage…) en el bundle del lector;
 * el SDK completo queda solo en el área de administración.
 */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const REST_URL = `${SUPABASE_URL}/rest/v1`;

const baseHeaders: Record<string, string> = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
};

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let body: { message?: string; code?: string } = {};
  try {
    body = await res.json();
  } catch {
    /* cuerpo vacío o no JSON */
  }
  return new ApiError(body.message || `HTTP ${res.status}`, res.status, body.code);
}

/** GET /rest/v1/:table con parámetros PostgREST (`select`, `order`, filtros `col=eq.valor`, `limit`). */
export async function restSelect<T>(
  table: string,
  params: Record<string, string>,
  signal?: AbortSignal
): Promise<T[]> {
  const res = await fetch(`${REST_URL}/${table}?${new URLSearchParams(params)}`, {
    headers: baseHeaders,
    signal,
  });
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as T[];
}

/** POST /rest/v1/:table sin devolver la fila (compatible con RLS de solo inserción). */
export async function restInsert(table: string, row: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${REST_URL}/${table}`, {
    method: 'POST',
    headers: { ...baseHeaders, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw await toApiError(res);
}
