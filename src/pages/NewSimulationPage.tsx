import { useNavigate, useSearchParams } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'
import { simulationPath } from '../navigation'
import { Setup } from '../ui/composite/Setup'

export function NewSimulationPage() {
  const { data, agentId, parallel } = useWorkspace()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const selected = params.get('agent') ?? agentId
  const preset = {
    agent: data.agents.find((agent) => agent.id === selected)?.id,
    map: data.games.find((game) => game.title === params.get('map'))?.title,
  }
  return (
    <Page heading="New simulation">
      <Setup
        key={JSON.stringify(preset)}
        data={data}
        preset={preset}
        parallel={Number(parallel)}
        onStart={(id) => navigate(simulationPath(id, 'matches'))}
      />
    </Page>
  )
}
