<script setup>
import CompanySelect from '@/components/admin/CompanySelect.vue';
import QuotePreview from '@/components/admin/QuotePreview.vue';
import QuoteRouteLinks from '@/components/admin/QuoteRouteLinks.vue';
import QuoteWizard from '@/components/admin/QuoteWizard.vue';
import AdminPaginator from '@/components/list/AdminPaginator.vue';
import AppPageHeader from '@/components/layout/AppPageHeader.vue';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

const toast = useToast();
const router = useRouter();
const rows = ref([]);
const count = ref(0);
const offset = ref(0);
const loading = ref(false);
const filterCode = ref('');
const filterContact = ref('');
const filterRoute = ref('');
const filterDateFrom = ref('');
const filterDateTo = ref('');
const filterMethod = ref(null);
const filterClientId = ref(null);
const filterDialogVisible = ref(false);
const filterDraft = reactive({ code: '', contact: '', route: '', dateFrom: '', dateTo: '', method: null, clientId: null });
const showCreate = ref(false);
const showDetail = ref(false);
const showRoute = ref(false);
const routeQuote = ref(null);
const saving = ref(false);
const detail = ref(null);
const edit = reactive({ clientId: null, regularPriceUYU: null, contactName: '', contactPhone: '', petCount: null, notes: '' });
const methods = [
    { label: 'Todas', value: null }, { label: 'Pendiente', value: 'pending' },
    { label: 'Automática', value: 'automatic' }, { label: 'Manual', value: 'manual' }
];
const money = (value) => value == null ? '—' : `$${Number(value).toLocaleString('es-UY')} UYU`;
const shortDate = (value) => {
    if (!value) return '—';
    const parts = new Intl.DateTimeFormat('es-UY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Montevideo' }).formatToParts(new Date(value));
    const get = (type) => parts.find((part) => part.type === type)?.value || '';
    const weekday = get('weekday').replace('.', '');
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${get('day')} ${get('month').replace('.', '')} ${get('year')}`;
};
const shortTime = (value) => value ? new Intl.DateTimeFormat('es-UY', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Montevideo' }).format(new Date(value)) : '';
const status = (value) => ({ pending: 'Pendiente de precio', automatic: 'Automática', manual: 'Precio manual' })[value] || value;
const detailPreview = computed(() => {
    if (!detail.value) return null;
    const price = detail.value.regular_price_uyu;
    return { ...(detail.value.estimate || {}), mapUrl: detail.value.map_url || detail.value.estimate?.mapUrl,
        sale: price == null ? null : { priceUYU: Number(price), followerPriceUYU: Number(detail.value.follower_price_uyu) } };
});

function openRoute(quote) {
    routeQuote.value = quote;
    showRoute.value = true;
}
function changePage(nextOffset) {
    offset.value = nextOffset;
    load();
}

async function load() {
    loading.value = true;
    const params = new URLSearchParams({ offset: String(offset.value), limit: '20' });
    if (filterCode.value.trim()) params.set('where[code]', filterCode.value.trim());
    if (filterContact.value.trim()) params.set('where[search]', filterContact.value.trim());
    if (filterRoute.value.trim()) params.set('where[route]', filterRoute.value.trim());
    if (filterDateFrom.value) params.set('where[date_from]', filterDateFrom.value);
    if (filterDateTo.value) params.set('where[date_to]', filterDateTo.value);
    if (filterMethod.value) params.set('where[pricing_method]', filterMethod.value);
    if (filterClientId.value) params.set('where[client_id]', filterClientId.value);
    const response = await API.get(`quotes?${params}`);
    loading.value = false;
    if (response.error) { toast.add({ severity: 'error', summary: 'No se pudieron cargar las cotizaciones', life: 3500 }); return; }
    rows.value = response.data || [];
    count.value = response.countItems || 0;
}
function openFilters() {
    Object.assign(filterDraft, { code: filterCode.value, contact: filterContact.value, route: filterRoute.value,
        dateFrom: filterDateFrom.value, dateTo: filterDateTo.value,
        method: filterMethod.value, clientId: filterClientId.value });
    filterDialogVisible.value = true;
}
function cancelFilters() {
    filterDialogVisible.value = false;
}
function applyFilters() {
    filterCode.value = filterDraft.code;
    filterContact.value = filterDraft.contact;
    filterRoute.value = filterDraft.route;
    filterDateFrom.value = filterDraft.dateFrom;
    filterDateTo.value = filterDraft.dateTo;
    filterMethod.value = filterDraft.method;
    filterClientId.value = filterDraft.clientId;
    offset.value = 0;
    filterDialogVisible.value = false;
    load();
}
function clearFilters() {
    Object.assign(filterDraft, { code: '', contact: '', route: '', dateFrom: '', dateTo: '', method: null, clientId: null });
    applyFilters();
}
function openCreate() {
    showCreate.value = true;
}
async function quoteSaved(quote) {
    showCreate.value = false;
    await load();
    openDetail(quote.id);
}
async function openDetail(id) {
    const response = await API.get(`quotes/${id}`);
    if (response.error) { toast.add({ severity: 'error', summary: 'No se pudo abrir la cotización', life: 3500 }); return; }
    detail.value = response.data;
    edit.clientId = detail.value.client_id;
    edit.contactName = detail.value.contact_name || '';
    edit.contactPhone = detail.value.contact_phone || '';
    edit.petCount = detail.value.pet_count == null ? null : Number(detail.value.pet_count);
    edit.regularPriceUYU = detail.value.regular_price_uyu == null ? null : Number(detail.value.regular_price_uyu);
    edit.notes = detail.value.notes || '';
    showDetail.value = true;
}
async function saveDetail() {
    saving.value = true;
    const enteredPrice = edit.regularPriceUYU == null ? null : Number(edit.regularPriceUYU);
    const oldPrice = detail.value.regular_price_uyu == null ? null : Number(detail.value.regular_price_uyu);
    const response = await API.patch(`quotes/${detail.value.id}`, {
        clientId: edit.clientId || null,
        ...(edit.contactName.trim() ? { contactName: edit.contactName.trim() } : {}),
        contactPhone: edit.contactPhone.trim() || null,
        petCount: edit.petCount,
        ...(enteredPrice !== oldPrice ? { regularPriceUYU: enteredPrice } : {}),
        notes: edit.notes.trim() || null });
    saving.value = false;
    if (response.error) { toast.add({ severity: 'error', summary: response.message || response.error, life: 4000 }); return; }
    detail.value = response.data;
    toast.add({ severity: 'success', summary: 'Cotización actualizada', life: 2500 });
    load();
}
function createTrip() {
    showDetail.value = false;
    router.push({ path: '/traslados', query: { quote_id: detail.value.id } });
}
onMounted(load);
</script>

<template>
    <div class="card">
        <AppPageHeader title="Cotizaciones" description="Consultas de la web y del admin, con su precio y traslado asociado.">
            <template #actions><div class="flex gap-2"><Button label="Filtrar" icon="pi pi-filter" outlined @click="openFilters" /><Button label="+ Cotización" @click="openCreate" /></div></template>
        </AppPageHeader>
        <DataTable :value="rows" :loading="loading" dataKey="id" stripedRows scrollable emptyMessage="Todavía no hay cotizaciones.">
            <Column field="code" header="Código"><template #body="{ data }"><Button :label="data.code" link @click="openDetail(data.id)" /></template></Column>
            <Column field="contact_name" header="Contacto"><template #body="{ data }"><strong>{{ data.contact_name || data.client_name || 'Sin identificar' }}</strong><small v-if="data.contact_phone" class="quote-time">{{ data.contact_phone }}</small></template></Column>
            <Column field="created_at" header="Creada"><template #body="{ data }"><span class="quote-date">{{ shortDate(data.created_at) }}</span><small class="quote-time">{{ shortTime(data.created_at) }}</small></template></Column>
            <Column field="departure_at" header="Salida"><template #body="{ data }"><span class="quote-date">{{ shortDate(data.departure_at) }}</span><small class="quote-time">{{ shortTime(data.departure_at) }}</small></template></Column>
            <Column header="Recorrido"><template #body="{ data }"><Button label="Ver recorrido" icon="pi pi-map" link @click="openRoute(data)" /></template></Column>
            <Column field="pricing_method" header="Precio"><template #body="{ data }"><Tag :value="status(data.pricing_method)" :severity="data.pricing_method === 'pending' ? 'warn' : 'success'" /></template></Column>
            <Column field="regular_price_uyu" header="Importe"><template #body="{ data }">{{ money(data.regular_price_uyu) }}</template></Column>
            <Column field="trip_id" header="Traslado"><template #body="{ data }">{{ data.trip_id || '—' }}</template></Column>
        </DataTable>
        <AdminPaginator :pageSize="20" :offset="offset" :countItems="count" :countItemsOnPage="rows.length" :action="changePage" />
    </div>

    <Dialog :visible="filterDialogVisible" header="Filtrar cotizaciones" modal :closable="false" class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '680px' }">
        <div class="grid gap-4 sm:grid-cols-2">
            <div><label for="quote-filter-code" class="mb-1 block font-medium">Código</label><InputText id="quote-filter-code" v-model="filterDraft.code" class="w-full" @keyup.enter="applyFilters" /></div>
            <div><label for="quote-filter-contact" class="mb-1 block font-medium">Nombre o teléfono</label><InputText id="quote-filter-contact" v-model="filterDraft.contact" class="w-full" @keyup.enter="applyFilters" /></div>
            <div><label for="quote-filter-route" class="mb-1 block font-medium">Origen o destino</label><InputText id="quote-filter-route" v-model="filterDraft.route" class="w-full" @keyup.enter="applyFilters" /></div>
            <div><label for="quote-filter-from" class="mb-1 block font-medium">Salida desde</label><input id="quote-filter-from" v-model="filterDraft.dateFrom" type="date" class="w-full rounded border border-surface-300 p-2" /></div>
            <div><label for="quote-filter-to" class="mb-1 block font-medium">Salida hasta</label><input id="quote-filter-to" v-model="filterDraft.dateTo" type="date" class="w-full rounded border border-surface-300 p-2" /></div>
            <div><label for="quote-filter-method" class="mb-1 block font-medium">Estado del precio</label><Select id="quote-filter-method" v-model="filterDraft.method" :options="methods" optionLabel="label" optionValue="value" class="w-full" /></div>
            <div><CompanySelect :value="filterDraft.clientId" label="Cliente" :showTaxId="false" @updateValue="filterDraft.clientId = $event" /></div>
        </div>
        <template #footer>
            <Button label="Limpiar filtros" icon="pi pi-filter-slash" severity="secondary" text @click="clearFilters" />
            <Button label="Cancelar" icon="pi pi-times" text @click="cancelFilters" />
            <Button label="Filtrar" icon="pi pi-filter" @click="applyFilters" />
        </template>
    </Dialog>

    <QuoteWizard v-if="showCreate" @closed="showCreate = false" @saved="quoteSaved" />

    <Dialog v-model:visible="showRoute" :header="routeQuote ? `Recorrido · ${routeQuote.code}` : 'Recorrido'" modal class="w-[calc(100vw-2rem)]" :style="{ maxWidth: '680px' }">
        <div v-if="routeQuote" class="route-dialog">
            <p class="route-dialog-date">Salida · {{ shortDate(routeQuote.departure_at) }} · {{ shortTime(routeQuote.departure_at) }}</p>
            <ol class="route-dialog-stops">
                <li><span>Origen</span><strong>{{ routeQuote.origin_address }}</strong></li>
                <li><span>Destino</span><strong>{{ routeQuote.destination_address }}</strong></li>
                <li v-if="routeQuote.round_trip"><span>Final de la vuelta</span><strong>{{ routeQuote.return_address || routeQuote.origin_address }}</strong></li>
            </ol>
            <QuoteRouteLinks :mapUrl="routeQuote.map_url || routeQuote.estimate?.mapUrl || ''" :origin="routeQuote.origin_address" :originPlaceId="routeQuote.origin_place_id || ''" :destination="routeQuote.destination_address" :destinationPlaceId="routeQuote.destination_place_id || ''" :returnAddress="routeQuote.return_address || ''" :returnPlaceId="routeQuote.return_place_id || ''" :roundTrip="routeQuote.round_trip" />
        </div>
        <template #footer><Button label="Cerrar" text @click="showRoute = false" /><Button v-if="routeQuote" label="Ver cotización" icon="pi pi-file" @click="showRoute = false; openDetail(routeQuote.id)" /></template>
    </Dialog>

    <Dialog v-model:visible="showDetail" :header="detail ? `Cotización ${detail.code}` : 'Cotización'" modal class="w-[calc(100vw-2rem)] quote-detail-dialog" :style="{ maxWidth: '920px' }">
        <div v-if="detail && detailPreview" class="quote-detail">
            <div class="quote-detail-meta">
                <Tag :value="detail.source === 'web' ? 'Web' : 'Admin'" severity="secondary" />
                <Tag :value="status(detail.pricing_method)" :severity="detail.pricing_method === 'pending' ? 'warn' : 'success'" />
                <span v-if="detail.trip_id">Traslado #{{ detail.trip_id }}</span>
            </div>
            <QuotePreview :estimate="detailPreview" :origin="detail.origin_address" :originPlaceId="detail.origin_place_id || ''" :destination="detail.destination_address" :destinationPlaceId="detail.destination_place_id || ''" :returnAddress="detail.return_address || ''" :returnPlaceId="detail.return_place_id || ''" :departure="new Date(detail.departure_at)" :roundTrip="detail.round_trip" :waitMinutes="detail.round_trip ? 60 + Number(detail.extra_wait_minutes || 0) : 0" :warning="detail.pricing_note || ''" />
            <section class="quote-detail-edit">
                <h4>Datos y seguimiento</h4>
                <div class="quote-detail-fields">
                    <div class="quote-detail-field"><label for="quote-contact-name">Nombre de contacto</label><InputText id="quote-contact-name" v-model="edit.contactName" maxlength="120" /></div>
                    <div class="quote-detail-field"><label for="quote-contact-phone">Teléfono o WhatsApp</label><InputText id="quote-contact-phone" v-model="edit.contactPhone" maxlength="50" /></div>
                    <div class="quote-detail-field"><span>Mascotas</span><strong>{{ detail.pets_description }}</strong></div>
                    <div class="quote-detail-field"><label for="quote-pet-count">Cantidad de mascotas</label><InputNumber inputId="quote-pet-count" v-model="edit.petCount" :min="1" :max="4" :useGrouping="false" fluid /></div>
                    <div class="quote-detail-field"><span>Traslado</span><strong>{{ detail.trip_id ? `#${detail.trip_id}` : 'Sin vincular' }}</strong></div>
                    <div class="quote-detail-field"><CompanySelect :value="edit.clientId" :selectedName="detail.client_name" label="Cliente (opcional)" :showTaxId="false" @updateValue="edit.clientId = $event" /></div>
                    <div class="quote-detail-field"><label for="quote-price">Precio regular confirmado (UYU)</label><InputNumber inputId="quote-price" v-model="edit.regularPriceUYU" :min="0" :max="10000000" :minFractionDigits="0" :maxFractionDigits="0" fluid /></div>
                    <div class="quote-detail-field quote-detail-full"><label for="quote-detail-notes">Notas</label><Textarea id="quote-detail-notes" v-model="edit.notes" class="w-full" rows="3" /></div>
                </div>
            </section>
        </div>
        <template #footer><Button label="Cerrar" text @click="showDetail = false" /><Button v-if="detail && !detail.trip_id" label="Crear traslado" outlined icon="pi pi-car" @click="createTrip" /><Button label="Guardar cambios" icon="pi pi-save" :loading="saving" @click="saveDetail" /></template>
    </Dialog>
</template>

<style scoped>
.quote-date { display: block; white-space: nowrap; font-weight: 700; }
.quote-time { display: block; color: var(--p-text-muted-color); font-size: .78rem; }
.route-dialog { display: grid; gap: 1.25rem; }
.route-dialog-date { margin: 0; color: #456455; font-weight: 700; }
.route-dialog-stops { display: grid; gap: 1rem; margin: 0; padding: 0 0 0 1.5rem; }
.route-dialog-stops li { padding-left: .3rem; }
.route-dialog-stops span, .quote-detail-field > span, .quote-detail-field > label { display: block; color: #456455; font-size: .82rem; font-weight: 800; }
.route-dialog-stops strong { display: block; color: #243a31; line-height: 1.4; }
.quote-detail { display: grid; gap: 1.5rem; }
.quote-detail-meta { display: flex; align-items: center; flex-wrap: wrap; gap: .6rem; }
.quote-detail-meta > span { color: #456455; font-weight: 700; }
.quote-detail-edit { padding: 1.25rem; border: 1px solid #d5e8dc; border-radius: 14px; background: #f8fcf9; }
.quote-detail-edit h4 { margin: 0 0 1rem; color: #243a31; font-size: 1.15rem; font-weight: 800; }
.quote-detail-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
.quote-detail-field { display: flex; min-width: 0; flex-direction: column; gap: .4rem; }
.quote-detail-field strong { overflow-wrap: anywhere; color: #243a31; }
.quote-detail-full { grid-column: 1 / -1; }
@media (max-width: 640px) { .quote-detail-fields { grid-template-columns: 1fr; } }
</style>
