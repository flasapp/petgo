<script setup>
import CompanySelect from '@/components/admin/CompanySelect.vue';
import MovementAmountInput from '@/components/admin/MovementAmountInput.vue';
import MovementInputField from '@/components/admin/MovementInputField.vue';
import MovementTypeArrow from '@/components/admin/MovementTypeArrow.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive, ref, watch } from 'vue';

const emit = defineEmits(['closed', 'saved']);

const props = defineProps({
    visible: { type: Boolean, required: true },
    title: { type: String, default: 'Nuevo movimiento' },
    movement: { type: Object, default: null },
    companyId: { type: [Number, String], default: null },
    currentBalances: { type: Array, default: () => [] },
    width: { type: String, default: '960px' }
});

const toast = useToast();
const loadingFields = ref(true);
const loadingOpenDebits = ref(false);
const saving = ref(false);
const initialized = ref(false);
const concepts = ref([]);
const currencies = ref([]);
const openDebits = ref([]);
const validationErrors = reactive({
    concept_id: false,
    amount: false,
    value_date: false
});

const item = reactive({
    empresa_id: null,
    currency_id: null,
    concept_id: null,
    description: null,
    amount: null,
    date: null,
    value_date: null,
    allocations: []
});

const isEditing = computed(() => Boolean(props.movement?.id));
const preferredCurrencyId = computed(() => props.currentBalances[0]?.currency?.id || null);
const selectedConcept = computed(() => concepts.value.find((concept) => String(concept.id) === String(item.concept_id)) || null);
const selectedCurrency = computed(() => currencies.value.find((currency) => String(currency.id) === String(item.currency_id)) || null);
const movementType = computed(() => (isEditing.value ? props.movement?.type : selectedConcept.value?.type) || null);
const isCredit = computed(() => movementType.value === 'H');
const totalAllocated = computed(() => roundMoney(item.allocations.reduce((total, allocation) => total + Number(allocation.amount || 0), 0)));
const amountValue = computed(() => roundMoney(Number(item.amount || 0)));
const creditOnAccount = computed(() => Math.max(0, roundMoney(amountValue.value - totalAllocated.value)));
const allocationOverAmount = computed(() => totalAllocated.value > amountValue.value);
const conceptOptions = computed(() =>
    concepts.value.map((concept) => ({
        ...concept,
        displayLabel: concept.name || `Concepto ${concept.id}`,
        typeLabel: movementTypeLabel(concept.type)
    }))
);

function today() {
    return new Date();
}

function parseDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return new Date(`${value.slice(0, 10)}T00:00:00`);
    return null;
}

function dateToPayload(value) {
    if (!value) return null;
    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    if (typeof value === 'string') return value.slice(0, 10);

    return null;
}

function roundMoney(value) {
    return Number((Number(value) || 0).toFixed(2));
}

function money(amount, currency = selectedCurrency.value) {
    return `${currency?.symbol || '$'} ${Number(amount || 0).toLocaleString('es-UY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatDate(value) {
    const payload = dateToPayload(value);
    if (!payload) return '-';

    return new Date(`${payload}T00:00:00`).toLocaleDateString('es-UY');
}

function movementTypeLabel(type) {
    return type === 'H' ? 'Haber' : 'Debe';
}

function typeBadgeClass(type) {
    if (!type) return 'movement-type-badge-neutral';
    return type === 'H' ? 'movement-type-badge-credit' : 'movement-type-badge-debit';
}

function isDollarCurrency(currency) {
    const code = String(currency.symbol || currency.code || '').toLowerCase();
    const name = String(currency.name || '').toLowerCase();

    return code === 'u$s' || code === 'us$' || code === 'usd' || code === 'us' || name.includes('dolar') || name.includes('dólar') || name.includes('dollar');
}

function defaultCurrencyValue() {
    const currency = currencies.value.find(isDollarCurrency);
    return currency?.id || preferredCurrencyId.value || currencies.value[0]?.id || null;
}

function buildOptionsEndpoint(endpoint) {
    const separator = endpoint.includes('?') ? '&' : '?';
    return `${endpoint}${separator}offset=0&limit=100`;
}

async function loadCatalogs() {
    loadingFields.value = true;

    try {
        const [conceptResp, currencyResp] = await Promise.all([API.get(buildOptionsEndpoint('concepts')), API.get(buildOptionsEndpoint('currencies'))]);

        concepts.value = conceptResp.data || [];
        currencies.value = currencyResp.data || [];

        if (!item.currency_id) item.currency_id = defaultCurrencyValue();
    } catch (_error) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar conceptos o monedas', life: 3000 });
    } finally {
        loadingFields.value = false;
    }
}

function initializeItem() {
    item.empresa_id = props.movement?.empresa_id ?? props.companyId ?? null;
    item.currency_id = props.movement?.currency_id ?? null;
    item.concept_id = props.movement?.concept_id ?? null;
    item.description = props.movement?.description ?? null;
    item.amount = props.movement?.amount ?? null;
    item.date = parseDate(props.movement?.date) || today();
    item.value_date = parseDate(props.movement?.value_date || props.movement?.valueDate) || null;
    item.allocations = [];
    clearValidationErrors();
}

async function loadExistingAllocations() {
    if (!isEditing.value || props.movement?.type !== 'H') return;

    try {
        const resp = await API.get(`movements/${props.movement.id}/allocations`);
        item.allocations = (resp.data || [])
            .filter((allocation) => Number(allocation.credit_movement_id) === Number(props.movement.id))
            .map((allocation) => ({
                debit_movement_id: allocation.debit_movement_id,
                amount: allocation.amount
            }));
    } catch (_error) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las aplicaciones del Haber', life: 3000 });
    }
}

function openDebitsUrl() {
    const params = new URLSearchParams({
        empresa_id: item.empresa_id,
        currency_id: item.currency_id
    });

    if (isEditing.value) params.append('credit_movement_id', props.movement.id);

    return `movements/open-debits?${params.toString()}`;
}

async function loadOpenDebits() {
    if (!isCredit.value || !item.empresa_id || !item.currency_id) {
        openDebits.value = [];
        return;
    }

    loadingOpenDebits.value = true;

    try {
        const resp = await API.get(openDebitsUrl());
        openDebits.value = [...(resp.data || [])].sort((a, b) => (a.value_date || '9999-12-31').localeCompare(b.value_date || '9999-12-31') || Number(a.id) - Number(b.id));
    } catch (_error) {
        openDebits.value = [];
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los Debes abiertos', life: 3000 });
    } finally {
        loadingOpenDebits.value = false;
    }
}

function allocationFor(row) {
    return item.allocations.find((allocation) => Number(allocation.debit_movement_id) === Number(row.id)) || null;
}

function allocationAmount(row) {
    return allocationFor(row)?.amount || null;
}

function isDebitSelected(row) {
    return Boolean(allocationFor(row));
}

function availableForRow(row) {
    return roundMoney(row.available_amount || 0);
}

function roomForRow(row) {
    const current = Number(allocationAmount(row) || 0);
    return Math.max(0, roundMoney(amountValue.value - totalAllocated.value + current));
}

function removeAllocation(debitId) {
    item.allocations = item.allocations.filter((allocation) => Number(allocation.debit_movement_id) !== Number(debitId));
}

function setAllocationAmount(row, value) {
    const amount = roundMoney(value);

    if (!amount || amount <= 0) {
        removeAllocation(row.id);
        return;
    }

    const clampedAmount = Math.min(amount, availableForRow(row));
    const current = allocationFor(row);

    if (current) {
        current.amount = clampedAmount;
    } else {
        item.allocations.push({
            debit_movement_id: row.id,
            amount: clampedAmount
        });
    }
}

function toggleDebit(row, checked) {
    if (!checked) {
        removeAllocation(row.id);
        return;
    }

    settleDebit(row);
}

function settleDebit(row) {
    if (!amountValue.value) {
        toast.add({ severity: 'warn', summary: 'Importe requerido', detail: 'Ingresa el importe del Haber antes de aplicar pagos', life: 3000 });
        return;
    }

    const amount = Math.min(availableForRow(row), roomForRow(row));

    if (amount <= 0) {
        toast.add({ severity: 'warn', summary: 'Sin saldo disponible', detail: 'El Haber ya esta completamente aplicado', life: 3000 });
        return;
    }

    setAllocationAmount(row, amount);
}

function clearAllocations() {
    item.allocations = [];
}

function validateBeforeSave() {
    validationErrors.concept_id = !item.concept_id;
    validationErrors.amount = !amountValue.value || amountValue.value <= 0;
    validationErrors.value_date = !dateToPayload(item.value_date);

    if (!item.empresa_id) return 'Selecciona un cliente.';
    if (validationErrors.concept_id) return 'Selecciona un concepto.';
    if (!item.currency_id) return 'Selecciona una moneda.';
    if (validationErrors.amount) return 'Ingresa un importe mayor a cero.';
    if (validationErrors.value_date) return 'Selecciona la fecha valor.';
    if (!dateToPayload(item.date)) return 'Selecciona la fecha del movimiento.';
    if (isCredit.value && allocationOverAmount.value) return 'El importe aplicado no puede superar el Haber.';

    return null;
}

function clearValidationErrors() {
    validationErrors.concept_id = false;
    validationErrors.amount = false;
    validationErrors.value_date = false;
}

function clearValidationError(field) {
    validationErrors[field] = false;
}

function handleAmountChange(value) {
    item.amount = value;
    clearValidationError('amount');
}

function selectValueDateOnEnter(event) {
    event.preventDefault();

    if (!item.value_date) {
        item.value_date = today();
        clearValidationError('value_date');
    }
}

function buildPayload() {
    const payload = {
        empresa_id: item.empresa_id,
        currency_id: item.currency_id,
        concept_id: item.concept_id,
        description: item.description?.trim() || null,
        amount: amountValue.value,
        date: dateToPayload(item.date),
        value_date: dateToPayload(item.value_date)
    };

    if (isCredit.value) {
        payload.allocations = item.allocations.map((allocation) => ({
            debit_movement_id: allocation.debit_movement_id,
            amount: roundMoney(allocation.amount)
        }));
    }

    return payload;
}

async function saveMovement() {
    if (loadingFields.value || saving.value) return;

    const validationError = validateBeforeSave();

    if (validationError) {
        toast.add({ severity: 'error', summary: 'Revisar movimiento', detail: validationError, life: 3000 });
        return;
    }

    saving.value = true;

    try {
        const payload = buildPayload();
        const resp = isEditing.value ? await API.put(`movements/${props.movement.id}`, payload) : await API.post('movements', payload);

        if (resp.error) {
            toast.add({ severity: 'error', summary: 'Error', detail: resp.message || 'No se pudo guardar el movimiento', life: 4000 });
            return;
        }

        emit('saved', item, resp.data);
        emit('closed');
    } finally {
        saving.value = false;
    }
}

watch(
    () => [item.empresa_id, item.currency_id, item.concept_id],
    async ([companyId, currencyId], [oldCompanyId, oldCurrencyId]) => {
        if (!initialized.value) return;

        if (!isCredit.value || companyId !== oldCompanyId || currencyId !== oldCurrencyId) {
            clearAllocations();
        }

        await loadOpenDebits();
    }
);

onMounted(async () => {
    initializeItem();
    await loadCatalogs();
    await loadExistingAllocations();
    await loadOpenDebits();
    initialized.value = true;
});
</script>

<template>
    <Dialog :visible="visible" modal :closable="false" class="movement-dialog w-[calc(100vw-2rem)]" :style="{ maxWidth: width }">
        <template #header>
            <AppPageHeader :title="title" />
        </template>
        <form @submit.prevent="saveMovement">
        <div class="flex flex-col gap-6">
            <section class="movement-dialog-grid">
                <div class="movement-dialog-company">
                    <CompanySelect
                        :value="item.empresa_id"
                        label="Cliente"
                        :isMandatory="true"
                        :isDisabled="isEditing"
                        :showClear="!isEditing"
                        :showTaxId="false"
                        :searchTaxId="false"
                        @update-value="(value) => (item.empresa_id = value)"
                    />
                </div>

                <MovementInputField required :invalid="validationErrors.concept_id">
                    <FloatLabel>
                        <Select
                            id="movement-concept"
                            v-model="item.concept_id"
                            :options="conceptOptions"
                            optionLabel="displayLabel"
                            optionValue="id"
                            filter
                            fluid
                            :loading="loadingFields"
                            :disabled="isEditing"
                            emptyMessage="No hay conceptos"
                            @update:modelValue="clearValidationError('concept_id')"
                        >
                            <template #value>
                                <div v-if="selectedConcept" class="movement-concept-value">
                                    <span class="truncate">{{ selectedConcept.name || `Concepto ${selectedConcept.id}` }}</span>
                                    <span class="movement-type-chip" :class="typeBadgeClass(movementType)">
                                        <MovementTypeArrow :type="movementType" size="xs" outlined />
                                        {{ movementTypeLabel(movementType) }}
                                    </span>
                                </div>
                            </template>
                            <template #option="{ option }">
                                <div class="movement-concept-option">
                                    <span>{{ option.displayLabel }}</span>
                                    <span class="movement-type-chip" :class="typeBadgeClass(option.type)">
                                        <MovementTypeArrow :type="option.type" size="xs" outlined />
                                        {{ option.typeLabel }}
                                    </span>
                                </div>
                            </template>
                        </Select>
                        <label for="movement-concept">Concepto</label>
                    </FloatLabel>
                </MovementInputField>

                <MovementInputField>
                    <FloatLabel>
                        <InputText id="movement-description" v-model="item.description" class="w-full" />
                        <label for="movement-description">Descripcion</label>
                    </FloatLabel>
                </MovementInputField>

                <MovementInputField required :invalid="validationErrors.value_date" @keydown.enter="selectValueDateOnEnter">
                    <FloatLabel>
                        <DatePicker
                            id="movement-value-date"
                            v-model="item.value_date"
                            dateFormat="dd/mm/yy"
                            showIcon
                            iconDisplay="input"
                            fluid
                            :manualInput="false"
                            @update:modelValue="clearValidationError('value_date')"
                        />
                        <label for="movement-value-date">Fecha valor</label>
                    </FloatLabel>
                </MovementInputField>

                <MovementInputField>
                    <FloatLabel>
                        <DatePicker id="movement-date" v-model="item.date" dateFormat="dd/mm/yy" showIcon iconDisplay="input" fluid :manualInput="false" />
                        <label for="movement-date">Fecha</label>
                    </FloatLabel>
                </MovementInputField>

                <MovementInputField :invalid="validationErrors.amount">
                    <MovementAmountInput
                        label="Importe"
                        :currencyValue="item.currency_id"
                        :amountValue="item.amount"
                        :currencies="currencies"
                        :isMandatory="true"
                        :isDisabled="loadingFields"
                        :isLoading="loadingFields"
                        @update-currency="(value) => (item.currency_id = value)"
                        @update-amount="handleAmountChange"
                    />
                </MovementInputField>
            </section>

            <section v-if="isCredit" class="movement-allocation-panel">
                <div class="movement-allocation-header">
                    <div>
                        <h3 class="m-0 text-lg font-semibold text-surface-900 dark:text-surface-0">Aplicar Haber</h3>
                        <p class="m-0 text-sm text-surface-500 dark:text-surface-400">Selecciona Debes abiertos del mismo cliente y moneda.</p>
                    </div>
                    <div class="movement-allocation-totals">
                        <span>
                            <small>Aplicado</small>
                            <strong class="font-money">{{ money(totalAllocated) }}</strong>
                        </span>
                        <span>
                            <small>A cuenta</small>
                            <strong class="font-money text-red-500 dark:text-red-400">{{ money(creditOnAccount) }}</strong>
                        </span>
                    </div>
                </div>

                <DataTable :value="loadingOpenDebits ? new Array(4) : openDebits" dataKey="id" scrollable scrollHeight="18rem" :emptyMessage="'Sin Debes abiertos para este cliente y moneda'">
                    <Column header="" style="width: 4rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingOpenDebits" />
                            <Checkbox v-else :modelValue="isDebitSelected(slotProps.data)" binary @update:modelValue="(checked) => toggleDebit(slotProps.data, checked)" />
                        </template>
                    </Column>
                    <Column field="value_date" header="Fecha valor" style="width: 8rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingOpenDebits" />
                            <span v-else>{{ formatDate(slotProps.data.value_date) }}</span>
                        </template>
                    </Column>
                    <Column field="concept_name" header="Debe" style="min-width: 16rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingOpenDebits" />
                            <div v-else class="flex min-w-0 flex-col">
                                <span class="truncate font-medium text-surface-900 dark:text-surface-0">{{ slotProps.data.concept_name }}</span>
                                <small v-if="slotProps.data.description" class="truncate text-surface-500">{{ slotProps.data.description }}</small>
                                <small class="text-surface-500">Movimiento #{{ slotProps.data.id }}</small>
                            </div>
                        </template>
                    </Column>
                    <Column field="available_amount" header="Pendiente" style="width: 10rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingOpenDebits" />
                            <span v-else class="amount text-green-600 dark:text-green-400">{{ money(slotProps.data.available_amount) }}</span>
                        </template>
                    </Column>
                    <Column header="Aplicar" style="width: 12rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingOpenDebits" />
                            <InputNumber
                                v-else
                                :modelValue="allocationAmount(slotProps.data)"
                                :minFractionDigits="2"
                                :maxFractionDigits="2"
                                :useGrouping="false"
                                :min="0"
                                :max="availableForRow(slotProps.data)"
                                :disabled="!isDebitSelected(slotProps.data)"
                                inputClass="allocation-input"
                                @update:modelValue="(value) => setAllocationAmount(slotProps.data, value)"
                            />
                        </template>
                    </Column>
                </DataTable>

                <div class="movement-allocation-footer">
                    <span :class="{ 'text-red-500 dark:text-red-400': allocationOverAmount }">Disponible a cuenta: <strong class="font-money">{{ money(creditOnAccount) }}</strong></span>
                    <Button type="button" label="Limpiar" icon="pi pi-filter-slash" text severity="secondary" :disabled="!item.allocations.length" @click="clearAllocations" />
                </div>
            </section>
        </div>
            <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true">Guardar</button>
        </form>

        <template #footer>
            <Button label="Cancelar" icon="pi pi-times" text @click="emit('closed')" />
            <Button label="Guardar" icon="pi pi-check" :loading="saving" :disabled="loadingFields || saving" @click="saveMovement" />
        </template>
    </Dialog>
</template>

<style scoped>
.movement-dialog-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem 1rem;
}

.movement-dialog-company {
    grid-column: 1 / -1;
}

.movement-concept-value,
.movement-concept-option {
    align-items: center;
    display: flex;
    gap: 0.65rem;
    justify-content: space-between;
    min-width: 0;
    width: 100%;
}

.movement-type-chip {
    align-items: center;
    border-radius: 999px;
    display: inline-flex;
    flex: 0 0 auto;
    gap: 0.35rem;
    line-height: 1;
}

.movement-type-chip {
    font-size: 0.78rem;
    font-weight: 700;
    padding: 0.35rem 0.55rem;
}

.movement-type-badge-credit {
    background: color-mix(in srgb, #ef4444 12%, transparent);
    color: #dc2626;
}

.movement-type-badge-debit {
    background: color-mix(in srgb, #16a34a 12%, transparent);
    color: #15803d;
}

:global(.app-dark) .movement-type-badge-credit {
    color: #f87171;
}

:global(.app-dark) .movement-type-badge-debit {
    color: #4ade80;
}

.movement-type-badge-neutral {
    background: var(--p-surface-100);
    color: var(--p-text-muted-color);
}

.movement-allocation-panel {
    border-top: 1px solid var(--p-content-border-color);
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding-top: 1rem;
}

.movement-allocation-header,
.movement-allocation-footer {
    align-items: flex-start;
    display: flex;
    gap: 1rem;
    justify-content: space-between;
}

.movement-allocation-totals {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    justify-content: flex-end;
}

.movement-allocation-totals span {
    align-items: flex-end;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 8rem;
}

.movement-allocation-totals small,
.movement-allocation-footer {
    color: var(--p-text-muted-color);
    font-size: 0.85rem;
}

.amount {
    font-family: var(--app-font-mono);
    font-variant-numeric: tabular-nums;
    font-weight: 700;
}

:deep(.allocation-input) {
    font-family: var(--app-font-mono);
    font-variant-numeric: tabular-nums;
    text-align: right;
    width: 100%;
}

@media (max-width: 720px) {
    .movement-dialog-grid {
        grid-template-columns: 1fr;
    }

    .movement-allocation-header,
    .movement-allocation-footer {
        align-items: stretch;
        flex-direction: column;
    }

    .movement-allocation-totals {
        justify-content: flex-start;
    }
}
</style>
