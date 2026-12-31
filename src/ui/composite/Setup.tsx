import { useState } from 'react'
import { Input, InputNumber, Select, Segmented } from 'antd'
import { ArrowRight, Check } from 'lucide-react'
import type { Data, Sim } from '../../types'
import { modes, modeOptions } from '../../statsMath'
import { post } from '../../api'
import { Button } from '../base/Button'
import { Board } from './Board'

export type Preset = { agent?: string; map?: string }
export function Setup({
  data,
  preset,
  onStart,
  parallel,
}: {
  data: Data
  preset: Preset
  onStart: (id: string) => void
  parallel: number
}) {
  const [a, setA] = useState(preset.agent ?? data.agents[0].id),
    [b, setB] = useState(data.agents.find((x) => x.id !== a)!.id)
  const [maps, setMaps] = useState([preset.map ?? data.games[0].title])
  const [mode, setMode] = useState<Sim['mode']>('direct'),
    [name, setName] = useState('')
  const [repeats, setRepeats] = useState(1),
    [duration, setDuration] = useState(180),
    [slots, setSlots] = useState(parallel)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const options = data.agents.map((x) => ({ value: x.id, label: x.name + ' · ' + x.version }))
  const title = [a, b].map((id) => data.agents.find((x) => x.id === id)?.name).join(' vs ')
  const total = maps.length * repeats * (mode === 'direct' ? 1 : 2)
  async function launch() {
    setBusy(true)
    try {
      onStart(
        await post('series', {
          name: name.trim() || title,
          agents: [a, b],
          maps,
          mode,
          repeats,
          duration,
          parallel: slots,
        }),
      )
    } catch (e) {
      setError(String(e))
      setBusy(false)
    }
  }
  return (
    <div className="g12 setup">
      <div className="s8 stack">
        <section className="cb-pane pad stack">
          <div className="twins">
            {[a, b].map((id, i) => (
              <label key={i}>
                Agent {i ? 'B' : 'A'}
                <Select
                  aria-label={'Agent ' + (i ? 'B' : 'A')}
                  value={id}
                  options={options}
                  onChange={i ? setB : setA}
                />
              </label>
            ))}
          </div>
          <Segmented block value={mode} onChange={setMode} options={modeOptions} />
          <p className="sm cb-muted">{modes[mode].help}</p>
        </section>
        <section className="cb-pane pad stack">
          <div className="row">
            <h2 className="h">Maps · {maps.length}</h2>
            <Button
              className="push cb-btn-sm"
              onClick={() => setMaps(maps.length === data.games.length ? [] : data.games.map((g) => g.title))}
            >
              {maps.length === data.games.length ? 'Clear' : 'Select all'}
            </Button>
          </div>
          <div className="map-options">
            {data.games.map((g) => (
              <button
                type="button"
                className="map-option"
                key={g.title}
                aria-pressed={maps.includes(g.title)}
                onClick={() =>
                  setMaps(maps.includes(g.title) ? maps.filter((t) => t !== g.title) : [...maps, g.title])
                }
              >
                <div className="preview">
                  <Board game={g} />
                </div>
                <div className="row">
                  {g.title}
                  {maps.includes(g.title) && <Check className="push" size={14} />}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
      <div className="s4 stack">
        <section className="cb-pane pad stack">
          <label>
            Name
            <Input placeholder={title} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Comparisons per map
            <InputNumber
              min={1}
              max={10000}
              precision={0}
              value={repeats}
              onChange={(v) => setRepeats(v ?? 1)}
            />
          </label>
          <label>
            Seconds per match
            <InputNumber
              min={1}
              max={86400}
              precision={0}
              value={duration}
              onChange={(v) => setDuration(v ?? 180)}
            />
          </label>
          <label>
            Parallel matches
            <InputNumber min={1} max={12} precision={0} value={slots} onChange={(v) => setSlots(v ?? 1)} />
          </label>
        </section>
        <section className="cb-pane cb-callout pad stack">
          <h2 className="fig">
            {total} {total === 1 ? 'match' : 'matches'}
          </h2>
          <p>
            {maps.length} {maps.length === 1 ? 'map' : 'maps'} · {Math.ceil(total / slots) * duration}s
            minimum play time
          </p>
          {a === b && <p>Choose two distinct versions.</p>}
          {error && <p role="alert">{error}</p>}
          <Button className="start" disabled={busy || !total || a === b} onClick={launch}>
            {busy ? 'Starting…' : 'Start simulation'}
            <ArrowRight size={16} />
          </Button>
        </section>
      </div>
    </div>
  )
}
