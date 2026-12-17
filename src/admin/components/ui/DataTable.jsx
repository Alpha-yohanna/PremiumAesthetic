import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react'
import { compareBy } from '../../lib/selectors'
import EmptyState from './EmptyState'

/**
 * Responsive data table.
 *   ≥ md: a real <table> with sortable headers.
 *   < md: each row becomes a card; columns marked `primary` form the
 *         heading, the rest render as label/value pairs (unless `hideOnMobile`).
 *
 * columns: [{ key, header, render(row), sortValue(row), align, className,
 *             primary, hideOnMobile, width }]
 */
export default function DataTable({
  columns,
  rows,
  rowKey = (r) => r.id,
  onRowClick,
  initialSort = null,
  pageSize = 10,
  empty,
  caption,
  footer,
}) {
  const [sort, setSort] = useState(initialSort) // { key, dir }
  const [page, setPage] = useState(0)
  // Back to page 1 whenever a search/filter changes the result count.
  const [prevCount, setPrevCount] = useState(rows.length)
  if (rows.length !== prevCount) {
    setPrevCount(rows.length)
    setPage(0)
  }

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col?.sortValue) return rows
    return [...rows].sort(compareBy(col.sortValue, sort.dir))
  }, [rows, sort, columns])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages - 1)
  const visible = sorted.slice(current * pageSize, current * pageSize + pageSize)

  const toggleSort = (key) => {
    setPage(0)
    setSort((s) => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }))
  }

  if (!rows.length) return empty ?? <EmptyState title="Nothing to show" description="Try adjusting your search or filters." />

  const primary = columns.filter((c) => c.primary)
  const secondary = columns.filter((c) => !c.primary && !c.hideOnMobile)
  const clickable = Boolean(onRowClick)
  const onKey = (e, row) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onRowClick(row)
    }
  }

  return (
    <div>
      {/* Desktop / tablet table */}
      <div className="admin-scroll hidden overflow-x-auto md:block">
        <table className="w-full border-separate border-spacing-0 text-left">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => {
                const active = sort?.key === c.key
                const SortIcon = active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown
                return (
                  <th
                    key={c.key}
                    scope="col"
                    style={c.width ? { width: c.width } : undefined}
                    aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={`whitespace-nowrap border-y border-hairline bg-ivory/70 px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-stone first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 ${c.align === 'right' ? 'text-right' : ''}`}
                  >
                    {c.sortValue ? (
                      <button type="button" onClick={() => toggleSort(c.key)} className={`group inline-flex items-center gap-1 uppercase hover:text-ink ${c.align === 'right' ? 'flex-row-reverse' : ''} ${active ? 'text-ink' : ''}`}>
                        {c.header}
                        <SortIcon className={`size-3.5 ${active ? '' : 'opacity-40 group-hover:opacity-80'}`} aria-hidden="true" />
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={clickable ? () => onRowClick(row) : undefined}
                onKeyDown={clickable ? (e) => onKey(e, row) : undefined}
                tabIndex={clickable ? 0 : undefined}
                className={`group transition-colors ${clickable ? 'cursor-pointer hover:bg-ivory focus-visible:bg-ivory' : 'hover:bg-ivory/50'}`}
              >
                {columns.map((c) => (
                  <td key={c.key} className={`border-b border-hairline px-4 py-3 align-middle text-[0.85rem] first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.className ?? ''}`}>
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-hairline border-t border-hairline md:hidden">
        {visible.map((row) => (
          <li key={rowKey(row)}>
            <div
              role={clickable ? 'button' : undefined}
              tabIndex={clickable ? 0 : undefined}
              onClick={clickable ? () => onRowClick(row) : undefined}
              onKeyDown={clickable ? (e) => onKey(e, row) : undefined}
              className={`px-5 py-4 ${clickable ? 'cursor-pointer active:bg-ivory' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                {primary.map((c) => (
                  <div key={c.key} className={c.align === 'right' ? 'shrink-0 text-right' : 'min-w-0 flex-1'}>
                    {c.render ? c.render(row) : row[c.key]}
                  </div>
                ))}
              </div>
              {secondary.length > 0 && (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {secondary.map((c) => (
                    <div key={c.key} className="min-w-0">
                      <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-stone">{c.header}</dt>
                      <dd className="mt-0.5 truncate text-[0.82rem]">{c.render ? c.render(row) : row[c.key]}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </li>
        ))}
      </ul>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3 text-[0.8rem] text-stone sm:px-6 md:border-t-0">
        <p>
          Showing <span className="font-semibold text-ink">{current * pageSize + 1}</span>–
          <span className="font-semibold text-ink">{Math.min(sorted.length, (current + 1) * pageSize)}</span> of{' '}
          <span className="font-semibold text-ink">{sorted.length}</span>
        </p>
        {footer}
        {pages > 1 && (
          <nav className="flex items-center gap-1" aria-label="Pagination">
            <PageBtn disabled={current === 0} onClick={() => setPage(current - 1)} label="Previous page">
              <ChevronLeft className="size-4" />
            </PageBtn>
            {pageNumbers(current, pages).map((n, i) =>
              n === '…' ? (
                <span key={`gap-${i}`} className="px-1.5">
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === current ? 'page' : undefined}
                  className={`h-8 min-w-8 rounded-lg px-2 font-semibold tabular-nums transition-colors ${n === current ? 'bg-ink text-white' : 'hover:bg-sand hover:text-ink'}`}
                >
                  {n + 1}
                </button>
              ),
            )}
            <PageBtn disabled={current >= pages - 1} onClick={() => setPage(current + 1)} label="Next page">
              <ChevronRight className="size-4" />
            </PageBtn>
          </nav>
        )}
      </div>
    </div>
  )
}

function PageBtn({ children, label, ...props }) {
  return (
    <button type="button" aria-label={label} className="grid size-8 place-items-center rounded-lg transition-colors hover:bg-sand hover:text-ink disabled:pointer-events-none disabled:opacity-35" {...props}>
      {children}
    </button>
  )
}

function pageNumbers(current, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i)
  const set = new Set([0, pages - 1, current - 1, current, current + 1].filter((n) => n >= 0 && n < pages))
  const sorted = [...set].sort((a, b) => a - b)
  const out = []
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push('…')
    out.push(n)
  })
  return out
}
