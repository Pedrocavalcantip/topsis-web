import type { Metadata } from 'next'
import { getDidacticData } from '@/lib/scientific-data'
import { MethodologyPage } from '@/components/methodology/methodology-page'

export const metadata: Metadata = {
  title: 'Metodologia — Topsis',
  description:
    'Entenda o método TOPSIS: soluções ideais, seis etapas, interpretação da proximidade relativa e limites do ranking.',
}

export default async function Page() {
  const { decision } = await getDidacticData()
  return <MethodologyPage example={decision} />
}
