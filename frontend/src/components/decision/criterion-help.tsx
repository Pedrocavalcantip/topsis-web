'use client'

import { useId } from 'react'
import { Info } from 'lucide-react'
import { STUDY_SCALES, ufpeUnitLabel } from '@/lib/ufpe-study'
import { UFPE_SCALE_DETAILS } from './ufpe-scale-details'
import type { Criterion } from '@/lib/decision'

export function CriterionHelp({ criterion, label }: { criterion: Criterion; label?: string }) {
  const id = useId()
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`Consultar ${criterion.name || 'critério'}: unidade, direção e escala`}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
        {label}<Info aria-hidden="true" className="size-3.5 shrink-0" />
      </button>
      <div id={id} popover="auto" className="glass-popover fixed inset-0 m-auto max-h-[75dvh] w-[min(360px,calc(100vw-40px))] overflow-auto rounded-xl border border-border p-5 text-left text-sm font-normal text-foreground shadow-xl backdrop:bg-black/10">
        <div className="flex items-start justify-between gap-3">
          <strong>{criterion.name || 'Critério'}</strong>
          <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Fechar detalhes" className="rounded px-2 hover:bg-muted">×</button>
        </div>
        <p className="mt-3">{criterion.unit ? ufpeUnitLabel(criterion.id, criterion.unit) : 'Sem unidade'} · {criterion.direction === 'maximize' ? 'Maximizar: quanto maior, melhor.' : 'Minimizar: quanto menor, melhor.'}</p>
        {UFPE_SCALE_DETAILS[criterion.id]?.map((section) => <section key={section.title} className="mt-4"><h3 className="text-xs font-semibold">{section.title}</h3><ul className="mt-2 space-y-2 text-xs leading-relaxed">{section.rows.map((row) => <li key={row}>{row}</li>)}</ul></section>)}
        {STUDY_SCALES[criterion.id] && <>
          {!UFPE_SCALE_DETAILS[criterion.id] && <p className="mt-3 leading-relaxed">{STUDY_SCALES[criterion.id]}</p>}
          <a href="https://doi.org/10.1155/2023/1414294" target="_blank" rel="noreferrer" className="mt-4 block text-xs underline">Nascimento, Almeida-Filho e Palha (2023), Tabelas 2–8 e seção 3.2. Descrições traduzidas.</a>
        </>}
      </div>
    </>
  )
}
