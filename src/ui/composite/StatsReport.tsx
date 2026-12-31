import { Button } from '../base/Button'
import { useState } from 'react'
import { Outcomes, download } from './StatsOutcomes'
import { csv, results, summary, verdict, percent, label, type Result } from '../../statsMath'
import type { Data, Sim } from '../../types'
export function MapSummary({ sim, rows }: { sim: Sim; rows: Result[] }) {
  const [a, b] = sim.agents.map(label)
  return (
    <section className="cb-pane pad">
      <h2 className="h stat-title">Performance by map</h2>
      <div className="wrapx">
        <table className="t">
          <thead>
            <tr>
              {[
                'Map',
                'Pairs',
                a + ' wins',
                'Draws',
                b + ' wins',
                a + ' 95% CI',
                a + ' score',
                b + ' score',
              ].map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sim.maps.map((m) => {
              const r = summary(rows.filter((row) => row.map === m))
              return r.n ? (
                <tr key={m}>
                  <th>{m}</th>
                  <td>{r.n}</td>
                  <td>{percent(r.rate)}</td>
                  <td>{r.draws}</td>
                  <td>{percent(r.losses / r.n)}</td>
                  <td>{r.ci}</td>
                  <td>{r.a.toFixed(1)}</td>
                  <td>{r.b.toFixed(1)}</td>
                </tr>
              ) : null
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function Report({ sim, data }: { sim: Sim; data: Data }) {
  const rows = results(sim),
    r = summary(rows)
  const [a, b] = sim.agents.map(label)
  const [author, setAuthor] = useState('')
  const [title, setTitle] = useState(sim.name)
  const [error, setError] = useState('')
  const maps = sim.maps.map((map) => ({ map, ...summary(rows.filter((row) => row.map === map)) }))
  const filename = 'ASA-' + sim.id
  const info = [
    a + ' vs ' + b,
    sim.mode + ' · ' + sim.duration + ' s · ' + sim.parallel + ' parallel slots',
    r.n +
      ' valid comparisons · ' +
      sim.matches.filter((m) => m.status === 'error').length +
      ' failed matches',
  ]
  const notes = [
    'Win rate includes draws in the denominator. Each valid comparison has equal weight.',
    '95% Wilson intervals describe uncertainty in the first agent’s win rate.',
    'Deliveroo.js 3.0.7 uses random spawns. Separate runs can receive different parcels.',
  ]
  const config = {
    ...sim,
    agents: sim.agents.map(({ id, name, strategy, version }) => ({ id, name, strategy, version })),
    scenarios: data.games.filter((g) => sim.maps.includes(g.title)),
    summary: r,
    byMap: maps,
    title,
    author,
  }
  async function pdf() {
    try {
      setError('')
      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF()
      let y = 20
      function text(value: string, size = 11) {
        doc.setFontSize(size).setTextColor('#14202a')
        const lines: string[] = doc.splitTextToSize(value, 174)
        for (const line of lines) {
          if (y > 278) {
            doc.addPage()
            y = 20
          }
          doc.text(line, 18, y)
          y += size * 0.45 + 2
        }
      }
      text('ASA    /    SIMULATION REPORT     ·     ' + (sim.status === 'done' ? 'FINAL' : 'DRAFT'), 10)
      text(title || sim.name, 21)
      if (author) text(author)
      info.forEach((v) => text(v))
      y += 4
      text(verdict(sim, r), 16)
      text(
        a +
          '    ' +
          percent(r.rate) +
          ' wins (95% CI ' +
          r.ci +
          ')    ·    ' +
          r.a.toFixed(1) +
          ' points on average',
      )
      text(b + '    ' + percent(r.losses / r.n) + ' wins    ·    ' + r.b.toFixed(1) + ' points on average')
      y += 5
      text('Outcomes by map', 15)
      text('Blue: first agent     /     Grey: draw     /     Green: second agent', 10)
      for (const row of maps) {
        if (y > 245) {
          doc.addPage()
          y = 20
        }
        text(row.map + '   ·   ' + row.n + ' comparisons', 12)
        if (!row.n) continue
        let x = 18
        ;[row.wins, row.draws, row.losses].forEach((value, i) => {
          const w = (174 * value) / row.n
          doc.setFillColor(['#2a6f9a', '#d2dbe1', '#2f9a7e'][i]).rect(x, y, w, 5, 'F')
          x += w
        })
        y += 11
        text(
          row.wins +
            ' wins / ' +
            row.draws +
            ' draws / ' +
            row.losses +
            ' losses     ·     95% CI ' +
            row.ci +
            '     ·     Mean scores ' +
            row.a.toFixed(1) +
            ' / ' +
            row.b.toFixed(1),
          10,
        )
        y += 4
      }
      text('Method', 14)
      notes.forEach((note) => text(note, 10))
      doc.save(filename + '.pdf')
    } catch {
      setError('Could not generate the PDF. Please retry.')
    }
  }
  return (
    <>
      <section className="cb-pane pad stat-detail">
        <h2 className="h">{verdict(sim, r)}</h2>
        {info.map((v) => (
          <p className="cb-muted" key={v}>
            {v}
          </p>
        ))}
        <div className="row">
          <input aria-label="Report title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input
            aria-label="Author"
            placeholder="Author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </div>
        <div className="row">
          <Button className="cb-btn-ink" disabled={!r.n} onClick={pdf}>
            Generate PDF
          </Button>
          <Button onClick={() => download(filename + '.csv', new Blob([csv(sim)], { type: 'text/csv' }))}>
            Export CSV
          </Button>
          <Button
            onClick={() =>
              download(
                filename + '.json',
                new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' }),
              )
            }
          >
            Export JSON
          </Button>
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
      {r.n ? (
        <>
          <Outcomes maps={maps} filename={filename} names={[a, b]} />
          <MapSummary sim={sim} rows={rows} />
          <section className="cb-pane pad stat-detail">
            <h2 className="h">Method</h2>
            {notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </section>
        </>
      ) : (
        <p className="stat-empty">The report fills in as comparisons finish.</p>
      )}
    </>
  )
}
