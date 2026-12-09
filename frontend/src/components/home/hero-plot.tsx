'use client'

import { trackSpecular } from '@/components/glass'
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatNumber } from '@/lib/decision'

const formatDecimal = (value: number) => formatNumber(value, 3)

const W = 400
const H = 300
const INITIAL_POINT = { x: 0.58, y: 0.56 }
const PAD = 28

const ALTERNATIVES = [
  { id: 'A1', x: 0.2, y: 0.34 },
  { id: 'A2', x: 0.44, y: 0.7 },
  { id: 'A3', x: 0.76, y: 0.38 },
  { id: 'A4', x: 0.34, y: 0.16 },
  { id: 'A5', x: 0.62, y: 0.84 },
  { id: 'A6', x: 0.88, y: 0.64 },
]

const toX = (x: number) => PAD + x * (W - PAD * 2)
const toY = (y: number) => H - PAD - y * (H - PAD * 2)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

function measure(x: number, y: number) {
  const dPlus = Math.hypot(1 - x, 1 - y)
  const dMinus = Math.hypot(x, y)
  return { dPlus, dMinus, c: dMinus / (dPlus + dMinus) }
}

export function HeroPlot() {
  const svgRef = useRef<SVGSVGElement>(null)
  const target = useRef(INITIAL_POINT)
  const frame = useRef<number | null>(null)
  const current = useRef(INITIAL_POINT)
  const [point, setPoint] = useState(INITIAL_POINT)
  const [active, setActive] = useState(false)

  const animate = useCallback(function animate() {
    const p = current.current
    const t = target.current
    const nx = p.x + (t.x - p.x) * 0.18
    const ny = p.y + (t.y - p.y) * 0.18
    const done = Math.abs(nx - t.x) < 0.001 && Math.abs(ny - t.y) < 0.001
    current.current = done ? t : { x: nx, y: ny }
    setPoint(current.current)
    frame.current = done ? null : requestAnimationFrame(animate)
  }, [])

  const moveTo = useCallback(
    (x: number, y: number) => {
      target.current = { x: clamp(x), y: clamp(y) }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (frame.current !== null) cancelAnimationFrame(frame.current)
        frame.current = null
        current.current = target.current
        setPoint(target.current)
      } else if (frame.current === null) {
        frame.current = requestAnimationFrame(animate)
      }
    },
    [animate],
  )

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const box = svg.getBoundingClientRect()
    const sx = ((e.clientX - box.left) / box.width) * W
    const sy = ((e.clientY - box.top) / box.height) * H
    moveTo((sx - PAD) / (W - PAD * 2), (H - PAD - sy) / (H - PAD * 2))
  }

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = 0.05
    const { x, y } = target.current
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [x - step, y],
      ArrowRight: [x + step, y],
      ArrowUp: [x, y + step],
      ArrowDown: [x, y - step],
    }
    const next = moves[e.key]
    if (!next) return
    e.preventDefault()
    setActive(true)
    moveTo(next[0], next[1])
  }

  const { dPlus, dMinus, c } = measure(point.x, point.y)
  const px = toX(point.x)
  const py = toY(point.y)

  return (
    <figure onPointerMove={trackSpecular} className="glass-specular relative overflow-hidden rounded-xl border border-border bg-card">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full cursor-crosshair touch-pan-y select-none focus-visible:bg-subtle focus-visible:outline-offset-[-2px]"
        role="img"
        tabIndex={0}
        aria-label={`Plano de duas dimensões. Alternativa candidata com proximidade relativa ${formatDecimal(
          c,
        )}. Use as setas do teclado para movê-la.`}
        onPointerEnter={() => setActive(true)}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={() => {
          setActive(false)
          moveTo(0.58, 0.56)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(false)}
      >
        {[0.25, 0.5, 0.75].map((t) => (
          <g key={t} className="stroke-border">
            <line x1={toX(t)} x2={toX(t)} y1={toY(0)} y2={toY(1)} strokeDasharray="2 4" />
            <line x1={toX(0)} x2={toX(1)} y1={toY(t)} y2={toY(t)} strokeDasharray="2 4" />
          </g>
        ))}
        <rect
          x={toX(0)}
          y={toY(1)}
          width={W - PAD * 2}
          height={H - PAD * 2}
          className="fill-none stroke-border"
        />

        <line
          x1={px}
          y1={py}
          x2={toX(1)}
          y2={toY(1)}
          className="stroke-chart-accent"
          strokeWidth={active ? 1.75 : 1.25}
        />
        <line
          x1={px}
          y1={py}
          x2={toX(0)}
          y2={toY(0)}
          className="stroke-muted-foreground"
          strokeWidth={1.25}
          strokeDasharray="4 4"
        />

        {ALTERNATIVES.map((a) => (
          <g key={a.id}>
            <circle cx={toX(a.x)} cy={toY(a.y)} r={3.5} className="fill-muted-foreground/60" />
            <text x={toX(a.x) + 7} y={toY(a.y) + 3.5} className="fill-muted-foreground font-mono text-[9px]">
              {a.id}
            </text>
          </g>
        ))}

        <g>
          <circle cx={toX(1)} cy={toY(1)} r={6} className="fill-foreground" />
          <text
            x={toX(1) - 10}
            y={toY(1) + 18}
            textAnchor="end"
            className="fill-foreground font-mono text-[10px] font-medium"
          >
            A⁺ ideal
          </text>
          <circle
            cx={toX(0)}
            cy={toY(0)}
            r={6}
            className="fill-background stroke-foreground"
            strokeWidth={1.5}
          />
          <text x={toX(0) + 10} y={toY(0) - 10} className="fill-foreground font-mono text-[10px] font-medium">
            A⁻ anti-ideal
          </text>
        </g>

        <g style={{ transform: `translate(${px}px, ${py}px)` }}>
          <circle
            r={active ? 16 : 12}
            className={
              active
                ? 'fill-chart-accent/10 stroke-chart-accent/40 transition-[r] duration-300'
                : 'fill-foreground/5 stroke-foreground/20 transition-[r] duration-300'
            }
          />
          <circle r={5} className={active ? 'chart-glow fill-chart-accent' : 'fill-foreground'} />
          <text x={10} y={-10} className="fill-foreground font-mono text-[10px] font-medium">
            {`C* ${formatDecimal(c)}`}
          </text>
        </g>
      </svg>

      <dl className="grid grid-cols-3 border-t border-border">
        {[
          { term: 'D⁺', label: 'Distância ao ideal', value: dPlus },
          { term: 'D⁻', label: 'Distância ao anti-ideal', value: dMinus },
          { term: 'C*', label: 'Proximidade relativa', value: c },
        ].map((item, i) => (
          <div
            key={item.term}
            className={
              i > 0 ? 'flex flex-col gap-1 border-l border-border px-5 py-4' : 'flex flex-col gap-1 px-5 py-4'
            }
          >
            <dt className="text-[11px] leading-snug text-muted-foreground">{item.label}</dt>
            <dd className="font-mono text-base tabular-nums tracking-tight">{formatDecimal(item.value)}</dd>
          </div>
        ))}
      </dl>
      <div className="h-0.5 bg-muted" aria-hidden="true">
        <div className="h-full bg-chart-accent" style={{ width: `${c * 100}%` }} />
      </div>
    </figure>
  )
}
