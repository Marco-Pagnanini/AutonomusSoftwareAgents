export const simulationTabs = ['overview', 'matches', 'statistics', 'report'] as const
export type SimulationTab = (typeof simulationTabs)[number]

export const dashboardPath = (agentId: string) => '/dashboard/' + encodeURIComponent(agentId)
export const simulationPath = (id: string, tab: SimulationTab = 'overview') =>
  '/simulations/' + id + '/' + tab
export const matchPath = (simulationId: string, matchId: string) =>
  simulationPath(simulationId, 'matches') + '/' + matchId
export const title = (name: string) => name[0].toUpperCase() + name.slice(1)
