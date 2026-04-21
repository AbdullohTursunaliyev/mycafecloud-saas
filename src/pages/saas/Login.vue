<template>
  <div class="auth-shell">
    <div class="auth-card auth-card--solo">
      <el-card class="surface-card auth-form-card auth-form-card--solo" shadow="never">
        <div class="auth-header-stack">
          <img
            src="/branding/nexora-cloud-logo.png"
            alt="Nexora Cloud"
            class="auth-logo auth-logo--solo"
          >
        </div>

        <el-form @submit.prevent>
          <el-form-item label="Email">
            <el-input v-model="email" placeholder="admin@mycloudcafe.local" />
          </el-form-item>

          <el-form-item label="Parol">
            <el-input v-model="password" type="password" show-password @keyup.enter="doLogin" />
          </el-form-item>

          <el-alert v-if="error" :title="error" type="error" show-icon />

          <div style="height: 14px"></div>

          <el-button type="primary" class="full-width" :loading="loading" @click="doLogin">
            Kirish
          </el-button>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const email = ref('admin@mycloudcafe.local')
const password = ref('admin12345')
const loading = ref(false)
const error = ref('')

const doLogin = async () => {
  error.value = ''
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    router.push('/saas/tenants')
  } catch (e) {
    error.value = e?.response?.data?.message || 'Ошибка входа'
  } finally {
    loading.value = false
  }
}
</script>
