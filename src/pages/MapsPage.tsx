import { useState } from 'react'
import { Input } from 'antd'
import { Plus } from 'lucide-react'
import { post } from '../api'
import { Button } from '../ui/base/Button'
import { Board } from '../ui/composite/Board'
import { useNavigate, createSearchParams } from 'react-router-dom'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'

export function MapsPage() {
  const { data } = useWorkspace()
  const navigate = useNavigate()
  const start = (preset: Record<string, string>) =>
    navigate({ pathname: '/simulations/new', search: createSearchParams(preset).toString() })
  const [text, setText] = useState<string | null>(null),
    [error, setError] = useState('')
  async function add() {
    try {
      await post('maps', JSON.parse(text!))
      setText(null)
      setError('')
    } catch (e) {
      setError(String(e))
    }
  }
  return (
    <Page heading="Maps">
      <div className="row">
        <span className="cb-muted">{data.games.length} maps</span>
        <Button
          className="push cb-btn-ink"
          onClick={() => {
            setText('')
            setError('')
          }}
        >
          <Plus size={16} /> Import JSON
        </Button>
      </div>
      {text !== null && (
        <div className="cb-pane pad stack">
          <Input.TextArea
            aria-label="Game JSON"
            rows={8}
            value={text}
            placeholder="Paste a Deliveroo.js game JSON"
            onChange={(e) => setText(e.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <Button onClick={() => setText(null)}>Cancel</Button>
            <Button className="cb-btn-ink" onClick={add}>
              Save map
            </Button>
          </div>
        </div>
      )}
      <div className="tiles">
        {data.games.map((g) => (
          <section className="cb-pane pad stack" key={g.title}>
            <div className="row">
              <h2 className="h">{g.title}</h2>
              <span className="push cb-faint">
                {g.map.width} × {g.map.height}
              </span>
            </div>
            <div className="preview">
              <Board game={g} />
            </div>
            <div className="row">
              <Button
                onClick={() => {
                  setText(JSON.stringify(g, null, 2))
                  setError('')
                  document.querySelector('.main')?.scrollTo(0, 0)
                }}
              >
                JSON
              </Button>
              <Button className="push" onClick={() => start({ map: g.title })}>
                Use this map
              </Button>
            </div>
          </section>
        ))}
      </div>
    </Page>
  )
}
