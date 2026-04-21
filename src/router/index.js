import { createRouter, createWebHistory } from 'vue-router'
import SaasLayout from '../layouts/SaasLayout.vue'
import Login from '../pages/saas/Login.vue'
import Tenants from '../pages/saas/Tenants.vue'
import TenantDetail from '../pages/saas/TenantDetail.vue'
import Licenses from '../pages/saas/Licenses.vue'

const routes = [
    { path: '/saas/login', component: Login },
    {
        path: '/saas',
        component: SaasLayout,
        children: [
            { path: 'tenants', component: Tenants },
            { path: 'tenants/:id', component: TenantDetail },
            { path: 'licenses', component: Licenses },
            { path: '', redirect: '/saas/tenants' },
        ],
    },
    { path: '/', redirect: '/saas/tenants' },
]

const router = createRouter({
    history: createWebHistory(),
    routes,
})

router.beforeEach((to) => {
    const token = localStorage.getItem('saas_token')
    if (!token && to.path.startsWith('/saas') && to.path !== '/saas/login') {
        return '/saas/login'
    }
    if (token && to.path === '/saas/login') return '/saas/tenants'
})

export default router
