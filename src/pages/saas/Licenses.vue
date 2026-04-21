<template>
  <div style="display:flex;gap:12px;align-items:flex-end;margin-bottom:12px">
    <el-input v-model="tenantId" placeholder="tenant_id (optional)" style="max-width:200px" />
    <el-select v-model="status" placeholder="Статус" clearable style="width:180px">
      <el-option label="active" value="active" />
      <el-option label="revoked" value="revoked" />
    </el-select>
    <el-button @click="load" :loading="loading">Обновить</el-button>
  </div>

  <el-table :data="rows" border style="width:100%">
    <el-table-column prop="id" label="ID" width="90" />
    <el-table-column prop="key" label="Key" min-width="220" />
    <el-table-column label="Tenant" min-width="220">
      <template #default="{ row }">
        #{{ row.tenant?.id }} — {{ row.tenant?.name }}
      </template>
    </el-table-column>
    <el-table-column prop="status" label="Статус" width="120" />
    <el-table-column prop="expires_at" label="Expires" width="220" />
    <el-table-column label="Действия" width="180">
      <template #default="{ row }">
        <el-button
            v-if="row.status==='active'"
            size="small"
            type="danger"
            plain
            @click="revoke(row)"
        >Revoke</el-button>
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
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { saasApi } from '../../api/saas'
import { ElMessageBox, ElMessage } from 'element-plus'

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const page = ref(1)

const tenantId = ref('')
const status = ref('')

const load = async () => {
  loading.value = true
  try {
    const { data } = await saasApi.licenses({
      page: page.value,
      tenant_id: tenantId.value ? Number(tenantId.value) : undefined,
      status: status.value || undefined,
    })
    rows.value = data.data.data
    total.value = data.data.total
  } finally {
    loading.value = false
  }
}
onMounted(load)

const revoke = async (row) => {
  await ElMessageBox.confirm(`Revoke license ${row.key}?`, 'Confirm', { type: 'warning' })
  await saasApi.revokeLicense(row.id)
  ElMessage.success('Revoked')
  await load()
}
</script>
