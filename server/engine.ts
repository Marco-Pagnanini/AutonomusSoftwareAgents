import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { io, type Socket } from 'socket.io-client'
import type { Agent, Frame, Game, Trace } from '../src/types'

type MatchOptions = {
  game: Game
  agents: Agent[]
  durationMs: number
  onFrame(frame: Frame): void
}
type State = Pick<Frame, 'agents' | 'parcels' | 'crates'>
const require = createRequire(import.meta.url)
const activeChildren = new Set<ChildProcess>()
process.on('exit', () => {
  for (const child of activeChildren) child.kill('SIGKILL')
})

async function allocatePort() {
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  server.close()
  if (!address || typeof address === 'string') throw new Error('No available port')
  return address.port
}

async function identity(host: string, name: string, password?: string) {
  const response = await fetch(`${host}/api/tokens?name=${encodeURIComponent(name)}`, {
    headers: password ? { password } : {},
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error('Deliveroo.js refused player registration')
  return (await response.json()) as { token: string; payload: { id: string } }
}

export function runMatch({ game, agents, durationMs, onFrame }: MatchOptions) {
  const children: ChildProcess[] = []
  const traces: Trace[] = []
  let observer: Socket | undefined
  let failure: Error | undefined
  let paused = false
  let started = false
  let startedAt = 0
  let pausedAt = 0
  let deadline = 0
  const elapsed = () => Math.floor((paused ? pausedAt : performance.now()) - startedAt)

  function check() {
    if (failure) throw failure
  }

  function launch(label: string, args: string[], env: NodeJS.ProcessEnv, cwd?: string, ipc = false) {
    check()
    const child = spawn(process.execPath, args, {
      env,
      cwd,
      stdio: ipc ? ['ignore', 'ignore', 'ignore', 'ipc'] : 'ignore',
    })
    children.push(child)
    activeChildren.add(child)
    child.on('close', () => activeChildren.delete(child))
    child.on('error', (error) => {
      failure ??= error
    })
    child.on('exit', (code) => {
      failure ??= new Error(`${label} exited unexpectedly (${code})`)
    })
    return child
  }

  function signalAll(signal: NodeJS.Signals) {
    for (const child of children) {
      if (child.exitCode === null && !child.signalCode) child.kill(signal)
    }
  }

  async function play(directory: string) {
    const port = await allocatePort()
    const host = `http://127.0.0.1:${port}`
    const password = randomUUID()
    const file = join(directory, 'game.json')
    await writeFile(file, JSON.stringify({ npcs: [], ...game }))
    launch('Deliveroo.js', [require.resolve('@unitn-asa/deliveroo-js-backend'), '--game', file], {
      PORT: String(port),
      ADMIN_PASSWORD: password,
      SUPER_SECRET: randomUUID(),
      PATH: process.env.PATH,
    })
    deadline = performance.now() + 20000
    while (true) {
      check()
      if (performance.now() > deadline) throw new Error('Deliveroo.js failed to start')
      const response = await fetch(host + '/api/configs', { signal: AbortSignal.timeout(1000) }).catch(
        () => null,
      )
      if (response?.ok) {
        const { GAME } = (await response.json()) as { GAME: Game }
        if (JSON.stringify(GAME.map.tiles) !== JSON.stringify(game.map.tiles)) {
          throw new Error('Deliveroo.js did not load the requested map')
        }
        break
      }
      await sleep(80)
    }

    const admin = await identity(host, 'Observer', password)
    const players = await Promise.all(agents.map((agent) => identity(host, agent.name)))
    check()
    let state: State | undefined
    observer = io(host, { query: { token: admin.token }, transports: ['websocket'] })
    observer.on('sensing', (snapshot: State) => {
      if (!started || (!paused && elapsed() <= durationMs)) state = snapshot
    })
    observer.on('ping', (_data, ack) => ack?.())
    observer.on('controller', (status, { id }) => {
      if (status === 'disconnected' && players.some((p) => p.payload.id === id)) {
        failure = new Error('Agent disconnected')
      }
    })

    const ready = new Set<number>()
    const bots: ChildProcess[] = []
    agents.forEach((agent, index) => {
      const external = agent.strategy === 'external'
      if (external && (!agent.entry || !agent.cwd)) throw new Error('Missing external agent entry')
      const entry =
        agent.cwd && agent.entry
          ? resolve(agent.cwd, agent.entry)
          : fileURLToPath(new URL('./bot.ts', import.meta.url))
      const child = launch(
        agent.name,
        ['--import', require.resolve('tsx'), entry, ...(external ? [] : [agent.strategy])],
        {
          ...process.env,
          HOST: host,
          NAME: agent.name,
          TOKEN: players[index].token,
        },
        external ? agent.cwd : undefined,
        !external,
      )
      if (external) return
      bots.push(child)
      child.on('message', (message: 'ready' | Trace) => {
        if (message === 'ready') ready.add(index)
        else if (started && !paused && elapsed() <= durationMs) {
          traces.push({ ...message, time: elapsed(), agent: agent.id })
        }
      })
    })

    const playerIds = new Map(players.map((player, index) => [player.payload.id, agents[index].id]))
    const connected = () => players.every((p) => state?.agents.some((a) => a.id === p.payload.id))
    while (!connected() || ready.size !== bots.length || paused) {
      check()
      if (!paused && performance.now() > deadline) throw new Error('Timed out waiting for agent connection')
      await sleep(50)
    }

    function capture(time: number) {
      if (!state || !connected()) throw new Error('Player disconnected')
      const ordered = players.map((p) => state!.agents.find((a) => a.id === p.payload.id)!)
      const others = state.agents.filter((a) => !playerIds.has(a.id))
      const frame: Frame = {
        time,
        agents: [...ordered, ...others].map(({ id, name, x, y, score }) => ({
          id: playerIds.get(id) ?? id,
          name,
          x,
          y,
          score,
        })),
        parcels: state.parcels.map(({ x, y, reward, carriedBy }) => ({
          x,
          y,
          reward,
          carriedBy: carriedBy ? (playerIds.get(carriedBy) ?? carriedBy) : null,
        })),
        crates: state.crates,
        traces: traces.splice(0),
      }
      onFrame(frame)
      return ordered.map((a) => a.score)
    }

    startedAt = performance.now()
    started = true
    capture(0)
    for (const bot of bots) bot.send('start')
    while (true) {
      await sleep(50)
      check()
      if (paused) continue
      // Socket.IO may expire the observer's heartbeat while the server is suspended.
      if (!observer.connected) {
        observer.connect()
        const until = performance.now() + 5000
        while (!observer.connected) {
          check()
          if (performance.now() > until) throw new Error('Observer disconnected')
          await sleep(50)
        }
      }
      const time = Math.min(durationMs, elapsed())
      const scores = capture(time)
      if (time >= durationMs) return scores
    }
  }

  async function execute() {
    const directory = await mkdtemp(join(tmpdir(), 'asa-match-'))
    try {
      return await play(directory)
    } finally {
      observer?.disconnect()
      signalAll('SIGKILL')
      await rm(directory, { recursive: true, force: true })
    }
  }

  return {
    done: execute(),
    pause() {
      if (paused) return
      paused = true
      pausedAt = performance.now()
      if (started) signalAll('SIGSTOP')
    },
    resume() {
      if (!paused) return
      paused = false
      if (started) {
        startedAt += performance.now() - pausedAt
        signalAll('SIGCONT')
      } else {
        deadline += performance.now() - pausedAt
      }
    },
    stop() {
      failure = new Error('Match cancelled')
      signalAll('SIGKILL')
    },
  }
}
