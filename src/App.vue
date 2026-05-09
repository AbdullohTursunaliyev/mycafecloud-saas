<template>
  <Transition name="fade">
    <div v-if="!online" class="offline-banner" role="status" aria-live="polite">
      <span class="offline-banner__dot" aria-hidden="true"></span>
      Internet aloqasi yo'q — yangilanishlar saqlanmasligi mumkin.
      <span class="offline-banner__hint">aloqa tiklanishi kutilmoqda…</span>
    </div>
  </Transition>

  <router-view />
  <SpeedInsights />
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { SpeedInsights } from '@vercel/speed-insights/vue'

const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine)

function setOnline(value) {
    online.value = value
}

const onConnectivity = (event) => setOnline(!!event.detail?.online)
const onOnline = () => setOnline(true)
const onOffline = () => setOnline(false)

onMounted(() => {
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('saas:connectivity', onConnectivity)
})

onBeforeUnmount(() => {
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
    window.removeEventListener('saas:connectivity', onConnectivity)
})
</script>
