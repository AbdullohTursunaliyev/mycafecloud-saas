<template>
  <el-card class="surface-card" shadow="never">
    <div class="card-heading">
      <div>
        <p class="eyebrow">Audit log</p>
        <h3 class="section-title">{{ title }}</h3>
      </div>
      <div v-if="showRefresh" class="inline-actions">
        <el-button text :loading="loading" @click="$emit('refresh')">Yangilash</el-button>
      </div>
    </div>

    <div v-if="loading && !rows.length" class="audit-feed">
      <el-skeleton :rows="3" animated />
    </div>

    <PageError
      v-else-if="error"
      title="Audit log yuklanmadi"
      :description="error"
      @retry="$emit('refresh')"
    />

    <div v-else-if="!rows.length" class="empty-state">
      <el-empty :description="emptyDescription" :image-size="80" />
    </div>

    <div v-else class="audit-feed">
      <div
        v-for="event in rows"
        :key="event.id"
        class="audit-feed-row"
      >
        <span class="audit-feed-row__action">{{ event.action }}</span>
        <div class="audit-feed-row__body">
          <p class="audit-feed-row__title">
            {{ event.target_name || `#${event.target_id ?? '—'}` }}
          </p>
          <p class="audit-feed-row__meta">
            {{ event.performed_by || "Tizim" }}
          </p>
        </div>
        <span class="audit-feed-row__time">
          {{ formatDateTime(event.created_at) }}
        </span>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import PageError from './PageError.vue'
import { formatDateTime } from '../utils/saas'

defineProps({
    title: {
        type: String,
        default: "So'nggi audit yozuvlari",
    },
    rows: {
        type: Array,
        default: () => [],
    },
    loading: Boolean,
    error: {
        type: String,
        default: '',
    },
    emptyDescription: {
        type: String,
        default: "Audit yozuvlari topilmadi",
    },
    showRefresh: {
        type: Boolean,
        default: true,
    },
})

defineEmits(['refresh'])
</script>
