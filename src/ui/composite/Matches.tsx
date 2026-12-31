import { useState } from 'react'
import { Pagination, Select } from 'antd'
import { Maximize2 } from 'lucide-react'
import type { Data, Game, Match, Sim } from '../../types'
import { useLatest } from '../../api'
import { Board } from './Board'
function Card({ game, m, open, sim }: { game: Game; m: Match; open: () => void; sim: Sim }) {
  const frame = useLatest(m.id)
  const agents = m.side === undefined ? sim.agents : [sim.agents[m.side]]
  return (
    <button
      className="cb-pane card match-card"
      disabled={['queued', 'error'].includes(m.status)}
      onClick={open}
    >
      <div className="row">
        <b>Match {m.n}</b>
        <span className="cb-muted">{m.map}</span>
        <span className="push">{m.status}</span>
        <Maximize2 size={14} />
      </div>
      <div className="preview">
        <Board game={game} frame={frame} />
      </div>
      <div className="row">
        {agents.map((a, i) => (
          <span key={a.id} className={i ? 'push' : ''}>
            {a.name} · <b>{m.scores[i] ?? frame?.agents[i]?.score ?? 0}</b>
          </span>
        ))}
      </div>
      {m.error && <p role="alert">{m.error}</p>}
    </button>
  )
}
export function Matches({ data, sim, open }: { data: Data; sim: Sim; open: (m: Match) => void }) {
  const [page, setPage] = useState(1),
    [map, setMap] = useState(''),
    [status, setStatus] = useState('')
  const rows = sim.matches.filter((m) => (!map || m.map === map) && (!status || m.status === status))
  const options = (xs: string[]) => xs.map((value) => ({ value, label: value }))
  return (
    <>
      <div className="row">
        <Select
          aria-label="Map"
          style={{ minWidth: 150 }}
          value={map}
          options={[{ value: '', label: 'All maps' }, ...options(sim.maps)]}
          onChange={(v) => {
            setMap(v)
            setPage(1)
          }}
        />
        <Select
          aria-label="Status"
          value={status}
          options={[
            { value: '', label: 'All matches' },
            ...options(['running', 'paused', 'queued', 'done', 'error']),
          ]}
          onChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
        />
        <Pagination
          className="push"
          total={rows.length}
          current={page}
          pageSize={12}
          showSizeChanger={false}
          onChange={setPage}
        />
      </div>
      <div className="tiles">
        {rows.slice((page - 1) * 12, page * 12).map((m) => (
          <Card
            key={m.id}
            m={m}
            game={data.games.find((g) => g.title === m.map)!}
            sim={sim}
            open={() => open(m)}
          />
        ))}
      </div>
    </>
  )
}
