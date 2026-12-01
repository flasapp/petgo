<script setup>
import QuoteRouteLinks from '@/components/admin/QuoteRouteLinks.vue';
import { computed } from 'vue';

const props = defineProps({
    estimate: { type: Object, required: true },
    origin: { type: String, required: true },
    originPlaceId: { type: String, default: '' },
    destination: { type: String, required: true },
    destinationPlaceId: { type: String, default: '' },
    returnAddress: { type: String, default: '' },
    returnPlaceId: { type: String, default: '' },
    departure: { type: Date, required: true },
    roundTrip: { type: Boolean, required: true },
    waitMinutes: { type: Number, default: 0 },
    warning: { type: String, default: '' }
});

const money = (value) => new Intl.NumberFormat('es-UY', { maximumFractionDigits: 0 }).format(value);
const departureLabel = computed(() => new Intl.DateTimeFormat('es-UY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
}).format(props.departure));
const stops = computed(() => [
    { label: 'Origen', address: props.origin },
    { label: 'Destino', address: props.destination },
    ...(props.roundTrip ? [{ label: 'Final de la vuelta', address: props.returnAddress || props.origin }] : [])
]);
const included = computed(() => [
    props.roundTrip ? 'Ida y vuelta' : 'Traslado de ida',
    'Hasta 2 perros y 2 gatos',
    ...(props.roundTrip ? [`60 minutos de espera${props.waitMinutes > 60 ? ` y ${props.waitMinutes - 60} minutos adicionales` : ''}`] : [])
]);
</script>

<template>
    <div class="trip-quote" aria-live="polite">
        <section class="trip-quote-price">
            <h4>{{ estimate.sale ? 'Precio estimado del viaje' : 'Precio del viaje' }}</h4>
            <template v-if="Number.isFinite(estimate.sale?.priceUYU)">
                <div class="trip-quote-option">
                    <span>Precio regular</span>
                    <strong>{{ `$${money(estimate.sale.priceUYU)} UYU` }}</strong>
                </div>
                <div class="trip-quote-option trip-quote-option-follower">
                    <span>Si seguís a @petway.uy · 10% menos</span>
                    <strong>{{ `$${money(estimate.sale.followerPriceUYU)} UYU` }}</strong>
                </div>
                <p>Confirmamos el precio y el seguimiento de la cuenta al coordinar.</p>
            </template>
            <template v-else>
                <strong>A confirmar</strong>
                <span class="trip-quote-discount">Si seguís a @petway.uy, tenés 10% de descuento sobre el precio que confirmemos.</span>
                <p>El importe se confirmará de forma manual.</p>
            </template>
        </section>
        <p v-if="warning" class="trip-quote-warning" role="status">{{ warning }}</p>
        <section class="trip-quote-route">
            <h4>Tu trayecto</h4>
            <small class="trip-quote-departure">Salida: {{ departureLabel }}</small>
            <ol class="trip-quote-stops">
                <li v-for="stop in stops" :key="stop.label">
                    <span>{{ stop.label }}</span>
                    <strong>{{ stop.address }}</strong>
                </li>
            </ol>
        </section>
        <section class="trip-quote-includes">
            <h4>Este viaje incluye</h4>
            <ul><li v-for="item in included" :key="item">{{ item }}</li></ul>
        </section>
        <section class="trip-route-map">
            <h4>Mapa y navegación</h4>
            <QuoteRouteLinks :mapUrl="estimate.mapUrl || ''" :origin="origin" :originPlaceId="originPlaceId" :destination="destination" :destinationPlaceId="destinationPlaceId" :returnAddress="returnAddress" :returnPlaceId="returnPlaceId" :roundTrip="roundTrip" />
        </section>
    </div>
</template>

<style scoped>
.trip-quote { --ink: #243a31; --action: #27664b; --mist: #e5f6eb; display: grid; gap: 22px; color: var(--ink); font-family: var(--app-font-sans); font-size: 14px; }
.trip-quote-price { padding: 24px 27px; border-radius: 16px; background: var(--action); color: white; box-shadow: 0 14px 30px rgba(20, 74, 49, .17); }
.trip-quote-price h4 { margin: 0 0 5px; color: #fff; font: 700 17px/1.3 var(--app-font-sans); }
.trip-quote-price strong { display: block; font: 700 clamp(38px, 7vw, 56px)/1.05 var(--app-font-display); font-variant-numeric: tabular-nums; letter-spacing: -.025em; }
.trip-quote-option { padding-top: 13px; }
.trip-quote-option span { display: block; margin-bottom: 3px; color: #e2f6e9; font-size: 14px; font-weight: 800; line-height: 1.35; }
.trip-quote-option strong { font-size: clamp(28px, 5vw, 40px); }
.trip-quote-option-follower { margin-top: 15px; border-top: 1px solid rgba(255, 255, 255, .35); }
.trip-quote-option-follower strong { color: #b7f1cc; }
.trip-quote-discount { display: block; margin-top: 9px; color: #e2f6e9; font-size: 13px; font-weight: 800; line-height: 1.45; }
.trip-quote-price p { max-width: none; margin: 10px 0 0; color: #e2f6e9; font-size: 13px; font-weight: 700; }
.trip-quote-warning { margin: 0; padding: 12px 14px; border-radius: 10px; background: #fae7b1; color: var(--ink); font-weight: 700; }
.trip-quote-route { padding: 0 4px; }
.trip-quote-route h4, .trip-quote-includes h4, .trip-route-map h4 { margin: 0 0 15px; font: 700 22px/1.2 var(--app-font-display); }
.trip-quote-departure { display: block; margin: -8px 0 15px; color: #456455; font-size: 13px; font-weight: 700; line-height: 1.4; }
.trip-quote-stops { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }
.trip-quote-stops li { position: relative; display: grid; grid-template-columns: 19px minmax(0, 1fr); gap: 0 13px; padding: 0 0 17px; overflow-wrap: anywhere; }
.trip-quote-stops li:last-child { padding-bottom: 0; }
.trip-quote-stops li::before { content: ""; grid-row: span 2; align-self: start; width: 13px; height: 13px; margin-top: 5px; border: 3px solid var(--action); border-radius: 50%; background: white; }
.trip-quote-stops li:not(:last-child)::after { content: ""; position: absolute; top: 22px; bottom: 5px; left: 6px; width: 1px; background: #a9c7b5; }
.trip-quote-stops span { color: #456455; font-size: 12px; font-weight: 800; }
.trip-quote-stops strong { font-size: 15px; line-height: 1.4; }
.trip-quote-includes { padding: 19px 22px; border-radius: 14px; background: var(--mist); }
.trip-quote-includes h4 { margin-bottom: 10px; font-size: 19px; }
.trip-quote-includes ul { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 0; padding: 0; list-style: none; }
.trip-quote-includes li { position: relative; padding-left: 19px; color: var(--ink); font-size: 14px; font-weight: 800; }
.trip-quote-includes li::before { content: ""; position: absolute; top: 7px; left: 1px; width: 9px; height: 5px; border-bottom: 2px solid var(--action); border-left: 2px solid var(--action); transform: rotate(-45deg); }
.trip-route-map p { margin: 8px 0 0; color: #456455; font-size: 12px; font-weight: 700; }
@media (max-width: 600px) { .trip-quote { gap: 19px; } .trip-quote-price { padding: 19px 20px; } .trip-quote-price h4 { font-size: 14px; } .trip-quote-price strong { font-size: 32px; } .trip-quote-price p { font-size: 12px; } .trip-quote-route h4 { font-size: 19px; } .trip-quote-stops span { font-size: 11px; } .trip-quote-stops strong { font-size: 13px; } .trip-quote-includes h4 { font-size: 17px; } .trip-quote-includes ul { display: grid; gap: 7px; } }
</style>
