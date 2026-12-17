import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import { CatalogProvider } from './state/CatalogContext'
import { CartProvider } from './state/CartContext'
import { CustomerAuthProvider } from './state/CustomerAuthContext'

// Inner pages are code-split so the homepage loads as fast as possible.
const About = lazy(() => import('./pages/About'))
const Treatments = lazy(() => import('./pages/Treatments'))
const TreatmentDetail = lazy(() => import('./pages/TreatmentDetail'))
const Laser = lazy(() => import('./pages/Laser'))
const SkinConcerns = lazy(() => import('./pages/SkinConcerns'))
const Gallery = lazy(() => import('./pages/Gallery'))
const Contact = lazy(() => import('./pages/Contact'))
const Shop = lazy(() => import('./pages/Shop'))
const Product = lazy(() => import('./pages/Product'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const CheckoutConfirmation = lazy(() => import('./pages/CheckoutConfirmation'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const Book = lazy(() => import('./pages/Book'))
const BookingConfirmation = lazy(() => import('./pages/BookingConfirmation'))
const Legal = lazy(() => import('./pages/Legal'))
const Account = lazy(() => import('./pages/account/Account'))
const Login = lazy(() => import('./pages/account/Login'))
const Register = lazy(() => import('./pages/account/Register'))
const ForgotPassword = lazy(() => import('./pages/account/PasswordReset').then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = lazy(() => import('./pages/account/PasswordReset').then((m) => ({ default: m.ResetPassword })))
const AdminConsole = lazy(() => import('./pages/Admin'))
const AdminApp = lazy(() => import('./admin/AdminApp'))
const NotFound = lazy(() => import('./pages/NotFound'))

function PageFallback() {
  return <div className="min-h-[100svh] bg-cream" aria-busy="true" />
}

const page = (Component, props) => (
  <Suspense fallback={<PageFallback />}>
    <Component {...props} />
  </Suspense>
)

const router = createBrowserRouter([
  // The dashboard has its own layout and stays mounted between its pages.
  { path: '/admin/*', element: page(AdminApp) },
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/about', element: page(About) },
      { path: '/treatments', element: page(Treatments) },
      { path: '/treatments/:id', element: page(TreatmentDetail) },
      { path: '/laser', element: page(Laser) },
      { path: '/skin-concerns', element: page(SkinConcerns) },
      { path: '/gallery', element: page(Gallery) },
      { path: '/contact', element: page(Contact) },
      { path: '/shop', element: page(Shop) },
      { path: '/shop/:id', element: page(Product) },
      { path: '/cart', element: page(Cart) },
      { path: '/checkout', element: page(Checkout) },
      { path: '/checkout/confirmation', element: page(CheckoutConfirmation) },
      { path: '/track-order', element: page(TrackOrder) },
      { path: '/book', element: page(Book) },
      { path: '/book/confirmation', element: page(BookingConfirmation) },
      { path: '/privacy-policy', element: page(Legal, { doc: 'privacy' }) },
      { path: '/terms', element: page(Legal, { doc: 'terms' }) },
      { path: '/account', element: page(Account) },
      { path: '/account/login', element: page(Login) },
      { path: '/account/register', element: page(Register) },
      { path: '/account/forgot-password', element: page(ForgotPassword) },
      { path: '/account/reset-password', element: page(ResetPassword) },
      { path: '/admin/console', element: page(AdminConsole) },
      { path: '*', element: page(NotFound) },
    ],
  },
])

export default function App() {
  return (
    // `reducedMotion="user"` disables transform animations for visitors who prefer reduced motion.
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <CustomerAuthProvider>
          <CatalogProvider>
            <CartProvider>
              <RouterProvider router={router} />
            </CartProvider>
          </CatalogProvider>
        </CustomerAuthProvider>
      </LazyMotion>
    </MotionConfig>
  )
}
