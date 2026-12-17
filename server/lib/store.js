// ------------------------------------------------------------------
// Minimal JSON-file persistence.
//
// Used by db/file.js, the fallback when Supabase is not configured. Each
// collection lives in DATA_DIR/<name>.json; writes are serialised and
// atomic (tmp+rename).
// ------------------------------------------------------------------
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONFIG } from './env.js'

const cache = new Map()
let queue = Promise.resolve()

function load(name, seed) {
  if (cache.has(name)) return cache.get(name)
  const file = join(CONFIG.dataDir, `${name}.json`)
  let rows
  if (existsSync(file)) rows = JSON.parse(readFileSync(file, 'utf8'))
  else {
    rows = typeof seed === 'function' ? seed() : []
    persist(name, rows)
  }
  cache.set(name, rows)
  return rows
}

function persist(name, rows) {
  mkdirSync(CONFIG.dataDir, { recursive: true })
  const file = join(CONFIG.dataDir, `${name}.json`)
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, JSON.stringify(rows, null, 2))
  renameSync(tmp, file)
}

export function collection(name, { key = 'id', seed } = {}) {
  const rows = () => load(name, seed)
  return {
    all: () => rows(),
    get: (id) => rows().find((r) => r[key] === id) ?? null,
    find: (fn) => rows().find(fn) ?? null,
    filter: (fn) => rows().filter(fn),
    /** Serialised read-modify-write. `fn(rows)` may mutate and return a value. */
    mutate(fn) {
      const run = queue.then(() => {
        const result = fn(rows())
        persist(name, rows())
        return result
      })
      queue = run.catch(() => {})
      return run
    },
  }
}
