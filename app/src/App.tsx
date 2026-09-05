import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DashboardProvider } from './lib/dashboardStore'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import SearchResults from './pages/SearchResults'
import Settings from './pages/Settings'
import PipelinePage from './pipeline/PipelinePage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/dashboard"
          element={
            <DashboardProvider>
              <Dashboard />
            </DashboardProvider>
          }
        />
        <Route path="/pipeline" element={<PipelinePage />} />
        <Route path="/search" element={<SearchResults />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
