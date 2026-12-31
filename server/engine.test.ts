import { expect, test } from 'vitest'
import type { Frame } from '../src/types'
import { runMatch } from './engine'

const game = {
  title: 'Test',
  map: { width: 4, height: 2, tiles: ['2 3 3 3', '1 3 3 3'] },
  parcels: { generation_event: '1s', decaying_event: 'infinite', max: 2, reward_avg: 10, reward_variance: 0 },
  player: { observation_distance: -1, movement_duration: 50, capacity: 1 },
}
const greedy = { id: 'a', name: 'Greedy', version: '1', strategy: 'greedy' } as const
const random = { id: 'b', name: 'Random', version: '1', strategy: 'random' } as const

test('real Deliveroo.js isolated matches report scores in roster order and replay decisions', async () => {
  const frames: Frame[] = []
  const match = runMatch({
    game,
    agents: [greedy],
    durationMs: 2000,
    onFrame(frame) {
      frames.push(frame)
      if (frame.time === 0) {
        match.pause()
        setTimeout(match.resume, 250)
      }
    },
  })
  const duel = runMatch({
    game,
    agents: [random, greedy],
    durationMs: 500,
    onFrame(frame) {
      expect(frame.agents.map((a) => a.id)).toEqual(['b', 'a'])
    },
  })
  const [[score], pair] = await Promise.all([match.done, duel.done])
  expect(score).toBeGreaterThan(0)
  expect(frames.at(-1)?.time).toBe(2000)
  expect(frames.at(-1)?.agents[0].score).toBe(score)
  expect(frames.some((f) => f.traces?.some((t) => t.action === 'putdown'))).toBe(true)
  expect(pair).toHaveLength(2)
}, 30000)

test('external entry receives identity, can be cancelled and cleans up', async () => {
  const match = runMatch({
    game,
    agents: [{ ...greedy, strategy: 'external', cwd: process.cwd(), entry: 'server/bot.ts' }],
    durationMs: 2000,
    onFrame(frame) {
      expect(frame.agents[0].id).toBe(greedy.id)
      match.stop()
    },
  })
  await expect(match.done).rejects.toThrow('Match cancelled')
}, 30000)
