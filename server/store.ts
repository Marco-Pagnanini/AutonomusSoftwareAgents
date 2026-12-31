import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { loadGame } from '@unitn-asa/deliveroo-js-assets/games.js'
import type { Data, Frame, Agent } from '../src/types'
mkdirSync('.asa', { recursive: true })
const db = new DatabaseSync('.asa/asa.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, body BLOB)')
const write = db.prepare('INSERT OR REPLACE INTO records VALUES (?,?)')
function read(id: string) {
  const row = db.prepare('SELECT body FROM records WHERE id=?').get(id)
  return row && JSON.parse(gunzipSync(row.body as Uint8Array).toString())
}
export function save(id: string, value: unknown) {
  write.run(id, gzipSync(JSON.stringify(value), { level: 1 }))
}
export function replay(id: string): Frame[] {
  return read(id) ?? []
}
const builtin = [
  'empty_10',
  'two_obstacles',
  'crossroads',
  'circuit',
  'hallway',
  'atom',
  'comb',
  'diagonals',
  'wide_paths',
]
export const data: Data = read('library') ?? {
  games: await Promise.all(builtin.map((name) => loadGame(name))),
  sims: [],
  agents: [],
}
// Keep the exact built-in source available to queued matches after an edit.
export function syncAgents() {
  const source = readFileSync('server/bot.ts')
  const version = createHash('sha256').update(source).digest('hex').slice(0, 10)
  const cwd = resolve('.asa/versions', version)
  mkdirSync(cwd, { recursive: true })
  const entry = 'bot.ts'
  if (!existsSync(resolve(cwd, entry))) writeFileSync(resolve(cwd, entry), source)
  const previous = data.agents.filter((a) => a.strategy !== 'external' && a.entry && a.version !== version)
  const external: Agent[] = existsSync('.asa/agents.json')
    ? JSON.parse(readFileSync('.asa/agents.json', 'utf8'))
    : []
  data.agents = [
    { name: 'Greedy', strategy: 'greedy', version, cwd, entry, id: 'greedy-' + version },
    { name: 'Random', strategy: 'random', version, cwd, entry, id: 'random-' + version },
    ...previous,
    ...external,
  ]
}
syncAgents()
for (const sim of data.sims)
  if (sim.status !== 'done') {
    sim.status = 'paused'
    for (const m of sim.matches) if (['paused', 'running'].includes(m.status)) m.status = 'queued'
  }
