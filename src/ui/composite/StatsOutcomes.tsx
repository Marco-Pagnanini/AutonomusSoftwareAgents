import { Button } from '../base/Button'
import { useRef, useState } from 'react'
import type { summary } from '../../statsMath'

type Breakdown = ReturnType<typeof summary> & { map: string }
export function Outcomes({
  maps,
  filename,
  names,
}: {
  maps: Breakdown[]
  filename: string
  names: string[]
}) {
  const chart = useRef<SVGSVGElement>(null)
  const [error, setError] = useState(false)
  const height = 72 + maps.length * 50
  async function save(png: boolean) {
    setError(false)
    const source = new XMLSerializer().serializeToString(chart.current!)
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
    if (!png) return download(filename + '.svg', blob)
    const url = URL.createObjectURL(blob)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 1600
      canvas.height = height * 2
      canvas.getContext('2d')!.drawImage(image, 0, 0, 1600, height * 2)
      canvas.toBlob((file) => (file ? download(filename + '.png', file) : setError(true)))
    } catch {
      setError(true)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  return (
    <section className="cb-pane pad">
      <header className="row stat-title">
        <h2 className="h">Outcomes by map</h2>
        <Button style={{ marginLeft: 'auto' }} onClick={() => save(false)}>
          SVG
        </Button>
        <Button onClick={() => save(true)}>PNG</Button>
      </header>
      {error && <p role="alert">Image export failed. Try the SVG format.</p>}
      <div className="wrapx">
        <svg
          ref={chart}
          xmlns="http://www.w3.org/2000/svg"
          width={800}
          height={height}
          viewBox={'0 0 800 ' + height}
          style={{ width: '100%', height: 'auto', minWidth: 580 }}
          fontFamily="sans-serif"
          fontSize="13"
          fill="#14202a"
          role="img"
          aria-label="Outcome counts by map"
        >
          <rect width="100%" height="100%" fill="white" rx="14" />
          {[names[0] + ' wins', 'Draws', names[1] + ' wins'].map((name, i) => (
            <g key={i} transform={'translate(' + (22 + i * 264) + ' 28)'}>
              <circle r="6" fill={['#2a6f9a', '#d2dbe1', '#2f9a7e'][i]} />
              <text x="12" y="5">
                {name.slice(0, 32)}
              </text>
            </g>
          ))}
          {maps.map((m, i) => (
            <g transform={'translate(18 ' + (55 + i * 50) + ')'} key={m.map}>
              <text y="15">{m.map.slice(0, 24)}</text>
              {m.n > 0 && (
                <>
                  <rect x={198} width={460} height={20} fill="#d2dbe1" />
                  <rect x={198} width={460 * m.rate} height={20} fill="#2a6f9a" />
                  <rect
                    x={658 - (460 * m.losses) / m.n}
                    width={(460 * m.losses) / m.n}
                    height={20}
                    fill="#2f9a7e"
                  />
                </>
              )}
              <text x="766" y="15" textAnchor="end">
                {m.wins} / {m.draws} / {m.losses}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  )
}
export function download(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
