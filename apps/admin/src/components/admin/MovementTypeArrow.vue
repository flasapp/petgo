<script setup>
import { computed } from 'vue';

const props = defineProps({
    type: { type: String, default: 'D' },
    outlined: { type: Boolean, default: false },
    size: {
        type: String,
        default: 'md',
        validator: (value) => ['xs', 'sm', 'md', 'lg'].includes(value)
    }
});

const isCredit = computed(() => String(props.type || '').toUpperCase() === 'H');
const label = computed(() => (isCredit.value ? 'Haber' : 'Debe'));
const iconClass = computed(() => (isCredit.value ? 'pi pi-arrow-down-right' : 'pi pi-arrow-up-right'));
const toneClass = computed(() => (isCredit.value ? 'movement-type-arrow-credit' : 'movement-type-arrow-debit'));
const sizeClass = computed(() => `movement-type-arrow-${props.size}`);
</script>

<template>
    <span
        class="movement-type-arrow"
        :class="[toneClass, sizeClass, { 'movement-type-arrow-outlined': outlined }]"
        role="img"
        :aria-label="label"
        :title="label"
    >
        <i :class="iconClass" aria-hidden="true"></i>
    </span>
</template>

<style scoped>
.movement-type-arrow {
    align-items: center;
    background: var(--movement-type-arrow-background);
    border-radius: 999px;
    color: var(--movement-type-arrow-color);
    display: inline-flex;
    flex: 0 0 auto;
    height: var(--movement-type-arrow-size);
    justify-content: center;
    width: var(--movement-type-arrow-size);
}

.movement-type-arrow i {
    font-size: var(--movement-type-arrow-icon-size);
    line-height: 1;
}

.movement-type-arrow-xs {
    --movement-type-arrow-icon-size: 0.95rem;
    --movement-type-arrow-size: 1.25rem;
}

.movement-type-arrow-sm {
    --movement-type-arrow-icon-size: 1.1rem;
    --movement-type-arrow-size: 2rem;
}

.movement-type-arrow-md {
    --movement-type-arrow-icon-size: 1.35rem;
    --movement-type-arrow-size: 2.5rem;
}

.movement-type-arrow-lg {
    --movement-type-arrow-icon-size: 1.6rem;
    --movement-type-arrow-size: 3rem;
}

.movement-type-arrow-credit {
    --movement-type-arrow-background: #fef1f1;
    --movement-type-arrow-color: #ef4444;
}

.movement-type-arrow-debit {
    --movement-type-arrow-background: #effaf1;
    --movement-type-arrow-color: #16a34a;
}

.movement-type-arrow-outlined {
    --movement-type-arrow-background: transparent;
}

:global(:root[class*='app-dark']) .movement-type-arrow-credit {
    --movement-type-arrow-background: rgb(127 29 29 / 0.28);
    --movement-type-arrow-color: #f87171;
}

:global(:root[class*='app-dark']) .movement-type-arrow-debit {
    --movement-type-arrow-background: rgb(20 83 45 / 0.28);
    --movement-type-arrow-color: #4ade80;
}

:global(:root[class*='app-dark']) .movement-type-arrow-outlined {
    --movement-type-arrow-background: transparent;
}
</style>
