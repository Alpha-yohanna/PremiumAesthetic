import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AdminAuthProvider, useAdminAuth } from './state/AdminAuthContext'
import { AdminDataProvider } from './state/AdminDataContext'
import { ToastProvider } from './state/ToastContext'
import Button from './components/ui/Button'
import EmptyState from './components/ui/EmptyState'
import AdminLayout from './components/layout/AdminLayout'
import Login from './pages/auth/Login'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import Dashboard from './pages/Dashboard'
import Products from './pages/products/Products'
import ProductEditor from './pages/products/ProductEditor'
import Categories from './pages/Categories'
import Orders from './pages/orders/Orders'
import OrderDetail from './pages/orders/OrderDetail'
import Bookings from './pages/Bookings'
import Payments from './pages/Payments'
import Inventory from './pages/Inventory'
import Customers from './pages/customers/Customers'
import CustomerDetail from './pages/customers/CustomerDetail'
import Announcements from './pages/Announcements'
import Analytics from './pages/Analytics'
import Settings from './pages/Settings'
import AdminNotFound from './pages/AdminNotFound'

/** Redirects to the admin sign-in page when there is no admin session. */
function RequireAdmin({ children }) {
  const { isAuthenticated, status, retry } = useAdminAuth()
  const location = useLocation()
  if (status === 'loading') return <div className="admin-root min-h-svh" aria-busy="true" />
  if (status === 'error') {
    return (
      <div role="alert" className="admin-root grid min-h-svh place-items-center px-5">
        <EmptyState title="The store server could not be reached" description="Check that the API server is running, then try again." action={<Button onClick={retry}>Try again</Button>} />
      </div>
    )
  }
  if (!isAuthenticated) return <Navigate to="/admin/login" replace state={{ from: location }} />
  return children
}

function useNoIndex() {
  useEffect(() => {
    const prevTitle = document.title
    let meta = document.querySelector('meta[name="robots"]')
    const created = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'robots'
      document.head.appendChild(meta)
    }
    const prev = meta.content
    meta.content = 'noindex, nofollow'
    return () => {
      if (created) meta.remove()
      else meta.content = prev
      document.title = prevTitle
    }
  }, [])
}

/**
 * Admin dashboard application, mounted at /admin/*.
 * Completely separate from the customer site: its own layout and its own
 * Supabase session, with all data loaded through /api/admin.
 */
export default function AdminApp() {
  useNoIndex()
  return (
    <ToastProvider>
      <AdminAuthProvider>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route
            element={
              <RequireAdmin>
                <AdminDataProvider>
                  <AdminLayout />
                </AdminDataProvider>
              </RequireAdmin>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductEditor />} />
            <Route path="products/:id/edit" element={<ProductEditor />} />
            <Route path="categories" element={<Categories />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="payments" element={<Payments />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="customers" element={<Customers />} />
            <Route path="customers/:id" element={<CustomerDetail />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<AdminNotFound />} />
          </Route>
        </Routes>
      </AdminAuthProvider>
    </ToastProvider>
  )
}
