<script setup>
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const props = defineProps({
    label: { type: String, required: false }, // label to display
    for: { type: String, required: false }, // id of select related to label
    icon: { type: String, required: false, default: '' }, // icon to show
    isLoading: { type: Boolean, required: false, default: false }, // service loader
    value: { required: true }, // value to sync with model
    placeholder: { type: String, required: false, default: '' }, // placeholder
    isErrorValidation: { type: Boolean, required: false, default: false }, // Boolean
    isSuccessValidation: { type: Boolean, required: false, default: false }, // Boolean success
    textInformation: { type: [String, null], required: false, default: '' }, // Text to show info under the input
    isDisabled: { type: Boolean, required: false, default: false },
    prefix: { type: String, required: false, default: '' }, // Prefix to show before the value
    isMandatory: { type: Boolean, required: false, default: false }, // Tooltip "This field is mandatory"
    tooltipText: { type: String, required: false, default: '' }, // Tooltip text
    maxLength: { type: Number, required: false, default: 255 }, // Max length of the input
    isRedStar: { type: Boolean, required: false, default: false }, // * red When the field is mandatory"
    feedback: { type: String, required: false, default: true } // feedback
});

// emit event to sync the parent value
const emits = defineEmits(['updateValue', 'onBlur']);
const modelValue = ref(props.value);
const { VITE_ENV } = import.meta.env;
let marg = VITE_ENV == 'dev' ? '0rem' : '-.5rem';
const marginTopLabel = ref(marg);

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
const onBlur = () => {
    emits('onBlur');
};
</script>
<template>
    <FloatLabel class="w-full mt-2 Admin-input-password">
        <Password id="password1" weakLabel="Débil" promptLabel="Chequeando contraseña" mediumLabel="Media" strongLabel="Fuerte" v-model="modelValue" :toggleMask="true" fluid :feedback="props.feedback"></Password>
        <i
            v-if="props.isMandatory"
            class="pi pi-info-circle tip-label"
            v-tooltip.right="{
                value: props.tooltipText || t('general.is_mandatory'),
                escape: true,
                class: 'wide-tooltip'
            }"
        ></i>
        <label for="password1" class="block text-surface-900 dark:text-surface-0 font-medium mb-2">{{ props.label }}</label>
    </FloatLabel>
</template>

<style>
.Admin-input-password .p-floatlabel label {
    /* margin-top: 0rem; */
    left: 0rem;
}
.Admin-input-password:has(.p-inputwrapper-focus) label,
.Admin-input-password:has(.p-inputwrapper-filled) label {
    /* margin-top: v-bind(marginTopLabel); */
    margin-left: -0.5rem;
    font-size: 0.9rem;
}

.Admin-input-password .tip-label {
    position: absolute;
    top: -18px;
    right: 6px;
}

.Admin-input-password .tip-label::before {
    font-size: 12px;
    display: block;
}
</style>
