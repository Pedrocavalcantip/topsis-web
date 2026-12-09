'use client'

import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { formatNumber as fmt, type Criterion } from '@/lib/decision'
import { columnRanges, radarProfile } from '@/lib/result-views'
import type { TopsisResult } from '@/lib/api'

function shade(index: number) {
  const colors = ['var(--chart-accent)', 'var(--chart-3)', 'var(--chart-2)', 'var(--chart-ink)']
  return colors[index % colors.length]
}

function tone(percent: number) {
  return `color-mix(in oklab, var(--chart-accent) ${percent}%, var(--background))`
}

const precise = (value: number) => fmt(value, 6)

type ChartData = { result: TopsisResult; criteria: Criterion[] }
type Interaction = {
  focus: number | null
  selected: number | null
  highlight: (index: number | null) => void
  select: (index: number) => void
}

export function ChartsTab({ result, criteria }: ChartData) {
  const [selected, setSelected] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const focus = hover ?? selected
  const interaction: Interaction = { focus, selected, highlight: setHover,
    select: (index) => setSelected((previous) => previous === index ? null : index) }
  const alternatives = result.decision.alternatives

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <p className="max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground">
          Selecione uma alternativa para destacá-la nos gráficos.
        </p>
        <div role="group" aria-label="Destacar alternativa" className="flex min-w-0 flex-wrap gap-1.5">
          {alternatives.map((name, i) => (
            <button
              key={name} type="button" aria-pressed={selected === i} onClick={() => interaction.select(i)}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              className={cn(
                'flex h-8 max-w-full items-center gap-2 rounded-full border px-3 text-xs transition-colors duration-200',
                selected === i ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-foreground/30',
              )}
            >
              <span className="size-2 shrink-0 rounded-full ring-1 ring-background" style={{ background: shade(i) }} aria-hidden="true" />
              <span className="truncate">{name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid overflow-hidden rounded-xl border border-border lg:grid-cols-2">
        <Panel title="Heatmap da matriz ponderada" note="A cor varia do menor ao maior valor de cada coluna. Em critérios de custo, menor é preferível." className="lg:border-r">
          <Heatmap result={result} criteria={criteria} interaction={interaction} />
        </Panel>
        <Panel title="Perfil por critério" note="Radar sem pesos. Em cada eixo, 1 é o melhor valor observado. Critérios constantes aparecem no centro." className="border-t lg:border-t-0">
          <Radar result={result} criteria={criteria} interaction={interaction} />
        </Panel>
        <Panel title="Dispersão D⁺ × D⁻" note="Menor D⁺ e maior D⁻ favorecem C*. A diagonal representa C* = 0,5 apenas fora da origem." className="border-t lg:border-r">
          <Scatter result={result} interaction={interaction} />
        </Panel>
        <Panel title="Contribuição dos critérios" note="Cada segmento mostra a fração do quadrado da distância escolhida." className="border-t">
          <Contribution result={result} criteria={criteria} interaction={interaction} />
        </Panel>
      </div>
    </div>
  )
}

function Panel({ title, note, className, children }: { title: string; note: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-6 border-border p-6 md:p-8', className)}>
      <header className="flex flex-col gap-1">
        <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
        <p className="text-xs text-muted-foreground">{note}</p>
      </header>
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
    </section>
  )
}

function Heatmap({ result, criteria, interaction }: ChartData & { interaction: Interaction }) {
  const [cell, setCell] = useState<string | null>(null)
  const { weighted_matrix: matrix, decision: { alternatives } } = result
  const ranges = columnRanges(matrix)

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="max-h-[30rem] overflow-auto" role="region" aria-label="Matriz ponderada" tabIndex={0}>
        <table className="w-full border-separate border-spacing-1.5">
          <thead><tr>
            <th scope="col"><span className="sr-only">Alternativa</span></th>
            {criteria.map((c, j) => (
              <th scope="col" key={c.id} title={c.name} className="min-w-14 text-center text-[11px] font-normal text-muted-foreground">
                C{j + 1}<span className="sr-only"> {c.name}</span>
              </th>
            ))}
          </tr></thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={alternatives[i]}>
                <th scope="row" className="max-w-24 truncate text-left text-sm font-medium" title={alternatives[i]}>{alternatives[i]}</th>
                {row.map((value, j) => {
                  const { min, max } = ranges[j]
                  const t = max === min ? 0 : (value - min) / (max - min)
                  const id = `${i}-${j}`
                  const active = cell === id || interaction.focus === i
                  return (
                    <td key={criteria[j].id} className="p-0">
                      <button
                        type="button" aria-pressed={interaction.selected === i}
                        aria-label={`${alternatives[i]}, ${criteria[j].name}: ${precise(value)}`}
                        title={`${criteria[j].name}: ${precise(value)}`}
                        onMouseEnter={() => { setCell(id); interaction.highlight(i) }}
                        onMouseLeave={() => { setCell(null); interaction.highlight(null) }}
                        onFocus={() => { setCell(id); interaction.highlight(i) }}
                        onBlur={() => { setCell(null); interaction.highlight(null) }}
                        onClick={() => interaction.select(i)}
                        className={cn(
                          'relative flex min-h-9 w-full items-center justify-center rounded-md px-1 font-mono text-[10px] tabular-nums transition-[opacity,transform,box-shadow] duration-300 ease-out-soft',
                          interaction.focus !== null && interaction.focus !== i && 'opacity-30',
                          cell === id && 'chart-glow z-10 scale-105 ring-2 ring-chart-accent ring-offset-2 ring-offset-background',
                          active && 'ring-1 ring-chart-accent',
                          t > 0.55 ? 'text-background' : 'text-foreground',
                        )}
                        style={{ background: max === min ? 'var(--chart-base)' : tone(8 + t * 84) }}
                      >
                        {precise(value)}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3 pl-12 text-[10px] text-muted-foreground">
        <span>menor</span>
        <span className="h-1.5 flex-1 rounded-full" style={{ background: `linear-gradient(to right, ${tone(8)}, var(--chart-accent))` }} />
        <span>maior</span>
      </div>
    </div>
  )
}

function svgInteraction(i: number, label: string, interaction: Interaction) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': interaction.selected === i,
    onMouseEnter: () => interaction.highlight(i),
    onMouseLeave: () => interaction.highlight(null),
    onFocus: () => interaction.highlight(i),
    onBlur: () => interaction.highlight(null),
    onClick: () => interaction.select(i),
    onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      interaction.select(i)
    },
  }
}

function drawOrder(length: number, focus: number | null) {
  const order = Array.from({ length }, (_, i) => length - 1 - i)
  return focus === null ? order : [...order.filter((i) => i !== focus), focus]
}

function Radar({ result, criteria, interaction }: ChartData & { interaction: Interaction }) {
  const profiles = radarProfile(result)
  const { alternatives } = result.decision
  const center = 140
  const point = (j: number, value: number) => {
    const angle = (Math.PI * 2 * j) / criteria.length - Math.PI / 2
    return [center + Math.cos(angle) * 100 * value, center + Math.sin(angle) * 100 * value] as const
  }
  const { focus } = interaction
  return (
    <svg viewBox="0 0 280 280" className="mx-auto w-full max-w-md" role="group" aria-label="Gráfico radar do desempenho por critério">
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        criteria.length < 3
          ? <circle key={ring} cx={center} cy={center} r={100 * ring} fill="none" stroke="var(--border)" />
          : <polygon key={ring} points={criteria.map((_, j) => point(j, ring).join(',')).join(' ')} fill="none" stroke="var(--border)" />
      ))}
      {criteria.map((crit, j) => {
        const [x, y] = point(j, 1)
        const [lx, ly] = point(j, 1.2)
        return (
          <g key={crit.id}>
            <title>{crit.name}</title>
            <line x1={center} y1={center} x2={x} y2={y} stroke="var(--border)" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground text-[10px]">C{j + 1}</text>
          </g>
        )
      })}
      {drawOrder(profiles.length, focus).map((i) => {
        const points = profiles[i].map((value, j) => point(j, value))
        const label = `${alternatives[i]} · ${profiles[i].map((value, j) => `C${j + 1} ${fmt(value, 2)}`).join(' · ')}`
        return (
          <g key={i} {...svgInteraction(i, label, interaction)}
            className={cn('cursor-pointer transition-opacity duration-300 ease-out-soft', focus === i && 'chart-glow')}
            style={{ opacity: focus !== null && focus !== i ? 0.16 : 1 }}>
            <title>{label}</title>
            <polygon points={points.map((p) => p.join(',')).join(' ')}
              fill={shade(i)} fillOpacity={focus === i ? 0.26 : 0.09}
              stroke={shade(i)} strokeWidth={focus === i ? 2.5 : 1.5}
              strokeDasharray={i % 3 === 2 ? '4 3' : undefined} strokeLinejoin="round"
              className="transition-[fill-opacity,stroke-width] duration-300 ease-out-soft"
            />
            {points.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={focus === i || criteria.length < 3 ? 3 : 1.5} fill={shade(i)} />)}
          </g>
        )
      })}
    </svg>
  )
}

function Scatter({ result, interaction }: { result: TopsisResult; interaction: Interaction }) {
  const { alternatives } = result.decision
  const max = result.distances_positive.reduce((largest, value, i) => Math.max(largest, value, result.distances_negative[i]), 0)
  const x = (fraction: number) => 56 + fraction * 198
  const y = (fraction: number) => 224 - fraction * 198
  const { focus } = interaction

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
    <svg viewBox="0 0 280 260" className="mx-auto w-full max-w-md" role="group" aria-label="Dispersão entre distância ao ideal e ao anti-ideal">
      {(max ? [0, 0.25, 0.5, 0.75, 1] : [0]).map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} x2={x(tick)} y1={y(1)} y2={y(0)} stroke="var(--border)" strokeDasharray="2 4" />
          <line x1={x(0)} x2={x(1)} y1={y(tick)} y2={y(tick)} stroke="var(--border)" strokeDasharray="2 4" />
          <text x={x(tick)} y={241} textAnchor="middle" className="fill-muted-foreground font-mono text-[8px]">{precise(tick * max)}</text>
          <text x={48} y={y(tick)} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground font-mono text-[8px]">{precise(tick * max)}</text>
        </g>
      ))}
      {max > 0 && (
        <>
          <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} stroke="var(--chart-ink)" strokeDasharray="4 4" strokeOpacity={0.5} />
          <text x={x(1)} y={16} textAnchor="end" className="fill-muted-foreground text-[9px]">C* = 0,5</text>
        </>
      )}
      <text x={x(1)} y={256} textAnchor="end" className="fill-muted-foreground text-[10px]">D⁺ →</text>
      <text x={8} y={16} className="fill-muted-foreground text-[10px]">D⁻ ↑</text>
      {drawOrder(alternatives.length, focus).map((i) => {
        const plus = result.distances_positive[i]
        const minus = result.distances_negative[i]
        const cx = x(max ? plus / max : 0)
        const cy = y(max ? minus / max : 0)
        const active = focus === i
        const label = `${alternatives[i]} · D⁺ ${precise(plus)} · D⁻ ${precise(minus)}`
        return (
          <g key={i} {...svgInteraction(i, label, interaction)} className={cn(
            'cursor-pointer transition-opacity duration-300', focus !== null && !active && 'opacity-25',
          )}>
            <title>{label}</title>
            <circle cx={cx} cy={cy} r={active ? 16 : 0} fill={shade(i)} fillOpacity={0.14} stroke={shade(i)}
              strokeOpacity={0.35} className="transition-all duration-300 ease-out-soft" />
            <circle cx={cx} cy={cy} r={active ? 7.5 : 6} fill={shade(i)} stroke="var(--background)" strokeWidth={2}
              className={cn('transition-[r,filter] duration-300 ease-out-soft', active && 'chart-glow')} />

          </g>
        )
      })}
    </svg>
    <p role="status" className="min-h-10 break-words text-center text-xs text-muted-foreground">
      {focus === null ? 'Passe sobre um ponto ou selecione uma alternativa para ver o nome e as distâncias.'
        : `${alternatives[focus]} · D⁺ ${precise(result.distances_positive[focus])} · D⁻ ${precise(result.distances_negative[focus])}`}
    </p>
    </div>
  )
}

function Contribution({ result, criteria, interaction }: ChartData & { interaction: Interaction }) {
  const [metric, setMetric] = useState<'positive' | 'negative'>('positive')
  const [criterion, setCriterion] = useState<number | null>(null)
  const values = metric === 'positive' ? result.positive_squared_contributions : result.negative_squared_contributions
  const proportions = metric === 'positive' ? result.positive_relative_contributions : result.negative_relative_contributions
  const tones = criteria.map((_, i) => criteria.length < 2 ? 92 : 92 - i / (criteria.length - 1) * 74)

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div role="group" aria-label="Distância para contribuição" className="flex self-start rounded-lg bg-muted p-1">
        {(['positive', 'negative'] as const).map((direction) => (
          <button type="button" key={direction} aria-pressed={metric === direction} onClick={() => setMetric(direction)}
            className={cn('h-8 rounded-md px-3 text-xs transition-colors', metric === direction ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
            {direction === 'positive' ? 'D⁺ · ideal' : 'D⁻ · anti-ideal'}
          </button>
        ))}
      </div>
      <div className="flex max-h-[27rem] flex-col gap-4 overflow-auto">
        {values.map((row, i) => {
          const parts = proportions[i]
          const term = (j: number) => row[j] === 0 && parts && parts[j] > 0
            ? 'abaixo da precisão float64; proporção calculada com reescalonamento' : precise(row[j])
          const name = result.decision.alternatives[i]
          const active = interaction.focus === i
          return (
            <div key={name} className={cn('flex flex-col gap-2 transition-opacity duration-300',
              interaction.focus !== null && !active && 'opacity-30')}>
              <button type="button" aria-pressed={interaction.selected === i} onClick={() => interaction.select(i)}
                onMouseEnter={() => interaction.highlight(i)} onMouseLeave={() => interaction.highlight(null)}
                onFocus={() => interaction.highlight(i)} onBlur={() => interaction.highlight(null)}
                className="self-start break-all text-left text-sm font-medium">
                {name}
              </button>
              {parts ? (
                <div className={cn('flex h-7 overflow-hidden rounded-md', active && 'chart-glow ring-1 ring-chart-accent')}>
                  {parts.map((part, j) => part > 0 && (
                    <button key={criteria[j].id} type="button" aria-pressed={interaction.selected === i}
                      aria-label={`${name}, ${criteria[j].name}: ${fmt(part * 100, 2)}%, termo ${term(j)}`}
                      title={`${criteria[j].name}: ${fmt(part * 100, 2)}% · ${term(j)}`}
                      onClick={() => interaction.select(i)}
                      onMouseEnter={() => { interaction.highlight(i); setCriterion(j) }}
                      onMouseLeave={() => { interaction.highlight(null); setCriterion(null) }}
                      onFocus={() => { interaction.highlight(i); setCriterion(j) }}
                      onBlur={() => { interaction.highlight(null); setCriterion(null) }}
                      className={cn('flex min-w-0 items-center justify-center overflow-hidden font-mono text-[10px] transition-opacity duration-300 focus-visible:outline-offset-[-2px]',
                        tones[j] > 55 ? 'text-background' : 'text-foreground', criterion != null && criterion !== j && 'opacity-30')}
                      style={{ flex: `${part} 1 0`, background: tone(tones[j]) }}>
                      {Math.round(part * 100) >= 10 && `${Math.round(part * 100)}%`}
                    </button>
                  ))}
                </div>
              ) : <p className="text-xs text-muted-foreground">Distância zero · sem proporções.</p>}
            </div>
          )
        })}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
        {criteria.map((c, j) => (
          <li key={c.id} className="flex items-center gap-2 text-xs text-muted-foreground" title={c.name}>
            <span className="size-2.5 rounded-sm" style={{ background: tone(tones[j]) }} />
            <span className="break-words">C{j + 1} · {c.name}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
