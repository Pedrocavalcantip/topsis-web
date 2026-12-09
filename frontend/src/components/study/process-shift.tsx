'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Reveal, useInView } from '@/components/reveal'
import { formatNumber } from '@/lib/decision'
import type { ScientificData } from '@/lib/scientific-data'
import { SectionHeading } from './section-heading'

type Mode = 'fifo' | 'topsis'

const ROW_HEIGHT = 44

const MODES: Record<Mode, { label: string; title: string; points: { term: string; text: string }[] }> = {
  fifo: {
    label: 'Ordem de chegada (FIFO)',
    title: 'Priorização por ordem de chegada.',
    points: [
      { term: 'Critério único', text: 'A ordem de solicitação define a sequência de atendimento.' },
      { term: 'Sem ponderação', text: 'Custo, urgência e impacto não influenciam a posição.' },
      { term: 'Limitação estratégica', text: 'Projetos urgentes podem permanecer na fila.' },
    ],
  },
  topsis: {
    label: 'TOPSIS',
    title: 'Priorização por múltiplos critérios.',
    points: [
      { term: '8 critérios', text: 'Cada projeto é avaliado em diferentes dimensões.' },
      { term: 'Pesos explícitos', text: 'Os pesos representam as prioridades institucionais.' },
      { term: 'Transparência', text: 'O ranking pode ser reproduzido e auditado.' },
    ],
  },
}

export function ProcessShift({
  projects,
  published,
}: {
  projects: string[]
  published: ScientificData['published']
}) {
  const [mode, setMode] = useState<Mode>('fifo')
  const [touched, setTouched] = useState(false)
  const { ref, inView } = useInView<HTMLDivElement>('0px 0px -30% 0px')

  useEffect(() => {
    if (!inView || touched || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => setMode('topsis'), 1400)
    return () => window.clearTimeout(timer)
  }, [inView, touched])

  const order = mode === 'fifo' ? projects : published.map((row) => row.project)
  const choose = (next: Mode) => {
    setTouched(true)
    setMode(next)
  }

  return (
    <section
      id="processo"
      aria-labelledby="processo-title"
      className="site-container scroll-mt-20 py-24"
    >
      <SectionHeading
        index="02"
        label="Mudança no processo de decisão"
        id="processo-title"
        title="Da ordem de chegada à ordem de prioridade."
        description="O estudo propõe substituir a fila de solicitações via SIPAC por uma priorização baseada em múltiplos critérios."
      />

      <div ref={ref} className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div className="flex flex-col gap-10">
          <Reveal>
            <div
              role="group"
              aria-label="Lógica de priorização"
              className="relative grid grid-cols-2 rounded-lg bg-muted p-1"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-1 left-1 w-[calc(50%-4px)] glass-morph rounded-md transition-transform duration-350 ease-out-soft"
                style={{ transform: mode === 'topsis' ? 'translateX(100%)' : 'translateX(0)' }}
              />
              {(Object.keys(MODES) as Mode[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mode === key}
                  onClick={() => choose(key)}
                  className={cn(
                    'relative z-10 h-9 rounded-md text-[13px] font-medium transition-colors duration-300 active:scale-[0.98]',
                    mode === key ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {MODES[key].label}
                </button>
              ))}
            </div>
          </Reveal>

          <div key={mode} className="flex animate-page-in flex-col gap-8">
            <h3 className="text-balance text-2xl font-semibold leading-tight tracking-tight">
              {MODES[mode].title}
            </h3>
            <dl className="flex flex-col">
              {MODES[mode].points.map((point, i) => (
                <div
                  key={point.term}
                  className="grid animate-rise grid-cols-[8rem_1fr] gap-4 border-t border-border py-4"
                  style={{ animationDelay: `${80 + i * 70}ms` }}
                >
                  <dt className="text-[13px] font-medium">{point.term}</dt>
                  <dd className="text-[13px] leading-relaxed text-muted-foreground">{point.text}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted-foreground">
              A ordem de chegada é ilustrativa. As variações de posição não representam mudanças históricas comprovadas.
            </p>
          </div>
        </div>

        <Reveal delay={120}>
          <QueueDiagram mode={mode} order={order} projects={projects} published={published} />
        </Reveal>
      </div>
    </section>
  )
}

function QueueDiagram({
  mode,
  order,
  projects,
  published,
}: {
  mode: Mode
  order: string[]
  projects: string[]
  published: ScientificData['published']
}) {
  const reference = new Map(published.map((row) => [row.project, row]))
  const max = published[0].score
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card">
      <figcaption className="flex items-center justify-between border-b border-border px-5 py-4 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {mode === 'fifo' ? 'Fila ilustrativa' : 'Ranking publicado'}
        </span>
        <span className="font-mono">{mode === 'fifo' ? 'posição · chegada' : 'posição · Cᵢ'}</span>
      </figcaption>

      <ol
        className="relative"
        style={{ height: ROW_HEIGHT * projects.length }}
        aria-label={mode === 'fifo' ? 'Fila ilustrativa' : 'Ranking publicado'}
      >
        {order.map((id, position) => {
          const fifoPosition = projects.indexOf(id)
          const row = reference.get(id)!
          const shift = fifoPosition - (row.rank - 1)
          const top = position * ROW_HEIGHT
          const width = mode === 'fifo' ? 1 - fifoPosition / projects.length : row.score / max

          return (
            <li
              key={id}
              className="group absolute inset-x-0 flex items-center gap-4 px-5 transition-[transform] duration-700 ease-out-soft"
              style={{
                height: ROW_HEIGHT,
                transform: `translateY(${top}px)`,
                transitionDelay: `${Math.min(fifoPosition, 14) * 22}ms`,
              }}
            >
              <span className="w-6 font-mono text-[11px] tabular-nums text-muted-foreground">
                {String(position + 1).padStart(2, '0')}
              </span>
              <span
                className={cn(
                  'w-10 text-sm font-semibold tracking-tight transition-colors duration-500',
                  mode === 'topsis' && position < 3 ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {id}
              </span>
              <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn(
                    'absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-700 ease-out-soft',
                    mode === 'topsis' && position < 3
                      ? 'bg-chart-accent group-hover:chart-glow'
                      : 'bg-chart-base group-hover:bg-chart-ink',
                  )}
                  style={{ width: `${Math.max(width, 0.06) * 100}%` }}
                />
              </span>
              <span className="w-16 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                {mode === 'fifo' ? `#${fifoPosition + 1}` : formatNumber(row.score, 5)}
              </span>
              <ShiftBadge shift={shift} visible={mode === 'topsis'} />
            </li>
          )
        })}
      </ol>
    </figure>
  )
}

function ShiftBadge({ shift, visible }: { shift: number; visible: boolean }) {
  const Icon = shift > 0 ? ArrowUp : shift < 0 ? ArrowDown : Minus
  return (
    <span
      className={cn(
        'flex w-10 items-center justify-end gap-0.5 font-mono text-[10px] tabular-nums transition-[opacity,transform] duration-500 ease-out-soft',
        visible ? 'translate-x-0 opacity-100' : 'translate-x-2 opacity-0',
        shift > 0 ? 'text-foreground' : 'text-muted-foreground',
      )}
      aria-label={
        visible
          ? shift === 0
            ? 'Sem mudança'
            : `${shift > 0 ? 'Subiu' : 'Desceu'} ${Math.abs(shift)} posições`
          : undefined
      }
      aria-hidden={!visible}
    >
      <Icon className="size-3" aria-hidden="true" />
      {shift !== 0 && Math.abs(shift)}
    </span>
  )
}
