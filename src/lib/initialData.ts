import { createContext, useContext } from 'react';
import type { ArticleSummary, PostRecord, PostsIndex } from './content';

/** Datos obtenidos en el build e incrustados en cada HTML prerenderizado. */
export interface InitialData {
  /** Ruta para la que se generaron; el cliente solo hidrata si coincide. */
  path: string;
  home?: ArticleSummary[];
  posts?: PostsIndex;
  post?: { slug: string; post: PostRecord | null };
}

declare global {
  interface Window {
    __INITIAL_DATA__?: InitialData;
  }
}

export const InitialDataContext = createContext<InitialData | null>(null);

export function useInitialData(): Partial<InitialData> {
  return useContext(InitialDataContext) ?? {};
}
