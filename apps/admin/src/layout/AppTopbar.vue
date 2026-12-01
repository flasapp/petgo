<script setup>
import petwayLogo from '@/assets/images/petway.png';
import { useLayout } from '@/layout/composables/layout';
import router from '@/router';
import { useSession } from '@/stores/shared/session';

const sessionStore = useSession();
const { onMenuToggle, toggleDarkMode, isDarkTheme } = useLayout();

function logout() {
    sessionStore.logout();
    router.push({ name: 'login' });
}
</script>

<template>
    <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" @click="onMenuToggle">
                <i class="pi pi-bars"></i>
            </button>
            <router-link to="/" class="layout-topbar-logo" aria-label="PetWay">
                <img class="layout-topbar-logo-image" :src="petwayLogo" alt="PetWay" />
            </router-link>
        </div>

        <div class="layout-topbar-actions">
            <button
                class="layout-topbar-menu-button layout-topbar-action"
                v-styleclass="{ selector: '@next', enterFromClass: 'hidden', enterActiveClass: 'animate-scalein', leaveToClass: 'hidden', leaveActiveClass: 'animate-fadeout', hideOnOutsideClick: true }"
            >
                <i class="pi pi-ellipsis-v"></i>
            </button>

            <div class="layout-topbar-menu hidden lg:block">
                <div class="layout-topbar-menu-content items-center">
                    <span class="text-sm text-surface-600 dark:text-surface-300">
                        {{ sessionStore._session.user.username || sessionStore._session.user.name || sessionStore._session.user.email || 'Usuario' }}
                    </span>
                    <button type="button" class="layout-topbar-action" @click="toggleDarkMode">
                        <i :class="['pi', { 'pi-moon': !isDarkTheme, 'pi-sun': isDarkTheme }]"></i>
                    </button>
                    <button type="button" class="layout-topbar-action" @click="logout">
                        <i class="pi pi-sign-out"></i>
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>
