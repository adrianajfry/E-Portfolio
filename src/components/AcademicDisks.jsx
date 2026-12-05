import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/*
 * ─── Academic Half-Disk Navigator ─────────────────────────────────────
 *
 *  Three concentric semicircles anchored to the RIGHT edge:
 *
 *          courses   semesters  years
 *            (          (        (  |   ← right edge
 *            (          (        (  |
 *            (          (        (  |
 *
 *  • Innermost ring  → Year 1-4 buttons
 *  • Middle ring     → Semester 1 & 2 buttons (for selected year)
 *  • Outermost ring  → Subject code + name (for selected semester)
 *
 *  Mobile falls back to the accordion in Academic.jsx.
 * ─────────────────────────────────────────────────────────────────────
 */

/* ── Geometry ── */
const H   = 700          // container height
const CY  = H / 2        // vertical centre
const R1  = 110          // year ring   (innermost / smallest)
const R2  = 235          // semester ring
const R3  = 400          // course ring (outermost / largest)

/**
 * Point on the LEFT semicircle.
 * θ = 0 → top, π → bottom.
 */
function arcPoint(r, θ) {
  return {
    x: r * Math.sin(θ),      // distance LEFT from the right edge
    y: -r * Math.cos(θ),     // offset from centre (negative = up)
  }
}

/**
 * Distribute `n` items evenly from `s·π` to `e·π`
 */
function fan(n, s, e) {
  if (!n) return []
  if (n === 1) return [((s + e) / 2) * Math.PI]
  return Array.from({ length: n }, (_, i) =>
    (s + (i / (n - 1)) * (e - s)) * Math.PI
  )
}

/* ── Component ── */
export default function AcademicDisks({ data }) {
  // Reverse so Year 1 is first (top of the arc)
  const years = [...data].reverse()

  const [yi, setYi] = useState(0)   // selected year index
  const [si, setSi] = useState(0)   // selected semester index

  const yr   = years[yi]
  const sems = yr?.semesters ?? []
  const sem  = sems[si]
  const subs = sem?.subjects ?? []

  // Pre-compute angles
  const yAngles = fan(years.length, 0.25, 0.75)
  const sAngles = fan(sems.length, 0.36, 0.64)
  const cAngles = fan(subs.length, 0.28, 0.72)

  return (
    <div
      className="relative w-full overflow-hidden select-none"
      style={{
        height: H,
        background:
          'radial-gradient(circle at 100% 50%, rgba(212,175,106,0.04), transparent 50%)',
      }}
    >
      {/* ── decorative arc rings ── */}
      {[R1, R2, R3].map((r, i) => (
        <div
          key={r}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: r * 2,
            height: r * 2,
            right: -r,
            top: CY - r,
            border: `1px solid rgba(212,175,106,${0.08 + i * 0.04})`,
          }}
        />
      ))}

      {/* ── ring labels (outside arcs) ── */}
      <span
        className="absolute font-mono text-[9px] uppercase tracking-[0.25em] text-muted/30 pointer-events-none"
        style={{ right: R1 - 8, top: CY - R1 - 16 }}
      >
        year
      </span>
      <span
        className="absolute font-mono text-[9px] uppercase tracking-[0.25em] text-muted/30 pointer-events-none"
        style={{ right: R2 - 18, top: CY - R2 - 16 }}
      >
        semester
      </span>
      <span
        className="absolute font-mono text-[9px] uppercase tracking-[0.25em] text-muted/30 pointer-events-none"
        style={{ right: R3 - 18, top: CY - R3 - 16 }}
      >
        subjects
      </span>

      {/* ── left-side summary panel (lg+ only) ── */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none hidden lg:block">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${yi}-${si}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold mb-1.5">
              {yr?.year}
            </p>
            <p className="font-mono text-xs text-muted mb-4">{sem?.label}</p>
            <p className="text-sm text-ink/50">
              {subs.length
                ? `${subs.length} subject${subs.length !== 1 ? 's' : ''} registered`
                : 'No subjects yet'}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ═══════════════ YEAR RING (innermost) ═══════════════ */}
      {years.map((y, i) => {
        const p = arcPoint(R1, yAngles[i])
        const on = i === yi
        return (
          <motion.button
            key={y.year}
            onClick={() => {
              setYi(i)
              setSi(0)
            }}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.95 }}
            className={`absolute z-30 font-mono text-[11px] px-3.5 py-1.5 rounded-full
              whitespace-nowrap transition-all duration-200 ${
              on
                ? 'bg-gold text-obsidian font-semibold shadow-lg shadow-gold/25'
                : 'bg-panel border border-white/10 text-muted hover:text-ink hover:border-gold/30'
            }`}
            style={{
              right: p.x,
              top: CY + p.y,
              transform: 'translate(50%, -50%)',
            }}
          >
            {y.year}
          </motion.button>
        )
      })}

      {/* ═══════════════ SEMESTER RING (middle) ═══════════════ */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`sem-group-${yi}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {sems.map((s, i) => {
            const p = arcPoint(R2, sAngles[i])
            const on = i === si
            return (
              <motion.button
                key={s.label}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.08, duration: 0.3 }}
                onClick={() => setSi(i)}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.95 }}
                className={`absolute z-30 font-mono text-[11px] px-3.5 py-1.5 rounded-full
                  whitespace-nowrap transition-all duration-200 ${
                  on
                    ? 'bg-gold/15 border border-gold/40 text-gold font-semibold'
                    : 'bg-panel border border-white/10 text-muted hover:text-ink hover:border-gold/30'
                }`}
                style={{
                  right: p.x,
                  top: CY + p.y,
                  transform: 'translate(50%, -50%)',
                }}
              >
                {s.label}
              </motion.button>
            )
          })}
        </motion.div>
      </AnimatePresence>

      {/* ═══════════════ COURSE RING (outermost) ═══════════════ */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`courses-${yi}-${si}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {subs.length === 0 ? (
            /* Empty state */
            <p
              className="absolute text-xs text-muted/40 italic font-mono"
              style={{
                right: R3 * 0.65,
                top: CY,
                transform: 'translateY(-50%)',
              }}
            >
              No subjects added yet
            </p>
          ) : (
            subs.map((sb, i) => {
              const p = arcPoint(R3, cAngles[i])
              return (
                <motion.div
                  key={sb.code + sb.name}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: i * 0.045,
                    duration: 0.4,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="absolute z-10 flex items-center gap-3
                    bg-obsidian/60 backdrop-blur-sm border border-white/5
                    rounded-xl px-3 py-2"
                  style={{
                    right: p.x,
                    top: CY + p.y,
                    transform: 'translateY(-50%)',
                  }}
                >
                  {/* text block — right-aligned so it flows LEFT from the dot */}
                  <div className="text-right">
                    <p className="font-mono text-[10px] text-gold/70 leading-none">
                      {sb.code}
                    </p>
                    <p className="text-[11px] text-ink/75 leading-tight mt-0.5 whitespace-nowrap">
                      {sb.name}
                    </p>
                  </div>

                  {/* glowing dot sitting on the arc */}
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: yr?.color ?? '#D4AF6A',
                      boxShadow: `0 0 8px ${yr?.color ?? '#D4AF6A'}`,
                    }}
                  />
                </motion.div>
              )
            })
          )}
        </motion.div>
      </AnimatePresence>

      {/* ── hint ── */}
      <p className="absolute bottom-3 left-0 right-0 text-center text-[10px] font-mono text-muted/30 select-none">
        select a year → semester → view subjects
      </p>
    </div>
  )
}
