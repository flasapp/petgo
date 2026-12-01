<script setup>
import CompanySelect from '@/components/admin/CompanySelect.vue';
import QuotePreview from '@/components/admin/QuotePreview.vue';
import API from '@/service/Api.service';
import { useToast } from 'primevue/usetoast';
import { onBeforeUnmount, reactive, ref } from 'vue';

const emit = defineEmits(['closed', 'saved']);
const toast = useToast();
const activeStep = ref(1);
const form = reactive({ origin: null, destination: null, return: null, departureAt: null,
    roundTrip: false, extraWaitMinutes: 0, petsDescription: '', petCount: null,
    contactName: '', contactPhone: '', clientId: null, notes: '' });
const returnEdited = ref(false);
const suggestions = reactive({ origin: [], destination: [], return: [] });
const requestVersions = { origin: 0, destination: 0, return: 0 };
const searching = reactive({ origin: false, destination: false, return: false });
const errors = reactive({ origin: '', destination: '', return: '', departureAt: '', extraWaitMinutes: '',
    petsDescription: '', petCount: '', contactName: '' });
const preview = ref(null);
const simulationToken = ref(null);
const previewWarning = ref('');
const estimating = ref(false);
const saving = ref(false);
const minimumDeparture = ref(nextHalfHour());

function nextHalfHour() {
    const date = new Date();
    date.setSeconds(0, 0);
    date.setMinutes(date.getMinutes() + (30 - date.getMinutes() % 30) % 30);
    if (date.getTime() < Date.now()) date.setMinutes(date.getMinutes() + 30);
    return date;
}

function placeId(value) {
    return value && typeof value === 'object' && value.id ? value.id : null;
}

function placeLabel(value) {
    return typeof value === 'string' ? value.trim() : value?.label?.trim() || '';
}

function invalidatePreview() {
    preview.value = null;
    simulationToken.value = null;
    previewWarning.value = '';
}

function addressChanged(key, value) {
    requestVersions[key] += 1;
    if (!placeId(value)) suggestions[key] = [];
    searching[key] = false;
    errors[key] = '';
    if (key === 'origin' && !returnEdited.value) {
        requestVersions.return += 1;
        suggestions.return = [];
        form.return = placeId(value) ? value : null;
        errors.return = '';
    }
    if (key === 'return') returnEdited.value = true;
    invalidatePreview();
}

function roundTripChanged(value) {
    returnEdited.value = false;
    form.return = value && placeId(form.origin) ? form.origin : null;
    errors.return = '';
    invalidatePreview();
}

async function searchAddress(key, query) {
    const normalized = query.trim();
    if ((normalized.match(/\p{L}/gu)?.length ?? 0) < 3) return;
    const version = ++requestVersions[key];
    searching[key] = true;
    const response = await API.get(`quotes/places?q=${encodeURIComponent(normalized)}`);
    if (version !== requestVersions[key] || placeLabel(form[key]) !== normalized) return;
    searching[key] = false;
    suggestions[key] = response.error ? [] : response.data?.suggestions || [];
    if (response.error) toast.add({ severity: 'warn', summary: 'No se pudieron buscar direcciones', detail: response.message, life: 3500 });
}

function clearErrors() {
    Object.keys(errors).forEach((key) => { errors[key] = ''; });
}

function validateRoute() {
    clearErrors();
    minimumDeparture.value = nextHalfHour();
    if (!placeId(form.origin)) errors.origin = 'Elegí una dirección de las sugerencias de Google.';
    if (!placeId(form.destination)) errors.destination = 'Elegí una dirección de las sugerencias de Google.';
    if (!(form.departureAt instanceof Date) || Number.isNaN(form.departureAt.getTime())
        || form.departureAt < minimumDeparture.value || form.departureAt.getMinutes() % 30 !== 0) {
        errors.departureAt = 'Elegí una salida futura en intervalos de 30 minutos.';
    }
    if (form.roundTrip) {
        if (!placeId(form.return)) errors.return = 'Elegí el final de la vuelta entre las sugerencias de Google.';
        const wait = Number(form.extraWaitMinutes);
        if (!Number.isSafeInteger(wait) || wait < 0 || wait > 1380 || wait % 30 !== 0) {
            errors.extraWaitMinutes = 'Indicá minutos adicionales de a 30, desde 0.';
        }
    }
    return !Object.values(errors).some(Boolean);
}

function continueToDetails() {
    if (validateRoute()) activeStep.value = 2;
}

function routeInput() {
    const departure = form.departureAt;
    const pad = (value) => String(value).padStart(2, '0');
    return {
        originId: placeId(form.origin), destinationId: placeId(form.destination),
        returnId: form.roundTrip ? placeId(form.return) : undefined,
        departureDate: `${departure.getFullYear()}-${pad(departure.getMonth() + 1)}-${pad(departure.getDate())}`,
        departureTime: `${pad(departure.getHours())}:${pad(departure.getMinutes())}`,
        roundTrip: form.roundTrip,
        waitMinutes: form.roundTrip ? 60 + Number(form.extraWaitMinutes) : 0
    };
}

async function simulate() {
    if (!validateRoute()) { activeStep.value = 1; return; }
    errors.petsDescription = form.petsDescription.trim() ? '' : 'Indicá las mascotas que viajan.';
    errors.contactName = form.contactName.trim() ? '' : 'Indicá el nombre de quien consulta.';
    errors.petCount = Number.isInteger(form.petCount) && form.petCount >= 1 && form.petCount <= 4 ? '' : 'Indicá entre 1 y 4 mascotas.';
    if (errors.petsDescription || errors.contactName || errors.petCount) return;
    estimating.value = true;
    const response = await API.post('quotes/estimate', routeInput());
    estimating.value = false;
    if (response.error) {
        preview.value = { sale: null };
        simulationToken.value = null;
        previewWarning.value = `${response.message || 'No se pudo calcular el precio.'} Al guardar volveremos a intentar el cálculo. Si falla, quedará pendiente de precio manual.`;
    } else {
        preview.value = response.data;
        simulationToken.value = response.data.simulationToken;
        previewWarning.value = response.data.sale ? '' : 'El recorrido requiere confirmación manual del precio.';
    }
    activeStep.value = 3;
}

async function save() {
    if (!preview.value || !validateRoute() || !form.petsDescription.trim() || !form.contactName.trim()
        || !Number.isInteger(form.petCount) || form.petCount < 1 || form.petCount > 4) return;
    saving.value = true;
    const route = routeInput();
    const response = await API.post('quotes', {
        ...route,
        originAddress: placeLabel(form.origin), destinationAddress: placeLabel(form.destination),
        returnAddress: form.roundTrip ? placeLabel(form.return) : null,
        petsDescription: form.petsDescription.trim(),
        petCount: form.petCount, contactName: form.contactName.trim(),
        contactPhone: form.contactPhone.trim() || null,
        clientId: form.clientId || null,
        simulationToken: simulationToken.value || undefined,
        notes: form.notes.trim() || null
    });
    saving.value = false;
    if (response.error) {
        toast.add({ severity: 'error', summary: 'No se pudo guardar la cotización', detail: response.message, life: 4500 });
        return;
    }
    emit('saved', response.data);
}

onBeforeUnmount(() => Object.keys(requestVersions).forEach((key) => { requestVersions[key] += 1; }));
</script>

<template>
    <Dialog :visible="true" header="Cotización" modal class="w-[calc(100vw-2rem)] quote-wizard-dialog" :style="{ maxWidth: '860px' }" @update:visible="(value) => { if (!value) emit('closed'); }">
        <Stepper v-model:value="activeStep" linear>
            <StepList>
                <Step :value="1">Viaje</Step>
                <Step :value="2">Extras</Step>
                <Step :value="3">Resultado</Step>
            </StepList>
            <StepPanels>
                <StepPanel :value="1">
                    <p class="wizard-intro">Completá el recorrido y la salida para calcular el costo.</p>
                    <div class="wizard-fields">
                        <div class="wizard-field">
                            <label for="wizard-origin">Origen <span aria-hidden="true">*</span></label>
                            <AutoComplete inputId="wizard-origin" v-model="form.origin" :suggestions="suggestions.origin" optionLabel="label" :delay="700" :minLength="3" fluid appendTo="body" :loading="searching.origin" :invalid="Boolean(errors.origin)" placeholder="Dirección, número o lugar" @update:modelValue="addressChanged('origin', $event)" @complete="searchAddress('origin', $event.query)">
                                <template #option="{ option }">{{ option.label }}</template>
                                <template #footer><img class="google-attribution" src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Con tecnología de Google" /></template>
                            </AutoComplete>
                            <small v-if="errors.origin" class="wizard-error">{{ errors.origin }}</small>
                        </div>
                        <div class="wizard-field">
                            <label for="wizard-destination">Destino <span aria-hidden="true">*</span></label>
                            <AutoComplete inputId="wizard-destination" v-model="form.destination" :suggestions="suggestions.destination" optionLabel="label" :delay="700" :minLength="3" fluid appendTo="body" :loading="searching.destination" :invalid="Boolean(errors.destination)" placeholder="Dirección, número o lugar" @update:modelValue="addressChanged('destination', $event)" @complete="searchAddress('destination', $event.query)">
                                <template #option="{ option }">{{ option.label }}</template>
                                <template #footer><img class="google-attribution" src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Con tecnología de Google" /></template>
                            </AutoComplete>
                            <small v-if="errors.destination" class="wizard-error">{{ errors.destination }}</small>
                        </div>
                        <div class="wizard-field">
                            <label for="wizard-departure">Fecha y hora de salida <span aria-hidden="true">*</span></label>
                            <DatePicker inputId="wizard-departure" v-model="form.departureAt" showTime :stepMinute="30" hourFormat="24" dateFormat="dd/mm/yy" :minDate="minimumDeparture" :manualInput="false" showIcon iconDisplay="input" fluid :invalid="Boolean(errors.departureAt)" @update:modelValue="invalidatePreview" />
                            <small v-if="errors.departureAt" class="wizard-error">{{ errors.departureAt }}</small>
                        </div>
                        <div class="wizard-field">
                            <label for="wizard-round-trip">Tipo de viaje <span aria-hidden="true">*</span></label>
                            <div class="round-trip-choice"><Checkbox inputId="wizard-round-trip" v-model="form.roundTrip" binary @update:modelValue="roundTripChanged" /><label for="wizard-round-trip">Ida y vuelta</label></div>
                            <small>Desmarcado: solo ida.</small>
                        </div>
                        <template v-if="form.roundTrip">
                            <div class="wizard-field">
                                <label for="wizard-wait">Espera adicional (minutos)</label>
                                <InputNumber inputId="wizard-wait" v-model="form.extraWaitMinutes" :min="0" :max="1380" :step="30" :useGrouping="false" fluid :invalid="Boolean(errors.extraWaitMinutes)" @update:modelValue="invalidatePreview" />
                                <small>La primera hora está incluida.</small>
                                <small v-if="errors.extraWaitMinutes" class="wizard-error">{{ errors.extraWaitMinutes }}</small>
                            </div>
                            <div class="wizard-field">
                                <label for="wizard-return">¿Dónde termina la vuelta? <span aria-hidden="true">*</span></label>
                                <AutoComplete inputId="wizard-return" v-model="form.return" :suggestions="suggestions.return" optionLabel="label" :delay="700" :minLength="3" fluid appendTo="body" :loading="searching.return" :invalid="Boolean(errors.return)" placeholder="Elegí una dirección" @update:modelValue="addressChanged('return', $event)" @complete="searchAddress('return', $event.query)">
                                    <template #option="{ option }">{{ option.label }}</template>
                                    <template #footer><img class="google-attribution" src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Con tecnología de Google" /></template>
                                </AutoComplete>
                                <small>Por defecto, vuelve al origen. Podés elegir otro lugar.</small>
                                <small v-if="errors.return" class="wizard-error">{{ errors.return }}</small>
                            </div>
                        </template>
                    </div>
                    <div class="wizard-actions"><Button label="Cancelar" text @click="emit('closed')" /><Button label="Continuar" icon="pi pi-arrow-right" iconPos="right" @click="continueToDetails" /></div>
                </StepPanel>
                <StepPanel :value="2">
                    <p class="wizard-intro">Estos datos completan la cotización y no modifican el cálculo.</p>
                    <div class="wizard-fields">
                        <div class="wizard-field">
                            <label for="wizard-contact-name">Nombre de contacto <span aria-hidden="true">*</span></label>
                            <InputText id="wizard-contact-name" v-model="form.contactName" maxlength="120" class="w-full" :invalid="Boolean(errors.contactName)" @input="errors.contactName = ''" />
                            <small v-if="errors.contactName" class="wizard-error">{{ errors.contactName }}</small>
                        </div>
                        <div class="wizard-field">
                            <label for="wizard-contact-phone">Teléfono o WhatsApp (opcional)</label>
                            <InputText id="wizard-contact-phone" v-model="form.contactPhone" maxlength="50" class="w-full" />
                        </div>
                        <div class="wizard-field">
                            <label for="wizard-pets">Mascotas <span aria-hidden="true">*</span></label>
                            <InputText id="wizard-pets" v-model="form.petsDescription" class="w-full" maxlength="1000" placeholder="Ej.: 1 perro y 1 gato" :invalid="Boolean(errors.petsDescription)" @input="errors.petsDescription = ''" />
                            <small v-if="errors.petsDescription" class="wizard-error">{{ errors.petsDescription }}</small>
                        </div>
                        <div class="wizard-field">
                            <label for="wizard-pet-count">Cantidad de mascotas <span aria-hidden="true">*</span></label>
                            <InputNumber inputId="wizard-pet-count" v-model="form.petCount" :min="1" :max="4" :useGrouping="false" fluid :invalid="Boolean(errors.petCount)" @update:modelValue="errors.petCount = ''" />
                            <small v-if="errors.petCount" class="wizard-error">{{ errors.petCount }}</small>
                        </div>
                        <div class="wizard-field"><CompanySelect v-if="activeStep === 2" :value="form.clientId" label="Cliente (opcional)" :showTaxId="false" @updateValue="form.clientId = $event" /></div>
                        <div class="wizard-field">
                            <label for="wizard-notes">Notas internas (opcional)</label>
                            <Textarea id="wizard-notes" v-model="form.notes" rows="3" maxlength="10000" class="w-full" />
                        </div>
                    </div>
                    <div class="wizard-actions"><Button label="Volver" icon="pi pi-arrow-left" text @click="activeStep = 1" /><Button label="Cotizar" icon="pi pi-calculator" :loading="estimating" @click="simulate" /></div>
                </StepPanel>
                <StepPanel :value="3">
                    <QuotePreview v-if="preview && form.departureAt" :estimate="preview" :origin="placeLabel(form.origin)" :originPlaceId="placeId(form.origin) || ''" :destination="placeLabel(form.destination)" :destinationPlaceId="placeId(form.destination) || ''" :returnAddress="placeLabel(form.return)" :returnPlaceId="placeId(form.return) || ''" :departure="form.departureAt" :roundTrip="form.roundTrip" :waitMinutes="form.roundTrip ? 60 + Number(form.extraWaitMinutes) : 0" :warning="previewWarning" />
                    <div class="wizard-actions"><Button label="Volver" icon="pi pi-arrow-left" text @click="activeStep = 2" /><Button label="Guardar cotización" icon="pi pi-save" :loading="saving" :disabled="!preview" @click="save" /></div>
                </StepPanel>
            </StepPanels>
        </Stepper>
    </Dialog>
</template>

<style scoped>
.wizard-intro { margin: 1.25rem 0 1.5rem; color: var(--p-text-muted-color); }
.wizard-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
.wizard-field { display: flex; min-width: 0; flex-direction: column; gap: .45rem; }
.wizard-field > label { color: var(--p-text-color); font-size: .9rem; font-weight: 700; }
.wizard-field > label span { color: var(--p-red-600); }
.wizard-field > small { color: var(--p-text-muted-color); font-size: .78rem; }
.wizard-field > .wizard-error { color: var(--p-red-600); font-weight: 700; }
.round-trip-choice { display: flex; min-height: 2.75rem; align-items: center; gap: .7rem; }
.round-trip-choice label { cursor: pointer; }
.google-attribution { display: block; width: 120px; margin: .4rem .6rem .2rem auto; }
.wizard-actions { display: flex; justify-content: flex-end; gap: .75rem; margin-top: 1.75rem; padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); }
@media (max-width: 640px) { .wizard-fields { grid-template-columns: minmax(0, 1fr); } .wizard-actions { flex-wrap: wrap; } }
</style>
