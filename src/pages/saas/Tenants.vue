<template>
  <section class="page-stack">
    <div class="page-hero">
      <div>
        <p class="eyebrow">Tenantlar</p>
        <h2 class="page-title">Klublarni aniq va qulay boshqaring</h2>
        <p class="page-copy">
          Yangi klub yarating, faoliyat holatini almashtiring va har bir tenant bo'yicha ichki boshqaruvni bir joyda yuriting.
        </p>
      </div>

      <div class="hero-actions">
        <el-button plain :loading="loading" @click="load">Yangilash</el-button>
        <el-button plain @click="router.push('/saas/plans')">Tariflar</el-button>
        <el-button type="primary" @click="openCreate">+ Yangi klub</el-button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <p class="stat-label">Umumiy klub</p>
        <p class="stat-value">{{ total }}</p>
        <p class="stat-copy">Sistemadagi tenantlar soni</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Joriy sahifada faol</p>
        <p class="stat-value">{{ activeCount }}</p>
        <p class="stat-copy">Faol ishlayotgan klublar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Pro tarif</p>
        <p class="stat-value">{{ proCount }}</p>
        <p class="stat-copy">AI funksiyalari ochiq klublar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Joriy sahifa qiymati</p>
        <p class="stat-value stat-value--compact">{{ formatCurrencyUzs(pageMonthlyEstimate, { compact: true }) }}</p>
        <p class="stat-copy">Ko‘rinib turgan tenantlar bo‘yicha</p>
      </div>
    </div>

    <el-card class="surface-card" shadow="never">
      <div class="toolbar-grid">
        <el-input
          v-model="search"
          clearable
          placeholder="Klub nomi bo'yicha qidirish"
          @keyup.enter="applyFilters"
          @clear="applyFilters"
        />

        <el-select v-model="status" clearable placeholder="Holat" @change="applyFilters">
          <el-option label="Faol" value="active" />
          <el-option label="To'xtatilgan" value="suspended" />
        </el-select>

        <el-select v-model="planCode" clearable placeholder="Tarif" @change="applyFilters">
          <el-option
            v-for="plan in plans"
            :key="plan.id"
            :label="plan.name"
            :value="plan.code"
          />
        </el-select>

        <div class="toolbar-actions">
          <el-button :loading="loading" @click="applyFilters">Filtrlash</el-button>
          <el-button text @click="resetFilters">Tozalash</el-button>
        </div>
      </div>

      <el-table v-if="rows.length" :data="rows" border class="saas-table">
        <el-table-column label="Klub" min-width="280">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-caption">Tenant #{{ row.id }}</div>
              <div class="entity-title">{{ row.name }}</div>
              <div class="entity-subtitle">
                {{ row.saas_plan?.name || 'Basic' }} • {{ row.pc_count ?? 0 }} ta PK
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Tarif" min-width="220">
          <template #default="{ row }">
            <div class="entity-cell">
              <el-tag :type="planTagType(row.saas_plan?.code)" round effect="light">
                {{ planCodeLabel(row.saas_plan?.code) }}
              </el-tag>
              <div class="entity-subtitle">
                {{ formatCurrencyUzs(row.saas_plan?.price_per_pc_uzs) }} / 1 PK
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Park va oylik qiymat" min-width="220">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-title">{{ row.pc_count ?? 0 }} ta kompyuter</div>
              <div class="entity-subtitle">
                {{ formatCurrencyUzs(row.saas_plan?.estimated_monthly_price_uzs) }} / oy
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Holat" width="170">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" round effect="light">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="Tezkor amallar" min-width="230">
          <template #default="{ row }">
            <div class="inline-actions">
              <el-button size="small" @click="go(row)">Ochish</el-button>
              <el-button
                size="small"
                :type="row.status === 'active' ? 'warning' : 'success'"
                @click="toggle(row)"
              >
                {{ row.status === 'active' ? "To'xtatish" : 'Faollashtirish' }}
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-else class="empty-state">
        <el-empty description="Hozircha klub topilmadi">
          <el-button type="primary" @click="openCreate">Birinchi klubni yaratish</el-button>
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

    <el-dialog v-model="createOpen" title="Yangi klub yaratish" width="460px">
      <el-form label-position="top">
        <el-form-item label="Klub nomi">
          <el-input v-model="createName" placeholder="Masalan: Chilonzor Club" />
        </el-form-item>

        <el-form-item label="Holat">
          <el-select v-model="createStatus" class="full-width">
            <el-option label="Faol" value="active" />
            <el-option label="To'xtatilgan" value="suspended" />
          </el-select>
        </el-form-item>

        <el-form-item label="Tarif">
          <el-select v-model="createPlanId" class="full-width">
            <el-option
              v-for="plan in plans"
              :key="plan.id"
              :label="`${plan.name} • ${formatCurrencyUzs(plan.price_per_pc_uzs)} / PK`"
              :value="plan.id"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="createOpen = false">Bekor qilish</el-button>
        <el-button type="primary" :loading="creating" @click="createTenant">Yaratish</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { saasApi } from '../../api/saas'
import { ElMessage } from 'element-plus'
import {
  extractPaginated,
  extractRows,
  formatCurrencyUzs,
  planCodeLabel,
  planTagType,
  statusLabel,
  statusTagType,
} from '../../utils/saas'

const router = useRouter()

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const page = ref(1)
const plans = ref([])

const search = ref('')
const status = ref('')
const planCode = ref('')

const createOpen = ref(false)
const creating = ref(false)
const createName = ref('')
const createStatus = ref('active')
const createPlanId = ref(null)

const activeCount = computed(() => rows.value.filter((row) => row.status === 'active').length)
const proCount = computed(() => rows.value.filter((row) => row.saas_plan?.code === 'pro').length)
const pageMonthlyEstimate = computed(() => (
  rows.value.reduce((sum, row) => sum + Number(row.saas_plan?.estimated_monthly_price_uzs ?? 0), 0)
))

const loadPlans = async () => {
  const { data } = await saasApi.plans()
  plans.value = extractRows(data)
  if (!createPlanId.value) {
    createPlanId.value = plans.value.find((plan) => plan.code === 'basic')?.id ?? plans.value[0]?.id ?? null
  }
}

const load = async () => {
  loading.value = true
  try {
    const { data } = await saasApi.tenants({
      page: page.value,
      search: search.value || undefined,
      status: status.value || undefined,
      plan_code: planCode.value || undefined,
    })
    const result = extractPaginated(data)
    rows.value = result.rows
    total.value = result.total
    page.value = result.currentPage
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadPlans(), load()])
})

const applyFilters = () => {
  page.value = 1
  load()
}

const resetFilters = () => {
  search.value = ''
  status.value = ''
  planCode.value = ''
  page.value = 1
  load()
}

const go = (row) => router.push(`/saas/tenants/${row.id}`)

const toggle = async (row) => {
  const newStatus = row.status === 'active' ? 'suspended' : 'active'
  await saasApi.updateTenant(row.id, { status: newStatus })
  ElMessage.success("Klub holati yangilandi")
  await load()
}

const openCreate = () => {
  createName.value = ''
  createStatus.value = 'active'
  createPlanId.value = plans.value.find((plan) => plan.code === 'basic')?.id ?? plans.value[0]?.id ?? null
  createOpen.value = true
}

const createTenant = async () => {
  if (!createName.value.trim()) {
    ElMessage.warning('Klub nomini kiriting')
    return
  }

  creating.value = true
  try {
    await saasApi.createTenant({
      name: createName.value.trim(),
      status: createStatus.value,
      saas_plan_id: createPlanId.value,
    })
    ElMessage.success('Klub yaratildi')
    createOpen.value = false
    page.value = 1
    await load()
  } finally {
    creating.value = false
  }
}
</script>
