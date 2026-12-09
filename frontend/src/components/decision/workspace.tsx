'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { calculateDecision, getExample, getRocWeights, validateCsv, type ExampleId } from '@/lib/api'
import {
  draftFromCsv,
  draftFromExample,
  draftWeights,
  emptyDraft,
  formatNumber,
  hasDecisionData,
  parseNumber,
  toTopsisInput,
  validateDraft,
  type Criterion,
  type CriterionInfo,
  type DecisionDraft,
  type FieldErrors,
  type Step,
} from '@/lib/decision'
import { confirmDecisionStep, replaceDraft, saveResult, setDecisionStep, updateDraft, useDecision } from '@/lib/decision-store'
import { trackSpecular } from '@/components/glass'
import { cn } from '@/lib/utils'
import { Loading, Notice } from '@/components/ui'
import { Stepper } from './stepper'
import { CriteriaStep } from './criteria-step'
import { AlternativesStep } from './alternatives-step'
import { WeightsStep } from './weights-step'
import { ResultPreview } from './result-preview'
import { buttonPrimary, buttonSecondary, eyebrow } from './ui'

const STEP_TITLES = ['Critérios', 'Alternativas', 'Pesos']
const EXAMPLES = [
  { id: 'ufpe', label: 'Estudo UFPE', description: '15 projetos · 8 critérios' },
  { id: 'p1-p6-p8', label: 'Exemplo didático', description: '3 projetos · 3 critérios' },
] as const

export function DecisionWorkspace({ information }: { information: CriterionInfo[] }) {
  const router = useRouter()
  const requestedExample = useSearchParams().get('exemplo')
  const { draft, step, ready, result, storageMessage, confirmed } = useDecision()
  const { criteria, alternatives, weightMode } = draft
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [source, setSource] = useState<ExampleId | null>(null)
  const [status, setStatus] = useState('')
  const [loadingExample, setLoadingExample] = useState<ExampleId | null>(null)
  const [calculating, setCalculating] = useState(false)
  const [importing, setImporting] = useState(false)
  const [rocError, setRocError] = useState('')
  const [rocRetry, setRocRetry] = useState(0)
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const summary = useRef<HTMLDivElement>(null)
  const importFile = useRef<HTMLInputElement>(null)
  const stepContent = useRef<HTMLDivElement>(null)
  const previousStep = useRef(step)
  const busy = calculating || importing || loadingExample !== null || requestedExample !== null
  const firstInvalid = Object.keys(errors)[0]

  useEffect(() => {
    if (firstInvalid) {
      const target = document.getElementById(firstInvalid) ?? document.querySelector<HTMLElement>(`[aria-describedby="${firstInvalid}-error"]`)
      target?.focus()
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else if (error) summary.current?.focus()
    else if (ready && previousStep.current !== step) stepContent.current?.focus()
    previousStep.current = step
  }, [ready, step, error, firstInvalid, errors])

  const allowReplacement = useEffectEvent(() => !hasDecisionData(draft) || window.confirm('Carregar este exemplo substituirá os dados da decisão atual. Deseja continuar?'))

  useEffect(() => {
    if (requestedExample === null || !ready) return
    if (!allowReplacement()) {
      router.replace('/decisao', { scroll: false })
      return
    }
    let active = true
    const id = requestedExample
    const task =
      id === 'ufpe' || id === 'p1-p6-p8'
        ? getExample(id)
        : Promise.reject(new Error('Exemplo desconhecido. Escolha UFPE ou P1/P6/P8.'))
    task
      .then((input) => {
        if (!active) return
        replaceDraft(draftFromExample(input, information))
        setSource(id as ExampleId)
        setErrors({})
        setError('')
        setStatus('Exemplo carregado.')
      })
      .catch((failure: unknown) => {
        if (active)
          setError(failure instanceof Error ? failure.message : 'Não foi possível carregar o exemplo.')
      })
      .finally(() => {
        if (active) router.replace('/decisao', { scroll: false })
      })
    return () => {
      active = false
    }
  }, [requestedExample, information, router, ready])

  useEffect(() => {
    if (!status) return
    const timeout = window.setTimeout(() => setStatus(''), 4500)
    return () => window.clearTimeout(timeout)
  }, [status])

  const { roc } = draft
  useEffect(() => {
    if (step !== 3 || weightMode !== 'roc' || !roc || roc.weights) return
    const controller = new AbortController()
    getRocWeights(roc.order, controller.signal)
      .then((weights) => {
        if (!controller.signal.aborted) {
          updateDraft((previous) => ({ ...previous, roc: { order: roc.order, weights } }))
        }
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setRocError(failure instanceof Error ? failure.message : 'Não foi possível calcular os pesos ROC.')
        }
      })
    return () => controller.abort()
  }, [step, weightMode, roc, rocRetry])

  function changeOrder(order: string[]) {
    setRocError('')
    change((previous) => ({ ...previous, roc: { order } }))
  }

  function change(update: (previous: DecisionDraft) => DecisionDraft) {
    updateDraft(update)
    setErrors({})
    setError('')
    setStatus('')
    setSource(null)
  }

  function changeCriteria(next: Criterion[]) {
    change((previous) => {
      const positions = new Map(previous.criteria.map((item, index) => [item.id, index]))
      const oldOrder = previous.roc?.order
      const nextIds = next.map(({ id }) => id)
      const order = oldOrder?.filter((id) => nextIds.includes(id)) ?? []
      const sameCriteria = order.length === next.length && order.length === oldOrder?.length
      return {
        ...previous,
        criteria: next,
        roc: sameCriteria ? previous.roc : oldOrder
          ? { order: [...order, ...nextIds.filter((id) => !order.includes(id))] } : undefined,
        alternatives: previous.alternatives.map((item) => ({
          ...item,
          values: next.map((criterion) => item.values[positions.get(criterion.id) ?? -1] ?? ''),
        })),
      }
    })
  }

  function move(next: Step) {
    setDirection(next < step ? 'back' : 'forward')
    setDecisionStep(next)
  }

  function showErrors(found: FieldErrors) {
    setErrors(found)
    setError('')
    const first = Object.keys(found)[0]
    move(first.startsWith('criterion') ? 1 : first.startsWith('weight') ? 3 : 2)
  }

  function goTo(next: Step) {
    if (busy || next === step) return
    if (next > step) {
      const found = validateDraft(draft, step)
      if (Object.keys(found).length) {
        showErrors(found)
        return
      }
    }
    if (next > step) {
      if (!confirmDecisionStep(step)) return
      next = Math.min(next, step + 1) as Step
    }
    setErrors({})
    setError('')
    move(next)
  }

  async function loadExample(id: ExampleId) {
    if (hasDecisionData(draft) && !window.confirm('Carregar este exemplo substituirá os dados da decisão atual. Deseja continuar?')) return
    setLoadingExample(id)
    setError('')
    setStatus('')
    try {
      replaceDraft(draftFromExample(await getExample(id), information))
      setSource(id)
      setErrors({})
      setStatus('Exemplo carregado.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível carregar o exemplo.')
    } finally {
      setLoadingExample(null)
    }
  }

  function clear() {
    if (hasDecisionData(draft) && !window.confirm('Limpar a decisão apagará os dados preenchidos. Deseja continuar?')) return
    replaceDraft(emptyDraft())
    setErrors({})
    setError('')
    setSource(null)
    setStatus('Decisão limpa.')
  }

  async function importCsv(file: File) {
    if (busy) return
    setImporting(true)
    setError('')
    setStatus('')
    try {
      if (file.size > 2_000_000) throw new Error('Escolha um arquivo CSV de até 2 MB.')
      let content: string
      try {
        content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      } catch {
        throw new Error('Salve o arquivo CSV com codificação UTF-8 e tente novamente.')
      }
      const data = await validateCsv(content)
      replaceDraft(draftFromCsv(data, draft))
      setSource(null)
      setErrors({})
      setDirection('back')
      setStatus(`${file.name} · ${data.alternatives.length} alternativas e ${data.criteria.length} critérios importados.`)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível importar o arquivo.')
    } finally {
      setImporting(false)
    }
  }

  async function submit() {
    if (busy) return
    if (step < 3) {
      goTo((step + 1) as Step)
      return
    }
    const found = validateDraft(draft, 3)
    if (Object.keys(found).length) {
      showErrors(found)
      return
    }
    if (!confirmDecisionStep(3)) {
      move(!confirmed.includes(1) ? 1 : 2)
      return
    }
    setCalculating(true)
    setError('')
    try {
      saveResult(await calculateDecision(toTopsisInput(draft)))
      router.push('/resultado')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível calcular a decisão.')
    } finally {
      setCalculating(false)
    }
  }

  const weights = draftWeights(draft)
  const sum = weights.every((weight): weight is number => weight !== null && weight >= 0)
    ? weights.reduce((total, weight) => total + weight, 0)
    : null
  const filled = alternatives.reduce(
    (total, item) => total + item.values.filter((value) => parseNumber(value) !== null).length,
    0,
  )
  const sumLabel = sum === null ? '—' : `${formatNumber(sum * 100, 1)}%`
  const steps = [
    {
      title: STEP_TITLES[0],
      summary: `${criteria.length} critérios`,
      complete: confirmed.includes(1),
    },
    {
      title: STEP_TITLES[1],
      summary: `${alternatives.length} alternativas · ${filled}/${alternatives.length * criteria.length}`,
      complete: confirmed.includes(2),
    },
    {
      title: STEP_TITLES[2],
      summary: `${weightMode === 'equal' ? 'Pesos iguais' : weightMode === 'roc' ? 'Ordenação ROC' : 'Manual'} · ${sumLabel}`,
      complete: confirmed.includes(3),
    },
  ]

  return (
    <>
      <section id="decision-workspace" className="w-full site-container pt-8 md:pt-10">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex max-w-2xl flex-col gap-3 animate-rise">
            <span className={eyebrow}>Nova decisão</span>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
              Configure sua decisão.
            </h1>
            <p className="text-pretty text-[15px] leading-relaxed text-muted-foreground md:text-base">
              Defina os critérios, avalie as alternativas e atribua pesos para obter seu ranking.
            </p>
          </div>

          <div className="flex flex-col gap-3 animate-rise [animation-delay:120ms]">
            <span className="text-xs text-muted-foreground">
              Comece com um exemplo ou importe seus dados
            </span>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map(({ id, label, description }) => {
                const selected = source === id
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={busy || !ready}
                    onClick={() => loadExample(id)}
                    onPointerMove={trackSpecular}
                    className={cn(
                      'glass-lift glass-specular group relative flex flex-col items-start gap-0.5 rounded-lg border px-4 py-2.5 text-left active:scale-[0.98] disabled:opacity-60',
                      selected
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border hover:border-foreground/30 hover:bg-subtle',
                    )}
                  >
                    <span className="text-[13px] font-medium">{label}</span>
                    <span
                      className={cn(
                        'font-mono text-[11px]',
                        selected ? 'text-background/75' : 'text-muted-foreground',
                      )}
                    >
                      {description}
                    </span>
                  </button>
                )
              })}
              <input ref={importFile} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1}
                aria-label="Importar arquivo CSV" disabled={busy || !ready}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (file) void importCsv(file)
                }} />
              <button type="button" disabled={busy || !ready} onClick={() => importFile.current?.click()}
                className="flex items-center rounded-lg border border-border px-4 py-2.5 text-[13px] transition-colors hover:border-foreground/30 hover:bg-subtle disabled:opacity-60">
                {importing ? 'Validando CSV…' : 'Importar CSV'}
              </button>
              <button
                type="button"
                disabled={busy || !ready}
                onClick={clear}
                className="flex items-center rounded-lg border border-dashed border-border px-4 py-2.5 text-[13px] text-muted-foreground transition-colors duration-300 hover:border-foreground/30 hover:text-foreground disabled:opacity-60"
              >
                Limpar decisão
              </button>
            </div>
          </div>
        </div>

        <div
          aria-live="polite"
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-300 ease-out-soft',
            status || loadingExample || requestedExample !== null
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <div className="overflow-hidden">
            {(loadingExample || requestedExample !== null) && <Loading>Carregando exemplo…</Loading>}
            {status && !loadingExample && (
              <p className="fixed bottom-24 right-5 z-50 max-w-[calc(100vw-40px)] rounded-lg border border-border bg-background px-4 py-3 text-[13px] shadow-lg">{status}</p>
            )}
          </div>
        </div>
        {storageMessage && (
          <div className="mt-6">
            <Notice>{storageMessage}</Notice>
          </div>
        )}

        <div className="mt-7 scroll-mt-20 animate-rise [animation-delay:200ms]">
          <Stepper
            steps={steps}
            current={step - 1}
            disabled={busy || !ready}
            onSelect={(index) => goTo((index + 1) as Step)}
          />
        </div>
      </section>

      {!ready ? (
        <div className="w-full site-container py-12">
          <Loading>Recuperando sua decisão…</Loading>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <section className="w-full site-container pb-12 pt-8">
            {error && (
              <div ref={summary} tabIndex={-1} className="mb-6 scroll-mt-24 rounded-lg">
                <Notice error><span className="whitespace-pre-line">{error}</span></Notice>
              </div>
            )}
            <div ref={stepContent} tabIndex={-1} className="scroll-mt-24">
              <fieldset
                key={step}
                disabled={busy}
                className={cn(
                  'min-w-0',
                  direction === 'forward' ? 'animate-step-forward' : 'animate-step-back',
                )}
              >
                <legend className="sr-only">{STEP_TITLES[step - 1]}</legend>
                {step === 1 && <CriteriaStep criteria={criteria} errors={errors} onChange={changeCriteria} />}
                {step === 2 && (
                  <AlternativesStep
                    criteria={criteria}
                    alternatives={alternatives}
                    errors={errors}
                    onChange={(next) => change((previous) => ({
                      ...previous,
                      alternatives: next,
                      capacity: previous.capacity == null ? null : Math.min(previous.capacity, next.length),
                    }))}
                    onImport={importCsv}
                    importing={importing}
                  />
                )}
                {step === 3 && (
                  <div className="flex flex-col gap-12">
                    <WeightsStep
                      draft={draft}
                      weights={weights}
                      sum={sum}
                      errors={errors}
                      rocError={rocError}
                      onRetryRoc={() => {
                        setRocError('')
                        setRocRetry((attempt) => attempt + 1)
                      }}
                      onOrderChange={changeOrder}
                      onCapacityChange={(capacity) => change((previous) => ({ ...previous, capacity }))}
                      onModeChange={(mode) => {
                        if (mode === weightMode) return
                        setRocError('')
                        change((previous) => ({
                          ...previous,
                          weightMode: mode,
                          roc: previous.roc ?? (mode === 'roc' ? { order: criteria.map(({ id }) => id) } : undefined),
                          criteria:
                            mode === 'manual'
                              ? previous.criteria.map((criterion) => ({
                                  ...criterion,
                                  weight: String(draftWeights(previous)[previous.criteria.indexOf(criterion)] ?? 1 / previous.criteria.length),
                                }))
                              : previous.criteria,
                        }))
                      }}
                      onManualChange={(index, weight) =>
                        change((previous) => ({
                          ...previous,
                          criteria: previous.criteria.map((item, position) =>
                            position === index ? { ...item, weight } : item,
                          ),
                        }))
                      }
                    />
                    {result && <ResultPreview items={result.ranking} />}
                  </div>
                )}
              </fieldset>
            </div>
          </section>

          <div className="glass-bar sticky bottom-0 z-40 border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.04)] pb-[env(safe-area-inset-bottom)]">
            <div className="flex site-container items-center justify-between gap-4 py-3">
              <p className="hidden items-center gap-3 font-mono text-xs text-muted-foreground sm:flex">
                <span>{criteria.length} critérios</span>
                <span aria-hidden="true">·</span>
                <span>{alternatives.length} alternativas</span>
                <span aria-hidden="true">·</span>
                <span>Σ {sumLabel}</span>
              </p>
              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                {step > 1 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => goTo((step - 1) as Step)}
                    className={buttonSecondary}
                  >
                    <ArrowLeft aria-hidden="true" className="size-3.5" /> Voltar
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy || (step === 3 && weightMode === 'roc' && !roc?.weights)}
                  className={cn(buttonPrimary, 'group h-auto min-h-10 min-w-0 py-2 text-center')}
                >
                  {calculating
                    ? 'Calculando…'
                    : step === 3
                    ? 'Confirmar pesos e calcular'
                    : `Continuar para ${STEP_TITLES[step].toLowerCase()}`}
                  {calculating ? (
                    <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                  ) : (
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    />
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </>
  )
}
