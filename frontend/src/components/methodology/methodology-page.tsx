'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/reveal'
import { CITATION, DOI_URL } from '@/lib/ufpe-study'
import { calculateDecision, type TopsisInput, type TopsisResult } from '@/lib/api'
import { formatNumber } from '@/lib/decision'
import { Loading, Notice, Retry } from '@/components/ui'
import { StageFormula } from './stage-formula'

const alternatives = [
  {
    name: 'Alternativa A',
    x: 305,
    y: 100,
    tone: 'var(--chart-accent)',
    summary: 'Menor distância ao ideal entre as quatro alternativas',
  },
  { name: 'Alternativa B', x: 229, y: 74, tone: 'var(--chart-2)', summary: 'Distância ao ideal menor que ao anti-ideal' },
  {
    name: 'Alternativa C',
    x: 61,
    y: 223,
    tone: 'var(--chart-3)',
    summary: 'Distância ao anti-ideal menor que ao ideal',
  },
  {
    name: 'Alternativa D',
    x: 338,
    y: 258,
    tone: 'var(--chart-ink)',
    summary: 'Distância ao ideal menor que ao anti-ideal',
  },
]

const stages = [
  {
    title: 'Normalize a matriz',
    body: 'Transforme os valores de cada critério em uma escala adimensional, permitindo comparar diferentes unidades.',
    note: 'Uma coluna composta só por zeros é mantida em zero.',
    kind: 'normalize',
  },
  {
    title: 'Pondere os critérios',
    body: 'Multiplique os valores normalizados pelo peso de cada critério.',
    note: 'Os pesos representam preferências definidas para a decisão.',
    kind: 'weight',
  },
  {
    title: 'Determine as soluções ideais',
    body: 'Identifique o melhor e o pior desempenho ponderado de cada critério, respeitando sua direção.',
    note: 'O sentido de cada critério importa: benefício ou custo.',
    kind: 'ideal',
  },
  {
    title: 'Calcule as distâncias',
    body: 'Calcule a distância euclidiana de cada alternativa ao ideal e ao anti-ideal.',
    note: 'Uma boa alternativa tende a estar longe do anti-ideal e perto do ideal.',
    kind: 'distance',
  },
  {
    title: 'Calcule a proximidade relativa',
    body: 'Combine as duas distâncias em um coeficiente entre 0 e 1, quando sua soma for positiva.',
    note: 'Com ambas as distâncias em zero, o coeficiente é indefinido.',
    kind: 'closeness',
  },
  {
    title: 'Classifique as alternativas',
    body: 'Ordene as alternativas do maior para o menor coeficiente de proximidade relativa.',
    note: 'Empates compartilham a posição; as seguintes podem ser puladas.',
    kind: 'ranking',
  },
] as const

const references = [
  { authors: 'Hwang, C.-L.; Yoon, K.', year: 1981, title: 'Multiple Attribute Decision Making: Methods and Applications — A State-of-the-Art Survey', url: 'https://doi.org/10.1007/978-3-642-48318-9', context: 'Fundamentação clássica' },
  { authors: 'Hwang, C.-L.; Lai, Y.-J.; Liu, T.-Y.', year: 1993, title: 'A new approach for multiple objective decision making', url: 'https://doi.org/10.1016/0305-0548(93)90109-V', context: 'Desenvolvimento do método' },
  { authors: 'Chen, C.-T.', year: 2000, title: 'Extensions of the TOPSIS for group decision-making under fuzzy environment', url: 'https://doi.org/10.1016/S0165-0114(97)00377-1', context: 'Extensão fuzzy · não implementada' },
  { authors: 'Nădăban, S.; Dzitac, S.; Dzitac, I.', year: 2016, title: 'Fuzzy TOPSIS: A General View', url: 'https://doi.org/10.1016/j.procs.2016.07.088', context: 'Revisão de extensões fuzzy · não implementadas' },
  { authors: 'Madanchian, M.; Taherdoost, H.', year: 2023, title: 'A comprehensive guide to the TOPSIS method for multi-criteria decision making', url: 'https://doi.org/10.54517/ssd.v1i1.2220', context: 'Guia do método' },
  { authors: CITATION.authors, year: CITATION.year, title: CITATION.title, url: DOI_URL, context: 'Aplicação · estudo UFPE' },
]

export function MethodologyPage({ example }: { example: TopsisInput }) {
  const [selectedPoint, setSelectedPoint] = useState(0)
  const [activeStage, setActiveStage] = useState(0)
  const selected = alternatives[selectedPoint]
  const stage = stages[activeStage]
  const [calculation, setCalculation] = useState<{ result?: TopsisResult; error?: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const coefficient = calculation?.result?.scores[0]

  useEffect(() => {
    const controller = new AbortController()
    calculateDecision(example, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setCalculation({ result }) })
      .catch(() => {
        if (!controller.signal.aborted) setCalculation({ error: 'Não foi possível calcular o exemplo didático.' })
      })
    return () => controller.abort()
  }, [attempt, example])

  return (
    <div className="animate-page-in">
      <section className="site-container pb-20 pt-16 md:pb-28 md:pt-24">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
          <Reveal className="flex flex-col gap-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Metodologia
            </p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-balance md:text-6xl">
              Como funciona o TOPSIS?
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground md:text-base">
              O método classifica alternativas considerando a proximidade à solução ideal e o afastamento do anti-ideal, de acordo com os critérios e pesos definidos.
            </p>
            <a
              href="#etapas"
              className="link-underline inline-flex w-fit items-center gap-2 text-sm font-medium"
            >
              Explorar as seis etapas <ArrowDown className="size-4" />
            </a>
          </Reveal>

          <Reveal delay={100} className="relative rounded-xl border border-border bg-subtle p-4 sm:p-6">
            <div className="mb-2 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Princípio do TOPSIS</p>
                <p className="mt-1 text-xs text-muted-foreground">Comparação entre dois critérios</p>
              </div>

            </div>
            <p className="mt-3 text-xs text-muted-foreground">Esquema geométrico · ambos os critérios são de maximização.</p>
            <div className="relative">
              <svg
                viewBox="0 0 400 320"
                preserveAspectRatio="xMidYMid meet"
                role="group"
                aria-labelledby="plot-title"
                aria-describedby="plot-description"
                className="block w-full overflow-visible"
              >
                <title id="plot-title">Alternativas entre a solução ideal e a anti-ideal</title>
                <desc id="plot-description">
                  Gráfico ilustrativo com quatro alternativas. A solução ideal fica no canto superior direito
                  e a anti-ideal no canto inferior esquerdo. Selecione ou passe o cursor sobre um ponto para
                  destacar as distâncias.
                </desc>
                <defs>
                  <marker id="arrowhead" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                    <path d="M0 0L7 3.5L0 7" fill="var(--foreground)" />
                  </marker>
                </defs>
                <line
                  x1="49"
                  y1="270"
                  x2="349"
                  y2="270"
                  stroke="var(--border)"
                  strokeWidth="1"
                  markerEnd="url(#arrowhead)"
                />
                <line
                  x1="49"
                  y1="270"
                  x2="49"
                  y2="35"
                  stroke="var(--border)"
                  strokeWidth="1"
                  markerEnd="url(#arrowhead)"
                />
                <text x="275" y="310" className="fill-muted-foreground text-[16px] sm:text-[11px]">
                  Critério 1
                </text>
                <text x="49" y="22" className="fill-muted-foreground text-[16px] sm:text-[11px]">
                  Critério 2
                </text>
                <circle
                  cx="61"
                  cy="258"
                  r="5"
                  fill="var(--background)"
                  stroke="var(--foreground)"
                  strokeWidth="1.5"
                />
                <text x="66" y="283" className="fill-foreground text-[16px] sm:text-[11px]">
                  A⁻ anti-ideal
                </text>
                <circle
                  cx="338"
                  cy="74"
                  r="5"
                  fill="var(--background)"
                  stroke="var(--foreground)"
                  strokeWidth="1.5"
                />
                <text x="338" y="59" textAnchor="middle" className="fill-foreground text-[16px] sm:text-[11px]">
                  A⁺ ideal
                </text>
                <line
                  x1={selected.x}
                  y1={selected.y}
                  x2="338"
                  y2="74"
                  stroke="var(--chart-accent)"
                  strokeWidth="1.7"
                  strokeDasharray="4 4"
                />
                <line
                  x1={selected.x}
                  y1={selected.y}
                  x2="61"
                  y2="258"
                  stroke="var(--foreground)"
                  strokeWidth="1.4"
                  strokeDasharray="2 4"
                />
                {alternatives.map((point, i) => (
                  <g
                    key={point.name}
                    onMouseEnter={() => setSelectedPoint(i)}
                    onFocus={() => setSelectedPoint(i)}
                    onClick={() => setSelectedPoint(i)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedPoint === i}
                    aria-label={`${point.name} — ${point.summary}`}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedPoint(i)
                      }
                    }}
                    className="cursor-pointer focus-visible:outline-2"
                  >
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={selectedPoint === i ? 14 : 12}
                      fill={point.tone}
                      opacity="0.14"
                      className="transition-all duration-300"
                    />
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={selectedPoint === i ? 6 : 4.5}
                      fill={point.tone}
                      stroke="var(--background)"
                      strokeWidth="2"
                      className="transition-all duration-300"
                    />
                    <text
                      x={point.x + 10}
                      y={point.y - 9}
                      className="fill-foreground text-[16px] sm:text-[11px]"
                    >
                      {String.fromCharCode(65 + i)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p aria-live="polite" className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{selected.name}</span> · {selected.summary}
              </p>
              <div className="flex gap-4 font-mono text-[10px] text-muted-foreground">
                <span>
                  <i className="mr-1.5 inline-block size-2 rounded-full bg-chart-accent" />
                  D⁺ até o ideal
                </span>
                <span>
                  <i className="mr-1.5 inline-block size-2 rounded-full bg-foreground" />
                  D⁻ até anti-ideal
                </span>
              </div>
            </div>
          </Reveal>
        </div>
        <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-5 text-xs text-muted-foreground">
          <span className="font-mono uppercase tracking-wider">Princípio</span>
          <span>Menor distância a A⁺</span>
          <span aria-hidden="true">+</span>
          <span>Maior distância de A⁻</span>
          <span className="basis-full font-mono leading-relaxed sm:ml-auto sm:basis-auto">
            TOPSIS · Technique for Order Preference by Similarity to Ideal Solution
          </span>
        </div>
      </section>

      <section
        id="etapas"
        aria-labelledby="steps-heading"
        className="scroll-mt-20 border-y border-border bg-subtle"
      >
        <div className="site-container py-20 md:py-28">
          <Reveal className="mb-12 flex flex-col gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
            <div className="flex max-w-2xl flex-col gap-4">
              <h2
                id="steps-heading"
                className="text-3xl font-semibold tracking-[-0.035em] text-balance md:text-5xl"
              >
                TOPSIS em seis etapas.
              </h2>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Explore cada etapa, da normalização da matriz ao ranking final.
            </p>
          </Reveal>

          <p className="mb-8 max-w-3xl text-xs leading-relaxed text-muted-foreground">
            Exemplo didático P1/P6/P8 · Impacto (A) e Risco à segurança (B): maximizar; Custo (H): minimizar.
            Pesos iguais: 1/3 para cada critério. Valores exibidos com quatro casas decimais; o cálculo não arredonda etapas intermediárias.
          </p>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
            <nav
              aria-label="Etapas do método TOPSIS"
              className="w-full min-w-0 lg:sticky lg:top-24 lg:self-start"
            >
              <ol className="relative flex min-w-0 max-w-full gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:pb-0">
                <span
                  aria-hidden="true"
                  className="absolute bottom-3 left-3 top-3 hidden w-px bg-border lg:block"
                />
                <span
                  aria-hidden="true"
                  className="absolute left-3 top-3 hidden w-px bg-foreground transition-[height] duration-500 lg:block"
                  style={{ height: `${activeStage * 20}%` }}
                />
                {stages.map((item, i) => (
                  <li key={item.title} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveStage(i)}
                      aria-current={activeStage === i ? 'step' : undefined}
                      className={cn(
                        'group relative flex items-center gap-4 rounded-md py-3 pr-3 text-left transition-colors lg:w-full',
                        activeStage === i ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <span
                        className={cn(
                          'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] transition-all duration-300',
                          activeStage === i
                            ? 'scale-110 border-foreground bg-foreground text-background'
                            : i < activeStage
                            ? 'border-foreground bg-background text-foreground'
                            : 'border-border bg-background group-hover:border-foreground/40',
                        )}
                      >
                        {i < activeStage ? <Check className="size-3" /> : String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="whitespace-nowrap text-sm font-medium lg:whitespace-normal">
                        {item.title}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>

            </nav>

            <div key={activeStage} aria-live="polite" className="glass-stage flex min-w-0 animate-page-in flex-col gap-8">
              <header className="flex flex-col gap-4">
                <span className="font-mono text-xs text-muted-foreground">
                  ETAPA {String(activeStage + 1).padStart(2, '0')} / 06
                </span>
                <h3 className="text-3xl font-semibold tracking-[-0.035em] md:text-4xl">{stage.title}</h3>
                <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{stage.body}</p>
                <div className="overflow-x-auto rounded-lg border border-border bg-background px-5 py-5 md:px-7">
                  <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Fórmula
                  </p>
                  <StageFormula kind={stage.kind} />
                </div>
              </header>

              {calculation?.result ? (
                <StageDiagram kind={stage.kind} result={calculation.result} />
              ) : calculation?.error ? (
                <div className="flex flex-col items-start gap-4">
                  <Notice error>{calculation.error}</Notice>
                  <Retry onClick={() => { setCalculation(null); setAttempt((value) => value + 1) }} />
                </div>
              ) : <Loading>Calculando o exemplo…</Loading>}
              <p className="border-l border-foreground pl-4 text-xs leading-relaxed text-muted-foreground">
                {stage.note}
              </p>
              <div className="flex items-center justify-end border-t border-border pt-5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label="Etapa anterior"
                    onClick={() => setActiveStage((v) => Math.max(0, v - 1))}
                    disabled={activeStage === 0}
                    className="glass-press flex size-9 items-center justify-center rounded-md border border-border transition-[background-color,scale] hover:bg-background disabled:opacity-35"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Próxima etapa"
                    onClick={() => setActiveStage((v) => Math.min(stages.length - 1, v + 1))}
                    disabled={activeStage === stages.length - 1}
                    className="glass-press flex size-9 items-center justify-center rounded-md border border-border transition-[background-color,scale] hover:bg-background disabled:opacity-35"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="reading-heading" className="site-container py-20 md:py-28">
        <Reveal className="grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-20">
          <header className="flex flex-col gap-4">
            <h2
              id="reading-heading"
              className="text-3xl font-semibold tracking-[-0.035em] text-balance md:text-4xl"
            >
              O que significa o coeficiente C*?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Quanto maior o coeficiente, melhor a posição da alternativa no ranking.
            </p>
          </header>
          <div className="flex flex-col gap-7">
            <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
              <span>0 · no anti-ideal</span>
              <span>1 · no ideal</span>
            </div>
            <div
              className="relative h-2 rounded-full bg-chart-base"
              aria-label="Escala ilustrativa de coeficiente, de zero a um"
            >
              {coefficient != null && <>
                <div style={{ left: `${coefficient * 100}%` }} className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-chart-accent shadow-sm" />
                <div style={{ left: `${coefficient * 100}%` }} className="absolute top-6 -translate-x-1/2 whitespace-nowrap font-mono text-xs text-foreground">
                  {example.alternatives[0]} · C* = {formatNumber(coefficient, 4)}
                </div>
              </>}
            </div>
            <p className="mt-7 max-w-xl text-sm leading-relaxed text-muted-foreground">
              O coeficiente depende das alternativas, dos critérios e dos pesos utilizados. Não representa uma probabilidade de sucesso.
            </p>
            <div className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
              <div>
                <p className="font-mono text-xs">Cᵢ* → 1</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Maior proximidade relativa ao ideal.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs">Cᵢ* → 0</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Maior proximidade relativa ao anti-ideal.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section aria-labelledby="limits-heading" className="border-y border-border bg-subtle">
        <div className="site-container py-20 md:py-24">
          <Reveal className="grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-20">
            <header className="flex flex-col gap-4">
              <h2
                id="limits-heading"
                className="text-3xl font-semibold tracking-[-0.035em] text-balance md:text-4xl"
              >
                Vantagens e limitações do TOPSIS.
              </h2>
            </header>
            <div className="grid gap-8 sm:grid-cols-2">
              {[
                { title: 'Vantagens', items: [
                  ['Interpretabilidade', 'O ranking é fundamentado nas distâncias às soluções de referência.'],
                  ['Flexibilidade', 'Permite avaliar critérios com diferentes unidades e direções.'],
                  ['Simplicidade computacional', 'Utiliza uma sequência definida de operações matemáticas.'],
                ] },
                { title: 'Limitações', items: [
                  ['Sensibilidade aos pesos', 'Alterações nos pesos podem modificar o ranking.'],
                  ['Reversão de ranking', 'Adicionar ou remover alternativas pode alterar suas posições relativas.'],
                  ['Correlação entre critérios', 'Critérios correlacionados podem atribuir influência excessiva a um mesmo fator.'],
                ] },
              ].map((group) => (
                <div key={group.title}>
                  <h3 className="mb-5 text-base font-medium">{group.title}</h3>
                  <dl>
                    {group.items.map(([title, body]) => (
                      <div key={title} className="flex flex-col gap-2 border-t border-border py-5">
                        <dt className="text-sm font-medium">{title}</dt>
                        <dd className="text-xs leading-relaxed text-muted-foreground">{body}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="references-heading" className="site-container py-20 md:py-24">
        <Reveal className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-20">
          <header className="flex flex-col gap-4">
            <h2 id="references-heading" className="text-3xl font-semibold tracking-[-0.035em] md:text-4xl">
              Referências científicas
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Esta aplicação implementa o TOPSIS clássico com normalização vetorial. As referências apresentam sua fundamentação, extensões e aplicações.
            </p>
          </header>
          <div>
            <ol className="divide-y divide-border border-y border-border">
              {references.map((reference) => (
                <li key={reference.url} className="flex flex-col gap-2 py-5">
                  <span className="text-xs text-muted-foreground">{reference.context} · {reference.year}</span>
                  <p className="text-sm leading-relaxed">
                    {reference.authors} ({reference.year}).{' '}
                    <a href={reference.url} className="link-underline">{reference.title}.</a>
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/decisao"
                className="group inline-flex min-h-11 items-center justify-between gap-8 rounded-md bg-primary px-4 text-sm text-primary-foreground transition-opacity hover:opacity-85"
              >
                Iniciar uma nova decisão{' '}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/estudo-ufpe"
                className="group inline-flex min-h-11 items-center justify-between gap-8 rounded-md border border-border px-4 text-sm transition-colors hover:bg-muted"
              >
                Explorar o estudo UFPE{' '}
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}

function NumericTable({ caption, columns, rows }: {
  caption: string
  columns: string[]
  rows: (string | number | null)[][]
}) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-lg border border-border bg-background p-4 sm:p-5" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-left text-xs">
        <caption className="mb-4 text-left text-sm font-medium">{caption}</caption>
        <thead>
          <tr>{columns.map((column) => <th key={column} scope="col" className="whitespace-nowrap border-b border-border px-3 pb-3 font-medium text-muted-foreground first:pl-0 last:pr-0">{column}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>
            {row.map((cell, j) => j === 0
              ? <th key={j} scope="row" className="whitespace-nowrap border-b border-border py-3 pr-3 font-normal">{cell}</th>
              : <td key={j} className="whitespace-nowrap border-b border-border px-3 py-3 font-mono tabular-nums last:pr-0">{cell == null ? 'Indefinido' : typeof cell === 'number' ? formatNumber(cell, 4) : cell}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
  )
}

function StageDiagram({ kind, result }: { kind: (typeof stages)[number]['kind']; result: TopsisResult }) {
  const { decision } = result
  const criteria = ['Alternativa', ...decision.criteria]
  const matrixRows = (matrix: number[][]) => matrix.map((row, i) => [decision.alternatives[i], ...row])
  if (kind === 'normalize' || kind === 'weight') {
    return <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <NumericTable caption={kind === 'normalize' ? 'Matriz original (X)' : 'Matriz normalizada (R)'} columns={criteria}
        rows={matrixRows(kind === 'normalize' ? decision.matrix : result.normalized_matrix)} />
      <NumericTable caption={kind === 'normalize' ? 'Matriz normalizada (R)' : 'Matriz ponderada (V)'} columns={criteria}
        rows={matrixRows(kind === 'normalize' ? result.normalized_matrix : result.weighted_matrix)} />
    </div>
  }
  if (kind === 'ideal') return <NumericTable caption="Soluções de referência" columns={['Solução', ...decision.criteria]}
    rows={[
      ['A⁺ · ideal', ...result.positive_ideal],
      ['A⁻ · anti-ideal', ...result.negative_ideal],
      ['Direção do ideal', ...decision.directions.map((direction) => direction === 'maximize' ? 'máximo' : 'mínimo')],
    ]} />
  if (kind === 'distance') return <NumericTable caption="Distâncias euclidianas" columns={['Alternativa', 'D⁺ · ideal', 'D⁻ · anti-ideal']}
    rows={decision.alternatives.map((name, i) => [name, result.distances_positive[i], result.distances_negative[i]])} />
  if (kind === 'closeness') return <NumericTable caption="Proximidade relativa" columns={['Alternativa', 'D⁺', 'D⁻', 'C*']}
    rows={decision.alternatives.map((name, i) => [name, result.distances_positive[i], result.distances_negative[i], result.scores[i]])} />
  return <NumericTable caption="Ranking final" columns={['Posição', 'Alternativa', 'C*']}
    rows={result.ranking.map((row) => [String(row.rank).padStart(2, '0'), row.alternative, row.score])} />
}
