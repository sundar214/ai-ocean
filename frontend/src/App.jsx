import { BrowserRouter, Routes, Route } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import OverviewPage from './pages/OverviewPage'
import DetectionPage from './pages/DetectionPage'
import CoralClassificationPage from './pages/CoralClassificationPage'
import CoralDamagePage from './pages/CoralDamagePage'
import WaterQualityPage from './pages/WaterQualityPage'
import OceanMapPage from './pages/OceanMapPage'
import ModelPerformancePage from './pages/ModelPerformancePage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="detection" element={<DetectionPage />} />
          <Route path="coral" element={<CoralClassificationPage />} />
          <Route path="damage" element={<CoralDamagePage />} />
          <Route path="water-quality" element={<WaterQualityPage />} />
          <Route path="ocean-map" element={<OceanMapPage />} />
          <Route path="models" element={<ModelPerformancePage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
