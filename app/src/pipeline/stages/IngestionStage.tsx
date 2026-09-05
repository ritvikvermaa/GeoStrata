import { useEffect, useRef, useState } from 'react'
import { INGEST_SOURCES, FUSION_READOUT } from '../pipelineData'
import { IconArrowRight, IconCheck, IconLayers, IconRefresh } from '../../lib/icons'

/** deterministic pseudo-random in [0,1) */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

const SETTLE_MS = 750

export default function IngestionStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [registered, setRegistered] = useState(0)
  /** performance.now() when each source was registered */
  const stampsRef = useRef<number[]>([])

  const advance = () => {
    if (registered >= INGEST_SOURCES.length) return
    stampsRef.current[registered] = performance.now()
    setRegistered(registered + 1)
  }
  const replay = () => {
    stampsRef.current = []
    setRegistered(0)
  }

  // canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const now = performance.now()

      // world box — the common coordinate frame
      const pad = 26
      const bx = pad
      const by = pad
      const bw = w - pad * 2
      const bh = h - pad * 2

      // base grid
      ctx.strokeStyle = 'rgba(15,23,42,0.06)'
      ctx.lineWidth = 1
      const gs = 26
      for (let x = bx; x <= bx + bw; x += gs) {
        ctx.beginPath()
        ctx.moveTo(x, by)
        ctx.lineTo(x, by + bh)
        ctx.stroke()
      }
      for (let y = by; y <= by + bh; y += gs) {
        ctx.beginPath()
        ctx.moveTo(bx, y)
        ctx.lineTo(bx + bw, y)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(37,99,235,0.35)'
      ctx.lineWidth = 1.5
      ctx.strokeRect(bx, by, bw, bh)

      INGEST_SOURCES.forEach((src, i) => {
        const t0 = stampsRef.current[i]
        if (t0 == null) return
        const p = Math.max(0, Math.min(1, (now - t0) / SETTLE_MS))
        const ease = 1 - Math.pow(1 - p, 3)
        const rand = rng(1000 + i * 97)
        ctx.save()
        ctx.globalAlpha = 0.28 + 0.55 * ease
        ctx.translate((1 - ease) * (i % 2 ? 40 : -40), (1 - ease) * 24)

        if (src.kind === 'points') {
          ctx.fillStyle = src.color
          for (let k = 0; k < 520; k++) {
            const px = bx + rand() * bw
            const py = by + rand() * bh
            const r = 0.6 + rand() * 1.1
            ctx.globalAlpha = (0.15 + 0.5 * ease) * (0.4 + rand() * 0.6)
            ctx.fillRect(px, py, r, r)
          }
        } else if (src.kind === 'raster') {
          const tiles = 6
          for (let a = 0; a < tiles; a++) {
            for (let b = 0; b < tiles; b++) {
              ctx.globalAlpha = (0.02 + 0.05 * ease) * (0.5 + rand())
              ctx.fillStyle = src.color
              ctx.fillRect(
                bx + (a / tiles) * bw,
                by + (b / tiles) * bh,
                bw / tiles - 2,
                bh / tiles - 2,
              )
              ctx.globalAlpha = 0.12 * ease
              ctx.strokeStyle = src.color
              ctx.lineWidth = 0.5
              ctx.strokeRect(
                bx + (a / tiles) * bw,
                by + (b / tiles) * bh,
                bw / tiles - 2,
                bh / tiles - 2,
              )
            }
          }
        } else if (src.kind === 'vector') {
          ctx.strokeStyle = src.color
          ctx.lineWidth = 1.6
          ctx.globalAlpha = 0.35 + 0.5 * ease
          for (let k = 0; k < 7; k++) {
            const rw = 40 + rand() * 90
            const rh = 34 + rand() * 80
            const rxp = bx + 10 + rand() * (bw - rw - 20)
            const ryp = by + 10 + rand() * (bh - rh - 20)
            ctx.strokeRect(rxp, ryp, rw, rh)
          }
        } else if (src.kind === 'plan') {
          ctx.strokeStyle = src.color
          ctx.lineWidth = 1
          ctx.globalAlpha = 0.3 + 0.45 * ease
          const cxp = bx + bw * 0.62
          const cyp = by + bh * 0.4
          ctx.save()
          ctx.translate(cxp, cyp)
          ctx.rotate(-0.12)
          for (let k = 0; k < 9; k++) {
            ctx.strokeRect(-70 + k * 4, -55 + k * 3, 130 - k * 8, 100 - k * 6)
          }
          ctx.restore()
        } else if (src.kind === 'control') {
          ctx.strokeStyle = src.color
          ctx.fillStyle = src.color
          ctx.lineWidth = 1.5
          ctx.globalAlpha = 0.5 + 0.4 * ease
          const pts = [
            [bx + 12, by + 12],
            [bx + bw - 12, by + 14],
            [bx + 16, by + bh - 14],
            [bx + bw - 16, by + bh - 16],
            [bx + bw * 0.5, by + 14],
            [bx + bw * 0.5, by + bh - 14],
          ]
          pts.forEach(([px, py]) => {
            ctx.beginPath()
            ctx.moveTo(px - 7, py)
            ctx.lineTo(px + 7, py)
            ctx.moveTo(px, py - 7)
            ctx.lineTo(px, py + 7)
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(px, py, 3 + (1 - ease) * 14, 0, Math.PI * 2)
            ctx.stroke()
          })
        } else if (src.kind === 'surface') {
          ctx.strokeStyle = src.color
          ctx.lineWidth = 1
          ctx.globalAlpha = 0.25 + 0.4 * ease
          for (let c = 0; c < 7; c++) {
            ctx.beginPath()
            for (let x = 0; x <= bw; x += 8) {
              const y =
                by +
                bh * 0.5 +
                Math.sin(x * 0.02 + c * 0.8) * (18 + c * 6) +
                Math.cos(x * 0.006 + c) * 20 -
                (c - 3) * 16
              if (x === 0) ctx.moveTo(bx + x, y)
              else ctx.lineTo(bx + x, y)
            }
            ctx.stroke()
          }
        }
        ctx.restore()
      })

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  const allIn = registered >= INGEST_SOURCES.length
  const nextSource = INGEST_SOURCES[registered]

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:flex-row lg:p-6">
      {/* source rail */}
      <div className="w-full shrink-0 space-y-2 lg:w-[320px]">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <IconLayers className="h-4 w-4 text-accent" />
            Spatial sources
            <span className="chip py-0 text-[10px]">
              {registered}/{INGEST_SOURCES.length}
            </span>
          </h2>
          {registered > 0 && (
            <button
              type="button"
              onClick={replay}
              className="flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={advance}
          disabled={allIn}
          className="btn-primary w-full disabled:opacity-40"
        >
          {allIn ? 'All sources registered' : `Register: ${nextSource.label}`}
          {!allIn && <IconArrowRight />}
        </button>

        <ul className="space-y-2">
          {INGEST_SOURCES.map((s, i) => {
            const state = i < registered ? 'in' : i === registered ? 'next' : 'queued'
            return (
              <li
                key={s.id}
                className={`rounded-md border p-2.5 transition-colors ${
                  state === 'in'
                    ? 'border-success/40 bg-success/5'
                    : state === 'next'
                      ? 'border-accent/50 bg-accent/5'
                      : 'border-border bg-surface opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ background: s.color }}
                  />
                  <span className="text-sm font-medium">{s.label}</span>
                  <span className="chip py-0 text-[10px] font-mono">{s.tag}</span>
                  <span className="ml-auto">
                    {state === 'in' ? (
                      <IconCheck className="h-4 w-4 text-success" />
                    ) : state === 'next' ? (
                      <span className="text-[10px] font-medium uppercase text-accent">next</span>
                    ) : null}
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs ${state === 'in' ? 'text-muted' : 'text-muted/60'}`}
                >
                  {s.detail}
                </p>
              </li>
            )
          })}
        </ul>
      </div>

      {/* fusion canvas */}
      <div
        className={`relative min-h-[300px] flex-1 overflow-hidden rounded-lg border border-border bg-surface ${
          allIn ? '' : 'cursor-pointer'
        }`}
        onClick={allIn ? undefined : advance}
      >
        <div ref={wrapRef} className="absolute inset-0">
          <canvas ref={canvasRef} className="h-full w-full" />
        </div>
        <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-muted backdrop-blur">
          Common coordinate frame — {FUSION_READOUT.crs}
        </div>
        {!allIn && (
          <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-accent/40 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent backdrop-blur">
            Click to register {nextSource.label} →
          </div>
        )}

        <div
          className={`absolute bottom-3 left-3 right-3 rounded-md border bg-surface/95 p-3 text-xs shadow-panel backdrop-blur transition-all duration-500 ${
            allIn
              ? 'translate-y-0 border-success/50 opacity-100'
              : 'translate-y-3 border-border opacity-0'
          }`}
        >
          <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-success">
            <IconCheck className="h-4 w-4" />
            6 sources fused into one datum
          </div>
          <dl className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
            <Kv k="CRS" v={FUSION_READOUT.crs} />
            <Kv k="Datum" v={FUSION_READOUT.datum} />
            <Kv k="Vertical" v={FUSION_READOUT.vertical} />
            <Kv k="Control" v={FUSION_READOUT.tie} />
            <Kv k="Accuracy" v={FUSION_READOUT.rmse} />
          </dl>
        </div>
      </div>
    </div>
  )
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-1.5">
      <dt className="shrink-0 text-muted">{k}:</dt>
      <dd className="font-mono text-[11px]">{v}</dd>
    </div>
  )
}
