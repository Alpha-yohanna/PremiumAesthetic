import { useRef, useState } from 'react'
import { ImagePlus, Save, Server } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import { Avatar, PageHeader } from '../components/ui/Controls'
import { FormField, Input, Select, Textarea, Toggle } from '../components/ui/Form'
import { useAdminData } from '../state/AdminDataContext'
import { useToast } from '../state/ToastContext'
import { ValidationError } from '../services/adminRepository'
import { prepareImage, validateImage } from '../lib/image'

const toForm = (s) => ({ ...s, lowStockThreshold: String(s.lowStockThreshold), admin: { ...s.admin } })

export default function Settings() {
  const { data, actions } = useAdminData()
  const toast = useToast()
  const [form, setForm] = useState(() => toForm(data.settings))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const logoInput = useRef(null)

  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(data.settings))
  const set = (k) => (e) => {
    const v = e?.target ? e.target.value : e
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((x) => ({ ...x, [k]: undefined }))
  }
  const setAdmin = (k) => (e) => {
    setForm((f) => ({ ...f, admin: { ...f.admin, [k]: e.target.value } }))
    setErrors((x) => ({ ...x, [`admin.${k}`]: undefined }))
  }

  const onLogo = async (file) => {
    if (!file) return
    const problem = validateImage(file)
    if (problem) return setErrors((x) => ({ ...x, logo: problem }))
    try {
      const logo = await prepareImage(file, 320)
      setForm((f) => ({ ...f, logo }))
      setErrors((x) => ({ ...x, logo: undefined }))
    } catch (err) {
      setErrors((x) => ({ ...x, logo: err.message }))
    }
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const saved = await actions.updateSettings({ ...form, lowStockThreshold: form.lowStockThreshold === '' ? NaN : Number(form.lowStockThreshold) })
      setForm(toForm(saved))
      toast.success('Settings saved', 'Your store settings have been updated.')
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrors(err.fields)
        toast.error('Please check the form', err.message)
      } else toast.error('Could not save settings', err.message)
    } finally {
      setSaving(false)
    }
  }

  const SaveBar = (
    <div className="flex gap-2">
      <Button variant="secondary" disabled={!dirty || saving} onClick={() => setForm(toForm(data.settings))}>
        Discard
      </Button>
      <Button type="submit" form="settings-form" icon={Save} loading={saving} disabled={!dirty}>
        Save changes
      </Button>
    </div>
  )

  return (
    <>
      <PageHeader title="Settings" description="Store details, preferences and your admin profile." actions={SaveBar} />

      <form id="settings-form" onSubmit={save} noValidate className="grid gap-6 xl:grid-cols-[14rem_1fr]">
        <nav aria-label="Settings sections" className="hidden xl:block">
          <ul className="sticky top-24 space-y-1 text-[0.84rem]">
            {[
              ['store', 'Store profile'],
              ['contact', 'Contact information'],
              ['commerce', 'Currency & inventory'],
              ['notifications', 'Announcements & notifications'],
              ['profile', 'Admin profile'],
              ['advanced', 'Store console'],
            ].map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-lg px-3 py-2 text-stone hover:bg-sand hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-6">
          <Card id="store" className="scroll-mt-24">
            <CardHeader title="Store profile" description="How your store is presented to customers." />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-center gap-4 sm:col-span-2">
                <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-hairline bg-ivory">
                  {form.logo ? <img src={form.logo} alt="Store logo" className="size-full object-contain" /> : <img src="/brand/logo.png" alt="Current logo" className="size-full object-contain" />}
                </span>
                <div>
                  <p className="text-[0.85rem] font-semibold">Store logo</p>
                  <p className="text-[0.75rem] text-stone">PNG or WebP with a transparent background works best.</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="secondary" icon={ImagePlus} onClick={() => logoInput.current?.click()}>
                      Upload logo
                    </Button>
                    {form.logo && (
                      <Button size="sm" variant="ghost" onClick={() => setForm((f) => ({ ...f, logo: null }))}>
                        Use default
                      </Button>
                    )}
                  </div>
                  <input ref={logoInput} type="file" accept="image/png,image/webp,image/jpeg" className="sr-only" tabIndex={-1} onChange={(e) => onLogo(e.target.files?.[0])} />
                  {errors.logo && <p role="alert" className="mt-1.5 text-[0.75rem] font-medium text-danger">{errors.logo}</p>}
                </div>
              </div>
              <FormField label="Store name" error={errors.storeName} required>
                <Input value={form.storeName} onChange={set('storeName')} />
              </FormField>
              <FormField label="Tagline" optional>
                <Input value={form.tagline} onChange={set('tagline')} />
              </FormField>
            </CardBody>
          </Card>

          <Card id="contact" className="scroll-mt-24">
            <CardHeader title="Contact information" description="Shown on receipts, emails and the contact page." />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <FormField label="Business email" error={errors.businessEmail} required>
                <Input type="email" value={form.businessEmail} onChange={set('businessEmail')} />
              </FormField>
              <FormField label="Customer support email" optional error={errors.supportEmail}>
                <Input type="email" value={form.supportEmail} onChange={set('supportEmail')} />
              </FormField>
              <FormField label="Phone" error={errors.phone}>
                <Input type="tel" value={form.phone} onChange={set('phone')} />
              </FormField>
              <FormField label="WhatsApp" optional>
                <Input type="tel" value={form.whatsapp} onChange={set('whatsapp')} />
              </FormField>
              <FormField label="Business address" className="sm:col-span-2">
                <Textarea rows={2} value={form.address} onChange={set('address')} />
              </FormField>
            </CardBody>
          </Card>

          <Card id="commerce" className="scroll-mt-24">
            <CardHeader title="Currency & inventory" />
            <CardBody className="grid gap-5 sm:grid-cols-3">
              <FormField label="Currency" hint="The store trades in Nigerian Naira.">
                <Select value={form.currency} disabled onChange={set('currency')}>
                  <option value="NGN">NGN — Nigerian Naira (₦)</option>
                </Select>
              </FormField>
              <FormField label="Timezone">
                <Select value={form.timezone} onChange={set('timezone')}>
                  <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                </Select>
              </FormField>
              <FormField label="Default low-stock threshold" error={errors.lowStockThreshold} hint="Applied to new products.">
                <Input type="number" min="0" step="1" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} />
              </FormField>
            </CardBody>
          </Card>

          <Card id="notifications" className="scroll-mt-24">
            <CardHeader title="Announcements & notifications" />
            <CardBody className="divide-y divide-hairline">
              <Toggle className="pb-4" checked={form.announcementBar} onChange={set('announcementBar')} label="Show announcement banner on the website" description="Live announcements appear at the top of customer pages." />
              <Toggle className="py-4" checked={form.orderEmails} onChange={set('orderEmails')} label="Email me about new orders" description="Requires an email provider on the server — saved as a preference for now." />
              <Toggle className="pt-4" checked={form.announcementEmails} onChange={set('announcementEmails')} label="Email customers when announcements are published" description="Prepared for future email-provider integration." />
            </CardBody>
          </Card>

          <Card id="profile" className="scroll-mt-24">
            <CardHeader title="Admin profile" />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-center gap-4 sm:col-span-2">
                <Avatar name={form.admin.name || 'A'} size="lg" />
                <div>
                  <p className="font-semibold">{form.admin.name}</p>
                  <p className="text-[0.78rem] text-stone">{form.admin.role}</p>
                </div>
              </div>
              <FormField label="Full name" error={errors['admin.name']} required>
                <Input value={form.admin.name} onChange={setAdmin('name')} />
              </FormField>
              <FormField label="Email" error={errors['admin.email']} required hint="The address you sign in with.">
                <Input type="email" value={form.admin.email} disabled />
              </FormField>
              <FormField label="Phone" optional error={errors['admin.phone']}>
                <Input type="tel" value={form.admin.phone} onChange={setAdmin('phone')} />
              </FormField>
              <FormField label="Role">
                <Input value={form.admin.role} disabled />
              </FormField>
            </CardBody>
          </Card>

          <Card id="advanced" className="scroll-mt-24">
            <CardHeader title="Store console" />
            <CardBody className="space-y-4">
              <div className="flex flex-col gap-3 rounded-xl border border-hairline p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[0.85rem] font-semibold">Appointments &amp; newsletter</p>
                  <p className="text-[0.78rem] text-stone">View appointment requests and newsletter sign-ups.</p>
                </div>
                <Button variant="secondary" icon={Server} to="/admin/console">
                  Open console
                </Button>
              </div>
            </CardBody>
          </Card>

          <div className="flex justify-end">{SaveBar}</div>
        </div>
      </form>
    </>
  )
}
