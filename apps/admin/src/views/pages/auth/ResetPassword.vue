<script setup>
import AdminButton from '@/components/form/AdminButton.vue';
import AdminInputPassword from '@/components/form/AdminInputPassword.vue';
import AdminInputText from '@/components/form/AdminInputText.vue';
import petwayLogo from '@/assets/images/petway.png';
import router from '@/router';
import Api from '@/service/Api.service';
import { useSession } from '@/stores/shared/session';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

const route = useRoute();
const toast = useToast();
const sessionStore = useSession();
const { t } = useI18n();
const verifyRequesting = ref(false);
const resetRequesting = ref(false);
const resendRequesting = ref(false);
const codeVerified = ref(false);
const anyRequesting = computed(() => verifyRequesting.value || resetRequesting.value || resendRequesting.value);

const reactiveData = reactive({
    item: {
        email: String(route.query.email || ''),
        code: '',
        newPassword: ''
    },
    verifyPassword: ''
});

const updateEmail = (value) => {
    reactiveData.item.email = value;
    codeVerified.value = false;
};

const updateCode = (value) => {
    reactiveData.item.code = String(value || '').replace(/\D/g, '').slice(0, 6);
    codeVerified.value = false;
};

const validateEmailAndCode = () => {
    if (!reactiveData.item.email) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Email requerido', life: 3000 });
        return false;
    }
    if (!/^\d{6}$/.test(reactiveData.item.code)) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Código requerido de 6 dígitos', life: 3000 });
        return false;
    }
    return true;
};

const verifyCode = async () => {
    if (anyRequesting.value || !validateEmailAndCode()) return;

    verifyRequesting.value = true;
    const resp = await Api.post('auth/password-reset/verify', {
        email: reactiveData.item.email,
        code: reactiveData.item.code
    });
    verifyRequesting.value = false;

    if (resp.error || !resp.data?.valid) {
        codeVerified.value = false;
        return toast.add({ severity: 'error', summary: 'Error', detail: 'El código es inválido, venció o ya fue utilizado.', life: 4000 });
    }

    codeVerified.value = true;
    toast.add({ severity: 'success', summary: 'Éxito', detail: 'Código verificado. Ingrese su nueva contraseña.', life: 3000 });
};

const submit = async () => {
    if (anyRequesting.value || !validateEmailAndCode()) return;
    if (!codeVerified.value) return verifyCode();
    if (!reactiveData.item.newPassword) return toast.add({ severity: 'error', summary: 'Error', detail: 'Contraseña requerida', life: 3000 });
    if (!reactiveData.verifyPassword) return toast.add({ severity: 'error', summary: 'Error', detail: 'Confirmación requerida', life: 3000 });
    if (reactiveData.item.newPassword.length < 4) return toast.add({ severity: 'error', summary: 'Error', detail: 'La contraseña debe tener al menos 4 caracteres', life: 3000 });
    if (reactiveData.item.newPassword !== reactiveData.verifyPassword) return toast.add({ severity: 'error', summary: 'Error', detail: 'Las contraseñas no coinciden', life: 3000 });

    resetRequesting.value = true;
    const resp = await Api.post('auth/password-reset/complete', reactiveData.item);
    resetRequesting.value = false;

    if (resp.error || !resp.data?.user || !resp.data?.token) return toast.add({ severity: 'error', summary: 'Error', detail: t('reset.error'), life: 4000 });

    sessionStore.setSession({
        user: resp.data.user,
        token: resp.data.token
    });

    toast.add({ severity: 'success', summary: 'Éxito', detail: 'Contraseña actualizada con éxito', life: 3000 });
    router.push({ name: 'home' });
};

const resendCode = async () => {
    if (anyRequesting.value) return;
    if (!reactiveData.item.email) return toast.add({ severity: 'error', summary: 'Error', detail: 'Email requerido', life: 3000 });

    resendRequesting.value = true;
    const resp = await Api.post('auth/password-reset/request', {
        email: reactiveData.item.email
    });
    resendRequesting.value = false;

    if (resp.error) return toast.add({ severity: 'error', summary: 'Error', detail: t('forgot.error'), life: 3000 });

    reactiveData.item.code = '';
    reactiveData.item.newPassword = '';
    reactiveData.verifyPassword = '';
    codeVerified.value = false;
    toast.add({ severity: 'success', summary: 'Éxito', detail: 'Si el email existe, enviaremos un nuevo código.', life: 3000 });
};

onMounted(() => {
    toast.add({ severity: 'info', summary: 'Información', detail: 'Ingrese el código de 6 dígitos enviado por email. Es válido por 30 minutos.' });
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
                        <AdminInputText :label="t('login.email')" @update-value="updateEmail" :value="reactiveData.item.email" icon="pi pi-envelope" />
                        <AdminInputText class="mt-8" label="Código de 6 dígitos" @update-value="updateCode" :value="reactiveData.item.code" icon="pi pi-key" :maxLength="6" />
                        <AdminButton v-if="!codeVerified" type="submit" label="Continuar" :fnClick="submit" class="w-full mt-4" :isLoading="verifyRequesting" :isDisabled="anyRequesting" />

                        <template v-if="codeVerified">
                            <AdminInputPassword class="mt-8" :label="t('login.password')" @update-value="(val) => (reactiveData.item.newPassword = val)" :value="reactiveData.item.newPassword" :feedback="true" />
                            <AdminInputPassword class="mt-8" :label="t('login.confirm_password')" @update-value="(val) => (reactiveData.verifyPassword = val)" :value="reactiveData.verifyPassword" :feedback="true" />
                            <AdminButton type="submit" :label="t('reset.submit')" :fnClick="submit" class="w-full mt-4" :isLoading="resetRequesting" :isDisabled="anyRequesting" />
                        </template>

                        <AdminButton type="button" label="Reenviar código" :fnClick="resendCode" class="w-full mt-4" :isLoading="resendRequesting" :isDisabled="anyRequesting" outlined />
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
