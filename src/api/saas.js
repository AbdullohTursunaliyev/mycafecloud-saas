import { http } from './http'

export const saasApi = {
    login(payload) {
        return http.post('/saas/auth/login', payload)
    },
    me() {
        return http.get('/saas/auth/me')
    },
    logout() {
        return http.post('/saas/auth/logout')
    },

    tenants(params) {
        return http.get('/saas/tenants', { params })
    },
    tenant(id) {
        return http.get(`/saas/tenants/${id}`)
    },
    createTenant(payload) {
        return http.post('/saas/tenants', payload)
    },
    updateTenant(id, payload) {
        return http.patch(`/saas/tenants/${id}`, payload)
    },

    plans(params) {
        return http.get('/saas/plans', { params })
    },
    updatePlan(id, payload) {
        return http.patch(`/saas/plans/${id}`, payload)
    },
    reportOverview() {
        return http.get('/saas/reports/overview')
    },
    nexoraUsage(params) {
        return http.get('/saas/reports/nexora-usage', { params })
    },
    landingLeads(params) {
        return http.get('/saas/landing-leads', { params })
    },
    updateLandingLead(id, payload) {
        return http.patch(`/saas/landing-leads/${id}`, payload)
    },

    licenses(params) {
        return http.get('/saas/licenses', { params })
    },
    createLicense(tenantId, payload) {
        return http.post(`/saas/tenants/${tenantId}/licenses`, payload)
    },
    revokeLicense(id) {
        return http.post(`/saas/licenses/${id}/revoke`)
    },
    updateLicense(id, payload) {
        return http.patch(`/saas/licenses/${id}`, payload)
    },

    // Operators (tenant staff)
    tenantOperators(tenantId) {
        return http.get(`/saas/tenants/${tenantId}/operators`)
    },
    createTenantOperator(tenantId, payload) {
        return http.post(`/saas/tenants/${tenantId}/operators`, payload)
    },
    updateTenantOperator(id, payload) {
        return http.patch(`/saas/operators/${id}`, payload)
    },
}
