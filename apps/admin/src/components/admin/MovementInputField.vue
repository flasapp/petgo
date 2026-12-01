<script setup>
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

defineProps({
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    tooltipText: { type: String, default: '' }
});
</script>

<template>
    <div class="movement-input-field" :class="{ 'movement-input-field-invalid': invalid }">
        <span
            v-if="required"
            class="movement-input-required-marker"
            v-tooltip.right="{
                value: tooltipText || t('general.is_mandatory'),
                escape: true,
                class: 'wide-tooltip'
            }"
        >
            <i class="pi pi-info-circle"></i>
        </span>
        <slot />
    </div>
</template>

<style scoped>
.movement-input-field {
    min-width: 0;
    padding-top: 1.35rem;
    position: relative;
}

.movement-input-required-marker {
    align-items: center;
    background: var(--p-content-background, var(--p-surface-0));
    border-radius: 999px;
    color: var(--brand-subheading);
    display: inline-flex;
    height: 1rem;
    justify-content: center;
    position: absolute;
    right: 0.35rem;
    top: 0.05rem;
    width: 1rem;
    z-index: 2;
}

.movement-input-required-marker .pi {
    font-size: 0.78rem;
    line-height: 1;
}

.movement-input-field-invalid :deep(.p-select:not(.movement-currency-select)),
.movement-input-field-invalid :deep(.p-datepicker .p-inputtext),
.movement-input-field-invalid :deep(.movement-amount-control) {
    border-color: var(--p-form-field-invalid-border-color, var(--p-red-500));
}

.movement-input-field-invalid :deep(.p-select:not(.movement-currency-select).p-focus),
.movement-input-field-invalid :deep(.p-select:not(.movement-currency-select).p-inputwrapper-focus),
.movement-input-field-invalid :deep(.p-datepicker.p-focus .p-inputtext),
.movement-input-field-invalid :deep(.p-datepicker.p-inputwrapper-focus .p-inputtext),
.movement-input-field-invalid :deep(.movement-amount-control:focus-within) {
    border-color: var(--p-form-field-invalid-border-color, var(--p-red-500));
    box-shadow: none;
}
</style>
