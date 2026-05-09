import { createRouter, createWebHistory } from 'vue-router'
import SaasLayout from '../layouts/SaasLayout.vue'

const routes = [
    { path: '/saas/login', component: () => import('../pages/saas/Login.vue') },
    {
        path: '/saas',
        component: SaasLayout,
        children: [
            { path: 'tenants', component: () => import('../pages/saas/Tenants.vue') },
            { path: 'tenants/:id', component: () => import('../pages/saas/TenantDetail.vue') },
            { path: 'licenses', component: () => import('../pages/saas/Licenses.vue') },
            { path: 'plans', component: () => import('../pages/saas/Plans.vue') },
            { path: 'reports', component: () => import('../pages/saas/Reports.vue') },
            { path: 'leads', component: () => import('../pages/saas/LandingLeads.vue') },
            { path: 'audit', component: () => import('../pages/saas/Audit.vue') },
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
