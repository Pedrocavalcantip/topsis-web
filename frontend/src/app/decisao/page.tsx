import { Suspense } from 'react'
import { DecisionWorkspace } from '@/components/decision/workspace'
import { Loading } from '@/components/ui'
import { getScientificData } from '@/lib/scientific-data'

export const metadata = { title: 'Nova decisão — Topsis' }
export default async function DecisionPage() {
  const { criteria } = await getScientificData()
  return (
    <Suspense fallback={<Loading>Carregando decisão…</Loading>}>
      <DecisionWorkspace information={criteria} />
    </Suspense>
  )
}
