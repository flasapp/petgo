<script setup>
import AdminPaginator from '@/components/list/AdminPaginator.vue';
import CompanySelect from '@/components/admin/CompanySelect.vue';
import MovementAllocationDetailDialog from '@/components/admin/MovementAllocationDetailDialog.vue';
import MovementDialog from '@/components/admin/MovementDialog.vue';
import MovementTypeArrow from '@/components/admin/MovementTypeArrow.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import DialogDelete from '@/components/shared/DialogDelete.vue';
import { movementsSchema } from '@/helpers/schemas/admin';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const PAGE_SIZE = Number(import.meta.env.VITE_PAGE_SIZE || 10);
const toast = useToast();
const { t } = useI18n();
const searching = ref(false);
const movementDialogVisible = ref(false);
const movementDetailStack = ref([]);
let movementDetailSequence = 0;

const reactiveData = reactive({
    items: [],
    itemDialog: {},
    lookups: {},
    search: createEmptySearchState(),
    filterDraft: createEmptySearchState(),
    showFilterDialog: false,
    showDeleteDialog: false,
    paging: {
        totalItems: 0,
        offset: 0,
        size: PAGE_SIZE
    }
});

const title = computed(() => movementsSchema.title || movementsSchema.menu?.label);
const filterFields = computed(() => movementsSchema.searchFields || []);
const movementIdFilter = computed(() => filterFields.value.find((field) => field.model === 'id'));
const currencyFilter = computed(() => filterFields.value.find((field) => field.model === 'currency_id'));
const conceptFilter = computed(() => filterFields.value.find((field) => field.model === 'concept_id'));
const typeFilter = computed(() => filterFields.value.find((field) => field.model === 'type'));
const creditApplicationFilter = computed(() => filterFields.value.find((field) => field.model === 'credit_application'));
const debitApplicationFilter = computed(() => filterFields.value.find((field) => field.model === 'debit_application'));
const currencyOptions = computed(() => lookupOptions(currencyFilter.value));
const conceptOptions = computed(() => lookupOptions(conceptFilter.value));
const activeFilterCount = computed(() =>
    filterFields.value.filter((field) => {
        if (field.model === 'credit_application' && !shouldShowCreditApplicationFilterFor(reactiveData.search)) return false;
        if (field.model === 'debit_application' && !shouldShowDebitApplicationFilterFor(reactiveData.search)) return false;

        return hasFilterValue(reactiveData.search[field.model], field);
    }).length
);
const filterButtonLabel = computed(() => (activeFilterCount.value ? `Filtrar (${activeFilterCount.value})` : 'Filtrar'));
const showCreditApplicationFilter = computed(() => shouldShowCreditApplicationFilterFor(reactiveData.filterDraft));
const showDebitApplicationFilter = computed(() => shouldShowDebitApplicationFilterFor(reactiveData.filterDraft));

function createEmptySearchState() {
    return (movementsSchema.searchFields || []).reduce((state, field) => {
        state[field.model] = initialFilterValue(field);
        return state;
    }, {});
}

function cloneSearchState(source = {}) {
    return (movementsSchema.searchFields || []).reduce((state, field) => {
        state[field.model] = Object.prototype.hasOwnProperty.call(source, field.model) ? source[field.model] : initialFilterValue(field);
        return state;
    }, {});
}

function initialFilterValue(field) {
    return Object.prototype.hasOwnProperty.call(field, 'value') ? field.value : '';
}

function editItem(item) {
    reactiveData.itemDialog = { ...item };
    movementDialogVisible.value = true;
}

function openNewMovement() {
    reactiveData.itemDialog = {};
    movementDialogVisible.value = true;
}

function closeMovementDialog() {
    movementDialogVisible.value = false;
    reactiveData.itemDialog = {};
}

function confirmDeleteItem(item) {
    reactiveData.itemDialog = item;
    reactiveData.showDeleteDialog = true;
}

async function openMovementDetail(item) {
    if (!item?.id) return;

    const detailKey = ++movementDetailSequence;

    movementDetailStack.value = [
        ...movementDetailStack.value,
        {
            key: detailKey,
            movement: item,
            allocations: [],
            loading: true
        }
    ];

    await loadMovementAllocations(detailKey, item.id);
}

function updateMovementDetail(detailKey, payload) {
    movementDetailStack.value = movementDetailStack.value.map((detail) => (detail.key === detailKey ? { ...detail, ...payload } : detail));
}

function closeMovementDetail(detailKey) {
    movementDetailStack.value = movementDetailStack.value.filter((detail) => detail.key !== detailKey);
}

function editMovementFromDetail(item, detailKey) {
    closeMovementDetail(detailKey);
    editItem(item);
}

function buildQuery() {
    const params = new URLSearchParams({
        offset: reactiveData.paging.offset,
        limit: reactiveData.paging.size
    });

    Object.entries(reactiveData.search).forEach(([field, value]) => {
        const payloadValue = filterValueToPayload(value);

        if (payloadValue !== null && payloadValue !== undefined && payloadValue !== '') {
            params.append(`where[${field}]`, payloadValue);
        }
    });

    return `?${params.toString()}`;
}

function buildOptionsEndpoint(endpoint) {
    const separator = endpoint.includes('?') ? '&' : '?';
    return `${endpoint}${separator}offset=0&limit=100`;
}

function lookupKey(source) {
    return `${source.optionsEndpoint}:${source.optionValue || 'id'}:${source.optionLabel || 'name'}`;
}

function lookupOptions(source) {
    if (!source) return [];
    if (source.options) return source.options;
    if (!source.optionsEndpoint) return [];

    return reactiveData.lookups[lookupKey(source)] || [];
}

function currencyForRow(row) {
    if (!row) return null;
    if (row.currency_name || row.currency_symbol) {
        return {
            id: row.currency_id,
            name: row.currency_name,
            symbol: row.currency_symbol
        };
    }

    return lookupOptions(currencyFilter.value).find((currency) => String(currency.id) === String(row.currency_id)) || null;
}

function companyLabel(row) {
    const code = row.company_legacy_code ?? row.empresa_id;
    const name = row.company_name;

    if (!name) return code || '-';

    return `${code} - ${name}`;
}

function moneyWithCurrency(row) {
    const currency = currencyForRow(row);
    const prefix = currency?.symbol || currency?.name || row.currency_id || '';
    const amount = Number(row.amount || 0).toLocaleString('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return `${prefix} ${amount}`.trim();
}

function movementDescription(row) {
    return row?.description?.trim() || '';
}

function optionLabelFor(field) {
    return field?.optionLabel || (field?.options ? 'label' : 'name');
}

function optionValueFor(field) {
    return field?.optionValue || (field?.options ? 'value' : 'id');
}

function selectedConceptForState(state) {
    if (!state.concept_id) return null;

    return conceptOptions.value.find((concept) => String(concept.id) === String(state.concept_id)) || null;
}

function shouldShowCreditApplicationFilterFor(state) {
    return state.type === 'H' || selectedConceptForState(state)?.type === 'H';
}

function shouldShowDebitApplicationFilterFor(state) {
    return state.type === 'D' || selectedConceptForState(state)?.type === 'D';
}

function hasFilterValue(value, field) {
    const defaultValue = initialFilterValue(field);
    return value !== null && value !== undefined && value !== '' && value !== defaultValue;
}

function filterValueToPayload(value) {
    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        return value.slice(0, 10);
    }

    return value;
}

async function loadLookups() {
    const lookupSources = [...(movementsSchema.columns || []), ...(movementsSchema.searchFields || [])].filter((source) => source.optionsEndpoint);

    await Promise.all(
        lookupSources.map(async (source) => {
            const key = lookupKey(source);
            if (reactiveData.lookups[key]) return;

            try {
                const resp = await API.get(buildOptionsEndpoint(source.optionsEndpoint));
                reactiveData.lookups[key] = resp.data || [];
            } catch (_error) {
                reactiveData.lookups[key] = [];
                toast.add({ severity: 'error', summary: t('general.error'), detail: `No se pudo cargar el catalogo ${source.header || source.placeholder}`, life: 3000 });
            }
        })
    );
}

async function getItems() {
    if (searching.value) return;

    searching.value = true;

    try {
        const resp = await API.get(`${movementsSchema.model}${buildQuery()}`);
        reactiveData.items = resp.data || [];
        reactiveData.paging.totalItems = Number(resp.countItems || 0);
    } catch (_error) {
        toast.add({ severity: 'error', summary: t('general.error'), detail: 'No se pudieron cargar los movimientos', life: 3000 });
    } finally {
        searching.value = false;
    }
}

async function loadMovementAllocations(detailKey, movementId) {
    updateMovementDetail(detailKey, { loading: true });

    try {
        const resp = await API.get(`movements/${movementId}/allocations?history=all`);
        updateMovementDetail(detailKey, { allocations: resp.data || [] });
    } catch (_error) {
        updateMovementDetail(detailKey, { allocations: [] });
        toast.add({ severity: 'error', summary: t('general.error'), detail: 'No se pudo cargar el detalle del movimiento', life: 3000 });
    } finally {
        updateMovementDetail(detailKey, { loading: false });
    }
}

function setOffset(newVal) {
    reactiveData.paging.offset = newVal;
    getItems();
}

function openFilterDialog() {
    reactiveData.filterDraft = cloneSearchState(reactiveData.search);
    reactiveData.showFilterDialog = true;
}

function cancelFilters() {
    reactiveData.filterDraft = cloneSearchState(reactiveData.search);
    reactiveData.showFilterDialog = false;
}

function applyFilters() {
    if (searching.value) return;

    const nextSearch = cloneSearchState(reactiveData.filterDraft);
    nextSearch.id = String(nextSearch.id || '').replace(/\D/g, '');

    if (!shouldShowCreditApplicationFilterFor(nextSearch)) {
        nextSearch.credit_application = '';
    }

    if (!shouldShowDebitApplicationFilterFor(nextSearch)) {
        nextSearch.debit_application = '';
    }

    reactiveData.search = nextSearch;
    reactiveData.paging.offset = 0;
    reactiveData.showFilterDialog = false;
    getItems();
}

function clearFilters() {
    if (searching.value) return;

    reactiveData.search = createEmptySearchState();
    reactiveData.filterDraft = createEmptySearchState();
    reactiveData.paging.offset = 0;
    reactiveData.showFilterDialog = false;
    getItems();
}

async function handleMovementSaved() {
    const detail = reactiveData.itemDialog.id ? t('general.register_updated') : 'Movimiento registrado';
    closeMovementDialog();
    toast.add({ severity: 'success', summary: t('general.success'), detail, life: 3000 });
    await getItems();
}

async function handleDeleteConfirm() {
    reactiveData.showDeleteDialog = false;
    reactiveData.itemDialog = {};
    toast.add({ severity: 'success', summary: t('general.success'), detail: t('general.register_deleted'), life: 3000 });
    await getItems();
}

function formatOptionLabel(source, value) {
    const optionValue = source.optionValue || 'id';
    const optionLabel = source.optionLabel || 'name';
    const options = reactiveData.lookups[lookupKey(source)] || [];
    const option = options.find((item) => String(item[optionValue]) === String(value));

    return option?.[optionLabel] || value;
}

function formatValue(row, column) {
    const value = column.field.split('.').reduce((current, key) => current?.[key], row);
    const fallbackValue = column.fallbackField ? column.fallbackField.split('.').reduce((current, key) => current?.[key], row) : null;
    const displayValue = value === null || value === undefined || value === '' ? fallbackValue : value;

    if (column.type === 'company') return companyLabel(row);
    if (column.type === 'movement-money') return moneyWithCurrency(row);
    if (displayValue === null || displayValue === undefined || displayValue === '') return '-';
    if (column.optionsEndpoint) return formatOptionLabel(column, displayValue);
    if (column.type === 'date') return new Date(`${displayValue}T00:00:00`).toLocaleDateString('es-UY');
    if (column.type === 'money') return Number(displayValue).toLocaleString('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (column.map) return column.map[displayValue] || displayValue;

    return displayValue;
}

function columnValueClass(column) {
    if (['money', 'movement-money'].includes(column.type)) return 'font-money';
    return column.type === 'number' ? 'font-number' : '';
}

function movementAmountClass(movement, column) {
    if (column.type !== 'movement-money') return columnValueClass(column);

    return movement.type === 'D'
        ? 'font-money text-green-600 dark:text-green-400'
        : 'font-money text-red-500 dark:text-red-400';
}

onMounted(() => {
    loadLookups();
    getItems();
});

watch(
    () => [reactiveData.filterDraft.type, reactiveData.filterDraft.concept_id, conceptOptions.value.length],
    () => {
        if (!showCreditApplicationFilter.value) {
            reactiveData.filterDraft.credit_application = '';
        }

        if (!showDebitApplicationFilter.value) {
            reactiveData.filterDraft.debit_application = '';
        }
    }
);
</script>

<template>
    <div class="flex flex-col gap-6">
        <div class="card">
            <AppPageHeader class="mb-5" :eyebrow="movementsSchema.menu?.group" :title="title" :description="movementsSchema.description">
                <template #actions>
                    <div class="flex flex-wrap gap-2">
                        <Button :label="filterButtonLabel" icon="pi pi-filter" severity="secondary" outlined @click="openFilterDialog" />
                        <Button label="Movimiento" icon="pi pi-plus" @click="openNewMovement" />
                    </div>
                </template>
            </AppPageHeader>

            <DataTable :value="searching ? new Array(5) : reactiveData.items" dataKey="id" stripedRows scrollable :emptyMessage="t('general.noDataFound')">
                <Column v-for="column in movementsSchema.columns" :key="column.field" :field="column.field" :header="column.header" :style="column.style">
                    <template #body="slotProps">
                        <Skeleton v-if="searching" />
                        <div v-else-if="column.type === 'movement-concept'" class="flex min-w-0 items-center gap-3">
                            <MovementTypeArrow :type="slotProps.data.type" size="sm" />
                            <div class="flex min-w-0 flex-col gap-1">
                                <span class="min-w-0 truncate">{{ formatValue(slotProps.data, column) }}</span>
                                <small v-if="movementDescription(slotProps.data)" class="truncate text-surface-500 dark:text-surface-400">{{ movementDescription(slotProps.data) }}</small>
                            </div>
                        </div>
                        <span v-else :class="movementAmountClass(slotProps.data, column)">{{ formatValue(slotProps.data, column) }}</span>
                    </template>
                </Column>
                <Column :exportable="false" style="width: 11rem; text-align: right" :frozen="true" alignFrozen="right">
                    <template #body="slotProps">
                        <Skeleton v-if="searching" />
                        <div v-else class="flex justify-end gap-1">
                            <Button icon="pi pi-eye" text rounded severity="secondary" aria-label="Ver detalle" @click="openMovementDetail(slotProps.data)" />
                            <Button icon="pi pi-pencil" text rounded @click="editItem(slotProps.data)" />
                            <Button icon="pi pi-trash" text rounded severity="danger" @click="confirmDeleteItem(slotProps.data)" />
                        </div>
                    </template>
                </Column>
            </DataTable>

            <AdminPaginator
                class="mt-4"
                :pageSize="+reactiveData.paging.size"
                :offset="+reactiveData.paging.offset"
                :countItems="reactiveData.paging.totalItems"
                :action="setOffset"
                :countItemsOnPage="reactiveData.items.length"
            />
        </div>

        <MovementDialog
            v-if="movementDialogVisible"
            :visible="movementDialogVisible"
            :title="reactiveData.itemDialog.id ? movementsSchema.titleEdit : movementsSchema.titleNew"
            :movement="reactiveData.itemDialog"
            @closed="closeMovementDialog"
            @saved="handleMovementSaved"
        />

        <Dialog :visible="reactiveData.showFilterDialog" header="Filtrar movimientos" modal :closable="false" class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '760px' }">
            <div class="grid grid-cols-2 gap-5">
                <div class="flex min-w-0 flex-col gap-2">
                    <label for="movement-id" class="text-sm font-medium text-surface-700 dark:text-surface-200"># Movimiento</label>
                    <InputText
                        id="movement-id"
                        v-model="reactiveData.filterDraft.id"
                        :placeholder="movementIdFilter?.placeholder || '# Movimiento'"
                        aria-label="Filtrar por numero de movimiento"
                        inputmode="numeric"
                        class="w-full"
                        @input="reactiveData.filterDraft.id = reactiveData.filterDraft.id.replace(/\D/g, '')"
                    />
                </div>

                <div class="flex min-w-0 flex-col gap-2">
                    <CompanySelect :value="reactiveData.filterDraft.empresa_id" label="Cliente" @update-value="(value) => (reactiveData.filterDraft.empresa_id = value)" />
                </div>

                <div class="flex min-w-0 flex-col gap-2">
                    <label for="movement-concept" class="text-sm font-medium text-surface-700 dark:text-surface-200">Concepto</label>
                    <Select
                        id="movement-concept"
                        v-model="reactiveData.filterDraft.concept_id"
                        :options="conceptOptions"
                        :optionLabel="optionLabelFor(conceptFilter)"
                        :optionValue="optionValueFor(conceptFilter)"
                        placeholder="Concepto"
                        showClear
                        filter
                        fluid
                        emptyMessage="No hay opciones"
                    >
                        <template #option="slotProps">
                            <div class="flex min-w-0 items-center justify-between gap-3">
                                <span class="truncate">{{ slotProps.option.name || `Concepto ${slotProps.option.id}` }}</span>
                                <Tag :value="slotProps.option.type === 'H' ? 'Haber' : 'Debe'" :severity="slotProps.option.type === 'D' ? 'success' : 'danger'" />
                            </div>
                        </template>
                    </Select>
                </div>

                <div class="flex flex-col gap-2">
                    <label for="movement-date-from" class="text-sm font-medium text-surface-700 dark:text-surface-200">Desde</label>
                    <DatePicker id="movement-date-from" v-model="reactiveData.filterDraft.date_from" dateFormat="dd/mm/yy" showIcon iconDisplay="input" fluid :manualInput="false" />
                </div>

                <div class="flex flex-col gap-2">
                    <label for="movement-date-to" class="text-sm font-medium text-surface-700 dark:text-surface-200">Hasta</label>
                    <DatePicker id="movement-date-to" v-model="reactiveData.filterDraft.date_to" dateFormat="dd/mm/yy" showIcon iconDisplay="input" fluid :manualInput="false" />
                </div>

                <div class="flex flex-col gap-2">
                    <label for="movement-currency" class="text-sm font-medium text-surface-700 dark:text-surface-200">Moneda</label>
                    <Select
                        id="movement-currency"
                        v-model="reactiveData.filterDraft.currency_id"
                        :options="currencyOptions"
                        :optionLabel="optionLabelFor(currencyFilter)"
                        :optionValue="optionValueFor(currencyFilter)"
                        placeholder="Moneda"
                        showClear
                        filter
                        fluid
                        emptyMessage="No hay opciones"
                    />
                </div>

                <div class="flex flex-col gap-2">
                    <label for="movement-type" class="text-sm font-medium text-surface-700 dark:text-surface-200">Tipo</label>
                    <Select
                        id="movement-type"
                        v-model="reactiveData.filterDraft.type"
                        :options="typeFilter?.options || []"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Tipo"
                        showClear
                        fluid
                        emptyMessage="No hay opciones"
                    />
                </div>

                <div v-if="showCreditApplicationFilter" class="flex flex-col gap-2">
                    <label for="movement-credit-application" class="text-sm font-medium text-surface-700 dark:text-surface-200">Aplicacion del Haber</label>
                    <Select
                        id="movement-credit-application"
                        v-model="reactiveData.filterDraft.credit_application"
                        :options="creditApplicationFilter?.options || []"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Aplicacion del Haber"
                        showClear
                        fluid
                        emptyMessage="No hay opciones"
                    />
                </div>

                <div v-if="showDebitApplicationFilter" class="flex flex-col gap-2">
                    <label for="movement-debit-application" class="text-sm font-medium text-surface-700 dark:text-surface-200">Aplicacion del Debe</label>
                    <Select
                        id="movement-debit-application"
                        v-model="reactiveData.filterDraft.debit_application"
                        :options="debitApplicationFilter?.options || []"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Aplicacion del Debe"
                        showClear
                        fluid
                        emptyMessage="No hay opciones"
                    />
                </div>
            </div>

            <template #footer>
                <div class="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Button label="Limpiar filtros" icon="pi pi-filter-slash" severity="secondary" text @click="clearFilters" :disabled="searching" />
                    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button label="Cancelar" icon="pi pi-times" text @click="cancelFilters" />
                        <Button label="Filtrar" icon="pi pi-filter" @click="applyFilters" :loading="searching" :disabled="searching" />
                    </div>
                </div>
            </template>
        </Dialog>

        <MovementAllocationDetailDialog
            v-for="detail in movementDetailStack"
            :key="detail.key"
            :visible="true"
            :movement="detail.movement"
            :allocations="detail.allocations"
            :loading="detail.loading"
            @closed="closeMovementDetail(detail.key)"
            @edit="(item) => editMovementFromDetail(item, detail.key)"
            @view-movement="openMovementDetail"
        />

        <DialogDelete
            v-if="reactiveData.showDeleteDialog"
            @dialogDeleteClosed="reactiveData.showDeleteDialog = false"
            :visible="reactiveData.showDeleteDialog"
            :fnConfirm="handleDeleteConfirm"
            :model="movementsSchema.model"
            :id="reactiveData.itemDialog.id"
        />
    </div>
</template>
