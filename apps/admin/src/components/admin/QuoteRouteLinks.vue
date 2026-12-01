<script setup>
import { computed } from 'vue';

const props = defineProps({
    mapUrl: { type: String, default: '' },
    origin: { type: String, default: '' },
    originPlaceId: { type: String, default: '' },
    destination: { type: String, default: '' },
    destinationPlaceId: { type: String, default: '' },
    returnAddress: { type: String, default: '' },
    returnPlaceId: { type: String, default: '' },
    roundTrip: { type: Boolean, default: false }
});

const embedUrl = computed(() => {
    if (!props.origin || !props.destination) return '';
    const destination = props.roundTrip
        ? `${props.destination} to:${props.returnAddress || props.origin}`
        : props.destination;
    const params = new URLSearchParams({ f: 'd', source: 's_d', saddr: props.origin,
        daddr: destination, dirflg: 'd', hl: 'es', gl: 'uy', output: 'embed' });
    return `https://maps.google.com/maps?${params}`;
});
const fullRouteUrl = computed(() => {
    if (props.mapUrl) return props.mapUrl;
    if (!props.origin || !props.destination) return '';
    const endAddress = props.roundTrip ? props.returnAddress || props.origin : props.destination;
    const endId = props.roundTrip ? props.returnPlaceId || props.originPlaceId : props.destinationPlaceId;
    const params = new URLSearchParams({ api: '1', origin: props.origin,
        destination: endAddress, travelmode: 'driving' });
    if (props.originPlaceId) params.set('origin_place_id', props.originPlaceId);
    if (endId) params.set('destination_place_id', endId);
    if (props.roundTrip) {
        params.set('waypoints', props.destination);
        if (props.destinationPlaceId) params.set('waypoint_place_ids', props.destinationPlaceId);
    }
    return `https://www.google.com/maps/dir/?${params}`;
});

const wazeStops = computed(() => [
    { label: 'Ir al origen', address: props.origin },
    { label: 'Ir al destino', address: props.destination },
    ...(props.roundTrip ? [{ label: 'Hacer la vuelta', address: props.returnAddress || props.origin }] : [])
].filter((stop) => stop.address));

function wazeUrl(address) {
    const params = new URLSearchParams({ q: address, navigate: 'yes' });
    return `https://waze.com/ul?${params}`;
}
</script>

<template>
    <iframe v-if="embedUrl" class="route-map-frame" :src="embedUrl" title="Mapa de Google Maps con el recorrido completo" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen />
    <div v-else class="route-map-unavailable" role="status">Faltan direcciones para mostrar el recorrido.</div>
    <div class="route-links">
        <a v-if="fullRouteUrl" :href="fullRouteUrl" target="_blank" rel="noopener noreferrer" class="route-link route-link-primary">
            <i class="pi pi-map" aria-hidden="true" /> Ver recorrido completo en Google Maps
        </a>
        <a v-for="stop in wazeStops" :key="stop.label" :href="wazeUrl(stop.address)" target="_blank" rel="noopener noreferrer" class="route-link">
            <i class="pi pi-car" aria-hidden="true" /> Waze · {{ stop.label }}
        </a>
    </div>
    <small class="route-note">Waze abre cada parada por separado. Desde el celular, el enlace puede abrir la app para iniciar la navegación.</small>
</template>

<style scoped>
.route-map-frame, .route-map-unavailable { display: block; width: 100%; height: 320px; margin-bottom: 1rem; border: 0; border-radius: 12px; background: #e5f6eb; }
.route-map-unavailable { display: grid; place-items: center; padding: 1.25rem; color: #456455; font-weight: 700; text-align: center; }
.route-links { display: flex; flex-wrap: wrap; gap: .65rem; }
.route-link { display: inline-flex; align-items: center; gap: .45rem; min-height: 42px; padding: 9px 13px; border: 1px solid #a9c7b5; border-radius: 9px; color: #27664b; font-weight: 800; text-decoration: none; }
.route-link-primary { border-color: #27664b; background: #e5f6eb; }
.route-link:hover { background: #e5f6eb; text-decoration: underline; }
.route-note { display: block; margin-top: .65rem; color: #456455; font-size: 12px; line-height: 1.4; }
@media (max-width: 640px) { .route-map-frame, .route-map-unavailable { height: 260px; } }
</style>
