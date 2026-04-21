import { defineStore } from 'pinia'
import { saasApi } from '../api/saas'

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
            } finally {
                this.loading = false
            }
        },
        async login(email, password) {
            const { data } = await saasApi.login({ email, password })
            localStorage.setItem('saas_token', data.token)
            await this.fetchMe()
        },
        async logout() {
            try { await saasApi.logout() } catch (e) {}
            localStorage.removeItem('saas_token')
            this.admin = null
            window.location.href = '/saas/login'
        },
    },
})
