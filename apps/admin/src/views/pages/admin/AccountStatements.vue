<script setup>
import AllocationProgressBar from '@/components/admin/AllocationProgressBar.vue';
import CompanySelect from '@/components/admin/CompanySelect.vue';
import MovementDialog from '@/components/admin/MovementDialog.vue';
import MovementTypeArrow from '@/components/admin/MovementTypeArrow.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const toast = useToast();
const route = useRoute();
const router = useRouter();
const BALANCE_CHART_WINDOW_SIZE = 60;

const selectedCompanyId = ref(null);
const statement = ref(null);
const loadingStatement = ref(false);
const exportingBalances = ref(false);
const exportingMovements = ref(false);
const applyingFilters = ref(false);
const filterDialogVisible = ref(false);
const movementDialogVisible = ref(false);
const movementDetailStack = ref([]);
const movementTable = ref(null);
const companyHeading = ref(null);
const headingHasScrolledAway = ref(false);
const balanceBreakdownScroll = ref(null);
const balanceBreakdownHasScroll = ref(false);
const balanceBreakdownCanScrollDown = ref(false);
let balanceBreakdownResizeObserver = null;
let companyHeadingObserver = null;
const balanceChartWindowStart = ref(0);
let movementDetailSequence = 0;
const movementDialogItem = ref(null);
const filters = reactive({
    dateFrom: null,
    dateTo: null
});
const filterDraft = reactive({
    companyId: null,
    dateFrom: null,
    dateTo: null,
    search: '',
    type: null,
    allocationStatus: null,
    currencyId: null
});
const movementTableFilters = reactive({
    search: '',
    type: null,
    allocationStatus: null,
    currencyId: null
});

const movementTypeFilterOptions = [
    { label: 'Debe', value: 'D' },
    { label: 'Haber', value: 'H' }
];
const movementStatusFilterOptions = [
    { label: 'Pendiente', value: 'open' },
    { label: 'Parcial', value: 'partial' },
    { label: 'Saldado', value: 'settled' },
    { label: 'A cuenta', value: 'on_account' },
    { label: 'Aplicado', value: 'applied' }
];

const selectedCompany = computed(() => statement.value?.company || null);
const selectedCompanyTitle = computed(() => {
    if (!selectedCompany.value) return 'Estados de cuenta';

    return `${selectedCompany.value.legacy_code ?? selectedCompany.value.id} - ${selectedCompany.value.name}`;
});
const hasStatement = computed(() => Boolean(statement.value && selectedCompanyId.value));
const currentBalances = computed(() => statement.value?.currentBalances || []);
const balanceBreakdown = computed(() => statement.value?.balanceBreakdown || []);
const hasCurrentBalanceMovements = computed(() => balanceBreakdown.value.some((item) => item.currentMovements.length));
const movements = computed(() => statement.value?.movements || []);
const tableMovements = computed(() =>
    movements.value.map((movement) => ({
        ...movement,
        debitAmount: movement.type === 'D' ? Number(movement.amount || 0) : null,
        creditAmount: movement.type === 'H' ? Number(movement.amount || 0) : null
    }))
);
const movementCurrencyFilterOptions = computed(() => {
    const currenciesById = new Map();

    movements.value.forEach((movement) => {
        const currency = movement.currency;

        if (!currency?.id || currenciesById.has(currency.id)) return;

        currenciesById.set(currency.id, {
            label: `${currency.symbol || ''} ${currency.name || 'Moneda'}`.trim(),
            value: currency.id
        });
    });

    return Array.from(currenciesById.values()).sort((left, right) => left.label.localeCompare(right.label));
});
const visibleMovements = computed(() => tableMovements.value.filter(movementMatchesFilters));
const hasMovementTableFilters = computed(() => Boolean(movementTableFilters.search || movementTableFilters.type || movementTableFilters.allocationStatus || movementTableFilters.currencyId));
const movementTableResultLabel = computed(() => {
    const total = movements.value.length;
    const visible = visibleMovements.value.length;

    if (hasMovementTableFilters.value) return `${visible} de ${total} movimientos`;

    return `${total} movimientos`;
});
const movementTableEmptyMessage = computed(() => (hasMovementTableFilters.value ? 'Sin movimientos con esos filtros' : 'Sin movimientos para mostrar'));
const hasDateFilters = computed(() => Boolean(filters.dateFrom || filters.dateTo));
const filterLabel = computed(() => {
    if (!hasDateFilters.value) return 'Sin filtro de fechas';

    const from = filters.dateFrom ? formatDate(dateToPayload(filters.dateFrom)) : 'inicio';
    const to = filters.dateTo ? formatDate(dateToPayload(filters.dateTo)) : 'hoy';

    return `${from} a ${to}`;
});
const balanceChartPoints = computed(() => {
    const pointByCurrencyDate = new Map();
    const currenciesById = new Map();

    movements.value.forEach((movement) => {
        const date = movement.valueDate || movement.date;
        const balance = Number(movement.balanceAfter);
        const currency = movement.currency;

        if (!date || !currency?.id || Number.isNaN(balance)) return;

        currenciesById.set(currency.id, currency);
        pointByCurrencyDate.set(`${currency.id}:${date}`, {
            date,
            currencyId: currency.id,
            balance
        });
    });

    const dates = Array.from(new Set(Array.from(pointByCurrencyDate.values()).map((point) => point.date))).sort((left, right) => left.localeCompare(right));
    const currencies = Array.from(currenciesById.values()).sort((left, right) => Number(left.id) - Number(right.id));

    return {
        currencies,
        dates,
        pointByCurrencyDate
    };
});
const hasBalanceChart = computed(() => balanceChartPoints.value.dates.length > 0);
const visibleBalanceChartDates = computed(() => balanceChartPoints.value.dates.slice(balanceChartWindowStart.value, balanceChartWindowStart.value + BALANCE_CHART_WINDOW_SIZE));
const maxBalanceChartWindowStart = computed(() => Math.max(0, balanceChartPoints.value.dates.length - BALANCE_CHART_WINDOW_SIZE));
const hasBalanceChartWindowControls = computed(() => balanceChartPoints.value.dates.length > BALANCE_CHART_WINDOW_SIZE);
const canMoveBalanceChartBackward = computed(() => balanceChartWindowStart.value > 0);
const canMoveBalanceChartForward = computed(() => balanceChartWindowStart.value < maxBalanceChartWindowStart.value);
const balanceChartWindowProgress = computed(() => {
    const maxStart = maxBalanceChartWindowStart.value;

    if (maxStart <= 0) return 1;

    return balanceChartWindowStart.value / maxStart;
});
const balanceChartRangeLabel = computed(() => {
    const visibleDates = visibleBalanceChartDates.value;

    if (!visibleDates.length) return '';

    const firstDate = visibleDates[0];
    const lastDate = visibleDates[visibleDates.length - 1];
    const totalDates = balanceChartPoints.value.dates.length;

    if (!hasBalanceChartWindowControls.value) return `${formatDate(firstDate)} a ${formatDate(lastDate)}`;

    return `${formatDate(firstDate)} a ${formatDate(lastDate)} · ${visibleDates.length} de ${totalDates} días`;
});
const balanceChartData = computed(() => {
    const palette = [
        { border: cssVar('--p-primary-500', '#27664b'), background: 'rgba(39, 102, 75, 0.12)' },
        { border: cssVar('--p-primary-400', '#62b98a'), background: 'rgba(98, 185, 138, 0.12)' },
        { border: cssVar('--p-primary-800', '#194632'), background: 'rgba(25, 70, 50, 0.12)' },
        { border: cssVar('--p-surface-500', '#708d7d'), background: 'rgba(112, 141, 125, 0.12)' }
    ];

    return {
        labels: visibleBalanceChartDates.value,
        datasets: balanceChartPoints.value.currencies.map((currency, index) => {
            const color = palette[index % palette.length];

            return {
                label: `Saldo ${currency.symbol || currency.name}`,
                data: visibleBalanceChartDates.value.map((date) => balanceChartPoints.value.pointByCurrencyDate.get(`${currency.id}:${date}`)?.balance ?? null),
                fill: index === 0,
                tension: 0.35,
                spanGaps: true,
                borderColor: color.border,
                backgroundColor: color.background,
                pointBackgroundColor: color.border,
                pointBorderColor: color.border,
                pointHoverRadius: 5,
                pointRadius: 3
            };
        })
    };
});
const balanceChartOptions = computed(() => {
    const textColor = cssVar('--p-text-color', '#243a31');
    const textColorSecondary = cssVar('--p-text-muted-color', '#456455');
    const surfaceBorder = cssVar('--p-content-border-color', '#cdded3');
    const moneyFont = cssVar('--app-font-mono', 'Nunito Sans, sans-serif');

    return {
        maintainAspectRatio: false,
        interaction: {
            intersect: false,
            mode: 'index'
        },
        plugins: {
            legend: {
                align: 'end',
                labels: {
                    boxHeight: 8,
                    boxWidth: 18,
                    color: textColor,
                    usePointStyle: true
                }
            },
            tooltip: {
                bodyFont: { family: moneyFont },
                callbacks: {
                    title: (items) => formatDate(items?.[0]?.label),
                    label: (context) => {
                        const currency = balanceChartPoints.value.currencies[context.datasetIndex];
                        return `${context.dataset.label}: ${money(context.parsed.y, currency)}`;
                    }
                }
            }
        },
        scales: {
            x: {
                ticks: {
                    color: textColorSecondary,
                    maxRotation: 0,
                    callback: (_value, index) => formatDate(balanceChartData.value.labels[index])
                },
                grid: {
                    color: surfaceBorder
                }
            },
            y: {
                ticks: {
                    color: textColorSecondary,
                    font: { family: moneyFont },
                    callback: (value) => Number(value).toLocaleString('es-UY')
                },
                grid: {
                    color: surfaceBorder
                }
            }
        }
    };
});

watch(
    () => balanceChartPoints.value.dates.length,
    (dateCount) => {
        balanceChartWindowStart.value = Math.max(0, dateCount - BALANCE_CHART_WINDOW_SIZE);
    },
    { immediate: true }
);

watch(maxBalanceChartWindowStart, (maxStart) => {
    if (balanceChartWindowStart.value > maxStart) balanceChartWindowStart.value = maxStart;
});

function cssVar(name, fallback) {
    if (typeof document === 'undefined') return fallback;

    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function setBalanceChartWindowStart(value) {
    balanceChartWindowStart.value = Math.min(maxBalanceChartWindowStart.value, Math.max(0, Number(value) || 0));
}

function moveBalanceChartWindow(direction) {
    setBalanceChartWindowStart(balanceChartWindowStart.value + direction * BALANCE_CHART_WINDOW_SIZE);
}

function showLatestBalanceChartWindow() {
    setBalanceChartWindowStart(maxBalanceChartWindowStart.value);
}

function normalizeSearchText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function movementMatchesFilters(movement) {
    const search = normalizeSearchText(movementTableFilters.search);

    if (search) {
        const searchableText = normalizeSearchText([
            movement.id,
            movement.conceptName,
            movement.description
        ].filter(Boolean).join(' '));

        if (!searchableText.includes(search)) return false;
    }

    if (movementTableFilters.type && movement.type !== movementTableFilters.type) return false;
    if (movementTableFilters.allocationStatus && movement.allocationStatus !== movementTableFilters.allocationStatus) return false;
    if (movementTableFilters.currencyId && Number(movement.currency?.id) !== Number(movementTableFilters.currencyId)) return false;

    return true;
}

async function scrollMovementsToEnd() {
    await nextTick();

    const tableElement = movementTable.value?.$el;
    const scrollElement = tableElement?.querySelector('.p-datatable-table-container, .p-datatable-wrapper');

    if (scrollElement) {
        scrollElement.scrollTo({
            top: scrollElement.scrollHeight,
            behavior: 'smooth'
        });
        return;
    }

    tableElement?.querySelector('tbody tr:last-child')?.scrollIntoView({
        behavior: 'smooth',
        block: 'end'
    });
}

function updateBalanceBreakdownScrollState() {
    const element = balanceBreakdownScroll.value;
    balanceBreakdownHasScroll.value = Boolean(element && element.scrollHeight > element.clientHeight + 1);
    balanceBreakdownCanScrollDown.value = Boolean(element && element.scrollTop + element.clientHeight < element.scrollHeight - 1);
}

async function scrollBalanceBreakdownToEnd() {
    await nextTick();
    balanceBreakdownScroll.value?.scrollTo({ top: balanceBreakdownScroll.value.scrollHeight, behavior: 'smooth' });
}

watch(balanceBreakdownScroll, (element) => {
    balanceBreakdownResizeObserver?.disconnect();
    if (element) {
        balanceBreakdownResizeObserver = new ResizeObserver(updateBalanceBreakdownScrollState);
        balanceBreakdownResizeObserver.observe(element);
    }
    updateBalanceBreakdownScrollState();
});

watch(balanceBreakdown, async () => {
    await nextTick();
    updateBalanceBreakdownScrollState();
}, { flush: 'post' });

onBeforeUnmount(() => {
    balanceBreakdownResizeObserver?.disconnect();
    companyHeadingObserver?.disconnect();
});

function roundMoney(value) {
    return Number((Number(value) || 0).toFixed(2));
}

function money(amount, currency) {
    return `${currency?.symbol || '$'} ${Number(amount || 0).toLocaleString('es-UY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function optionalMoney(amount, currency) {
    if (amount === null || amount === undefined || amount === '') return '-';

    return money(amount, currency);
}

function signedOpenMoney(movement) {
    if (Number(movement.openAmount) === 0) return money(0, movement.currency);
    const sign = movement.type === 'D' ? '+' : '−';
    return `${sign}${money(movement.openAmount, movement.currency)}`;
}

function signedMoney(movement) {
    const sign = movement.signedAmount >= 0 ? '+' : '-';

    return `${sign}${money(Math.abs(movement.signedAmount), movement.currency)}`;
}

function movementTypeLabel(movement) {
    return movement?.type === 'H' ? 'Haber' : 'Debe';
}

function movementToneClass(movement) {
    return movement?.type === 'D' ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400';
}

function movementBadgeClass(movement) {
    return movement?.type === 'D' ? 'bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400' : 'bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400';
}

function balanceColor(amount) {
    const value = Number(amount);
    if (value > 0) return 'var(--balance-positive-color)';
    if (value < 0) return 'var(--balance-negative-color)';
    return 'var(--balance-zero-color)';
}

function allocationStatusLabel(movement) {
    const labels = {
        open: 'Pendiente',
        partial: 'Parcial',
        settled: 'Saldado',
        on_account: 'A cuenta',
        applied: 'Aplicado'
    };

    return labels[movement?.allocationStatus] || '-';
}

function movementOpenLabel(movement) {
    if (!movement) return '';
    return money(movement.openAmount, movement.currency);
}

function movementAllocationProgressPercent(movement) {
    const total = Number(movement?.amount || 0);
    const applied = Number(movement?.appliedAmount || 0);

    if (total <= 0) return 0;

    return Math.min(100, Math.max(0, (applied / total) * 100));
}

function shouldShowMovementAllocationProgress(movement) {
    return movement?.type === 'D' && Number(movement.appliedAmount || 0) > 0;
}

function shouldShowDetailAllocationProgress(movement) {
    return movement?.type === 'H';
}

function movementAllocationSummaryLabel(movement) {
    if (!movement) return '';

    if (movement.type !== 'D') {
        return `${allocationStatusLabel(movement)} · ${movementOpenLabel(movement)}`;
    }

    const applied = Number(movement.appliedAmount || 0);
    const open = Number(movement.openAmount || 0);

    if (applied <= 0) return `Sin pagos · ${money(open, movement.currency)} pendiente`;
    if (open <= 0) return `${money(applied, movement.currency)} pagado · saldado`;

    return `${money(applied, movement.currency)} pagado · quedan ${money(open, movement.currency)}`;
}

function movementAllocationSummaryTitle(movement) {
    if (!movement || movement.type !== 'D') return movementAllocationSummaryLabel(movement);

    return `${money(movement.appliedAmount, movement.currency)} pagado de ${money(movement.amount, movement.currency)}. ${money(movement.openAmount, movement.currency)} pendiente.`;
}

function movementAllocationSummaryClass(movement) {
    if (movement?.type !== 'D') return '';
    if (Number(movement.openAmount || 0) <= 0) return 'movement-allocation-summary-settled';
    if (Number(movement.appliedAmount || 0) > 0) return 'movement-allocation-summary-partial';
    return 'movement-allocation-summary-open';
}

function debitCell(movement) {
    return movement?.type === 'D' ? money(movement.amount, movement.currency) : '-';
}

function creditCell(movement) {
    return movement?.type === 'H' ? money(movement.amount, movement.currency) : '-';
}

function allocationCounterparty(allocation, selectedMovement) {
    if (!selectedMovement) return null;
    return selectedMovement.type === 'H' ? allocation.debitMovement : allocation.creditMovement;
}

function movementCurrencyForDetail(movement) {
    if (movement?.currency) return movement.currency;

    return {
        id: movement?.currency_id ?? null,
        name: movement?.currency_name || 'Moneda',
        symbol: movement?.currency_symbol || '$'
    };
}

function movementForDetail(movement) {
    const existing = movements.value.find((item) => Number(item.id) === Number(movement?.id));

    if (existing) return existing;

    const amount = Number(movement?.amount || 0);
    const type = movement?.type === 'H' ? 'H' : 'D';
    const appliedAmount = Number(movement?.appliedAmount || 0);
    const openAmount = movement?.openAmount == null ? Math.max(0, amount - appliedAmount) : Number(movement.openAmount);

    return {
        ...movement,
        valueDate: movement?.valueDate ?? movement?.value_date ?? null,
        conceptName: movement?.conceptName ?? movement?.concept_name ?? 'Sin concepto',
        description: movement?.description ?? null,
        currency: movementCurrencyForDetail(movement),
        signedAmount: type === 'D' ? amount : -amount,
        appliedAmount,
        openAmount,
        allocationStatus: movement?.allocationStatus ?? allocationStatusFromAmounts(type, appliedAmount, openAmount),
        balanceAfter: movement?.balanceAfter ?? null,
        updatedAt: movement?.updatedAt ?? null,
        updatedBy: movement?.updatedBy ?? null,
        updatedByUser: movement?.updatedByUser ?? null
    };
}

function allocationStatusFromAmounts(type, appliedAmount, openAmount) {
    if (type === 'H') {
        if (appliedAmount <= 0) return 'on_account';
        return openAmount > 0 ? 'partial' : 'applied';
    }

    if (appliedAmount <= 0) return 'open';
    return openAmount > 0 ? 'partial' : 'settled';
}

function updateMovementDetail(detailKey, payload) {
    movementDetailStack.value = movementDetailStack.value.map((detail) => (detail.key === detailKey ? { ...detail, ...payload } : detail));
}

function syncMovementDetailAllocationSummary(detailKey) {
    const detail = movementDetailStack.value.find((item) => item.key === detailKey);
    const movement = detail?.movement;

    if (!movement) return;

    const appliedAmount = roundMoney(
        (detail.allocations || [])
            .filter((allocation) => allocation.status !== 'deleted')
            .reduce((total, allocation) => total + Number(allocation.amount || 0), 0)
    );
    const amount = Number(movement.amount || 0);
    const openAmount = Math.max(0, roundMoney(amount - appliedAmount));

    updateMovementDetail(detailKey, {
        movement: {
            ...movement,
            appliedAmount,
            openAmount,
            allocationStatus: allocationStatusFromAmounts(movement.type, appliedAmount, openAmount)
        }
    });
}

function allocationTitle(allocation, selectedMovement) {
    const movement = allocationCounterparty(allocation, selectedMovement);
    if (!movement) return 'Movimiento';

    return `${movement.concept_name || 'Sin concepto'} · #${movement.id}`;
}

function allocationDescription(allocation, selectedMovement) {
    return allocationCounterparty(allocation, selectedMovement)?.description?.trim() || '';
}

function allocationSubtitle(allocation, selectedMovement) {
    const movement = allocationCounterparty(allocation, selectedMovement);
    if (!movement) return '';

    return `${formatDate(movement.date)} · ${movement.currency_name}`;
}

function allocationStatusClass(allocation) {
    return allocation?.status === 'deleted' ? 'bg-surface-100 text-surface-500 dark:bg-surface-800 dark:text-surface-300' : 'bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400';
}

function allocationCounterpartyAmount(allocation, selectedMovement) {
    return Number(allocationCounterparty(allocation, selectedMovement)?.amount || 0);
}

function allocationProgressPercent(allocation, selectedMovement) {
    const total = allocationCounterpartyAmount(allocation, selectedMovement);

    if (total <= 0) return 0;

    return Math.min(100, Math.max(0, (Number(allocation.amount || 0) / total) * 100));
}

function allocationProgressLabel(allocation, selectedMovement) {
    return `${money(allocation.amount, selectedMovement?.currency)} de ${money(allocationCounterpartyAmount(allocation, selectedMovement), selectedMovement?.currency)}`;
}

function allocationRemainingLabel(allocation, selectedMovement) {
    const remaining = Math.max(0, allocationCounterpartyAmount(allocation, selectedMovement) - Number(allocation.amount || 0));

    return money(remaining, selectedMovement?.currency);
}

function allocationProgressMeterLabel(allocation, selectedMovement) {
    return `Aplicado ${allocationProgressLabel(allocation, selectedMovement)}. Quedan ${allocationRemainingLabel(allocation, selectedMovement)}.`;
}

function allocationDetailButtonLabel(allocation, selectedMovement) {
    return `Ver detalle de ${allocationTitle(allocation, selectedMovement)}`;
}

function formatDate(date) {
    if (!date) return '-';

    return new Date(`${date}T00:00:00`).toLocaleDateString('es-UY', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function formatDateTime(value) {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleString('es-UY', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function movementUpdatedByLabel(movement) {
    if (!movement) return 'Sistema';
    if (movement.updatedByUser?.username) return movement.updatedByUser.username;
    if (movement.updatedBy) return `Usuario #${movement.updatedBy}`;

    return 'Sistema';
}

function movementAuditLabel(movement) {
    return `${movementUpdatedByLabel(movement)} · ${formatDateTime(movement?.updatedAt)}`;
}

function parseDateParam(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

    return new Date(`${value}T00:00:00`);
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

function buildStatementUrl() {
    const params = new URLSearchParams({
        company_id: selectedCompanyId.value
    });
    const dateFrom = dateToPayload(filters.dateFrom);
    const dateTo = dateToPayload(filters.dateTo);

    if (dateFrom) params.append('date_from', dateFrom);
    if (dateTo) params.append('date_to', dateTo);

    return `account_statements?${params.toString()}`;
}

function syncRouteQuery() {
    router.replace({
        query: {
            ...route.query,
            company_id: selectedCompanyId.value || undefined,
            date_from: dateToPayload(filters.dateFrom) || undefined,
            date_to: dateToPayload(filters.dateTo) || undefined,
            period: undefined
        }
    });
}

async function loadStatement() {
    if (!selectedCompanyId.value) {
        statement.value = null;
        syncRouteQuery();
        return true;
    }

    loadingStatement.value = true;

    try {
        const resp = await API.get(buildStatementUrl());

        statement.value = resp.data || null;
        syncRouteQuery();
        return true;
    } catch (_error) {
        statement.value = null;
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el estado de cuenta', life: 3000 });
        return false;
    } finally {
        loadingStatement.value = false;
    }
}

async function exportBalances() {
    exportingBalances.value = true;
    try {
        const params = selectedCompanyId.value ? `?company_id=${selectedCompanyId.value}` : '';
        const today = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Montevideo' }).format(new Date()).replace(/\//g, '-');
        await API.download(`account_statements/balances/export${params}`, `Saldos Clientes ${today}.xlsx`);
    } catch (_error) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron exportar los saldos', life: 3000 });
    } finally {
        exportingBalances.value = false;
    }
}

async function exportMovements() {
    if (!selectedCompany.value || !visibleMovements.value.length) return;

    exportingMovements.value = true;
    try {
        const today = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Montevideo' }).format(new Date()).replace(/\//g, '-');
        const companyCode = selectedCompany.value.legacy_code ?? selectedCompany.value.id;
        const filename = `Estado de cuenta ${companyCode} - ${selectedCompany.value.name} ${today}.xlsx`.replace(/[\\/:*?"<>|\r\n]/g, ' ');
        await API.download('account_statements/movements/export', filename, {
            company_id: selectedCompanyId.value,
            date_from: dateToPayload(filters.dateFrom),
            date_to: dateToPayload(filters.dateTo),
            movement_ids: visibleMovements.value.map((movement) => movement.id)
        });
    } catch (_error) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron exportar los movimientos', life: 3000 });
    } finally {
        exportingMovements.value = false;
    }
}

function openFilters() {
    filterDraft.companyId = selectedCompanyId.value;
    filterDraft.dateFrom = filters.dateFrom;
    filterDraft.dateTo = filters.dateTo;
    filterDraft.search = movementTableFilters.search;
    filterDraft.type = movementTableFilters.type;
    filterDraft.allocationStatus = movementTableFilters.allocationStatus;
    filterDraft.currencyId = movementTableFilters.currencyId;
    filterDialogVisible.value = true;
}

async function applyFilters() {
    selectedCompanyId.value = filterDraft.companyId || null;
    filters.dateFrom = filterDraft.dateFrom;
    filters.dateTo = filterDraft.dateTo;
    Object.assign(movementTableFilters, { search: filterDraft.search, type: filterDraft.type,
        allocationStatus: filterDraft.allocationStatus, currencyId: filterDraft.currencyId });
    applyingFilters.value = true;

    try {
        const loaded = await loadStatement();
        if (loaded) filterDialogVisible.value = false;
    } finally {
        applyingFilters.value = false;
    }
}

async function clearFilters() {
    selectedCompanyId.value = null;
    filterDraft.companyId = null;
    filters.dateFrom = null;
    filters.dateTo = null;
    filterDraft.dateFrom = null;
    filterDraft.dateTo = null;
    Object.assign(filterDraft, { search: '', type: null, allocationStatus: null, currencyId: null });
    Object.assign(movementTableFilters, { search: '', type: null, allocationStatus: null, currencyId: null });
    applyingFilters.value = true;

    try {
        const loaded = await loadStatement();
        if (loaded) filterDialogVisible.value = false;
    } finally {
        applyingFilters.value = false;
    }
}

function openMovementDialog() {
    if (!selectedCompanyId.value) {
        toast.add({ severity: 'warn', summary: 'Cliente requerido', detail: 'Debe seleccionar un cliente en los filtros', life: 3000 });
        return;
    }

    movementDialogItem.value = null;
    movementDialogVisible.value = true;
}

function closeMovementDialog() {
    movementDialogVisible.value = false;
    movementDialogItem.value = null;
}

function movementToDialogItem(movement) {
    return {
        ...movement,
        empresa_id: movement.empresa_id ?? selectedCompanyId.value,
        currency_id: movement.currency?.id ?? movement.currency_id ?? null,
        concept_id: movement.conceptId ?? movement.concept_id ?? null,
        value_date: movement.valueDate ?? movement.value_date ?? null
    };
}

function closeMovementDetail(detailKey) {
    movementDetailStack.value = movementDetailStack.value.filter((detail) => detail.key !== detailKey);
}

function openMovementEdit(movement, detailKey = null) {
    if (!movement) return;
    if (detailKey !== null) closeMovementDetail(detailKey);

    movementDialogItem.value = movementToDialogItem(movement);
    movementDialogVisible.value = true;
}

async function loadMovementAllocations(detailKey, movementId) {
    updateMovementDetail(detailKey, { loading: true });

    try {
        const resp = await API.get(`movements/${movementId}/allocations?history=all`);
        updateMovementDetail(detailKey, { allocations: resp.data || [] });
        syncMovementDetailAllocationSummary(detailKey);
    } catch (_error) {
        updateMovementDetail(detailKey, { allocations: [] });
        toast.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el historial de pagos', life: 3000 });
    } finally {
        updateMovementDetail(detailKey, { loading: false });
    }
}

async function openMovementDetail(movement) {
    if (!movement?.id) return;

    const detailKey = ++movementDetailSequence;

    movementDetailStack.value = [
        ...movementDetailStack.value,
        {
            key: detailKey,
            movement: movementForDetail(movement),
            allocations: [],
            loading: true
        }
    ];

    await loadMovementAllocations(detailKey, movement.id);
}

async function openCounterpartyMovementDetail(allocation, selectedMovement) {
    const movement = allocationCounterparty(allocation, selectedMovement);

    if (!movement?.id) return;

    await openMovementDetail(movement);
}

async function handleMovementSaved() {
    const detail = movementDialogItem.value?.id ? 'Movimiento actualizado' : 'Movimiento registrado';

    closeMovementDialog();
    toast.add({ severity: 'success', summary: 'Exito', detail, life: 3000 });
    await loadStatement();
}

onMounted(async () => {
    companyHeadingObserver = new IntersectionObserver(([entry]) => {
        headingHasScrolledAway.value = !entry.isIntersecting && entry.boundingClientRect.bottom <= 72;
    }, { rootMargin: '-72px 0px 0px 0px' });
    if (companyHeading.value) companyHeadingObserver.observe(companyHeading.value);

    selectedCompanyId.value = route.query.company_id ? Number(route.query.company_id) : null;
    filters.dateFrom = parseDateParam(route.query.date_from);
    filters.dateTo = parseDateParam(route.query.date_to);
    await loadStatement();
});
</script>

<template>
    <main class="account-statement-page flex flex-col gap-6">
        <div class="sticky-company-slot" aria-hidden="true">
            <div v-if="selectedCompany" class="sticky-company-summary" :class="{ 'sticky-company-summary--visible': headingHasScrolledAway }">
                <div class="sticky-company-identity">
                    <span class="sticky-company-caption">Estado de cuenta</span>
                    <strong :title="selectedCompanyTitle">{{ selectedCompanyTitle }}</strong>
                </div>
                <div v-if="balanceBreakdown.length" class="sticky-company-balances">
                    <span v-for="item in balanceBreakdown" :key="item.currency.id" class="sticky-company-balance">
                        <span>{{ item.currency.name }}</span>
                        <strong class="font-money" :style="{ color: balanceColor(item.totalBalance) }">{{ money(item.totalBalance, item.currency) }}</strong>
                    </span>
                </div>
            </div>
        </div>

        <section class="card shadow-sm">
            <div ref="companyHeading">
                <AppPageHeader
                    :title="selectedCompanyTitle"
                    :description="selectedCompany ? 'Estado de cuenta' : 'Selecciona un cliente desde filtros para ver sus movimientos.'"
                >
                    <template #actions>
                        <div class="account-header-actions">
                            <div class="flex flex-col gap-3 sm:flex-row xl:justify-end">
                                <Button label="Filtrar" icon="pi pi-filter" severity="secondary" outlined @click="openFilters" />
                                <Button label="Exportar saldos" icon="pi pi-file-excel" severity="secondary" outlined :loading="exportingBalances" @click="exportBalances" />
                                <Button label="Movimiento" icon="pi pi-plus" @click="openMovementDialog" />
                            </div>
                        </div>
                    </template>
                </AppPageHeader>
            </div>

            <div v-if="selectedCompany" class="account-insights-grid">
                <div class="balance-breakdown-card" aria-live="polite">
                    <div class="balance-chart-title">
                        <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-300">Balance abierto</p>
                        <strong class="text-surface-900 dark:text-surface-0">Saldo histórico total</strong>
                    </div>
                    <div v-if="loadingStatement" class="balance-breakdown-loading">
                        <Skeleton height="2rem" />
                        <Skeleton height="5rem" />
                        <Skeleton height="5rem" />
                    </div>
                    <p v-else-if="!balanceBreakdown.length" class="m-0 text-sm text-surface-500 dark:text-surface-400">Sin movimientos para este cliente.</p>
                    <div v-else ref="balanceBreakdownScroll" class="balance-breakdown-scroll" @scroll="updateBalanceBreakdownScrollState">
                        <section v-for="item in balanceBreakdown" :key="item.currency.id" class="balance-breakdown-currency" :aria-label="`Saldo en ${item.currency.name}`">
                            <div class="balance-breakdown-total">
                                <span>{{ item.currency.name }}</span>
                                <strong class="font-money" :style="{ color: balanceColor(item.totalBalance) }">{{ money(item.totalBalance, item.currency) }}</strong>
                            </div>
                            <div class="balance-breakdown-line">
                                <span>Saldo sistema anterior</span>
                                <strong class="font-money" :style="{ color: balanceColor(item.legacyBalance) }">{{ money(item.legacyBalance, item.currency) }}</strong>
                            </div>
                            <div class="balance-breakdown-line balance-breakdown-line--current">
                                <span>Saldo sistema actual</span>
                                <strong class="font-money" :style="{ color: balanceColor(item.currentBalance) }">{{ money(item.currentBalance, item.currency) }}</strong>
                            </div>
                            <div class="balance-breakdown-movements">
                                <p class="balance-breakdown-list-heading">Movimientos del sistema actual</p>
                                <p v-if="!item.currentMovements.length" class="balance-breakdown-empty">Aún no hay deudas ni haberes a cuenta.</p>
                                <button
                                    v-for="movement in item.currentMovements"
                                    :key="movement.id"
                                    type="button"
                                    class="balance-breakdown-movement"
                                    :aria-label="`Abrir movimiento ${movement.id}: ${movementTypeLabel(movement)}, ${movement.conceptName}, ${allocationStatusLabel(movement)}`"
                                    @click="openMovementDetail(movement)"
                                >
                                    <span class="balance-breakdown-movement-heading">
                                        <span class="balance-breakdown-movement-name">
                                            <MovementTypeArrow :type="movement.type" size="xs" outlined />
                                            <span>#{{ movement.id }} · {{ movement.conceptName }}</span>
                                        </span>
                                        <strong class="font-money" :class="movementToneClass(movement)">{{ signedOpenMoney(movement) }}</strong>
                                    </span>
                                    <span class="balance-breakdown-movement-meta">{{ movementTypeLabel(movement) }} · {{ formatDate(movement.date) }} · {{ allocationStatusLabel(movement) }}</span>
                                    <span class="balance-breakdown-movement-amounts font-money">Original {{ money(movement.amount, movement.currency) }} · Aplicado {{ money(movement.appliedAmount, movement.currency) }} · Pendiente {{ money(movement.openAmount, movement.currency) }}</span>
                                </button>
                            </div>
                        </section>
                    </div>
                    <div v-if="!loadingStatement && balanceBreakdown.length" class="balance-breakdown-scroll-footer">
                        <Button
                            v-if="hasCurrentBalanceMovements && balanceBreakdownHasScroll"
                            icon="pi pi-angle-double-down"
                            label="Ir al final"
                            text
                            severity="secondary"
                            :disabled="!balanceBreakdownCanScrollDown"
                            aria-label="Ir al final de movimientos del sistema actual"
                            @click="scrollBalanceBreakdownToEnd"
                        />
                    </div>
                </div>

                <div class="balance-chart-card">
                    <div class="balance-chart-header">
                        <div class="balance-chart-title">
                            <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-300">Balance</p>
                            <strong class="text-surface-900 dark:text-surface-0">Saldo por día</strong>
                        </div>
                        <small v-if="hasBalanceChart" class="balance-chart-range-label">{{ balanceChartRangeLabel }}</small>
                    </div>
                    <Skeleton v-if="loadingStatement" class="balance-chart-frame" />
                    <Chart v-else-if="hasBalanceChart" type="line" :data="balanceChartData" :options="balanceChartOptions" class="balance-chart-frame" />
                    <div v-else class="balance-chart-empty">
                        <p class="m-0 text-sm text-surface-500 dark:text-surface-400">Sin movimientos para graficar</p>
                    </div>
                    <div v-if="hasBalanceChartWindowControls" class="balance-chart-window-controls">
                        <Button
                            icon="pi pi-angle-left"
                            text
                            rounded
                            severity="secondary"
                            aria-label="Ver fechas anteriores"
                            v-tooltip.top="'Fechas anteriores'"
                            :disabled="!canMoveBalanceChartBackward"
                            @click="moveBalanceChartWindow(-1)"
                        />
                        <div class="balance-chart-range-shell" :style="{ '--balance-chart-window-progress': balanceChartWindowProgress }">
                            <input
                                class="balance-chart-range-input"
                                type="range"
                                :min="0"
                                :max="maxBalanceChartWindowStart"
                                :value="balanceChartWindowStart"
                                aria-label="Mover rango visible del balance"
                                @input="setBalanceChartWindowStart($event.target.value)"
                            />
                        </div>
                        <Button
                            icon="pi pi-angle-right"
                            text
                            rounded
                            severity="secondary"
                            aria-label="Ver fechas posteriores"
                            v-tooltip.top="'Fechas posteriores'"
                            :disabled="!canMoveBalanceChartForward"
                            @click="moveBalanceChartWindow(1)"
                        />
                        <Button
                            label="Últimos"
                            icon="pi pi-step-forward"
                            text
                            severity="secondary"
                            :disabled="!canMoveBalanceChartForward"
                            @click="showLatestBalanceChartWindow"
                        />
                    </div>
                </div>
            </div>
        </section>

        <section v-if="hasStatement" class="card">
            <AppPageHeader class="mb-5" title="Movimientos del cliente" :description="`${movementTableResultLabel} · ${filterLabel}`">
                <template #actions>
                    <Button label="Filtrar" icon="pi pi-filter" severity="secondary" outlined @click="openFilters" />
                    <Button label="Exportar movimientos" icon="pi pi-file-excel" severity="secondary" outlined :loading="exportingMovements" :disabled="loadingStatement || !visibleMovements.length" @click="exportMovements" />
                </template>
            </AppPageHeader>

            <div class="movement-table-shell">
                <DataTable ref="movementTable" :value="loadingStatement ? new Array(5) : visibleMovements" dataKey="id" stripedRows scrollable scrollHeight="32rem" :emptyMessage="movementTableEmptyMessage">
                    <Column field="id" header="# Movimiento" style="width: 9rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <span v-else class="amount">{{ slotProps.data.id }}</span>
                        </template>
                    </Column>
                    <Column field="valueDate" header="Fecha valor" style="width: 10rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <span class="font-sm" v-else>{{ formatDate(slotProps.data.valueDate) }}</span>
                        </template>
                    </Column>
                    <Column field="conceptName" header="Concepto" style="min-width: 12rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <div v-else class="movement-concept">
                                <MovementTypeArrow :type="slotProps.data.type" size="xs" outlined />
                                <div class="movement-concept-body">
                                    <div class="movement-concept-line" :class="{ 'movement-concept-line--with-description': slotProps.data.description }">
                                        <span class="movement-concept-name">{{ slotProps.data.conceptName }}</span>
                                        <small v-if="slotProps.data.description" class="movement-concept-description">{{ slotProps.data.description }}</small>
                                    </div>
                                    <div class="movement-allocation-summary" :class="movementAllocationSummaryClass(slotProps.data)" :title="movementAllocationSummaryTitle(slotProps.data)">
                                        <small>{{ movementAllocationSummaryLabel(slotProps.data) }}</small>
                                        <AllocationProgressBar
                                            v-if="shouldShowMovementAllocationProgress(slotProps.data)"
                                            size="compact"
                                            :percent="movementAllocationProgressPercent(slotProps.data)"
                                            :label="movementAllocationSummaryTitle(slotProps.data)"
                                        />
                                    </div>
                                </div>
                            </div>
                        </template>
                    </Column>
                    <Column field="debitAmount" header="Debe" headerClass="movement-amount-column" bodyClass="movement-amount-column" style="width: 12rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <span v-else class="amount movement-entry-amount text-green-600 dark:text-green-400">{{ debitCell(slotProps.data) }}</span>
                        </template>
                    </Column>
                    <Column field="creditAmount" header="Haber" headerClass="movement-amount-column" bodyClass="movement-amount-column" style="width: 12rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <span v-else class="amount movement-entry-amount text-red-500 dark:text-red-400">{{ creditCell(slotProps.data) }}</span>
                        </template>
                    </Column>
                    <Column field="balanceAfter" header="Saldo histórico" headerClass="movement-amount-column" bodyClass="movement-amount-column" style="width: 13rem">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <span v-else class="amount" :style="{ color: balanceColor(slotProps.data.balanceAfter) }">{{ money(slotProps.data.balanceAfter, slotProps.data.currency) }}</span>
                        </template>
                    </Column>
                    <Column :exportable="false" style="width: 7rem; text-align: right" frozen alignFrozen="right">
                        <template #body="slotProps">
                            <Skeleton v-if="loadingStatement" />
                            <div v-else class="flex justify-end gap-1">
                                <Button icon="pi pi-eye" text rounded severity="secondary" aria-label="Ver detalle" @click="openMovementDetail(slotProps.data)" />
                                <Button icon="pi pi-pencil" text rounded severity="secondary" aria-label="Editar movimiento" @click="openMovementEdit(slotProps.data)" />
                            </div>
                        </template>
                    </Column>
                </DataTable>
                <div v-if="!loadingStatement && visibleMovements.length" class="movement-scroll-end">
                    <Button
                        class="movement-scroll-end-button"
                        icon="pi pi-arrow-down"
                        rounded
                        severity="secondary"
                        aria-label="Ir al final de movimientos"
                        v-tooltip.left="'Ir al final'"
                        @click="scrollMovementsToEnd"
                    />
                </div>
            </div>
        </section>

        <section v-else class="card empty-state">
            <i class="pi pi-building"></i>
            <h2 class="m-0 text-xl font-semibold text-surface-900 dark:text-surface-0">Sin cliente seleccionado</h2>
            <p class="m-0 text-surface-600 dark:text-surface-300">Selecciona un cliente para ver su estado de cuenta.</p>
        </section>

        <Dialog :visible="filterDialogVisible" header="Filtrar movimientos" modal :closable="false" class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '720px' }">
            <div class="grid gap-5 sm:grid-cols-2">
                <div class="flex flex-col gap-2 sm:col-span-2">
                    <CompanySelect :value="filterDraft.companyId" label="Cliente" :is-disabled="applyingFilters" :show-tax-id="false" :search-tax-id="false" @update-value="(value) => (filterDraft.companyId = value)" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="date-from" class="text-sm font-medium text-surface-700 dark:text-surface-200">Desde</label>
                    <DatePicker id="date-from" v-model="filterDraft.dateFrom" dateFormat="dd/mm/yy" showIcon iconDisplay="input" fluid :manualInput="false" :disabled="applyingFilters" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="date-to" class="text-sm font-medium text-surface-700 dark:text-surface-200">Hasta</label>
                    <DatePicker id="date-to" v-model="filterDraft.dateTo" dateFormat="dd/mm/yy" showIcon iconDisplay="input" fluid :manualInput="false" :disabled="applyingFilters" />
                </div>
                <div class="flex flex-col gap-2 sm:col-span-2">
                    <label for="statement-filter-search" class="text-sm font-medium">Buscar por número, concepto o descripción</label>
                    <InputText id="statement-filter-search" v-model="filterDraft.search" class="w-full" :disabled="applyingFilters" @keyup.enter="applyFilters" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="statement-filter-type" class="text-sm font-medium">Tipo</label>
                    <Select id="statement-filter-type" v-model="filterDraft.type" :options="movementTypeFilterOptions" optionLabel="label" optionValue="value" showClear fluid :disabled="applyingFilters" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="statement-filter-status" class="text-sm font-medium">Estado</label>
                    <Select id="statement-filter-status" v-model="filterDraft.allocationStatus" :options="movementStatusFilterOptions" optionLabel="label" optionValue="value" showClear fluid :disabled="applyingFilters" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="statement-filter-currency" class="text-sm font-medium">Moneda</label>
                    <Select id="statement-filter-currency" v-model="filterDraft.currencyId" :options="movementCurrencyFilterOptions" optionLabel="label" optionValue="value" showClear fluid :disabled="applyingFilters" />
                </div>
            </div>
            <template #footer>
                <Button label="Limpiar filtros" icon="pi pi-filter-slash" text severity="secondary" :disabled="applyingFilters" @click="clearFilters" />
                <Button label="Cancelar" icon="pi pi-times" text :disabled="applyingFilters" @click="filterDialogVisible = false" />
                <Button label="Filtrar" icon="pi pi-filter" :loading="applyingFilters" @click="applyFilters" />
            </template>
        </Dialog>

        <MovementDialog
            v-if="movementDialogVisible"
            :visible="movementDialogVisible"
            :title="movementDialogItem?.id ? 'Editar movimiento' : 'Nuevo movimiento'"
            :movement="movementDialogItem"
            :company-id="selectedCompanyId"
            :current-balances="currentBalances"
            @closed="closeMovementDialog"
            @saved="handleMovementSaved"
        />

        <Dialog
            v-for="detail in movementDetailStack"
            :key="detail.key"
            :visible="true"
            modal
            class="w-[calc(100vw-2rem)]"
            :style="{ maxWidth: '820px' }"
            @update:visible="closeMovementDetail(detail.key)"
        >
            <template #header>
                <AppPageHeader title="Detalle del movimiento" :description="`Última modificación: ${movementAuditLabel(detail.movement)}`" />
            </template>
            <div v-if="detail.movement" class="flex flex-col gap-5">
                <section class="border-b border-surface-200 pb-5 dark:border-surface-700">
                    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div class="movement-concept">
                            <MovementTypeArrow :type="detail.movement.type" size="lg" />
                            <div class="flex min-w-0 flex-col">
                                <p class="m-0 text-xl font-semibold text-surface-900 dark:text-surface-0">{{ detail.movement.conceptName }}</p>
                                <p v-if="detail.movement.description" class="m-0 text-sm text-surface-600 dark:text-surface-300">{{ detail.movement.description }}</p>
                                <p class="m-0 text-sm text-surface-500 dark:text-surface-400">{{ selectedCompany?.name || 'Cliente' }} · {{ detail.movement.currency.name }} · {{ movementTypeLabel(detail.movement) }}</p>
                            </div>
                        </div>
                        <div class="text-left sm:text-right">
                            <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-400">Movimiento</p>
                            <p class="m-0 font-money text-2xl font-semibold" :class="movementToneClass(detail.movement)">{{ signedMoney(detail.movement) }}</p>
                        </div>
                    </div>
                </section>

                <section class="grid gap-3 sm:grid-cols-3">
                    <div class="kpi-card account-summary-card account-summary-card--credit flex min-h-24 flex-col justify-center gap-2 rounded-lg p-4">
                        <p class="account-summary-label m-0 text-sm font-medium">Aplicado</p>
                        <p class="account-summary-value m-0 font-money text-2xl font-normal">{{ money(detail.movement.appliedAmount, detail.movement.currency) }}</p>
                    </div>
                    <div class="kpi-card flex min-h-24 flex-col justify-center gap-2 rounded-lg bg-surface-50 p-4 dark:bg-surface-800">
                        <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-300">{{ detail.movement.type === 'H' ? 'A cuenta' : 'Pendiente' }}</p>
                        <p class="m-0 font-money text-2xl font-normal" :class="movementToneClass(detail.movement)">{{ money(detail.movement.openAmount, detail.movement.currency) }}</p>
                    </div>
                    <div class="kpi-card account-summary-card account-summary-card--balance flex min-h-24 flex-col justify-center gap-2 rounded-lg p-4">
                        <p class="account-summary-label m-0 whitespace-nowrap text-sm font-medium">Saldo histórico <small class="text-xs">(al momento del movimiento)</small></p>
                        <p class="account-summary-value m-0 font-money text-2xl font-normal" :style="{ color: balanceColor(detail.movement.balanceAfter) }">{{ optionalMoney(detail.movement.balanceAfter, detail.movement.currency) }}</p>
                    </div>
                </section>

                <section class="flex flex-col gap-3">
                    <div class="flex items-center justify-between gap-3">
                        <h3 class="m-0 text-lg font-semibold text-surface-900 dark:text-surface-0">Línea del estado de cuenta</h3>
                        <span class="rounded-full px-3 py-1 text-sm font-medium" :class="movementBadgeClass(detail.movement)">{{ movementTypeLabel(detail.movement) }}</span>
                    </div>
                    <div class="overflow-x-auto rounded-lg border border-surface-200 dark:border-surface-700">
                        <table class="movement-statement-table">
                            <thead>
                                <tr>
                                    <th>Fecha valor</th>
                                    <th>Concepto</th>
                                    <th>Descripción</th>
                                    <th class="movement-amount-column">Debe</th>
                                    <th class="movement-amount-column">Haber</th>
                                    <th class="movement-amount-column">Saldo histórico</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>{{ formatDate(detail.movement.valueDate) }}</td>
                                    <td>{{ detail.movement.conceptName }}</td>
                                    <td>{{ detail.movement.description || '-' }}</td>
                                    <td class="movement-amount-column amount text-green-600 dark:text-green-400">{{ debitCell(detail.movement) }}</td>
                                    <td class="movement-amount-column amount text-red-500 dark:text-red-400">{{ creditCell(detail.movement) }}</td>
                                    <td class="movement-amount-column amount" :style="{ color: balanceColor(detail.movement.balanceAfter) }">{{ optionalMoney(detail.movement.balanceAfter, detail.movement.currency) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                <section class="flex flex-col gap-3">
                    <div class="flex items-center justify-between gap-3">
                        <h3 class="m-0 text-lg font-semibold text-surface-900 dark:text-surface-0">{{ detail.movement.type === 'H' ? 'Aplicado a' : 'Pagado con' }}</h3>
                        <span class="rounded-full px-3 py-1 text-sm font-medium" :class="movementBadgeClass(detail.movement)">{{ allocationStatusLabel(detail.movement) }}</span>
                    </div>

                    <div v-if="detail.loading" class="allocation-history-list" aria-busy="true">
                        <Skeleton v-for="index in 3" :key="index" height="3.75rem" />
                    </div>
                    <div v-else-if="detail.allocations.length" class="allocation-history-list">
                        <article v-for="allocation in detail.allocations" :key="allocation.id" class="allocation-history-row" :class="{ 'allocation-history-row-simple': !shouldShowDetailAllocationProgress(detail.movement) }">
                            <div class="allocation-history-main">
                                <span class="truncate font-medium text-surface-900 dark:text-surface-0">{{ allocationTitle(allocation, detail.movement) }}</span>
                                <small v-if="allocationDescription(allocation, detail.movement)" class="truncate text-surface-500">{{ allocationDescription(allocation, detail.movement) }}</small>
                                <small class="text-surface-500">{{ allocationSubtitle(allocation, detail.movement) }}</small>
                            </div>
                            <div v-if="shouldShowDetailAllocationProgress(detail.movement)" class="allocation-history-progress">
                                <div class="allocation-progress-meta">
                                    <span>{{ allocationProgressLabel(allocation, detail.movement) }}</span>
                                    <strong>{{ allocationRemainingLabel(allocation, detail.movement) }}</strong>
                                </div>
                                <AllocationProgressBar :percent="allocationProgressPercent(allocation, detail.movement)" :label="allocationProgressMeterLabel(allocation, detail.movement)" />
                            </div>
                            <div class="allocation-history-actions">
                                <small class="allocation-status-pill rounded-full px-2 py-1 text-xs font-semibold" :class="allocationStatusClass(allocation)">{{ allocation.status === 'deleted' ? 'Histórico' : 'Activo' }}</small>
                                <Button icon="pi pi-eye" text rounded severity="secondary" :aria-label="allocationDetailButtonLabel(allocation, detail.movement)" @click="openCounterpartyMovementDetail(allocation, detail.movement)" />
                            </div>
                        </article>
                    </div>
                    <div v-else class="allocation-history-empty">
                        <p class="m-0 font-medium text-surface-700 dark:text-surface-100">Sin aplicaciones registradas</p>
                        <p class="m-0 text-sm text-surface-500 dark:text-surface-400">{{ detail.movement.type === 'H' ? 'Este Haber esta a cuenta.' : 'Este Debe aun no fue pagado.' }}</p>
                    </div>
                </section>
            </div>
            <template #footer>
                <Button label="Editar" icon="pi pi-pencil" severity="secondary" outlined @click="openMovementEdit(detail.movement, detail.key)" />
                <Button label="Cerrar" icon="pi pi-times" @click="closeMovementDetail(detail.key)" />
            </template>
        </Dialog>
    </main>
</template>

<style scoped>
.account-statement-page {
    --balance-positive-color: #27664b;
    --balance-negative-color: #dc2626;
    --balance-zero-color: var(--p-text-color);
}

:global(.app-dark) .account-statement-page {
    --balance-positive-color: #9ce6bd;
    --balance-negative-color: #f87171;
}

.amount {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}

.movement-entry-amount {
    font-weight: 400;
}

.movement-amount-column,
:deep(.movement-amount-column) {
    text-align: right;
}

:deep(.movement-amount-column .p-datatable-column-header-content) {
    justify-content: flex-end;
    text-align: right;
}

.account-header-top {
    align-items: flex-start;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    justify-content: space-between;
}

.sticky-company-slot {
    height: 0;
    margin-bottom: -1.5rem;
    pointer-events: none;
    position: sticky;
    top: 4.75rem;
    z-index: 996;
}

.sticky-company-summary {
    align-items: center;
    background: var(--p-content-background);
    border: 1px solid var(--p-content-border-color);
    border-radius: 12px;
    box-shadow: 0 0.7rem 1.8rem color-mix(in srgb, var(--p-surface-950) 16%, transparent);
    display: flex;
    gap: 1rem;
    justify-content: space-between;
    opacity: 0;
    padding: 0.7rem 1rem;
    transform: translateY(-0.65rem);
    transition: opacity 180ms ease, transform 260ms cubic-bezier(0.16, 1, 0.3, 1), visibility 260ms;
    visibility: hidden;
}

.sticky-company-summary--visible {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0);
    visibility: visible;
}

.sticky-company-identity {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.1rem;
    min-width: 0;
}

.sticky-company-caption {
    color: var(--p-text-muted-color);
    font-size: 0.75rem;
}

.sticky-company-identity strong {
    color: var(--p-text-color);
    font-size: 1rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.sticky-company-balances {
    display: flex;
    flex: 0 1 auto;
    flex-wrap: wrap;
    gap: 0.4rem;
    justify-content: flex-end;
    min-width: 0;
}

.sticky-company-balance {
    align-items: baseline;
    background: color-mix(in srgb, var(--p-primary-500) 8%, var(--p-content-background));
    border-radius: 8px;
    display: inline-flex;
    gap: 0.5rem;
    padding: 0.4rem 0.65rem;
    white-space: nowrap;
}

.sticky-company-balance span {
    color: var(--p-text-muted-color);
    font-size: 0.8rem;
}

.sticky-company-balance strong {
    color: var(--p-text-color);
    font-family: var(--app-font-mono);
    font-variant-numeric: tabular-nums;
    font-size: 0.9rem;
}

.account-header-actions {
    align-items: stretch;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.account-insights-grid {
    align-items: stretch;
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: 1.25rem;
}

.balance-chart-card {
    background: color-mix(in srgb, var(--p-surface-0) 96%, var(--p-primary-500) 4%);
    border: 1px solid var(--p-content-border-color);
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    min-height: 30rem;
    min-width: 0;
    padding: 1rem;
}

.balance-breakdown-card {
    background: var(--p-surface-0);
    border: 1px solid var(--p-content-border-color);
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    height: 30rem;
    min-width: 0;
    padding: 1rem;
}

.balance-breakdown-loading {
    display: grid;
    gap: 0.75rem;
}

.balance-breakdown-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
}

.balance-breakdown-scroll-footer {
    display: flex;
    justify-content: flex-end;
    min-height: 2.25rem;
}

.balance-breakdown-currency + .balance-breakdown-currency {
    border-top: 1px solid var(--p-content-border-color);
    margin-top: 1rem;
    padding-top: 1rem;
}

.balance-breakdown-total,
.balance-breakdown-line,
.balance-breakdown-movement-heading {
    align-items: baseline;
    display: flex;
    gap: 0.75rem;
    justify-content: space-between;
}

.balance-breakdown-total {
    color: var(--p-text-color);
    font-size: 1.05rem;
    font-weight: 600;
    padding-bottom: 0.65rem;
}

.balance-breakdown-total strong,
.balance-breakdown-line strong,
.balance-breakdown-movement-heading strong {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.balance-breakdown-line {
    color: var(--p-text-muted-color);
    font-size: 0.9rem;
    padding: 0.35rem 0;
}

.balance-breakdown-line strong {
    color: var(--p-text-color);
}

.balance-breakdown-line--current {
    border-bottom: 1px solid var(--p-content-border-color);
    padding-bottom: 0.75rem;
}

.balance-breakdown-list-heading {
    color: var(--p-text-muted-color);
    font-size: 0.8rem;
    font-weight: 600;
    margin: 0.8rem 0 0.4rem;
}

.balance-breakdown-empty {
    color: var(--p-text-muted-color);
    font-size: 0.85rem;
    margin: 0.4rem 0;
}

.balance-breakdown-movement {
    background: transparent;
    border: 0;
    border-radius: 8px;
    color: var(--p-text-color);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.65rem 0.5rem;
    text-align: left;
    width: 100%;
}

.balance-breakdown-movement + .balance-breakdown-movement {
    border-top: 1px solid var(--p-content-border-color);
}

.balance-breakdown-movement:hover {
    background: var(--p-surface-100);
}

.balance-breakdown-movement:focus-visible {
    outline: 2px solid var(--p-primary-500);
    outline-offset: -2px;
}

.balance-breakdown-movement-heading {
    font-size: 0.9rem;
    width: 100%;
}

.balance-breakdown-movement-name {
    align-items: center;
    display: inline-flex;
    gap: 0.35rem;
    min-width: 0;
    overflow-wrap: anywhere;
}

.balance-breakdown-movement-meta,
.balance-breakdown-movement-amounts {
    color: var(--p-text-muted-color);
}

.balance-breakdown-movement-meta,
.balance-breakdown-movement-amounts {
    font-size: 0.78rem;
    line-height: 1.4;
}

.balance-chart-header {
    align-items: flex-start;
    display: flex;
    gap: 0.75rem;
    justify-content: space-between;
    min-width: 0;
}

.balance-chart-title {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
    min-width: 0;
}

.balance-chart-range-label {
    color: var(--p-text-muted-color);
    flex: 0 1 auto;
    line-height: 1.25;
    text-align: right;
}

.balance-chart-frame {
    flex: 1 1 auto;
    min-height: 12rem;
    min-width: 0;
}

.balance-chart-window-controls {
    align-items: center;
    border-top: 1px solid var(--p-content-border-color);
    display: grid;
    gap: 0.45rem;
    grid-template-columns: auto minmax(8rem, 1fr) auto auto;
    min-width: 0;
    padding-top: 0.75rem;
}

.balance-chart-range-shell {
    --balance-chart-window-progress: 0;
    align-items: center;
    background: color-mix(in srgb, var(--p-primary-500) 12%, var(--p-surface-100));
    border-radius: 999px;
    display: flex;
    height: 0.55rem;
    min-width: 0;
    position: relative;
}

.balance-chart-range-shell::before {
    background: var(--p-primary-500);
    border-radius: inherit;
    content: '';
    inset: 0;
    position: absolute;
    transform: scaleX(var(--balance-chart-window-progress));
    transform-origin: left center;
    transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.balance-chart-range-input {
    appearance: none;
    background: transparent;
    height: 1.75rem;
    min-width: 0;
    position: relative;
    width: 100%;
    z-index: 1;
}

.balance-chart-range-input::-webkit-slider-runnable-track {
    background: transparent;
    height: 0.55rem;
}

.balance-chart-range-input::-webkit-slider-thumb {
    appearance: none;
    background: var(--p-surface-0);
    border: 2px solid var(--p-primary-500);
    border-radius: 999px;
    box-shadow: 0 0.2rem 0.55rem color-mix(in srgb, var(--p-surface-950) 18%, transparent);
    cursor: grab;
    height: 1rem;
    margin-top: -0.225rem;
    transition:
        box-shadow 160ms ease,
        transform 160ms ease;
    width: 1rem;
}

.balance-chart-range-input::-moz-range-track {
    background: transparent;
    height: 0.55rem;
}

.balance-chart-range-input::-moz-range-progress {
    background: transparent;
}

.balance-chart-range-input::-moz-range-thumb {
    background: var(--p-surface-0);
    border: 2px solid var(--p-primary-500);
    border-radius: 999px;
    box-shadow: 0 0.2rem 0.55rem color-mix(in srgb, var(--p-surface-950) 18%, transparent);
    cursor: grab;
    height: 1rem;
    transition:
        box-shadow 160ms ease,
        transform 160ms ease;
    width: 1rem;
}

.balance-chart-range-input:active::-webkit-slider-thumb {
    cursor: grabbing;
    transform: scale(1.12);
}

.balance-chart-range-input:active::-moz-range-thumb {
    cursor: grabbing;
    transform: scale(1.12);
}

.balance-chart-empty {
    align-items: center;
    border: 1px dashed var(--p-content-border-color);
    border-radius: 8px;
    display: flex;
    flex: 1 1 auto;
    justify-content: center;
    min-height: 12rem;
    padding: 1rem;
}

.account-header-balance {
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 0.95rem;
}

.account-balance-header {
    align-items: flex-start;
    display: flex;
    gap: 0.75rem;
    justify-content: space-between;
    min-width: 0;
}

.account-balance-caption {
    color: var(--account-summary-label-muted);
    display: block;
    line-height: 1.25;
    margin-top: 0.15rem;
}

.account-balance-icon {
    align-items: center;
    background: color-mix(in srgb, var(--account-summary-accent) 12%, var(--account-summary-bg));
    border-radius: 999px;
    color: var(--account-summary-label);
    display: inline-flex;
    flex: 0 0 auto;
    height: 2rem;
    justify-content: center;
    width: 2rem;
}

.movement-table-shell {
    position: relative;
}

.movement-scroll-end {
    display: flex;
    justify-content: flex-end;
    padding-top: 0.75rem;
}

.movement-scroll-end-button {
    box-shadow:
        0 1rem 2.25rem color-mix(in srgb, var(--p-surface-950) 24%, transparent),
        0 0.35rem 0.8rem color-mix(in srgb, var(--p-primary-500) 24%, transparent);
    transition:
        box-shadow 160ms ease,
        transform 160ms ease;
}

.movement-scroll-end-button:hover {
    box-shadow:
        0 1.2rem 2.6rem color-mix(in srgb, var(--p-surface-950) 30%, transparent),
        0 0.45rem 1rem color-mix(in srgb, var(--p-primary-500) 30%, transparent);
    transform: translateY(-1px);
}

.account-summary-card {
    --account-summary-accent: var(--p-primary-500);
    --account-summary-accent-bright: var(--p-primary-600);
    --account-summary-accent-soft: var(--p-primary-600);
    --account-summary-bg: var(--p-surface-50);
    --account-summary-border: color-mix(in srgb, var(--account-summary-accent) 18%, transparent);
    --account-summary-label: var(--account-summary-accent-soft);
    --account-summary-label-muted: color-mix(in srgb, var(--account-summary-label) 70%, var(--p-surface-500));
    --account-summary-value: var(--account-summary-accent-bright);
    background: var(--account-summary-bg);
    border: 1px solid var(--account-summary-border);
    color: var(--account-summary-value);
    overflow: hidden;
}

.account-summary-card--credit {
    --account-summary-accent: #62b98a;
    --account-summary-accent-bright: #27664b;
    --account-summary-accent-soft: #205f45;
    --account-summary-bg: #e5f6eb;
}

.account-summary-card--balance {
    --account-summary-accent: #27664b;
    --account-summary-accent-bright: var(--p-surface-700);
    --account-summary-accent-soft: #1f553e;
    --account-summary-bg: #eff5f0;
}

.account-summary-label {
    color: var(--account-summary-label);
}

.account-summary-label small {
    color: var(--account-summary-label-muted);
}

.account-summary-value {
    color: var(--account-summary-value);
}

:global(.app-dark) .account-summary-card {
    --account-summary-bg: var(--p-surface-900);
    --account-summary-border: var(--p-surface-700);
    --account-summary-label: var(--account-summary-accent-soft);
    --account-summary-label-muted: color-mix(in srgb, var(--account-summary-accent-soft) 72%, var(--p-surface-300));
    --account-summary-value: var(--account-summary-accent-bright);
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--p-surface-0) 7%, transparent);
}

:global(.app-dark) .account-summary-card--credit {
    --account-summary-accent: #9ce6bd;
    --account-summary-accent-bright: #9ce6bd;
    --account-summary-accent-soft: #caecd8;
}

:global(.app-dark) .account-summary-card--balance {
    --account-summary-accent: var(--p-surface-500);
    --account-summary-accent-bright: var(--p-surface-0);
    --account-summary-accent-soft: var(--p-surface-300);
}

:global(.app-dark) .balance-chart-card {
    background: var(--p-surface-900);
}

:global(.app-dark) .account-header-balance .summary-row {
    background: color-mix(in srgb, var(--account-summary-bg) 78%, var(--p-surface-900));
}

.summary-list {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    min-width: 0;
}

.summary-row {
    display: grid;
    grid-template-columns: minmax(2.75rem, auto) minmax(0, 1fr);
    align-items: baseline;
    gap: 0.75rem;
    min-width: 0;
}

.summary-currency {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2.75rem;
    border-radius: 999px;
    background: color-mix(in srgb, currentColor 10%, var(--account-summary-bg));
    color: var(--account-summary-label);
    padding: 0.15rem 0.45rem;
    font-size: 0.82rem;
    font-weight: 700;
    line-height: 1.25rem;
    white-space: nowrap;
}

:global(.app-dark) .summary-currency {
    background: color-mix(in srgb, currentColor 16%, var(--account-summary-bg));
}

.summary-amount {
    min-width: 0;
    overflow-wrap: anywhere;
    text-align: right;
    font-family: var(--app-font-mono);
    font-size: clamp(1.35rem, 2.1vw, 1.85rem);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.12;
}

.account-header-balance .summary-list {
    gap: 0.55rem;
}

.account-header-balance .summary-row {
    background: color-mix(in srgb, var(--account-summary-bg) 74%, var(--p-surface-0));
    border-radius: 8px;
    gap: 0.55rem;
    grid-template-columns: minmax(2.25rem, auto) minmax(0, 1fr);
    padding: 0.55rem 0.65rem;
}

.account-header-balance .summary-currency {
    min-width: 2.25rem;
}

.account-header-balance .summary-amount {
    font-size: clamp(1.1rem, 1.35vw, 1.4rem);
}

.movement-concept {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
}

.movement-concept-body {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
}

.movement-concept-line {
    align-items: baseline;
    display: flex;
    gap: 0.4rem;
    min-width: 0;
}

.movement-concept-name {
    color: var(--p-surface-900);
    font-size: 0.875rem;
    line-height: 1.25rem;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.movement-concept-line--with-description .movement-concept-name {
    flex: 0 1 auto;
    max-width: 45%;
}

.movement-concept-description {
    color: var(--p-surface-500);
    flex: 1 1 auto;
    font-size: 0.8125rem;
    line-height: 1.15rem;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

:global(.app-dark) .movement-concept-name {
    color: var(--p-surface-0);
}

:global(.app-dark) .movement-concept-description {
    color: var(--p-surface-400);
}

.movement-allocation-summary {
    display: flex;
    flex-direction: column;
    gap: 0.28rem;
    max-width: min(18rem, 100%);
    min-width: 0;
}

.movement-allocation-summary small {
    color: var(--p-text-muted-color);
    line-height: 1.25;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.empty-state {
    align-items: center;
    display: flex;
    min-height: 18rem;
    flex-direction: column;
    justify-content: center;
    text-align: center;
}

.empty-state i {
    color: var(--p-surface-500);
    font-size: 2rem;
    margin-bottom: 1rem;
}

:deep(.p-datatable-thead > tr > th) {
    color: var(--p-surface-500);
    font-size: 0.78rem;
    letter-spacing: 0;
    text-transform: uppercase;
}

:deep(.movement-table-shell .p-datatable-thead > tr > th) {
    background: var(--p-primary-500);
    color: #243a31;
}

:deep(.movement-table-shell .p-datatable-thead > tr > th:first-child) {
    border-radius: 8px 0 0 8px;
}

:deep(.movement-table-shell .p-datatable-thead > tr > th:last-child) {
    border-radius: 0 8px 8px 0;
}

.movement-statement-table {
    min-width: 54rem;
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
}

.movement-statement-table th,
.movement-statement-table td {
    padding: 0.9rem 1rem;
    text-align: left;
    vertical-align: middle;
}

.movement-statement-table th {
    color: var(--p-surface-500);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0;
    text-transform: uppercase;
}

.movement-statement-table td {
    border-top: 1px solid var(--p-content-border-color);
    font-size: 0.95rem;
    word-break: break-word;
}

.allocation-history-list {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.allocation-history-row {
    align-items: center;
    border: 1px solid var(--p-content-border-color);
    border-radius: 8px;
    display: grid;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr) minmax(14rem, 22rem) auto;
    min-width: 0;
    padding: 0.85rem 1rem;
}

.allocation-history-row-simple {
    grid-template-columns: minmax(0, 1fr) auto;
}

.allocation-history-main {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
}

.allocation-history-progress {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
}

.allocation-progress-meta {
    align-items: baseline;
    color: var(--p-text-muted-color);
    display: flex;
    font-family: var(--app-font-mono);
    font-size: 0.85rem;
    gap: 0.75rem;
    justify-content: space-between;
    min-width: 0;
}

.allocation-progress-meta span {
    min-width: 0;
    overflow-wrap: anywhere;
}

.allocation-progress-meta strong {
    color: var(--p-text-color);
    flex: 0 0 auto;
    font-family: var(--app-font-mono);
    font-size: 0.95rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.allocation-status-pill {
    justify-self: end;
}

.allocation-history-actions {
    align-items: center;
    display: flex;
    gap: 0.25rem;
    justify-self: end;
}

.allocation-history-empty {
    border: 1px dashed var(--p-content-border-color);
    border-radius: 8px;
    padding: 1rem;
}

@media (max-width: 720px) {
    .allocation-history-row {
        align-items: stretch;
        grid-template-columns: 1fr;
    }

    .allocation-history-actions {
        justify-self: start;
    }
}

@media (max-width: 1180px) {
    .account-insights-grid {
        grid-template-columns: 1fr;
    }

    .balance-chart-card {
        min-height: 18rem;
    }

    .balance-breakdown-card {
        height: 26rem;
    }

}

@media (min-width: 1280px) {
    .account-header-top {
        flex-direction: row;
    }
}

@media (max-width: 640px) {
    .sticky-company-summary {
        align-items: stretch;
        flex-direction: column;
        gap: 0.5rem;
    }

    .sticky-company-balances {
        flex-wrap: nowrap;
        justify-content: flex-start;
        overflow-x: auto;
    }

    .balance-chart-header {
        align-items: flex-start;
        flex-direction: column;
        gap: 0.25rem;
    }

    .balance-chart-range-label {
        text-align: left;
    }

    .balance-chart-window-controls {
        grid-template-columns: auto minmax(0, 1fr) auto;
    }

    .balance-chart-window-controls .p-button:last-child {
        grid-column: 1 / -1;
        justify-self: end;
    }
}

@media (prefers-reduced-motion: reduce) {
    .sticky-company-summary {
        transform: none;
        transition-duration: 0.01ms;
    }
}
</style>
