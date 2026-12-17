import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
// The API server (server/index.js) listens on PORT (default 8787, read from
// the environment or .env). Vite forwards /api to it in development and
// preview so the browser only ever talks to one origin. The port is resolved
// from the same variables the server uses, so the two can never disagree.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const apiPort = env.API_PORT || env.PORT || 8787
  const API_TARGET = `http://localhost:${apiPort}`

  let warned = false
  const proxy = {
    '/api': {
      target: API_TARGET,
      changeOrigin: false,
      configure(p) {
        // Explain the most common cause instead of a bare ECONNREFUSED.
        p.on('error', (err) => {
          if (err.code !== 'ECONNREFUSED' && err.errors?.[0]?.code !== 'ECONNREFUSED') return
          if (warned) return
          warned = true
          console.warn(`\n  ⚠ API server is not reachable at ${API_TARGET}.\n    Start it with "npm run server" (or use "npm run dev" to start both).\n`)
          setTimeout(() => (warned = false), 30_000)
        })
      },
    },
  }

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    build: {
      rollupOptions: {
        output: {
          // Keep vendor code in stable, cacheable chunks.
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('framer-motion') || id.includes('motion-')) return 'motion'
            if (id.includes('@supabase')) return 'supabase'
            if (id.includes('react-router')) return 'router'
            if (id.includes('recharts') || id.includes('d3-')) return 'charts'
            if (id.includes('react')) return 'react'
          },
        },
      },
    },
  }
})
