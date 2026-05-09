import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import ElementPlus, { ElMessage } from 'element-plus'
import 'element-plus/dist/index.css'
import * as Sentry from '@sentry/vue'
import './style.css'
import App from './App.vue'

const app = createApp(App)

// Sentry init — DSN muhitda berilmasa, init no-op (captureException ham
// xato bermaydi). Shuning uchun .env.example'da `VITE_SENTRY_DSN=`
// bo'sh holatda yo'l ochiq qoladi va build sinmaydi.
const sentryDsn = import.meta.env.VITE_SENTRY_DSN
if (sentryDsn) {
    Sentry.init({
        app,
        dsn: sentryDsn,
        integrations: [Sentry.browserTracingIntegration({ router })],
        tracesSampleRate: 0.1,
        environment: import.meta.env.MODE,
        release: import.meta.env.VITE_APP_VERSION || undefined,
        // PII'ni yubormaymiz — operator parol, token va h.k. payload'da chiqmasligi kerak
        sendDefaultPii: false,
    })
}

// Global Vue error handler — komponent ichidagi sinxron/async exception
// silent ravishda yo'q bo'lib ketmasligi uchun.
app.config.errorHandler = (err, _instance, info) => {
    // Konsolga to'liq stack
    // eslint-disable-next-line no-console
    console.error('[vue:error]', info, err)
    if (sentryDsn) {
        try {
            Sentry.captureException(err, { extra: { info } })
        } catch {
            /* noop */
        }
    }
    // Foydalanuvchiga qisqa toast — texnik tafsilot ko'rsatilmaydi
    ElMessage.error('Kutilmagan xato — sahifani yangilang')
}

// Window darajasidagi unhandled promise rejection'lar
window.addEventListener('unhandledrejection', (event) => {
    // axios xatolari interceptor'da allaqachon toast ko'rsatildi —
    // takroriy bo'lmasligi uchun fallback toast'ni bermaymiz, faqat log
    // eslint-disable-next-line no-console
    console.error('[unhandledrejection]', event.reason)
})

app.use(createPinia())
    .use(router)
    .use(ElementPlus)
    .mount('#app')
