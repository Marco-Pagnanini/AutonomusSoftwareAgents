import { useNavigate, useParams } from 'react-router-dom'
import { post, useFrames } from '../../api'
import { useSimulation } from '../../layout/SimulationLayout'
import { Page } from '../../layout/WorkspaceLayout'
import { matchPath, simulationPath } from '../../navigation'
import { Viewer } from '../../Viewer'
import { MissingPage } from '../MissingPage'

export function MatchPage({ brain = false }: { brain?: boolean }) {
  const { data, sim } = useSimulation()
  const { matchId } = useParams()
  const navigate = useNavigate()
  const match = sim.matches.find((item) => item.id === matchId)
  const frames = useFrames(match?.id)
  const back = simulationPath(sim.id, 'matches')
  if (!match) return <MissingPage heading="Match not found" back={back} />
  const game = data.games.find((item) => item.title === match.map)
  if (!game) return <MissingPage heading="Map not found" back={back} />
  return (
    <Page heading={brain ? 'Brain' : sim.name}>
      <Viewer
        sim={sim}
        match={match}
        game={game}
        frames={frames.data ?? []}
        brain={brain}
        onInspect={() => navigate(matchPath(sim.id, match.id) + (brain ? '' : '/brain'))}
        onBack={() => navigate(back)}
        onToggle={() =>
          post('control', { sim: sim.id, match: match.id }).catch((error) => alert(error.message))
        }
      />
    </Page>
  )
}
