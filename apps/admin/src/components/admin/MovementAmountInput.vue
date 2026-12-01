<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const props = defineProps({
    label: { type: String, default: 'Importe' },
    currencyValue: { type: [Number, String, null], default: null },
    amountValue: { type: [Number, String, null], default: null },
    currencies: { type: Array, default: () => [] },
    optionLabel: { type: String, default: 'name' },
    optionValue: { type: String, default: 'id' },
    isMandatory: { type: Boolean, default: false },
    isDisabled: { type: Boolean, default: false },
    isLoading: { type: Boolean, default: false },
    format: { type: Boolean, default: true },
    locale: { type: String, default: 'de-DE' },
    useGrouping: { type: Boolean, default: true },
    minFractionDigits: { type: Number, default: 2 },
    maxFractionDigits: { type: Number, default: 2 },
    tooltipText: { type: String, default: '' }
});

const emit = defineEmits(['updateCurrency', 'updateAmount', 'onBlur']);

const currencyModel = ref(props.currencyValue);
const amountModel = ref(props.amountValue);

const selectedCurrency = computed(() => {
    return props.currencies.find((currency) => String(currency[props.optionValue]) === String(currencyModel.value)) || null;
});

function currencyCode(currency) {
    if (!currency) return 'Moneda';
    return currency.symbol || currency.code || currency[props.optionLabel] || currency[props.optionValue];
}

function currencyName(currency) {
    if (!currency) return '';
    return currency[props.optionLabel] || currency.name || '';
}

function currencyCodeClass(currency) {
    return currency ? 'movement-currency-code' : 'movement-currency-placeholder';
}

function isEmptyCurrencyValue(value) {
    return value === null || value === undefined || value === '';
}

function isUruguayanCurrency(currency) {
    const code = String(currency.symbol || currency.code || '').toLowerCase();
    const name = String(currency[props.optionLabel] || currency.name || '').toLowerCase();

    return code === '$' || code === 'uyu' || name.includes('uruguay') || name.includes('peso');
}

function defaultCurrencyValue(currencies) {
    const currency = currencies.find(isUruguayanCurrency) || currencies[0];
    return currency?.[props.optionValue] ?? null;
}

function localeDecimalSeparator(locale) {
    return new Intl.NumberFormat(locale).formatToParts(1.1).find((part) => part.type === 'decimal')?.value || ',';
}

function handleAmountKeydown(event) {
    const isNumpadDecimal = event.code === 'NumpadDecimal' && ['.', ',', 'Decimal'].includes(event.key);

    if (!isNumpadDecimal || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

    event.preventDefault();
    event.target.dispatchEvent(
        new KeyboardEvent('keypress', {
            key: localeDecimalSeparator(props.locale),
            code: 'NumpadDecimal',
            bubbles: true,
            cancelable: true
        })
    );
}

watch(currencyModel, (value) => emit('updateCurrency', value));
watch(amountModel, (value) => emit('updateAmount', value));

watch(
    () => props.currencyValue,
    (value) => {
        if (value !== currencyModel.value) currencyModel.value = value;
    }
);

watch(
    () => props.amountValue,
    (value) => {
        if (value !== amountModel.value) amountModel.value = value;
    }
);

watch(
    () => props.currencies,
    (currencies) => {
        if (!isEmptyCurrencyValue(currencyModel.value) || !currencies.length) return;
        currencyModel.value = defaultCurrencyValue(currencies);
    },
    { immediate: true }
);
</script>

<template>
    <div class="movement-amount-input w-full">
        <FloatLabel>
            <div class="movement-amount-control" :class="{ 'movement-amount-control-disabled': props.isDisabled }" @keydown="handleAmountKeydown">
                <Select
                    v-model="currencyModel"
                    :options="props.currencies"
                    :optionLabel="props.optionLabel"
                    :optionValue="props.optionValue"
                    :showClear="false"
                    :disabled="props.isDisabled"
                    :loading="props.isLoading"
                    class="movement-currency-select"
                    emptyMessage="No hay monedas"
                    aria-label="Moneda"
                >
                    <template #value>
                        <span class="movement-currency-value">
                            <span :class="currencyCodeClass(selectedCurrency)">{{ currencyCode(selectedCurrency) }}</span>
                        </span>
                    </template>
                    <template #option="{ option }">
                        <span class="movement-currency-option">
                            <span class="movement-currency-code">{{ currencyCode(option) }}</span>
                            <small class="movement-currency-name">{{ currencyName(option) }}</small>
                        </span>
                    </template>
                </Select>
                <InputNumber
                    v-model="amountModel"
                    mode="decimal"
                    :format="props.format"
                    :locale="props.locale"
                    :useGrouping="props.useGrouping"
                    :minFractionDigits="props.minFractionDigits"
                    :maxFractionDigits="props.maxFractionDigits"
                    :disabled="props.isDisabled"
                    inputId="movement-amount"
                    placeholder="0,00"
                    class="movement-amount-number"
                    @blur="emit('onBlur')"
                />
            </div>
            <label for="movement-amount">{{ props.label }}</label>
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
    </div>
</template>

<style>
.movement-amount-input {
    margin-top: 0.5rem;
    padding-top: 1.35rem;
    position: relative;
}

.movement-amount-input .tip-label {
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

.movement-amount-input .tip-label::before {
    display: block;
    font-size: 0.78rem;
    line-height: 1;
}

.movement-amount-control {
    display: grid;
    grid-template-columns: minmax(5.75rem, 7.25rem) minmax(0, 1fr);
    align-items: stretch;
    min-height: 2.75rem;
    border: 1px solid var(--p-inputtext-border-color);
    border-radius: var(--p-inputtext-border-radius);
    background: var(--p-inputtext-background);
    transition:
        border-color 0.2s,
        box-shadow 0.2s;
}

.movement-amount-control:focus-within {
    border-color: var(--brand-focus);
    box-shadow: 0 0 0 1px var(--brand-focus);
}

.movement-amount-control-disabled {
    opacity: 0.7;
}

.movement-currency-select,
.movement-currency-select.p-select {
    min-width: 0;
    border: 0;
    border-right: 1px solid var(--p-inputtext-border-color);
    border-radius: var(--p-inputtext-border-radius) 0 0 var(--p-inputtext-border-radius);
    background: var(--p-surface-50);
    box-shadow: none;
}

.movement-currency-select:not(.p-disabled).p-focus {
    box-shadow: none;
}

.movement-currency-value,
.movement-currency-option {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.5rem;
}

.movement-currency-code {
    flex: 0 0 auto;
    font-weight: 400;
    color: var(--p-text-color);
}

.movement-currency-placeholder {
    flex: 0 0 auto;
    font-weight: 400;
    color: var(--p-text-muted-color);
}

.movement-currency-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.75rem;
    line-height: 1rem;
    color: var(--p-text-muted-color);
}

.movement-amount-number,
.movement-amount-number.p-inputnumber {
    min-width: 0;
    width: 100%;
}

.movement-amount-number .p-inputnumber-input {
    width: 100%;
    border: 0;
    border-radius: 0 var(--p-inputtext-border-radius) var(--p-inputtext-border-radius) 0;
    background: transparent;
    box-shadow: none;
    font-family: var(--app-font-mono);
    font-size: 1rem;
    font-variant-numeric: tabular-nums;
    text-align: right;
}

.movement-amount-number .p-inputnumber-input:focus {
    box-shadow: none;
}

.movement-amount-input .p-floatlabel label {
    margin-left: -0.5rem;
}

.movement-amount-input .p-floatlabel:has(.movement-amount-control:focus-within) label,
.movement-amount-input .p-floatlabel:has(.p-inputwrapper-filled) label,
.movement-amount-input .p-floatlabel:has(input[aria-valuenow]) label {
    margin-left: -0.5rem;
    font-size: 0.9rem;
}

@media (max-width: 520px) {
    .movement-amount-control {
        grid-template-columns: minmax(5.25rem, 6.25rem) minmax(0, 1fr);
    }

    .movement-currency-name {
        display: none;
    }
}
</style>
