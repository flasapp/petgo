<script setup>
import DialogForm from '@/components/shared/DialogForm.vue';
import { createContactFields } from '@/helpers/schemas/admin/contactFields';
import { computed } from 'vue';

const props = defineProps({
    visible: { type: Boolean, required: true },
    item: { type: Object, required: false, default: () => ({}) },
    title: { type: String, required: false, default: '' },
    fnConfirm: { type: Function, required: true },
    isEditing: { type: Boolean, required: false, default: false }
});

const emit = defineEmits(['closed']);

const fields = computed(() => createContactFields(props.item));
const dialogTitle = computed(() => props.title || (props.isEditing ? 'Editando contacto' : 'Agregando contacto'));
</script>

<template>
    <DialogForm
        v-if="visible"
        :visible="visible"
        :title="dialogTitle"
        :fnConfirm="fnConfirm"
        :fields="fields"
        model="contacts"
        :isEditing="isEditing"
        @dialogFormClosed="emit('closed')"
    />
</template>
