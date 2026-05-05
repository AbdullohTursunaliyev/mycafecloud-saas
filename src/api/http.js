import axios from 'axios'

const rawApiBase = import.meta.env.VITE_API_BASE_URL || '/api'
const trimmedApiBase = String(rawApiBase).trim().replace(/\/+$/, '')
const apiBase = /\/api$/i.test(trimmedApiBase)
    ? trimmedApiBase
    : `${trimmedApiBase}/api`

export const http = axios.create({
    baseURL: apiBase,
    timeout: 15000,
})

http.interceptors.request.use((config) => {
    const token = localStorage.getItem('saas_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

http.interceptors.response.use(
    (r) => r,
    (err) => {
        if (err?.response?.status === 401) {
            localStorage.removeItem('saas_token')
            // router import qilmasdan ham ishlashi uchun:
            window.location.href = '/saas/login'
        }
        return Promise.reject(err)
    }
)
