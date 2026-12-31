import { useNavigate } from 'react-router-dom'
import { useSimulation } from '../../layout/SimulationLayout'
import { matchPath, simulationPath } from '../../navigation'
import { groups, label, results, summary, verdict } from '../../statsMath'
import { LiveBoard } from '../../ui/composite/StatsBoards'
import { Figures, Gauge, RateChart } from '../../ui/composite/StatsCharts'

export function OverviewPage() {
  const { data, sim } = useSimulation()
  const navigate = useNavigate()
  const [a, b] = sim.agents.map(label)
  const rows = results(sim),
    r = summary(rows)
  const blocks = groups(rows, 8).map((g) => summary(g.items))
  const active = sim.matches.filter((m) => m.status === 'running' || m.status === 'paused')
  return (
    <>
      <Figures
        items={[
          [a + ' wins', r.wins, b + ' ' + r.losses + ', draws ' + r.draws, blocks.map((p) => p.wins)],
          [a + ' average score', r.n ? r.a.toFixed(1) : '—', 'points per match', blocks.map((p) => p.a)],
          [b + ' average score', r.n ? r.b.toFixed(1) : '—', 'points per match', blocks.map((p) => p.b)],
          [
            'Comparisons',
            r.n,
            sim.matches.filter((match) => match.status === 'done').length + ' matches finished',
            blocks.map((p) => p.n),
          ],
        ]}
      />
      <div className="g12">
        <Gauge
          title={a + ' win rate'}
          rate={r.rate}
          lead={verdict(sim, r)}
          note={'95% confidence interval ' + r.ci}
        />
        <RateChart rows={rows} title="Win rate" agent={a} />
      </div>
      <section className="cb-pane pad">
        <header className="row stat-title">
          <h2 className="h">{active.length ? 'On the boards now' : 'Matches'}</h2>
          <button className="link" onClick={() => navigate(simulationPath(sim.id, 'matches'))}>
            See all matches
          </button>
        </header>
        {active.length ? (
          <div className="stat-boards">
            {active.slice(0, 3).map((m) => (
              <LiveBoard
                key={m.id}
                game={data.games.find((g) => g.title === m.map)!}
                match={m}
                open={() => navigate(matchPath(sim.id, m.id))}
              />
            ))}
          </div>
        ) : (
          sim.matches
            .filter((m) => m.status === 'done')
            .slice(-3)
            .slice(0, 3)
            .map((m) => (
              <button key={m.id} className="row stat-match" onClick={() => navigate(matchPath(sim.id, m.id))}>
                Match {m.n} · {m.map} <b>{m.scores.join(' – ') || m.status}</b>
              </button>
            ))
        )}
      </section>
    </>
  )
}
