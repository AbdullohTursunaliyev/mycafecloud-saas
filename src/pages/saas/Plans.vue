<template>
  <section class="page-stack">
    <div class="page-hero">
      <div>
        <p class="eyebrow">Tariflar</p>
        <h2 class="page-title">Basic va Pro monetizatsiyasini boshqaring</h2>
        <p class="page-copy">
          Har bir klub uchun tarif tenant darajasida ishlaydi. Narx har bir kompyuter uchun
          hisoblanadi, AI funksiyalar esa shu yerda yoqiladi yoki o‘chiriladi.
        </p>
      </div>

      <div class="hero-actions">
        <el-button plain :loading="loading" @click="load">Yangilash</el-button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <p class="stat-label">Jami tarif</p>
        <p class="stat-value">{{ plans.length }}</p>
        <p class="stat-copy">Sistemadagi SaaS planlar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Faol tarif</p>
        <p class="stat-value">{{ activePlans }}</p>
        <p class="stat-copy">Sotuvda ishlayotgan planlar</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Basic narxi</p>
        <p class="stat-value">{{ formatCurrencyUzs(basicPlan?.price_per_pc_uzs) }}</p>
        <p class="stat-copy">1 ta kompyuter uchun oylik</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Pro narxi</p>
        <p class="stat-value">{{ formatCurrencyUzs(proPlan?.price_per_pc_uzs) }}</p>
        <p class="stat-copy">AI va premium funksiyalar bilan</p>
      </div>
    </div>

    <PageError
      v-if="errorMessage"
      :description="errorMessage"
      @retry="load"
    />

    <div v-if="loading && !plans.length" class="plans-grid">
      <el-card
        v-for="placeholder in 2"
        :key="placeholder"
        class="surface-card plan-card"
        shadow="never"
      >
        <el-skeleton :rows="6" animated />
      </el-card>
    </div>

    <div v-else-if="!plans.length && !loading && !errorMessage" class="empty-state">
      <el-empty description="Hozircha tarif yaratilmagan" />
    </div>

    <div v-else class="plans-grid">
      <el-card
        v-for="plan in plans"
        :key="plan.id"
        class="surface-card plan-card"
        shadow="never"
      >
        <div class="card-heading">
          <div>
            <div class="meta-pills plan-pills">
              <el-tag :type="planTagType(plan.code)" round effect="light">
                {{ planCodeLabel(plan.code) }}
              </el-tag>
              <el-tag :type="statusTagType(draftFor(plan.id).status)" round effect="light">
                {{ statusLabel(draftFor(plan.id).status) }}
              </el-tag>
            </div>
            <h3 class="section-title">{{ plan.name }}</h3>
            <p class="section-copy">
              Har bir kompyuter uchun oylik tarif va ushbu plan ochadigan feature’lar.
            </p>
          </div>

          <div class="status-metric plan-price-chip">
            <p class="status-metric-label">1 PK / oy</p>
            <p class="status-metric-value">{{ formatCurrencyUzs(draftFor(plan.id).price_per_pc_uzs) }}</p>
          </div>
        </div>

        <el-form label-position="top" class="plan-form-grid">
          <el-form-item label="Plan nomi">
            <el-input
              v-model="draftFor(plan.id).name"
              :placeholder="`${planCodeLabel(plan.code)} tarif`"
            />
          </el-form-item>

          <el-form-item label="Holat">
            <el-select v-model="draftFor(plan.id).status" class="full-width">
              <el-option label="Faol" value="active" />
              <el-option label="To‘xtatilgan" value="suspended" />
            </el-select>
          </el-form-item>

          <el-form-item label="1 ta kompyuter narxi (UZS)" class="plan-form-wide">
            <el-input-number
              v-model="draftFor(plan.id).price_per_pc_uzs"
              :min="0"
              :step="1000"
              :controls="false"
              class="full-width"
            />
          </el-form-item>
        </el-form>

        <div class="plan-quota-panel">
          <div>
            <h4 class="section-title plan-feature-title">AI limitlar</h4>
            <p class="section-copy">
              Oylik request va taxminiy OpenAI xarajat limiti. 0 bo‘lsa limit qo‘yilmaydi.
            </p>
          </div>

          <el-form label-position="top" class="plan-form-grid plan-quota-grid">
            <el-form-item label="AI request / oy">
              <el-input-number
                v-model="draftFor(plan.id).features.ai_monthly_request_limit"
                :min="0"
                :step="100"
                :controls="false"
                class="full-width"
              />
            </el-form-item>

            <el-form-item label="AI cost / oy (USD)">
              <el-input-number
                v-model="draftFor(plan.id).features.ai_monthly_cost_limit_usd"
                :min="0"
                :step="1"
                :precision="2"
                :controls="false"
                class="full-width"
              />
            </el-form-item>
          </el-form>
        </div>

        <div class="section-toolbar plan-feature-toolbar">
          <div>
            <h4 class="section-title plan-feature-title">Feature matrix</h4>
            <p class="section-copy">Basic va Pro plan ichida qaysi AI servislar ochiqligini boshqaring.</p>
          </div>

          <div class="meta-pill">
            {{ enabledFeatureCount(plan.id) }} / {{ featureKeys.length }} aktiv
          </div>
        </div>

        <div class="feature-grid">
          <label
            v-for="feature in featureKeys"
            :key="feature"
            class="feature-toggle"
          >
            <div>
              <p class="feature-title">{{ featureLabel(feature) }}</p>
              <p class="feature-copy">{{ featureDescriptions[feature] }}</p>
            </div>

            <el-switch v-model="draftFor(plan.id).features[feature]" />
          </label>
        </div>

        <div class="hero-actions">
          <el-button
            type="primary"
            :loading="savingId === plan.id"
            @click="savePlan(plan)"
          >
            Tarifni saqlash
          </el-button>
        </div>
      </el-card>
    </div>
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
  extractRows,
  featureLabel,
  formatCurrencyUzs,
  planCodeLabel,
  planTagType,
  statusLabel,
  statusTagType,
} from '../../utils/saas'

const auth = useAuthStore()

const loading = ref(false)
const errorMessage = ref('')
const savingId = ref(null)
const plans = ref([])
const drafts = ref({})

const featureKeys = ['nexora_ai', 'ai_generation', 'ai_insights', 'ai_autopilot']
const featureDescriptions = {
  nexora_ai: 'Operator va owner uchun Nexora boshqaruvi.',
  ai_generation: 'Visual, banner va AI draft generatsiyasi.',
  ai_insights: 'Hisobotlarda AI xulosalar va premium signal.',
  ai_autopilot: 'Proactive tavsiya va safe autopilot amallari.',
}

const activePlans = computed(() => plans.value.filter((plan) => plan.status === 'active').length)
const basicPlan = computed(() => plans.value.find((plan) => plan.code === 'basic') ?? null)
const proPlan = computed(() => plans.value.find((plan) => plan.code === 'pro') ?? null)

const ensureDrafts = (rows) => {
  const nextDrafts = {}

  rows.forEach((plan) => {
    nextDrafts[plan.id] = {
      name: plan.name,
      status: plan.status,
      price_per_pc_uzs: Number(plan.price_per_pc_uzs ?? 0),
      features: {
        nexora_ai: !!plan.features?.nexora_ai,
        ai_generation: !!plan.features?.ai_generation,
        ai_insights: !!plan.features?.ai_insights,
        ai_autopilot: !!plan.features?.ai_autopilot,
        ai_monthly_request_limit: Number(plan.features?.ai_monthly_request_limit ?? 0),
        ai_monthly_cost_limit_usd: Number(plan.features?.ai_monthly_cost_limit_usd ?? 0),
      },
    }
  })

  drafts.value = nextDrafts
}

const draftFor = (planId) => drafts.value[planId] ?? {
  name: '',
  status: 'active',
  price_per_pc_uzs: 0,
  features: {
    nexora_ai: false,
    ai_generation: false,
    ai_insights: false,
    ai_autopilot: false,
    ai_monthly_request_limit: 0,
    ai_monthly_cost_limit_usd: 0,
  },
}

const enabledFeatureCount = (planId) => (
  featureKeys.filter((key) => draftFor(planId).features[key]).length
)

const load = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const { data } = await saasApi.plans()
    const rows = extractRows(data)
    plans.value = rows
    ensureDrafts(rows)
  } catch (error) {
    console.error('[Plans] yuklashda xato', error)
    errorMessage.value = error?.response?.data?.message
      || error?.message
      || "Tariflar ro'yxatini olishda xato yuz berdi"
  } finally {
    loading.value = false
  }
}

onMounted(load)

const savePlan = async (plan) => {
  const draft = draftFor(plan.id)

  // Tarif barcha tenantlarning oylik schyotini o'zgartiradi —
  // tasodifiy clicklarning oldi olinadi.
  try {
    const willSuspend = draft.status === 'suspended' && plan.status !== 'suspended'
    const message = willSuspend
      ? `«${plan.name}» tarifini to'xtatasizmi? Bu tarifda yangi tenant ochib bo'lmaydi.`
      : `«${plan.name}» tarifini saqlaysizmi? O'zgarishlar barcha tenantlarning hisob-kitobiga ta'sir qiladi.`

    await confirmDestructive(message, {
      title: 'Tarifni saqlash',
      confirmButtonText: 'Saqlash',
      type: willSuspend ? 'warning' : 'info',
    })
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
    throw error
  }

  savingId.value = plan.id

  try {
    const payload = {
      name: draft.name?.trim() || plan.name,
      status: draft.status,
      price_per_pc_uzs: Number(draft.price_per_pc_uzs ?? 0),
      features: featureKeys.reduce((carry, key) => {
        carry[key] = !!draft.features[key]
        return carry
      }, {
        ai_monthly_request_limit: Number(draft.features.ai_monthly_request_limit ?? 0),
        ai_monthly_cost_limit_usd: Number(draft.features.ai_monthly_cost_limit_usd ?? 0),
      }),
    }

    await saasApi.updatePlan(plan.id, payload)
    ElMessage.success(`${planCodeLabel(plan.code)} tarif saqlandi`)

    await logAuditEvent({
      action: 'plan.update',
      target_id: plan.id,
      target_name: plan.name,
      performed_by: auth.admin?.email || null,
      meta: { status: payload.status, price_per_pc_uzs: payload.price_per_pc_uzs },
    })

    await load()
  } catch (error) {
    console.error('[Plans] saqlash xato', error)
  } finally {
    savingId.value = null
  }
}
</script>
