import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import OverviewPage from './pages/OverviewPage'
import DetectionPage from './pages/DetectionPage'
import CoralAnalysisPage from './pages/CoralAnalysisPage'
import WaterQualityPage from './pages/WaterQualityPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="detection" element={<DetectionPage />} />
          <Route path="coral" element={<CoralAnalysisPage />} />
          <Route path="water-quality" element={<WaterQualityPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
