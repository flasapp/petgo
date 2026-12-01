<script setup>
import API from '@/service/Api.service';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const props = defineProps({
    value: { required: false, default: null },
    label: { type: String, default: 'Cliente' },
    placeholder: { type: String, default: 'Seleccionar cliente' },
    isDisabled: { type: Boolean, default: false },
    isMandatory: { type: Boolean, default: false },
    tooltipText: { type: String, default: '' },
    showClear: { type: Boolean, default: true },
    showTaxId: { type: Boolean, default: false },
    searchTaxId: { type: Boolean, default: false },
    showCode: { type: Boolean, default: false },
    selectedName: { type: String, default: null }
});

const emit = defineEmits(['updateValue']);

const companies = ref([]);
const loading = ref(false);
const modelValue = ref(props.value);

let searchTimer = null;

const companyOptions = computed(() =>
    companies.value.map((company) => ({
        ...company,
        displayLabel: companyTitle(company),
        rutLabel: `RUT: ${company.tax_id || '-'}`
    }))
);

const selectedCompany = computed(() => companyOptions.value.find((company) => String(company.id) === String(modelValue.value)) || null);

function companyTitle(company) {
    return props.showCode ? `${company.legacy_code ?? company.id} - ${company.name || 'Sin nombre'}` : company.name || 'Sin nombre';
}

function buildCompanyUrl(search = '') {
    const params = new URLSearchParams({
        offset: '0',
        limit: '100'
    });
    const normalizedSearch = search.trim();

    if (normalizedSearch) {
        params.append(props.searchTaxId ? 'where[search]' : 'where[search_without_tax_id]', normalizedSearch);
    }

    return `companies?${params.toString()}`;
}

function mergeCompany(company) {
    if (!company) return;

    companies.value = [company, ...companies.value.filter((item) => Number(item.id) !== Number(company.id))];
}

async function loadCompanyById(id) {
    if (!id) return;

    try {
        const resp = await API.get(`companies/${id}`);
        if (resp.data) mergeCompany(resp.data);
        else if (props.selectedName) mergeCompany({ id, name: props.selectedName });
    } catch (_error) {
        if (props.selectedName) mergeCompany({ id, name: props.selectedName });
    }
}

async function loadCompanies(search = '') {
    loading.value = true;

    try {
        const resp = await API.get(buildCompanyUrl(search));
        companies.value = resp.data || [];

        if (modelValue.value && !companies.value.some((company) => Number(company.id) === Number(modelValue.value))) {
            await loadCompanyById(modelValue.value);
        }
    } finally {
        loading.value = false;
    }
}

function handleFilter(event) {
    if (searchTimer) clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        loadCompanies(event.value || '');
    }, 250);
}

watch(modelValue, () => {
    emit('updateValue', modelValue.value);
});

watch(
    () => props.value,
    (newValue) => {
        if (newValue !== modelValue.value) modelValue.value = newValue;
        if (newValue && !selectedCompany.value) loadCompanyById(newValue);
    }
);

onMounted(() => {
    loadCompanies();
});
</script>

<template>
    <div class="company-select-field flex w-full flex-col gap-2">
        <div v-if="label" class="company-select-label-row">
            <label :for="label" class="text-sm font-medium text-surface-700 dark:text-surface-200">
                {{ label }}
            </label>
            <i
                v-if="isMandatory"
                class="pi pi-info-circle company-select-required-marker"
                v-tooltip.right="{
                    value: tooltipText || t('general.is_mandatory'),
                    escape: true,
                    class: 'wide-tooltip'
                }"
            ></i>
        </div>
        <Select
            :id="label"
            v-model="modelValue"
            :options="companyOptions"
            option-label="displayLabel"
            option-value="id"
            :placeholder="placeholder"
            :show-clear="showClear"
            :loading="loading"
            :disabled="isDisabled"
            :filter-fields="searchTaxId ? ['displayLabel', 'name', 'tax_id', 'legacy_code'] : ['displayLabel', 'name', 'legacy_code']"
            filter
            filter-placeholder="Buscar cliente"
            empty-message="No hay opciones"
            fluid
            class="company-select"
            @filter="handleFilter"
        >
            <template #value="slotProps">
                <div v-if="selectedCompany" class="company-select-option">
                    <span class="company-select-title">{{ selectedCompany.displayLabel }}</span>
                    <small v-if="showTaxId" class="company-select-rut">{{ selectedCompany.rutLabel }}</small>
                </div>
                <span v-else class="text-surface-500">{{ slotProps.placeholder }}</span>
            </template>
            <template #option="slotProps">
                <div class="company-select-option">
                    <span class="company-select-title">{{ slotProps.option.displayLabel }}</span>
                    <small v-if="showTaxId" class="company-select-rut">{{ slotProps.option.rutLabel }}</small>
                </div>
            </template>
        </Select>
    </div>
</template>

<style scoped>
.company-select-field {
    position: relative;
}

.company-select-label-row {
    align-items: center;
    display: flex;
    justify-content: space-between;
    min-height: 1.25rem;
}

.company-select-required-marker {
    color: var(--brand-subheading);
    flex: 0 0 auto;
    font-size: 0.78rem;
    line-height: 1;
    margin-right: 0.35rem;
}

.company-select-option {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 0.15rem;
    line-height: 1.2;
}

.company-select-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.company-select-rut {
    color: var(--p-surface-500);
}

:deep(.company-select .p-select-label) {
    align-items: flex-start;
    min-height: 2.75rem;
}
</style>
