import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ColonyProvider } from './lib/colonyStore'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import SearchResults from './pages/SearchResults'
import PipelinePage from './pipeline/PipelinePage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/dashboard"
          element={
            <ColonyProvider>
              <Dashboard />
            </ColonyProvider>
          }
        />
        <Route path="/pipeline" element={<PipelinePage />} />
        <Route path="/search" element={<SearchResults />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
