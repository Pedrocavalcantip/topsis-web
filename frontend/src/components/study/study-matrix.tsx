'use client'

import { useState } from 'react'
import { ufpeUnitLabel } from '@/lib/ufpe-study'
import { cn } from '@/lib/utils'
import type { ScientificData } from '@/lib/scientific-data'

export function StudyMatrix({ data }: { data: ScientificData }) {
  const { original, criteria, published } = data
  const top = new Set(published.slice(0, 3).map((row) => row.project))
  const ranges = criteria.map((_, column) => {
    const values = original.matrix.map((row) => row[column])
    return { min: Math.min(...values), max: Math.max(...values) }
  })
  const [active, setActive] = useState<{ row: number | null; col: number | null }>({ row: null, col: null })
  const focusProject = active.row !== null ? original.alternatives[active.row] : null
  const focusCriterion = active.col !== null ? criteria[active.col] : null

  return (
    <figure className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 md:p-6">
      <figcaption className="flex items-center justify-between gap-4">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold tracking-tight">Matriz de decisão</span>
        </span>
        <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span aria-hidden="true" className="size-2 rounded-[2px] bg-chart-accent" />
          Três primeiros colocados
        </span>
      </figcaption>

      <div
        className="grid grid-cols-[2.25rem_repeat(8,minmax(0,1fr))] gap-1"
        onMouseLeave={() => setActive({ row: null, col: null })}
        role="img"
        aria-label="Mapa da matriz da Tabela 9. A tabela completa está na seção de dados do estudo."
      >
        <span aria-hidden="true" />
        {criteria.map((c, j) => (
          <span
            key={c.id}
            aria-hidden="true"
            className={cn(
              'pb-1 text-center font-mono text-[10px] transition-colors duration-200',
              active.col === j ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {c.id}
          </span>
        ))}
        {original.alternatives.map((project, i) => (
          <MatrixRow
            key={project}
            index={i}
            project={project}
            values={original.matrix[i]}
            ranges={ranges}
            highlighted={top.has(project)}
            active={active}
            onActivate={(col) => setActive({ row: i, col })}
          />
        ))}
      </div>

      <p className="flex min-h-5 items-center justify-between gap-4 border-t border-border pt-4 font-mono text-[11px] text-muted-foreground">
        {focusProject && focusCriterion && active.col !== null ? (
          <>
            <span className="truncate">
              <span className="text-foreground">{focusProject}</span> · {focusCriterion.name}
            </span>
            <span className="tabular-nums text-foreground">
              {original.matrix[active.row!][active.col].toLocaleString('pt-BR')}{' '}
              {ufpeUnitLabel(focusCriterion.id, focusCriterion.unit)}
            </span>
          </>
        ) : (
          <>
            <span className="hidden sm:inline">Passe o cursor sobre a matriz</span>
            <span className="sm:hidden">Toque em uma célula da matriz</span>
          </>
        )}
      </p>
    </figure>
  )
}

function MatrixRow({
  index,
  project,
  highlighted,
  ranges,
  values,
  active,
  onActivate,
}: {
  index: number
  project: string
  values: number[]
  ranges: { min: number; max: number }[]
  highlighted: boolean
  active: { row: number | null; col: number | null }
  onActivate: (col: number) => void
}) {
  const rowActive = active.row === index
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'flex items-center font-mono text-[10px] transition-colors duration-200',
          rowActive || highlighted ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {project}
      </span>
      {values.map((value, j) => {
        const { min, max } = ranges[j]
        const level = max === min ? 0.5 : (value - min) / (max - min)
        const dimmed = active.row !== null && !rowActive && active.col !== j
        return (
          <span
            key={j}
            aria-hidden="true"
            onMouseEnter={() => onActivate(j)}
            onClick={() => onActivate(j)}
            className="relative block aspect-[1.6] animate-rise"
            style={{ animationDelay: `${420 + index * 28 + j * 18}ms` }}
          >
            <span
              className={cn(
                'absolute inset-0 rounded-[3px] transition-[opacity,transform] duration-300 ease-out-soft',
                highlighted ? 'bg-chart-accent' : 'bg-chart-ink',
                rowActive && active.col === j && 'scale-110',
              )}
              style={{ opacity: dimmed ? 0.08 : 0.12 + level * 0.78 }}
            />
          </span>
        )
      })}
    </>
  )
}
