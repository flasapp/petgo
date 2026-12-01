<script setup>
import AllocationProgressBar from '@/components/admin/AllocationProgressBar.vue';
import MovementTypeArrow from '@/components/admin/MovementTypeArrow.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import { computed } from 'vue';

const props = defineProps({
    visible: { type: Boolean, required: true },
    movement: { type: Object, default: null },
    allocations: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    showEdit: { type: Boolean, default: true }
});

const emit = defineEmits(['closed', 'edit', 'view-movement']);

const currentMovement = computed(() => props.movement || null);
const activeAllocations = computed(() => props.allocations.filter((allocation) => allocation.status !== 'deleted'));
const movementCurrency = computed(() => {
    const movement = currentMovement.value;

    if (!movement) return { id: null, name: 'Moneda', symbol: '$' };
    if (movement.currency) return movement.currency;

    return {
        id: movement.currency_id,
        name: movement.currency_name || 'Moneda',
        symbol: movement.currency_symbol || '$'
    };
});
const movementAmount = computed(() => Number(currentMovement.value?.amount || 0));
const appliedAmount = computed(() => roundMoney(activeAllocations.value.reduce((total, allocation) => total + Number(allocation.amount || 0), 0)));
const openAmount = computed(() => Math.max(0, roundMoney(movementAmount.value - appliedAmount.value)));
const shouldShowAllocationProgress = computed(() => currentMovement.value?.type === 'H');
const allocationStatus = computed(() => {
    const movement = currentMovement.value;

    if (!movement) return '-';

    if (movement.type === 'H') {
        if (appliedAmount.value <= 0) return 'A cuenta';
        return openAmount.value > 0 ? 'Parcial' : 'Aplicado';
    }

    if (appliedAmount.value <= 0) return 'Pendiente';
    return openAmount.value > 0 ? 'Parcial' : 'Saldado';
});
const conceptName = computed(() => currentMovement.value?.conceptName || currentMovement.value?.concept_name || 'Sin concepto');
const movementDescription = computed(() => currentMovement.value?.description?.trim() || '');
const companyLabel = computed(() => {
    const movement = currentMovement.value;
    const code = movement?.company_legacy_code ?? movement?.empresa_id;
    const name = movement?.company_name;

    if (!movement) return 'Cliente';
    if (!name) return code ? `Cliente ${code}` : 'Cliente';

    return `${code} - ${name}`;
});
const valueDate = computed(() => currentMovement.value?.valueDate ?? currentMovement.value?.value_date);
const createdByName = computed(() => currentMovement.value?.createdByName ?? currentMovement.value?.created_by_name ?? null);
const creationDescription = computed(() => {
    if (!currentMovement.value) return '';

    return `Creado por ${createdByName.value || '—'} el ${formatDateTime(currentMovement.value.createdAt || currentMovement.value.created_at)}`;
});

function closeDialog() {
    emit('closed');
}

function editMovement() {
    if (!currentMovement.value) return;
    emit('edit', currentMovement.value);
}

function viewCounterpartyMovement(allocation) {
    const movement = allocationCounterparty(allocation);

    if (!movement?.id) return;

    emit('view-movement', movement);
}

function roundMoney(value) {
    return Number((Number(value) || 0).toFixed(2));
}

function money(amount, currency = movementCurrency.value) {
    return `${currency?.symbol || '$'} ${Number(amount || 0).toLocaleString('es-UY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatDate(value) {
    if (!value) return '-';

    const payload = typeof value === 'string' ? value.slice(0, 10) : value;
    const date = payload instanceof Date ? payload : new Date(`${payload}T00:00:00`);

    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleDateString('es-UY');
}

function formatDateTime(value) {
    if (!value) return '-';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleString('es-UY', {
        timeZone: 'America/Montevideo',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function movementTypeLabel(movement = currentMovement.value) {
    return movement?.type === 'H' ? 'Haber' : 'Debe';
}

function movementToneClass(movement = currentMovement.value) {
    return movement?.type === 'D' ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400';
}

function movementBadgeClass(movement = currentMovement.value) {
    return movement?.type === 'D' ? 'bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400' : 'bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400';
}

function signedMoney() {
    const sign = currentMovement.value?.type === 'D' ? '+' : '-';

    return `${sign}${money(movementAmount.value)}`;
}

function allocationCounterparty(allocation) {
    if (!currentMovement.value) return null;
    return currentMovement.value.type === 'H' ? allocation.debitMovement : allocation.creditMovement;
}

function allocationTitle(allocation) {
    const movement = allocationCounterparty(allocation);
    if (!movement) return 'Movimiento';

    return `${movement.concept_name || 'Sin concepto'} - #${movement.id}`;
}

function allocationDescription(allocation) {
    return allocationCounterparty(allocation)?.description?.trim() || '';
}

function allocationSubtitle(allocation) {
    const movement = allocationCounterparty(allocation);
    if (!movement) return '';

    return `${formatDate(movement.date)} - ${movement.currency_name}`;
}

function allocationStatusClass(allocation) {
    return allocation?.status === 'deleted' ? 'bg-surface-100 text-surface-500 dark:bg-surface-800 dark:text-surface-300' : 'bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400';
}

function allocationCounterpartyAmount(allocation) {
    return Number(allocationCounterparty(allocation)?.amount || 0);
}

function allocationProgressPercent(allocation) {
    const total = allocationCounterpartyAmount(allocation);

    if (total <= 0) return 0;

    return Math.min(100, Math.max(0, (Number(allocation.amount || 0) / total) * 100));
}

function allocationProgressLabel(allocation) {
    return `${money(allocation.amount)} de ${money(allocationCounterpartyAmount(allocation))}`;
}

function allocationRemainingLabel(allocation) {
    const remaining = Math.max(0, allocationCounterpartyAmount(allocation) - Number(allocation.amount || 0));

    return money(remaining);
}

function allocationProgressMeterLabel(allocation) {
    return `Aplicado ${allocationProgressLabel(allocation)}. Quedan ${allocationRemainingLabel(allocation)}.`;
}

function allocationDetailButtonLabel(allocation) {
    return `Ver detalle de ${allocationTitle(allocation)}`;
}
</script>

<template>
    <Dialog :visible="visible" modal class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '820px' }" @update:visible="closeDialog">
        <template #header>
            <AppPageHeader title="Detalle del movimiento" :description="creationDescription" />
        </template>
        <div v-if="currentMovement" class="flex flex-col gap-5">
            <section class="border-b border-surface-200 pb-5 dark:border-surface-700">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div class="movement-detail-concept">
                        <MovementTypeArrow :type="currentMovement.type" size="lg" />
                        <div class="flex min-w-0 flex-col">
                            <p class="m-0 truncate text-xl font-semibold text-surface-900 dark:text-surface-0">{{ conceptName }}</p>
                            <p v-if="movementDescription" class="m-0 text-sm text-surface-600 dark:text-surface-300">{{ movementDescription }}</p>
                            <p class="m-0 text-sm text-surface-500 dark:text-surface-400">{{ companyLabel }}</p>
                            <p class="m-0 text-sm text-surface-500 dark:text-surface-400">{{ movementCurrency.name }} - {{ movementTypeLabel() }}</p>
                        </div>
                    </div>
                    <div class="text-left sm:text-right">
                        <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-400">Movimiento</p>
                        <p class="m-0 font-money text-2xl font-semibold" :class="movementToneClass()">{{ signedMoney() }}</p>
                    </div>
                </div>
            </section>

            <section class="grid gap-3 sm:grid-cols-2">
                <div class="kpi-card flex min-h-24 flex-col justify-center gap-2 rounded-lg bg-green-50 p-4 dark:bg-green-200">
                    <p class="m-0 text-sm font-medium text-green-600">Aplicado</p>
                    <p class="m-0 font-money text-2xl font-normal text-green-700">{{ money(appliedAmount) }}</p>
                </div>
                <div class="kpi-card flex min-h-24 flex-col justify-center gap-2 rounded-lg bg-surface-50 p-4 dark:bg-surface-800">
                    <p class="m-0 text-sm font-medium text-surface-500 dark:text-surface-300">{{ currentMovement.type === 'H' ? 'A cuenta' : 'Pendiente' }}</p>
                    <p class="m-0 font-money text-2xl font-normal" :class="movementToneClass()">{{ money(openAmount) }}</p>
                </div>
            </section>

            <section class="flex flex-col gap-3">
                <div class="flex items-center justify-between gap-3">
                    <h3 class="m-0 text-lg font-semibold text-surface-900 dark:text-surface-0">Movimiento seleccionado</h3>
                    <span class="rounded-full px-3 py-1 text-sm font-medium" :class="movementBadgeClass()">{{ movementTypeLabel() }}</span>
                </div>
                <div class="overflow-x-auto rounded-lg border border-surface-200 dark:border-surface-700">
                    <table class="movement-detail-table">
                        <thead>
                            <tr>
                                <th>Fecha valor</th>
                                <th>Concepto</th>
                                <th>Descripcion</th>
                                <th>Tipo</th>
                                <th>Importe</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>{{ formatDate(valueDate) }}</td>
                                <td>{{ conceptName }}</td>
                                <td>{{ movementDescription || '-' }}</td>
                                <td>{{ movementTypeLabel() }}</td>
                                <td class="amount" :class="movementToneClass()">{{ money(movementAmount) }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section class="flex flex-col gap-3">
                <div class="flex items-center justify-between gap-3">
                    <h3 class="m-0 text-lg font-semibold text-surface-900 dark:text-surface-0">{{ currentMovement.type === 'H' ? 'Aplicado a' : 'Pagado con' }}</h3>
                    <span class="rounded-full px-3 py-1 text-sm font-medium" :class="movementBadgeClass()">{{ allocationStatus }}</span>
                </div>

                <div v-if="loading" class="allocation-history-list" aria-busy="true">
                    <Skeleton v-for="index in 3" :key="index" height="3.75rem" />
                </div>
                <div v-else-if="allocations.length" class="allocation-history-list">
                    <article v-for="allocation in allocations" :key="allocation.id" class="allocation-history-row" :class="{ 'allocation-history-row-simple': !shouldShowAllocationProgress }">
                        <div class="allocation-history-main">
                            <span class="truncate font-medium text-surface-900 dark:text-surface-0">{{ allocationTitle(allocation) }}</span>
                            <small v-if="allocationDescription(allocation)" class="truncate text-surface-500">{{ allocationDescription(allocation) }}</small>
                            <small class="text-surface-500">{{ allocationSubtitle(allocation) }}</small>
                        </div>
                        <div v-if="shouldShowAllocationProgress" class="allocation-history-progress">
                            <div class="allocation-progress-meta">
                                <span>{{ allocationProgressLabel(allocation) }}</span>
                                <strong>{{ allocationRemainingLabel(allocation) }}</strong>
                            </div>
                            <AllocationProgressBar :percent="allocationProgressPercent(allocation)" :label="allocationProgressMeterLabel(allocation)" />
                        </div>
                        <div class="allocation-history-actions">
                            <small class="allocation-status-pill rounded-full px-2 py-1 text-xs font-semibold" :class="allocationStatusClass(allocation)">{{ allocation.status === 'deleted' ? 'Historico' : 'Activo' }}</small>
                            <Button icon="pi pi-eye" text rounded severity="secondary" :aria-label="allocationDetailButtonLabel(allocation)" @click="viewCounterpartyMovement(allocation)" />
                        </div>
                    </article>
                </div>
                <div v-else class="allocation-history-empty">
                    <p class="m-0 font-medium text-surface-700 dark:text-surface-100">Sin aplicaciones registradas</p>
                    <p class="m-0 text-sm text-surface-500 dark:text-surface-400">{{ currentMovement.sourceSystem === 'legacy' ? 'No hay aplicaciones históricas registradas en este sistema.' : currentMovement.type === 'H' ? 'Este Haber está a cuenta.' : 'Este Debe aún no fue pagado.' }}</p>
                </div>
            </section>
        </div>

        <template #footer>
            <Button v-if="showEdit" label="Editar" icon="pi pi-pencil" severity="secondary" outlined @click="editMovement" />
            <Button label="Cerrar" icon="pi pi-times" @click="closeDialog" />
        </template>
    </Dialog>
</template>

<style scoped>
.amount {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}

.movement-detail-concept {
    align-items: center;
    display: flex;
    gap: 0.75rem;
    min-width: 0;
}

.movement-detail-table {
    border-collapse: collapse;
    min-width: 44rem;
    table-layout: fixed;
    width: 100%;
}

.movement-detail-table th,
.movement-detail-table td {
    padding: 0.9rem 1rem;
    text-align: left;
    vertical-align: middle;
}

.movement-detail-table th {
    color: var(--p-surface-500);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0;
    text-transform: uppercase;
}

.movement-detail-table td {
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
</style>
