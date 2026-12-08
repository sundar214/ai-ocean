import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import StatCard from './components/StatCard'
import WaterQualityPage from './pages/WaterQualityPage'

describe('AI Ocean Intelligence UI Components', () => {
  it('renders StatCard with title and value', () => {
    render(<StatCard title="Underwater Images" value={42} subtitle="Analyzed with YOLOv8" />)
    expect(screen.getByText('Underwater Images')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('renders WaterQualityPage form inputs and scientific disclaimer', () => {
    render(
      <MemoryRouter>
        <WaterQualityPage />
      </MemoryRouter>
    )
    expect(screen.getByText('Water Quality Prediction')).toBeInTheDocument()
    expect(screen.getByText('Temperature (°C)')).toBeInTheDocument()
    expect(screen.getByText(/historical GLODAPv2\.2023/i)).toBeInTheDocument()
  })
})
