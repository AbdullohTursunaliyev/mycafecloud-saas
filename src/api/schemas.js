/**
 * Backend qaytaradigan asosiy formatlarning sxemasi.
 * Run-time validation backend kontrakti silently buzilganini darrov ushlaydi
 * (frontend bo'sh table ko'rsatishdan ko'ra, foydalanuvchi xabar oladi).
 *
 * Wave 3'da home-grown `validate.js` o'rnida real `zod` v4 ishlatildi.
 * Migratsiya yo'riqnomasi:
 *   - eski `z.id()`  → `z.coerce.number()` (string yoki number'ni qabul qilib raqamga aylantiradi)
 *   - eski `z.union()`/`z.array()`/`z.object()` API'lari mos keladi
 *   - object'lar default'da unknown keylarni tashlaydi (Wave 1 home-grown ham shu xil edi)
 */
import { z } from 'zod'

// Backend ko'pincha id ni string yoki number sifatida qaytaradi —
// shu sabab "coerce" qilinadi.
const id = z.coerce.number()

// --- Asosiy entity'lar ---

export const TenantSchema = z.object({
    id,
    name: z.string(),
    status: z.enum(['active', 'suspended', 'trial']).optional(),
    pc_count: z.number().optional(),
    saas_plan: z
        .object({
            id: id.optional(),
            name: z.string().optional(),
            code: z.string().optional(),
            price_per_pc_uzs: z.number().optional(),
            estimated_monthly_price_uzs: z.number().optional(),
            features: z.any().optional(),
        })
        .optional(),
    license_keys_count: z.number().optional(),
    created_at: z.string().optional(),
})

export const PlanSchema = z.object({
    id,
    name: z.string(),
    code: z.string(),
    status: z.enum(['active', 'suspended']).optional(),
    price_per_pc_uzs: z.number().optional(),
    features: z.any().optional(),
})

export const LicenseSchema = z.object({
    id,
    key: z.string(),
    status: z.enum(['active', 'revoked', 'expired']).optional(),
    expires_at: z.string().nullable().optional(),
    tenant_id: id.optional(),
    tenant: z.any().optional(),
})

export const OperatorSchema = z.object({
    id,
    login: z.string(),
    name: z.string().optional().nullable(),
    role: z.string(),
    is_active: z.boolean().optional(),
})

export const LandingLeadSchema = z.object({
    id,
    club_name: z.string(),
    contact: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    pc_count: z.number().optional(),
    plan_code: z.string().optional().nullable(),
    status: z.string().optional(),
    message: z.string().optional().nullable(),
    locale: z.string().optional().nullable(),
    source: z.string().optional().nullable(),
    created_at: z.string().optional(),
})

export const AuditEventSchema = z.object({
    id,
    action: z.string(),
    target_id: z.union([z.number(), z.string()]).nullable().optional(),
    target_name: z.string().nullable().optional(),
    performed_by: z.string().nullable().optional(),
    meta: z.any().optional(),
    created_at: z.string().optional(),
})

export const LoginResponseSchema = z.object({
    token: z.string(),
})

export const MeResponseSchema = z.object({
    admin: z
        .object({
            id: id.optional(),
            name: z.string().optional(),
            email: z.string().optional(),
        })
        .optional(),
})

// --- Paginatsiya wrapperlari ---
// Backend Laravel paginated formatini qaytaradi:
//   {data: {data: [...], total, current_page, last_page}}
// Lekin oddiy ro'yxat ham qaytarishi mumkin:
//   {data: [...]}
// Shuning uchun union — ikkala variantni ham qabul qilamiz.

const paginatedOrArray = (itemSchema) =>
    z.union([
        z.object({
            data: z.array(itemSchema),
            total: z.number().optional(),
            current_page: z.number().optional(),
            last_page: z.number().optional(),
        }),
        z.array(itemSchema),
    ])

export const TenantListSchema = z.object({
    data: paginatedOrArray(TenantSchema).optional(),
})

export const TenantDetailSchema = z.object({
    data: TenantSchema,
})

export const TenantMutationSchema = z.object({
    data: TenantSchema.optional(),
})

export const PlanListSchema = z.object({
    data: paginatedOrArray(PlanSchema),
})

export const PlanMutationSchema = z.object({
    data: PlanSchema.optional(),
})

export const LicenseListSchema = z.object({
    data: paginatedOrArray(LicenseSchema).optional(),
})

export const LicenseMutationSchema = z.object({
    data: LicenseSchema.optional(),
})

export const OperatorListSchema = z.object({
    data: paginatedOrArray(OperatorSchema).optional(),
})

export const OperatorMutationSchema = z.object({
    data: OperatorSchema.optional(),
})

export const LandingLeadListSchema = z.object({
    data: paginatedOrArray(LandingLeadSchema).optional(),
})

export const LandingLeadMutationSchema = z.object({
    data: LandingLeadSchema.optional(),
})

export const AuditEventListSchema = z.object({
    data: paginatedOrArray(AuditEventSchema).optional(),
})

export const AuditEventCreateSchema = z.object({
    data: AuditEventSchema.optional(),
})

// --- Reports ---
// Reports schyot bandi — shape backend bilan kelishilgan minimum;
// extra keylar zod default'i bo'yicha tashlab yuboriladi (validatsiya buzilmaydi).

export const ReportOverviewSchema = z.object({
    data: z
        .object({
            metrics: z
                .object({
                    current_mrr_uzs: z.number().optional(),
                    previous_mrr_uzs: z.number().optional(),
                    mrr_growth_uzs: z.number().optional(),
                    mrr_growth_percent: z.number().optional(),
                    arr_uzs: z.number().optional(),
                    total_tenants: z.number().optional(),
                    active_tenants: z.number().optional(),
                    basic_tenants: z.number().optional(),
                    pro_tenants: z.number().optional(),
                    connected_pcs: z.number().optional(),
                    online_pcs: z.number().optional(),
                    avg_mrr_per_tenant_uzs: z.number().optional(),
                    this_month_new_tenants: z.number().optional(),
                    last_month_new_tenants: z.number().optional(),
                    this_month_new_mrr_uzs: z.number().optional(),
                })
                .optional(),
            plan_mix: z.array(z.any()).optional(),
            trend: z.array(z.any()).optional(),
            recent_tenants: z.array(z.any()).optional(),
        })
        .optional(),
})

export const NexoraUsageSchema = z.object({
    data: z
        .object({
            metrics: z.any().optional(),
            trend: z.array(z.any()).optional(),
            by_feature: z.array(z.any()).optional(),
            by_tenant: z.array(z.any()).optional(),
            by_model: z.array(z.any()).optional(),
            range: z
                .object({
                    from: z.string().optional().nullable(),
                    to: z.string().optional().nullable(),
                })
                .optional(),
        })
        .optional(),
})

/**
 * Sxemani qo'llab konsolga issue yozadi va asosiy oqimni to'xtatmaydi.
 * Validation muvaffaqiyatsiz bo'lsa false qaytadi — chaqiruvchi mos qaror qabul qiladi.
 *
 * Zod v4: result.error?.issues — eski API'da `result.issues` edi, shuning uchun
 * fallback bilan ikkala variantni ham qoplaymiz.
 */
export function safeValidate(schema, payload, label = 'response') {
    const result = schema.safeParse(payload)
    if (!result.success) {
        if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.warn(
                `[schema] ${label} javob noto'g'ri formatda:`,
                result.error?.issues ?? result.issues,
                'payload:',
                payload,
            )
        }
        return false
    }
    return true
}
