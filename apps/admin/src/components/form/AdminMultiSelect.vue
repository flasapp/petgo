<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
    label: { type: String, default: '' },
    value: { type: Array, default: () => [] },
    options: { type: Array, default: () => [] },
    optionLabel: { type: String, default: 'label' },
    optionSubtitle: { type: String, default: '' },
    optionSubtitles: { type: Array, default: () => [] },
    optionValue: { type: String, default: 'value' },
    placeholder: { type: String, default: 'Seleccionar...' },
    helperText: { type: String, default: '' },
    actionLabel: { type: String, default: '' },
    actionIcon: { type: String, default: 'pi pi-plus' },
    isMandatory: { type: Boolean, default: false },
    isDisabled: { type: Boolean, default: false },
    isLoading: { type: Boolean, default: false }
});

const emit = defineEmits(['updateValue', 'action', 'filter']);
const modelValue = ref(props.value || []);

watch(modelValue, (value) => emit('updateValue', value));
watch(() => props.value, (value) => {
    if (value !== modelValue.value) modelValue.value = value || [];
});

function optionText(option, field) {
    return field ? option?.[field] : '';
}

function optionDetails(option) {
    const fields = props.optionSubtitles.length ? props.optionSubtitles : [props.optionSubtitle];
    return fields.map((field) => optionText(option, field)).filter(Boolean).join(' - ');
}
</script>

<template>
    <div class="admin-multiselect flex w-full flex-col gap-2">
        <div class="flex items-start justify-between gap-3">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">
                {{ label }} <span v-if="isMandatory" class="text-red-500">❕</span>
            </label>
            <div class="flex items-center gap-2">
                <Button v-if="actionLabel" :label="actionLabel" :icon="actionIcon" size="small" text @click="emit('action')" />
                <span v-if="modelValue.length" class="admin-multiselect-count">{{ modelValue.length }}</span>
            </div>
        </div>
        <MultiSelect
            v-model="modelValue"
            :options="options"
            :optionLabel="optionLabel"
            :optionValue="optionValue"
            :placeholder="placeholder"
            :disabled="isDisabled"
            :loading="isLoading"
            display="chip"
            filter
            fluid
            emptyMessage="No hay opciones"
            emptyFilterMessage="No se encontraron opciones"
            @filter="emit('filter', $event)"
        >
            <template #option="slotProps">
                <div class="admin-multiselect-option">
                    <span class="admin-multiselect-option-name">{{ optionText(slotProps.option, optionLabel) }}</span>
                    <span v-if="optionDetails(slotProps.option)" class="admin-multiselect-option-detail">{{ optionDetails(slotProps.option) }}</span>
                </div>
            </template>
        </MultiSelect>
        <p v-if="helperText" class="m-0 text-xs leading-5 text-surface-500 dark:text-surface-400">{{ helperText }}</p>
    </div>
</template>

<style scoped>
.admin-multiselect-count {
    align-items: center;
    background: var(--p-primary-50);
    border-radius: 999px;
    color: var(--p-primary-700);
    display: inline-flex;
    font-size: 0.75rem;
    font-weight: 700;
    justify-content: center;
    line-height: 1.25rem;
    min-width: 1.5rem;
    padding: 0.1rem 0.45rem;
}

.admin-multiselect-option {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
}

.admin-multiselect-option-name {
    color: var(--p-surface-900);
    font-weight: 600;
    line-height: 1.25rem;
}

.admin-multiselect-option-detail {
    color: var(--p-surface-500);
    font-size: 0.82rem;
    line-height: 1.15rem;
    overflow-wrap: anywhere;
}

:global(.dark) .admin-multiselect-count {
    background: color-mix(in srgb, var(--p-primary-400) 18%, transparent);
    color: var(--p-primary-200);
}
</style>
