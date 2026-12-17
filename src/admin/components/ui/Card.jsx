export default function Card({ as: Tag = 'section', className = '', children, ...props }) {
  return (
    <Tag className={`admin-card ${className}`} {...props}>
      {children}
    </Tag>
  )
}

export function CardHeader({ title, description, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6 ${className}`}>
      <div className="min-w-0">
        <h2 className="font-sans text-[0.95rem] font-semibold tracking-normal text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-[0.8rem] text-stone">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}

export function CardBody({ className = '', children }) {
  return <div className={`px-5 pb-5 pt-4 sm:px-6 sm:pb-6 ${className}`}>{children}</div>
}
