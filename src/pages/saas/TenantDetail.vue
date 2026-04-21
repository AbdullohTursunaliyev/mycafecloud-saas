<template>
  <el-button @click="$router.back()" style="margin-bottom:12px">← Назад</el-button>

  <el-card v-if="tenant">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
      <div>
        <div style="font-size:18px;font-weight:700">#{{ tenant.id }} — {{ tenant.name }}</div>
        <div style="opacity:.8;margin-top:6px">Статус: <b>{{ tenant.status }}</b></div>
        <div style="opacity:.8;margin-top:6px">Лицензий: <b>{{ tenant.license_keys_count ?? '-' }}</b></div>
      </div>

      <div style="display:flex;gap:8px">
        <el-button :type="tenant.status==='active'?'warning':'success'" @click="toggleTenant">
          {{ tenant.status==='active'?'Suspend':'Activate' }}
        </el-button>
        <el-button type="primary" @click="openCreateLicense">+ Лицензия</el-button>
      </div>
    </div>
  </el-card>

  <el-skeleton v-else :rows="4" animated />

  <div style="height:12px"></div>

  <el-tabs v-model="tab">
    <el-tab-pane label="Сотрудники" name="staff">
      <div style="display:flex;gap:8px;align-items:flex-end;margin-bottom:12px">
        <el-button @click="loadOperators" :loading="opsLoading">Обновить</el-button>
        <el-button type="primary" @click="openCreateOperator">+ Добавить</el-button>
      </div>

      <el-table :data="operators" border style="width:100%">
        <el-table-column prop="id" label="ID" width="90" />
        <el-table-column prop="login" label="Логин" min-width="140" />
        <el-table-column prop="name" label="Имя" min-width="180" />
        <el-table-column prop="role" label="Роль" width="140" />
        <el-table-column prop="is_active" label="Активен" width="120">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'">
              {{ row.is_active ? 'Да' : 'Нет' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="Действия" width="260">
          <template #default="{ row }">
            <el-button size="small" @click="openEditOperator(row)">Изменить</el-button>
            <el-button
                size="small"
                :type="row.is_active ? 'warning' : 'success'"
                @click="toggleOperator(row)"
            >
              {{ row.is_active ? 'Disable' : 'Enable' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-tab-pane>

    <el-tab-pane label="Лицензия" name="license">
      <el-alert
          title="Лицензии создаются через кнопку “+ Лицензия” сверху."
          type="info"
          show-icon
      />
    </el-tab-pane>
  </el-tabs>

  <!-- Create license -->
  <el-dialog v-model="licenseOpen" title="Создать лицензию" width="420px">
    <el-form>
      <el-form-item label="Срок (дней)">
        <el-input-number v-model="days" :min="1" :max="365" style="width:100%" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="licenseOpen=false">Отмена</el-button>
      <el-button type="primary" :loading="creatingLicense" @click="createLicense">Создать</el-button>
    </template>
  </el-dialog>

  <!-- Create/Edit operator -->
  <el-dialog v-model="opModalOpen" :title="opEditing ? 'Изменить сотрудника' : 'Добавить сотрудника'" width="520px">
    <el-form label-width="120px">
      <el-form-item label="Логин" v-if="!opEditing">
        <el-input v-model="opForm.login" placeholder="operator_01" />
      </el-form-item>

      <el-form-item label="Имя">
        <el-input v-model="opForm.name" placeholder="Имя сотрудника" />
      </el-form-item>

      <el-form-item label="Роль">
        <el-select v-model="opForm.role" style="width:100%">
          <el-option label="owner" value="owner" />
          <el-option label="admin" value="admin" />
          <el-option label="operator" value="operator" />
        </el-select>
      </el-form-item>

      <el-form-item label="Активен">
        <el-switch v-model="opForm.is_active" />
      </el-form-item>

      <el-form-item :label="opEditing ? 'Новый пароль' : 'Пароль'">
        <el-input v-model="opForm.password" type="password" show-password placeholder="минимум 6 символов" />
        <div style="opacity:.75;font-size:12px;margin-top:4px">
          {{ opEditing ? 'Оставь пустым, если не нужно менять пароль.' : '' }}
        </div>
      </el-form-item>

      <el-alert v-if="opError" :title="opError" type="error" show-icon />
    </el-form>

    <template #footer>
      <el-button @click="opModalOpen=false">Отмена</el-button>
      <el-button type="primary" :loading="opSaving" @click="saveOperator">
        {{ opEditing ? 'Сохранить' : 'Создать' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { saasApi } from '../../api/saas'
import { ElMessage } from 'element-plus'

const route = useRoute()
const tab = ref('staff')

const tenant = ref(null)

// License modal
const licenseOpen = ref(false)
const creatingLicense = ref(false)
const days = ref(30)

// Operators
const opsLoading = ref(false)
const operators = ref([])

// Operator modal
const opModalOpen = ref(false)
const opEditing = ref(false)
const opSaving = ref(false)
const opError = ref('')

const opEditId = ref(null)
const opForm = ref({
  login: '',
  name: '',
  role: 'operator',
  is_active: true,
  password: '',
})

const loadTenant = async () => {
  const { data } = await saasApi.tenant(route.params.id)
  tenant.value = data.data
}

const loadOperators = async () => {
  if (!tenant.value) return
  opsLoading.value = true
  try {
    const { data } = await saasApi.tenantOperators(tenant.value.id)
    operators.value = data
  } finally {
    opsLoading.value = false
  }
}

onMounted(async () => {
  await loadTenant()
  await loadOperators()
})

const toggleTenant = async () => {
  const newStatus = tenant.value.status === 'active' ? 'suspended' : 'active'
  await saasApi.updateTenant(tenant.value.id, { status: newStatus })
  ElMessage.success('Обновлено')
  await loadTenant()
}

const openCreateLicense = () => {
  days.value = 30
  licenseOpen.value = true
}

const createLicense = async () => {
  creatingLicense.value = true
  try {
    const expiresAt = new Date(Date.now() + days.value * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await saasApi.createLicense(tenant.value.id, { expires_at: expiresAt })
    ElMessage.success(`Лицензия: ${data.data.key}`)
    licenseOpen.value = false
    await loadTenant()
  } finally {
    creatingLicense.value = false
  }
}

// Operators actions
const openCreateOperator = () => {
  opEditing.value = false
  opEditId.value = null
  opError.value = ''
  opForm.value = {
    login: '',
    name: '',
    role: 'operator',
    is_active: true,
    password: '',
  }
  opModalOpen.value = true
}

const openEditOperator = (row) => {
  opEditing.value = true
  opEditId.value = row.id
  opError.value = ''
  opForm.value = {
    login: row.login, // ko‘rinmaydi editda
    name: row.name || '',
    role: row.role,
    is_active: !!row.is_active,
    password: '',
  }
  opModalOpen.value = true
}

const toggleOperator = async (row) => {
  await saasApi.updateTenantOperator(row.id, { is_active: !row.is_active })
  ElMessage.success('Обновлено')
  await loadOperators()
}

const saveOperator = async () => {
  opError.value = ''
  opSaving.value = true
  try {
    if (!tenant.value) return

    if (!opEditing.value) {
      // create
      if (!opForm.value.password || opForm.value.password.length < 6) {
        opError.value = 'Пароль минимум 6 символов'
        return
      }
      await saasApi.createTenantOperator(tenant.value.id, {
        login: opForm.value.login,
        name: opForm.value.name,
        role: opForm.value.role,
        is_active: opForm.value.is_active,
        password: opForm.value.password,
      })
      ElMessage.success('Создано')
    } else {
      // update
      const payload = {
        name: opForm.value.name,
        role: opForm.value.role,
        is_active: opForm.value.is_active,
      }
      if (opForm.value.password && opForm.value.password.length >= 6) {
        payload.password = opForm.value.password
      }
      await saasApi.updateTenantOperator(opEditId.value, payload)
      ElMessage.success('Сохранено')
    }

    opModalOpen.value = false
    await loadOperators()
  } catch (e) {
    opError.value = e?.response?.data?.message || 'Ошибка сохранения'
  } finally {
    opSaving.value = false
  }
}
</script>
