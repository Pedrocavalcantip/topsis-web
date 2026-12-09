import type { TopsisResult } from './api'
import type { ScientificData } from './scientific-data'

export const DOI_URL = 'https://doi.org/10.1155/2023/1414294'
export const CITATION = {
  authors: 'Nascimento, Almeida-Filho e Palha',
  year: 2023,
  title:
    'A TOPSIS-Based Decision Model to Establish Priorities for Sequencing the Design of Construction Projects in the Public Sector',
  doi: '10.1155/2023/1414294',
}
export const CITATION_TEXT = `${CITATION.authors} (${CITATION.year}). ${CITATION.title}. ${DOI_URL}`
export const REPRODUCTION_TOLERANCE = 0.00001

// Article, Tables 2–5 and section 3.2. The versioned fixtures supply all numeric inputs.
export const STUDY_SCALES: Record<string, string> = {
  A: '1 — impacto mínimo · 2 — baixo · 3 — moderado · 4 — alto · 5 — muito alto.',
  B: '1 — risco mínimo · 2 — baixo · 3 — moderado · 4 — alto · 5 — muito alto.',
  C: '1 — risco mínimo · 2 — baixo · 3 — moderado · 4 — alto · 5 — muito alto.',
  D: '1 — nunca solicitado · 2 — solicitado há 1 ano sem desenvolvimento · 3 — há 2 anos sem desenvolvimento · 4 — há 3 anos sem desenvolvimento · 5 — projeto elaborado que precisa de revisão.',
  E: 'Percentual dos recursos necessários à execução já disponíveis.',
  F: 'RPN = severidade × ocorrência × dificuldade de detecção; usado no planejamento da manutenção.',
  G: 'Tempo estimado até a entrada do projeto em licitação.',
  H: 'Custo estimado do ciclo de vida (R$).',
}

// Local decisions can contain the labels originally transcribed in the fixtures.
export function ufpeUnitLabel(id: string, unit: string) {
  const qualitative = ['A', 'B', 'C'].includes(id) && unit === 'Escala qualitativa codificada'
  const history = id === 'D' && unit === 'Escala a conferir no PDF'
  return qualitative || history ? 'Escala de 1 a 5' : unit
}

export function comparePublished(ranking: TopsisResult['ranking'], published: ScientificData['published']) {
  const calculated = new Map(ranking.map((row) => [row.alternative, row]))
  return published.map(({ project, rank, score }) => {
    const row = calculated.get(project)
    const computed = row?.score ?? null
    return {
      id: project,
      published: score,
      publishedRank: rank,
      computed,
      computedRank: row?.rank ?? null,
      deviation: computed === null ? null : computed - score,
    }
  })
}
export type ComparisonRow = ReturnType<typeof comparePublished>[number]
