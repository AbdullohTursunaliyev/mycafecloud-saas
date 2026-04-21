<template>
  <el-container style="min-height: 100vh">
    <el-aside width="240px" style="border-right: 1px solid var(--el-border-color)">
      <div style="padding:16px;font-weight:700">MyCloudCafe • SaaS</div>

      <el-menu :default-active="$route.path" router>
        <el-menu-item index="/saas/tenants">Клубы (Tenants)</el-menu-item>
        <el-menu-item index="/saas/licenses">Лицензии</el-menu-item>
      </el-menu>

      <div style="padding:16px">
        <el-button type="danger" plain style="width:100%" @click="logout">Выйти</el-button>
      </div>
    </el-aside>

    <el-container>
      <el-header style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--el-border-color)">
        <div style="font-weight:600">Панель управления</div>
        <div style="opacity:.8">{{ adminLabel }}</div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
onMounted(() => {
  if (!auth.admin && localStorage.getItem('saas_token')) auth.fetchMe()
})

const adminLabel = computed(() => auth.admin ? `${auth.admin.name} (${auth.admin.email})` : '')
const logout = () => auth.logout()
</script>
