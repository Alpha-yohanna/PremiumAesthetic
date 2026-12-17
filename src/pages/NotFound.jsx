import useSeo from '../hooks/useSeo'
import Button from '../components/ui/Button'

export default function NotFound() {
  useSeo({ title: 'Page Not Found', description: 'The page you are looking for could not be found.' })
  return (
    <section className="flex min-h-[80svh] items-center bg-mist pt-24">
      <div className="container-luxe text-center">
        <p className="eyebrow justify-center text-mint-ink">404</p>
        <h1 className="display-lg mt-6 text-ink">
          This page has <em className="italic text-mint-ink">moved on.</em>
        </h1>
        <p className="mx-auto mt-6 max-w-md text-stone">The page you are looking for could not be found.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="dark">
            Return Home
          </Button>
          <Button to="/treatments" variant="outline">
            View Treatments
          </Button>
        </div>
      </div>
    </section>
  )
}
