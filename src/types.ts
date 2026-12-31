export type Game = {
  title: string
  map: { width: number; height: number; tiles: string[] }
  [key: string]: unknown
}
export type Agent = {
  id: string
  name: string
  version: string
  strategy: 'greedy' | 'random' | 'external'
  cwd?: string
  entry?: string
}
export type Trace = {
  time: number
  agent: string
  beliefs: string[]
  options: string[]
  intention: string
  action: string
}
export type Frame = {
  time: number
  agents: { id: string; name: string; x: number; y: number; score: number }[]
  parcels: { x: number; y: number; reward: number; carriedBy?: string | null }[]
  crates: { x: number; y: number }[]
  traces?: Trace[]
}
export type Match = {
  id: string
  n: number
  map: string
  status: 'queued' | 'running' | 'paused' | 'done' | 'error'
  scores: number[]
  side?: 0 | 1
  error?: string
}
export type Sim = {
  id: string
  name: string
  agents: Agent[]
  maps: string[]
  mode: 'direct' | 'independent'
  duration: number
  parallel: number
  matches: Match[]
  status: 'running' | 'paused' | 'done'
  created: number
}
export type Data = { games: Game[]; agents: Agent[]; sims: Sim[] }
