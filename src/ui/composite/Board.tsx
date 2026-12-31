import { memo, useId } from 'react'
import type { Frame, Game } from '../../types'

export type BoardProps = { game: Game; frame?: Frame }

// Deliveroo stores fixed-width tokens from the top, and reports y from the bottom.
export function cells(map: Game['map']) {
  return map.tiles.flatMap((row, y) =>
    Array.from({ length: map.width }, (_, x) => ({
      x,
      y,
      tile: row.slice(2 * x, 2 * x + 2).trim(),
    })),
  )
}

const Terrain = memo(function Terrain({ map }: { map: Game['map'] }) {
  const pattern = useId()
  return (
    <>
      <defs>
        <pattern
          id={pattern}
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0v3" stroke="var(--cb-text)" strokeWidth="1.25" />
        </pattern>
      </defs>
      {cells(map).map(({ x, y, tile }) => {
        const delivery = tile === '2' || tile === '9'
        return (
          <g transform={`translate(${x * 10} ${y * 10})`} key={y * map.width + x}>
            {tile === '0' ? (
              <rect x=".5" y=".5" width="9" height="9" rx="2" fill="var(--cb-heat-2)" />
            ) : tile === '1' ? (
              <rect x="1" y="1" width="8" height="8" rx="2" fill="var(--cb-line-2)" />
            ) : delivery ? (
              <rect
                x="1"
                y="1"
                width="8"
                height="8"
                rx="2"
                fill={`url(#${pattern})`}
                stroke="var(--cb-text)"
                strokeWidth=".7"
              />
            ) : tile === '3' ? (
              <circle cx="5" cy="5" r=".65" fill="var(--cb-line-2)" />
            ) : (
              <text x="5" y="7" textAnchor="middle" fill="var(--cb-muted)" fontSize="5">
                {tile}
              </text>
            )}
          </g>
        )
      })}
    </>
  )
})

export function Board({ game, frame }: BoardProps) {
  const { width, height } = game.map
  const at = ({ x, y }: { x: number; y: number }) => `translate(${x * 10 + 5} ${(height - y) * 10 - 5})`
  return (
    <svg className="board" viewBox={`0 0 ${width * 10} ${height * 10}`} role="img" aria-label={game.title}>
      <Terrain map={game.map} />
      {frame?.crates.map((box, i) => (
        <rect key={i} transform={at(box)} x="-4" y="-4" width="8" height="8" fill="var(--cb-c5)" />
      ))}
      {frame?.parcels
        .filter((p) => !p.carriedBy)
        .map((p, i) => (
          <rect
            key={i}
            transform={at(p)}
            x="-2.4"
            y="-2.4"
            width="4.8"
            height="4.8"
            rx="1.2"
            fill="var(--cb-c4)"
            stroke="var(--cb-float)"
            strokeWidth=".6"
          >
            <title>{p.reward + ' pts'}</title>
          </rect>
        ))}
      {frame?.agents.map((a, i) => (
        <g key={a.id} transform={at(a)}>
          <title>{a.name + ' · ' + a.score + ' pts'}</title>
          {i === 0 ? (
            <circle className="ta" r="4.2" />
          ) : i === 1 ? (
            <rect className="tb" x="-3.8" y="-3.8" width="7.6" height="7.6" rx="2" />
          ) : (
            <circle r="3" fill="var(--cb-c3)" />
          )}
          <text className="num" y="1.8" fill={i ? 'var(--cb-text)' : 'var(--cb-on-pill)'}>
            {frame.parcels.filter((p) => p.carriedBy === a.id).length || ''}
          </text>
        </g>
      ))}
    </svg>
  )
}
