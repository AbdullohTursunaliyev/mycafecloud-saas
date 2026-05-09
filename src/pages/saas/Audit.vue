<template>
  <section class="page-stack">
    <div class="page-hero">
      <div>
        <p class="eyebrow">Audit log</p>
        <h2 class="page-title">Destruktiv amallarning to'liq tarixi</h2>
        <p class="page-copy">
          Klubni to'xtatish, litsenziyani bekor qilish, tarif o'zgartirishi —
          har bir amalning kim, qachon va qaysi resursga bajarganini shu yerda ko'ring.
        </p>
      </div>

      <div class="hero-actions">
        <el-button plain :loading="loading" @click="load">Yangilash</el-button>
        <el-button text @click="resetFilters">Filtrlarni tozalash</el-button>
      </div>
    </div>

    <el-card class="surface-card" shadow="never">
      <div class="toolbar-grid">
        <el-input
          v-model="search"
          clearable
          placeholder="Aksiya yoki resurs nomi (masalan: tenant.suspend)"
          @keyup.enter="applyFilters"
          @clear="applyFilters"
        />

        <el-select
          v-model="action"
          clearable
          placeholder="Aksiya turi"
          @change="applyFilters"
        >
          <el-option
            v-for="opt in actionOptions"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>

        <el-input
          v-model.number="targetId"
          clearable
          type="number"
          placeholder="Resurs ID"
          @keyup.enter="applyFilters"
          @clear="applyFilters"
        />

        <div class="toolbar-actions">
          <el-button :loading="loading" @click="applyFilters">Filtrlash</el-button>
        </div>
      </div>

      <div v-if="loading && !rows.length" class="audit-feed">
        <el-skeleton :rows="6" animated />
      </div>

      <PageError
        v-else-if="errorMessage"
        :description="errorMessage"
        @retry="load"
      />

      <el-table v-else-if="rows.length" :data="rows" border class="saas-table">
        <el-table-column label="Aksiya" min-width="200">
          <template #default="{ row }">
            <div class="entity-cell">
              <span class="audit-feed-row__action">{{ row.action }}</span>
              <div class="entity-subtitle">{{ formatDateTime(row.created_at) }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Resurs" min-width="240">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-title">
                {{ row.target_name || "—" }}
              </div>
              <div class="entity-subtitle">
                {{ row.target_id ? `ID #${row.target_id}` : "Resurs ko'rsatilmagan" }}
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Operator" min-width="220">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-title">{{ row.performed_by || "Tizim" }}</div>
              <div class="entity-subtitle">{{ formatMeta(row.meta) }}</div>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-else class="empty-state">
        <el-empty description="Filtr bo'yicha audit yozuvlari topilmadi" />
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
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { saasApi } from '../../api/saas'
import { extractPaginated, formatDateTime } from '../../utils/saas'
import PageError from '../../components/PageError.vue'

const route = useRoute()

const loading = ref(false)
const errorMessage = ref('')
const rows = ref([])
const total = ref(0)
const page = ref(1)

const search = ref('')
const action = ref('')
const targetId = ref(route.query.target_id ? Number(route.query.target_id) : null)

const actionOptions = [
    { value: 'tenant.suspend', label: 'Tenant suspend' },
    { value: 'tenant.activate', label: 'Tenant activate' },
    { value: 'tenant.create', label: 'Tenant create' },
    { value: 'tenant.plan.change', label: 'Tarifni almashtirish' },
    { value: 'license.create', label: 'Litsenziya yaratish' },
    { value: 'license.revoke', label: 'Litsenziya bekor qilish' },
    { value: 'license.extend', label: 'Litsenziya muddat' },
    { value: 'plan.update', label: 'Plan tahrir' },
    { value: 'operator.disable', label: 'Operator o\'chirish' },
    { value: 'operator.enable', label: 'Operator yoqish' },
    { value: 'lead.status.archived', label: 'Lead arxiv' },
]

function formatMeta(meta) {
    if (!meta || typeof meta !== 'object') return ''
    try {
        return Object.entries(meta)
            .slice(0, 3)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' • ')
    } catch {
        return ''
    }
}

const load = async () => {
    loading.value = true
    errorMessage.value = ''
    try {
        const { data } = await saasApi.auditList({
            page: page.value,
            search: search.value || undefined,
            action: action.value || undefined,
            target_id: targetId.value || undefined,
        })
        const result = extractPaginated(data)
        rows.value = result.rows
        total.value = result.total
        page.value = result.currentPage
    } catch (error) {
        // skipGlobalToast'da bo'lgani uchun bu yerda foydalanuvchiga xabar beramiz
        console.error('[Audit] yuklashda xato', error)
        errorMessage.value = error?.response?.data?.message
            || error?.message
            || "Audit yozuvlarini olishda xato yuz berdi"
    } finally {
        loading.value = false
    }
}

const applyFilters = () => {
    page.value = 1
    load()
}

const resetFilters = () => {
    search.value = ''
    action.value = ''
    targetId.value = null
    page.value = 1
    load()
}

onMounted(load)
</script>
