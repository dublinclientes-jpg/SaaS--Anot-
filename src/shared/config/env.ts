const FALLBACK_SUPABASE_URL = "https://wxiyjvtqgvbvcscbxxnq.supabase.co";
const FALLBACK_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4aXlqdnRxZ3ZidmNzY2J4eG5xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxOTcxNjAsImV4cCI6MjA4MTc3MzE2MH0.03PrYEvv8xUUM-UVge_S4Kapo6RUBYkk5W0XPcxRg68";

/**
 * Centralized runtime config for frontend.
 *
 * Priority: Vite env vars -> legacy hardcoded fallback.
 * The fallback keeps backward compatibility while we migrate environments.
 */
export const appEnv = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || FALLBACK_SUPABASE_URL,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || FALLBACK_SUPABASE_ANON_KEY,
};

export function buildEdgeFunctionUrl(functionName: string, action?: string, query?: Record<string, string | number>) {
  const url = new URL(`${appEnv.supabaseUrl}/functions/v1/${functionName}`);

  if (action) {
    url.searchParams.set("action", action);
  }

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      url.searchParams.set(key, String(value));
    });
  }

  return url.toString();
}
