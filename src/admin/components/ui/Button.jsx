import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-ink text-white hover:bg-[#3a3c38] shadow-[0_1px_2px_rgba(42,44,41,0.2)]',
  gold: 'bg-gold text-white hover:bg-[#a98650] shadow-[0_1px_2px_rgba(138,106,55,0.3)]',
  secondary: 'border border-line bg-white text-ink hover:border-gold/60 hover:bg-ivory',
  ghost: 'text-stone hover:bg-sand hover:text-ink',
  danger: 'bg-danger text-white hover:bg-[#8e3b31]',
  'danger-ghost': 'text-danger hover:bg-danger/8',
}
const SIZES = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-[0.8rem]',
  md: 'h-10 gap-2 rounded-[0.7rem] px-4 text-[0.85rem]',
  lg: 'h-12 gap-2 rounded-xl px-6 text-[0.9rem]',
  icon: 'size-9 rounded-lg',
  'icon-sm': 'size-8 rounded-lg',
}

export default function Button({ variant = 'primary', size = 'md', loading = false, icon: Icon, iconRight: IconRight, to, className = '', children, disabled, ...props }) {
  const cls = `inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`
  const iconCls = size.startsWith('icon') ? 'size-[1.05rem]' : 'size-4'
  const content = (
    <>
      {loading ? <Loader2 className={`${iconCls} animate-spin`} aria-hidden="true" /> : Icon && <Icon className={iconCls} strokeWidth={1.8} aria-hidden="true" />}
      {children}
      {IconRight && <IconRight className={iconCls} strokeWidth={1.8} aria-hidden="true" />}
    </>
  )
  if (to) {
    return (
      <Link to={to} className={cls} {...props}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {content}
    </button>
  )
}
