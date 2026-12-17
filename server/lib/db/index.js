// Picks where the server keeps its data:
//   SUPABASE_SECRET_KEY set  → Supabase (PostgreSQL)
//   not set                  → JSON files in DATA_DIR (local fallback)
import { CONFIG } from '../env.js'
import { createFileDb } from './file.js'
import { createSupabaseDb } from './supabase.js'

/** A publishable/anon key here would fail on every write, so refuse it up front. */
function assertSecretKey(key) {
  if (key.startsWith('sb_secret_')) return
  let role = null
  try {
    role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role
  } catch {
    /* not a JWT */
  }
  if (role !== 'service_role') {
    throw new Error('SUPABASE_SECRET_KEY must be the project’s SECRET key (sb_secret_…), not the publishable key. See Supabase → Project Settings → API Keys.')
  }
}

function open() {
  if (!CONFIG.supabase.secretKey) return createFileDb()
  if (!CONFIG.supabase.url) throw new Error('SUPABASE_SECRET_KEY is set but VITE_SUPABASE_URL is missing.')
  assertSecretKey(CONFIG.supabase.secretKey)
  return createSupabaseDb()
}

export const db = open()
