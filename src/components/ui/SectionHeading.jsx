import Reveal from './Reveal'

/** Eyebrow + editorial heading + optional lead paragraph. */
export default function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'left',
  tone = 'dark',
  as: Heading = 'h2',
  size = 'display-lg',
  className = '',
}) {
  const center = align === 'center'
  const muted = tone === 'light' ? 'text-white/70' : 'text-stone'
  return (
    <Reveal className={`${center ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      {eyebrow && (
        <p className={`eyebrow mb-6 ${tone === 'light' ? 'text-mint' : 'text-mint-ink'}`}>{eyebrow}</p>
      )}
      <Heading className={`${size} ${tone === 'light' ? 'text-white' : 'text-ink'}`}>{title}</Heading>
      {lead && (
        <p className={`mt-6 max-w-2xl text-base md:text-lg ${muted} ${center ? 'mx-auto' : ''}`}>{lead}</p>
      )}
    </Reveal>
  )
}
