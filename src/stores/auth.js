import { defineStore } from 'pinia'
import * as Sentry from '@sentry/vue'
import { saasApi } from '../api/saas'

function setSentryUser(admin) {
    try {
        if (admin) {
            Sentry.setUser({
                id: admin.id,
                email: admin.email,
                username: admin.name,
            })
        } else {
            Sentry.setUser(null)
        }
    } catch {
        // Sentry init bo'lmagan bo'lsa silent
    }
}

export const useAuthStore = defineStore('auth', {
    state: () => ({
        admin: null,
        loading: false,
    }),
    actions: {
        async fetchMe() {
            this.loading = true
            try {
                const { data } = await saasApi.me()
                this.admin = data.admin
                setSentryUser(this.admin)
            } catch (error) {
                // 401 interceptor login'ga olib boradi — bu yerda jim
                console.error('[auth] me yuklanmadi', error)
                throw error
            } finally {
                this.loading = false
            }
        },
        async login(email, password) {
            // Login.vue try/catch bilan o'rab oladi —
            // bu yerda re-throw qilamiz, toast Login form'ida ko'rsatiladi
            const { data } = await saasApi.login({ email, password })
            localStorage.setItem('saas_token', data.token)
            try {
                await this.fetchMe()
            } catch (error) {
                // me() muvaffaqiyatsiz bo'lsa ham token bor — kirish yo'l qo'yiladi
                console.warn('[auth] login muvaffaqiyatli, lekin me() xato', error)
            }
        },
        async logout() {
            try {
                await saasApi.logout()
            } catch (error) {
                // server logout xato bersa ham, lokal token tozalanishi kerak
                console.warn('[auth] server logout xato', error)
            }
            localStorage.removeItem('saas_token')
            this.admin = null
            setSentryUser(null)
            window.location.href = '/saas/login'
        },
    },
})
