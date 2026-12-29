import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

const url = supabaseUrl || "https://configuration-required.supabase.co";
const key = supabaseKey || "configuration-required";

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Na tela de entrada, a troca de senha não deve abrir o inventário.
export const acessoTemporario = createClient(url, key, {
  auth: {
    storageKey: "inventario-troca-senha",
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
}).auth;
