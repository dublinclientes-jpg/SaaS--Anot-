/**
 * infrastructure/supabase/client.ts
 * Canonical Supabase client location for the modular architecture.
 * Old path: src/integrations/supabase/client.ts (re-exports from here)
 */
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { appEnv } from "@/shared/config/env";

export const supabase = createClient<Database>(appEnv.supabaseUrl, appEnv.supabaseAnonKey, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  }
});
