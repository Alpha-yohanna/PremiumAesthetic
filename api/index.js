// Vercel serverless entry point for the whole API.
// vercel.json rewrites every /api/* request here; req.url keeps the original
// path (/api/orders/…), so the existing router in server/index.js handles it
// exactly as the standalone server does — same routes, auth, payment checks,
// and raw-body webhook signature verification (the body is read from the
// request stream; nothing here parses or alters it).
// Secrets come from Vercel's environment variables, never from this file.
import { handleRequest } from '../server/index.js'

export default handleRequest
