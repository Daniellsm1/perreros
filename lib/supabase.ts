import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

// Configuración en .env (ver .env.example). Sin estas variables la app corre en MODO DEMO:
// datos de ejemplo locales y rol simulado (así funciona `npm run check` sin backend).
const URL_SB = process.env.EXPO_PUBLIC_SUPABASE_URL;
const CLAVE = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const MODO_DEMO = !URL_SB || !CLAVE;

let cliente: SupabaseClient | null = null;

/** Cliente perezoso: no se crea durante el render estático (sin window). */
export function sb(): SupabaseClient | null {
  if (MODO_DEMO) return null;
  if (Platform.OS === 'web' && typeof window === 'undefined') return null;
  cliente ??= createClient(URL_SB!, CLAVE!, {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  });
  return cliente;
}
