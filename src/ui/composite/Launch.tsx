import { useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Box,
  BrainCircuit,
  Check,
  Flag,
  Map,
  Route,
  Shuffle,
  Waypoints,
  PackageOpen,
} from 'lucide-react'
import type { Agent, Data } from '../../types'
import './launch.css'

type Props = {
  data: Data
  versions: Agent[]
  selected: string
  choose: (id: string) => void
  manage: () => void
  brand: ReactNode
}
export function Launch({ data, versions, selected, choose, manage, brand }: Props) {
  const [archive, setArchive] = useState(false)
  const past = versions.filter((a) => !data.agents.includes(a))
  const agents = archive ? past : data.agents
  const [search, filter] = useState('')
  const visible = agents.filter((a) =>
    (a.name + ' ' + a.version).toLowerCase().includes(search.toLowerCase()),
  )
  const completed = data.sims.reduce((n, s) => n + s.matches.filter((m) => m.status === 'done').length, 0)
  return (
    <main className="launch cb-scroll">
      <header>
        {brand}
        <button className="cb-btn cb-btn-sm" onClick={manage}>
          Manage agents <ArrowUpRight size={15} />
        </button>
      </header>
      <section className="intro">
        <h1>
          Choose your <em>agent.</em>
        </h1>
        <p>Open a dashboard to review results, replay matches and explore decisions.</p>
        <div className="orbit-stage">
          <div className="flight" aria-hidden="true">
            {[Box, Route, BrainCircuit, Flag, Waypoints, PackageOpen].map((Icon, i) => (
              <span key={i} style={{ animationDelay: -i * 6 + 's' }}>
                <Icon />
              </span>
            ))}
          </div>
          <div className="satellite left">
            <Map />
            <strong>{data.games.length}</strong>Maps
          </div>
          <div className="satellite right">
            <Flag />
            <strong>{completed}</strong>Matches played
          </div>
        </div>
      </section>
      <section className="roster" aria-label="Agent versions">
        <div className="row">
          <h2 className="h">
            {archive ? 'Archived versions' : 'Your agents'}{' '}
            <span className="cb-faint">· {agents.length}</span>
          </h2>
          {!!past.length && (
            <button
              className="push link"
              onClick={() => {
                setArchive(!archive)
                filter('')
              }}
            >
              {archive ? 'Show active agents' : 'View archive (' + past.length + ')'}
            </button>
          )}
        </div>
        {agents.length > 4 && (
          <input
            className="cb-input"
            aria-label="Find an agent"
            placeholder="Search by name or version"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        )}
        <div className="choices">
          {visible.map((a) => {
            const Icon = a.strategy === 'greedy' ? Route : a.strategy === 'random' ? Shuffle : BrainCircuit
            return (
              <button key={a.id} className="choice cb-pane" onClick={() => choose(a.id)}>
                <span className="agent-glyph">
                  <Icon size={22} />
                </span>
                <span>
                  <strong>{a.name}</strong>
                  <small>
                    {a.strategy === 'external' ? 'External' : 'Built-in'} · {a.version}
                  </small>
                </span>
                {a.id === selected ? (
                  <Check size={18} aria-label="Last selected" />
                ) : (
                  <ArrowUpRight size={18} />
                )}
              </button>
            )
          })}
        </div>
        {!visible.length && <p>No agents found.</p>}
      </section>
    </main>
  )
}
