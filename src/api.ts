import { QueryClient, useQuery } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import type { Data, Frame } from './types'
export const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: Infinity, structuralSharing: false } },
})
async function request(path: string, body?: unknown) {
  const res = await fetch(
    '/api/' + path,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-asa': '1' },
          body: JSON.stringify(body),
        },
  )
  if (!res.ok) throw Error((await res.json()).message)
  return res.headers.get('content-type')?.includes('application/json') ? res.json() : res.text()
}
export async function post(path: string, body: unknown) {
  const result = await request(path, body)
  await client.invalidateQueries({ queryKey: ['data'] })
  return result
}
export function useLibrary() {
  return useQuery<Data>({ queryKey: ['data'], queryFn: () => request('data') })
}
export function useFrames(id?: string) {
  return useQuery<Frame[]>({
    queryKey: ['frames', id],
    queryFn: () => request('frames/' + id),
    enabled: !!id,
    staleTime: 0,
  })
}
const socket = io()
socket.on('connect', () => client.invalidateQueries())
socket.on('library', (data: Data) => {
  client.setQueryData(['data'], data)
  // Refresh the persisted replay once after the last live update.
  for (const query of client.getQueryCache().findAll({ queryKey: ['frames'], type: 'active' })) {
    const id = query.queryKey[1]
    if (
      id &&
      data.sims.some((s) => s.matches.some((m) => m.id === id && m.status === 'done')) &&
      client.getQueryData(['latest', id])
    ) {
      client.removeQueries({ queryKey: ['latest', id], type: 'inactive' })
      void query.fetch()
    }
  }
})
socket.on('frame', (id: string, frame: Frame) => {
  client.setQueryData(['latest', id], frame)
  client.setQueryData<Frame[]>(['frames', id], (old) => old && [...old, frame])
})
export function useLatest(id: string) {
  return useQuery<Frame>({ queryKey: ['latest', id], enabled: false }).data
}
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    socket.disconnect()
  })
