<template>
  <div class="page-error-banner" role="alert" aria-live="assertive">
    <div class="page-error-banner__copy">
      <h4 class="page-error-banner__title">{{ title }}</h4>
      <p>{{ description }}</p>
    </div>
    <el-button v-if="retryable" type="danger" plain @click="$emit('retry')">
      Qayta urinish
    </el-button>
  </div>
</template>

<script setup>
defineProps({
    title: {
        type: String,
        default: "Ma'lumotni yuklashda xato",
    },
    description: {
        type: String,
        default: "Iltimos qayta urinib ko'ring. Muammo davom etsa devops jamoasiga xabar bering.",
    },
    retryable: {
        type: Boolean,
        default: true,
    },
})

defineEmits(['retry'])
</script>
