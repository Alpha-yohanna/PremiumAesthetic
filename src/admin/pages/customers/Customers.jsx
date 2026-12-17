import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Repeat, UserPlus, Users, Wallet } from 'lucide-react'
import Card from '../../components/ui/Card'
import StatCard from '../../components/ui/StatCard'
import DataTable from '../../components/ui/DataTable'
import EmptyState from '../../components/ui/EmptyState'
import { Avatar, FilterTabs, PageHeader, SearchInput, Toolbar } from '../../components/ui/Controls'
import { useAdminData } from '../../state/AdminDataContext'
import { customerStats } from '../../lib/selectors'
import { formatDate, formatNaira, formatNumber } from '../../lib/format'

const DAY = 86_400_000

export default function Customers() {
  const { data } = useAdminData()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const segment = params.get('segment') ?? 'all'

  const stats = useMemo(() => customerStats(data.orders), [data.orders])
  const enriched = useMemo(
    () => data.customers.map((c) => ({ ...c, ...(stats[c.id] ?? { orderCount: 0, totalSpent: 0, lastOrderAt: null }) })),
    [data.customers, stats],
  )

  const segments = useMemo(() => {
    const now = Date.now()
    return {
      all: () => true,
      new: (c) => now - Date.parse(c.createdAt) < 30 * DAY,
      returning: (c) => c.orderCount > 1,
      vip: (c) => c.totalSpent >= 250_000,
      inactive: (c) => c.orderCount === 0,
    }
  }, [])

  const counts = Object.fromEntries(Object.entries(segments).map(([k, f]) => [k, enriched.filter(f).length]))
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return enriched.filter(
      (c) => segments[segment](c) && (!term || c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term) || c.phone.replace(/\s/g, '').includes(term.replace(/\s/g, ''))),
    )
  }, [enriched, q, segment, segments])

  const totalSpent = enriched.reduce((s, c) => s + c.totalSpent, 0)
  const buyers = enriched.filter((c) => c.orderCount > 0)

  const setParam = (k, v, def = 'all') =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (!v || v === def) n.delete(k)
        else n.set(k, v)
        return n
      },
      { replace: true },
    )

  return (
    <>
      <PageHeader title="Customers" description="Everyone who has created an account or ordered from your store." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total customers" value={formatNumber(enriched.length)} icon={Users} />
        <StatCard label="New this month" value={formatNumber(counts.new)} icon={UserPlus} tone="success" hint="last 30 days" />
        <StatCard label="Returning customers" value={formatNumber(counts.returning)} icon={Repeat} hint={`${Math.round((counts.returning / Math.max(1, buyers.length)) * 100)}% of buyers`} />
        <StatCard label="Avg. lifetime spend" value={formatNaira(Math.round(totalSpent / Math.max(1, buyers.length)))} icon={Wallet} hint="per paying customer" />
      </div>

      <Card className="mt-6 overflow-hidden">
        <Toolbar>
          <FilterTabs
            label="Customer segment"
            value={segment}
            onChange={(v) => setParam('segment', v)}
            options={[
              { value: 'all', label: 'All', count: counts.all },
              { value: 'new', label: 'New', count: counts.new },
              { value: 'returning', label: 'Returning', count: counts.returning },
              { value: 'vip', label: 'VIP (₦250k+)', count: counts.vip },
              { value: 'inactive', label: 'No orders', count: counts.inactive },
            ]}
          />
          <SearchInput value={q} onChange={(v) => setParam('q', v, '')} placeholder="Name, email or phone" className="lg:w-72" />
        </Toolbar>
        <DataTable
          rows={rows}
          caption="Customers"
          initialSort={{ key: 'spent', dir: 'desc' }}
          onRowClick={(c) => navigate(`/admin/customers/${c.id}`)}
          empty={<EmptyState icon={Users} title="No customers found" description="Try a different search or segment." />}
          columns={[
            {
              key: 'name',
              header: 'Customer',
              primary: true,
              sortValue: (c) => c.name,
              render: (c) => (
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-[0.74rem] text-stone">{c.email}</p>
                  </div>
                </div>
              ),
            },
            { key: 'phone', header: 'Phone', render: (c) => <span className="whitespace-nowrap text-stone">{c.phone}</span> },
            { key: 'orders', header: 'Orders', align: 'right', sortValue: (c) => c.orderCount, render: (c) => <span className="font-semibold">{c.orderCount}</span> },
            { key: 'spent', header: 'Total spent', align: 'right', primary: true, sortValue: (c) => c.totalSpent, render: (c) => <span className="font-semibold">{formatNaira(c.totalSpent)}</span> },
            { key: 'location', header: 'Location', hideOnMobile: true, sortValue: (c) => c.state, render: (c) => <span className="text-stone">{c.city}, {c.state}</span> },
            { key: 'registered', header: 'Registered', sortValue: (c) => c.createdAt, render: (c) => <span className="whitespace-nowrap text-stone">{formatDate(c.createdAt)}</span> },
          ]}
        />
      </Card>
    </>
  )
}
