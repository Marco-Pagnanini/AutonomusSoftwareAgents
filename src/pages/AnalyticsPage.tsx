import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'
import { simulationPath } from '../navigation'
import { label, modes, modeOptions, percent, results, summary, verdict, type Result } from '../statsMath'
import type { Sim } from '../types'
import { Button } from '../ui/base/Button'

export function AnalyticsPage() {
  const { data } = useWorkspace()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Sim['mode']>(data.sims[0]?.mode ?? 'direct')
  const sims = data.sims.filter((s) => s.mode === mode)
  const byAgent = new Map<string, { name: string; rows: Result[] }>()
  for (const sim of sims) {
    const rows = results(sim)
    sim.agents.forEach((agent, i) => {
      const key = agent.id + '-' + agent.version
      const record = byAgent.get(key) ?? { name: label(agent), rows: [] }
      record.rows.push(...(i === 0 ? rows : rows.map((r) => ({ map: r.map, a: r.b, b: r.a }))))
      byAgent.set(key, record)
    })
  }
  const ranked = Array.from(byAgent.values(), (agent) => ({ ...agent, ...summary(agent.rows) })).sort(
    (a, b) => b.rate - a.rate,
  )
  const maps = Array.from(new Set(sims.flatMap((s) => s.maps)))
  return (
    <Page heading="Analytics">
      <div className="row">
        {modeOptions.map((m) => (
          <Button
            key={m.value}
            className={mode === m.value ? 'cb-btn-ink' : ''}
            onClick={() => setMode(m.value)}
          >
            {m.label}
          </Button>
        ))}
        <p className="sm cb-muted">{modes[mode].help}</p>
      </div>
      <section className="cb-pane pad">
        <h2 className="h stat-title">Agent leaderboard</h2>
        <div className="wrapx">
          <table className="t">
            <thead>
              <tr>
                {['Rank', 'Agent', 'Comparisons', 'Win rate', '95% CI', 'Score', 'Draws'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ranked.map((agent, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <th>{agent.name}</th>
                  <td>{agent.n}</td>
                  <td>{agent.n ? percent(agent.rate) : '—'}</td>
                  <td>{agent.ci}</td>
                  <td>{agent.n ? agent.a.toFixed(1) : '—'}</td>
                  <td>{agent.draws}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!ranked.length && <p className="stat-empty">No simulations in this mode yet.</p>}
      </section>
      {!!ranked.length && (
        <div className="g12">
          <section className="cb-pane pad s7">
            <h2 className="h stat-title">Win rate by map</h2>
            <div className="wrapx">
              <table className="t">
                <thead>
                  <tr>
                    <th>Agent</th>
                    {maps.map((m) => (
                      <th key={m}>{m}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((agent, i) => (
                    <tr key={i}>
                      <th>{agent.name}</th>
                      {maps.map((m) => {
                        const r = summary(agent.rows.filter((row) => row.map === m))
                        return (
                          <td
                            key={m}
                            style={{
                              background: 'var(--cb-heat-' + Math.round(r.rate * 4) + ')',
                              color: r.rate > 0.7 ? 'var(--cb-on-pill)' : 'var(--cb-text)',
                            }}
                          >
                            {r.n ? percent(r.rate) : '—'}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="cb-pane pad s5">
            <h2 className="h stat-title">Comparisons</h2>
            {sims.map((s) => (
              <button
                key={s.id}
                className="row stat-match"
                onClick={() => navigate(simulationPath(s.id, 'statistics'))}
              >
                {s.name}
                <b>{verdict(s, summary(results(s)))}</b>
              </button>
            ))}
          </section>
        </div>
      )}
    </Page>
  )
}
