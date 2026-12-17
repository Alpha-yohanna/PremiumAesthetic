import { useEffect } from 'react'
import { SITE } from '../config/site'

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/** Per-page title, description and Open Graph tags. */
export default function useSeo({ title, description, image }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE.name}` : SITE.name
    document.title = fullTitle
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', window.location.href)
    if (image) setMeta('property', 'og:image', new URL(image, window.location.origin).href)
  }, [title, description, image])
}
