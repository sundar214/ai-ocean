import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 60000,
})

export const oceanApi = {
  // System
  getHealth: () => api.get('/api/health').then((r) => r.data),
  getModelsStatus: () => api.get('/api/models/status').then((r) => r.data),

  // Dashboard
  getDashboardOverview: () => api.get('/api/dashboard/overview').then((r) => r.data),
  getRecentActivity: (limit = 15) =>
    api.get('/api/dashboard/recent-activity', { params: { limit } }).then((r) => r.data),
  getDashboardAnalytics: () => api.get('/api/dashboard/analytics').then((r) => r.data),

  // Module 1: Underwater Object Detection
  predictDetection: (file, conf = 0.25) => {
    const formData = new FormData()
    formData.append('file', file)
    return api
      .post('/api/detection/predict', formData, {
        params: { conf },
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },
  getDetectionHistory: (page = 1, pageSize = 15) =>
    api.get('/api/detection/history', { params: { page, page_size: pageSize } }).then((r) => r.data),

  // Module 2: Coral Reef Classification
  classifyCoral: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api
      .post('/api/coral/classify', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },
  getCoralHistory: (page = 1, pageSize = 15) =>
    api.get('/api/coral/history', { params: { page, page_size: pageSize } }).then((r) => r.data),

  // Module 3: Coral Damage Detection
  predictDamage: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api
      .post('/api/damage/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },
  getDamageHistory: (page = 1, pageSize = 15) =>
    api.get('/api/damage/history', { params: { page, page_size: pageSize } }).then((r) => r.data),

  // Module 4: Water Quality Prediction
  predictWaterQuality: (payload) =>
    api.post('/api/water-quality/predict', payload).then((r) => r.data),
  getWaterQualityHistory: (page = 1, pageSize = 15) =>
    api.get('/api/water-quality/history', { params: { page, page_size: pageSize } }).then((r) => r.data),
  getWaterQualityMetrics: () => api.get('/api/water-quality/metrics').then((r) => r.data),

  // Ocean Map
  getOceanLocations: (limit = 300) =>
    api.get('/api/ocean/locations', { params: { limit } }).then((r) => r.data),
  getOceanMeasurements: (params) =>
    api.get('/api/ocean/measurements', { params }).then((r) => r.data),
}

export default api
