<script setup>
import { useLayout } from '@/layout/composables/layout';
import { useSession } from '@/stores/shared/session';
import { onBeforeMount } from 'vue';

const { setDarkTheme } = useLayout();
const sessionStore = useSession();

console.log('APP_VERSION:', __APP_VERSION__);
console.log('APP_COMMIT:', __APP_COMMIT__);

onBeforeMount(() => {
    if (localStorage.getItem('token') && localStorage.getItem('userLogged')) {
        const sess = {
            token: localStorage.getItem('token') ?? '',
            user: JSON.parse(localStorage.getItem('userLogged') ?? '{}'),
            dark: localStorage.getItem('dark') == 'true'
        };
        sessionStore.setSession(sess);
        setDarkTheme(sess.dark);
    }
});
</script>

<template>
    <router-view />
</template>

<style></style>
