export function publicCredential(key: unknown): boolean;
export function readPublicCardPage(after: string | null, signal: AbortSignal | null, config?: {VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string}, fetcher?: typeof fetch): Promise<Response>;
