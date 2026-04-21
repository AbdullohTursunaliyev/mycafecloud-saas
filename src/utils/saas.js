const dateTimeFormatter = new Intl.DateTimeFormat('uz-UZ', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const dateFormatter = new Intl.DateTimeFormat('uz-UZ', {
  dateStyle: 'medium',
})

export function unwrapApiData(payload) {
  return payload?.data ?? payload ?? null
}

export function extractPaginated(payload) {
  const root = unwrapApiData(payload)

  if (Array.isArray(root)) {
    return {
      rows: root,
      total: root.length,
      currentPage: 1,
      lastPage: 1,
    }
  }

  const page = root && Array.isArray(root.data)
    ? root
    : { data: [], total: 0, current_page: 1, last_page: 1 }

  return {
    rows: page.data ?? [],
    total: Number(page.total ?? page.data?.length ?? 0),
    currentPage: Number(page.current_page ?? 1),
    lastPage: Number(page.last_page ?? 1),
  }
}

export function extractRows(payload) {
  const root = unwrapApiData(payload)

  if (Array.isArray(root)) return root
  if (Array.isArray(root?.data)) return root.data

  return []
}

export function formatDateTime(value, options = {}) {
  const { empty = "Belgilanmagan", dateOnly = false } = options

  if (!value) return empty

  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) return empty

  return (dateOnly ? dateFormatter : dateTimeFormatter).format(parsed)
}

export function calculateExtendedExpiry(expiresAt, extraDays) {
  const parsed = expiresAt ? new Date(expiresAt) : null
  const current = parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date()
  const start = current.getTime() > Date.now() ? current : new Date()
  const next = new Date(start.getTime() + Number(extraDays || 0) * 24 * 60 * 60 * 1000)

  return next.toISOString()
}

export function statusTagType(status) {
  switch (status) {
    case 'active':
      return 'success'
    case 'suspended':
      return 'warning'
    case 'revoked':
      return 'danger'
    default:
      return 'info'
  }
}

export function statusLabel(status) {
  switch (status) {
    case 'active':
      return 'Faol'
    case 'suspended':
      return "To'xtatilgan"
    case 'revoked':
      return 'Bekor qilingan'
    default:
      return status || "Noma'lum"
  }
}

export function resolveTenantSummary(record, fallbackMap = new Map()) {
  const nestedTenant = record?.tenant ?? record?.club ?? null
  const tenantId = nestedTenant?.id ?? record?.tenant_id ?? record?.club_id ?? null
  const fallback = tenantId != null ? fallbackMap.get(Number(tenantId)) : null

  return {
    id: tenantId,
    name:
      nestedTenant?.name ??
      fallback?.name ??
      record?.tenant_name ??
      record?.club_name ??
      'Biriktirilmagan klub',
    status:
      nestedTenant?.status ??
      fallback?.status ??
      record?.tenant_status ??
      record?.club_status ??
      null,
  }
}
