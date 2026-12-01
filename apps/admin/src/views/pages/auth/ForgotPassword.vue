<script setup>
import AdminButton from '@/components/form/AdminButton.vue';
import AdminInputText from '@/components/form/AdminInputText.vue';
import petwayLogo from '@/assets/images/petway.png';
import router from '@/router';
import Api from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const toast = useToast();
const { t } = useI18n();
const requesting = ref(false);

const reactiveData = reactive({
    user: {
        email: ''
    }
});

const submit = async () => {
    if (!reactiveData.user.email) return toast.add({ severity: 'error', summary: 'Error', detail: 'Email requerido', life: 3000 });

    requesting.value = true;
    const resp = await Api.post('auth/password-reset/request', {
        email: reactiveData.user.email
    });
    requesting.value = false;

    if (resp.error) return toast.add({ severity: 'error', summary: 'Error', detail: t('forgot.error'), life: 3000 });

    toast.add({ severity: 'success', summary: 'Éxito', detail: 'Si el email existe, enviaremos instrucciones para restablecer la contraseña.', life: 3000 });
    router.push({ name: 'reset-password', query: { email: reactiveData.user.email } });
};

onMounted(() => {
    toast.add({ severity: 'info', summary: 'Información', detail: 'Coloque su casilla de correo y le enviaremos un código de 6 dígitos válido por 30 minutos.' });
});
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

                    <form @submit.prevent="submit">
                        <AdminInputText :label="t('login.email')" @update-value="(val) => (reactiveData.user.email = val)" :value="reactiveData.user.email" icon="pi pi-envelope" />
                        <AdminButton type="submit" :label="t('forgot.submit')" :fnClick="submit" class="w-full mt-4" :isLoading="requesting" />
                        <br /><a class="w-full text-center text-green-500 dark:text-green-300 text-sm mt-8" href="/auth/login">Volver a inicio de sesión</a>
                    </form>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.login-frame {
    width: min(100%, 430px);
    border-radius: 32px;
    padding: 0.3rem;
    background: linear-gradient(180deg, var(--primary-color) 0%, transparent 32%);
}

.box {
    border-radius: 29px;
    box-shadow: 0 24px 72px rgba(15, 31, 49, 0.12);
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
