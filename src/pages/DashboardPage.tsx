import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'
import { dashboardPath, simulationPath } from '../navigation'
import { AgentDashboard } from '../ui/composite/AgentDashboard'
import { MissingPage } from './MissingPage'

export function DashboardIndex() {
  const { data, agentId, versions } = useWorkspace()
  const agent = versions.get(agentId) ?? data.agents[0]
  return <Navigate to={agent ? dashboardPath(agent.id) : '/'} replace />
}

export function DashboardPage() {
  const { dashboardAgentId } = useParams()
  const { data, versions } = useWorkspace()
  const navigate = useNavigate()
  const agent = versions.get(dashboardAgentId ?? '')
  if (!agent) return <MissingPage heading="Agent not found" back="/dashboard" />
  const archived = !data.agents.some((item) => item.id === agent.id)
  return (
    <Page heading="Dashboard">
      <AgentDashboard
        key={agent.id}
        agent={agent}
        archived={archived}
        sims={data.sims.filter((sim) =>
          sim.agents.some((item) => item.id === agent.id && item.version === agent.version),
        )}
        openSim={(sim) => navigate(simulationPath(sim.id))}
        start={() => navigate('/simulations/new?agent=' + encodeURIComponent(agent.id))}
      />
    </Page>
  )
}
