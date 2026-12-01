<script setup>
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const props = defineProps({
    variant: { type: String, default: '' },
    label: { type: String, required: false }, // label to display
    for: { type: String, required: false }, // id of select related to label
    icon: { type: String, required: false, default: '' }, // icon to show
    isLoading: { type: Boolean, required: false, default: false }, // service loader
    value: { required: true }, // value to sync with model
    placeholder: { type: String, required: false, default: '' }, // placeholder
    isErrorValidation: { type: Boolean, required: false, default: false }, // Bool
    isSuccessValidation: { type: Boolean, required: false, default: false }, // Bool success
    textInformation: { type: [String, null], required: false, default: '' }, // Text to show info under the input
    isDisabled: { type: Boolean, required: false, default: false },
    prefix: { type: String, required: false, default: '' }, // Prefix to show before the value
    isMandatory: { type: Boolean, required: false, default: false }, // Tooltip "This field is mandatory"
    tooltipText: { type: String, required: false, default: '' }, // Tooltip text
    maxLength: { type: Number, required: false, default: 255 }, // Max length of the input
    isRedStar: { type: Boolean, required: false, default: false }, // * red When the field is mandatory"
    options: { type: Array, required: false, default: [] },
    optionLabel: { type: String, required: false, default: 'label' },
    optionValue: { type: String, required: false, default: 'value' },
    showClear: { type: Boolean, required: false, default: true }
});
// emit event to sync the parent value
const emits = defineEmits(['updateValue', 'onBlur', 'filter']);
const modelValue = ref(props.value);
const { VITE_ENV } = import.meta.env;
let marg = VITE_ENV == 'dev' ? '0rem' : '-.5rem';
const marginTopLabel = ref(marg);

function selectedOption(value) {
    return props.options.find((option) => String(option[props.optionValue]) === String(value));
}

function shortAddress(address) {
    const parts = String(address || '').split(',').map((part) => part.trim()).filter(Boolean);
    const useful = parts.filter((part) => !/^(?:Montevideo(?: Departamento de Montevideo)?|Uruguay)$/i.test(part));
    const text = (useful.length ? useful : parts).slice(0, 2).join(' · ');
    return text.length > 56 ? `${text.slice(0, 55).trimEnd()}…` : text;
}

function quoteStatus(option) {
    return option.pricing_method === 'pending' ? 'Pendiente' : 'Cotizada';
}

function quoteDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('es-UY', {
        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
        timeZone: 'America/Montevideo', hourCycle: 'h23'
    }).format(date);
}

function quoteMeta(option) {
    return [option.contact_phone, quoteDate(option.departure_at), option.code].filter(Boolean).join(' · ');
}

watch(modelValue, () => {
    emits('updateValue', modelValue.value);
});
// watch the prop value to make the full sync
watch(
    () => props.value,
    (newVal) => {
        if (newVal != modelValue.value) modelValue.value = newVal;
    }
);
const onBlur = () => {
    emits('onBlur');
};
</script>
<template>
    <div class="w-full mt-2 Admin-select" :class="{ 'Admin-select--quote': props.variant === 'quote' }">
        <FloatLabel>
            <Select
                :id="props.label"
                v-model="modelValue"
                :options="props.options"
                :optionLabel="props.optionLabel"
                :optionValue="props.optionValue"
                :placeholder="props.placeholder"
                :showClear="props.showClear"
                fluid
                filter
                :filterFields="props.variant === 'quote' ? ['display_label', 'contact_name', 'contact_phone', 'code', 'origin_address', 'destination_address'] : undefined"
                :overlayClass="props.variant === 'quote' ? 'quote-select-overlay' : undefined"
                @filter="emits('filter', $event)"
                emptyMessage="No hay opciones"
                :disabled="props.isDisabled"
            >
                <template v-if="props.variant === 'quote'" #value="{ value, placeholder }">
                    <div v-if="selectedOption(value)" class="quote-select-value">
                        <strong>{{ selectedOption(value).contact_name || selectedOption(value).client_name || 'Sin identificar' }}</strong>
                        <span class="quote-select-code">{{ selectedOption(value).code || '' }}</span>
                        <small v-if="selectedOption(value).origin_address" class="quote-select-route">{{ shortAddress(selectedOption(value).origin_address) }} → {{ shortAddress(selectedOption(value).destination_address) }}</small>
                    </div>
                    <span v-else>{{ placeholder }}</span>
                </template>
                <template #option="{ option }">
                    <div v-if="props.variant === 'quote'" class="quote-select-option">
                        <div class="quote-select-top">
                            <strong>{{ option.contact_name || option.client_name || 'Sin identificar' }}</strong>
                            <span class="quote-select-status">{{ quoteStatus(option) }}</span>
                        </div>
                        <small class="quote-select-meta">{{ quoteMeta(option) }}</small>
                        <div class="quote-select-route"><span>Origen:</span> {{ shortAddress(option.origin_address) }}</div>
                        <div class="quote-select-route"><span>Destino:</span> {{ shortAddress(option.destination_address) }}</div>
                    </div>
                    <span v-else class="admin-select-option">{{ option[props.optionLabel] }}</span>
                </template>
            </Select>
            <label v-if="props.label" :for="props.label">
                {{ props.label }}
            </label>
        </FloatLabel>
        <i
            v-if="props.isMandatory"
            class="pi pi-info-circle tip-label"
            v-tooltip.right="{
                value: props.tooltipText || t('general.is_mandatory'),
                escape: true,
                class: 'wide-tooltip'
            }"
        ></i>
        <small class="info-message">{{ props.textInformation }}</small>
    </div>
</template>

<style>
.Admin-select {
    position: relative;
}
.admin-select-option { display: block; white-space: normal; overflow-wrap: anywhere; line-height: 1.4; }
.quote-select-option { display: grid; gap: 0.2rem; width: 100%; min-width: 0; padding: 0.2rem 0; line-height: 1.35; white-space: normal; overflow-wrap: anywhere; }
.quote-select-top { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
.quote-select-top strong { min-width: 0; }
.quote-select-status { flex: none; padding: 0.1rem 0.45rem; border-radius: 999px; background: var(--p-surface-100); color: var(--p-surface-600); font-size: 0.75rem; font-weight: 600; }
.quote-select-meta { color: var(--p-text-muted-color); }
.quote-select-route { min-width: 0; color: var(--p-text-muted-color); }
.quote-select-route span { font-weight: 600; color: var(--p-text-color); }
.quote-select-value { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.15rem 0.5rem; min-width: 0; white-space: normal; }
.quote-select-code { color: var(--p-text-muted-color); font-size: 0.8rem; }
.quote-select-value .quote-select-route { flex-basis: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; }
.Admin-select--quote .p-select-label { min-height: 3.25rem; display: flex; align-items: center; overflow: hidden; }
.quote-select-overlay { max-width: min(34rem, calc(100vw - 2rem)); }
.Admin-select label {
    /* left: 0.5rem; */
}
.Admin-select:has(.p-inputwrapper-focus) label,
.Admin-select:has(.p-inputwrapper-filled) label {
    /* margin-top: v-bind(marginTopLabel); */
    margin-left: -0.5rem;
    font-size: 0.9rem !important;
}
.info-message {
    position: absolute;
    bottom: -1.5rem;
    left: 0.2rem;
    color: var(--brand-subheading);
}
.tip-label {
    position: absolute;
    top: -18px;
    right: 6px;
}

.tip-label::before {
    font-size: 12px;
    display: block;
}
</style>
