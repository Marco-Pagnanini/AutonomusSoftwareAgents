import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Select } from 'antd'
import {
  Bot,
  BrainCircuit,
  ChartNoAxesColumn,
  ChevronRight,
  FileText,
  LayoutGrid,
  Map,
  Menu,
  Plus,
  Settings,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { dashboardPath, simulationPath, simulationTabs, title } from '../navigation'
import { Brand, useWorkspace } from './AppLayout'

const pages = [
  ['/agents', 'Agents', Bot],
  ['/brain', 'Brain', BrainCircuit],
  ['/maps', 'Maps', Map],
  ['/analytics', 'Analytics', ChartNoAxesColumn],
  ['/reports', 'Reports', FileText],
] as const

const MenuContext = createContext(() => {})

export function Page({
  heading,
  actions,
  children,
}: {
  heading: string
  actions?: ReactNode
  children?: ReactNode
}) {
  const openMenu = useContext(MenuContext)
  return (
    <>
      <header className="row">
        <button className="menu icb" aria-label="Menu" onClick={openMenu}>
          <Menu />
        </button>
        <h1 className="fig">{heading}</h1>
        {actions}
      </header>
      {children}
    </>
  )
}

export function WorkspaceLayout() {
  const workspace = useWorkspace()
  const { data, versions, agentId, selectAgent } = workspace
  const { simId, dashboardAgentId } = useParams()
  const agent = versions.get(dashboardAgentId ?? '') ?? versions.get(agentId) ?? data.agents[0]
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [expansion, setExpansion] = useState<{ route?: string; open: string }>()
  const [mobileOpenAt, setMobileOpenAt] = useState('')
  const main = useRef<HTMLElement>(null)
  const menuOpen = mobileOpenAt === pathname
  useLayoutEffect(() => {
    main.current?.scrollTo(0, 0)
  }, [pathname, search])
  const sims =
    dashboardAgentId && agent
      ? data.sims.filter((sim) =>
          sim.agents.some((candidate) => candidate.id === agent.id && candidate.version === agent.version),
        )
      : data.sims

  return (
    <>
      <button
        aria-label="Close navigation"
        className={'scrim ' + (menuOpen ? 'on' : '')}
        onClick={() => setMobileOpenAt('')}
      />
      <aside
        className={'side ' + (menuOpen ? 'open-side' : '')}
        onClick={(event) => {
          if ((event.target as Element).closest('a')) setMobileOpenAt('')
        }}
      >
        <Brand {...workspace} />
        <label className="agent-switch lab">
          Dashboard agent
          <Select
            aria-label="Dashboard agent"
            showSearch
            optionFilterProp="label"
            value={agent?.id}
            options={Array.from(versions.values(), (item) => ({
              value: item.id,
              label: item.name + ' · ' + item.version + (data.agents.includes(item) ? '' : ' · Archived'),
            }))}
            onChange={(id) => {
              selectAgent(id)
              setMobileOpenAt('')
              navigate(dashboardPath(id))
            }}
          />
        </label>
        <Link
          to={
            agent && data.agents.includes(agent)
              ? '/simulations/new?agent=' + encodeURIComponent(agent.id)
              : '/simulations/new'
          }
          className="cb-btn cb-btn-ink create"
        >
          <Plus size={17} />
          New Simulation
        </Link>
        <NavLink to={agent ? dashboardPath(agent.id) : '/dashboard'} className="nav">
          <LayoutGrid size={17} />
          Dashboard
        </NavLink>
        {pages.map(([path, label, Icon]) => (
          <NavLink key={path} to={path} className="nav">
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
        <p className="cb-faint group-label">Simulations</p>
        {sims.map((sim) => {
          const open = (expansion?.route === simId ? (expansion?.open ?? simId) : simId) === sim.id
          return (
            <div key={sim.id}>
              <button
                className="nav sim-link"
                aria-expanded={open}
                onClick={() => setExpansion({ route: simId, open: open ? '' : sim.id })}
              >
                <ChevronRight size={14} />
                <span>
                  {sim.name}
                  <small>
                    {sim.status} · {sim.matches.filter((match) => match.status === 'done').length}/
                    {sim.matches.length}
                  </small>
                </span>
              </button>
              {open &&
                simulationTabs.map((tab) => (
                  <NavLink key={tab} to={simulationPath(sim.id, tab)} className="nav sub">
                    {title(tab)}
                  </NavLink>
                ))}
            </div>
          )
        })}
        <NavLink to="/settings" className="nav" style={{ marginTop: 'auto' }}>
          <Settings size={17} />
          Settings
        </NavLink>
      </aside>
      <main ref={main} className="main">
        <div className="page">
          <MenuContext.Provider value={() => setMobileOpenAt(pathname)}>
            <Outlet context={workspace} />
          </MenuContext.Provider>
        </div>
      </main>
    </>
  )
}
