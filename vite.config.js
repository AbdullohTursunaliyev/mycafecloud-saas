import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')
    const apiTarget = env.VITE_DEV_API_PROXY_TARGET || 'http://localhost:8080'

    return {
        plugins: [vue()],
        define: {
            // package.json'dagi versiya prod build'da X-Client-Version header'ida
            // ham ishlatiladi — Sentry uchun release identifikatori ham shu.
            'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version),
        },
        server: {
            proxy: {
                // Dev mode: forward /api/* to the local Laravel container
                // (production uses vercel.json rewrites instead).
                '/api': {
                    target: apiTarget,
                    changeOrigin: true,
                    secure: false,
                },
            },
        },
        build: {
            sourcemap: mode !== 'production',
            rollupOptions: {
                output: {
                    manualChunks(id) {
                        if (id.includes('apexcharts') || id.includes('vue3-apexcharts')) {
                            return 'charts'
                        }
                        if (id.includes('element-plus') || id.includes('@element-plus')) {
                            return 'element-plus'
                        }
                        if (id.includes('@sentry')) {
                            return 'sentry'
                        }
                        if (id.includes('node_modules')) {
                            return 'vendor'
                        }
                    },
                },
            },
        },
    }
})
