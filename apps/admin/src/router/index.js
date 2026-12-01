import { isLogged } from '@/helpers/Utils';
import AppLayout from '@/layout/AppLayout.vue';
import { createRouter, createWebHistory } from 'vue-router';

const requireAuth = (to, from, next) => {
    isLogged() ? next() : next('/auth/login');
};

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: AppLayout,
            children: [
                {
                    path: '/',
                    redirect: '/home'
                },
                {
                    path: '/home',
                    name: 'home',
                    component: () => import('@/views/Dashboard.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/estados-cuenta',
                    name: 'account-statements',
                    component: () => import('@/views/pages/admin/AccountStatements.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/clientes',
                    name: 'clients',
                    component: () => import('@/views/pages/admin/Companies.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/empresas',
                    redirect: '/clientes'
                },
                {
                    path: '/traslados',
                    name: 'trips',
                    component: () => import('@/views/pages/admin/Trips.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/cotizaciones',
                    name: 'quotes',
                    component: () => import('@/views/pages/admin/Quotes.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/movimientos',
                    name: 'movements',
                    component: () => import('@/views/pages/admin/Movements.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/monedas',
                    name: 'currencies',
                    component: () => import('@/views/pages/admin/Currencies.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/estados-traslado',
                    name: 'trip-states',
                    component: () => import('@/views/pages/admin/TripStates.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/tipos-sociedad',
                    name: 'society-types',
                    component: () => import('@/views/pages/admin/SocietyTypes.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/regiones-cobro',
                    name: 'billing-regions',
                    component: () => import('@/views/pages/admin/BillingRegions.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/conceptos',
                    name: 'concepts',
                    component: () => import('@/views/pages/admin/Concepts.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/contactos',
                    name: 'contacts',
                    component: () => import('@/views/pages/admin/Contacts.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/balances-enviados',
                    name: 'balance-log',
                    component: () => import('@/views/pages/admin/BalanceLog.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/faxes',
                    name: 'fax-log',
                    component: () => import('@/views/pages/admin/FaxLog.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/notas-telefonicas',
                    name: 'phone-log',
                    component: () => import('@/views/pages/admin/PhoneLog.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/parametros',
                    name: 'system-settings',
                    component: () => import('@/views/pages/admin/SystemSettings.vue'),
                    beforeEnter: requireAuth
                },
                {
                    path: '/usuarios',
                    name: 'admin-users',
                    component: () => import('@/views/pages/admin/Users.vue'),
                    beforeEnter: requireAuth
                }
            ]
        },
        {
            path: '/pages/notfound',
            name: 'notfound',
            component: () => import('@/views/pages/NotFound.vue')
        },

        {
            path: '/auth/login',
            name: 'login',
            component: () => import('@/views/pages/auth/Login.vue')
        },
        {
            path: '/auth/forgot-password',
            name: 'forgot-password',
            component: () => import('@/views/pages/auth/ForgotPassword.vue')
        },
        {
            path: '/auth/reset-password',
            name: 'reset-password',
            component: () => import('@/views/pages/auth/ResetPassword.vue')
        },
        {
            path: '/auth/access',
            name: 'accessDenied',
            component: () => import('@/views/pages/auth/Access.vue')
        },
        {
            path: '/auth/error',
            name: 'error',
            component: () => import('@/views/pages/auth/Error.vue')
        },
        {
            path: '/:pathMatch(.*)', //NOT FOUND
            name: 'not-found',
            component: () => import('@/views/pages/NotFound.vue')
        }
    ]
});

router.onError((error, to) => {
    if (error.message.includes('Failed to fetch dynamically imported module') || error.message.includes('Importing a forbidden script')) {
        window.location.href = to.fullPath;
    }
});

export default router;
