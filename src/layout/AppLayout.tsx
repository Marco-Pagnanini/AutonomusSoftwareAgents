import { useState } from 'react'
import { ConfigProvider, theme } from 'antd'
import { Moon, Sun } from 'lucide-react'
import { Link, Outlet, useOutletContext } from 'react-router-dom'
import { useLibrary } from '../api'
import type { Agent, Data } from '../types'

function usePreference(key: string, fallback: string) {
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? fallback)
  return [
    value,
    (next: string) => {
      localStorage.setItem(key, next)
      setValue(next)
    },
  ] as const
}

export function AppLayout() {
  const { data, error } = useLibrary()
  const [tone, setTone] = usePreference('theme', 'light')
  const [palette, setPalette] = usePreference('palette', 'mono')
  const [parallel, setParallel] = usePreference('parallel', '2')
  const [agentId, selectAgent] = usePreference('dashboard-agent', '')
  const dark = tone === 'dark'

  if (!data) return <div className="cb pad">{error?.message ?? 'Connecting to ASA…'}</div>
  const versions = new Map(data.agents.map((agent) => [agent.id, agent]))
  for (const sim of data.sims)
    for (const agent of sim.agents) {
      if (!versions.has(agent.id)) versions.set(agent.id, agent)
    }
  const context = {
    data,
    versions,
    agentId,
    selectAgent,
    dark,
    toggleTheme: () => setTone(dark ? 'light' : 'dark'),
    palette,
    setPalette,
    parallel,
    setParallel,
  }
  return (
    <ConfigProvider
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          fontFamily: 'Urbanist, sans-serif',
          colorPrimary: dark ? '#90bce4' : '#233748',
          borderRadius: 13,
          controlHeight: 38,
        },
      }}
    >
      <div className="cb" data-theme={tone} data-palette={palette}>
        <div className="cb-mesh">
          <i />
          <i />
          <i />
        </div>
        <Outlet context={context} />
      </div>
    </ConfigProvider>
  )
}

export const useWorkspace = () =>
  useOutletContext<{
    data: Data
    versions: Map<string, Agent>
    agentId: string
    selectAgent: (id: string) => void
    dark: boolean
    toggleTheme: () => void
    palette: string
    setPalette: (value: string) => void
    parallel: string
    setParallel: (value: string) => void
  }>()

export function Brand({ dark, toggleTheme }: Pick<ReturnType<typeof useWorkspace>, 'dark' | 'toggleTheme'>) {
  return (
    <div className="row brand">
      <Link to="/" className="home-mark row" aria-label="Agent selection">
        <svg width="36" height="36" viewBox="0 0 24 24">
          <circle cx="8" cy="8" r="4" fill="currentColor" />
          <rect x="13" y="13" width="7" height="7" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 8h4v5" fill="none" stroke="currentColor" strokeDasharray="2 2" />
        </svg>
        ASA
      </Link>
      <button className="icb push" aria-label="Switch theme" onClick={toggleTheme}>
        {dark ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </div>
  )
}
