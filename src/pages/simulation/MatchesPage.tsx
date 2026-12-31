import { useNavigate } from 'react-router-dom'
import { useSimulation } from '../../layout/SimulationLayout'
import { matchPath } from '../../navigation'
import { Matches } from '../../ui/composite/Matches'

export function MatchesPage() {
  const { data, sim } = useSimulation()
  const navigate = useNavigate()
  return (
    <Matches key={sim.id} sim={sim} data={data} open={(match) => navigate(matchPath(sim.id, match.id))} />
  )
}
