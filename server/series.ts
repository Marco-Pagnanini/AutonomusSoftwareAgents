import { randomUUID } from 'node:crypto'
import type { Data, Match, Sim } from '../src/types'
export type Plan = Pick<Sim, 'name' | 'duration' | 'parallel' | 'maps' | 'mode'> & {
  agents: string[]
  repeats: number
}
export function plan(input: Plan, data: Data): Sim {
  const { duration, parallel, repeats, mode, maps } = input
  const agents = input.agents.map((id) => data.agents.find((a) => a.id === id)!)
  if (
    agents[0] === agents[1] ||
    agents.length !== 2 ||
    agents.some((a) => !a) ||
    !input.name.trim() ||
    !['direct', 'independent'].includes(mode)
  )
    throw Error('Select two agents, a name and a mode')
  if (
    !maps.length ||
    new Set(maps).size !== maps.length ||
    maps.some((m) => !data.games.some((g) => g.title === m))
  )
    throw Error('Select valid maps')
  if (
    ![duration, parallel, repeats].every((n) => Number.isSafeInteger(n) && n > 0) ||
    parallel > 12 ||
    duration > 86400 ||
    repeats * maps.length > 10000
  )
    throw Error('Use up to 12 concurrent games, 24 hours and 10,000 comparisons per series')
  const matches: Match[] = []
  for (let i = 0; i < repeats; i++)
    for (const map of maps) {
      for (const side of mode === 'direct' ? [undefined] : ([0, 1] as const))
        matches.push({ id: randomUUID(), n: matches.length + 1, map, side, status: 'queued', scores: [] })
    }
  return {
    id: randomUUID(),
    name: input.name.trim(),
    agents,
    duration,
    parallel,
    mode,
    maps,
    matches,
    status: 'running',
    created: Date.now(),
  }
}
