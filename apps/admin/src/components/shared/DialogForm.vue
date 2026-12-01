<script setup>
import API from '@/service/Api.service';
import Skeleton from 'primevue/skeleton';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';

import AdminDateInput from '@/components/form/AdminDateInput.vue';
import AdminInputImage from '@/components/form/AdminInputImage.vue';
import AdminInputNumber from '@/components/form/AdminInputNumber.vue';
import AdminInputPassword from '@/components/form/AdminInputPassword.vue';
import AdminInputText from '@/components/form/AdminInputText.vue';
import AdminInputToggle from '@/components/form/AdminInputToggle.vue';
import AdminMultiSelect from '@/components/form/AdminMultiSelect.vue';
import AdminSelect from '@/components/form/AdminSelect.vue';
import CompanySelect from '@/components/admin/CompanySelect.vue';
import MovementAmountInput from '@/components/admin/MovementAmountInput.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';

const toast = useToast();
const { t } = useI18n();
const emits = defineEmits(['dialogFormClosed', 'fieldAction']);
const props = defineProps({
    title: { type: String, required: false }, // Title of Dialog
    width: { type: String, required: false, default: '720px' }, // Width of dialog
    visible: { type: Boolean, required: true }, // Show or hide dialog
    fnConfirm: { type: Function, required: true }, // Function to execute on confirm button
    textConfirm: { type: String, required: false, default: 'Confirmar' }, // Text of confirm button
    fields: { type: Array, required: false, default: () => [] }, // Text of confirm button
    model: { type: String, required: true }, // Mode of dialog
    maxLength: { type: Number, required: false, default: 255 }, // Max length of the input
    isEditing: { required: false, default: undefined }
});

const reactiveData = reactive({
    showDialog: props.visible,
    itemDialog: {},
    fields: [],
    fieldsToShow: [],
    isLoadingFields: true,
    isLoading: false,
    isLoadingQuote: false,
    quoteClientLocked: false,
    fieldOptionsLoading: {}
});
const quoteDerivedFields = new Set(['agreed_price_uyu', 'departure_at', 'origin_address',
    'destination_address', 'return_address', 'pet_count', 'pets_description', 'round_trip', 'wait_hours']);
const visibleFields = computed(() => reactiveData.fieldsToShow.filter((field) => !field.quoteOnly || reactiveData.itemDialog.quote_id));
let quoteRequestVersion = 0;

function isFieldDisabled(field) {
    if (field.isDisabled) return true;
    if (props.model !== 'trips' || !reactiveData.itemDialog.quote_id) return false;
    if (field.model === 'quote_id') return Boolean(props.isEditing);
    if (field.model === 'client_id') return reactiveData.quoteClientLocked;
    return quoteDerivedFields.has(field.model);
}

const hideDialog = () => {
    //emit event to close dialog
    emits('dialogFormClosed');
};

function convertToBoolean(obj) {
    reactiveData.fieldsToShow.forEach((field) => {
        if (field.type === 'boolean') obj[field.model] = obj[field.model] === true || obj[field.model] === 1 || obj[field.model] === '1';
    });
}
function convertFromBoolean(obj) {
    reactiveData.fieldsToShow.forEach((field) => {
        if (field.type === 'boolean') obj[field.model] = obj[field.model] ? 1 : 0;
    });
}

function isEmptyValue(value) {
    return value === null || value === undefined || value === '';
}

function parseDateOnly(value) {
    if (value instanceof Date) return value;

    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        const [year, month, day] = value.slice(0, 10).split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    return value;
}

function formatDatetimeForInput(value) {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const pad = (number) => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDateForPayload(value) {
    if (Array.isArray(value)) {
        return formatDateForPayload(value[0] || null);
    }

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

function buildOptionsEndpoint(endpoint, searchField = '', search = '') {
    const separator = endpoint.includes('?') ? '&' : '?';
    const params = new URLSearchParams({ offset: '0', limit: '100' });
    const normalizedSearch = search.trim();

    if (searchField && normalizedSearch) {
        params.append(`where[${searchField}]`, normalizedSearch);
    }

    return `${endpoint}${separator}${params.toString()}`;
}

function mergeFieldOptions(field, options = []) {
    const optionValue = field.optionValue || 'value';
    const mergedOptions = [...(field.options || [])];

    options.forEach((option) => {
        const existingIndex = mergedOptions.findIndex((item) => String(item[optionValue]) === String(option[optionValue]));
        if (existingIndex === -1) mergedOptions.push(option);
        else mergedOptions[existingIndex] = option;
    });

    field.options = mergedOptions;
}

async function setSelectValue(field, value) {
    reactiveData.itemDialog[field.model] = value;
    if (props.model !== 'trips' || field.model !== 'quote_id') return;
    const version = ++quoteRequestVersion;
    reactiveData.quoteClientLocked = false;
    if (!value) {
        for (const model of quoteDerivedFields) reactiveData.itemDialog[model] = null;
        reactiveData.itemDialog.round_trip = false;
        reactiveData.itemDialog.client_id = null;
        reactiveData.itemDialog.client_name = null;
        reactiveData.itemDialog.quote_contact_name = null;
        reactiveData.itemDialog.quote_contact_phone = null;
        return;
    }
    reactiveData.isLoadingQuote = true;
    const response = await API.get(`quotes/${value}`);
    if (version !== quoteRequestVersion) return;
    reactiveData.isLoadingQuote = false;
    if (response.error || !response.data || (response.data.trip_id && Number(response.data.trip_id) !== Number(reactiveData.itemDialog.id))) {
        await setSelectValue(field, null);
        toast.add({ severity: 'error', summary: 'No se pudo vincular la cotización', detail: response.error || 'Ya está asociada a otro traslado.', life: 3500 });
        return;
    }
    const quote = response.data;
    const quoteField = reactiveData.fields.find((item) => item.model === 'quote_id');
    if (quoteField) mergeFieldOptions(quoteField, [quote]);
    Object.assign(reactiveData.itemDialog, {
        quote_label: quote.display_label, quote_code: quote.code,
        quote_contact_name: quote.contact_name, quote_contact_phone: quote.contact_phone,
        client_id: quote.client_id || null, client_name: quote.client_name || null,
        agreed_price_uyu: quote.regular_price_uyu == null ? null : Number(quote.regular_price_uyu),
        departure_at: formatDatetimeForInput(quote.departure_at),
        origin_address: quote.origin_address, destination_address: quote.destination_address,
        return_address: quote.round_trip ? quote.return_address || quote.origin_address : null,
        pet_count: quote.pet_count == null ? null : Number(quote.pet_count),
        pets_description: quote.pets_description,
        round_trip: quote.round_trip,
        wait_hours: quote.round_trip ? (60 + Number(quote.extra_wait_minutes || 0)) / 60 : null
    });
    reactiveData.quoteClientLocked = Boolean(quote.client_id);
}

const fieldFilterTimers = new Map();
const fieldRequestVersions = new Map();

async function searchFieldOptions(field, search) {
    if (!field.remoteFilter || !field.optionsEndpoint) return;

    const requestVersion = (fieldRequestVersions.get(field.model) || 0) + 1;
    fieldRequestVersions.set(field.model, requestVersion);
    reactiveData.fieldOptionsLoading[field.model] = true;

    try {
        const resp = await API.get(buildOptionsEndpoint(field.optionsEndpoint, field.remoteFilterField || field.optionLabel || 'name', search));
        if (fieldRequestVersions.get(field.model) !== requestVersion) return;
        mergeFieldOptions(field, resp.data || []);
    } catch (_error) {
        toast.add({ severity: 'error', summary: t('general.error'), detail: `No se pudieron buscar las opciones de ${field.label}`, life: 3000 });
    } finally {
        if (fieldRequestVersions.get(field.model) === requestVersion) reactiveData.fieldOptionsLoading[field.model] = false;
    }
}

function handleFieldFilter(field, event) {
    if (!field.remoteFilter) return;

    if (fieldFilterTimers.has(field.model)) clearTimeout(fieldFilterTimers.get(field.model));
    fieldFilterTimers.set(
        field.model,
        setTimeout(() => {
            searchFieldOptions(field, event.value || '');
            fieldFilterTimers.delete(field.model);
        }, 250)
    );
}

function buildRequestBody() {
    const body = { ...reactiveData.itemDialog };
    const editing = props.isEditing ?? Boolean(reactiveData.itemDialog.id);

    convertFromBoolean(body);

    reactiveData.fields.forEach((field) => {
        if (field.omitFromPayload) {
            delete body[field.model];
            return;
        }

        if (field.type === 'date' && !isEmptyValue(body[field.model])) body[field.model] = formatDateForPayload(body[field.model]);
        if (field.type === 'datetime' && !isEmptyValue(body[field.model])) body[field.model] = new Date(body[field.model]).toISOString();

        if (field.omitWhenEmpty && isEmptyValue(body[field.model])) {
            delete body[field.model];
        }

        if (editing && field.omitOnEdit) {
            delete body[field.model];
        }

        if (!editing && field.omitOnCreate) {
            delete body[field.model];
        }
    });

    return body;
}

async function handleConfirm() {
    const objToSave = buildRequestBody();
    const editing = props.isEditing ?? Boolean(reactiveData.itemDialog.id);
    if (editing) return await putItem(objToSave);
    else return await postItem(objToSave);
}

async function postItem(body) {
    const resp = await API.post(props.model, body);
    return resp;
}

async function putItem(body) {
    const resp = await API.put(props.model + `/${reactiveData.itemDialog.id}`, body);
    return resp;
}

function isValidValue(value) {
    if (typeof value === 'string') return value.trim().length > 0;
    return Boolean(value) || value == false;
    // return (value !== null && value !== undefined) || value === 0;
}

function isMandatoryFieldEmpty(field) {
    const value = reactiveData.itemDialog[field.model];

    if (field.type === 'movement-amount') {
        return !isValidValue(reactiveData.itemDialog[field.currencyModel]) || !isValidValue(reactiveData.itemDialog[field.amountModel]);
    }

    return !isValidValue(value);
}

function fieldLabelFor(model) {
    const field = reactiveData.fields.find((item) => item.model === model);
    return field?.label || model;
}

function formatApiError(resp) {
    if (Array.isArray(resp.details) && resp.details.length) {
        return resp.details
            .map((detail) => {
                const label = fieldLabelFor(detail.field);
                return label ? `${label}: ${detail.message}` : detail.message;
            })
            .join(' ');
    }

    return resp.message || 'Error al guardar';
}

function getFieldColumnClass(field) {
    return field.fullWidth || (field.type === 'textarea' && !field.halfWidth) ? 'min-w-0 sm:col-span-2' : 'min-w-0';
}

const confirmDialog = async () => {
    if (reactiveData.isLoadingFields || reactiveData.isLoading || reactiveData.isLoadingQuote) return;

    const editing = props.isEditing ?? Boolean(reactiveData.itemDialog.id);
    //Check if a mandatory field is empty
    let isMandatoryEmpty = reactiveData.fieldsToShow.some((field) => {
        const isMandatory = field.isMandatory || (!editing && field.isMandatoryOnCreate);
        return !field.hidden && isMandatory && isMandatoryFieldEmpty(field);
    });
    if (isMandatoryEmpty) return toast.add({ severity: 'error', summary: t('general.error'), detail: 'Los campos con ❕ son olbligatorios', life: 3000 });
    //If the itemDialog has id make a put request, else make a post request
    reactiveData.isLoading = true;
    let resp = await handleConfirm();
    if (!resp.error) {
        props.fnConfirm(reactiveData.itemDialog, resp.data);
        reactiveData.isLoading = false;
        hideDialog();
    } else {
        toast.add({ severity: 'error', summary: t('general.error'), detail: formatApiError(resp), life: 3000 });
        reactiveData.isLoading = false;
        console.log(resp);
    }
};

async function loadFieldOptions(fields) {
    await Promise.all(
        fields.map(async (field) => {
            if (!field.optionsEndpoint) return;

            try {
                const resp = await API.get(buildOptionsEndpoint(field.optionsEndpoint));
                if (field.selectedOptionsModel) mergeFieldOptions(field, resp.data || []);
                else if (field.preserveOptions) mergeFieldOptions(field, resp.data || []);
                else field.options = resp.data || [];
            } catch (_error) {
                if (!field.selectedOptionsModel) field.options = [];
                toast.add({ severity: 'error', summary: t('general.error'), detail: `No se pudieron cargar las opciones de ${field.label}`, life: 3000 });
            }
        })
    );
}

onMounted(async () => {
    reactiveData.showDialog = props.visible;
    reactiveData.isLoadingFields = true;
    reactiveData.fields = props.fields.map((field) => ({
        ...field,
        options: field.options ? [...field.options] : []
    }));
    reactiveData.fieldsToShow = reactiveData.fields.filter((field) => !field.hidden);

    reactiveData.fields.forEach((field) => {
        reactiveData.itemDialog[field.model] = field.type === 'date' ? parseDateOnly(field.value) : field.type === 'datetime' ? formatDatetimeForInput(field.value) : field.value;
    });
    convertToBoolean(reactiveData.itemDialog);

    try {
        await loadFieldOptions(reactiveData.fields);
        if (props.model === 'trips' && reactiveData.itemDialog.quote_id) {
            await setSelectValue({ model: 'quote_id' }, reactiveData.itemDialog.quote_id);
        }
    } finally {
        reactiveData.isLoadingFields = false;
    }
});
</script>
<template>
    <Dialog :visible="true" modal :closable="false" class="dynamic-dialog-form w-[calc(100vw-2rem)]" :style="{ maxWidth: props.width }">
        <template #header>
            <AppPageHeader :title="props.title || ''" />
        </template>
        <form @submit.prevent="confirmDialog">
        <!-- <div class="flex flex-col gap-6 mt-6"> -->
        <div class="w-full">
            <slot name="header" :item="reactiveData.itemDialog"></slot>
        </div>
        <div v-if="reactiveData.isLoadingFields" class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8" aria-busy="true">
            <div v-for="field of reactiveData.fieldsToShow" :key="`loading-${field.model}`" :class="getFieldColumnClass(field)">
                <div class="flex flex-col gap-2">
                    <Skeleton width="45%" height="0.9rem" />
                    <Skeleton class="w-full" :height="field.type === 'textarea' ? '8rem' : '2.75rem'" />
                </div>
            </div>
        </div>
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8">
            <div v-for="field of visibleFields" :key="field.model" :class="getFieldColumnClass(field)">
                <AdminInputText
                    v-if="field.type === 'text'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :placeholder="field.placeholder"
                />
                <AdminInputNumber
                    v-else-if="field.type === 'number'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :placeholder="field.placeholder"
                    :minFractionDigits="field.minFractionDigits"
                    :maxFractionDigits="field.maxFractionDigits"
                    :min="field.min"
                />
                <MovementAmountInput
                    v-else-if="field.type === 'movement-amount'"
                    @update-currency="(val) => (reactiveData.itemDialog[field.currencyModel] = val)"
                    @update-amount="(val) => (reactiveData.itemDialog[field.amountModel] = val)"
                    :currencyValue="reactiveData.itemDialog[field.currencyModel]"
                    :amountValue="reactiveData.itemDialog[field.amountModel]"
                    :currencies="field.options"
                    :label="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :optionLabel="field.optionLabel"
                    :optionValue="field.optionValue"
                    :minFractionDigits="field.minFractionDigits"
                    :maxFractionDigits="field.maxFractionDigits"
                />
                <div v-else-if="field.type === 'textarea'" class="flex flex-col gap-2">
                    <label :for="field.label" class="font-medium text-sm"> {{ field.label }} <span v-if="field.isMandatory" class="text-red-500">❕</span> </label>
                    <Textarea v-model="reactiveData.itemDialog[field.model]" :inputId="field.label" :autoResize="true" :rows="field.rows || 6" class="w-full" :disabled="isFieldDisabled(field)" />
                </div>
                <AdminInputPassword
                    v-else-if="field.type === 'password'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                />
                <AdminSelect
                    v-else-if="field.type === 'select'"
                    @update-value="(val) => setSelectValue(field, val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :options="field.options"
                    :optionLabel="field.optionLabel"
                    :optionValue="field.optionValue"
                    :variant="field.variant"
                    :showClear="!field.isMandatory"
                    :textInformation="field.textInformation"
                    @filter="handleFieldFilter(field, $event)"
                />
                <div v-else-if="field.type === 'color'" class="flex flex-col gap-2">
                    <label :for="field.model" class="font-medium text-sm">{{ field.label }}</label>
                    <input :id="field.model" v-model="reactiveData.itemDialog[field.model]" type="color" class="h-11 w-full cursor-pointer rounded-md border border-surface-300 bg-surface-0 p-1 dark:border-surface-600 dark:bg-surface-950" />
                </div>
                <CompanySelect
                    v-else-if="field.type === 'company-select'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :showClear="!field.isMandatory"
                    :showTaxId="field.showTaxId === true"
                    :searchTaxId="field.searchTaxId === true"
                    :showCode="field.showCode === true"
                    :selectedName="field.selectedNameModel ? reactiveData.itemDialog[field.selectedNameModel] : null"
                />
                <div v-else-if="field.type === 'datetime'" class="flex flex-col gap-2">
                    <label :for="field.model" class="font-medium text-sm">{{ field.label }}</label>
                    <input :id="field.model" v-model="reactiveData.itemDialog[field.model]" type="datetime-local" :disabled="isFieldDisabled(field)" class="w-full rounded-md border border-surface-300 bg-surface-0 px-3 py-2 text-surface-700 dark:border-surface-600 dark:bg-surface-950 dark:text-surface-0" />
                </div>
                <AdminMultiSelect
                    v-else-if="field.type === 'multiselect'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    @action="emits('fieldAction', { field, item: reactiveData.itemDialog })"
                    @filter="handleFieldFilter(field, $event)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :options="field.options"
                    :optionLabel="field.optionLabel"
                    :optionSubtitle="field.optionSubtitle"
                    :optionSubtitles="field.optionSubtitles"
                    :optionValue="field.optionValue"
                    :placeholder="field.placeholder"
                    :helperText="field.helperText"
                    :actionLabel="field.actionLabel"
                    :actionIcon="field.actionIcon"
                    :isLoading="reactiveData.fieldOptionsLoading[field.model]"
                />
                <AdminInputToggle
                    v-else-if="field.type === 'boolean'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isDisabled="isFieldDisabled(field)"
                />
                <AdminInputImage
                    v-else-if="field.type === 'file'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    v-bind="field"
                />
                <AdminDateInput
                    v-else-if="field.type === 'date'"
                    @update-value="(val) => (reactiveData.itemDialog[field.model] = val)"
                    :value="reactiveData.itemDialog[field.model]"
                    :label="field.label"
                    :for="field.label"
                    :isMandatory="field.isMandatory"
                    :isDisabled="isFieldDisabled(field)"
                    :dateView="field.dateView"
                    :dateFormat="field.dateFormat"
                    :selectionMode="field.selectionMode"
                />
            </div>
        </div>
            <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true">{{ props.textConfirm }}</button>
        </form>

        <template #footer>
            <slot name="secondary-actions" :item="reactiveData.itemDialog"></slot>
            <Button :label="t('general.cancel')" icon="pi pi-times" text @click="hideDialog" />
            <Button :label="props.textConfirm" icon="pi pi-check" @click="confirmDialog" :loading="reactiveData.isLoading" :disabled="reactiveData.isLoading || reactiveData.isLoadingFields || reactiveData.isLoadingQuote" />
        </template>
    </Dialog>
</template>

<style>
.dynamic-dialog-form .p-dialog-header {
    padding-bottom: 4px;
}
.dynamic-dialog-form .p-dialog-content {
    padding-top: 18px;
}
.dynamic-dialog-form .p-dialog-footer {
    padding: 18px 0px;
    border-top: 1px solid var(--p-inputtext-border-color);
    margin-left: 1rem;
    margin-right: 1rem;
}
</style>
