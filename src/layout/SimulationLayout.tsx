import { Select } from 'antd'
import { Pause, Play } from 'lucide-react'
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom'
import { post } from '../api'
import { simulationPath, simulationTabs, title } from '../navigation'
import { MissingPage } from '../pages/MissingPage'
import type { Sim } from '../types'
import { Button } from '../ui/base/Button'
import { useWorkspace } from './AppLayout'
import { Page } from './WorkspaceLayout'

export function SimulationLayout() {
  const workspace = useWorkspace()
  const { simId } = useParams()
  const sim = workspace.data.sims.find((item) => item.id === simId)
  if (!sim) return <MissingPage heading="Simulation not found" back="/dashboard" />
  return <Outlet context={{ ...workspace, sim }} />
}

export const useSimulation = () => useOutletContext<ReturnType<typeof useWorkspace> & { sim: Sim }>()

export function SimulationTabsLayout() {
  const context = useSimulation()
  const { sim } = context
  const control = (options: { parallel?: number }) =>
    post('control', { sim: sim.id, ...options }).catch((error) => alert(error.message))

  return (
    <Page
      heading={sim.name}
      actions={
        <>
          <span className="cb-muted">
            {sim.matches.filter((match) => match.status === 'done').length} / {sim.matches.length} matches
          </span>
          {sim.status !== 'done' && (
            <div className="row push">
              <Select
                aria-label="Parallel matches"
                value={sim.parallel}
                options={Array.from({ length: 12 }, (_, index) => ({
                  label: index + 1 + ' parallel',
                  value: index + 1,
                }))}
                onChange={(parallel) => control({ parallel })}
              />
              <Button onClick={() => control({})}>
                {sim.status === 'running' ? (
                  <>
                    <Pause size={15} />
                    Pause queue
                  </>
                ) : (
                  <>
                    <Play size={15} />
                    Resume queue
                  </>
                )}
              </Button>
            </div>
          )}
        </>
      }
    >
      <nav className="segs" aria-label="Simulation views">
        <div className="seg route-tabs">
          {simulationTabs.map((tab) => (
            <NavLink key={tab} to={simulationPath(sim.id, tab)} end>
              {title(tab)}
            </NavLink>
          ))}
        </div>
      </nav>
      <Outlet context={context} />
    </Page>
  )
}
