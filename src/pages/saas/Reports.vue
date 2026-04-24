<template>
  <section class="page-stack">
    <div class="page-hero">
      <div>
        <p class="eyebrow">SaaS hisobotlari</p>
        <h2 class="page-title">MRR va platforma o‘sishini kuzating</h2>
        <p class="page-copy">
          Hozirgi recurring revenue, klublar o‘sishi, ulangan PKlar va plan split shu yerda
          yig‘ilgan. Bu sahifa product va monetizatsiya holatini tez ko‘rsatadi.
        </p>
      </div>

      <div class="hero-actions">
        <el-button plain :loading="loading" @click="load">Yangilash</el-button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <p class="stat-label">Joriy MRR</p>
        <p class="stat-value stat-value--compact">{{ formatCurrencyUzs(metrics.current_mrr_uzs) }}</p>
        <p class="stat-copy">Oyma-oy recurring revenue bazasi</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">MRR o‘sishi</p>
        <p class="stat-value" :class="growthClass">{{ signedPercent(metrics.mrr_growth_percent) }}</p>
        <p class="stat-copy">{{ signedCurrency(metrics.mrr_growth_uzs) }} vs oldingi oy</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Ulangan PKlar</p>
        <p class="stat-value">{{ metrics.connected_pcs }}</p>
        <p class="stat-copy">{{ metrics.online_pcs }} tasi hozir online</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">Faol tenantlar</p>
        <p class="stat-value">{{ metrics.active_tenants }}</p>
        <p class="stat-copy">{{ metrics.total_tenants }} klub ichidan</p>
      </div>
    </div>

    <div class="report-grid">
      <el-card class="surface-card" shadow="never">
        <div class="card-heading">
          <div>
            <p class="eyebrow">Revenue signal</p>
            <h3 class="section-title">MRR va o‘sish</h3>
          </div>
          <div class="meta-pill">{{ formatCurrencyUzs(metrics.arr_uzs, { compact: true }) }} ARR</div>
        </div>

        <div class="report-kv-list">
          <div class="kv-row">
            <span class="kv-label">Oldingi oy MRR</span>
            <span class="kv-value">{{ formatCurrencyUzs(metrics.previous_mrr_uzs) }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-label">Bu oy yangi MRR</span>
            <span class="kv-value">{{ formatCurrencyUzs(metrics.this_month_new_mrr_uzs) }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-label">O‘rtacha klub qiymati</span>
            <span class="kv-value">{{ formatCurrencyUzs(metrics.avg_mrr_per_tenant_uzs) }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-label">Bu oy yangi tenant</span>
            <span class="kv-value">{{ metrics.this_month_new_tenants }}</span>
          </div>
        </div>
      </el-card>

      <el-card class="surface-card" shadow="never">
        <div class="card-heading">
          <div>
            <p class="eyebrow">Plan mix</p>
            <h3 class="section-title">Basic va Pro taqsimoti</h3>
          </div>
        </div>

        <div class="donut-chart-shell">
          <VueApexCharts
            v-if="hasPlanMix"
            type="donut"
            height="280"
            :options="planMixChartOptions"
            :series="planMixChartSeries"
          />

          <div class="mix-stack">
            <div
              v-for="plan in planMix"
              :key="plan.code"
              class="mix-row"
            >
              <div class="mix-copy">
                <div class="inline-actions">
                  <el-tag :type="planTagType(plan.code)" round effect="light">
                    {{ planCodeLabel(plan.code) }}
                  </el-tag>
                  <span class="entity-subtitle">{{ plan.active_tenant_count }} faol klub</span>
                </div>
                <div class="entity-title">{{ formatCurrencyUzs(plan.mrr_uzs) }}</div>
                <div class="entity-subtitle">
                  {{ plan.connected_pcs }} ta PK • {{ formatCurrencyUzs(plan.price_per_pc_uzs) }} / PK
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <el-card class="surface-card report-grid-span" shadow="never">
        <div class="card-heading">
          <div>
            <p class="eyebrow">Trend</p>
            <h3 class="section-title">So‘nggi 6 oylik o‘sish</h3>
          </div>
          <div class="inline-actions">
            <div class="meta-pill">Hozir: {{ formatCurrencyUzs(latestTrend.mrr_uzs, { compact: true }) }}</div>
            <div class="meta-pill">Boshlanish: {{ formatCurrencyUzs(firstTrend.mrr_uzs, { compact: true }) }}</div>
          </div>
        </div>

        <div class="trend-chart-shell">
          <div class="trend-chart-headline">
            <div>
              <p class="trend-chart-value">{{ signedCurrency(metrics.mrr_growth_uzs) }}</p>
              <p class="trend-chart-caption">MRR o‘sishi • {{ signedPercent(metrics.mrr_growth_percent) }}</p>
            </div>
            <div class="trend-chart-sidecopy">
              <p class="trend-meta">{{ metrics.active_tenants }} faol klub</p>
              <p class="trend-meta">{{ metrics.connected_pcs }} ulangan PK</p>
            </div>
          </div>

          <VueApexCharts
            v-if="trend.length"
            type="area"
            height="300"
            :options="trendChartOptions"
            :series="trendChartSeries"
          />

          <div class="trend-label-strip">
            <div
              v-for="point in trend"
              :key="point.month"
              class="trend-label-card"
            >
              <p class="trend-month">{{ point.label }}</p>
              <p class="trend-value">{{ formatCurrencyUzs(point.mrr_uzs, { compact: true }) }}</p>
              <p class="trend-meta">{{ point.tenant_count }} klub • +{{ point.new_tenants }}</p>
            </div>
          </div>
        </div>
      </el-card>

      <el-card class="surface-card report-grid-span" shadow="never">
        <div class="card-heading">
          <div>
            <p class="eyebrow">Yangi klublar</p>
            <h3 class="section-title">So‘nggi qo‘shilgan tenantlar</h3>
          </div>
        </div>

        <div v-if="recentTenants.length" class="recent-grid">
          <div
            v-for="tenant in recentTenants"
            :key="tenant.id"
            class="recent-card"
          >
            <div class="inline-actions">
              <el-tag :type="statusTagType(tenant.status)" round effect="light">
                {{ statusLabel(tenant.status) }}
              </el-tag>
              <el-tag :type="planTagType(tenant.saas_plan?.code)" round effect="light">
                {{ planCodeLabel(tenant.saas_plan?.code) }}
              </el-tag>
            </div>
            <p class="entity-title">{{ tenant.name }}</p>
            <p class="entity-subtitle">
              {{ formatDateTime(tenant.created_at, { dateOnly: true }) }} • {{ tenant.pc_count }} ta PK
            </p>
            <p class="recent-value">{{ formatCurrencyUzs(tenant.saas_plan?.estimated_monthly_price_uzs) }}</p>
          </div>
        </div>

        <div v-else class="empty-state">
          <el-empty description="Hozircha tenant statistikasi yo‘q" />
        </div>
      </el-card>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import {
  formatCurrencyUzs,
  formatDateTime,
  planCodeLabel,
  planTagType,
  statusLabel,
  statusTagType,
  unwrapApiData,
} from '../../utils/saas'
import { saasApi } from '../../api/saas'

const loading = ref(false)
const overview = ref(null)

const emptyMetrics = {
  current_mrr_uzs: 0,
  previous_mrr_uzs: 0,
  mrr_growth_uzs: 0,
  mrr_growth_percent: 0,
  arr_uzs: 0,
  total_tenants: 0,
  active_tenants: 0,
  basic_tenants: 0,
  pro_tenants: 0,
  connected_pcs: 0,
  online_pcs: 0,
  avg_mrr_per_tenant_uzs: 0,
  this_month_new_tenants: 0,
  last_month_new_tenants: 0,
  this_month_new_mrr_uzs: 0,
}

const metrics = computed(() => overview.value?.metrics ?? emptyMetrics)
const planMix = computed(() => overview.value?.plan_mix ?? [])
const trend = computed(() => overview.value?.trend ?? [])
const recentTenants = computed(() => overview.value?.recent_tenants ?? [])
const hasPlanMix = computed(() => planMix.value.some((item) => Number(item.mrr_uzs ?? 0) > 0))
const firstTrend = computed(() => trend.value[0] ?? { mrr_uzs: 0 })
const latestTrend = computed(() => trend.value[trend.value.length - 1] ?? { mrr_uzs: 0 })
const growthClass = computed(() => (
  Number(metrics.value.mrr_growth_percent ?? 0) >= 0 ? 'report-positive' : 'report-negative'
))

const signedPercent = (value) => {
  const amount = Number(value ?? 0)
  const prefix = amount > 0 ? '+' : ''
  return `${prefix}${amount}%`
}

const signedCurrency = (value) => {
  const amount = Number(value ?? 0)
  const prefix = amount > 0 ? '+' : ''
  return `${prefix}${formatCurrencyUzs(amount, { compact: true })}`
}

const trendChartSeries = computed(() => [
  {
    name: 'MRR',
    data: trend.value.map((point) => Number(point.mrr_uzs ?? 0)),
  },
])

const trendChartOptions = computed(() => ({
  chart: {
    toolbar: { show: false },
    background: 'transparent',
    foreColor: '#b7dce6',
    zoom: { enabled: false },
  },
  stroke: {
    curve: 'smooth',
    width: 3,
    colors: ['#00efff'],
  },
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.42,
      opacityTo: 0.04,
      stops: [0, 100],
      colorStops: [
        [
          { offset: 0, color: '#00efff', opacity: 0.42 },
          { offset: 100, color: '#00efff', opacity: 0.04 },
        ],
      ],
    },
  },
  grid: {
    borderColor: 'rgba(255,255,255,0.08)',
    strokeDashArray: 4,
  },
  xaxis: {
    categories: trend.value.map((point) => point.label),
    labels: {
      style: {
        colors: '#8db4bf',
        fontSize: '12px',
      },
    },
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: {
    labels: {
      formatter: (value) => formatCurrencyUzs(value, { compact: true }),
      style: {
        colors: '#8db4bf',
        fontSize: '12px',
      },
    },
  },
  dataLabels: { enabled: false },
  tooltip: {
    theme: 'dark',
    y: {
      formatter: (value) => formatCurrencyUzs(value),
    },
  },
  markers: {
    size: 5,
    strokeColors: '#00efff',
    colors: ['#effcff'],
    hover: { size: 7 },
  },
  legend: { show: false },
}))

const planMixChartSeries = computed(() => (
  hasPlanMix.value
    ? planMix.value.map((item) => Number(item.mrr_uzs ?? 0))
    : planMix.value.map((item) => Number(item.active_tenant_count ?? 0))
))

const planMixChartOptions = computed(() => ({
  chart: {
    type: 'donut',
    background: 'transparent',
    foreColor: '#b7dce6',
  },
  labels: planMix.value.map((item) => planCodeLabel(item.code)),
  colors: ['#00e7ff', '#37f2b8', '#6b8cff', '#ffb647'],
  stroke: {
    width: 0,
  },
  dataLabels: {
    enabled: false,
  },
  legend: {
    show: false,
  },
  tooltip: {
    theme: 'dark',
    y: {
      formatter: (value) => formatCurrencyUzs(value),
    },
  },
  plotOptions: {
    pie: {
      donut: {
        size: '68%',
        labels: {
          show: true,
          name: {
            show: true,
            color: '#8db4bf',
          },
          value: {
            show: true,
            color: '#effcff',
            fontSize: '24px',
            fontWeight: 800,
            formatter: (value) => formatCurrencyUzs(value, { compact: true }),
          },
          total: {
            show: true,
            label: hasPlanMix.value ? 'Jami MRR' : 'Faol klub',
            color: '#8db4bf',
            formatter: () => (
              hasPlanMix.value
                ? formatCurrencyUzs(planMixChartSeries.value.reduce((sum, value) => sum + value, 0), { compact: true })
                : `${planMixChartSeries.value.reduce((sum, value) => sum + value, 0)}`
            ),
          },
        },
      },
    },
  },
}))

const load = async () => {
  loading.value = true
  try {
    const { data } = await saasApi.reportOverview()
    overview.value = unwrapApiData(data)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
