import { describe, expect, it } from 'vitest'
import type { Match, Sim } from './types'
import { results, summary, csv, agentSeries } from './statsMath'

const match = (n: number, scores: number[], status: Match['status'] = 'done'): Match => ({
  id: String(n),
  n,
  map: 'A',
  scores,
  status,
})
describe('Simulation results', () => {
  it('includes draws in the denominator, excluding unfinished and failed games', () => {
    const r = results({
      mode: 'direct',
      matches: [match(1, [2, 1]), match(2, [1, 1]), match(3, [0, 0], 'running'), match(4, [1, 2], 'error')],
    })
    expect(summary(r)).toEqual({
      n: 2,
      wins: 1,
      losses: 0,
      draws: 1,
      a: 1.5,
      b: 1,
      rate: 0.5,
      ci: '9% – 91%',
    })
  })
  it('keeps scheduled pairs when a solo run fails', () => {
    const matches = [match(1, [20]), match(2, [], 'error'), match(3, [4]), match(4, [10]), match(5, [5])]
    expect(results({ mode: 'independent', matches })).toEqual([{ map: 'A', a: 4, b: 10 }])
  })
  it('does not imply confidence without observations', () => expect(summary([]).ci).toBe('—'))
  it('quotes CSV and attributes the second solo score correctly', () => {
    const row = { ...match(2, [6]), side: 1, map: 'A,"B"' }
    const sim = {
      mode: 'independent',
      matches: [row],
      agents: [
        { name: 'a', version: '1' },
        { name: 'b', version: '2' },
      ],
    } as Sim
    expect(csv(sim)).toContain('"A,""B""","done","a 1","","b 2","6"')
  })
})

describe('Agent dashboard', () => {
  const first = { id: 'a', name: 'First', version: '1', strategy: 'greedy' } as const
  const second = { ...first, id: 'b', name: 'Second' }
  const duel = {
    agents: [first, second],
    mode: 'direct',
    matches: [match(1, [3, 10]), match(2, [1, 1])],
  } as Sim
  const solo = { ...duel, mode: 'independent', matches: [match(1, [8]), match(2, [4]), match(3, [8])] } as Sim
  it('scores the selected version in either slot without mixing modes or other versions', () => {
    const other = { ...duel, agents: [first, { ...second, version: '2' }] }
    const rows = agentSeries([duel, other, solo], second, 'direct').flatMap((s) => s.rows)
    expect(summary(rows)).toMatchObject({ wins: 1, losses: 0, draws: 1, a: 5.5, rate: 0.5 })
    expect(summary(agentSeries([duel], first, 'direct')[0].rows)).toMatchObject({
      wins: 0,
      losses: 1,
      draws: 1,
      a: 2,
    })
  })
  it('counts completed independent pairs only and attributes B its own score', () => {
    expect(agentSeries([solo, duel], second, 'independent')[0].rows).toEqual([{ map: 'A', a: 4, b: 8 }])
    expect(agentSeries([solo], { ...first, id: 'unseen' }, 'independent')).toEqual([])
  })
})
