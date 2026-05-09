<template>
  <section class="page-stack">
    <div class="page-hero">
      <div>
        <p class="eyebrow">Landing leadlar</p>
        <h2 class="page-title">O‘rnatish so‘rovlarini nazorat qiling</h2>
        <p class="page-copy">
          Nexora landingdan yuborilgan klub nomi, aloqa, kompyuter soni va tarif qiziqishi shu yerda jamlanadi.
        </p>
      </div>

      <div class="hero-actions">
        <el-button plain :loading="loading" @click="load">Yangilash</el-button>
        <el-button plain @click="resetFilters">Filtrlarni tozalash</el-button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <p class="stat-label">Umumiy so‘rov</p>
        <p class="stat-value">{{ total }}</p>
        <p class="stat-copy">Bazadagi barcha landing leadlar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Yangi</p>
        <p class="stat-value">{{ statusCount('new') }}</p>
        <p class="stat-copy">Joriy sahifada hali bog‘lanilmagan</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Pro qiziqish</p>
        <p class="stat-value">{{ proCount }}</p>
        <p class="stat-copy">AI tarifiga qiziqqan klublar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Taxminiy park</p>
        <p class="stat-value">{{ pcCount }}</p>
        <p class="stat-copy">Joriy sahifadagi kompyuterlar soni</p>
      </div>
    </div>

    <PageError
      v-if="errorMessage"
      :description="errorMessage"
      @retry="load"
    />

    <el-card v-loading="loading" class="surface-card" shadow="never">
      <div class="toolbar-grid">
        <el-input
          v-model="search"
          clearable
          placeholder="Klub, shahar yoki aloqa bo‘yicha qidirish"
          @keyup.enter="applyFilters"
          @clear="applyFilters"
        />

        <el-select v-model="status" clearable placeholder="Holat" @change="applyFilters">
          <el-option label="Yangi" value="new" />
          <el-option label="Bog'lanildi" value="contacted" />
          <el-option label="Klubga aylandi" value="converted" />
          <el-option label="Arxiv" value="archived" />
        </el-select>

        <el-select v-model="planCode" clearable placeholder="Tarif" @change="applyFilters">
          <el-option label="Basic" value="basic" />
          <el-option label="Pro" value="pro" />
        </el-select>

        <div class="toolbar-actions">
          <el-button :loading="loading" @click="applyFilters">Filtrlash</el-button>
          <el-button text @click="resetFilters">Tozalash</el-button>
        </div>
      </div>

      <el-table v-if="rows.length" :data="rows" border class="saas-table landing-leads-table">
        <el-table-column label="Klub" min-width="280">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-caption">Lead #{{ row.id }} • {{ formatDateTime(row.created_at) }}</div>
              <div class="entity-title">{{ row.club_name }}</div>
              <div class="entity-subtitle">{{ row.city || 'Shahar kiritilmagan' }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Aloqa" min-width="230">
          <template #default="{ row }">
            <div class="entity-cell">
              <div class="entity-title">{{ row.contact }}</div>
              <div class="entity-subtitle">{{ row.locale?.toUpperCase() || 'UZ' }} • {{ row.source }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Tarif va park" min-width="200">
          <template #default="{ row }">
            <div class="entity-cell">
              <el-tag :type="planTagType(row.plan_code)" round effect="light">
                {{ planCodeLabel(row.plan_code) }}
              </el-tag>
              <div class="entity-subtitle">{{ row.pc_count }} ta kompyuter</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Izoh" min-width="300">
          <template #default="{ row }">
            <div class="lead-message">
              {{ row.message || 'Izoh qoldirilmagan' }}
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Holat va amallar" min-width="340">
          <template #default="{ row }">
            <div class="lead-status-actions">
              <el-tag :type="leadStatusTagType(row.status)" round effect="light" class="lead-status-tag">
                {{ leadStatusLabel(row.status) }}
              </el-tag>

              <div class="lead-action-grid">
                <el-button
                  size="small"
                  :disabled="row.status === 'contacted'"
                  @click="setStatus(row, 'contacted')"
                >
                  Bog‘landim
                </el-button>
                <el-button
                  size="small"
                  type="success"
                  :disabled="row.status === 'converted'"
                  @click="setStatus(row, 'converted')"
                >
                  Klub bo‘ldi
                </el-button>
                <el-button
                  size="small"
                  type="info"
                  :disabled="row.status === 'archived'"
                  @click="setStatus(row, 'archived')"
                >
                  Arxiv
                </el-button>
              </div>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-else class="empty-state">
        <el-empty description="Hozircha landing so‘rovi topilmadi" />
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
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { saasApi } from '../../api/saas'
import { logAuditEvent } from '../../api/audit'
import { confirmDestructive } from '../../utils/confirm'
import { useAuthStore } from '../../stores/auth'
import PageError from '../../components/PageError.vue'
import {
  extractPaginated,
  formatDateTime,
  leadStatusLabel,
  leadStatusTagType,
  planCodeLabel,
  planTagType,
} from '../../utils/saas'

const auth = useAuthStore()

const loading = ref(false)
const errorMessage = ref('')
const rows = ref([])
const total = ref(0)
const page = ref(1)

const search = ref('')
const status = ref('')
const planCode = ref('')

const proCount = computed(() => rows.value.filter((row) => row.plan_code === 'pro').length)
const pcCount = computed(() => rows.value.reduce((sum, row) => sum + Number(row.pc_count ?? 0), 0))

const statusCount = (value) => rows.value.filter((row) => row.status === value).length

const load = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const { data } = await saasApi.landingLeads({
      page: page.value,
      search: search.value || undefined,
      status: status.value || undefined,
      plan_code: planCode.value || undefined,
    })
    const result = extractPaginated(data)
    rows.value = result.rows
    total.value = result.total
    page.value = result.currentPage
  } catch (error) {
    console.error('[LandingLeads] yuklashda xato', error)
    errorMessage.value = error?.response?.data?.message
      || error?.message
      || "Landing leadlarni olishda xato yuz berdi"
  } finally {
    loading.value = false
  }
}

onMounted(load)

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

const setStatus = async (row, nextStatus) => {
  try {
    if (nextStatus === 'archived') {
      await confirmDestructive(
        `«${row.club_name}» so'rovini arxivga olasizmi?`,
        {
          title: 'Arxiv',
          confirmButtonText: 'Arxivga olish',
          type: 'warning',
        },
      )
    }

    await saasApi.updateLandingLead(row.id, { status: nextStatus })
    ElMessage.success(`So'rov holati: ${leadStatusLabel(nextStatus)}`)

    await logAuditEvent({
      action: `lead.status.${nextStatus}`,
      target_id: row.id,
      target_name: row.club_name,
      performed_by: auth.admin?.email || null,
    })

    await load()
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    console.error('[LandingLeads] status o\'zgartirish xato', error)
  }
}
</script>
