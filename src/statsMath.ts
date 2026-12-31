import type { Agent, Sim } from './types'
export type Result = { map: string; a: number; b: number }
export const label = (agent: Agent) => agent.name + ' ' + agent.version
export const modes = {
  direct: {
    label: 'Head-to-head',
    unit: ['match', 'matches'],
    help: 'Both agents play in the same match and compete for the same parcels. The higher score wins.',
  },
  independent: {
    label: 'Independent',
    unit: ['comparison', 'comparisons'],
    help: 'Each agent plays alone on the same map, in its own match. The two scores are then compared.',
  },
}
export const modeOptions = (['direct', 'independent'] as const).map((value) => ({
  value,
  label: modes[value].label,
}))
export const percent = (n: number) => Math.round(n * 100) + '%'
// Keep the original pairs even if one side failed or finished out of order.
export function results(sim: Pick<Sim, 'mode' | 'matches'>): Result[] {
  const rows: Result[] = []
  const solo = sim.mode === 'independent'
  for (let i = 0; i < sim.matches.length; i += solo ? 2 : 1) {
    const first = sim.matches[i],
      second = solo ? sim.matches[i + 1] : first
    if (first.status !== 'done' || second?.status !== 'done' || first.map !== second.map) continue
    const a = first.scores[0],
      b = second.scores[solo ? 0 : 1]
    if (Number.isFinite(a) && Number.isFinite(b)) rows.push({ map: first.map, a, b })
  }
  return rows
}

export function summary(rows: Result[]) {
  const n = rows.length
  const wins = rows.filter((r) => r.a > r.b).length
  const losses = rows.filter((r) => r.b > r.a).length
  const average = (k: 'a' | 'b') => rows.reduce((total, row) => total + row[k], 0) / (n || 1)
  const rate = wins / (n || 1)
  // Wilson score interval for the first agent's win proportion, including ties.
  const z = 1.96,
    denom = n + z * z
  const mid = (wins + (z * z) / 2) / denom
  const radius = (z * Math.sqrt(n * rate * (1 - rate) + (z * z) / 4)) / denom
  return {
    n,
    wins,
    losses,
    draws: n - wins - losses,
    rate,
    a: average('a'),
    b: average('b'),
    ci: n ? percent(mid - radius) + ' – ' + percent(mid + radius) : '—',
  }
}

export function verdict(sim: Sim, r: ReturnType<typeof summary>) {
  if (!r.n) return 'Waiting for results'
  if (r.wins === r.losses) return 'Even on wins'
  const leader = sim.agents[r.wins > r.losses ? 0 : 1]
  return label(leader) + ' leads by ' + Math.abs(r.wins - r.losses)
}

export function groups<T>(items: T[], max: number) {
  const size = Math.min(max, items.length)
  return Array.from({ length: size }, (_, i) => {
    const left = Math.round((i * items.length) / size),
      right = Math.round(((i + 1) * items.length) / size)
    return {
      name: left + 1 === right ? String(right) : left + 1 + '–' + right,
      items: items.slice(left, right),
    }
  })
}

export function csv(sim: Sim) {
  const quote = (value: unknown) =>
    '"' +
    String(value ?? '')
      .replace(/^(?=[=+@-])/, "'")
      .replaceAll('"', '""') +
    '"'
  return [
    ['match', 'map', 'status', 'agent_a', 'score_a', 'agent_b', 'score_b', 'mode', 'error'],
    ...sim.matches.map((m) => [
      m.n,
      m.map,
      m.status,
      label(sim.agents[0]),
      m.side === 1 ? '' : m.scores[0],
      label(sim.agents[1]),
      m.side === 0 ? '' : m.scores.at(-1),
      sim.mode,
      m.error,
    ]),
  ]
    .map((row) => row.map(quote).join(','))
    .join('\r\n')
}

export function agentSeries(sims: Sim[], agent: Agent, mode: Sim['mode']) {
  return sims
    .filter((s) => s.mode === mode)
    .flatMap((sim) => {
      const side = sim.agents.findIndex((a) => a.id === agent.id && a.version === agent.version)
      if (side < 0) return []
      const rows = results(sim)
      return [
        {
          sim,
          opponent: sim.agents[1 - side],
          rows: side === 0 ? rows : rows.map(({ map, a, b }) => ({ map, a: b, b: a })),
        },
      ]
    })
}
