<script setup>
defineProps({
    value: { type: String, required: true },
    type: { type: String, default: 'secondary' }
});
</script>

<template>
    <Tag :value="value" :severity="type" />
</template>
