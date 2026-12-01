<script setup>
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const toast = useToast();

const props = defineProps({
    width: { type: String, required: false, default: '450px' }, // Width of dialog
    visible: { type: Boolean, required: true }, // Show or hide dialog
    fnConfirm: { type: Function, required: true }, // Function to execute on confirm button
    model: { type: String, required: true }, // Mode of dialog
    id: { type: Number, required: false, default: 0 } // Id of item
});
const isLoading = ref(false);
const emits = defineEmits(['dialogDeleteClosed']);

const hideDialog = () => {
    //emit event to close dialog
    emits('dialogDeleteClosed');
};

const confirmDialog = async () => {
    //Check if a mandatory field is empty
    isLoading.value = true;
    const resp = await API.delete(props.model + `/${props.id}`);
    if (!resp.error) {
        props.fnConfirm();
        isLoading.value = false;
        hideDialog();
    } else {
        toast.add({ severity: 'error', summary: t('general.error'), detail: resp.message || 'Error al eliminar', life: 3000 });
        isLoading.value = false;
        console.log(resp);
    }
};
</script>

<template>
    <Dialog :visible="true" :style="{ width: props.width }" :header="t('general.confirm')" modal :closable="false">
        <div>
            <i class="pi pi-exclamation-triangle !text-3xl" />
            <span> Seguro que desea eliminar este registro? </span>
        </div>
        <template #footer>
            <Button :label="t('general.no')" icon="pi pi-times" text @click="hideDialog" />
            <Button :label="t('general.yes')" icon="pi pi-check" @click="confirmDialog" :loading="isLoading" :disabled="isLoading" />
        </template>
    </Dialog>
</template>
