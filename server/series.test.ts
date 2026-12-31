import { expect, test } from 'vitest'
import type { Data } from '../src/types'
import { plan, type Plan } from './series'
const data: Data = {
  agents: ['a', 'b'].map((id) => ({ id, name: id, version: '1', strategy: 'greedy' })),
  games: ['X', 'Y'].map((title) => ({ title, map: { width: 1, height: 1, tiles: ['3'] } })),
  sims: [],
}
const input: Plan = {
  agents: ['a', 'b'],
  name: 'test',
  duration: 30,
  parallel: 2,
  repeats: 2,
  mode: 'direct',
  maps: ['X', 'Y'],
}
test('alternate maps for each repetition', () => {
  expect(plan(input, data).matches.map((m) => m.map)).toEqual(['X', 'Y', 'X', 'Y'])
})
test('pair each independent run before moving to another map', () => {
  expect(
    plan({ ...input, mode: 'independent', repeats: 1 }, data).matches.map((m) => [m.map, m.side]),
  ).toEqual([
    ['X', 0],
    ['X', 1],
    ['Y', 0],
    ['Y', 1],
  ])
})
test('refuse unknown maps and duplicate versions', () => {
  expect(() => plan({ ...input, maps: ['Z'] }, data)).toThrow()
  expect(() => plan({ ...input, agents: ['a', 'a'] }, data)).toThrow()
})
