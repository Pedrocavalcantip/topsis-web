'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { requestPdf, type TopsisResult } from '@/lib/api'
import { downloadFile, resultsCsv } from '@/lib/csv'
import { WEIGHT_METHODS, type DecisionDraft } from '@/lib/decision'
import { ufpeUnitLabel } from '@/lib/ufpe-study'
import { Notice } from '@/components/ui'
import { buttonPrimary, buttonSecondary } from '@/components/decision/ui'

const SECTIONS = [
  { id: 'ranking', label: 'Ranking e coeficientes', note: 'Sempre incluídos em CSV e PDF' },
  { id: 'matrizes', label: 'Matrizes intermediárias', note: 'Normalizada, ponderada e ideais no PDF. A original sempre integra o PDF' },
  { id: 'pesos', label: 'Critérios e pesos', note: 'Incluir no CSV. Sempre presentes no PDF' },
  { id: 'graficos', label: 'Gráfico de coeficientes', note: 'Somente no PDF' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']
type Status = 'idle' | 'working' | 'done'

export function ExportTab({ result, draft }: { result: TopsisResult; draft: DecisionDraft }) {
  const [selected, setSelected] = useState<Set<SectionId>>(new Set(['ranking', 'matrizes', 'pesos', 'graficos']))
  const [status, setStatus] = useState<Record<'csv' | 'pdf', Status>>({ csv: 'idle', pdf: 'idle' })
  const [error, setError] = useState('')
  const criteria = useMemo(() => draft.criteria.map((c) => ({ ...c, unit: ufpeUnitLabel(c.id, c.unit) })), [draft.criteria])
  const chart = result.status === 'ok' && selected.has('graficos')
  const intermediate = selected.has('matrizes')
  const payload = useMemo(() => ({
    decision: result.decision,
    names: criteria.map(({ name }) => name),
    units: criteria.map(({ unit }) => unit),
    weight_method: WEIGHT_METHODS[draft.weightMode],
    intermediate,
    chart,
  }), [result.decision, criteria, draft.weightMode, intermediate, chart])
  const toggle = (id: SectionId) =>
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  async function run(kind: 'csv' | 'pdf') {
    setError('')
    setStatus((previous) => ({ ...previous, [kind]: 'working' }))
    try {
      if (kind === 'csv') {
        const blob = new Blob([resultsCsv(result, criteria, selected)], { type: 'text/csv;charset=utf-8' })
        downloadFile(blob, 'topsis-resultado.csv')
      } else {
        const blob = await requestPdf(payload)
        downloadFile(blob, 'topsis-relatorio.pdf')
      }
      setStatus((previous) => ({ ...previous, [kind]: 'done' }))
    } catch (failure) {
      setStatus((previous) => ({ ...previous, [kind]: 'idle' }))
      setError(failure instanceof Error ? failure.message : 'Não foi possível exportar a decisão.')
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section aria-labelledby="export-title" className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h2 id="export-title" className="text-xl font-semibold tracking-tight">
            Conteúdo do arquivo
          </h2>
          <p className="text-sm text-muted-foreground">Escolha o que entra na exportação.</p>
        </header>

        <ul className="grid gap-x-8 sm:grid-cols-2">
          {SECTIONS.map((s) => {
            const unavailable = s.id === 'graficos' && result.status !== 'ok'
            const checked = !unavailable && selected.has(s.id)
            const fixed = s.id === 'ranking'
            return (
              <li key={s.id} className="border-b border-border">
                <label className={cn('group flex items-center gap-4 py-4', !fixed && !unavailable && 'cursor-pointer')}>
                  <input type="checkbox" className="peer sr-only" checked={checked} disabled={fixed || unavailable} onChange={() => toggle(s.id)} />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-md border transition-[background-color,border-color] duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50',
                      checked ? 'border-foreground bg-foreground text-background' : 'border-border group-hover:border-foreground/40',
                    )}
                  >
                    <Check className={cn('size-3 transition-transform duration-200', checked ? 'scale-100' : 'scale-0')} />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-medium">{s.label}</span>
                    <span className="text-xs text-muted-foreground">{unavailable ? 'Coeficientes indefinidos' : s.note}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>

      </section>

      <section aria-label="Exportar arquivos" className="flex min-w-0 flex-col gap-6 lg:border-l lg:border-border lg:pl-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <ExportAction
            icon={<FileSpreadsheet className="size-4" />}
            title="Exportar CSV"
            note="Separador ponto e vírgula · UTF-8"
            status={status.csv}
            onClick={() => run('csv')}
          />
          <ExportAction
            icon={<FileText className="size-4" />}
            title="Exportar PDF"
            note="Relatório com cálculo explicado"
            status={status.pdf}
            onClick={() => run('pdf')}
            primary
          />
        </div>

        {error && <Notice error>{error}</Notice>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">Precisa ajustar algum valor?</p>
          <Link href="/decisao" className={buttonSecondary}>
            <ArrowLeft className="size-3.5" />
            Voltar e editar decisão
          </Link>
        </div>
      </section>

    </div>
  )
}

function ExportAction({
  icon,
  title,
  note,
  status,
  onClick,
  primary,
}: {
  icon: React.ReactNode
  title: string
  note: string
  status: Status
  onClick: () => void
  primary?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={status === 'working'}
      className={cn(
        primary ? buttonPrimary : buttonSecondary,
        'h-auto min-w-0 flex-col items-start gap-3 rounded-xl p-5 text-left',
      )}
    >
      <span className="flex w-full items-center justify-between">
        {icon}
        <span aria-live="polite" className="text-[11px] font-normal opacity-80">
          {status === 'working' && <Loader2 className="size-3.5 animate-spin" aria-label="Gerando" />}
          {status === 'done' && (
            <span className="inline-flex animate-page-in items-center gap-1">
              <Check className="size-3.5" /> Pronto
            </span>
          )}
        </span>
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs font-normal opacity-70">{note}</span>
      </span>
    </button>
  )
}
