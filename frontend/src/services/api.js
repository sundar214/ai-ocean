import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 60000,
})

export const oceanApi = {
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

  // Coral Reef Analysis: classification result
  classifyCoral: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api
      .post('/api/coral/classify', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },

  // Coral Reef Analysis: condition assessment
  predictDamage: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api
      .post('/api/damage/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },

  // Module 3: Water Quality Prediction
  predictWaterQuality: (payload) =>
    api.post('/api/water-quality/predict', payload).then((r) => r.data),
  getWaterQualityHistory: (page = 1, pageSize = 15) =>
    api.get('/api/water-quality/history', { params: { page, page_size: pageSize } }).then((r) => r.data),
}

export default api
