import { Link } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'
import { simulationPath } from '../navigation'
import { label, percent, results, summary, verdict } from '../statsMath'

export function ReportsPage() {
  const { data } = useWorkspace()
  return (
    <Page heading="Reports">
      {!data.sims.length && <p className="cb-pane pad">Reports are available after starting a simulation.</p>}
      {data.sims.map((s) => {
        const r = summary(results(s))
        return (
          <article className="cb-pane pad land stat-report" key={s.id}>
            <div>
              <p className="cb-faint sm">{s.name}</p>
              <h2 className="h">{verdict(s, r)}</h2>
              <p className="cb-muted sm">
                {s.status === 'done' ? 'Final' : 'Draft'} ·{' '}
                {s.matches.filter((match) => match.status === 'done').length} of {s.matches.length} matches
              </p>
            </div>
            <div>
              <p className="row sm stat-title">
                {label(s.agents[0])} {r.n ? percent(r.rate) : '—'}{' '}
                <span>
                  {r.n ? percent(r.losses / r.n) : '—'} {label(s.agents[1])}
                </span>
              </p>
              <span className="barx">
                <i style={{ transform: 'scaleX(' + r.rate + ')' }} />
              </span>
            </div>
            <Link className="cb-btn" to={simulationPath(s.id, 'report')}>
              Open report
            </Link>
          </article>
        )
      })}
    </Page>
  )
}
