<script setup>
import AllocationProgressBar from '@/components/admin/AllocationProgressBar.vue';
import AdminPaginator from '@/components/list/AdminPaginator.vue';
import CompanySelect from '@/components/admin/CompanySelect.vue';
import MovementAllocationDetailDialog from '@/components/admin/MovementAllocationDetailDialog.vue';
import MovementTypeArrow from '@/components/admin/MovementTypeArrow.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive, ref, watch } from 'vue';

const toast = useToast();
const MOVEMENT_PAGE_SIZE = 10;
const CREDIT_PAGE_SIZE = 10;
const typeOptions = [
    { label: 'Todos', value: null },
    { label: 'Debe', value: 'D' },
    { label: 'Haber', value: 'H' }
];
const creditSections = [
    { key: 'on_account', title: 'Haberes con monto a cuenta', empty: 'No hay haberes con monto a cuenta.' },
    { key: 'applied', title: 'Haberes completos', empty: 'Todavía no hay haberes aplicados al 100 %.' }
];

function montevideoDate() {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Montevideo', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return values.year + '-' + values.month + '-' + values.day;
}

function defaultRange() {
    const today = montevideoDate();
    const from = new Date(today + 'T00:00:00Z');
    from.setUTCDate(from.getUTCDate() - 14);
    return { from: from.toISOString().slice(0, 10), to: today };
}

const initialRange = defaultRange();
const filters = reactive({ from: initialRange.from, to: initialRange.to, type: null, companyId: null });
const appliedFilters = reactive({ ...filters });
const filterDialogVisible = ref(false);
const filterError = ref('');
const recent = reactive({ items: [], count: 0, offset: 0, loading: false, error: '' });
const balances = reactive({ debt: [], credit: [], loading: false, error: '' });
const credits = reactive({
    on_account: { items: [], count: 0, offset: 0, loading: false, error: '' },
    applied: { items: [], count: 0, offset: 0, loading: false, error: '' }
});
const currencies = ref([]);
const currenciesLoading = ref(false);
const currencyError = ref('');
const selectedCurrencyId = ref(null);
const currencyFilterDialogVisible = ref(false);
const currencyFilterDraft = ref(null);
const details = ref([]);
let detailSequence = 0;
let recentRequest = 0;
let balancesRequest = 0;
const creditRequests = { on_account: 0, applied: 0 };

const selectedCurrency = computed(() => currencies.value.find((currency) => currency.id === selectedCurrencyId.value) || null);
const activeFilterCount = computed(() => {
    const range = defaultRange();
    return Number(appliedFilters.from !== range.from || appliedFilters.to !== range.to)
        + Number(Boolean(appliedFilters.type)) + Number(Boolean(appliedFilters.companyId));
});
const filterButtonLabel = computed(() => activeFilterCount.value ? `Filtrar (${activeFilterCount.value})` : 'Filtrar');

function unwrap(response) {
    if (response?.error) throw new Error(response.message || 'No se pudieron cargar los datos');
    return response;
}

function money(amount, symbol) {
    return (symbol || '$') + ' ' + Number(amount || 0).toLocaleString('es-UY', {
        minimumFractionDigits: 2, maximumFractionDigits: 2
    });
}

function creditProgressPercent(item) {
    const total = Number(item.amount || 0);
    if (total <= 0) return 0;

    return Math.min(100, Math.max(0, (Number(item.appliedAmount || 0) / total) * 100));
}

function creditProgressLabel(item) {
    return `${money(item.appliedAmount, item.currency_symbol)} de ${money(item.amount, item.currency_symbol)}`;
}

function creditProgressMeterLabel(item) {
    return `Aplicado ${creditProgressLabel(item)}. A cuenta ${money(item.onAccountAmount, item.currency_symbol)}.`;
}

function truncatedDescription(value) {
    const description = String(value || '').trim();
    if (!description) return '';

    return description.length > 25 ? `${description.slice(0, 25)}...` : description;
}

function companyLabel(item) {
    const code = item.companyCode ?? item.company_legacy_code ?? item.companyId ?? item.empresa_id;
    const name = item.companyName ?? item.company_name ?? 'Sin nombre';
    return code + ' - ' + name;
}

function companyId(item) {
    return item.companyId ?? item.company_id ?? item.empresa_id;
}

function truncatedCompanyLabel(item) {
    const code = item.companyCode ?? item.company_legacy_code ?? item.companyId ?? item.empresa_id;
    const name = item.companyName ?? item.company_name ?? 'Sin nombre';
    const shortName = name.length > 30 ? `${name.slice(0, 30)}...` : name;

    return `${code} - ${shortName}`;
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(String(value).slice(0, 10) + 'T00:00:00');
    return date.toLocaleDateString('es-UY');
}

function formatCreatedAt(value) {
    if (!value) return '—';
    return new Date(value).toLocaleString('es-UY', {
        timeZone: 'America/Montevideo', day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function isDollarCurrency(currency) {
    const symbol = String(currency.symbol || '').toLowerCase();
    const name = String(currency.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return ['u$s', 'us$', 'usd', 'us'].includes(symbol) || name.includes('dolar') || name.includes('dollar');
}

async function loadCurrencies() {
    currenciesLoading.value = true;
    currencyError.value = '';
    try {
        const currencyResponse = await API.get('currencies?offset=0&limit=100');
        currencies.value = unwrap(currencyResponse).data || [];
        const dollars = currencies.value.find(isDollarCurrency);
        selectedCurrencyId.value = Number(dollars?.id ?? currencies.value[0]?.id) || null;
    } catch (_error) {
        currencyError.value = 'No se pudieron cargar las monedas. Reintentar.';
    } finally {
        currenciesLoading.value = false;
    }
}

async function loadRecent() {
    const request = ++recentRequest;
    recent.loading = true;
    recent.error = '';
    try {
        const params = new URLSearchParams({
            created_from: appliedFilters.from, created_to: appliedFilters.to,
            offset: String(recent.offset), limit: String(MOVEMENT_PAGE_SIZE)
        });
        if (appliedFilters.type) params.set('type', appliedFilters.type);
        if (appliedFilters.companyId) params.set('company_id', String(appliedFilters.companyId));
        const response = unwrap(await API.get('dashboard/movements?' + params.toString()));
        if (request !== recentRequest) return;
        recent.items = response.data || [];
        recent.count = response.countItems || 0;
    } catch (_error) {
        if (request === recentRequest) recent.error = 'No se pudieron cargar los movimientos. Reintentar.';
    } finally {
        if (request === recentRequest) recent.loading = false;
    }
}

function openFilterDialog() {
    Object.assign(filters, appliedFilters);
    filterError.value = '';
    filterDialogVisible.value = true;
}

function cancelFilters() {
    Object.assign(filters, appliedFilters);
    filterError.value = '';
    filterDialogVisible.value = false;
}

function applyFilters() {
    if (!filters.from || !filters.to || filters.from > filters.to) {
        filterError.value = 'Elegí un rango de fechas válido.';
        return;
    }
    Object.assign(appliedFilters, filters);
    filterError.value = '';
    filterDialogVisible.value = false;
    recent.offset = 0;
    loadRecent();
}

function resetFilters() {
    const range = defaultRange();
    Object.assign(filters, { from: range.from, to: range.to, type: null, companyId: null });
    applyFilters();
}

function openCurrencyFilter() {
    currencyFilterDraft.value = selectedCurrencyId.value;
    currencyFilterDialogVisible.value = true;
}

function clearCurrencyFilter() {
    selectedCurrencyId.value = Number(currencies.value.find(isDollarCurrency)?.id ?? currencies.value[0]?.id) || null;
    currencyFilterDialogVisible.value = false;
}

function applyCurrencyFilter() {
    selectedCurrencyId.value = currencyFilterDraft.value;
    currencyFilterDialogVisible.value = false;
}

function changeRecentPage(offset) {
    recent.offset = offset;
    loadRecent();
}

async function loadBalances() {
    if (!selectedCurrencyId.value) return;
    const request = ++balancesRequest;
    balances.loading = true;
    balances.error = '';
    try {
        const params = new URLSearchParams({ currency_id: String(selectedCurrencyId.value) });
        const response = unwrap(await API.get('dashboard/balances?' + params.toString()));
        if (request !== balancesRequest) return;
        balances.debt = response.data?.debt || [];
        balances.credit = response.data?.credit || [];
    } catch (_error) {
        if (request === balancesRequest) balances.error = 'No se pudieron cargar los saldos. Reintentar.';
    } finally {
        if (request === balancesRequest) balances.loading = false;
    }
}

async function loadCredits(status) {
    const panel = credits[status];
    const request = ++creditRequests[status];
    panel.loading = true;
    panel.error = '';
    try {
        const params = new URLSearchParams({
            status, offset: String(panel.offset), limit: String(CREDIT_PAGE_SIZE)
        });
        const response = unwrap(await API.get('dashboard/credits?' + params.toString()));
        if (request !== creditRequests[status]) return;
        panel.items = response.data || [];
        panel.count = response.countItems || 0;
    } catch (_error) {
        if (request === creditRequests[status]) panel.error = 'No se pudieron cargar los haberes. Reintentar.';
    } finally {
        if (request === creditRequests[status]) panel.loading = false;
    }
}

function changeCreditPage(status, offset) {
    credits[status].offset = offset;
    loadCredits(status);
}

function updateDetail(key, patch) {
    details.value = details.value.map((detail) => detail.key === key ? { ...detail, ...patch } : detail);
}

function closeDetail(key) {
    details.value = details.value.filter((detail) => detail.key !== key);
}

async function openDetail(item) {
    if (!item?.id) return;
    const key = ++detailSequence;
    details.value = [...details.value, { key, movement: item, allocations: [], loading: true }];
    try {
        const [movementResponse, allocationResponse] = await Promise.all([
            API.get('movements/' + item.id),
            API.get('movements/' + item.id + '/allocations?history=all')
        ]);
        updateDetail(key, {
            movement: unwrap(movementResponse).data,
            allocations: unwrap(allocationResponse).data || [],
            loading: false
        });
    } catch (_error) {
        closeDetail(key);
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudo abrir el detalle del movimiento', life: 3000 });
    }
}

watch(selectedCurrencyId, (currencyId) => { if (currencyId) loadBalances(); });
onMounted(() => {
    loadRecent();
    loadCredits('on_account');
    loadCredits('applied');
    loadCurrencies();
});
</script>

<template>
    <main class="home-dashboard">
        <AppPageHeader title="Inicio" description="Movimientos recientes, saldos por cliente y haberes." />

        <section class="home-panel home-recent" aria-labelledby="recent-title">
            <div class="panel-heading">
                <div>
                    <h2 id="recent-title">Movimientos recientes</h2>
                    <p>Registros creados en este sistema</p>
                </div>
                <Button :label="filterButtonLabel" icon="pi pi-filter" severity="secondary" outlined @click="openFilterDialog" />
            </div>
            <div v-if="recent.loading" class="panel-message">Cargando movimientos…</div>
            <div v-else-if="recent.error" class="panel-message error-state">
                {{ recent.error }} <Button label="Reintentar" text @click="loadRecent" />
            </div>
            <div v-else-if="!recent.items.length" class="panel-message">No hay movimientos nuevos para este período y filtros.</div>
            <div v-else class="table-scroll recent-table-scroll">
                <table class="home-table recent-table">
                    <thead><tr>
                        <th>N.º mov.</th><th>Cliente</th><th>Fecha valor</th><th>Movimiento</th><th>Saldo</th><th>Creado por</th><th>Creado el</th>
                    </tr></thead>
                    <tbody>
                        <tr v-for="item in recent.items" :key="item.id">
                            <td>
                                <button type="button" class="table-text-link movement-number-link" :aria-label="'Ver detalle del movimiento ' + item.id" @click="openDetail(item)">#{{ item.id }}</button>
                            </td>
                            <td class="company-cell">
                                <RouterLink
                                    class="table-text-link"
                                    :to="{ path: '/estados-cuenta', query: { company_id: companyId(item) } }"
                                    :title="companyLabel(item)"
                                    :aria-label="'Ver estado de cuenta de ' + companyLabel(item)"
                                >
                                    {{ truncatedCompanyLabel(item) }}
                                </RouterLink>
                            </td>
                            <td>
                                {{ formatDate(item.valueDate || item.date) }}
                                <small v-if="!item.valueDate" class="date-note">Fecha contable</small>
                            </td>
                            <td>
                                <div class="movement-amount">
                                    <MovementTypeArrow :type="item.type" size="xs" outlined />
                                    <span class="amount-cell">{{ money(item.amount, item.currency.symbol) }}</span>
                                </div>
                            </td>
                            <td class="amount-cell">{{ money(item.balanceAfter, item.currency.symbol) }}</td>
                            <td>{{ item.createdByName || '—' }}</td>
                            <td>{{ formatCreatedAt(item.createdAt) }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <AdminPaginator v-if="!recent.loading && !recent.error && recent.count > MOVEMENT_PAGE_SIZE"
                :pageSize="MOVEMENT_PAGE_SIZE" :offset="recent.offset" :countItems="recent.count"
                :countItemsOnPage="recent.items.length" :action="changeRecentPage" />
        </section>

        <Splitter class="home-splitter" :gutterSize="8">
            <SplitterPanel v-for="section in creditSections" :key="section.key" :size="50" :minSize="15" class="home-splitter-panel">
                <section class="home-panel" :aria-label="section.title">
                    <div class="panel-heading">
                        <div>
                            <h2>{{ section.title }}</h2>
                            <p v-if="section.key === 'on_account'">Sin aplicar o aplicados parcialmente en este sistema</p>
                            <p v-else>Aplicados al 100 % en este sistema</p>
                        </div>
                    </div>
                    <div v-if="credits[section.key].loading" class="panel-message">Cargando haberes…</div>
                    <div v-else-if="credits[section.key].error" class="panel-message error-state">
                        {{ credits[section.key].error }} <Button label="Reintentar" text @click="loadCredits(section.key)" />
                    </div>
                    <div v-else-if="!credits[section.key].items.length" class="panel-message">{{ section.empty }}</div>
                    <div v-else class="table-scroll">
                        <table class="home-table credit-table">
                            <thead><tr><th>N.º mov.</th><th>Concepto</th><th>Aplicación</th></tr></thead>
                            <tbody>
                                <tr v-for="item in credits[section.key].items" :key="item.id">
                                    <td>
                                        <button type="button" class="table-text-link movement-number-link" :aria-label="'Ver detalle del movimiento ' + item.id" @click="openDetail(item)">#{{ item.id }}</button>
                                        <span v-if="item.sourceSystem === 'legacy'" class="origin-label">Migrado</span>
                                    </td>
                                    <td class="credit-concept-cell">
                                        <strong>{{ item.concept_name || 'Sin concepto' }}</strong>
                                        <small v-if="item.description?.trim()" :title="item.description.trim()">{{ truncatedDescription(item.description) }}</small>
                                    </td>
                                    <td class="credit-progress-cell">
                                        <div class="credit-progress">
                                            <div class="credit-progress-meta">
                                                <span>{{ creditProgressLabel(item) }}</span>
                                                <strong>{{ money(item.onAccountAmount, item.currency_symbol) }}</strong>
                                            </div>
                                            <AllocationProgressBar :percent="creditProgressPercent(item)" :label="creditProgressMeterLabel(item)" />
                                        </div>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <AdminPaginator v-if="!credits[section.key].loading && !credits[section.key].error && credits[section.key].count > CREDIT_PAGE_SIZE"
                        :pageSize="CREDIT_PAGE_SIZE" :offset="credits[section.key].offset" :countItems="credits[section.key].count"
                        :countItemsOnPage="credits[section.key].items.length" :action="(offset) => changeCreditPage(section.key, offset)" />
                </section>
            </SplitterPanel>
        </Splitter>

        <div class="ranking-toolbar">
            <div>
                <h2>Saldos por cliente</h2>
                <p>Saldo neto actual, incluidos los movimientos migrados · {{ selectedCurrency?.name || 'Sin moneda' }}</p>
            </div>
            <Button label="Filtrar" icon="pi pi-filter" severity="secondary" outlined :disabled="!currencies.length" @click="openCurrencyFilter" />
        </div>
        <div v-if="currencyError" class="panel-message error-state">{{ currencyError }} <Button label="Reintentar" text @click="loadCurrencies" /></div>
        <Splitter class="home-splitter" :gutterSize="8">
            <SplitterPanel v-for="ranking in [{ key: 'debt', title: 'Clientes con más deuda', empty: 'No hay clientes con saldo deudor en esta moneda.' }, { key: 'credit', title: 'Clientes con más saldo a favor', empty: 'No hay clientes con saldo a favor en esta moneda.' }]"
                :key="ranking.key" :size="50" :minSize="15" class="home-splitter-panel">
                <section class="home-panel" :aria-label="ranking.title">
                    <div class="panel-heading"><h2>{{ ranking.title }}</h2><span class="panel-caption">Top 10</span></div>
                    <div v-if="balances.loading" class="panel-message">Cargando saldos…</div>
                    <div v-else-if="balances.error" class="panel-message error-state">
                        {{ balances.error }} <Button label="Reintentar" text @click="loadBalances" />
                    </div>
                    <div v-else-if="currenciesLoading" class="panel-message">Cargando monedas…</div>
                    <div v-else-if="!selectedCurrencyId" class="panel-message">Seleccioná una moneda.</div>
                    <div v-else-if="!balances[ranking.key].length" class="panel-message">{{ ranking.empty }}</div>
                    <div v-else class="table-scroll">
                        <table class="home-table ranking-table">
                            <thead><tr><th>Cliente</th><th>Saldo</th></tr></thead>
                            <tbody>
                                <tr v-for="company in balances[ranking.key]" :key="company.companyId">
                                    <td class="company-cell">
                                        <RouterLink
                                            class="table-text-link"
                                            :to="{ path: '/estados-cuenta', query: { company_id: company.companyId } }"
                                            :title="companyLabel(company)"
                                            :aria-label="'Ver estado de cuenta de ' + companyLabel(company)"
                                        >
                                            {{ truncatedCompanyLabel(company) }}
                                        </RouterLink>
                                    </td>
                                    <td class="amount-cell">
                                        {{ money(Math.abs(company.balance), selectedCurrency?.symbol) }}
                                        <small v-if="ranking.key === 'credit'" class="date-note">A favor</small>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </SplitterPanel>
        </Splitter>

        <Dialog :visible="filterDialogVisible" header="Filtrar movimientos recientes" modal :closable="false" class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '640px' }">
            <div class="home-filter-grid">
                <div class="home-filter-field">
                    <label for="home-created-from">Creado desde</label>
                    <input id="home-created-from" v-model="filters.from" type="date" :max="filters.to || undefined" />
                </div>
                <div class="home-filter-field">
                    <label for="home-created-to">Creado hasta</label>
                    <input id="home-created-to" v-model="filters.to" type="date" :min="filters.from || undefined" />
                </div>
                <div class="home-filter-field">
                    <label for="home-type">Tipo</label>
                    <Select id="home-type" v-model="filters.type" :options="typeOptions" optionLabel="label" optionValue="value" fluid />
                </div>
                <div class="home-filter-company">
                    <CompanySelect :value="filters.companyId" label="Cliente" placeholder="Todos los clientes" :showTaxId="false" @updateValue="filters.companyId = $event" />
                </div>
            </div>
            <p v-if="filterError" class="filter-error" role="alert">{{ filterError }}</p>
            <template #footer>
                <div class="home-filter-footer">
                    <Button label="Limpiar filtros" icon="pi pi-filter-slash" severity="secondary" text @click="resetFilters" />
                    <div class="home-filter-actions">
                        <Button label="Cancelar" icon="pi pi-times" text @click="cancelFilters" />
                        <Button label="Filtrar" icon="pi pi-filter" @click="applyFilters" />
                    </div>
                </div>
            </template>
        </Dialog>

        <Dialog :visible="currencyFilterDialogVisible" header="Filtrar saldos por cliente" modal :closable="false" class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '480px' }">
            <div class="flex flex-col gap-2">
                <label for="home-currency-filter">Moneda</label>
                <Select id="home-currency-filter" v-model="currencyFilterDraft" :options="currencies" optionLabel="name" optionValue="id" fluid />
            </div>
            <template #footer>
                <Button label="Limpiar filtros" icon="pi pi-filter-slash" severity="secondary" text @click="clearCurrencyFilter" />
                <Button label="Cancelar" icon="pi pi-times" text @click="currencyFilterDialogVisible = false" />
                <Button label="Filtrar" icon="pi pi-filter" @click="applyCurrencyFilter" />
            </template>
        </Dialog>

        <MovementAllocationDetailDialog v-for="detail in details" :key="detail.key" :visible="true"
            :movement="detail.movement" :allocations="detail.allocations" :loading="detail.loading" :showEdit="false"
            @closed="closeDetail(detail.key)" @view-movement="openDetail" />
    </main>
</template>

<style scoped>
.home-dashboard { display: flex; flex-direction: column; gap: 1.5rem; max-width: 100%; }
.ranking-toolbar p, .panel-heading p { margin: .3rem 0 0; color: var(--p-text-muted-color); }
.home-panel { min-width: 0; padding: 1.25rem; border: 1px solid var(--p-content-border-color); border-radius: 14px; background: var(--p-content-background); }
.panel-heading, .ranking-toolbar { display: flex; align-items: end; justify-content: space-between; gap: 1rem; }
.panel-heading { margin-bottom: 1rem; }
.panel-heading h2, .ranking-toolbar h2 { margin: 0; font-size: 1.15rem; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: var(--p-text-color); }
.ranking-toolbar { margin-top: .4rem; }
.panel-caption { color: var(--p-text-muted-color); font-size: .85rem; white-space: nowrap; }
.home-splitter { width: 100%; min-width: 0; border: 0; background: transparent; }
.home-splitter-panel { min-width: 0; overflow: hidden; }
.home-splitter-panel .home-panel { height: 100%; }
.home-splitter :deep(.p-splitter-gutter) { background: transparent; }
.home-splitter :deep(.p-splitter-gutter-handle) { width: 4px; height: 3rem; border-radius: 4px; background: var(--p-content-border-color); }
.home-splitter :deep(.p-splitter-gutter-handle:focus-visible) { outline: 2px solid var(--brand-focus); outline-offset: 2px; }
.home-filter-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
.home-filter-field { display: flex; flex-direction: column; gap: .5rem; min-width: 0; }
.home-filter-field label { color: var(--p-text-color); font-size: .875rem; font-weight: 600; }
.home-filter-field input { width: 100%; min-height: 2.75rem; padding: .5rem .65rem; border: 1px solid var(--p-form-field-border-color); border-radius: 6px; color: var(--p-text-color); background: var(--p-form-field-background); }
.home-filter-company { min-width: 0; }
.home-filter-footer, .home-filter-actions { display: flex; align-items: center; gap: .5rem; }
.home-filter-footer { justify-content: space-between; width: 100%; }
.filter-error { margin: 1rem 0 0; color: var(--p-red-600); font-size: .875rem; }
.table-scroll { overflow-x: auto; }
.recent-table-scroll { max-height: 30rem; overflow-y: auto; }
.recent-table-scroll .home-table thead { position: sticky; top: 0; z-index: 1; background: var(--p-content-background); }
.home-table { width: 100%; border-collapse: collapse; text-align: left; font-size: .875rem; }
.home-table th { padding: .7rem .65rem; border-bottom: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: .78rem; font-weight: 650; white-space: nowrap; }
.home-table td { padding: .8rem .65rem; border-bottom: 1px solid var(--p-content-border-color); color: var(--p-text-color); vertical-align: middle; }
.home-table tbody tr:last-child td { border-bottom: 0; }
.home-table tbody tr:hover { background: var(--p-content-hover-background); }
.company-cell { min-width: 11rem; font-weight: 600; }
.credit-concept-cell { min-width: 14rem; }
.credit-concept-cell strong { font-weight: 700; }
.credit-concept-cell small { margin-left: .35rem; color: var(--p-text-muted-color); font-size: .75rem; font-weight: 400; }
.amount-cell { white-space: nowrap; font-variant-numeric: tabular-nums; }
.credit-progress-cell { min-width: 20rem; width: 42%; }
.credit-progress { display: flex; flex-direction: column; gap: .45rem; min-width: 0; }
.credit-progress-meta { display: flex; align-items: baseline; justify-content: space-between; gap: .75rem; color: var(--p-text-muted-color); font-family: var(--app-font-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
.credit-progress-meta strong { color: var(--p-text-color); font-size: .95rem; }
.movement-amount { display: inline-flex; align-items: center; gap: .4rem; white-space: nowrap; }
.date-note { display: block; margin-top: .2rem; color: var(--p-text-muted-color); font-size: .72rem; }
.origin-label { display: block; width: fit-content; margin-top: .25rem; padding: .1rem .4rem; border-radius: 4px; color: var(--p-text-muted-color); background: var(--p-surface-100); font-size: .7rem; }
.table-text-link { appearance: none; border: 0; padding: 0; color: var(--brand-subheading); background: transparent; cursor: pointer; font: inherit; font-weight: 600; text-align: left; text-decoration: none; }
.table-text-link:hover { text-decoration: underline; }
.table-text-link:focus-visible { border-radius: 2px; outline: 2px solid var(--brand-focus); outline-offset: 2px; }
.movement-number-link { white-space: nowrap; }
.home-filter-field input:focus-visible { outline: 2px solid var(--brand-focus); outline-offset: 2px; }
.panel-message { padding: 2.5rem 1rem; color: var(--p-text-muted-color); text-align: center; }
.error-state { color: var(--p-red-600); }
@media (max-width: 980px) { .home-splitter { flex-direction: column; gap: 1rem; } .home-splitter-panel { flex-basis: auto !important; width: 100%; } .home-splitter :deep(.p-splitter-gutter) { display: none; } }
@media (max-width: 760px) { .ranking-toolbar { align-items: stretch; flex-direction: column; } }
@media (max-width: 640px) { .home-panel { padding: 1rem; } .home-filter-grid { grid-template-columns: 1fr; } .home-filter-footer { align-items: stretch; flex-direction: column; } .home-filter-actions { justify-content: flex-end; width: 100%; } }
</style>
