import { Link } from 'react-router-dom'

const base =
  'group/btn relative inline-flex items-center justify-center gap-3 overflow-hidden whitespace-nowrap ' +
  'px-7 h-12 text-[0.7rem] font-semibold uppercase tracking-[0.22em] ' +
  'transition-[background-color,color,border-color,transform] duration-500 ease-(--ease-luxe) ' +
  'active:scale-[0.98] disabled:opacity-50'

const variants = {
  // Turquoise — the brand's interactive colour
  primary: 'bg-turquoise text-ink hover:bg-ink hover:text-white',
  // Strong black
  dark: 'bg-ink text-white hover:bg-turquoise hover:text-ink',
  // Outlines for dark and light surfaces
  light: 'border border-white/60 text-white hover:bg-white hover:text-ink',
  outline: 'border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-white',
  // Text link with animated rule
  text: 'h-auto px-0 text-ink after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:bg-current after:transition-transform after:duration-500 hover:after:scale-x-50',
}

const sizes = {
  md: '',
  sm: 'h-10 px-5 text-[0.65rem]',
}

/**
 * Polymorphic button: pass `to` for internal routes, `href` for external
 * links (opens in a new tab), or neither for a native <button>.
 */
export default function Button({
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}) {
  const cls = `${base} ${variants[variant]} ${variant === 'text' ? 'h-auto py-1' : sizes[size]} ${className}`

  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  )
}
