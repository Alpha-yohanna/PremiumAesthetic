import { m } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

/**
 * Scroll-triggered fade-up. Motion is automatically disabled for users who
 * prefer reduced motion (see MotionConfig in App).
 */
export default function Reveal({ as = 'div', delay = 0, y = 28, className, children, ...rest }) {
  const Comp = m[as]
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </Comp>
  )
}

/** Image mask reveal — a soft curtain lifts off the image. */
export function ImageReveal({ className = '', children }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <m.div
        className="h-full w-full"
        initial={{ scale: 1.12 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true, margin: '0px 0px -10% 0px' }}
        transition={{ duration: 1.6, ease: EASE }}
      >
        {children}
      </m.div>
      <m.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-top bg-mist"
        initial={{ scaleY: 1 }}
        whileInView={{ scaleY: 0 }}
        viewport={{ once: true, margin: '0px 0px -10% 0px' }}
        transition={{ duration: 1.1, ease: EASE }}
      />
    </div>
  )
}
