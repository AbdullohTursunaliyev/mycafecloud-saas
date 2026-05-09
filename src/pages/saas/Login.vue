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

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          @submit.prevent
        >
          <el-form-item label="Email" prop="email">
            <el-input v-model="form.email" placeholder="admin@mycloudcafe.local" autocomplete="username" />
          </el-form-item>

          <el-form-item label="Parol" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              autocomplete="current-password"
              @keyup.enter="doLogin"
            />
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

const formRef = ref(null)
const form = ref({
  email: '',
  password: '',
})
const rules = {
  email: [
    { required: true, message: 'Email kiriting', trigger: 'blur' },
    { type: 'email', message: 'Email format noto\'g\'ri', trigger: 'blur' },
  ],
  password: [
    { required: true, message: 'Parol kiriting', trigger: 'blur' },
    { min: 6, message: 'Parol kamida 6 ta belgi', trigger: 'blur' },
  ],
}
const loading = ref(false)
const error = ref('')

const doLogin = async () => {
  error.value = ''
  try {
    const valid = await formRef.value?.validate?.()
    if (!valid) return
  } catch {
    return
  }

  loading.value = true
  try {
    await auth.login(form.value.email, form.value.password)
    router.push('/saas/tenants')
  } catch (e) {
    error.value = e?.response?.data?.message || 'Kirishda xato'
    console.error('[Login] xato', e)
  } finally {
    loading.value = false
  }
}
</script>
