// Read-only feed of live announcements for the customer-facing site. The
// server applies the publish dates and the "show announcement banner" setting.

import { api } from '../../lib/api'

export async function getActiveAnnouncements({ signal } = {}) {
  return (await api('/announcements', { signal })).announcements
}
