import HomeMalla from '@/components/malla/HomeMalla'
import { buildHomeFaculties } from '@/components/malla/homeData'

export default function HomePage() {
  return <HomeMalla faculties={buildHomeFaculties()} />
}
