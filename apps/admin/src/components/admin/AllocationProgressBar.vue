<script setup>
import { computed } from 'vue';

const props = defineProps({
    percent: {
        type: Number,
        default: 0
    },
    label: {
        type: String,
        default: 'Progreso aplicado'
    },
    size: {
        type: String,
        default: 'regular',
        validator: (value) => ['compact', 'regular'].includes(value)
    }
});

const normalizedPercent = computed(() => Math.min(100, Math.max(0, Number(props.percent) || 0)));

const toneClass = computed(() => {
    const percent = normalizedPercent.value;

    if (percent >= 100) return 'allocation-progress-bar-green';
    if (percent >= 75) return 'allocation-progress-bar-violet';
    if (percent >= 50) return 'allocation-progress-bar-yellow';
    if (percent >= 25) return 'allocation-progress-bar-orange';

    return 'allocation-progress-bar-red';
});

const sizeClass = computed(() => `allocation-progress-bar-${props.size}`);
const progressStyle = computed(() => ({
    '--allocation-progress-scale': (normalizedPercent.value / 100).toFixed(4)
}));
</script>

<template>
    <span
        class="allocation-progress-bar"
        :class="[toneClass, sizeClass]"
        :style="progressStyle"
        role="meter"
        :aria-label="label"
        :aria-valuenow="normalizedPercent"
        aria-valuemin="0"
        aria-valuemax="100"
    >
        <span></span>
    </span>
</template>

<style scoped>
.allocation-progress-bar {
    background: color-mix(in srgb, var(--allocation-progress-color) 15%, transparent);
    border-radius: 999px;
    display: block;
    overflow: hidden;
    width: 100%;
}

.allocation-progress-bar > span {
    background: var(--allocation-progress-color);
    border-radius: inherit;
    display: block;
    height: 100%;
    transform: scaleX(var(--allocation-progress-scale, 0));
    transform-origin: left center;
    transition: transform 160ms ease-out;
    width: 100%;
}

.allocation-progress-bar-compact {
    height: 0.2rem;
    max-width: 10rem;
}

.allocation-progress-bar-regular {
    height: 0.55rem;
}

.allocation-progress-bar-red {
    --allocation-progress-color: #ef4444;
}

.allocation-progress-bar-orange {
    --allocation-progress-color: #f97316;
}

.allocation-progress-bar-yellow {
    --allocation-progress-color: #eab308;
}

.allocation-progress-bar-violet {
    --allocation-progress-color: #62b98a;
}

.allocation-progress-bar-green {
    --allocation-progress-color: #27664b;
}
</style>
