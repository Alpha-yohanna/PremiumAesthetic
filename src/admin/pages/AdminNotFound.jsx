import { Compass } from 'lucide-react'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'

export default function AdminNotFound() {
  return (
    <Card>
      <EmptyState icon={Compass} title="Page not found" description="This admin page doesn’t exist or has moved." action={<Button to="/admin">Back to dashboard</Button>} />
    </Card>
  )
}
