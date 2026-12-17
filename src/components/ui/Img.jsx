/**
 * Responsive, lazy-loaded image. Pass an entry from config/images.js via
 * spread (`{...IMAGES.spa}`) and a `sizes` hint for the layout.
 */
export default function Img({ src, srcSet, alt, sizes = '100vw', priority = false, className = '' }) {
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
    />
  )
}
