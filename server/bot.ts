import { createRequire } from 'node:module'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'

type Point = { x: number; y: number }
type Tile = Point & { type: string }
type Perception = {
  self: Point & { id: string }
  agents: Point[]
  parcels: (Point & { carriedBy?: string })[]
}
type Client = {
  map: Promise<{ tiles: Tile[] }>
  me: Promise<Point>
  connect(): void
  onSensing(fn: (view: Perception) => void): void
  emitMove(direction: string): Promise<unknown>
  emitPickup(): Promise<unknown>
  emitPutdown(): Promise<unknown>
}

// The upstream SDK is JavaScript and ships without TypeScript declarations.
const { DjsConnect } = createRequire(import.meta.url)('@unitn-asa/deliveroo-js-sdk')
const client: Client = DjsConnect(process.env.HOST, process.env.TOKEN, process.env.NAME, false)
const key = (point: Point) => `${Math.round(point.x)},${Math.round(point.y)}`
const steps = [
  { direction: 'up', x: 0, y: 1, forbidden: '↓' },
  { direction: 'down', x: 0, y: -1, forbidden: '↑' },
  { direction: 'left', x: -1, y: 0, forbidden: '→' },
  { direction: 'right', x: 1, y: 0, forbidden: '←' },
]
const terrain = new Map<string, string>()
let view: Perception
client.onSensing((state) => {
  view = state
})
client.connect()
const [{ tiles }] = await Promise.all([client.map, client.me])
for (const tile of tiles) terrain.set(key(tile), tile.type)

function chooseMove(targets: Point[]) {
  const visited = new Set([key(view.self), ...view.agents.map(key)])
  const goals = new Set(targets.map(key))
  const queue = [{ x: view.self.x, y: view.self.y, first: '' }]
  const exits: string[] = []
  // BFS records only the first step, since the world may change after each move.
  for (const point of queue) {
    for (const step of steps) {
      const next = { x: point.x + step.x, y: point.y + step.y, first: point.first || step.direction }
      const id = key(next)
      const tile = terrain.get(id)
      if (!tile || tile === '0' || tile === step.forbidden || visited.has(id)) continue
      visited.add(id)
      if (!point.first) exits.push(step.direction)
      if (goals.has(id)) return next.first
      if (goals.size) queue.push(next)
    }
  }
  return exits[Math.floor(Math.random() * exits.length)]
}

async function act() {
  const { self, parcels } = view
  if (!Number.isInteger(self.x) || !Number.isInteger(self.y)) return
  const carrying = parcels.some((p) => p.carriedBy === self.id)
  const free = parcels.filter((p) => !p.carriedBy)
  function trace(intention: string, action: string) {
    const options = ['Search', 'Collect', 'Deliver', 'Wander', 'Wait']
    process.send?.({
      beliefs: [
        `Position ${key(self)}`,
        `${free.length} visible parcels`,
        carrying ? 'Carrying a parcel' : 'Empty hands',
      ],
      options,
      intention,
      action,
    })
  }
  if (carrying && terrain.get(key(self)) === '2') {
    trace('Deliver', 'putdown')
    return client.emitPutdown()
  }
  if (!carrying && free.some((p) => key(p) === key(self))) {
    trace('Collect', 'pickup')
    return client.emitPickup()
  }

  const destinations = carrying
    ? tiles.filter((t) => t.type === '2')
    : free.length
      ? free
      : tiles.filter((t) => t.type === '1')
  const random = process.argv[2] === 'random'
  const move = chooseMove(random ? [] : destinations)
  const intention = random ? 'Wander' : carrying ? 'Deliver' : free.length ? 'Collect' : 'Search'
  trace(move ? intention : 'Wait', move ?? 'wait')
  if (move) await client.emitMove(move)
}

if (process.send) {
  const start = once(process, 'message')
  process.send('ready')
  await start
}
while (true) {
  // A timed-out acknowledgement may still have changed the world. Read the next perception.
  await act().catch(() => undefined)
  await sleep(65)
}
