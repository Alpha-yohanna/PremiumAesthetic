import { useMemo, useState } from 'react'
import { CalendarClock, Globe, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import Modal, { ConfirmDialog } from '../components/ui/Modal'
import { FilterTabs, PageHeader } from '../components/ui/Controls'
import { FormField, Input, Select, Textarea, Toggle } from '../components/ui/Form'
import { ANNOUNCEMENT_TYPES } from '../config/constants'
import { useAdminData } from '../state/AdminDataContext'
import { useToast } from '../state/ToastContext'
import { ValidationError } from '../services/adminRepository'
import { formatDate, timeAgo } from '../lib/format'
import { fromInputDate, toInputDate } from '../lib/dates'

function liveState(a, now = Date.now()) {
  if (!a.published) return { key: 'draft', label: 'Unpublished', tone: 'muted' }
  if (a.startsAt && Date.parse(a.startsAt) > now) return { key: 'scheduled', label: 'Scheduled', tone: 'info' }
  if (a.endsAt && Date.parse(a.endsAt) < now) return { key: 'expired', label: 'Expired', tone: 'neutral' }
  return { key: 'live', label: 'Live', tone: 'success' }
}

const EMPTY = { title: '', message: '', type: 'new_arrival', link: '', published: false, showOnSite: true, startsAt: '', endsAt: '' }

/** Banner preview matching the customer-facing announcement bar. */
function BannerPreview({ title, message }) {
  return (
    <div className="overflow-hidden rounded-xl border border-hairline">
      <div className="bg-ink px-4 py-2.5 text-center text-[0.78rem] text-white">
        <span className="font-semibold text-champagne">{title || 'Announcement title'}</span>
        {message && <span className="text-white/80"> — {message}</span>}
      </div>
      <div className="h-8 bg-cream" />
    </div>
  )
}

export default function Announcements() {
  const { data, actions } = useAdminData()
  const toast = useToast()
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  const withState = useMemo(() => data.announcements.map((a) => ({ ...a, live: liveState(a) })), [data.announcements])
  const counts = withState.reduce((c, a) => ({ ...c, [a.live.key]: (c[a.live.key] ?? 0) + 1 }), {})
  const list = withState.filter((a) => filter === 'all' || a.live.key === filter)

  const open = (a) => {
    setEditing(a)
    setErrors({})
    setForm(
      a === 'new'
        ? EMPTY
        : { ...a, link: a.link ?? '', startsAt: a.startsAt ? toInputDate(a.startsAt) : '', endsAt: a.endsAt ? toInputDate(a.endsAt) : '' },
    )
  }
  const set = (k) => (e) => {
    const v = e?.target ? e.target.value : e
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const input = {
        ...form,
        startsAt: form.startsAt ? new Date(fromInputDate(form.startsAt)).toISOString() : null,
        endsAt: form.endsAt ? new Date(fromInputDate(form.endsAt) + 86_399_000).toISOString() : null,
      }
      const saved = await actions.saveAnnouncement(input, editing === 'new' ? null : editing.id)
      toast.success(editing === 'new' ? 'Announcement created' : 'Announcement updated', saved.published ? 'It is published.' : 'Saved as unpublished.')
      setEditing(null)
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields)
      else toast.error('Could not save announcement', err.message)
    } finally {
      setSaving(false)
    }
  }

  const togglePublish = async (a) => {
    try {
      await actions.setAnnouncementPublished(a.id, !a.published)
    } catch (err) {
      toast.error('Could not update announcement', err.message)
      return
    }
    toast.success(a.published ? 'Announcement unpublished' : 'Announcement published', a.title)
  }

  const remove = async () => {
    const index = data.announcements.findIndex((x) => x.id === toDelete.id)
    const original = data.announcements[index]
    try {
      await actions.deleteAnnouncement(original.id)
    } catch (err) {
      toast.error('Could not delete announcement', err.message)
      return
    } finally {
      setToDelete(null)
    }
    toast.success('Announcement deleted', original.title, { duration: 7000, action: { label: 'Undo', onClick: () => actions.restore('announcements', original, index) } })
  }

  return (
    <>
      <PageHeader
        title="Announcements"
        description="Publish news, offers and store updates to the banner on your website."
        actions={
          <Button icon={Plus} onClick={() => open('new')}>
            New announcement
          </Button>
        }
      />

      <div className="mb-4">
        <FilterTabs
          label="Announcement status"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: withState.length },
            { value: 'live', label: 'Live', count: counts.live ?? 0 },
            { value: 'scheduled', label: 'Scheduled', count: counts.scheduled ?? 0 },
            { value: 'draft', label: 'Unpublished', count: counts.draft ?? 0 },
            { value: 'expired', label: 'Expired', count: counts.expired ?? 0 },
          ]}
        />
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState icon={Megaphone} title="No announcements here" description="Create one to share news with your customers." action={<Button icon={Plus} onClick={() => open('new')}>New announcement</Button>} />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((a) => (
            <Card key={a.id} className="flex flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={a.live.tone}>{a.live.label}</Badge>
                <Badge tone="accent" dot={false}>
                  {ANNOUNCEMENT_TYPES[a.type]?.label}
                </Badge>
                {a.showOnSite && (
                  <span className="inline-flex items-center gap-1 text-[0.72rem] text-stone">
                    <Globe className="size-3.5" /> Website banner
                  </span>
                )}
              </div>
              <h2 className="mt-3 font-serif text-xl leading-snug">{a.title}</h2>
              <p className="mt-1.5 flex-1 text-[0.84rem] text-stone">{a.message}</p>
              <p className="mt-4 flex items-center gap-1.5 text-[0.75rem] text-stone">
                <CalendarClock className="size-3.5" />
                {a.startsAt || a.endsAt ? `${a.startsAt ? formatDate(a.startsAt) : 'Now'} → ${a.endsAt ? formatDate(a.endsAt) : 'No end date'}` : 'No schedule'} · updated {timeAgo(a.updatedAt)}
              </p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-hairline pt-4">
                <Toggle checked={a.published} onChange={() => togglePublish(a)} label={a.published ? 'Published' : 'Unpublished'} />
                <div className="flex gap-1">
                  <Button size="sm" variant="secondary" icon={Pencil} onClick={() => open(a)}>
                    Edit
                  </Button>
                  <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => setToDelete(a)} aria-label={`Delete ${a.title}`} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New announcement' : 'Edit announcement'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="announcement-form" loading={saving}>
              {form.published ? 'Save & publish' : 'Save'}
            </Button>
          </>
        }
      >
        <form id="announcement-form" onSubmit={save} noValidate className="grid gap-5 sm:grid-cols-2">
          <FormField label="Title" error={errors.title} required hint={`${form.title.length}/90`} className="sm:col-span-2">
            <Input value={form.title} onChange={set('title')} maxLength={90} placeholder="e.g. New arrivals are here" />
          </FormField>
          <FormField label="Description" error={errors.message} required className="sm:col-span-2">
            <Textarea rows={3} value={form.message} onChange={set('message')} maxLength={240} />
          </FormField>
          <FormField label="Type">
            <Select value={form.type} onChange={set('type')}>
              {Object.entries(ANNOUNCEMENT_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Link" optional error={errors.link} hint="Where the banner leads, e.g. /shop">
            <Input value={form.link} onChange={set('link')} placeholder="/shop" />
          </FormField>
          <FormField label="Start date" optional>
            <Input type="date" value={form.startsAt} onChange={set('startsAt')} />
          </FormField>
          <FormField label="End date" optional error={errors.endsAt}>
            <Input type="date" value={form.endsAt} min={form.startsAt || undefined} onChange={set('endsAt')} />
          </FormField>
          <div className="space-y-4 rounded-xl border border-hairline p-4 sm:col-span-2">
            <Toggle checked={form.published} onChange={set('published')} label="Published" description="Unpublished announcements are saved but never shown." />
            <Toggle checked={form.showOnSite} onChange={set('showOnSite')} label="Show on website banner" description="Displays at the top of every customer page while live." />
            <Toggle checked={false} onChange={() => {}} disabled label="Email subscribers" description="Coming soon — requires an email provider to be connected on the server." />
          </div>
          <div className="sm:col-span-2">
            <p className="admin-label">Banner preview</p>
            <BannerPreview title={form.title} message={form.message} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        title="Delete this announcement?"
        message={
          <>
            <strong className="text-ink">{toDelete?.title}</strong> will be removed{toDelete?.published ? ' and disappear from your website immediately' : ''}.
          </>
        }
      />
    </>
  )
}
