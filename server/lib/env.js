// Tiny .env loader (no dependency). Real environment variables always win.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

function load(file) {
  const path = join(ROOT, file)
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m || line.trim().startsWith('#')) continue
    const value = m[2].replace(/^(['"])(.*)\1$/, '$2')
    if (process.env[m[1]] === undefined) process.env[m[1]] = value
  }
}
load('.env.local')
load('.env')

const env = process.env

export const CONFIG = {
  port: Number(env.PORT || 8787),
  production: env.NODE_ENV === 'production',
  publicSiteUrl: (env.PUBLIC_SITE_URL || '').replace(/\/$/, ''),
  dataDir: env.DATA_DIR || join(ROOT, 'server', 'data'),
  adminToken: env.ADMIN_TOKEN || '',
  // Extra website origins allowed to call the API from a browser. Empty =
  // same origin only (the normal setup: Vite's proxy, or this server's dist/).
  corsOrigins: (env.CORS_ORIGINS || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean),
  // Sign-in checks use the PUBLIC key: tokens are verified via Supabase's own
  // API and RLS. Falls back to the VITE_ variables so one .env serves both apps.
  // `secretKey` lets this server store data in Supabase. SERVER ONLY — never
  // give it a VITE_ name, which would publish it to every visitor.
  supabase: {
    url: (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/$/, ''),
    anonKey:
      env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '',
    secretKey: env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '',
  },
  paystack: {
    secretKey: (env.PAYSTACK_SECRET_KEY || '').trim(),
    // Real money stays off until this is switched on deliberately.
    allowLive: (env.PAYSTACK_ALLOW_LIVE || '').trim().toLowerCase() === 'true',
  },
  flutterwave: {
    // FLUTTERWAVE_… are the names used before; they still work.
    secretKey: (env.FLW_SECRET_KEY || env.FLUTTERWAVE_SECRET_KEY || '').trim(),
    publicKey: (env.FLW_PUBLIC_KEY || '').trim(),
    webhookHash: (env.FLW_SECRET_HASH || env.FLUTTERWAVE_WEBHOOK_HASH || '').trim(),
    // 'test' or 'live'. Live also needs FLW_SECRET_HASH and an https PUBLIC_SITE_URL.
    env: (env.FLW_ENV || 'test').trim(),
  },
  // Only for local testing with sample products and TEST keys.
  allowPlaceholderProducts: env.ALLOW_PLACEHOLDER_PRODUCTS === 'true',
}
