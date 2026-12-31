import { useState } from 'react'
import { useFrames, useLatest } from '../../api'
import { label } from '../../statsMath'
import type { Game, Match, Sim } from '../../types'
import { Button } from '../base/Button'
import { Board, cells } from './Board'

export function LiveBoard({ game, match, open }: { game: Game; match: Match; open: () => void }) {
  const frame = useLatest(match.id)
  return (
    <button className="stat-board" onClick={open}>
      <span className="row stat-title">
        <b>Match {match.n}</b>
        {game.title}
      </span>
      <Board game={game} frame={frame} />
      <span className="row stat-match">
        {match.status}
        <b>
          {frame?.agents
            .slice(0, match.side == null ? 2 : 1)
            .map((a) => a.score)
            .join(' – ') || '—'}
        </b>
      </span>
    </button>
  )
}

export function Occupancy({ sim, game }: { sim: Sim; game: Game }) {
  const [side, setSide] = useState(0)
  const match = sim.matches
    .slice()
    .reverse()
    .find((m) => m.status === 'done' && m.map === game.title && (m.side == null || m.side === side))
  const { data: frames, isLoading } = useFrames(match?.id)
  const { width, height } = game.map
  const hits = new Map<number, number>()
  let max = 1
  for (const frame of frames ?? []) {
    const agent = frame.agents[sim.mode === 'direct' ? side : 0]
    if (!agent) continue
    const index = Math.round(agent.y) * width + Math.round(agent.x)
    const n = (hits.get(index) ?? 0) + 1
    max = Math.max(max, n)
    hits.set(index, n)
  }
  return (
    <section className="cb-pane pad s5">
      <h2 className="h stat-title">Time on tiles</h2>
      <div className="row stat-title">
        {sim.agents.map((a, i) => (
          <Button
            key={i}
            className={side === i ? 'cb-btn-ink cb-btn-sm' : 'cb-btn-sm'}
            onClick={() => setSide(i)}
          >
            {label(a)}
          </Button>
        ))}
      </div>
      {frames ? (
        <svg
          style={{ width: '100%', height: 195 }}
          viewBox={'0 0 ' + width + ' ' + height}
          role="img"
          aria-label="Agent positions by number of recorded frames"
        >
          {cells(game.map).map(({ x, y, tile }) => {
            const index = (height - 1 - y) * width + x
            const n = hits.get(index) ?? 0
            return (
              <rect
                key={index}
                x={x}
                y={y}
                rx=".14"
                width=".92"
                height=".92"
                fill={tile === '0' ? 'var(--cb-well)' : 'var(--cb-heat-' + Math.ceil((n * 4) / max) + ')'}
              >
                <title>{n} frames</title>
              </rect>
            )
          })}
        </svg>
      ) : (
        <p>{isLoading ? 'Loading positions…' : 'Replay unavailable'}</p>
      )}
      <p className="sm cb-muted">
        {game.title} · Match {match?.n} · Darker tiles have more recorded visits.
      </p>
    </section>
  )
}
