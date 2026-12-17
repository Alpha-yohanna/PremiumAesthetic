import { useMemo, useState } from 'react'
import { resolveRange } from '../lib/dates'
import { STORAGE_KEYS, readJSON, writeJSON } from '../services/storage'

/** Date-range filter state, remembered per screen for the session. */
export default function useRangeFilter(id, initial = { preset: '30d' }) {
  const [filter, setFilterState] = useState(() => readJSON(`${STORAGE_KEYS.ui}:${id}-range`, initial, sessionStorage))
  const setFilter = (f) => {
    setFilterState(f)
    writeJSON(`${STORAGE_KEYS.ui}:${id}-range`, f, sessionStorage)
  }
  const range = useMemo(() => resolveRange(filter), [filter])
  return [filter, setFilter, range]
}
