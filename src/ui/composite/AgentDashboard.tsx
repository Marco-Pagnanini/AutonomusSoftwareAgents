import { useState } from 'react'
import { Segmented } from 'antd'
import {
  agentSeries,
  groups,
  label,
  modes,
  modeOptions,
  percent,
  summary,
  type Result,
} from '../../statsMath'
import type { Agent, Sim } from '../../types'
import { Figures, Gauge, RateChart } from './StatsCharts'
import { Button } from '../base/Button'

type Props = { agent: Agent; sims: Sim[]; archived: boolean; openSim: (sim: Sim) => void; start: () => void }
function Breakdown({ title, items }: { title: string; items: Map<string, Result[]> }) {
  return (
    <section className="cb-pane pad">
      <h2 className="h stat-title">{title}</h2>
      <div className="wrapx">
        <table className="t">
          <thead>
            <tr>
              {[
                title === 'By map' ? 'Map' : 'Opponent',
                'Played',
                'Wins',
                'Draws',
                'Losses',
                'Win rate',
                'Avg. points per match',
                'Lead over opponent',
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(items, ([key, rows]) => {
              const r = summary(rows)
              return (
                <tr key={key}>
                  <th>{key}</th>
                  <td>{r.n}</td>
                  <td>{r.wins}</td>
                  <td>{r.draws}</td>
                  <td>{r.losses}</td>
                  <td>{percent(r.rate)}</td>
                  <td>{r.a.toFixed(1)}</td>
                  <td>{(r.a - r.b).toFixed(1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
export function AgentDashboard({ agent, sims, archived, openSim, start }: Props) {
  const [mode, setMode] = useState<Sim['mode']>(sims[0]?.mode ?? 'direct')
  const series = agentSeries(sims, agent, mode)
  const rows = series
    .slice()
    .reverse()
    .flatMap((s) => s.rows)
  const r = summary(rows)
  const unit = modes[mode].unit[r.n === 1 ? 0 : 1]
  const blocks = groups(rows, 8).map((group) => summary(group.items))
  const maps = new Map<string, Result[]>(),
    opponents = new Map<string, Result[]>()
  for (const s of series) {
    if (!s.rows.length) continue
    const name = label(s.opponent)
    if (!opponents.has(name)) opponents.set(name, [])
    opponents.get(name)!.push(...s.rows)
    for (const row of s.rows) {
      if (!maps.has(row.map)) maps.set(row.map, [])
      maps.get(row.map)!.push(row)
    }
  }
  const description =
    agent.strategy === 'external'
      ? 'External agent · ' + agent.entry
      : agent.strategy === 'random'
        ? 'Explores at random, picking up and delivering parcels along the way.'
        : 'Pursues nearby parcels, then heads for a delivery tile.'
  return (
    <>
      <section className="cb-pane pad">
        <div className="row">
          <b className="avatar">{agent.name.slice(0, 2).toUpperCase()}</b>
          <div style={{ flex: '1 1 270px', overflowWrap: 'anywhere' }}>
            <h2 className="h">
              {agent.name} · {agent.version}
              {archived ? ' · Archived' : ''}
            </h2>
            <p className="sm cb-muted">{description}</p>
          </div>
          <Segmented aria-label="Comparison mode" options={modeOptions} value={mode} onChange={setMode} />
        </div>
        <p className="sm cb-muted dash-help">
          <b>{modes[mode].label}.</b> {modes[mode].help} Points are the total value of the parcels delivered
          before time runs out.
        </p>
      </section>
      {r.n ? (
        <>
          <Figures
            items={[
              ['Wins', r.wins, percent(r.rate) + ' of ' + r.n + ' ' + unit, blocks.map((b) => b.wins)],
              [
                'Draws',
                r.draws,
                percent(r.draws / r.n) + ' of ' + r.n + ' ' + unit,
                blocks.map((b) => b.draws),
              ],
              [
                'Losses',
                r.losses,
                percent(r.losses / r.n) + ' of ' + r.n + ' ' + unit,
                blocks.map((b) => b.losses),
              ],
              ['Avg. points per match', r.a.toFixed(1), 'Opponent ' + r.b.toFixed(1), blocks.map((b) => b.a)],
            ]}
          />
          <div className="g12">
            <Gauge
              title="Win rate"
              rate={r.rate}
              lead={r.wins + ' wins in ' + r.n + ' ' + unit}
              note={'95% confidence interval ' + r.ci + ' · Draws included'}
            />
            <RateChart title="Performance over time" agent={agent.name} rows={rows} />
          </div>
          <Breakdown title="By map" items={maps} />
          <Breakdown title="By opponent" items={opponents} />
        </>
      ) : (
        <section className="cb-pane pad stat-empty">
          <h2 className="h">No valid {mode === 'direct' ? 'head-to-head' : 'independent'} results yet</h2>
          <p>Only completed comparisons count. Failed and unfinished comparisons are excluded.</p>
          {!archived && (
            <Button className="cb-btn-ink" onClick={start}>
              New simulation
            </Button>
          )}
        </section>
      )}
      {!!series.length && (
        <section className="cb-pane pad">
          <h2 className="h stat-title">Simulations · {series.length}</h2>
          {series.map(({ sim, rows, opponent }) => {
            const result = summary(rows)
            return (
              <button key={sim.id} className="row stat-match" onClick={() => openSim(sim)}>
                <b>{sim.name}</b>
                <span className="cb-muted">
                  vs {label(opponent)} · {sim.status}
                </span>
                <span className="push">
                  {result.wins} W · {result.draws} D · {result.losses} L
                </span>
              </button>
            )
          })}
        </section>
      )}
    </>
  )
}
