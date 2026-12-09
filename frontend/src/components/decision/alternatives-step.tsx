'use client'

import { useRef, useState } from 'react'
import { Download, Plus, Upload, X } from 'lucide-react'
import { csvTemplate, downloadFile } from '@/lib/csv'
import { CriterionHelp } from './criterion-help'
import { cn } from '@/lib/utils'
import { formatValue, parseNumber, type Alternative, type Criterion, type FieldErrors } from '@/lib/decision'
import { FieldError, fieldProps } from '@/components/ui'
import { buttonPrimary, buttonSecondary, StepHeading } from './ui'

type Cell = { row: number; col: number } | null

export function AlternativesStep({
  criteria,
  alternatives,
  onChange,
  onImport,
  importing,
  errors,
}: {
  criteria: Criterion[]
  alternatives: Alternative[]
  onChange: (alternatives: Alternative[]) => void
  onImport: (file: File) => void
  importing: boolean
  errors: FieldErrors
}) {
  const [hover, setHover] = useState<Cell>(null)
  const [focus, setFocus] = useState<Cell>(null)
  const [focusNameId, setFocusNameId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)

  const active = focus ?? hover
  const total = criteria.length * alternatives.length
  const filled = alternatives.reduce(
    (sum, alternative) => sum + alternative.values.filter((value) => parseNumber(value) !== null).length,
    0,
  )

  const stats = criteria.map((_, column) =>
    alternatives.reduce<{ min: number; max: number } | null>((range, alternative) => {
      const value = parseNumber(alternative.values[column])
      if (value === null) return range
      return range
        ? { min: Math.min(range.min, value), max: Math.max(range.max, value) }
        : { min: value, max: value }
    }, null),
  )

  const setValue = (altId: string, column: number, value: string) =>
    onChange(
      alternatives.map((alternative) =>
        alternative.id === altId
          ? {
              ...alternative,
              values: alternative.values.map((cell, index) => (index === column ? value : cell)),
            }
          : alternative,
      ),
    )

  const rename = (altId: string, name: string) =>
    onChange(alternatives.map((a) => (a.id === altId ? { ...a, name } : a)))

  const add = () => {
    const alternative: Alternative = { id: crypto.randomUUID(), name: '', values: criteria.map(() => '') }
    onChange([...alternatives, alternative])
    setFocusNameId(alternative.id)
  }

  const remove = (altId: string) => onChange(alternatives.filter((a) => a.id !== altId))

  const moveFocus = (row: number, col: number) => {
    const target = tableRef.current?.querySelector<HTMLInputElement>(`[data-cell="${row}-${col}"]`)
    target?.focus()
    target?.select()
  }

  return (
    <div className="flex flex-col gap-8">
      <StepHeading
        index="Etapa 02"
        title="Avalie as alternativas."
        description="Informe o desempenho de cada alternativa nos critérios definidos."
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          tabIndex={-1}
          aria-label="Arquivo CSV"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) onImport(file)
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} className={buttonSecondary}>
          <Upload className="size-3.5" />
          {importing ? 'Validando CSV…' : 'Importar CSV'}
        </button>
        <button type="button" onClick={() =>
          downloadFile(new Blob([csvTemplate(criteria, alternatives)], { type: 'text/csv;charset=utf-8' }), 'topsis-modelo.csv')
        } className={buttonSecondary}>
          <Download className="size-3.5" />
          Baixar modelo
        </button>
        <button type="button" onClick={add} className={buttonPrimary}>
          <Plus className="size-3.5" />
          Adicionar alternativa
        </button>
      </StepHeading>

      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
        <span className="font-mono">
          {alternatives.length} alternativas × {criteria.length} critérios
        </span>
        <details className="max-w-sm rounded-md border border-border px-3 py-2">
          <summary className="cursor-pointer text-foreground">Ajuda para preencher e importar</summary>
          <p className="mt-2 leading-relaxed">Use vírgula ou ponto decimal, sem separador de milhar. Enter e setas movem entre células; Tab percorre os campos. Importar CSV substitui a matriz atual. Consulte os detalhes de cada critério no cabeçalho.</p>
        </details>
        <div className="flex items-center gap-3">
          <span>Preenchimento</span>
          <div className="h-1 w-32 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className="h-full bg-foreground transition-[width] duration-500 ease-out-soft"
              style={{ width: `${total ? (filled / total) * 100 : 0}%` }}
            />
          </div>
          <span className="font-mono tabular-nums text-foreground">
            {filled}/{total}
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <div
          className="overflow-x-auto rounded-xl border border-border"
          tabIndex={0}
          role="region"
          aria-label="Matriz de decisão"
        >
          <table
            ref={tableRef}
            style={{ minWidth: 180 + criteria.length * 120 + 40 }}
            className="w-full table-fixed border-separate border-spacing-0 text-sm"
            onMouseLeave={() => setHover(null)}
          >
            <caption className="sr-only">Matriz de decisão</caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky top-0 z-30 w-[150px] sm:left-0 sm:w-[180px] border-b border-r border-border bg-subtle px-4 py-3 text-left text-xs font-normal text-muted-foreground"
                >
                  Alternativa
                </th>
                {criteria.map((c, col) => (
                  <th
                    key={c.id}
                    scope="col"
                    className={cn(
                      'sticky top-0 z-20 min-w-[120px] border-b border-border bg-subtle px-3 py-3 text-right align-bottom font-normal transition-colors duration-200',
                      active?.col === col && 'bg-muted',
                    )}
                  >
                    <span className="flex flex-col items-end gap-1">
                      <span className="line-clamp-2 break-words text-[12px] font-medium text-foreground">{c.name || `C${col + 1}`}</span>
                      <CriterionHelp criterion={c} label={`C${col + 1} ${c.direction === 'maximize' ? '↑' : '↓'}`} />
                    </span>
                  </th>
                ))}
                <th scope="col" className="sticky right-0 top-0 z-20 w-10 border-b border-border bg-subtle">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {alternatives.map((alt, row) => (
                <tr key={alt.id} className={cn('group', focusNameId === alt.id && 'animate-page-in')}>
                  <th
                    scope="row"
                    className={cn(
                      'relative sm:sticky sm:left-0 sm:z-10 border-b border-r border-border bg-background p-0 text-left font-normal transition-colors duration-200',
                      active?.row === row && 'bg-subtle',
                    )}
                  >
                    <div className="flex h-11 items-center gap-3 pl-4 pr-2">
                      <span className="w-6 shrink-0 font-mono text-[11px] text-muted-foreground">
                        {String(row + 1).padStart(2, '0')}
                      </span>
                      <input
                        {...fieldProps(`alternative-name-${row}`, errors[`alternative-name-${row}`])}
                        value={alt.name}
                        placeholder="Nome"
                        autoFocus={focusNameId === alt.id}
                        onChange={(e) => rename(alt.id, e.target.value)}
                        onFocus={(e) => e.target.select()}
                        aria-label={`Nome da alternativa ${row + 1}`}
                        className="h-8 w-full min-w-0 rounded-md border border-border bg-subtle px-1.5 hover:border-foreground/30 font-medium outline-none focus:bg-background focus:ring-1 focus:ring-foreground"
                      />
                    </div>
                    <div className="px-3">
                      <FieldError
                        id={`alternative-name-${row}`}
                        message={errors[`alternative-name-${row}`]}
                      />
                    </div>
                  </th>
                  {criteria.map((c, col) => {
                    const raw = alt.values[col]
                    const id = `cell-${row}-${col}`
                    const error =
                      errors[id] ||
                      (raw.trim() && parseNumber(raw) === null ? 'Use um número finito.' : undefined)
                    const inCross = active?.row === row || active?.col === col
                    const isCell = active?.row === row && active?.col === col
                    return (
                      <td
                        key={c.id}
                        onMouseEnter={() => setHover({ row, col })}
                        className={cn(
                          'relative border-b border-border p-0 transition-colors duration-150',
                          inCross && 'bg-subtle',
                          isCell && 'bg-muted',
                        )}
                      >
                        <input
                          {...fieldProps(id, error)}
                          data-cell={`${row}-${col}`}
                          value={focus?.row === row && focus?.col === col || parseNumber(raw) === null ? raw : formatValue(parseNumber(raw)!)}
                          inputMode="decimal"
                          placeholder="—"
                          onChange={(e) => setValue(alt.id, col, e.target.value)}
                          onFocus={() => setFocus({ row, col })}
                          onBlur={() => setFocus(null)}
                          onKeyDown={(e) => {
                            if (e.nativeEvent.isComposing || e.keyCode === 229) return
                            const input = e.currentTarget
                            const atStart = input.selectionStart === 0 && input.selectionEnd === 0
                            const atEnd = input.selectionStart === input.value.length
                            if (e.key === 'ArrowDown' || e.key === 'Enter') {
                              e.preventDefault()
                              moveFocus(Math.min(row + 1, alternatives.length - 1), col)
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault()
                              moveFocus(Math.max(row - 1, 0), col)
                            } else if (e.key === 'ArrowRight' && atEnd) {
                              e.preventDefault()
                              moveFocus(row, Math.min(col + 1, criteria.length - 1))
                            } else if (e.key === 'ArrowLeft' && atStart) {
                              e.preventDefault()
                              moveFocus(row, Math.max(col - 1, 0))
                            }
                          }}
                          aria-label={`${alt.name || `Alternativa ${row + 1}`} — ${
                            c.name || `Critério ${col + 1}`
                          }`}
                          className={cn(
                            'h-11 w-full border-r border-border/60 bg-subtle/40 px-3 text-right hover:bg-muted/70 font-mono tabular-nums outline-none placeholder:text-muted-foreground/50 focus:shadow-[inset_0_0_0_1.5px_var(--foreground)] focus-visible:outline-offset-[-2px]',
                            error && 'text-destructive underline decoration-dotted underline-offset-4',
                          )}
                        />
                        <div className="px-2">
                          <FieldError id={id} message={error} />
                        </div>
                      </td>
                    )
                  })}
                  <td className="sticky right-0 border-b border-border bg-background p-0">
                    <button
                      type="button"
                      onClick={() => remove(alt.id)}
                      disabled={alternatives.length <= 1}
                      aria-label={`Remover ${alt.name || `alternativa ${row + 1}`}`}
                      className="mx-auto flex size-8 items-center justify-center rounded-md text-muted-foreground transition-[opacity,background-color,color] duration-200 hover:bg-muted hover:text-foreground focus-visible:opacity-100 disabled:hidden group-hover:opacity-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th
                  scope="row"
                  className="sticky bottom-0 z-30 sm:left-0 border-r border-border bg-subtle px-4 py-2.5 text-left text-[11px] font-normal text-muted-foreground"
                >
                  Mín · Máx
                </th>
                {stats.map((s, col) => (
                  <td
                    key={criteria[col].id}
                    className="sticky bottom-0 z-20 bg-subtle px-3 py-2.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground"
                  >
                    {s ? `${formatValue(s.min)} · ${formatValue(s.max)}` : '—'}
                  </td>
                ))}
                <td className="sticky bottom-0 right-0 z-20 bg-subtle" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

    </div>
  )
}
