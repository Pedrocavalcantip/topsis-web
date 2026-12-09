import { ResultsView } from '@/components/results/results-view'
import { getScientificData } from '@/lib/scientific-data'

export const metadata = { title: 'Resultados — Topsis' }
export default async function ResultPage() {
  const { original, published, criteria } = await getScientificData()
  return <ResultsView original={original} published={published} information={criteria} />
}
