<script setup>
defineProps({
    title: { type: String, required: true },
    description: { type: String, default: '' },
    eyebrow: { type: String, default: '' }
});
</script>

<template>
    <header class="app-page-header">
        <div class="app-page-header-copy">
            <span v-if="eyebrow" class="app-page-header-eyebrow">{{ eyebrow }}</span>
            <h1 class="app-page-header-title">{{ title }}</h1>
            <p v-if="description" class="app-page-header-description">{{ description }}</p>
        </div>
        <div v-if="$slots.actions" class="app-page-header-actions">
            <slot name="actions" />
        </div>
    </header>
</template>

<style scoped>
.app-page-header {
    align-items: flex-end;
    display: flex;
    gap: 1rem;
    justify-content: space-between;
    min-width: 0;
}

.app-page-header-copy {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    max-width: 64rem;
    min-width: 0;
}

.app-page-header-eyebrow {
    color: var(--brand-subheading);
    font-size: 0.875rem;
    font-weight: 600;
}

.app-page-header-title {
    color: var(--brand-heading);
    font-size: 1.15rem;
    font-weight: 650;
    letter-spacing: 0.08em;
    line-height: 1.35;
    margin: 0;
    overflow-wrap: anywhere;
    text-transform: uppercase;
}

.app-page-header-description {
    color: var(--p-text-muted-color);
    margin: 0;
}

.app-page-header-actions {
    flex: 0 0 auto;
}

@media (max-width: 640px) {
    .app-page-header {
        align-items: stretch;
        flex-direction: column;
    }

    .app-page-header-actions {
        width: 100%;
    }
}
</style>
