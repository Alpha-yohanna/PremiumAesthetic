import { Info } from 'lucide-react'
import { CONSULTATION_NOTE } from '../../config/site'

export default function ConsultationNote({ className = '', children }) {
  return (
    <aside
      className={`flex items-start gap-4 border border-mint bg-mist px-5 py-4 text-sm leading-relaxed text-stone ${className}`}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-mint-ink" aria-hidden="true" strokeWidth={1.75} />
      <p>
        <strong className="font-semibold text-ink">Consultation first. </strong>
        {children ?? `A consultation is a prerequisite for all treatments. ${CONSULTATION_NOTE}`}
      </p>
    </aside>
  )
}
