'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Minus, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { calculateDecision, simulateDecision, type RankingEntry, type SimulationResult, type TopsisResult } from '@/lib/api'
import { formatNumber as fmt, type Criterion } from '@/lib/decision'
import { TypeTag, buttonGhost, buttonPrimary } from '@/components/decision/ui'
import { Loading, Notice, Retry } from '@/components/ui'

const score = (value: number | null) => value == null ? 'Indefinido' : fmt(value)
const shade = (index: number, length: number) =>
  `color-mix(in oklab, var(--chart-accent) ${92 - index / Math.max(1, length - 1) * 74}%, var(--background))`

export function SensitivityTab({ result, criteria }: { result: TopsisResult; criteria: Criterion[] }) {
  const base = result.decision.weights
  const originalRaw = base.map((weight) => weight * 100)
  const [raw, setRaw] = useState(originalRaw)
  const [attempt, setAttempt] = useState(0)
  const [response, setResponse] = useState<{ key: string; result?: TopsisResult; error?: string } | null>(null)
  const isBase = raw.every((value, i) => Object.is(value, originalRaw[i]))
  const total = raw.reduce((sum, weight) => sum + weight, 0)
  const weights = useMemo(() => isBase ? base : total > 0 ? raw.map((weight) => weight / total) : null, [base, isBase, raw, total])
  const key = `${weights?.join(',') ?? ''}:${attempt}`
  const current = response?.key === key ? response : null
  const recalculated = isBase ? result : current?.result
  const original = new Map(result.ranking.map((entry) => [entry.alternative, entry]))
  const comparable = result.status === 'ok' && recalculated?.status === 'ok'
  const changed = comparable && recalculated.ranking.some((entry) => entry.rank !== original.get(entry.alternative)!.rank)

  useEffect(() => {
    if (isBase || !weights) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      calculateDecision({ ...result.decision, weights }, controller.signal)
        .then((value) => {
          if (!controller.signal.aborted) setResponse({ key, result: value })
        })
        .catch((failure: unknown) => {
          if (!controller.signal.aborted) setResponse({
            key, error: failure instanceof Error ? failure.message : 'Não foi possível recalcular o cenário.',
          })
        })
    }, 220)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [isBase, key, result, weights])

  const hasBothDirections = new Set(result.decision.directions).size === 2
  const presets = [
    { label: 'Original', weights: originalRaw },
    ...(hasBothDirections ? [
      { label: 'Priorizar custo', weights: result.decision.directions.map((d) => d === 'minimize' ? 70 : 10) },
      { label: 'Priorizar benefícios', weights: result.decision.directions.map((d) => d === 'maximize' ? 70 : 10) },
    ] : []),
    { label: 'Pesos iguais', weights: base.map(() => 100 / base.length) },
  ]

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <section aria-labelledby="weights-title" className="flex min-w-0 flex-col gap-8 lg:col-span-5">
        <header className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="weights-title" className="text-xl font-semibold tracking-tight">Ajuste os pesos</h2>
            <p className="text-sm text-muted-foreground">Os controles definem valores relativos, normalizados para somar 100%.</p>
          </div>
          <button type="button" className={buttonGhost} onClick={() => setRaw(originalRaw)} disabled={isBase}>
            <RotateCcw className="size-3.5" />
            Restaurar
          </button>
        </header>

        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const active = preset.weights.every((value, i) => Object.is(value, raw[i]))
            return (
              <button key={preset.label} type="button" aria-pressed={active} onClick={() => setRaw(preset.weights)}
                className={cn('h-8 rounded-full border px-3 text-xs transition-colors duration-200 active:scale-[0.98]',
                  active ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-foreground/30')}>
                {preset.label}
              </button>
            )
          })}
        </div>

        <ul className="flex flex-col">
          {criteria.map((criterion, j) => {
            const pct = weights ? weights[j] * 100 : null
            const delta = pct == null ? 0 : pct - originalRaw[j]
            return (
              <li key={criterion.id} className="flex flex-col gap-3 border-t border-border py-5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={`sensitivity-${j}`} className="flex flex-wrap items-center gap-2 break-all text-sm font-medium">
                    {criterion.name}
                    <TypeTag type={criterion.direction === 'maximize' ? 'max' : 'min'} />
                  </label>
                  <span className="flex shrink-0 items-baseline gap-2">
                    {Math.abs(delta) >= 0.05 && (
                      <span className="animate-page-in font-mono text-[11px] text-muted-foreground">
                        {delta > 0 ? '+' : ''}{fmt(delta, 1)} p.p.
                      </span>
                    )}
                    <span className="w-14 text-right font-mono text-sm tabular-nums">{pct == null ? '—' : `${fmt(pct, 1)}%`}</span>
                  </span>
                </div>
                <input id={`sensitivity-${j}`} type="range" min={0} max={100} step="any" value={raw[j]}
                  onChange={(event) => {
                    const value = event.currentTarget.valueAsNumber
                    setRaw((previous) => previous.map((old, i) => i === j ? value : old))
                  }}
                  aria-valuetext={`${fmt(raw[j], 2)} relativo · ${pct == null ? 'indefinido' : `${fmt(pct, 2)}% normalizado`}`}
                  className="range w-full" style={{ '--fill': `${raw[j]}%` } as React.CSSProperties} />
              </li>
            )
          })}
        </ul>
        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
          {weights?.map((weight, j) => (
            <span key={criteria[j].id} className="transition-[flex-grow] duration-500 ease-out-soft"
              style={{ flexGrow: weight, flexBasis: 0, background: shade(j, weights.length) }} />
          ))}
        </div>
      </section>

      <section aria-labelledby="compare-title" className="flex min-w-0 flex-col gap-8 lg:col-span-7">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 id="compare-title" className="text-xl font-semibold tracking-tight">Original × recalculado</h2>
            <p className="text-sm text-muted-foreground">Compare a posição e o coeficiente de cada alternativa.</p>
          </div>
          {comparable && (
            <span aria-live="polite" className={cn('inline-flex h-7 shrink-0 items-center rounded-full px-3 text-xs',
              changed ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground')}>
              {changed ? 'Ranking alterado' : 'Ranking estável'}
            </span>
          )}
        </header>

        {!weights ? <Notice error>Mantenha ao menos um peso positivo.</Notice> :
          current?.error && !isBase ? (
            <div className="space-y-3"><Notice error>{current.error}</Notice><Retry onClick={() => setAttempt(attempt + 1)} /></div>
          ) : !recalculated ? <Loading>Recalculando ranking…</Loading> : null}
        {comparable && <SlopeChart original={result.ranking} recalculated={recalculated.ranking} />}
        {recalculated && !comparable && (
          <Notice>Os ideais coincidem em pelo menos um cenário. Nesse cenário, a posição compartilhada é somente uma convenção.</Notice>
        )}

        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Comparação dos rankings">
          <table className="w-full min-w-[400px] text-sm">
            <thead>
              <tr className="border-b border-foreground text-left text-xs text-muted-foreground">
                <th scope="col" className="pb-3 font-normal">Alternativa</th>
                <th scope="col" className="pb-3 text-right font-normal">C* original</th>
                <th scope="col" className="pb-3 text-right font-normal">C* recalculado</th>
                <th scope="col" className="pb-3 text-right font-normal">Posição original → nova</th>
              </tr>
            </thead>
            <tbody>
              {(recalculated?.ranking ?? result.ranking).map((entry) => {
                const before = original.get(entry.alternative)!
                const move = comparable ? before.rank - entry.rank : 0
                return (
                  <tr key={entry.alternative} className="border-b border-border">
                    <th scope="row" className="max-w-44 break-words py-4 text-left font-medium">{entry.alternative}</th>
                    <td className="py-4 text-right font-mono tabular-nums text-muted-foreground">{score(before.score)}</td>
                    <td className="py-4 text-right font-mono tabular-nums">{recalculated ? score(entry.score) : '—'}</td>
                    <td className="py-4 text-right">
                      <span className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px]',
                        move !== 0 ? 'border border-border text-foreground' : 'text-muted-foreground')}>
                        {comparable && (move > 0 ? <ArrowUp className="size-3" /> : move < 0 ? <ArrowDown className="size-3" /> : <Minus className="size-3" />)}
                        {before.rank}º → {recalculated ? `${entry.rank}º` : '—'}
                        {move !== 0 && ` (${move > 0 ? '+' : ''}${move})`}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      <Simulation decision={result.decision} criteria={criteria} />
    </div>
  )
}

function SlopeChart({ original, recalculated }: { original: RankingEntry[]; recalculated: RankingEntry[] }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const focus = hover ?? selected
  const rowHeight = 48
  const height = rowHeight * original.length
  const center = (rank: number) => (rank - 0.5) * rowHeight

  // Shared ranks occupy the same band. Offset labels within the band to distinguish members.
  const coordinates = (ranking: RankingEntry[]) => {
    const groups = new Map<number, RankingEntry[]>()
    for (const entry of ranking) {
      const group = groups.get(entry.rank)
      if (group) group.push(entry)
      else groups.set(entry.rank, [entry])
    }
    const positions = new Map<string, number>()
    for (const [rank, group] of groups) {
      group.forEach(({ alternative }, i) => positions.set(alternative, group.length === 1
        ? center(rank) : center(rank) + i * Math.min(22, rowHeight * (group.length - 1) / group.length)))
    }
    return positions
  }
  const left = coordinates(original)
  const right = coordinates(recalculated)
  const label = (name: string) => name.length > 14 ? `${name.slice(0, 13)}…` : name
  const ranks = new Map(recalculated.map((entry) => [entry.alternative, entry.rank]))

  return (
    <div className="rounded-xl border border-border bg-subtle p-5 md:p-6">
      <div className="mb-4 flex justify-between text-xs text-muted-foreground"><span>Original</span><span>Recalculado</span></div>
      <div className="max-h-[28rem] overflow-auto" role="region" aria-label="Gráfico de mudanças de posição" tabIndex={0}>
        <svg viewBox={`0 0 400 ${height}`} className="mx-auto w-full max-w-[400px]" role="group" aria-label="Posições por alternativa">
          {[...new Set([...original, ...recalculated].map(({ rank }) => rank))].map((rank) => (
            <text key={rank} x={200} y={center(rank)} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground/50 font-mono text-[10px]">{rank}º</text>
          ))}
          {original.map(({ alternative, rank }, i) => {
            const y1 = left.get(alternative)!
            const y2 = right.get(alternative)!
            const moved = rank !== ranks.get(alternative)
            const color = moved || focus === alternative ? shade(i, original.length) : 'var(--chart-ink)'
            const description = `${alternative}: ${rank}º → ${ranks.get(alternative)}º`
            const toggle = () => setSelected(selected === alternative ? null : alternative)
            return (
              <g key={alternative} role="button" tabIndex={0} aria-pressed={selected === alternative} aria-label={description}
                onMouseEnter={() => setHover(alternative)} onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(alternative)} onBlur={() => setHover(null)} onClick={toggle}
                onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); toggle() } }}
                className={cn('cursor-pointer transition-opacity duration-300', focus && focus !== alternative && 'opacity-30')}>
                <title>{description}</title>
                <path d={`M 107 ${y1} C 200 ${y1}, 200 ${y2}, 293 ${y2}`} fill="none" stroke={color}
                  strokeWidth={moved || focus === alternative ? 2.5 : 1.25} strokeDasharray={moved ? undefined : '3 4'}
                  className={cn('transition-all duration-500 ease-out-soft', focus === alternative && 'chart-glow')} />
                <circle cx={95} cy={y1} r={5} fill={color} />
                <text x={83} y={y1} textAnchor="end" dominantBaseline="middle" className="fill-foreground text-[10px] font-medium">{label(alternative)}</text>
                <g className="transition-transform duration-500 ease-out-soft" style={{ transform: `translateY(${y2}px)` }}>
                  <circle cx={305} cy={0} r={5} fill={color} />
                  <text x={317} y={0} dominantBaseline="middle" className="fill-foreground text-[10px] font-medium">{label(alternative)}</text>
                </g>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

function Simulation({ decision, criteria }: { decision: TopsisResult['decision']; criteria: Criterion[] }) {
  const [settings, setSettings] = useState({ count: '100', seed: '42', variation: '20' })
  const [data, setData] = useState<SimulationResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fields = [
    { key: 'count', label: 'Cenários', min: 1, max: 500, step: 1 },
    { key: 'seed', label: 'Semente', min: 0, max: 4294967295, step: 1 },
    { key: 'variation', label: 'Variação (%)', min: 0, max: 100, step: 'any' },
  ] as const

  async function run() {
    setBusy(true)
    setError('')
    setData(null)
    try {
      setData(await simulateDecision(decision, {
        count: Number(settings.count), seed: Number(settings.seed), variation: Number(settings.variation) / 100,
      }))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível simular os cenários.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="simulation-title" className="flex min-w-0 flex-col gap-5 border-t border-border pt-8 lg:col-span-12">
      <header className="space-y-1">
        <h2 id="simulation-title" className="text-xl font-semibold tracking-tight">Simulação de cenários</h2>
        <p className="text-sm text-muted-foreground">Perturba os pesos originais com fatores uniformes, preserva pesos zero e normaliza cada cenário.</p>
      </header>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); void run() }}>
        {fields.map(({ key, label, min, max, step }) => (
          <label key={key} className="flex flex-col gap-1 text-xs text-muted-foreground">
            {label}
            <input required type="number" min={min} max={max} step={step} value={settings[key]} disabled={busy}
              onChange={(event) => {
                const value = event.currentTarget.value
                setSettings((previous) => ({ ...previous, [key]: value }))
              }}
              className="h-10 w-32 rounded-lg border border-border px-3 font-mono text-sm text-foreground" />
          </label>
        ))}
        <button type="submit" className={buttonPrimary} disabled={busy}>{busy ? 'Simulando…' : 'Simular cenários'}</button>
      </form>
      {error && <Notice error>{error}</Notice>}
      {data && (
        <div className="space-y-4">
          <p role="status" className="text-xs text-muted-foreground">
            {data.count} cenários · semente {data.seed} · variação ±{fmt(data.variation * 100, 2)}% · {data.indistinguishable} sem diferenciação.
          </p>
          <p className="text-xs text-muted-foreground">Empates contam na posição compartilhada. Cenários sem diferenciação são contabilizados à parte.</p>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-foreground text-xs text-muted-foreground">
              <tr><th scope="col" className="py-3 font-normal">Alternativa</th><th scope="col" className="py-3 font-normal">Frequência por posição</th></tr>
            </thead>
            <tbody>
              {data.frequencies.map(({ alternative, positions }) => (
                <tr key={alternative} className="border-b border-border">
                  <th scope="row" className="max-w-48 break-words py-3 pr-4 font-medium">{alternative}</th>
                  <td className="py-3 font-mono text-xs">
                    {Object.entries(positions).map(([rank, count]) => `${rank}º: ${count}/${data.count}`).join(' · ') || 'Sem posição definida'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <details className="rounded-lg border border-border px-4 py-3 text-sm">
            <summary className="cursor-pointer">Pesos dos cenários</summary>
            <div className="max-h-64 overflow-auto" role="region" aria-label="Distribuição por cenário" tabIndex={0}>
              <table className="w-full text-right text-xs">
                <thead><tr><th scope="col" className="px-2 py-3">Cenário</th>
                  {criteria.map((criterion) => <th scope="col" key={criterion.id} className="px-2 py-3">{criterion.name}</th>)}
                </tr></thead>
                <tbody>{data.weights.map((row, i) => (
                  <tr key={i} className="border-t border-border font-mono"><th scope="row" className="px-2 py-2">{i + 1}</th>
                    {row.map((weight, j) => <td key={criteria[j].id} className="px-2 py-2">{fmt(weight * 100, 4)}%</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </section>
  )
}
