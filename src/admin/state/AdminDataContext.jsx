import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as repo from '../services/adminRepository'
import { STORAGE_KEYS, readJSON, writeJSON } from '../services/storage'
import { useToast } from './ToastContext'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'

const AdminDataContext = createContext(null)

/**
 * Loads the store from the API and exposes async actions. Components never
 * change data directly; they call `actions.*`, which save through the
 * repository and then reload, so the screen always matches the database.
 */
export function AdminDataProvider({ children }) {
  const [db, setDb] = useState(null)
  const [error, setError] = useState(null)
  // Which notifications were read is a per-browser preference, not store data.
  const [readNotifications, setRead] = useState(() => readJSON(STORAGE_KEYS.read, []))
  const dbRef = useRef(null)
  const latest = useRef(0)
  const toast = useToast()

  const reload = useCallback(async () => {
    const ticket = ++latest.current
    const next = await repo.loadStore()
    // Ignore a slow response that a newer one has already overtaken.
    if (ticket !== latest.current) return
    dbRef.current = next
    setDb(next)
    setError(null)
  }, [])

  const firstLoad = useCallback(() => reload().catch((err) => setError(err.message)), [reload])

  useEffect(() => {
    firstLoad()
    // Pick up new orders when the admin comes back to the tab.
    const onFocus = () => document.visibilityState === 'visible' && dbRef.current && reload().catch(() => {})
    document.addEventListener('visibilitychange', onFocus)
    return () => document.removeEventListener('visibilitychange', onFocus)
  }, [firstLoad, reload])

  const actions = useMemo(() => {
    const run = async (mutation, ...args) => {
      const result = await mutation(dbRef.current, ...args)
      // The change is saved at this point; a failed refresh must not look like a failed save.
      await reload().catch(() => toast.warning('Saved, but the page could not refresh', 'Reload the page to see the latest data.'))
      return result
    }
    return {
      createProduct: (input) => run(repo.createProduct, input),
      updateProduct: (id, patch) => run(repo.updateProduct, id, patch),
      deleteProduct: (id) => run(repo.deleteProduct, id),
      adjustStock: (id, change) => run(repo.adjustStock, id, change),
      saveCategory: (input, id) => run(repo.saveCategory, input, id),
      deleteCategory: (id) => run(repo.deleteCategory, id),
      updateOrderStatus: (id, status, note) => run(repo.updateOrderStatus, id, status, note),
      updateBookingStatus: (id, status) => run(repo.updateBookingStatus, id, status),
      addOrderNote: (id, note) => run(repo.addOrderNote, id, note),
      saveAnnouncement: (input, id) => run(repo.saveAnnouncement, input, id),
      deleteAnnouncement: (id) => run(repo.deleteAnnouncement, id),
      setAnnouncementPublished: (id, published) => run(repo.setAnnouncementPublished, id, published),
      updateSettings: (patch) => run(repo.updateSettings, patch),
      markNotificationsRead: (ids) =>
        setRead((prev) => {
          const next = [...new Set([...prev, ...ids])].slice(-500)
          writeJSON(STORAGE_KEYS.read, next)
          return next
        }),
      /** Restores a deleted record (used by "Undo" toasts). */
      restore: (key, record) => run(repo.restore, key, record).catch((err) => toast.error('Could not undo', err.message)),
    }
  }, [reload, toast])

  const value = useMemo(() => {
    if (!db) return null
    const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
    return {
      data: { ...db, readNotifications },
      productsById: byId(db.products),
      customersById: byId(db.customers),
      categoriesById: byId(db.categories),
      actions,
    }
  }, [db, readNotifications, actions])

  if (!value) {
    return (
      <div className="admin-root grid min-h-svh place-items-center px-5">
        {error ? (
          <div role="alert">
            <EmptyState
              title="The store data could not be loaded"
              description={error}
              action={
                <Button
                  onClick={() => {
                    setError(null)
                    firstLoad()
                  }}
                >
                  Try again
                </Button>
              }
            />
          </div>
        ) : (
          <p role="status" className="text-[0.85rem] text-stone">
            Loading your store…
          </p>
        )}
      </div>
    )
  }
  return <AdminDataContext value={value}>{children}</AdminDataContext>
}

export function useAdminData() {
  return use(AdminDataContext)
}
