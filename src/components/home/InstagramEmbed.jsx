import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { InstagramIcon } from '../ui/BrandIcons'
import { IMAGES } from '../../config/images'

// ------------------------------------------------------------------
// Official Instagram embed (blockquote + instagram.com/embed.js).
//
// • No scraping or downloading — Instagram renders the post in its own iframe.
// • Instagram's embed does NOT support autoplay (muted or otherwise); the
//   visitor taps play inside the embed. While the embed loads — or if it is
//   blocked (ad-blockers, privacy settings, Instagram outage) — we show a
//   branded poster with a play button that opens the reel on Instagram.
// ------------------------------------------------------------------

let scriptPromise
function loadEmbedScript() {
  if (window.instgrm) return Promise.resolve(window.instgrm)
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://www.instagram.com/embed.js'
    s.async = true
    s.onload = () => (window.instgrm ? resolve(window.instgrm) : reject(new Error('instgrm missing')))
    s.onerror = () => {
      scriptPromise = undefined
      reject(new Error('Instagram embed script blocked'))
    }
    document.body.appendChild(s)
  })
  return scriptPromise
}

const escapeAttr = (s) => s.replace(/"/g, '&quot;')

export default function InstagramEmbed({ url, title = 'Premium Skin Aesthetics on Instagram', className = '' }) {
  const hostRef = useRef(null)
  const [status, setStatus] = useState('loading') // loading | ready | failed

  useEffect(() => {
    const host = hostRef.current
    let cancelled = false
    // The embed script swaps this markup for an iframe. React never manages
    // the inside of `host`, so there is no reconciliation conflict.
    host.innerHTML = `<blockquote class="instagram-media" data-instgrm-permalink="${escapeAttr(url)}?utm_source=ig_embed" data-instgrm-version="14" style="background:#fff;border:0;margin:0;max-width:540px;min-width:280px;padding:0;width:100%"><a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">View this post on Instagram</a></blockquote>`

    // "Ready" only once Instagram's iframe has genuinely rendered at a real
    // height (embed.js resizes it via postMessage). Until then — or if it
    // never renders (blocked, private post, outage) — the branded poster
    // stays. Slow connections can take 15s+, so after 20s the poster switches
    // to its "watch on Instagram" state but we keep watching for a late embed.
    const started = Date.now()
    const poll = setInterval(() => {
      const iframe = host.querySelector('iframe')
      if (iframe && iframe.getBoundingClientRect().height > 240) {
        clearInterval(poll)
        if (!cancelled) setStatus('ready')
      } else if (Date.now() - started > 60000) clearInterval(poll)
    }, 400)
    const timeout = setTimeout(() => {
      if (!cancelled) setStatus((s) => (s === 'ready' ? s : 'failed'))
    }, 20000)

    loadEmbedScript()
      .then((instgrm) => !cancelled && instgrm.Embeds.process())
      .catch(() => !cancelled && setStatus('failed'))

    return () => {
      cancelled = true
      clearInterval(poll)
      clearTimeout(timeout)
    }
  }, [url])

  return (
    <div className={`relative ${className}`}>
      {/* Live embed */}
      <div
        ref={hostRef}
        className={`instagram-host relative transition-opacity duration-700 [&_iframe]:!min-w-0 [&_iframe]:!rounded-none [&_iframe]:!border-0 [&_iframe]:!shadow-none ${
          status === 'ready' ? 'opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'
        }`}
        aria-hidden={status !== 'ready'}
      />

      {/* Poster: shown while loading and as the fallback */}
      {status !== 'ready' && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative block aspect-[4/5] w-full overflow-hidden bg-mist"
          aria-label={`${title} — watch the reel on Instagram (opens in a new tab)`}
        >
          <img
            src={IMAGES.massage.src}
            srcSet={IMAGES.massage.srcSet}
            sizes="(min-width:1024px) 30rem, 90vw"
            alt=""
            fetchPriority="high"
            className="h-full w-full object-cover transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.04]"
          />
          <span className="absolute inset-0 bg-linear-to-t from-ink/70 via-ink/10 to-transparent" />
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-20 place-items-center rounded-full bg-cream/95 text-ink shadow-xl transition-transform duration-500 group-hover:scale-110">
              <Play className="ml-1 size-7 fill-current" strokeWidth={1} />
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-5 text-white">
            <InstagramIcon className="size-5 shrink-0" />
            <span className="text-sm font-medium">
              {status === 'loading' ? 'Loading our latest reel…' : 'Watch our reel on Instagram'}
            </span>
          </span>
          {status === 'loading' && <span className="absolute inset-x-0 top-0 h-0.5 skeleton" aria-hidden="true" />}
        </a>
      )}
    </div>
  )
}
