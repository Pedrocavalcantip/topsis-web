import { Hero } from '@/components/home/hero'
import { MatrixToRanking } from '@/components/home/matrix-to-ranking'
import { OpenData } from '@/components/home/open-data'

import { getDidacticData, getScientificData } from '@/lib/scientific-data'

export default async function HomePage() {
  const { original, published } = await getScientificData()
  const { decision, criteria } = await getDidacticData()
  const demo = { ...decision, criteria }
  return (
    <div>
      <Hero />
      <MatrixToRanking demo={demo} />
      <OpenData
        projects={original.alternatives}
        published={published.slice(0, 3)}
      />
    </div>
  )
}
