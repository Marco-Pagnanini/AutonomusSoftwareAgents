import { memo, lazy, Suspense, useState, useEffect, useMemo } from 'react'
import { ArrowLeft, BrainCircuit, Pause, Play, StepForward } from 'lucide-react'
import type { Frame, Game, Match, Sim } from './types'
import { Board } from './ui/composite/Board'
import { Brain } from './ui/composite/Brain'
import { Button } from './ui/base/Button'
import './viewer.css'

export { Board }
const Scene = lazy(() => import('./ui/composite/Scene'))

type ViewerProps = {
  sim: Sim
  match: Match
  game: Game
  frames: Frame[]
  brain: boolean
  onInspect: () => void
  onBack: () => void
  onToggle: () => void
}

function Segment({
  labels,
  index,
  select,
}: {
  labels: string[]
  index: number
  select: (i: number) => void
}) {
  return (
    <div className="seg">
      <i style={{ width: `calc((100% - 6px)/${labels.length})`, transform: `translateX(${index * 100}%)` }} />
      {labels.map((label, i) => (
        <button key={i} aria-pressed={i === index} onClick={() => select(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}

function lastAt(items: { time: number }[], time: number) {
  let index = items.length - 1
  while (index >= 0 && items[index].time > time) index--
  return index
}

function clock(ms: number) {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

const ScoreChart = memo(function ScoreChart({
  frames,
  duration,
  count,
}: {
  frames: Frame[]
  duration: number
  count: number
}) {
  const peak = frames.reduce((max, f) => Math.max(max, ...f.agents.slice(0, count).map((a) => a.score)), 1)
  return (
    <svg
      className="match-chart"
      viewBox="0 0 600 80"
      preserveAspectRatio="none"
      role="img"
      aria-label="Score over time"
    >
      {Array.from({ length: count }, (_, i) => (
        <polyline
          key={i}
          fill="none"
          stroke={i ? 'var(--cb-c4)' : 'var(--cb-primary)'}
          strokeWidth={3}
          points={frames
            .map((f) => `${(f.time / duration) * 600},${76 - ((f.agents[i]?.score ?? 0) / peak) * 70}`)
            .join(' ')}
        />
      ))}
    </svg>
  )
})

export function Viewer(props: ViewerProps) {
  return <MatchView key={props.match.id} {...props} />
}

function MatchView({ sim, match, game, frames, brain: inspect, onInspect, onBack, onToggle }: ViewerProps) {
  const [view, setView] = useState(0)
  const [agent, setAgent] = useState(0)
  const [cursor, setCursor] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const live = match.status === 'running' || match.status === 'paused'
  const agents = match.side === undefined ? sim.agents : [sim.agents[match.side]]
  const current = agents[agent]
  const end = frames.at(-1)?.time ?? 0
  const time = Math.min(cursor ?? end, end)
  const frame = frames[lastAt(frames, time)] ?? frames[0]
  const traces = useMemo(
    () => frames.flatMap((f) => f.traces ?? []).filter((t) => t.agent === current.id),
    [frames, current.id],
  )
  const index = lastAt(traces, time)
  const trace = traces[index]

  useEffect(() => {
    if (!playing) return
    const handle = window.setInterval(() => setCursor((t) => (t ?? 0) + 50 * speed), 50)
    return () => clearInterval(handle)
  }, [playing, speed])
  useEffect(() => {
    if (playing && cursor !== null && cursor >= end) {
      setPlaying(false)
      setCursor(null)
    }
  }, [cursor, end, playing])
  function seek(t: number | null) {
    setPlaying(false)
    setCursor(t)
  }

  return (
    <>
      <div className="row">
        <button className="icb" aria-label="Back to matches" onClick={onBack}>
          <ArrowLeft size={19} />
        </button>
        <h2 className="match-score">Match {match.n}</h2>
        <span className="cb-muted">{game.title}</span>
        <span className="cb-well rounded-full px-3 py-1 text-xs">{live ? match.status : 'Replay'}</span>
        <div className="row ml-auto">
          {live && (
            <Button onClick={onToggle}>{match.status === 'paused' ? 'Resume match' : 'Pause match'}</Button>
          )}
          <Button onClick={onInspect}>
            <BrainCircuit size={17} />
            {inspect ? 'View board' : 'Open its brain'}
          </Button>
        </div>
      </div>
      {match.error && <p role="alert">{match.error}</p>}
      <div className="focus match-view">
        <section className="cb-pane pad">
          <div className="row between">
            {agents.map((a, i) => (
              <div key={i} className="row match-score">
                <i className={i ? 'key b' : 'key'} />
                <span>{a.name}</span>
                <b>{frame?.agents[i]?.score ?? match.scores[i] ?? 0}</b>
              </div>
            ))}
          </div>
          {inspect ? (
            <Brain traces={traces} index={index} jump={(i) => seek(traces[i].time)} />
          ) : view === 0 ? (
            <Suspense fallback={<Board game={game} frame={frame} />}>
              <Scene game={game} frame={frame} />
            </Suspense>
          ) : (
            <Board game={game} frame={frame} />
          )}
          <div>
            <ScoreChart frames={frames} duration={sim.duration * 1000} count={agents.length} />
            <input
              type="range"
              min={0}
              max={end}
              value={time}
              aria-label="Match time"
              onChange={(e) => seek(e.currentTarget.valueAsNumber)}
            />
          </div>
          <div className="row">
            <Button
              className="play cb-btn-ink"
              aria-label={playing ? 'Pause replay' : 'Play replay'}
              disabled={!end}
              onClick={() => {
                if (time >= end) setCursor(0)
                setPlaying(!playing)
              }}
            >
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </Button>
            <button
              className="icb"
              aria-label="Next frame"
              disabled={time >= end}
              onClick={() => seek(frames.find((f) => f.time > time)?.time ?? end)}
            >
              <StepForward size={18} />
            </button>
            <Segment labels={['1×', '2×', '4×']} index={Math.log2(speed)} select={(i) => setSpeed(2 ** i)} />
            {live && cursor !== null && <Button onClick={() => seek(null)}>Go live</Button>}
            <span className="time cb-muted">
              {clock(time)} / {clock(sim.duration * 1000)}
            </span>
          </div>
        </section>
        <aside className="cb-pane pad">
          {!inspect && <Segment labels={['3D', '2D']} index={view} select={setView} />}
          <Segment labels={agents.map((a) => a.name)} index={agent} select={setAgent} />
          {inspect && <Board game={game} frame={frame} />}
          {trace ? (
            <>
              <section className="match-meta">
                <h3 className="lab">Beliefs</h3>
                {trace.beliefs.map((b, i) => (
                  <p key={i}>{b}</p>
                ))}
              </section>
              <section className="match-meta">
                <h3 className="lab">Desires</h3>
                {trace.options.map((o) => (
                  <p key={o} className={o === trace.intention ? 'font-bold' : 'cb-muted'}>
                    {o}
                  </p>
                ))}
              </section>
              <section className="match-meta">
                <h3 className="lab">Intention</h3>
                <b>{trace.intention}</b>
              </section>
              <section className="match-meta">
                <h3 className="lab">Action</h3>
                <b>{trace.action}</b>
              </section>
            </>
          ) : (
            <p className="cb-muted">
              {frames.length ? 'No trace for this agent at this time.' : 'Waiting for the first frame…'}
            </p>
          )}
        </aside>
      </div>
    </>
  )
}
