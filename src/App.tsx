import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layout/AppLayout'
import { SimulationLayout, SimulationTabsLayout } from './layout/SimulationLayout'
import { WorkspaceLayout } from './layout/WorkspaceLayout'
import { AgentsPage } from './pages/AgentsPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { BrainPage } from './pages/BrainPage'
import { DashboardIndex, DashboardPage } from './pages/DashboardPage'
import { LaunchPage } from './pages/LaunchPage'
import { MissingPage } from './pages/MissingPage'
import { MapsPage } from './pages/MapsPage'
import { NewSimulationPage } from './pages/NewSimulationPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { MatchPage } from './pages/simulation/MatchPage'
import { MatchesPage } from './pages/simulation/MatchesPage'
import { OverviewPage } from './pages/simulation/OverviewPage'
import { ReportPage } from './pages/simulation/ReportPage'
import { StatisticsPage } from './pages/simulation/StatisticsPage'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<LaunchPage />} />
          <Route element={<WorkspaceLayout />}>
            <Route path="dashboard" element={<DashboardIndex />} />
            <Route path="dashboard/:dashboardAgentId" element={<DashboardPage />} />
            <Route path="agents" element={<AgentsPage />} />
            <Route path="maps" element={<MapsPage />} />
            <Route path="brain" element={<BrainPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="simulations/new" element={<NewSimulationPage />} />
            <Route path="simulations/:simId" element={<SimulationLayout />}>
              <Route index element={<Navigate to="overview" replace />} />
              <Route element={<SimulationTabsLayout />}>
                <Route path="overview" element={<OverviewPage />} />
                <Route path="matches" element={<MatchesPage />} />
                <Route path="statistics" element={<StatisticsPage />} />
                <Route path="report" element={<ReportPage />} />
              </Route>
              <Route path="matches/:matchId" element={<MatchPage />} />
              <Route path="matches/:matchId/brain" element={<MatchPage brain />} />
            </Route>
            <Route path="*" element={<MissingPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
