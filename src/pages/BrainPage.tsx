import { Select } from 'antd'
import { Link, useNavigate } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'
import { matchPath } from '../navigation'

export function BrainPage() {
  const { data } = useWorkspace()
  const navigate = useNavigate()
  return (
    <Page heading="Brain">
      <section className="cb-pane pad stack">
        <h2 className="h">Explore a decision</h2>
        <p className="cb-muted">
          Select a recorded or live match. Built-in agents publish a trace of their decisions.
        </p>
        {data.sims.map((sim) => (
          <div className="row" key={sim.id}>
            <b>{sim.name}</b>
            <Select
              placeholder="Choose match"
              style={{ minWidth: 210 }}
              options={sim.matches
                .filter((match) => ['done', 'paused', 'running'].includes(match.status))
                .map((match) => ({ value: match.id, label: 'Match ' + match.n + ' · ' + match.map }))}
              onChange={(id) => navigate(matchPath(sim.id, id) + '/brain')}
            />
          </div>
        ))}
        <Link className="cb-btn" to="/simulations/new">
          New simulation
        </Link>
      </section>
    </Page>
  )
}
