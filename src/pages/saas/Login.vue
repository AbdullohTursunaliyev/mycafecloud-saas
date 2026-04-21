<template>
  <div style="max-width:420px;margin:80px auto">
    <el-card>
      <h2 style="margin:0 0 12px">SaaS Login</h2>

      <el-form @submit.prevent>
        <el-form-item label="Email">
          <el-input v-model="email" placeholder="admin@..." />
        </el-form-item>

        <el-form-item label="Пароль">
          <el-input v-model="password" type="password" show-password />
        </el-form-item>

        <el-alert v-if="error" :title="error" type="error" show-icon style="margin-bottom:12px" />

        <el-button type="primary" style="width:100%" :loading="loading" @click="doLogin">
          Войти
        </el-button>
      </el-form>
    </el-card>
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
