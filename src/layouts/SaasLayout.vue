<template>
  <div class="saas-shell">
    <aside class="saas-sidebar">
      <div class="brand-block">
        <img
          src="/branding/nexora-cloud-logo.png"
          alt="Nexora Cloud"
          class="brand-logo"
        >
      </div>

      <div>
        <p class="sidebar-section-label">Boshqaruv</p>

        <el-menu class="saas-menu" :default-active="menuIndex" router>
          <el-menu-item index="/saas/tenants">
            <el-icon><OfficeBuilding /></el-icon>
            <div class="menu-item-copy">
              <span class="menu-item-title">Klublar</span>
              <span class="menu-item-subtitle">Tenantlar va operatorlar</span>
            </div>
          </el-menu-item>

          <el-menu-item index="/saas/licenses">
            <el-icon><Key /></el-icon>
            <div class="menu-item-copy">
              <span class="menu-item-title">Litsenziyalar</span>
              <span class="menu-item-subtitle">Kalitlar va muddatlar</span>
            </div>
          </el-menu-item>

          <el-menu-item index="/saas/reports">
            <el-icon><TrendCharts /></el-icon>
            <div class="menu-item-copy">
              <span class="menu-item-title">Hisobotlar</span>
              <span class="menu-item-subtitle">MRR, growth va PK signal</span>
            </div>
          </el-menu-item>

          <el-menu-item index="/saas/leads">
            <el-icon><Message /></el-icon>
            <div class="menu-item-copy">
              <span class="menu-item-title">So‘rovlar</span>
              <span class="menu-item-subtitle">Landingdan kelgan leadlar</span>
            </div>
          </el-menu-item>

          <el-menu-item index="/saas/plans">
            <el-icon><Coin /></el-icon>
            <div class="menu-item-copy">
              <span class="menu-item-title">Tariflar</span>
              <span class="menu-item-subtitle">Basic, Pro va PC narxi</span>
            </div>
          </el-menu-item>

          <el-menu-item index="/saas/audit">
            <el-icon><Document /></el-icon>
            <div class="menu-item-copy">
              <span class="menu-item-title">Audit log</span>
              <span class="menu-item-subtitle">Kim, qachon, qaysi resursga</span>
            </div>
          </el-menu-item>
        </el-menu>
      </div>

      <div class="sidebar-footer">
        <div class="sidebar-admin">
          <p class="sidebar-admin-label">Faol sessiya</p>
          <p class="sidebar-admin-name">{{ adminLabel }}</p>
        </div>

        <el-button class="ghost-danger" plain @click="logout">
          <el-icon><SwitchButton /></el-icon>
          Chiqish
        </el-button>
      </div>
    </aside>

    <section class="saas-stage">
      <header class="saas-topbar">
        <div>
          <p class="eyebrow">Nexora Control</p>
          <h1 class="topbar-title">{{ pageTitle }}</h1>
          <p class="topbar-copy">{{ pageDescription }}</p>
        </div>

        <div class="topbar-meta">
          <div class="topbar-badge">NEXORA LIVE</div>
          <div class="topbar-date">
            <el-icon><Calendar /></el-icon>
            <span>{{ todayLabel }}</span>
          </div>
          <div class="topbar-user">{{ adminLabel }}</div>
        </div>
      </header>

      <main class="saas-content">
        <router-view />
      </main>
    </section>
  </div>
</template>

<script setup>
import { Calendar, Coin, Document, Key, Message, OfficeBuilding, SwitchButton, TrendCharts } from '@element-plus/icons-vue'
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { confirmDestructive } from '../utils/confirm'

const route = useRoute()
const auth = useAuthStore()

onMounted(() => {
  if (!auth.admin && localStorage.getItem('saas_token')) {
    auth.fetchMe().catch(() => {})
  }
})

const menuIndex = computed(() => {
  if (route.path.startsWith('/saas/licenses')) return '/saas/licenses'
  if (route.path.startsWith('/saas/reports')) return '/saas/reports'
  if (route.path.startsWith('/saas/leads')) return '/saas/leads'
  if (route.path.startsWith('/saas/plans')) return '/saas/plans'
  if (route.path.startsWith('/saas/audit')) return '/saas/audit'
  return '/saas/tenants'
})

const pageTitle = computed(() => {
  if (route.path.startsWith('/saas/reports')) return 'SaaS hisobotlari'
  if (route.path.startsWith('/saas/leads')) return 'Landing so‘rovlari'
  if (route.path.startsWith('/saas/plans')) return 'SaaS tariflari'
  if (route.path.startsWith('/saas/licenses')) return 'Litsenziyalar'
  if (route.path.startsWith('/saas/audit')) return 'Audit log'
  if (route.path.startsWith('/saas/tenants/')) return 'Klub tafsilotlari'
  return 'Klublar'
})

const pageDescription = computed(() => {
  if (route.path.startsWith('/saas/reports')) {
    return "MRR o‘sishi, tenant dinamikasi va kompyuterlar signali bo‘yicha SaaS biznesni bitta dashboardda kuzating."
  }
  if (route.path.startsWith('/saas/leads')) {
    return "Landingdan kelgan o‘rnatish so‘rovlarini ko‘ring, tarif qiziqishini ajrating va bog‘lanish holatini yuriting."
  }
  if (route.path.startsWith('/saas/plans')) {
    return "Basic va Pro tariflarini boshqaring, har bir kompyuter uchun narxni belgilang va AI funksiyalarini nazorat qiling."
  }
  if (route.path.startsWith('/saas/licenses')) {
    return "Litsenziyalarni klubga biriktiring, muddatini kuzating va holatini nazorat qiling."
  }
  if (route.path.startsWith('/saas/audit')) {
    return "Suspend, revoke, plan o'zgartirish va boshqa destruktiv amallarning tarixini bitta joydan kuzating."
  }
  if (route.path.startsWith('/saas/tenants/')) {
    return "Tanlangan klubning operatorlari, holati va unga bog'langan litsenziyalari shu sahifada jamlangan."
  }
  return "Klublarni yarating, statusini o'zgartiring va har bir tenant bo'yicha boshqaruvni bir joydan yuriting."
})

const todayLabel = computed(() => (
  new Intl.DateTimeFormat('uz-UZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
))

const adminLabel = computed(() => (
  auth.admin ? `${auth.admin.name} • ${auth.admin.email}` : 'Admin sessiyasi'
))

const logout = async () => {
  try {
    await confirmDestructive('Sessiyadan chiqasizmi?', {
      title: 'Chiqish',
      confirmButtonText: 'Chiqish',
      type: 'info',
    })
    auth.logout()
  } catch (error) {
    if (error === 'cancel' || error?.message === 'cancel') return
  }
}
</script>
