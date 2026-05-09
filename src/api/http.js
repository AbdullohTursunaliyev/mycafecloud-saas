import axios from 'axios'
import { ElMessage } from 'element-plus'
import * as Sentry from '@sentry/vue'

const rawApiBase = import.meta.env.VITE_API_BASE_URL || '/api'
const trimmedApiBase = String(rawApiBase).trim().replace(/\/+$/, '')
const apiBase = /\/api$/i.test(trimmedApiBase)
    ? trimmedApiBase
    : `${trimmedApiBase}/api`

// CLIENT_VERSION cp-v2 bilan parallel — backend (api repo) X-Client-Version
// header'ini parse qilib release deb logga yozadi.
const CLIENT_VERSION = import.meta.env.VITE_APP_VERSION || '0.0.0'

export const http = axios.create({
    baseURL: apiBase,
    timeout: 15000,
    headers: {
        'X-Client-Version': CLIENT_VERSION,
        'X-Client-Name': 'mycafecloud-saas',
    },
})

http.interceptors.request.use((config) => {
    const token = localStorage.getItem('saas_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Faqat bitta toast'ni bir vaqtda ko'rsatamiz — 5 ta endpoint birga 500 qaytarsa
// ekran toast'lar bilan to'lib ketmasin.
let lastToastAt = 0
const TOAST_THROTTLE_MS = 1500

function showErrorToast(message) {
    const now = Date.now()
    if (now - lastToastAt < TOAST_THROTTLE_MS) return
    lastToastAt = now
    ElMessage.error(message)
}

function captureToSentry(error) {
    // Sentry init ishlamayotgan bo'lsa (DSN yo'q), captureException bevarar no-op.
    try {
        const cfg = error?.config || {}
        Sentry.captureException(error, {
            tags: {
                http_status: String(error?.response?.status || 'network'),
                method: String(cfg.method || '').toUpperCase(),
            },
            extra: {
                url: cfg.url,
                params: cfg.params,
                response_data: error?.response?.data,
            },
        })
    } catch {
        // Sentry o'zi xato bersa — silent yutamiz, asosiy oqim buzilmasin
    }
}

http.interceptors.response.use(
    (resp) => resp,
    (error) => {
        // Axios cancel — silent
        if (axios.isCancel?.(error)) return Promise.reject(error)

        // Ba'zi chaqiruvlar (audit log) o'zining xatosini global toast'ga aylantirmasligi kerak
        if (error?.config?.skipGlobalToast) return Promise.reject(error)

        const status = error?.response?.status
        const serverMessage = error?.response?.data?.message
        const fallback = error?.message || 'Tarmoq xatosi'
        const message = serverMessage || fallback

        if (status === 401) {
            // Token muddati tugagan — login sahifasiga
            localStorage.removeItem('saas_token')
            // Sentry user ham tozalansin (logout pathda ham qilamiz, ammo 401'da ham)
            try {
                Sentry.setUser(null)
            } catch {
                /* noop */
            }
            // Loop oldini olish: agar allaqachon login'da bo'lsak, yo'naltirmaymiz
            if (!window.location.pathname.startsWith('/saas/login')) {
                showErrorToast('Sessiya tugadi. Qaytadan kiring.')
                window.location.href = '/saas/login'
            }
        } else if (status === 403) {
            showErrorToast('Ruxsat yo\'q')
        } else if (status === 404) {
            // 404 ko'pincha kontekstga bog'liq — page sathida ko'rsatiladi
            // Lekin GET ro'yxat 404 qaytarsa, foydalanuvchiga aytamiz
            showErrorToast('Topilmadi (404)')
        } else if (status === 422) {
            // Validation — formaga qoldiramiz, lekin xato xabari bo'lsa ko'rsatamiz
            if (serverMessage) showErrorToast(serverMessage)
        } else if (status === 429) {
            showErrorToast('Ko\'p so\'rov yuborildi. Bir oz kuting.')
        } else if (status && status >= 500) {
            showErrorToast(`Server xatosi (${status}): ${message}`)
            captureToSentry(error)
        } else if (!status) {
            // Tarmoq tushgan / CORS / timeout
            showErrorToast(`Tarmoq xatosi: ${fallback}`)
            captureToSentry(error)
        } else {
            showErrorToast(`Xato: ${message}`)
        }

        // Konsolga doim yozamiz — debugging uchun
        if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.error(
                '[http]',
                error?.config?.method?.toUpperCase(),
                error?.config?.url,
                status,
                error?.response?.data,
            )
        }

        return Promise.reject(error)
    },
)

// Network online/offline holatini global event sifatida tarqatamiz —
// `App.vue` shuni eshitib banner ko'rsatadi.
let lastOnlineState = typeof navigator !== 'undefined' ? navigator.onLine : true
function emitConnectivity(online) {
    if (lastOnlineState === online) return
    lastOnlineState = online
    if (typeof window !== 'undefined') {
        window.dispatchEvent(
            new CustomEvent('saas:connectivity', { detail: { online } }),
        )
    }
}
if (typeof window !== 'undefined') {
    window.addEventListener('online', () => emitConnectivity(true))
    window.addEventListener('offline', () => emitConnectivity(false))
}

export { CLIENT_VERSION }
