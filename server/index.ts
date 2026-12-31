import Fastify from 'fastify'
import { Server } from 'socket.io'
import { parseJson } from '@unitn-asa/deliveroo-js-assets/games.js'
import { data, save, replay, syncAgents } from './store'
import { runMatch } from './engine'
import { plan, type Plan } from './series'
import type { Frame, Match, Sim } from '../src/types'

const app = Fastify()
const io = new Server(app.server, {
  allowRequest(req, accept) {
    const origin = req.headers.origin
    accept(null, !origin || ['http://127.0.0.1:5173', 'http://localhost:5173'].includes(origin))
  },
})
const live = new Map<string, { runner: ReturnType<typeof runMatch>; frames: Frame[] }>()
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    for (const item of live.values()) item.runner.stop()
    process.exit(0)
  })
function publish() {
  save('library', data)
  io.emit('library', data)
}
function schedule() {
  for (const sim of data.sims) {
    if (sim.status === 'done') continue
    let slots = sim.parallel - sim.matches.filter((m) => live.has(m.id)).length
    if (sim.status === 'running')
      for (const m of sim.matches) {
        if (slots <= 0 || live.size >= 12) break
        if (m.status === 'queued') {
          slots--
          void play(sim, m)
        }
      }
    if (sim.matches.every((m) => m.status === 'done' || m.status === 'error')) sim.status = 'done'
  }
  publish()
}
async function play(sim: Sim, m: Match) {
  m.status = 'running'
  const frames: Frame[] = []
  try {
    const runner = runMatch({
      game: data.games.find((g) => g.title === m.map)!,
      agents: m.side === undefined ? sim.agents : [sim.agents[m.side]],
      durationMs: sim.duration * 1000,
      onFrame(frame) {
        frames.push(frame)
        io.emit('frame', m.id, frame)
      },
    })
    live.set(m.id, { runner, frames })
    m.scores = await runner.done
    save(m.id, frames)
    m.status = 'done'
  } catch (error) {
    m.status = 'error'
    m.error = String(error)
  } finally {
    live.delete(m.id)
    setImmediate(schedule)
  }
}
app.addHook('onRequest', async (req, res) => {
  if (
    !['127.0.0.1', 'localhost'].includes(req.hostname) ||
    (req.method === 'POST' && req.headers['x-asa'] !== '1')
  )
    return res.code(403).send()
})
app.setErrorHandler((err: Error, req, res) => res.code(400).send({ message: err.message }))
app.get('/api/data', async () => {
  syncAgents()
  return data
})
app.get<{ Params: { id: string } }>('/api/frames/:id', async (req) => {
  const id = req.params.id
  if (!data.sims.some((s) => s.matches.some((m) => m.id === id))) throw Error('Unknown match')
  return live.get(id)?.frames ?? replay(id)
})
app.post('/api/maps', async (req) => {
  const body = req.body as Record<string, unknown>
  const game = parseJson(JSON.stringify(body.map ? body : { title: body.title, map: body }))
  if (!game.title?.trim() || !game.map || data.games.some((g) => g.title === game.title))
    throw Error('Provide a unique title and map')
  data.games.push(game)
  publish()
  return game.title
})
app.post<{ Body: Plan }>('/api/series', async (req) => {
  syncAgents()
  const sim = plan(req.body, data)
  data.sims.unshift(sim)
  schedule()
  return sim.id
})
app.post<{ Body: { sim: string; match?: string; parallel?: number } }>('/api/control', async (req) => {
  const { sim, match, parallel } = req.body
  const s = data.sims.find((item) => item.id === sim)
  if (!s) throw Error('Unknown series')
  if (match) {
    const m = s.matches.find((item) => item.id === match)
    const handle = live.get(match)
    if (!m || !handle) throw Error('Match is no longer active')
    if (m.status === 'running') {
      handle.runner.pause()
      m.status = 'paused'
    } else {
      handle.runner.resume()
      m.status = 'running'
    }
  } else if (parallel && Number.isInteger(parallel) && parallel > 0 && parallel <= 12) s.parallel = parallel
  else if (s.status !== 'done') s.status = s.status === 'running' ? 'paused' : 'running'
  schedule()
  return true
})
await app.listen({ port: 4174, host: '127.0.0.1' })
console.log('ASA server ready')
