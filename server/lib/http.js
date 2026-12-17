import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { timingSafeEqual } from 'node:crypto'

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
}

export function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
  })
  res.end(JSON.stringify(body))
}

/**
 * Lets the listed website origins call the API from a browser. Returns true
 * when the request was a preflight and has been answered. No cookies are
 * used (sign-in is a Bearer token), so credentials are not enabled.
 */
export function applyCors(req, res, allowed) {
  const origin = req.headers.origin
  if (allowed.length) res.setHeader('Vary', 'Origin')
  const ok = origin && allowed.includes(origin)
  if (ok) res.setHeader('Access-Control-Allow-Origin', origin)
  if (req.method !== 'OPTIONS') return false
  if (ok) {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE')
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
    res.setHeader('Access-Control-Max-Age', '600')
  }
  res.writeHead(204).end()
  return true
}

/** Reads the raw request body (Buffer) with a size limit. */
export function readRaw(req, limit = 100_000) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > limit) {
        reject(new HttpError(413, 'Request body too large.'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export async function readJson(req, limit) {
  const raw = await readRaw(req, limit)
  if (!raw.length) return {}
  try {
    return JSON.parse(raw.toString('utf8'))
  } catch {
    throw new HttpError(400, 'Invalid JSON body.')
  }
}

// ---------------------------------------------------------------- rate limit
const buckets = new Map()
/** Fixed-window limiter per IP + bucket name. */
export function rateLimit(req, name, max, windowMs = 60_000) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || 'unknown'
  const key = `${name}:${ip}`
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || now > b.reset) buckets.set(key, { count: 1, reset: now + windowMs })
  else if (++b.count > max) throw new HttpError(429, 'Too many requests. Please wait a moment and try again.')
}
setInterval(() => {
  const now = Date.now()
  for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k)
}, 60_000).unref()

export function safeEqual(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

// ---------------------------------------------------------------- static files
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

/** Serves the built SPA from `dir`, falling back to index.html for routes. */
export function serveStatic(req, res, dir) {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let file = normalize(join(dir, url))
  if (!file.startsWith(normalize(dir))) return sendJson(res, 400, { error: 'Bad path' })
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(dir, 'index.html')
  if (!existsSync(file)) return sendJson(res, 404, { error: 'Build not found. Run `npm run build`.' })
  const immutable = url.startsWith('/assets/')
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    ...SECURITY_HEADERS,
  })
  createReadStream(file).pipe(res)
}
