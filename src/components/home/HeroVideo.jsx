import { useEffect, useRef, useState } from 'react'
import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Pause, Play } from 'lucide-react'
import Button from '../ui/Button'
import WhatsAppButton from '../ui/WhatsAppButton'
import { BRAND_ASSETS, videoType } from '../../config/brandAssets'
import { IMAGES } from '../../config/images'

const EASE = [0.22, 1, 0.36, 1]
const DESKTOP_QUERY = '(min-width: 1024px)'

function pickVideoSource() {
  const { heroVideo, heroVideoMobile } = BRAND_ASSETS
  if (heroVideoMobile && typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
    return heroVideoMobile
  }
  return heroVideo
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY)
    const onChange = (e) => setIsDesktop(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

/**
 * Homepage hero built around the clinic's portrait (phone-shot) video.
 * - Phones: the video fills the screen edge to edge.
 * - Desktop: the sharp video sits in an arched frame beside the copy, while a
 *   softly blurred copy of the same footage fills the background, so the whole
 *   screen feels alive without stretching a portrait clip across a wide display.
 */
export default function HeroVideo() {
  const sectionRef = useRef(null)
  const bgVideoRef = useRef(null)
  const frameVideoRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const isDesktop = useIsDesktop()
  const [src] = useState(pickVideoSource)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)

  const showVideo = Boolean(src) && !videoFailed
  const fallbackPoster = BRAND_ASSETS.heroPoster ?? IMAGES.massage.src

  // Gentle parallax: copy drifts up and fades as the hero scrolls away.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : 120])
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1, reduceMotion ? 1 : 1.08])
  const frameY = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : -60])

  const videos = () => [bgVideoRef.current, frameVideoRef.current].filter(Boolean)

  // React does not reliably reflect `muted` as an attribute, which blocks
  // autoplay in some browsers — set it imperatively, then try to play.
  useEffect(() => {
    const list = videos()
    if (!list.length) return
    list.forEach((v) => {
      v.muted = true
      if (reduceMotion) v.pause()
      else v.play().catch(() => setPlaying(false))
    })
    // Keep the blurred backdrop in step with the framed video.
    if (list.length === 2) list[0].currentTime = list[1].currentTime
  }, [reduceMotion, showVideo, isDesktop])

  const togglePlayback = () => {
    const list = videos()
    if (!list.length) return
    const shouldPlay = list[list.length - 1].paused
    list.forEach((v) => (shouldPlay ? v.play().catch(() => {}) : v.pause()))
  }

  const primaryHandlers = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onCanPlay: () => setReady(true),
    onError: () => setVideoFailed(true),
  }

  const videoProps = {
    autoPlay: !reduceMotion,
    muted: true,
    loop: true,
    playsInline: true,
    preload: 'auto',
    disablePictureInPicture: true,
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Introduction"
      className="relative isolate flex h-[100svh] min-h-[38rem] items-end overflow-hidden bg-ink text-white lg:items-center"
    >
      {/* Background media */}
      <m.div aria-hidden="true" className="absolute inset-0 -z-20" style={{ scale: mediaScale }}>
        {showVideo ? (
          <video
            ref={bgVideoRef}
            {...videoProps}
            {...(isDesktop ? {} : primaryHandlers)}
            className={`h-full w-full object-cover transition-opacity duration-[1600ms] ease-out ${
              ready ? 'opacity-100' : 'opacity-0'
            } ${isDesktop ? 'scale-125 blur-3xl brightness-[0.55] saturate-125' : ''}`}
          >
            <source src={src} type={videoType(src)} onError={() => setVideoFailed(true)} />
          </video>
        ) : (
          <img
            src={fallbackPoster}
            srcSet={BRAND_ASSETS.heroPoster ? undefined : IMAGES.massage.srcSet}
            sizes="100vw"
            alt=""
            fetchPriority="high"
            className="h-full w-full animate-[heroDrift_24s_ease-in-out_infinite_alternate] object-cover motion-reduce:animate-none"
          />
        )}
      </m.div>

      {/* Soft cinematic overlays for legibility */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-ink/90 via-ink/35 to-ink/30" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-ink/60 via-ink/10 to-transparent" />
      {/* Subtle film grain / vignette for a premium finish */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.45)_100%)]"
      />

      <div className="container-luxe grid w-full items-center gap-12 pb-20 pt-32 md:pb-28 lg:grid-cols-12 lg:pb-16 lg:pt-28">
        {/* Copy */}
        <m.div style={{ y: copyY, opacity: copyOpacity }} className="lg:col-span-7">
          <m.p
            className="eyebrow text-mint"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.2 }}
          >
            Premium Skin Aesthetics &amp; Laser Clinic
          </m.p>
          <m.h1
            className="mt-6 max-w-[17ch] text-[clamp(2.6rem,5.6vw,5.2rem)] font-normal leading-[1.04]"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.35 }}
          >
            Where Skin Confidence Meets <em className="italic text-aqua">Exceptional</em> Care.
          </m.h1>
          <m.p
            className="mt-7 max-w-xl text-[0.98rem] leading-relaxed text-white/80 md:text-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.55 }}
          >
            Discover personalized skincare and advanced aesthetic treatments designed to help you look refreshed,
            feel confident and embrace your natural beauty.
          </m.p>
          <m.div
            className="mt-10 flex flex-col gap-3 sm:flex-row"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.7 }}
          >
            <WhatsAppButton>Book a Consultation</WhatsAppButton>
            <Button to="/treatments" variant="light">
              Explore Our Treatments
            </Button>
          </m.div>
        </m.div>

        {/* Framed video (desktop only) */}
        {showVideo && isDesktop && (
          <m.div
            style={{ y: frameY }}
            className="relative hidden justify-self-end lg:col-span-5 lg:block"
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.45 }}
          >
            {/* Thin gold ring echoing the logo */}
            <span
              aria-hidden="true"
              className="absolute -inset-4 rounded-t-full rounded-b-[2.5rem] border border-[#c9a96a]/40"
            />
            <div className="relative aspect-[9/16] h-[min(70svh,42rem)] overflow-hidden rounded-t-full rounded-b-[2rem] bg-ink shadow-[0_40px_120px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/15">
              <video
                ref={frameVideoRef}
                {...videoProps}
                {...primaryHandlers}
                aria-label="A look inside Premium Skin Aesthetics clinic"
                className={`h-full w-full object-cover transition-opacity duration-[1600ms] ease-out ${
                  ready ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <source src={src} type={videoType(src)} onError={() => setVideoFailed(true)} />
              </video>
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/40 via-transparent to-transparent" />
            </div>

            {/* "Live" badge */}
            <div className="absolute -left-6 bottom-12 flex items-center gap-2.5 rounded-full border border-white/20 bg-ink/60 px-4 py-2 text-[0.65rem] uppercase tracking-[0.25em] text-white/90 backdrop-blur-md">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-mint" />
              </span>
              Inside the clinic
            </div>
          </m.div>
        )}
      </div>

      {/* Scroll indicator */}
      <a
        href="#intro"
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[0.6rem] uppercase tracking-[0.3em] text-white/70 transition-colors hover:text-white md:flex"
      >
        Scroll
        <span className="relative block h-12 w-px overflow-hidden bg-white/25">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollCue_2.2s_cubic-bezier(0.22,1,0.36,1)_infinite] bg-white motion-reduce:animate-none" />
        </span>
      </a>

      {showVideo && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'Pause background video' : 'Play background video'}
          className="absolute bottom-6 right-5 grid size-10 place-items-center rounded-full border border-white/30 text-white/80 backdrop-blur-sm transition-colors hover:border-white hover:text-white md:bottom-8 md:right-10"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>
      )}
    </section>
  )
}
