import { http } from './http'

/**
 * Har bir destruktiv amalni audit log'ga yozadi.
 * Backend endpoint hali tayyor bo'lmasa ham, panel sinmasligi uchun
 * silent ishlaydi (xato console'ga chiqadi, foydalanuvchiga ko'rsatilmaydi).
 *
 * TODO: backend audit endpoint — `/saas/audit` Laravel'da yoziladi.
 */
export async function logAuditEvent(payload) {
  if (!payload || !payload.action) return

  try {
    await http.post('/saas/audit', {
      action: payload.action,
      target_id: payload.target_id ?? null,
      target_name: payload.target_name ?? null,
      // performed_by ni backend o'zi auth guard'idan oladi,
      // lekin frontda ham qo'shib yuboramiz — tahlil oson bo'lishi uchun
      performed_by: payload.performed_by ?? null,
      meta: payload.meta ?? null,
    }, {
      // Backend hali endpoint'ni qo'shmagan bo'lsa, 404 toast bermasin
      skipGlobalToast: true,
    })
  } catch (error) {
    // Audit endpoint'i 404 yoki 5xx qaytarsa, asosiy oqimga to'siq qo'ymaymiz
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn('[audit] yozilmadi:', error?.response?.status, error?.message)
    }
  }
}
