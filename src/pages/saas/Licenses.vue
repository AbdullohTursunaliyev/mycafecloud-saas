<template>
  <section class="page-stack">
    <div class="page-hero">
      <div>
        <p class="eyebrow">Litsenziyalar</p>
        <h2 class="page-title">Kalitni klubga biriktiring va holatini kuzating</h2>
        <p class="page-copy">
          Endi litsenziyani to'g'ridan-to'g'ri klub tanlab yaratish mumkin. Jadval esa biriktirilgan tenantni to'g'ri ko'rsatadi.
        </p>
      </div>

      <div class="hero-actions">
        <el-button plain :loading="loading" @click="load">Yangilash</el-button>
        <el-button type="primary" @click="openCreate">+ Yangi litsenziya</el-button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <p class="stat-label">Umumiy litsenziya</p>
        <p class="stat-value">{{ total }}</p>
        <p class="stat-copy">Filtr bo'yicha topilgan kalitlar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Joriy sahifada faol</p>
        <p class="stat-value">{{ activeCount }}</p>
        <p class="stat-copy">Aktiv ishlayotgan litsenziyalar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Bekor qilingan</p>
        <p class="stat-value">{{ revokedCount }}</p>
        <p class="stat-copy">Revoked holatidagi kalitlar</p>
      </div>
    </div>

    <PageError
      v-if="errorMessage"
      :description="errorMessage"
      @retry="load"
    />

    <el-card v-loading="loading" class="surface-card" shadow="never">
      <div class="toolbar-grid">
        <el-select
          v-model="tenantId"
          clearable
          filterable
          remote
          reserve-keyword
          placeholder="Klub bo'yicha filter"
          :loading="tenantSearchLoading"
          :remote-method="searchTenants"
          @change="applyFilters"
        >
          <el-option
            v-for="tenant in tenantOptions"
            :key="tenant.id"
            :label="tenant.name"
            :value="tenant.id"
          />
        </el-select>

        <el-select v-model="status" clearable placeholder="Holat" @change="applyFilters">
          <el-option label="Faol" value="active" />
          <el-option label="Bekor qilingan" value="revoked" />
        </el-select>

        <div class="toolbar-actions">
          <el-button :loading="loading" @click="applyFilters">Filtrlash</el-button>
          <el-button text @click="resetFilters">Tozalash</el-button>
        </div>
      </div>

      <el-table v-if="rows.length" :data="rows" border class="saas-table">
        <el-table-column label="Kalit" min-width="260">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-caption">License #{{ row.id }}</div>
              <div class="entity-title">{{ row.key }}</div>
              <div class="entity-subtitle">{{ formatDateTime(row.expires_at) }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Biriktirilgan klub" min-width="220">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-title">{{ tenantSummary(row).name }}</div>
              <div class="entity-subtitle">
                {{ tenantSummary(row).id ? `Tenant #${tenantSummary(row).id}` : "Klub biriktirilmagan" }}
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Holat" width="150">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" round effect="light">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="Amallar" min-width="220">
          <template #default="{ row }">
            <div class="inline-actions">
              <el-button size="small" @click="copyKey(row.key)">Nusxalash</el-button>
              <el-button
                v-if="row.status === 'active'"
                size="small"
                @click="openExtend(row)"
              >
                Muddatni uzaytirish
              </el-button>
              <el-button
                v-if="row.status === 'active'"
                size="small"
                type="danger"
                plain
                @click="revoke(row)"
              >
                Bekor qilish
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-else class="empty-state">
        <el-empty description="Litsenziyalar topilmadi">
          <el-button type="primary" @click="openCreate">Litsenziya yaratish</el-button>
        </el-empty>
      </div>

      <div class="pagination-row">
        <el-pagination
          layout="prev, pager, next"
          :total="total"
          :page-size="20"
          v-model:current-page="page"
          @current-change="load"
        />
      </div>
    </el-card>

    <el-dialog v-model="createOpen" title="Litsenziya yaratish" width="480px">
      <el-form label-position="top">
        <el-form-item label="Klub">
          <el-select
            v-model="createTenantId"
            class="full-width"
            filterable
            remote
            reserve-keyword
            placeholder="Klubni tanlang"
            :loading="tenantSearchLoading"
            :remote-method="searchTenants"
          >
            <el-option
              v-for="tenant in tenantOptions"
              :key="tenant.id"
              :label="tenant.name"
              :value="tenant.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="Muddat (kun)">
          <el-input-number v-model="days" :min="1" :max="365" class="full-width" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="createOpen = false">Bekor qilish</el-button>
        <el-button type="primary" :loading="creating" @click="createLicense">Yaratish</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="extendOpen" title="Litsenziya muddatini uzaytirish" width="460px">
      <el-form label-position="top">
        <el-form-item label="Litsenziya">
          <div class="entity-cell">
            <div class="entity-title">{{ extendTarget?.key || '-' }}</div>
            <div class="entity-subtitle">
              Hozirgi muddat: {{ formatDateTime(extendTarget?.expires_at) }}
            </div>
          </div>
        </el-form-item>

        <el-form-item label="Qo'shiladigan kun">
          <el-input-number v-model="extendDays" :min="1" :max="3650" class="full-width" />
        </el-form-item>

        <el-form-item label="Yangi muddat">
          <div class="entity-title">{{ extensionPreview }}</div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="extendOpen = false">Bekor qilish</el-button>
        <el-button type="primary" :loading="extending" @click="extendLicense">
          Saqlash
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { saasApi } from '../../api/saas'
import { logAuditEvent } from '../../api/audit'
import { ElMessage } from 'element-plus'
import { confirmDestructive } from '../../utils/confirm'
import { useAuthStore } from '../../stores/auth'
import PageError from '../../components/PageError.vue'
import {
  calculateExtendedExpiry,
  extractPaginated,
  formatDateTime,
  resolveTenantSummary,
  statusLabel,
  statusTagType,
} from '../../utils/saas'

const auth = useAuthStore()

const loading = ref(false)
const errorMessage = ref('')
const rows = ref([])
const total = ref(0)
const page = ref(1)

const tenantId = ref(null)
const status = ref('')
const tenantOptions = ref([])
const tenantSearchLoading = ref(false)
const createOpen = ref(false)
const creating = ref(false)
const createTenantId = ref(null)
const days = ref(30)
const extendOpen = ref(false)
const extending = ref(false)
const extendTarget = ref(null)
const extendDays = ref(30)

const activeCount = computed(() => rows.value.filter((row) => row.status === 'active').length)
const revokedCount = computed(() => rows.value.filter((row) => row.status === 'revoked').length)
const extensionPreview = computed(() => (
  extendTarget.value
    ? formatDateTime(calculateExtendedExpiry(extendTarget.value.expires_at, extendDays.value))
    : 'Belgilanmagan'
))

const tenantLookup = computed(() => (
  new Map(tenantOptions.value.map((tenant) => [Number(tenant.id), tenant]))
))

const mergeTenantOptions = (items = []) => {
  const map = new Map(tenantOptions.value.map((item) => [Number(item.id), item]))

  items.forEach((item) => {
    if (!item?.id) return
    map.set(Number(item.id), {
      id: Number(item.id),
      name: item.name || `Klub #${item.id}`,
      status: item.status || map.get(Number(item.id))?.status || null,
    })
  })

  tenantOptions.value = [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

const tenantSummary = (row) => resolveTenantSummary(row, tenantLookup.value)

const hydrateTenantsFromRows = (items) => {
  mergeTenantOptions(items.map((item) => tenantSummary(item)).filter((item) => item.id))
}

const searchTenants = async (query = '') => {
  tenantSearchLoading.value = true
  try {
    const { data } = await saasApi.tenants({
      page: 1,
      search: query || undefined,
    })

    const result = extractPaginated(data)
    mergeTenantOptions(result.rows)
  } catch (error) {
    console.error('[Licenses] tenant qidirishda xato', error)
  } finally {
    tenantSearchLoading.value = false
  }
}

const load = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const { data } = await saasApi.licenses({
      page: page.value,
      tenant_id: tenantId.value ? Number(tenantId.value) : undefined,
      status: status.value || undefined,
    })
    const result = extractPaginated(data)
    rows.value = result.rows
    total.value = result.total
    page.value = result.currentPage
    hydrateTenantsFromRows(result.rows)
  } catch (error) {
    console.error('[Licenses] ro\'yxat yuklanmadi', error)
    errorMessage.value = error?.response?.data?.message
      || error?.message
      || "Litsenziyalar ro'yxatini olishda xato yuz berdi"
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await searchTenants('')
  await load()
})

const applyFilters = () => {
  page.value = 1
  load()
}

const resetFilters = () => {
  tenantId.value = null
  status.value = ''
  page.value = 1
  load()
}

const openCreate = async () => {
  createTenantId.value = tenantId.value
  days.value = 30
  createOpen.value = true

  if (!tenantOptions.value.length) {
    await searchTenants('')
  }
}

const createLicense = async () => {
  if (!createTenantId.value) {
    ElMessage.warning('Litsenziya uchun klub tanlang')
    return
  }

  creating.value = true
  try {
    const expiresAt = new Date(Date.now() + days.value * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await saasApi.createLicense(createTenantId.value, { expires_at: expiresAt })
    createOpen.value = false
    ElMessage.success(`Litsenziya yaratildi: ${data.data.key}`)

    await logAuditEvent({
      action: 'license.create',
      target_id: data?.data?.id ?? null,
      target_name: data?.data?.key ?? null,
      performed_by: auth.admin?.email || null,
      meta: { tenant_id: createTenantId.value, days: days.value },
    })

    page.value = 1
    await load()
  } catch (error) {
    console.error('[Licenses] yaratishda xato', error)
  } finally {
    creating.value = false
  }
}

const copyKey = async (key) => {
  try {
    await navigator.clipboard.writeText(key)
    ElMessage.success('Kalit nusxalandi')
  } catch (error) {
    ElMessage.warning("Clipboard'ga yozib bo'lmadi")
  }
}

const openExtend = (row) => {
  extendTarget.value = row
  extendDays.value = 30
  extendOpen.value = true
}

const extendLicense = async () => {
  if (!extendTarget.value) return

  extending.value = true
  try {
    const expiresAt = calculateExtendedExpiry(extendTarget.value.expires_at, extendDays.value)
    await saasApi.updateLicense(extendTarget.value.id, { expires_at: expiresAt })
    extendOpen.value = false
    ElMessage.success("Litsenziya muddati uzaytirildi")

    await logAuditEvent({
      action: 'license.extend',
      target_id: extendTarget.value.id,
      target_name: extendTarget.value.key,
      performed_by: auth.admin?.email || null,
      meta: { added_days: extendDays.value },
    })

    await load()
  } catch (error) {
    console.error('[Licenses] muddatni uzaytirish xato', error)
  } finally {
    extending.value = false
  }
}

const revoke = async (row) => {
  try {
    await confirmDestructive(
      `«${row.key}» litsenziyasini bekor qilasizmi? Bu ish qaytarib bo'lmaydi.`,
      {
        title: 'Litsenziyani bekor qilish',
        confirmButtonText: 'Bekor qilish',
        cancelButtonText: 'Yo\'q',
        type: 'warning',
      },
    )

    await saasApi.revokeLicense(row.id)
    ElMessage.success('Litsenziya bekor qilindi')

    await logAuditEvent({
      action: 'license.revoke',
      target_id: row.id,
      target_name: row.key,
      performed_by: auth.admin?.email || null,
    })

    await load()
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    console.error('[Licenses] revoke xato', error)
  }
}
</script>
