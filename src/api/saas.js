import { http } from './http'
import { ElMessage } from 'element-plus'
import {
    AuditEventCreateSchema,
    AuditEventListSchema,
    LandingLeadListSchema,
    LandingLeadMutationSchema,
    LicenseListSchema,
    LicenseMutationSchema,
    LoginResponseSchema,
    MeResponseSchema,
    NexoraUsageSchema,
    OperatorListSchema,
    OperatorMutationSchema,
    PlanListSchema,
    PlanMutationSchema,
    ReportOverviewSchema,
    TenantDetailSchema,
    TenantListSchema,
    TenantMutationSchema,
    safeValidate,
} from './schemas'

let lastSchemaToastAt = 0
const SCHEMA_TOAST_THROTTLE_MS = 5000

/**
 * Schema ishlamay qolsa — bitta toast ko'rsatib, ko'p yana spam qilmaydi.
 * Konsolga to'liq issue list yoziladi.
 *
 * DEV'da toast'ni o'chiramiz — local dev'da backend'ning ko'p variantlari bor,
 * faqat konsolda ko'rish kifoya. PROD'da esa real anomaly'larni ko'rsatamiz.
 */
function reportSchemaIssue(label) {
    if (import.meta.env.DEV) return
    const now = Date.now()
    if (now - lastSchemaToastAt < SCHEMA_TOAST_THROTTLE_MS) return
    lastSchemaToastAt = now
    ElMessage.error(`Server javobi noto'g'ri formatda (${label}). Devops xabardor qilindi.`)
}

/**
 * Response'ni sxema bilan tekshiradi.
 * Mos kelmasa: konsolga issue yoziladi va PROD'da bitta toast.
 * Lekin response baribir qaytariladi — backward-compatible bo'lishi uchun.
 */
function validateResponse(schema, response, label) {
    if (!safeValidate(schema, response.data, label)) {
        reportSchemaIssue(label)
    }
    return response
}

export const saasApi = {
    async login(payload) {
        const response = await http.post('/saas/auth/login', payload)
        return validateResponse(LoginResponseSchema, response, 'login')
    },
    async me() {
        const response = await http.get('/saas/auth/me')
        return validateResponse(MeResponseSchema, response, 'me')
    },
    logout() {
        return http.post('/saas/auth/logout')
    },

    async tenants(params) {
        const response = await http.get('/saas/tenants', { params })
        return validateResponse(TenantListSchema, response, 'tenants')
    },
    async tenant(id) {
        const response = await http.get(`/saas/tenants/${id}`)
        return validateResponse(TenantDetailSchema, response, 'tenant')
    },
    async createTenant(payload) {
        const response = await http.post('/saas/tenants', payload)
        return validateResponse(TenantMutationSchema, response, 'tenant.create')
    },
    async updateTenant(id, payload) {
        const response = await http.patch(`/saas/tenants/${id}`, payload)
        return validateResponse(TenantMutationSchema, response, 'tenant.update')
    },

    async plans(params) {
        const response = await http.get('/saas/plans', { params })
        return validateResponse(PlanListSchema, response, 'plans')
    },
    async updatePlan(id, payload) {
        const response = await http.patch(`/saas/plans/${id}`, payload)
        return validateResponse(PlanMutationSchema, response, 'plan.update')
    },

    async reportOverview() {
        const response = await http.get('/saas/reports/overview')
        return validateResponse(ReportOverviewSchema, response, 'reports.overview')
    },
    async nexoraUsage(params) {
        const response = await http.get('/saas/reports/nexora-usage', { params })
        return validateResponse(NexoraUsageSchema, response, 'reports.nexora-usage')
    },

    async landingLeads(params) {
        const response = await http.get('/saas/landing-leads', { params })
        return validateResponse(LandingLeadListSchema, response, 'landing-leads')
    },
    async updateLandingLead(id, payload) {
        const response = await http.patch(`/saas/landing-leads/${id}`, payload)
        return validateResponse(LandingLeadMutationSchema, response, 'landing-leads.update')
    },

    async licenses(params) {
        const response = await http.get('/saas/licenses', { params })
        return validateResponse(LicenseListSchema, response, 'licenses')
    },
    async createLicense(tenantId, payload) {
        const response = await http.post(`/saas/tenants/${tenantId}/licenses`, payload)
        return validateResponse(LicenseMutationSchema, response, 'license.create')
    },
    async revokeLicense(id) {
        const response = await http.post(`/saas/licenses/${id}/revoke`)
        return validateResponse(LicenseMutationSchema, response, 'license.revoke')
    },
    async updateLicense(id, payload) {
        const response = await http.patch(`/saas/licenses/${id}`, payload)
        return validateResponse(LicenseMutationSchema, response, 'license.update')
    },

    // Operators (tenant staff)
    async tenantOperators(tenantId) {
        const response = await http.get(`/saas/tenants/${tenantId}/operators`)
        return validateResponse(OperatorListSchema, response, 'operators')
    },
    async createTenantOperator(tenantId, payload) {
        const response = await http.post(`/saas/tenants/${tenantId}/operators`, payload)
        return validateResponse(OperatorMutationSchema, response, 'operator.create')
    },
    async updateTenantOperator(id, payload) {
        const response = await http.patch(`/saas/operators/${id}`, payload)
        return validateResponse(OperatorMutationSchema, response, 'operator.update')
    },

    // Audit log — read side. Yozish `src/api/audit.js`'da silent.
    async auditList(params) {
        const response = await http.get('/saas/audit', { params, skipGlobalToast: true })
        return validateResponse(AuditEventListSchema, response, 'audit.list')
    },
    async auditCreate(payload) {
        const response = await http.post('/saas/audit', payload, { skipGlobalToast: true })
        return validateResponse(AuditEventCreateSchema, response, 'audit.create')
    },
}
