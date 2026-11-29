/// <reference types="vite/client" />

// Typing the env vars turns a misspelled name into a compile error
// instead of a silent undefined.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  readonly VITE_VENMO_USERNAME?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
