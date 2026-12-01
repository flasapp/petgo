<script setup>
import ContactFormDialog from '@/components/admin/ContactFormDialog.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import AdminPaginator from '@/components/list/AdminPaginator.vue';
import DialogDelete from '@/components/shared/DialogDelete.vue';
import DialogForm from '@/components/shared/DialogForm.vue';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

const props = defineProps({
    schema: {
        type: Object,
        required: true
    }
});

const PAGE_SIZE = Number(import.meta.env.VITE_PAGE_SIZE || 10);
const toast = useToast();
const { t } = useI18n();
const route = useRoute();
const searching = ref(false);

const reactiveData = reactive({
    items: [],
    itemDialog: {},
    fields: [],
    lookups: {},
    lookupLoading: {},
    search: {},
    filterDraft: {},
    showDialog: false,
    showFilterDialog: false,
    showDeleteDialog: false,
    showContactFormDialog: false,
    contactFormTarget: null,
    showContactsDialog: false,
    contactsDialogCompany: null,
    contactsDialogItems: [],
    paging: {
        totalItems: 0,
        offset: 0,
        size: PAGE_SIZE
    }
});

const title = computed(() => props.schema.title || props.schema.menu?.label);
const hasSearchFields = computed(() => Boolean(props.schema.searchFields?.length));
const useFilterDialog = hasSearchFields;
const hasStatusColumn = computed(() => (props.schema.columns || []).some((column) => column.type === 'status'));
const activeFilterCount = computed(() =>
    (props.schema.searchFields || []).filter((field) => {
        const value = reactiveData.search[field.model];
        const defaultValue = field.value ?? '';
        return value !== null && value !== undefined && value !== '' && value !== defaultValue;
    }).length
);
const filterButtonLabel = computed(() => (activeFilterCount.value ? `Filtrar (${activeFilterCount.value})` : 'Filtrar'));
const newButtonLabel = computed(() => props.schema.newButtonLabel || t('general.new'));
const actionColumnWidth = computed(() => {
    const baseActions = 2;
    const customActions = props.schema.rowActions?.length || 0;
    return `${Math.max(9, (baseActions + customActions) * 3)}rem`;
});

function createEmptySearchState() {
    return (props.schema.searchFields || []).reduce((state, field) => {
        state[field.model] = field.value ?? '';
        return state;
    }, {});
}

function cloneSearchState(source = {}) {
    return (props.schema.searchFields || []).reduce((state, field) => {
        const value = source[field.model] ?? field.value ?? '';
        state[field.model] = Array.isArray(value) ? [...value] : value;
        return state;
    }, {});
}

function dateToPayload(value) {
    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);

    return value;
}

function initializeSearchState() {
    reactiveData.search = createEmptySearchState();
    reactiveData.filterDraft = createEmptySearchState();
}

function cloneFields(item = {}) {
    const fields = props.schema.fields.map((field) => {
        const selectedOptions = field.selectedOptionsModel && Array.isArray(item[field.selectedOptionsModel]) ? item[field.selectedOptionsModel] : [];
        const clonedField = {
            ...field,
            value: item[field.model] ?? field.value ?? null
        };
        if (field.selectedLabelModel && item[field.model] && item[field.selectedLabelModel]) {
            clonedField.options = [{ id: item[field.model], [field.optionLabel || 'code']: item[field.selectedLabelModel] }];
        }

        if (field.selectedOptionsModel) {
            clonedField.options = [...(field.options || []), ...selectedOptions];
        }

        return clonedField;
    });

    if (hasStatusColumn.value && item.id !== undefined && item.id !== null) {
        fields.push({
            model: '__status',
            label: 'Estado',
            type: 'text',
            isDisabled: true,
            omitFromPayload: true,
            value: item.deletedAt ? 'Inactivo' : 'Activo'
        });
    }

    return fields;
}

function openNew() {
    reactiveData.itemDialog = {};
    reactiveData.fields = cloneFields();
    reactiveData.showDialog = true;
}

function editItem(item) {
    reactiveData.itemDialog = { ...item };
    reactiveData.fields = cloneFields(item);
    reactiveData.showDialog = true;
}

function confirmDeleteItem(item) {
    reactiveData.itemDialog = item;
    reactiveData.showDeleteDialog = true;
}

function openContactsDialog(company) {
    reactiveData.contactsDialogCompany = company;
    reactiveData.contactsDialogItems = Array.isArray(company?.contact_details) ? company.contact_details : [];
    reactiveData.showContactsDialog = true;
}

function handleRowAction(action, item) {
    if (action.type === 'contacts') {
        openContactsDialog(item);
    }
}

function buildQuery() {
    const params = new URLSearchParams({
        offset: reactiveData.paging.offset,
        limit: reactiveData.paging.size
    });

    (props.schema.searchFields || []).forEach((field) => {
        const value = reactiveData.search[field.model];

        if (field.type === 'date-range') {
            const [dateFrom, dateTo] = Array.isArray(value) ? value : [];

            if (dateFrom) params.append(`where[${field.fromModel}]`, dateToPayload(dateFrom));
            if (dateTo) params.append(`where[${field.toModel}]`, dateToPayload(dateTo));
            return;
        }

        if (value !== null && value !== undefined && value !== '') {
            params.append(`where[${field.model}]`, value);
        }
    });

    return `?${params.toString()}`;
}

function buildOptionsEndpoint(endpoint, searchField = '', search = '') {
    const separator = endpoint.includes('?') ? '&' : '?';
    const params = new URLSearchParams({ offset: '0', limit: '100' });
    const normalizedSearch = search.trim();

    if (searchField && normalizedSearch) {
        params.append(`where[${searchField}]`, normalizedSearch);
    }

    return `${endpoint}${separator}${params.toString()}`;
}

function lookupKey(source) {
    return `${source.optionsEndpoint}:${source.optionValue || 'id'}:${source.optionLabel || 'name'}`;
}

function optionLabelFor(field) {
    return field.optionLabel || (field.options ? 'label' : 'name');
}

function optionValueFor(field) {
    return field.optionValue || (field.options ? 'value' : 'id');
}

function filterInputId(field) {
    return `admin-crud-filter-${field.model}`;
}

function filterLabelFor(field) {
    return field.label || field.placeholder || field.model;
}

async function loadLookups() {
    const lookupSources = [...(props.schema.columns || []), ...(props.schema.searchFields || [])].filter((source) => source.optionsEndpoint);

    await Promise.all(
        lookupSources.map(async (source) => {
            const key = lookupKey(source);
            if (reactiveData.lookups[key]) return;

            try {
                const resp = await API.get(buildOptionsEndpoint(source.optionsEndpoint));
                reactiveData.lookups[key] = resp.data || [];
            } catch (_error) {
                reactiveData.lookups[key] = [];
                toast.add({ severity: 'error', summary: t('general.error'), detail: `No se pudo cargar el catalogo ${source.header}`, life: 3000 });
            }
        })
    );
}

const lookupFilterTimers = new Map();
const lookupRequestVersions = new Map();

async function searchLookupOptions(source, search) {
    if (!source.remoteFilter || !source.optionsEndpoint) return;

    const key = lookupKey(source);
    const requestVersion = (lookupRequestVersions.get(key) || 0) + 1;
    lookupRequestVersions.set(key, requestVersion);
    reactiveData.lookupLoading[key] = true;

    try {
        const resp = await API.get(buildOptionsEndpoint(source.optionsEndpoint, source.remoteFilterField || source.optionLabel || 'name', search));
        if (lookupRequestVersions.get(key) !== requestVersion) return;

        const optionValue = optionValueFor(source);
        const currentOptions = reactiveData.lookups[key] || [];
        const mergedOptions = [...currentOptions];

        (resp.data || []).forEach((option) => {
            const existingIndex = mergedOptions.findIndex((item) => String(item[optionValue]) === String(option[optionValue]));
            if (existingIndex === -1) mergedOptions.push(option);
            else mergedOptions[existingIndex] = option;
        });

        reactiveData.lookups[key] = mergedOptions;
    } catch (_error) {
        toast.add({ severity: 'error', summary: t('general.error'), detail: `No se pudieron buscar opciones de ${filterLabelFor(source)}`, life: 3000 });
    } finally {
        if (lookupRequestVersions.get(key) === requestVersion) reactiveData.lookupLoading[key] = false;
    }
}

function handleLookupFilter(source, event) {
    if (!source.remoteFilter) return;

    const timerKey = `${lookupKey(source)}:${source.model}`;
    if (lookupFilterTimers.has(timerKey)) clearTimeout(lookupFilterTimers.get(timerKey));

    lookupFilterTimers.set(
        timerKey,
        setTimeout(() => {
            searchLookupOptions(source, event.value || '');
            lookupFilterTimers.delete(timerKey);
        }, 250)
    );
}

async function getItems() {
    if (searching.value) return;
    searching.value = true;
    try {
        const resp = await API.get(`${props.schema.model}${buildQuery()}`);
        reactiveData.items = resp.data || [];
        reactiveData.paging.totalItems = Number(resp.countItems || 0);
    } catch (error) {
        toast.add({ severity: 'error', summary: t('general.error'), detail: 'No se pudieron cargar los registros', life: 3000 });
    } finally {
        searching.value = false;
    }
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
    reactiveData.search = cloneSearchState(reactiveData.filterDraft);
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

function setOffset(newVal) {
    reactiveData.paging.offset = newVal;
    getItems();
}

async function handleConfirm() {
    toast.add({ severity: 'success', summary: t('general.success'), detail: t('general.register_updated'), life: 3000 });
    await getItems();
}

async function refreshFieldOptions(field) {
    if (!field?.optionsEndpoint) return;

    try {
        const resp = await API.get(buildOptionsEndpoint(field.optionsEndpoint));
        field.options = resp.data || [];
    } catch (_error) {
        toast.add({ severity: 'error', summary: t('general.error'), detail: `No se pudieron cargar las opciones de ${field.label}`, life: 3000 });
    }
}

function handleFieldAction({ field, item }) {
    if (field.actionType !== 'create-contact') return;
    reactiveData.contactFormTarget = { field, item };
    reactiveData.showContactFormDialog = true;
}

async function handleQuickContactConfirm(_item, createdContact) {
    const target = reactiveData.contactFormTarget;
    if (!target || !createdContact?.id) return;

    const currentValue = Array.isArray(target.item[target.field.model]) ? target.item[target.field.model] : [];
    const createdContactId = createdContact.id;

    if (!currentValue.some((id) => String(id) === String(createdContactId))) {
        target.item[target.field.model] = [...currentValue, createdContactId];
    }

    await refreshFieldOptions(target.field);
    toast.add({ severity: 'success', summary: t('general.success'), detail: 'Contacto creado y asociado al cliente', life: 3000 });
    reactiveData.contactFormTarget = null;
}

function closeQuickContactDialog() {
    reactiveData.showContactFormDialog = false;
    reactiveData.contactFormTarget = null;
}

async function handleDeleteConfirm() {
    reactiveData.showDeleteDialog = false;
    reactiveData.itemDialog = {};
    toast.add({ severity: 'success', summary: t('general.success'), detail: t('general.register_deleted'), life: 3000 });
    await getItems();
}

async function restoreItem(item) {
    if (searching.value) return;
    searching.value = true;
    try {
        const resp = await API.patch(`${props.schema.model}/${item.id}/restore`);
        if (resp.error) {
            toast.add({ severity: 'error', summary: t('general.error'), detail: resp.message || 'Error al reactivar', life: 3000 });
            return;
        }
        toast.add({ severity: 'success', summary: t('general.success'), detail: 'Registro reactivado', life: 3000 });
        searching.value = false;
        await getItems();
    } finally {
        searching.value = false;
    }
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
    if (column.type === 'status') return value ? 'Inactivo' : 'Activo';
    if (value === null || value === undefined || value === '') return '-';
    if (column.optionsEndpoint) return formatOptionLabel(column, value);
    if (column.type === 'date') return new Date(`${value}T00:00:00`).toLocaleDateString('es-UY');
    if (column.type === 'datetime') return new Date(value).toLocaleString('es-UY');
    if (column.type === 'money') return Number(value).toLocaleString('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (column.type === 'boolean') return value ? t('general.yes') : t('general.no');
    if (column.map) return column.map[value] || value;
    return value;
}

function tagStyle(color) {
    if (!/^#[0-9a-fA-F]{6}$/.test(color || '')) return {};
    const channels = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16) / 255)
        .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    return { backgroundColor: color, color: luminance > 0.18 ? '#17231B' : '#FFFFFF' };
}

function columnValueClass(column) {
    if (column.type === 'money') return 'font-money';
    return column.type === 'number' ? 'font-number' : '';
}

onMounted(() => {
    reactiveData.fields = cloneFields();
    initializeSearchState();
    loadLookups();
    getItems();
    if (props.schema.model === 'trips' && route.query.quote_id) {
        API.get(`quotes/${encodeURIComponent(route.query.quote_id)}`).then((response) => {
            if (response.error || !response.data || response.data.trip_id) return;
            const quote = response.data;
            const item = { client_id: quote.client_id, client_name: quote.client_name,
                quote_id: quote.id, quote_code: quote.code, quote_label: quote.display_label,
                quote_contact_name: quote.contact_name, quote_contact_phone: quote.contact_phone, state_id: 1,
                departure_at: quote.departure_at, origin_address: quote.origin_address,
                destination_address: quote.destination_address, return_address: quote.return_address,
                round_trip: quote.round_trip, wait_hours: quote.round_trip ? (60 + quote.extra_wait_minutes) / 60 : null,
                pet_count: quote.pet_count, pets_description: quote.pets_description,
                agreed_price_uyu: quote.regular_price_uyu };
            reactiveData.itemDialog = item;
            reactiveData.fields = cloneFields(item);
            reactiveData.showDialog = true;
        });
    }
});
</script>

<template>
    <div class="flex flex-col gap-6">
        <div class="card">
            <AppPageHeader class="mb-5" :eyebrow="props.schema.menu?.group === 'Catalogos' ? '' : props.schema.menu?.group" :title="title" :description="props.schema.description">
                <template #actions>
                    <div class="flex flex-wrap gap-2">
                        <Button v-if="useFilterDialog" :label="filterButtonLabel" icon="pi pi-filter" outlined @click="openFilterDialog" />
                        <Button :label="newButtonLabel" icon="pi pi-plus" @click="openNew" />
                    </div>
                </template>
            </AppPageHeader>


            <DataTable :value="searching ? new Array(5) : reactiveData.items" dataKey="id" stripedRows scrollable :emptyMessage="t('general.noDataFound')">
                <Column v-for="column in props.schema.columns" :key="column.field" :field="column.field" :header="column.header" :style="column.style">
                    <template #body="slotProps">
                        <Skeleton v-if="searching" />
                        <Tag v-else-if="column.type === 'boolean'" :value="formatValue(slotProps.data, column)" :severity="slotProps.data[column.field] ? 'success' : 'secondary'" />
                        <Tag v-else-if="column.type === 'status'" :value="formatValue(slotProps.data, column)" :severity="slotProps.data[column.field] ? 'danger' : 'success'" />
                        <Tag v-else-if="column.type === 'color-tag'" :value="formatValue(slotProps.data, column)" :style="tagStyle(slotProps.data[column.colorField])" />
                        <span v-else :class="columnValueClass(column)">{{ formatValue(slotProps.data, column) }}</span>
                    </template>
                </Column>
                <Column :exportable="false" :style="{ width: actionColumnWidth, textAlign: 'right' }" :frozen="true" alignFrozen="right">
                    <template #body="slotProps">
                        <Skeleton v-if="searching" />
                        <div v-else-if="slotProps.data.deletedAt" class="flex justify-end gap-1">
                            <Button icon="pi pi-refresh" text rounded severity="success" @click="restoreItem(slotProps.data)" />
                        </div>
                        <div v-else class="flex justify-end gap-1">
                            <Button
                                v-for="action in props.schema.rowActions || []"
                                :key="action.type"
                                :icon="action.icon"
                                text
                                rounded
                                severity="secondary"
                                :aria-label="action.tooltip"
                                v-tooltip.top="action.tooltip"
                                @click="handleRowAction(action, slotProps.data)"
                            />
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

        <DialogForm
            v-if="reactiveData.showDialog && props.schema.model !== 'contacts'"
            @dialogFormClosed="reactiveData.showDialog = false"
            @fieldAction="handleFieldAction"
            :visible="reactiveData.showDialog"
            :title="reactiveData.itemDialog.id ? props.schema.titleEdit : props.schema.titleNew"
            :fnConfirm="handleConfirm"
            :fields="reactiveData.fields"
            :model="props.schema.model"
            :isEditing="Boolean(reactiveData.itemDialog.id)"
        />

        <ContactFormDialog
            v-if="reactiveData.showDialog && props.schema.model === 'contacts'"
            :visible="reactiveData.showDialog"
            :title="reactiveData.itemDialog.id ? props.schema.titleEdit : props.schema.titleNew"
            :fnConfirm="handleConfirm"
            :item="reactiveData.itemDialog"
            :isEditing="Boolean(reactiveData.itemDialog.id)"
            @closed="reactiveData.showDialog = false"
        />

        <ContactFormDialog
            v-if="reactiveData.showContactFormDialog"
            :visible="reactiveData.showContactFormDialog"
            title="Agregando contacto"
            :fnConfirm="handleQuickContactConfirm"
            @closed="closeQuickContactDialog"
        />

        <Dialog :visible="reactiveData.showFilterDialog" modal :closable="false" class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '720px' }">
            <template #header>
                <AppPageHeader title="Filtrar" />
            </template>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div v-for="field in props.schema.searchFields" :key="field.model" class="flex min-w-0 flex-col gap-2">
                    <label :for="filterInputId(field)" class="text-sm font-medium text-surface-700 dark:text-surface-200">
                        {{ filterLabelFor(field) }}
                    </label>
                    <Select
                        v-if="field.type === 'select'"
                        :inputId="filterInputId(field)"
                        v-model="reactiveData.filterDraft[field.model]"
                        :options="field.options || reactiveData.lookups[lookupKey(field)] || []"
                        :optionLabel="optionLabelFor(field)"
                        :optionValue="optionValueFor(field)"
                        :placeholder="field.placeholder"
                        showClear
                        filter
                        filterPlaceholder="Buscar"
                        :loading="reactiveData.lookupLoading[lookupKey(field)]"
                        fluid
                        emptyMessage="No hay opciones"
                        @filter="handleLookupFilter(field, $event)"
                    />
                    <DatePicker
                        v-else-if="field.type === 'date-range'"
                        :inputId="filterInputId(field)"
                        v-model="reactiveData.filterDraft[field.model]"
                        selectionMode="range"
                        dateFormat="dd/mm"
                        :placeholder="field.placeholder"
                        :panelClass="field.hideYear ? 'date-range-without-year' : undefined"
                        :manualInput="false"
                        showIcon
                        showButtonBar
                        iconDisplay="input"
                        fluid
                    />
                    <IconField v-else class="w-full">
                        <InputIcon>
                            <i class="pi pi-search" />
                        </InputIcon>
                        <InputText :id="filterInputId(field)" v-model="reactiveData.filterDraft[field.model]" :placeholder="field.placeholder" class="w-full" @keyup.enter="applyFilters" />
                    </IconField>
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

        <DialogDelete
            v-if="reactiveData.showDeleteDialog"
            @dialogDeleteClosed="reactiveData.showDeleteDialog = false"
            :visible="reactiveData.showDeleteDialog"
            :fnConfirm="handleDeleteConfirm"
            :model="props.schema.model"
            :id="reactiveData.itemDialog.id"
        />

        <Dialog v-model:visible="reactiveData.showContactsDialog" header="Contactos asociados" modal class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '680px' }">
            <div class="flex flex-col gap-5">
                <div class="flex min-w-0 flex-col gap-1">
                    <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-400">Cliente</p>
                    <h3 class="m-0 truncate text-xl font-semibold text-surface-900 dark:text-surface-0">
                        {{ reactiveData.contactsDialogCompany?.legacy_code ?? reactiveData.contactsDialogCompany?.id }} - {{ reactiveData.contactsDialogCompany?.name }}
                    </h3>
                </div>

                <div v-if="reactiveData.contactsDialogItems.length" class="company-contact-list">
                    <article v-for="contact in reactiveData.contactsDialogItems" :key="contact.id" class="company-contact-item">
                        <span class="company-contact-icon">
                            <i class="pi pi-id-card"></i>
                        </span>
                        <div class="min-w-0">
                            <p class="m-0 truncate font-semibold text-surface-900 dark:text-surface-0">{{ contact.name }}</p>
                            <p v-if="contact.phone" class="m-0 company-contact-detail">{{ contact.phone }}</p>
                            <p v-if="contact.email" class="m-0 company-contact-detail">{{ contact.email }}</p>
                            <p v-if="contact.observations" class="m-0 company-contact-detail">{{ contact.observations }}</p>
                            <Tag v-if="contact.deletedAt" value="Inactivo" severity="danger" class="mt-2" />
                        </div>
                    </article>
                </div>

                <div v-else class="company-contact-empty">
                    <i class="pi pi-book"></i>
                    <p class="m-0 font-semibold text-surface-700 dark:text-surface-100">Sin contactos asociados</p>
                    <p class="m-0 text-sm text-surface-500 dark:text-surface-400">Edita el cliente para asociar contactos del catálogo.</p>
                </div>
            </div>

            <template #footer>
                <Button label="Cerrar" icon="pi pi-times" @click="reactiveData.showContactsDialog = false" />
            </template>
        </Dialog>
    </div>
</template>

<style scoped>
.company-contact-list {
    display: grid;
    gap: 0.75rem;
}

.company-contact-item {
    align-items: center;
    border: 1px solid var(--p-surface-200);
    border-radius: 12px;
    display: grid;
    gap: 0.85rem;
    grid-template-columns: 2.5rem minmax(0, 1fr);
    padding: 0.85rem;
}

.company-contact-icon {
    align-items: center;
    background: var(--p-primary-50);
    border-radius: 10px;
    color: var(--p-primary-700);
    display: inline-flex;
    height: 2.5rem;
    justify-content: center;
    width: 2.5rem;
}

.company-contact-detail {
    color: var(--p-surface-500);
    font-size: 0.9rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
}

.company-contact-empty {
    align-items: center;
    border: 1px dashed var(--p-surface-300);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    justify-content: center;
    min-height: 10rem;
    padding: 1.5rem;
    text-align: center;
}

.company-contact-empty i {
    color: var(--p-surface-500);
    font-size: 1.65rem;
}

:global(.dark) .company-contact-item {
    border-color: var(--p-surface-700);
}

:global(.dark) .company-contact-icon {
    background: color-mix(in srgb, var(--p-primary-400) 18%, transparent);
    color: var(--p-primary-200);
}

:global(.date-range-without-year .p-datepicker-select-year) {
    display: none;
}
</style>
