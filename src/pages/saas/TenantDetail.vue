<template>
  <section class="page-stack">
    <el-button class="back-button" @click="router.back()">← Orqaga</el-button>

    <div
      v-if="tenant?.status === 'suspended'"
      class="tenant-suspended-banner"
      role="alert"
    >
      <div class="tenant-suspended-banner__icon" aria-hidden="true">
        <el-icon><WarningFilled /></el-icon>
      </div>
      <div style="flex: 1">
        <h3 class="tenant-suspended-banner__title">
          Bu tenant suspend qilingan — operator paneli bloklangan
        </h3>
        <p class="tenant-suspended-banner__copy">
          Klub xodimlari hozir tizimga kira olmaydi. Faollashtirish uchun yuqoridagi
          “Faollashtirish” tugmasini bosing yoki tarif holatini tekshiring.
        </p>
      </div>
      <el-button type="success" @click="toggleTenant">Faollashtirish</el-button>
    </div>

    <div v-if="tenant" class="page-hero detail-hero">
      <div>
        <p class="eyebrow">Klub tafsilotlari</p>
        <h2 class="page-title">{{ tenant.name }}</h2>
        <p class="page-copy">
          Tenant #{{ tenant.id }} bo'yicha operatorlar, litsenziyalar va ish holati shu yerdan boshqariladi.
        </p>

        <div class="meta-pills">
          <span class="meta-pill">Holat: {{ statusLabel(tenant.status) }}</span>
          <span class="meta-pill">Tarif: {{ tenant.saas_plan?.name || 'Basic' }}</span>
          <span class="meta-pill">PK soni: {{ tenant.pc_count ?? 0 }}</span>
          <span class="meta-pill">Jami litsenziya: {{ tenant.license_keys_count ?? licenseTotal }}</span>
          <span class="meta-pill">Faol litsenziya: {{ activeLicenseCount }}</span>
        </div>
      </div>

      <div class="hero-actions">
        <el-button :type="tenant.status === 'active' ? 'warning' : 'success'" @click="toggleTenant">
          {{ tenant.status === 'active' ? "Klubni to'xtatish" : 'Faollashtirish' }}
        </el-button>
        <el-button type="primary" @click="openCreateLicense">+ Litsenziya</el-button>
      </div>
    </div>

    <PageError
      v-else-if="tenantError && !tenantLoading"
      title="Klub ma'lumotini yuklab bo'lmadi"
      :description="tenantError"
      @retry="loadTenant"
    />

    <el-card v-else class="surface-card" shadow="never">
      <el-skeleton :rows="5" animated />
    </el-card>

    <div class="split-grid">
      <el-card class="surface-card" shadow="never">
        <el-tabs v-model="tab" class="saas-tabs">
          <el-tab-pane label="Xodimlar" name="staff">
            <div class="section-toolbar">
              <div>
                <h3 class="section-title">Operatorlar</h3>
                <p class="section-copy">Klub ichidagi xodimlar va ularning rollari shu yerda boshqariladi.</p>
              </div>

              <div class="inline-actions">
                <el-button :loading="opsLoading" @click="loadOperators">Yangilash</el-button>
                <el-button type="primary" @click="openCreateOperator">+ Operator</el-button>
              </div>
            </div>

            <el-table v-if="operators.length" :data="operators" border class="saas-table">
              <el-table-column label="Xodim" min-width="220">
                <template #default="{ row }">
                  <div class="entity-cell">
                    <div class="entity-caption">{{ row.login }}</div>
                    <div class="entity-title">{{ row.name || 'Ism kiritilmagan' }}</div>
                    <div class="entity-subtitle">Operator ID #{{ row.id }}</div>
                  </div>
                </template>
              </el-table-column>

              <el-table-column label="Rol" width="150">
                <template #default="{ row }">
                  <el-tag round effect="light">{{ row.role }}</el-tag>
                </template>
              </el-table-column>

              <el-table-column label="Holat" width="140">
                <template #default="{ row }">
                  <el-tag :type="row.is_active ? 'success' : 'info'" round effect="light">
                    {{ row.is_active ? 'Faol' : 'Nofaol' }}
                  </el-tag>
                </template>
              </el-table-column>

              <el-table-column label="Amallar" min-width="220">
                <template #default="{ row }">
                  <div class="inline-actions">
                    <el-button size="small" @click="openEditOperator(row)">Tahrirlash</el-button>
                    <el-button
                      size="small"
                      :type="row.is_active ? 'warning' : 'success'"
                      @click="toggleOperator(row)"
                    >
                      {{ row.is_active ? 'Ochirib turish' : 'Faollashtirish' }}
                    </el-button>
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <div v-else class="empty-state">
              <el-empty description="Bu klubda hali operator yo'q">
                <el-button type="primary" @click="openCreateOperator">Operator qo'shish</el-button>
              </el-empty>
            </div>
          </el-tab-pane>

          <el-tab-pane label="Litsenziyalar" name="licenses">
            <div class="section-toolbar">
              <div>
                <h3 class="section-title">Biriktirilgan litsenziyalar</h3>
                <p class="section-copy">
                  Bu yerda aynan shu klubga biriktirilgan kalitlar ko'rsatiladi va yangi kalit ham shu tenantga ulanadi.
                </p>
              </div>

              <div class="inline-actions">
                <el-button :loading="licenseLoading" @click="loadLicenses">Yangilash</el-button>
                <el-button type="primary" @click="openCreateLicense">+ Litsenziya</el-button>
              </div>
            </div>

            <el-table v-if="licenses.length" :data="licenses" border class="saas-table">
              <el-table-column label="Kalit" min-width="250">
                <template #default="{ row }">
                  <div class="entity-cell">
                    <div class="entity-caption">License #{{ row.id }}</div>
                    <div class="entity-title">{{ row.key }}</div>
                    <div class="entity-subtitle">Muddat: {{ formatDateTime(row.expires_at) }}</div>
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
                      @click="openExtendLicense(row)"
                    >
                      Muddatni uzaytirish
                    </el-button>
                    <el-button
                      v-if="row.status === 'active'"
                      size="small"
                      type="danger"
                      plain
                      @click="revokeLicense(row)"
                    >
                      Bekor qilish
                    </el-button>
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <div v-else class="empty-state">
              <el-empty description="Bu klubga hali litsenziya biriktirilmagan">
                <el-button type="primary" @click="openCreateLicense">Litsenziya yaratish</el-button>
              </el-empty>
            </div>

            <div class="pagination-row">
              <el-pagination
                layout="prev, pager, next"
                :total="licenseTotal"
                :page-size="20"
                v-model:current-page="licensePage"
                @current-change="loadLicenses"
              />
            </div>
          </el-tab-pane>
        </el-tabs>
      </el-card>

      <div class="info-stack">
        <el-card class="surface-card" shadow="never">
          <div class="card-heading">
            <div>
              <p class="eyebrow">Qisqa ko'rinish</p>
              <h3 class="section-title">Klub holati</h3>
            </div>
          </div>

          <div class="kv-list">
            <div class="kv-row">
              <span class="kv-label">Tenant ID</span>
              <span class="kv-value">#{{ tenant?.id ?? route.params.id }}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Status</span>
              <span class="kv-value">{{ statusLabel(tenant?.status) }}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Operatorlar</span>
              <span class="kv-value">{{ operators.length }}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Litsenziyalar</span>
              <span class="kv-value">{{ licenseTotal }}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Kompyuterlar</span>
              <span class="kv-value">{{ tenant?.pc_count ?? 0 }}</span>
            </div>
          </div>
        </el-card>

        <el-card class="surface-card" shadow="never">
          <div class="card-heading">
            <div>
              <p class="eyebrow">SaaS tarifi</p>
              <h3 class="section-title">Monetizatsiya va feature</h3>
            </div>
          </div>

          <div class="kv-list">
            <div class="kv-row">
              <span class="kv-label">Joriy tarif</span>
              <span class="kv-value">
                <el-tag :type="planTagType(tenant?.saas_plan?.code)" round effect="light">
                  {{ planCodeLabel(tenant?.saas_plan?.code) }}
                </el-tag>
              </span>
            </div>
            <div class="kv-row">
              <span class="kv-label">1 ta PK narxi</span>
              <span class="kv-value">{{ formatCurrencyUzs(tenant?.saas_plan?.price_per_pc_uzs) }}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Taxminiy oylik</span>
              <span class="kv-value">{{ formatCurrencyUzs(tenant?.saas_plan?.estimated_monthly_price_uzs) }}</span>
            </div>
          </div>

          <el-form label-position="top" class="tenant-plan-form">
            <el-form-item label="Tarifni almashtirish">
              <el-select v-model="tenantPlanId" class="full-width">
                <el-option
                  v-for="plan in plans"
                  :key="plan.id"
                  :label="`${plan.name} • ${formatCurrencyUzs(plan.price_per_pc_uzs)} / PK`"
                  :value="plan.id"
                />
              </el-select>
            </el-form-item>
          </el-form>

          <div class="inline-actions">
            <el-button
              type="primary"
              :loading="planSaving"
              :disabled="!tenantPlanDirty"
              @click="saveTenantPlan"
            >
              Tarifni saqlash
            </el-button>
          </div>

          <div class="feature-chip-grid">
            <span
              v-for="feature in tenantFeatureEntries"
              :key="feature.key"
              class="feature-chip"
              :class="{ 'feature-chip--enabled': feature.enabled }"
            >
              {{ featureLabel(feature.key) }}
            </span>
          </div>
        </el-card>

        <el-card class="surface-card" shadow="never">
          <div class="card-heading">
            <div>
              <p class="eyebrow">Litsenziya signali</p>
              <h3 class="section-title">Joriy holat</h3>
            </div>
          </div>

          <div class="info-stack">
            <div class="status-metric status-metric--success">
              <p class="status-metric-label">Faol kalitlar</p>
              <p class="status-metric-value">{{ activeLicenseCount }}</p>
            </div>

            <div class="status-metric status-metric--warning">
              <p class="status-metric-label">So'nggi amal qilish muddati</p>
              <p class="status-metric-value" style="font-size: 18px">
                {{ latestLicenseExpiry }}
              </p>
            </div>

            <div class="status-metric status-metric--danger">
              <p class="status-metric-label">Oxirgi yaratilgan kalit</p>
              <p class="status-metric-value" style="font-size: 18px">
                {{ latestLicenseKey }}
              </p>
            </div>
          </div>
        </el-card>

        <AuditFeedCard
          title="So'nggi audit yozuvlari"
          :rows="auditEvents"
          :loading="auditLoading"
          :error="auditError"
          empty-description="Bu tenant bo'yicha hali audit yozuvi yo'q"
          @refresh="loadAudit"
        />
        <div class="hero-actions" style="margin-top: -8px">
          <el-button
            text
            type="primary"
            @click="router.push({ path: '/saas/audit', query: { target_id: tenantId } })"
          >
            Barcha yozuvlarni ko'rish →
          </el-button>
        </div>
      </div>
    </div>

    <el-dialog v-model="licenseOpen" title="Klub uchun litsenziya yaratish" width="420px">
      <el-form label-position="top">
        <el-form-item label="Muddat (kun)">
          <el-input-number v-model="days" :min="1" :max="365" class="full-width" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="licenseOpen = false">Bekor qilish</el-button>
        <el-button type="primary" :loading="creatingLicense" @click="createLicense">Yaratish</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="extendLicenseOpen" title="Litsenziya muddatini uzaytirish" width="460px">
      <el-form label-position="top">
        <el-form-item label="Litsenziya">
          <div class="entity-cell">
            <div class="entity-title">{{ extendLicenseTarget?.key || '-' }}</div>
            <div class="entity-subtitle">
              Hozirgi muddat: {{ formatDateTime(extendLicenseTarget?.expires_at) }}
            </div>
          </div>
        </el-form-item>

        <el-form-item label="Qo'shiladigan kun">
          <el-input-number v-model="extendLicenseDays" :min="1" :max="3650" class="full-width" />
        </el-form-item>

        <el-form-item label="Yangi muddat">
          <div class="entity-title">{{ extendLicensePreview }}</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="extendLicenseOpen = false">Bekor qilish</el-button>
        <el-button type="primary" :loading="extendingLicense" @click="extendSelectedLicense">
          Saqlash
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="opModalOpen"
      :title='opEditing ? "Operatorni tahrirlash" : "Operator qo&#39;shish"'
      width="520px"
    >
      <el-form label-position="top">
        <el-form-item v-if="!opEditing" label="Login">
          <el-input v-model="opForm.login" placeholder="operator_01" />
        </el-form-item>

        <el-form-item label="Ism">
          <el-input v-model="opForm.name" placeholder="Operator ismi" />
        </el-form-item>

        <el-form-item label="Rol">
          <el-select v-model="opForm.role" class="full-width">
            <el-option label="owner" value="owner" />
            <el-option label="admin" value="admin" />
            <el-option label="operator" value="operator" />
          </el-select>
        </el-form-item>

        <el-form-item label="Faol">
          <el-switch v-model="opForm.is_active" />
        </el-form-item>

        <el-form-item :label="opEditing ? 'Yangi parol' : 'Parol'">
          <el-input
            v-model="opForm.password"
            type="password"
            show-password
            placeholder="kamida 6 ta belgi"
          />
          <div class="muted-note">
            {{ opEditing ? "Parolni o'zgartirmasangiz bo'sh qoldiring." : '' }}
          </div>
        </el-form-item>

        <el-alert v-if="opError" :title="opError" type="error" show-icon />
      </el-form>

      <template #footer>
        <el-button @click="opModalOpen = false">Bekor qilish</el-button>
        <el-button type="primary" :loading="opSaving" @click="saveOperator">
          {{ opEditing ? 'Saqlash' : 'Yaratish' }}
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { WarningFilled } from '@element-plus/icons-vue'
import { saasApi } from '../../api/saas'
import { logAuditEvent } from '../../api/audit'
import { ElMessage } from 'element-plus'
import { confirmDestructive, confirmTypedName } from '../../utils/confirm'
import { useAuthStore } from '../../stores/auth'
import AuditFeedCard from '../../components/AuditFeedCard.vue'
import PageError from '../../components/PageError.vue'
import {
  calculateExtendedExpiry,
  extractPaginated,
  extractRows,
  featureLabel,
  formatCurrencyUzs,
  formatDateTime,
  planCodeLabel,
  planTagType,
  statusLabel,
  statusTagType,
} from '../../utils/saas'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const tab = ref('staff')

const tenant = ref(null)
const tenantLoading = ref(false)
const tenantError = ref('')
const plans = ref([])
const tenantPlanId = ref(null)
const planSaving = ref(false)

// Audit log mini-feed (top 5 latest entries for this tenant)
const auditEvents = ref([])
const auditLoading = ref(false)
const auditError = ref('')

// License modal
const licenseOpen = ref(false)
const creatingLicense = ref(false)
const days = ref(30)
const licenses = ref([])
const licenseLoading = ref(false)
const licenseTotal = ref(0)
const licensePage = ref(1)
const extendLicenseOpen = ref(false)
const extendingLicense = ref(false)
const extendLicenseTarget = ref(null)
const extendLicenseDays = ref(30)

// Operators
const opsLoading = ref(false)
const operators = ref([])

// Operator modal
const opModalOpen = ref(false)
const opEditing = ref(false)
const opSaving = ref(false)
const opError = ref('')

const opEditId = ref(null)
const opForm = ref({
  login: '',
  name: '',
  role: 'operator',
  is_active: true,
  password: '',
})

const tenantId = computed(() => Number(route.params.id))
const activeLicenseCount = computed(() => licenses.value.filter((row) => row.status === 'active').length)
const latestLicense = computed(() => licenses.value[0] || null)
const latestLicenseKey = computed(() => latestLicense.value?.key || 'Hali yaratilmagan')
const latestLicenseExpiry = computed(() => (
  latestLicense.value?.expires_at
    ? formatDateTime(latestLicense.value.expires_at)
    : 'Belgilanmagan'
))
const extendLicensePreview = computed(() => (
  extendLicenseTarget.value
    ? formatDateTime(calculateExtendedExpiry(extendLicenseTarget.value.expires_at, extendLicenseDays.value))
    : 'Belgilanmagan'
))
const tenantPlanDirty = computed(() => (
  Number(tenantPlanId.value || 0) !== Number(tenant.value?.saas_plan?.id || 0)
))
const tenantFeatureEntries = computed(() => Object.entries(tenant.value?.saas_plan?.features || {})
  .filter(([, enabled]) => typeof enabled === 'boolean')
  .map(([key, enabled]) => ({ key, enabled })))

const loadTenant = async () => {
  tenantLoading.value = true
  tenantError.value = ''
  try {
    const { data } = await saasApi.tenant(tenantId.value)
    tenant.value = data.data
    tenantPlanId.value = data.data?.saas_plan?.id ?? null
  } catch (error) {
    console.error('[TenantDetail] tenant yuklanmadi', error)
    tenantError.value = error?.response?.data?.message
      || error?.message
      || "Klub ma'lumotini olishda xato yuz berdi"
  } finally {
    tenantLoading.value = false
  }
}

const loadAudit = async () => {
  auditLoading.value = true
  auditError.value = ''
  try {
    const { data } = await saasApi.auditList({
      target_id: tenantId.value,
      per_page: 5,
      page: 1,
    })
    const root = data?.data
    const list = Array.isArray(root) ? root : Array.isArray(root?.data) ? root.data : []
    auditEvents.value = list.slice(0, 5)
  } catch (error) {
    console.error('[TenantDetail] audit log yuklanmadi', error)
    auditError.value = error?.response?.status === 404
      ? "Audit endpointi hali ishga tushmagan"
      : (error?.response?.data?.message || "Audit log yuklab bo'lmadi")
  } finally {
    auditLoading.value = false
  }
}

const loadPlans = async () => {
  try {
    const { data } = await saasApi.plans()
    plans.value = extractRows(data)
  } catch (error) {
    console.error('[TenantDetail] tariflar yuklanmadi', error)
  }
}

const loadOperators = async () => {
  opsLoading.value = true
  try {
    const { data } = await saasApi.tenantOperators(tenantId.value)
    operators.value = extractRows(data)
  } catch (error) {
    console.error('[TenantDetail] operatorlar yuklanmadi', error)
  } finally {
    opsLoading.value = false
  }
}

const loadLicenses = async () => {
  licenseLoading.value = true
  try {
    const { data } = await saasApi.licenses({
      page: licensePage.value,
      tenant_id: tenantId.value,
    })
    const result = extractPaginated(data)
    licenses.value = result.rows
    licenseTotal.value = result.total
    licensePage.value = result.currentPage
  } catch (error) {
    console.error('[TenantDetail] litsenziyalar yuklanmadi', error)
  } finally {
    licenseLoading.value = false
  }
}

watch(
  () => route.params.id,
  async () => {
    tab.value = 'staff'
    licensePage.value = 1
    await loadTenant()
    await Promise.all([loadOperators(), loadLicenses(), loadPlans(), loadAudit()])
  },
  { immediate: true },
)

const toggleTenant = async () => {
  if (!tenant.value) return

  const isSuspending = tenant.value.status === 'active'
  const newStatus = isSuspending ? 'suspended' : 'active'
  const tenantName = tenant.value.name

  try {
    if (isSuspending) {
      await confirmDestructive(
        `«${tenantName}» tenantni suspend qilish? Operator paneli darhol bloklanadi.`,
        {
          title: 'Klubni to\'xtatish',
          confirmButtonText: 'Davom etish',
          type: 'warning',
        },
      )
      await confirmTypedName(tenantName, {
        title: 'Tasdiqlovchi qadam',
        message: `Tasdiqlash uchun klub nomini aynan kiriting: «${tenantName}»`,
        confirmButtonText: 'Suspend qilish',
      })
    } else {
      await confirmDestructive(
        `«${tenantName}» tenantni faollashtirasizmi?`,
        { title: 'Faollashtirish', confirmButtonText: 'Faollashtirish', type: 'info' },
      )
    }

    await saasApi.updateTenant(tenant.value.id, { status: newStatus })
    ElMessage.success(isSuspending ? 'Klub to\'xtatildi' : 'Klub faollashtirildi')

    await logAuditEvent({
      action: isSuspending ? 'tenant.suspend' : 'tenant.activate',
      target_id: tenant.value.id,
      target_name: tenantName,
      performed_by: auth.admin?.email || null,
    })

    await Promise.all([loadTenant(), loadAudit()])
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    console.error('[TenantDetail] toggleTenant xato', error)
  }
}

const saveTenantPlan = async () => {
  if (!tenant.value || !tenantPlanDirty.value) return

  const targetPlan = plans.value.find((plan) => plan.id === tenantPlanId.value)

  try {
    await confirmDestructive(
      `«${tenant.value.name}» tenant tarifini «${targetPlan?.name || '—'}»ga o'zgartirasizmi? Bu summa shu oydan boshlab qayta hisoblanadi.`,
      {
        title: 'Tarifni almashtirish',
        confirmButtonText: 'Tarifni almashtirish',
        type: 'warning',
      },
    )
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    throw error
  }

  planSaving.value = true
  try {
    await saasApi.updateTenant(tenant.value.id, { saas_plan_id: tenantPlanId.value })
    ElMessage.success('Klub tarifi yangilandi')

    await logAuditEvent({
      action: 'tenant.plan.change',
      target_id: tenant.value.id,
      target_name: tenant.value.name,
      performed_by: auth.admin?.email || null,
      meta: { plan_id: tenantPlanId.value },
    })

    await Promise.all([loadTenant(), loadAudit()])
  } catch (error) {
    console.error('[TenantDetail] tarifni saqlash xato', error)
  } finally {
    planSaving.value = false
  }
}

const openCreateLicense = () => {
  days.value = 30
  licenseOpen.value = true
}

const createLicense = async () => {
  creatingLicense.value = true
  try {
    const expiresAt = new Date(Date.now() + days.value * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await saasApi.createLicense(tenant.value.id, { expires_at: expiresAt })
    ElMessage.success(`Litsenziya yaratildi: ${data.data.key}`)

    await logAuditEvent({
      action: 'license.create',
      target_id: data?.data?.id ?? null,
      target_name: data?.data?.key ?? null,
      performed_by: auth.admin?.email || null,
      meta: { tenant_id: tenant.value.id, days: days.value },
    })

    licenseOpen.value = false
    licensePage.value = 1
    await Promise.all([loadTenant(), loadLicenses(), loadAudit()])
  } catch (error) {
    console.error('[TenantDetail] litsenziya yaratish xato', error)
  } finally {
    creatingLicense.value = false
  }
}

const openExtendLicense = (row) => {
  extendLicenseTarget.value = row
  extendLicenseDays.value = 30
  extendLicenseOpen.value = true
}

const extendSelectedLicense = async () => {
  if (!extendLicenseTarget.value) return

  extendingLicense.value = true
  try {
    const expiresAt = calculateExtendedExpiry(
      extendLicenseTarget.value.expires_at,
      extendLicenseDays.value,
    )
    await saasApi.updateLicense(extendLicenseTarget.value.id, { expires_at: expiresAt })
    extendLicenseOpen.value = false
    ElMessage.success("Litsenziya muddati uzaytirildi")

    await logAuditEvent({
      action: 'license.extend',
      target_id: extendLicenseTarget.value.id,
      target_name: extendLicenseTarget.value.key,
      performed_by: auth.admin?.email || null,
      meta: { added_days: extendLicenseDays.value },
    })

    await Promise.all([loadTenant(), loadLicenses(), loadAudit()])
  } catch (error) {
    console.error('[TenantDetail] muddatni uzaytirish xato', error)
  } finally {
    extendingLicense.value = false
  }
}

const revokeLicense = async (row) => {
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

    await Promise.all([loadTenant(), loadLicenses(), loadAudit()])
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    console.error('[TenantDetail] revoke xato', error)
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

// Operators actions
const openCreateOperator = () => {
  opEditing.value = false
  opEditId.value = null
  opError.value = ''
  opForm.value = {
    login: '',
    name: '',
    role: 'operator',
    is_active: true,
    password: '',
  }
  opModalOpen.value = true
}

const openEditOperator = (row) => {
  opEditing.value = true
  opEditId.value = row.id
  opError.value = ''
  opForm.value = {
    login: row.login, // ko‘rinmaydi editda
    name: row.name || '',
    role: row.role,
    is_active: !!row.is_active,
    password: '',
  }
  opModalOpen.value = true
}

const toggleOperator = async (row) => {
  const willDisable = !!row.is_active
  const isOwner = (row.role || '').toLowerCase() === 'owner'
  try {
    if (willDisable) {
      const message = isOwner
        ? `«${row.name || row.login}» owner rolidagi operator. Uni o'chirsangiz klubning eng yuqori boshqaruvchisi tizimga kira olmaydi. Davom etamizmi?`
        : `«${row.name || row.login}» operatorni o'chirib turasizmi? Operator panelga kira olmaydi.`

      await confirmDestructive(message, {
        title: isOwner ? 'Owner operatorni o\'chirish' : 'Operatorni o\'chirish',
        confirmButtonText: 'O\'chirish',
        type: 'warning',
      })

      if (isOwner) {
        // Owner — qo'shimcha qadam: nomini terib tasdiqlatamiz
        await confirmTypedName(row.login, {
          title: 'Tasdiqlovchi qadam',
          message: `Owner operatorni o'chirish uchun login (${row.login})ni aynan kiriting.`,
          confirmButtonText: 'O\'chirish',
        })
      }
    }

    await saasApi.updateTenantOperator(row.id, { is_active: !row.is_active })
    ElMessage.success('Operator holati yangilandi')

    await logAuditEvent({
      action: willDisable ? 'operator.disable' : 'operator.enable',
      target_id: row.id,
      target_name: row.name || row.login,
      performed_by: auth.admin?.email || null,
      meta: { tenant_id: tenant.value?.id ?? null, role: row.role },
    })

    await Promise.all([loadOperators(), loadAudit()])
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    console.error('[TenantDetail] operator toggle xato', error)
  }
}

const saveOperator = async () => {
  opError.value = ''
  opSaving.value = true
  try {
    if (!tenant.value) return

    if (!opEditing.value) {
      // create
      if (!opForm.value.password || opForm.value.password.length < 6) {
        opError.value = 'Parol kamida 6 ta belgidan iborat bo`lsin'
        return
      }
      await saasApi.createTenantOperator(tenant.value.id, {
        login: opForm.value.login,
        name: opForm.value.name,
        role: opForm.value.role,
        is_active: opForm.value.is_active,
        password: opForm.value.password,
      })
      ElMessage.success('Operator yaratildi')
    } else {
      // update
      const payload = {
        name: opForm.value.name,
        role: opForm.value.role,
        is_active: opForm.value.is_active,
      }
      if (opForm.value.password && opForm.value.password.length >= 6) {
        payload.password = opForm.value.password
      }
      await saasApi.updateTenantOperator(opEditId.value, payload)
      ElMessage.success('Operator saqlandi')
    }

    opModalOpen.value = false
    await loadOperators()
  } catch (e) {
    opError.value = e?.response?.data?.message || 'Saqlashda xatolik yuz berdi'
  } finally {
    opSaving.value = false
  }
}
</script>
