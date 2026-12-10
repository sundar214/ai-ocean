import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, it, expect, vi } from 'vitest'
import StatCard from './components/StatCard'
import CoralAnalysisPage from './pages/CoralAnalysisPage'
import WaterQualityPage from './pages/WaterQualityPage'
import DashboardLayout from './layouts/DashboardLayout'
import OverviewPage from './pages/OverviewPage'
import { oceanApi } from './services/api'

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL')

describe('AI Ocean Intelligence UI Components', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    if (originalCreateObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL)
    } else {
      delete URL.createObjectURL
    }
  })

  it('renders StatCard with title and value', () => {
    render(<StatCard title="Underwater Images" value={42} subtitle="Analyzed with YOLOv8" />)
    expect(screen.getByText('Underwater Images')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('renders WaterQualityPage form inputs and scientific disclaimer', async () => {
    const getHistory = vi.spyOn(oceanApi, 'getWaterQualityHistory').mockResolvedValue({ items: [] })
    render(
      <MemoryRouter>
        <WaterQualityPage />
      </MemoryRouter>
    )
    await waitFor(() => expect(getHistory).toHaveBeenCalled())
    expect(screen.getByText('Water Quality Prediction')).toBeInTheDocument()
    expect(screen.getByText('Temperature (°C)')).toBeInTheDocument()
    expect(screen.getByText(/historical GLODAPv2\.2023/i)).toBeInTheDocument()
  })

  it('shows three module cards instead of dashboard charts on the home page', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: 'AI Ocean Intelligence' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Underwater Object Detection/ })).toHaveAttribute('href', '/detection')
    expect(screen.getByRole('link', { name: /Coral Reef Analysis/ })).toHaveAttribute('href', '/coral')
    expect(screen.getByRole('link', { name: /Water Quality Prediction/ })).toHaveAttribute('href', '/water-quality')
    expect(screen.queryByText('Detected Underwater Object Categories')).not.toBeInTheDocument()
    expect(screen.queryByText('Coral Health & Damage Distribution')).not.toBeInTheDocument()
    expect(screen.queryByText(/Recent Water Quality Predictions/)).not.toBeInTheDocument()
    expect(screen.queryByText('Recent Activity')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeInTheDocument()
  })

  it('runs coral classification and condition analysis for the same uploaded image', async () => {
    const classification = {
      predicted_class: 'CORAL_BL',
      confidence: 0.92,
      probabilities: { CORAL: 0.08, CORAL_BL: 0.92 },
      processing_time_ms: 120,
      model_version: 'classifier-v1',
    }
    const condition = {
      predicted_category: 'BLEACHED',
      confidence: 0.87,
      probabilities: { HEALTHY: 0.13, BLEACHED: 0.87 },
      processing_time_ms: 95,
      model_version: 'damage-v1',
      limitation_note: 'Image-level assessment only.',
    }
    const classifyCoral = vi.spyOn(oceanApi, 'classifyCoral').mockResolvedValue(classification)
    const predictDamage = vi.spyOn(oceanApi, 'predictDamage').mockResolvedValue(condition)
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:coral-image'),
    })

    render(<CoralAnalysisPage />)
    const image = new File(['coral image'], 'reef.jpg', { type: 'image/jpeg' })
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [image] } })
    fireEvent.click(screen.getByRole('button', { name: 'Analyze Coral Image' }))

    expect(await screen.findByText('CORAL_BL', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('BLEACHED', { selector: 'p' })).toBeInTheDocument()
    expect(classifyCoral).toHaveBeenCalledWith(image)
    expect(predictDamage).toHaveBeenCalledWith(image)
    await waitFor(() => expect(screen.getByText('Image-level assessment only.')).toBeInTheDocument())
  })
})
