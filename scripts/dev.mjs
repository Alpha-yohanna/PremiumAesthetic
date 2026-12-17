// Starts the API server and the Vite dev server together (no extra dependencies).
//
//   npm run dev       → API (node --watch server/index.js) + Vite
//   npm run dev:web   → Vite only (the API must be started separately)
//
// Both processes share the terminal; output is prefixed so you can tell them
// apart. Stopping this script (Ctrl+C) stops both.
import { spawn } from 'node:child_process'

const procs = [
  { name: 'api', color: '\x1b[33m', cmd: process.execPath, args: ['--watch', 'server/index.js'] },
  { name: 'web', color: '\x1b[36m', cmd: process.execPath, args: ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)] },
]

const children = procs.map(({ name, color, cmd, args }) => {
  const child = spawn(cmd, args, { stdio: ['inherit', 'pipe', 'pipe'], env: process.env })
  const prefix = `${color}[${name}]\x1b[0m `
  const pipe = (stream, out) => {
    let buf = ''
    stream.on('data', (chunk) => {
      buf += chunk
      const lines = buf.split(/\r?\n/)
      buf = lines.pop()
      for (const line of lines) out.write(prefix + line + '\n')
    })
  }
  pipe(child.stdout, process.stdout)
  pipe(child.stderr, process.stderr)
  child.on('exit', (code) => {
    console.log(`${prefix}exited with code ${code}`)
    shutdown(code ?? 0)
  })
  return child
})

let stopping = false
function shutdown(code) {
  if (stopping) return
  stopping = true
  for (const c of children) if (c.exitCode === null) c.kill()
  setTimeout(() => process.exit(code), 300)
}
process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
