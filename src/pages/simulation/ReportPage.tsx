import { useSimulation } from '../../layout/SimulationLayout'
import { Report } from '../../ui/composite/StatsReport'

export function ReportPage() {
  const { data, sim } = useSimulation()
  return <Report key={sim.id} data={data} sim={sim} />
}
