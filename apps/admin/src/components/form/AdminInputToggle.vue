<script setup>
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const props = defineProps({
    label: { type: String, required: false }, // label to display
    for: { type: String, required: false }, // id of select related to label
    isLoading: { type: Boolean, required: false, default: false }, // service loader
    value: { required: true }, // value to sync with model
    placeholder: { type: String, required: false, default: '' }, // placeholder
    textInformation: { type: [String, null], required: false, default: '' }, // Text to show info under the input
    isDisabled: { type: Boolean, required: false, default: false },
    prefix: { type: String, required: false, default: '' }, // Prefix to show before the value
    tooltipText: { type: String, required: false, default: '' } // Tooltip text
});

// emit event to sync the parent value
const emits = defineEmits(['updateValue', 'onBlur']);
const modelValue = ref(props.value);

watch(modelValue, () => {
    emits('updateValue', modelValue.value);
});
// watch the prop value to make the full sync
watch(
    () => props.value,
    (newVal, oldVal) => {
        if (newVal != modelValue.value) modelValue.value = newVal;
    }
);
</script>

<template>
    <div class="w-full Admin-input-toggle">
        <label class="label-toggle" v-if="props.label" :for="props.for"> {{ props.label }} </label><br />
        <!-- Input -->
        <ToggleButton v-model="modelValue" :disabled="isDisabled" :id="props.for" onLabel="Si" offLabel="No" :style="{ width: '10em' }" />
    </div>
</template>

<style>
.Admin-input-toggle .label-toggle {
    font-size: 0.9rem !important;
    color: var(--p-surface-600) !important;
}
.Admin-input-toggle {
    margin-top: -1rem;
}
</style>
