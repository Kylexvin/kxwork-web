// src/main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios'
import { toast } from 'sonner'

import App from './app/App'

import './styles/variables.css'
import './styles/global.css'
import './styles/layout.css'
import './styles/components.css'

// ------------------------------------------------------------
// AXIOS GLOBAL CONFIG
// ------------------------------------------------------------
axios.defaults.baseURL =
  import.meta.env.VITE_API_URL || 'https://kxbyte.onrender.com/api/v1'
axios.defaults.headers.common['Content-Type'] = 'application/json'
axios.defaults.withCredentials = true

const SUBSCRIPTION_CODES = {
  SUBSCRIPTION_EXPIRED: 'Your subscription has expired. Contact KxByte to renew.',
  SUBSCRIPTION_GRACE_READONLY: 'Read-only mode. Renew to restore write access.',
  SUBSCRIPTION_SUSPENDED: 'Your account is suspended. Contact KxByte.',
  SUBSCRIPTION_CANCELLED: 'Your subscription is cancelled. Contact KxByte.',
  SUBSCRIPTION_INACTIVE: 'Your subscription is inactive.',
  NO_SUBSCRIPTION: 'No subscription found for this product.',
}

// Request — attach bearer (opt-out via skipAuth)
axios.interceptors.request.use(
  (config) => {
    if (config.skipAuth) return config
    const token = localStorage.getItem('accessToken')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

// Response — subscription 403 + 401 refresh
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)))
  failedQueue = []
}

const AUTH_ENDPOINTS = ['/auth/refresh', '/auth/login', '/auth/register', '/auth/oauth/token']

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const url = original?.url || ''

    if (error.response?.status === 403) {
      const code = error.response?.data?.code
      if (code && SUBSCRIPTION_CODES[code]) {
        error.isSubscriptionBlock = true
        error.userMessage = SUBSCRIPTION_CODES[code]
        if (!original?.skipSubscriptionToast) {
          toast.error(SUBSCRIPTION_CODES[code], { id: code })
        }
      }
    }

    if (AUTH_ENDPOINTS.some((ep) => url.includes(ep))) {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      delete axios.defaults.headers.common['Authorization']
      window.location.href = '/login'
      return Promise.reject(error)
    }

    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            original.headers.Authorization = `Bearer ${token}`
            return axios(original)
          })
          .catch((err) => Promise.reject(err))
      }

      original._retry = true
      isRefreshing = true

      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (!refreshToken) throw new Error('No refresh token')

        const res = await axios.post('/auth/refresh', { refreshToken }, { skipAuth: true })
        const { accessToken } = res.data

        localStorage.setItem('accessToken', accessToken)
        axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
        processQueue(null, accessToken)
        original.headers.Authorization = `Bearer ${accessToken}`
        return axios(original)
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        localStorage.removeItem('user')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

// ------------------------------------------------------------
// RENDER
// ------------------------------------------------------------
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)