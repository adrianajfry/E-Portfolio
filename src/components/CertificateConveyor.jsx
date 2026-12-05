import { useRef, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ExternalLink } from 'lucide-react'

/*
 * ─── Sushi Conveyor Belt v2 ───────────────────────────────────────────
 *  • Infinite horizontal scroll via CSS @keyframes (GPU-accelerated).
 *  • The badge nearest the viewport centre auto-highlights while moving.
 *  • Click any badge → belt STOPS, detail card appears with the cert
 *    name + "See credentials" link button.
 *  • Click anywhere outside the conveyor → belt resumes.
 *  • No more center line, no more glitching on click.
 * ─────────────────────────────────────────────────────────────────────
 */

const SPEED      = 35   // seconds for one full loop
const ITEM_WIDTH = 112  // px per card slot (96px badge + 16px gap)

export default function CertificateConveyor({ certificates }) {
  const conveyorRef = useRef(null)    // the outermost wrapper — used for "click outside"
  const trackRef    = useRef(null)    // the sliding <div>
  const [paused, setPaused]       = useState(false)
  const [selectedIdx, setSelectedIdx] = useState(-1) // which cert is "opened"
  const [centerIdx, setCenterIdx]     = useState(-1) // auto-detected while scrolling

  // Triple the list so the loop is seamless.
  const tripled = [...certificates, ...certificates, ...certificates]
  const setWidth = certificates.length * ITEM_WIDTH

  // ── Detect which badge sits closest to viewport centre ──
  const detectCenter = useCallback(() => {
    if (paused) return                 // don't update while stopped
    const track = trackRef.current
    if (!track) return
    const container = track.parentElement
    if (!container) return

    const cx = container.getBoundingClientRect()
    const mid = cx.left + cx.width / 2

    let best = -1
    let bestD = Infinity
    track.querySelectorAll('[data-cert-idx]').forEach((el) => {
      const r = el.getBoundingClientRect()
      const d = Math.abs(r.left + r.width / 2 - mid)
      if (d < bestD) { bestD = d; best = parseInt(el.dataset.certIdx, 10) }
    })
    setCenterIdx(best)
  }, [paused])

  useEffect(() => {
    const id = setInterval(detectCenter, 120)
    return () => clearInterval(id)
  }, [detectCenter])

  // ── Click a badge → stop belt & show detail ──
  const handleBadgeClick = (e, realIdx) => {
    e.preventDefault()              // don't follow the link
    e.stopPropagation()
    setPaused(true)
    setSelectedIdx(realIdx)
    setCenterIdx(realIdx)           // highlight it immediately
  }

  // ── Click outside conveyor → resume belt ──
  useEffect(() => {
    if (!paused) return
    function onClickOutside(e) {
      if (conveyorRef.current && !conveyorRef.current.contains(e.target)) {
        setPaused(false)
        setSelectedIdx(-1)
      }
    }
    // Use a tiny delay so the badge-click event itself doesn't immediately close
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', onClickOutside)
      document.addEventListener('touchstart', onClickOutside)
    }, 0)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('touchstart', onClickOutside)
    }
  }, [paused])

  // The selected certificate object (if any)
  const selected = selectedIdx >= 0 ? certificates[selectedIdx] : null

  return (
    <div ref={conveyorRef} className="relative">

      {/* ▸ Viewport / mask */}
      <div className="overflow-hidden relative">

        {/* Fade masks on edges */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 md:w-24 z-10"
          style={{ background: 'linear-gradient(to right, #12151C, transparent)' }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 md:w-24 z-10"
          style={{ background: 'linear-gradient(to left, #12151C, transparent)' }}
        />

        {/* ▸ Sliding track */}
        <div
          ref={trackRef}
          className="flex items-center py-6"
          style={{
            width: `${setWidth * 3}px`,
            animation: `conveyorScroll ${SPEED}s linear infinite`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        >
          {tripled.map((cert, i) => {
            const realIdx = i % certificates.length
            const isHighlighted = realIdx === (paused ? selectedIdx : centerIdx)

            return (
              <div
                key={`${cert.name}-${i}`}
                data-cert-idx={realIdx}
                onClick={(e) => handleBadgeClick(e, realIdx)}
                className="flex-shrink-0 flex flex-col items-center cursor-pointer"
                style={{ width: ITEM_WIDTH }}
              >
                {/* Badge image */}
                <motion.div
                  animate={{
                    scale: isHighlighted ? 1.25 : 0.88,
                    opacity: isHighlighted ? 1 : 0.5,
                  }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className="relative"
                >
                  <img
                    src={cert.image}
                    alt={cert.name}
                    className="w-20 h-20 md:w-24 md:h-24 object-contain rounded-2xl drop-shadow-lg"
                    draggable={false}
                  />

                  {/* Glow ring */}
                  <motion.div
                    animate={{ opacity: isHighlighted ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute -inset-1.5 rounded-2xl pointer-events-none"
                    style={{
                      boxShadow: '0 0 18px 4px rgba(212,175,106,0.35)',
                      border: '1.5px solid rgba(212,175,106,0.45)',
                    }}
                  />
                </motion.div>

                {/* Name label — only the highlighted badge while scrolling */}
                <AnimatePresence>
                  {isHighlighted && !paused && (
                    <motion.span
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.25 }}
                      className="mt-3 text-[11px] md:text-xs font-mono text-gold text-center leading-snug max-w-[100px] md:max-w-[110px]"
                    >
                      {cert.name}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>

      {/* ▸ Detail card — appears below the belt when a badge is clicked */}
      <AnimatePresence>
        {paused && selected && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-3 mt-2"
          >
            <p className="text-sm md:text-base font-mono text-gold text-center leading-snug">
              {selected.name}
            </p>

            <a
              href={selected.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gold/10 border border-gold/30 rounded-full text-[11px] md:text-xs font-mono text-gold hover:bg-gold/20 hover:border-gold/50 transition-colors"
            >
              See credentials
              <ExternalLink size={12} />
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hint text */}
      <p className="text-center text-[10px] font-mono text-muted/50 mt-3 select-none">
        {paused
          ? 'click anywhere outside to resume'
          : 'click a badge to see details'}
      </p>
    </div>
  )
}
