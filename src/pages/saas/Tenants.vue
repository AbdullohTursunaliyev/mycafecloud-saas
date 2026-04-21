<template>
  <div style="display:flex;gap:12px;align-items:flex-end;margin-bottom:12px">
    <el-input v-model="search" placeholder="Поиск по названию..." style="max-width:320px" />
    <el-select v-model="status" placeholder="Статус" clearable style="width:180px">
      <el-option label="active" value="active" />
      <el-option label="suspended" value="suspended" />
    </el-select>
    <el-button @click="load" :loading="loading">Обновить</el-button>
    <el-button type="primary" @click="openCreate">+ Создать клуб</el-button>
  </div>

  <el-table :data="rows" border style="width:100%">
    <el-table-column prop="id" label="ID" width="90" />
    <el-table-column prop="name" label="Название" />
    <el-table-column prop="status" label="Статус" width="140" />
    <el-table-column label="Действия" width="260">
      <template #default="{ row }">
        <el-button size="small" @click="go(row)">Открыть</el-button>
        <el-button
            size="small"
            :type="row.status === 'active' ? 'warning' : 'success'"
            @click="toggle(row)"
        >
          {{ row.status === 'active' ? 'Suspend' : 'Activate' }}
        </el-button>
      </template>
    </el-table-column>
  </el-table>

  <div style="margin-top:12px;display:flex;justify-content:flex-end">
    <el-pagination
        layout="prev, pager, next"
        :total="total"
        :page-size="20"
        v-model:current-page="page"
        @current-change="load"
    />
  </div>

  <el-dialog v-model="createOpen" title="Создать клуб" width="420px">
    <el-form>
      <el-form-item label="Название">
        <el-input v-model="createName" />
      </el-form-item>
      <el-form-item label="Статус">
        <el-select v-model="createStatus" style="width:100%">
          <el-option label="active" value="active" />
          <el-option label="suspended" value="suspended" />
        </el-select>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="createOpen=false">Отмена</el-button>
      <el-button type="primary" :loading="creating" @click="createTenant">Создать</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { saasApi } from '../../api/saas'
import { ElMessage } from 'element-plus'

const router = useRouter()

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const page = ref(1)

const search = ref('')
const status = ref('')

const createOpen = ref(false)
const creating = ref(false)
const createName = ref('')
const createStatus = ref('active')

const load = async () => {
  loading.value = true
  try {
    const { data } = await saasApi.tenants({
      page: page.value,
      search: search.value || undefined,
      status: status.value || undefined,
    })
    rows.value = data.data.data
    total.value = data.data.total
  } finally {
    loading.value = false
  }
}

onMounted(load)

const go = (row) => router.push(`/saas/tenants/${row.id}`)

const toggle = async (row) => {
  const newStatus = row.status === 'active' ? 'suspended' : 'active'
  await saasApi.updateTenant(row.id, { status: newStatus })
  ElMessage.success('Обновлено')
  await load()
}

const openCreate = () => {
  createName.value = ''
  createStatus.value = 'active'
  createOpen.value = true
}

const createTenant = async () => {
  creating.value = true
  try {
    await saasApi.createTenant({ name: createName.value, status: createStatus.value })
    ElMessage.success('Создано')
    createOpen.value = false
    await load()
  } finally {
    creating.value = false
  }
}
</script>
