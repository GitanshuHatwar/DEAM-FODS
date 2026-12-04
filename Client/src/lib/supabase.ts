import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function resolveIsMockMode(opts: {
  useMocks?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}): boolean {
  const url = opts.supabaseUrl?.trim();
  const key = opts.supabaseAnonKey?.trim();
  const hasRealSupabaseConfig =
    Boolean(
      url &&
        url.startsWith("http") &&
        !url.includes("your-project-ref") &&
        !url.includes("placeholder-project"),
    ) &&
    Boolean(
      key &&
        key !== "your-supabase-anon-key" &&
        key !== "placeholder-anon-key",
    );

  if (opts.useMocks !== undefined && opts.useMocks !== "") {
    return opts.useMocks.toString().toLowerCase() === "true";
  }
  return !hasRealSupabaseConfig;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
)?.trim();

export const isMockMode = resolveIsMockMode({
  useMocks: import.meta.env.VITE_USE_MOCKS as string | undefined,
  supabaseUrl,
  supabaseAnonKey,
});

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const url =
    supabaseUrl && supabaseUrl.startsWith("http")
      ? supabaseUrl
      : "https://placeholder-project.supabase.co";
  const key = supabaseAnonKey || "placeholder-anon-key";
  client = createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}
