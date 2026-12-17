import { BarChart3, CalendarDays, CreditCard, LayoutDashboard, Megaphone, Package, Settings, ShoppingBag, Tags, Users, Warehouse } from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, badge: 'pendingOrders' },
  { to: '/admin/bookings', label: 'Appointments', icon: CalendarDays },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse, badge: 'stockAlerts' },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]
