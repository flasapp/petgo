<script setup>
import AdminButton from '@/components/form/AdminButton.vue';
import AdminInputPassword from '@/components/form/AdminInputPassword.vue';
import AdminInputText from '@/components/form/AdminInputText.vue';
import router from '@/router';
import Api from '@/service/Api.service';
import { useSession } from '@/stores/shared/session';
import petwayLogo from '@/assets/images/petway.png';
import { useToast } from 'primevue/usetoast';
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
// import NeonText from '@/components/shared/NeonText.vue';

const toast = useToast();
const sessionStore = useSession();
const { t } = useI18n();
const requesting = ref(false);

const reactiveData = reactive({
    user: {
        email: '',
        password: ''
    }
});

const login = async () => {
    if (!reactiveData.user.email || reactiveData.user.email == '') return toast.add({ severity: 'error', summary: 'Error', detail: 'Email requerido', life: 3000 });
    if (!reactiveData.user.password) return toast.add({ severity: 'error', summary: 'Error', detail: 'Contraseña requerida', life: 3000 });

    requesting.value = true;
    const resp = await Api.post('auth/login', {
        email: reactiveData.user.email,
        password: reactiveData.user.password
    });
    requesting.value = false;

    if (resp?.error || !resp?.data?.user || !resp?.data?.token) return toast.add({ severity: 'error', summary: 'Error', detail: t('login.error'), life: 3000 });

    sessionStore.setSession({
        user: resp.data.user,
        token: resp.data.token
    });

    const displayName = resp.data.user.username || resp.data.user.name || resp.data.user.email;
    toast.add({ severity: 'success', summary: 'Éxito', detail: t('home.welcome') + ' ' + displayName, life: 3000 });
    router.push({ name: 'home' });
};
</script>

<template>
    <Toast />
    <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden login-container">
        <div class="flex flex-col items-center justify-center w-full px-4">
            <div class="login-frame">
                <div class="animate-duration-500 box w-full bg-surface-0 dark:bg-surface-900 px-8 py-12 sm:px-16">
                    <div class="login-brand">
                        <img :src="petwayLogo" alt="PetWay" class="login-logo" />
                    </div>

                    <form @submit.prevent="login">
                        <AdminInputText :label="t('login.email')" @update-value="(val) => (reactiveData.user.email = val)" :value="reactiveData.user.email" icon="pi pi-user" />
                        <AdminInputPassword class="mt-8" :label="t('login.password')" @update-value="(val) => (reactiveData.user.password = val)" :value="reactiveData.user.password" :feedback="false" />
                        <AdminButton type="submit" :label="t('login.submit')" :fnClick="login" class="w-full mt-4" :isLoading="requesting" />
                        <br /><a class="w-full text-center text-green-500 dark:text-green-300 text-sm mt-8" href="/auth/forgot-password">Olvidaste tu contraseña?</a>
                    </form>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.pi-eye {
    transform: scale(1.6);
    margin-right: 1rem;
}

.pi-eye-slash {
    transform: scale(1.6);
    margin-right: 1rem;
}
/* .p-floatlabel label {
    margin-top: -0.5rem;
}
.p-floatlabel:has(input:focus) label,
.p-floatlabel:has(input.p-filled) label {
    margin-top: -0.5rem;
    margin-left: -0.5rem;
    font-size: 0.9rem;
}
.input-group {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0rem;
}

.flex-label {
    display: flex;
    gap: 4px;
}

.message {
    display: flex;
    flex-direction: row;
    gap: 0.5rem;
    margin-left: 0rem;
}

.message-text {
    width: 100%;

    text-overflow: clip;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.tip-label {
    position: absolute;
    top: -18px;
    right: 6px;
}

.tip-label::before {
    font-size: 12px;
    display: block;
} */
.login-frame {
    width: min(100%, 430px);
    border-radius: 32px;
    padding: 0.3rem;
    background: linear-gradient(180deg, var(--primary-color) 0%, transparent 32%);
}

.box {
    border-radius: 29px;
    box-shadow: 0 24px 72px rgba(36, 58, 49, 0.12);
}

.login-brand {
    display: flex;
    justify-content: center;
    margin-bottom: 2rem;
}

.login-logo {
    width: min(100%, 260px);
    height: auto;
    display: block;
    animation: logo-scale 0.45s ease-out;
}

@keyframes logo-scale {
    from {
        transform: scale(0.96);
        opacity: 0;
    }
    to {
        transform: scale(1);
        opacity: 1;
    }
}
</style>
