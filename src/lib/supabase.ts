import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

// One shared client for the whole app. Only VITE_-prefixed env vars
// are exposed to the browser; the publishable key is safe to ship.
export const supabase = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
