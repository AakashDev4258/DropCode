import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/** Public Realtime client. No editor session broker or server credentials. */
function createStandaloneClient() {
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing public DropCode connection settings.");

  const publicFetch: typeof fetch = (input, init) => {
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    if (key.startsWith("sb_publishable_") && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };

  return createClient<Database>(url, key, {
    global: { fetch: publicFetch },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

let instance: ReturnType<typeof createStandaloneClient> | undefined;
export const supabase = new Proxy({} as ReturnType<typeof createStandaloneClient>, {
  get(_, property, receiver) {
    instance ??= createStandaloneClient();
    return Reflect.get(instance, property, receiver);
  },
});