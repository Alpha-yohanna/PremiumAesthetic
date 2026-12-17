import ProductVisual from '../../../components/shop/ProductVisual'

/** Square product image; falls back to the shop's on-brand SVG packshot. */
export default function ProductThumb({ product, size = 'md', className = '' }) {
  const sz = { sm: 'size-9', md: 'size-11', lg: 'size-16', xl: 'size-24' }[size]
  return (
    <span className={`block shrink-0 overflow-hidden rounded-lg border border-hairline bg-ivory ${sz} ${className}`}>
      <ProductVisual product={product} sizes="96px" />
    </span>
  )
}
