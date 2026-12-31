import { ArrowRight } from 'lucide-react'
import { client } from '../api'
import { Button } from '../ui/base/Button'
import { useNavigate, createSearchParams } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'

export function AgentsPage() {
  const { data } = useWorkspace()
  const navigate = useNavigate()
  const start = (preset: Record<string, string>) =>
    navigate({ pathname: '/simulations/new', search: createSearchParams(preset).toString() })
  return (
    <Page heading="Agents">
      <div className="tiles">
        {data.agents.map((a) => (
          <section className="cb-pane pad stack" key={a.id}>
            <div className="row">
              <b className="avatar">{a.name.slice(0, 2).toUpperCase()}</b>
              <h2 className="h">{a.name}</h2>
              <span className="push cb-muted">{a.version}</span>
            </div>
            <p className="cb-muted">
              {a.strategy === 'external'
                ? a.entry
                : a.strategy === 'random'
                  ? 'Random exploration with pickup and delivery.'
                  : 'Pursues nearby parcels and returns to a delivery tile.'}
            </p>
            <Button onClick={() => start({ agent: a.id })}>
              Use in a simulation <ArrowRight size={15} />
            </Button>
          </section>
        ))}
      </div>
      <section className="cb-pane pad stack">
        <h2 className="h">Register a local version</h2>
        <p>
          Run this command from ASA with your trusted agent folder and entry file. Run it again after changing
          the source.
        </p>
        <code>pnpm agent "My agent" ./my-agent index.ts</code>
        <Button onClick={() => client.invalidateQueries({ queryKey: ['data'] })}>Refresh agents</Button>
      </section>
    </Page>
  )
}
