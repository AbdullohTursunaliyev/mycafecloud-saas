import axios from 'axios'

export const http = axios.create({
    baseURL: 'http://192.168.0.100:81/api',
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
