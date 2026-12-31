import { BrainCircuit, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { Trace } from '../../types'
import { Button } from '../base/Button'

function DecisionTree({ trace }: { trace: Trace }) {
  const values = [trace.beliefs, trace.options]
  const row = (i: number, count: number) =>
    312 + (i - (count - 1) / 2) * Math.min(104, 470 / Math.max(1, count - 1))
  return (
    <div className="match-graph">
      <div className="graph">
        <svg
          className="wires"
          viewBox="0 0 800 600"
          fill="none"
          stroke="var(--cb-line-2)"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M206 312H470" />
          {values.map((list, side) =>
            list.map((item, i) => {
              const y = row(i, list.length)
              const chosen = side && item === trace.intention
              return (
                <path
                  key={side + '-' + i}
                  stroke={chosen ? 'var(--cb-primary)' : undefined}
                  strokeWidth={chosen ? 4 : 2}
                  d={side ? `M470 312 C510 312 484 ${y} 564 ${y}` : `M206 312 C168 312 190 ${y} 100 ${y}`}
                />
              )
            }),
          )}
        </svg>
        <span className="core">
          <BrainCircuit size={44} />
        </span>
        <span className="hub" style={{ left: '28.75%' }}>
          Beliefs
        </span>
        <span className="hub" style={{ left: '56.25%' }}>
          Desires
        </span>
        {trace.beliefs.map((text, i) => (
          <span className="leaf" key={i} style={{ left: '13%', top: row(i, trace.beliefs.length) / 6 + '%' }}>
            {text}
          </span>
        ))}
        {trace.options.map((text, i) => {
          const chosen = text === trace.intention
          return (
            <span
              key={i}
              className={'want' + (chosen ? ' chosen' : '')}
              style={{ left: '70.5%', top: row(i, trace.options.length) / 6 + '%' }}
            >
              <i>{i + 1}</i>
              <span>
                <b>{text}</b>
                <small className="cb-muted">{chosen ? 'Chosen · ' + trace.action : 'Not selected'}</small>
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

type BrainProps = { traces: Trace[]; index: number; jump: (i: number) => void }

function DecisionWheel({ traces, index, jump }: BrainProps) {
  const groups = [
    { label: 'Move / wait', color: 'var(--cb-c2)', radius: 0.6 },
    { label: 'Pickup', color: 'var(--cb-c1)', radius: 0.8 },
    { label: 'Putdown', color: 'var(--cb-text)', radius: 1 },
  ]
  const groupOf = (t: Trace) => (t.action === 'pickup' ? 1 : t.action === 'putdown' ? 2 : 0)
  return (
    <>
      <div className="row sm">
        {groups.map((g, i) => (
          <span className="row" key={i}>
            <i className="dot" style={{ background: g.color }} />
            {g.label} <b>{traces.filter((t) => groupOf(t) === i).length}</b>
          </span>
        ))}
      </div>
      <div className="match-wheel">
        <svg viewBox="0 0 800 600" role="group" aria-label="All decisions, clockwise from the start">
          {traces.map((item, i) => {
            const g = groups[groupOf(item)]
            const angle = (2 * Math.PI * i) / traces.length
            const x = Math.sin(angle),
              y = -Math.cos(angle)
            const right = 400 + 370 * x * g.radius,
              bottom = 300 + 272 * y * g.radius
            const description = (item.time / 1000).toFixed(2) + 's · ' + item.intention + ' · ' + item.action
            return (
              <g
                key={i}
                role="button"
                aria-label={description}
                tabIndex={i === index ? 0 : -1}
                onClick={() => jump(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') jump(i)
                }}
                opacity={i > index ? 0.3 : 1}
              >
                <title>{description}</title>
                <line
                  x1={400 + 54 * x}
                  y1={300 + 54 * y}
                  x2={right}
                  y2={bottom}
                  stroke={i === index ? 'var(--cb-text)' : g.color}
                  strokeWidth={i === index ? 4 : 1}
                />
                <circle
                  cx={right}
                  cy={bottom}
                  r={i === index ? 9 : 4}
                  fill={g.color}
                  stroke="var(--cb-float)"
                  strokeWidth={i === index ? 3 : 1}
                />
              </g>
            )
          })}
        </svg>
        <span className="core">
          <BrainCircuit size={44} />
        </span>
      </div>
    </>
  )
}

export function Brain({ traces, index, jump }: BrainProps) {
  const [whole, setWhole] = useState(false)
  const trace = traces[index]
  if (!traces.length) return <p className="cb-muted">No decision trace recorded for this agent.</p>
  return (
    <>
      <div className="row between">
        <div className="row sm">
          {['Beliefs', 'Desires', 'Intention', 'Plan'].map((step, i) => (
            <span key={step}>
              <b className="match-step">{i + 1}</b> {step}
            </span>
          ))}
        </div>
        <Button className="cb-btn-sm" onClick={() => setWhole(!whole)}>
          {whole ? 'One decision' : 'Whole match'}
        </Button>
      </div>
      {whole ? (
        <DecisionWheel traces={traces} index={index} jump={jump} />
      ) : trace ? (
        <DecisionTree trace={trace} />
      ) : (
        <p>Step forward to the first recorded decision.</p>
      )}
      <div className="row between">
        <Button disabled={index <= 0} onClick={() => jump(index - 1)} aria-label="Previous decision">
          <ChevronLeft size={16} /> Previous
        </Button>
        <span>
          Decision {index + 1} of {traces.length}
        </span>
        <Button
          disabled={index >= traces.length - 1}
          onClick={() => jump(index + 1)}
          aria-label="Next decision"
        >
          Next <ChevronRight size={16} />
        </Button>
      </div>
    </>
  )
}
