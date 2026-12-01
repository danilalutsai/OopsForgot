/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_VAPID_PUBLIC_KEY?: string;
  /** the Web client ID from Google Cloud; without it Google sign-in redirects through Supabase */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}
