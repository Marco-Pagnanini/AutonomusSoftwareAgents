import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useSimulation } from '../../layout/SimulationLayout'
import { label, results, summary } from '../../statsMath'
import type { Sim, Data } from '../../types'
import { Button } from '../../ui/base/Button'
import { Ring } from '../../ui/composite/StatsCharts'
import { Occupancy } from '../../ui/composite/StatsBoards'
import { MapSummary } from '../../ui/composite/StatsReport'

const colors = [1, 2, 4, 3, 5].map((i) => 'var(--cb-c' + i + ')')
const axis = { fontSize: 12, fill: 'var(--cb-faint)' }
const tip = {
  background: 'var(--cb-float)',
  borderRadius: 12,
  border: '1px solid var(--cb-line)',
  color: 'var(--cb-text)',
}

export function StatisticsPage() {
  const { sim, data } = useSimulation()
  return <Statistics key={sim.id} sim={sim} data={data} />
}

function Statistics({ sim, data }: { sim: Sim; data: Data }) {
  const [map, setMap] = useState('')
  const rows = results(sim).filter((r) => !map || r.map === map)
  const r = summary(rows)
  const [a, b] = sim.agents.map(label)
  let wins = 0,
    losses = 0
  const lines = rows.map(({ a, b }, i) => {
    wins += Number(a > b)
    losses += Number(b > a)
    return { n: i + 1, a: Math.round((100 * wins) / (i + 1)), b: Math.round((100 * losses) / (i + 1)) }
  })
  const scores = rows.flatMap((r) => [r.a, r.b])
  const low = scores.reduce((v, s) => Math.min(v, s), 0)
  const high = scores.reduce((v, s) => Math.max(v, s), 0)
  const width = Math.max(1, Math.ceil((high - low + 1) / 12))
  const histogram = Array.from({ length: Math.floor((high - low) / width) + 1 }, (_, i) => {
    const start = low + i * width
    const count = (k: 'a' | 'b') => rows.filter((r) => r[k] >= start && r[k] < start + width).length
    return {
      bin: width === 1 ? String(start) : start + '–' + (start + width - 1),
      a: count('a'),
      b: count('b'),
    }
  })
  return (
    <>
      <div className="row">
        {['', ...sim.maps].map((m) => (
          <Button key={m} className={map === m ? 'cb-btn-ink' : ''} onClick={() => setMap(m)}>
            {m || 'All maps'}
          </Button>
        ))}
        <span className="sm cb-muted">{rows.length} finished comparisons</span>
      </div>
      {r.n ? (
        <>
          <div className="g12">
            <section className="cb-pane pad s7">
              <h2 className="h stat-title">Win rate over time</h2>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={lines}>
                  <CartesianGrid vertical={false} stroke="var(--cb-line-2)" strokeDasharray="4 4" />
                  <XAxis dataKey="n" tick={axis} />
                  <YAxis unit="%" domain={[0, 100]} width={46} tick={axis} />
                  <Tooltip contentStyle={tip} />
                  <Legend />
                  {[a, b].map((name, i) => (
                    <Line
                      key={i}
                      name={name}
                      dataKey={i ? 'b' : 'a'}
                      stroke={colors[i]}
                      strokeWidth={3}
                      dot={rows.length < 10}
                      unit="%"
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </section>
            <Ring
              title="Outcomes"
              values={[
                { name: a + ' wins', value: r.wins },
                { name: b + ' wins', value: r.losses },
                { name: 'Draws', value: r.draws },
              ]}
            />
          </div>
          <div className="g12">
            <Occupancy game={data.games.find((g) => g.title === rows[0].map)!} sim={sim} />
            <section className="cb-pane pad s7">
              <h2 className="h stat-title">Score distribution</h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={histogram}>
                  <XAxis dataKey="bin" tick={axis} />
                  <YAxis width={46} tick={axis} allowDecimals={false} />
                  <Legend />
                  <Tooltip contentStyle={tip} />
                  {[a, b].map((name, i) => (
                    <Bar
                      key={i}
                      dataKey={i ? 'b' : 'a'}
                      name={name}
                      fill={colors[i]}
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </section>
          </div>
          <MapSummary sim={sim} rows={rows} />
        </>
      ) : (
        <p className="cb-pane pad stat-empty">Statistics fill in as comparisons finish.</p>
      )}
    </>
  )
}
