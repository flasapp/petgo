<script setup>
import { truncateText } from '@/helpers/Filter';
import Skeleton from 'primevue/skeleton';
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
    selectionMode: { type: String, required: false, default: 'range' }, // selection mode of the datepicker
    dateFormat: { type: String, required: false, default: 'dd/mm/yy' }, // format of the datepicker
    dateView: { type: String, required: false, default: 'date' }, // view of the datepicker
    minDate: { type: Date, required: false, default: null }, // min date of the datepicker
    maxDate: { type: Date, required: false, default: null } // max date of the datepicker
});

// emit event to sync the parent value
const emits = defineEmits(['updateValue', 'onBlur']);
const modelValue = ref(props.value);
const { VITE_ENV } = import.meta.env;
let marg = VITE_ENV == 'dev' ? '-.5rem' : '-.5rem';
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
    <div class="w-full mt-2 Admin-input-text">
        <FloatLabel>
            <IconField>
                <!-- Datepicker -->
                <!-- minDate, maxDate, showButtonBar, view, dateFormat -->
                <DatePicker
                    v-if="!props.isLoading"
                    v-model="modelValue"
                    :selectionMode="props.selectionMode"
                    :manualInput="false"
                    showIcon
                    fluid
                    iconDisplay="input"
                    :dateFormat="props.dateFormat"
                    :view="props.dateView"
                    :minDate="props.minDate"
                    :maxDate="props.maxDate"
                    :disabled="props.isDisabled"
                />
                <!-- Loading Skeleton Effect -->
                <Skeleton v-if="props.isLoading" height="2rem" class="mb-2"></Skeleton>
                <!-- alerts -->
                <transition mode="out-in" v-if="props.textInformation">
                    <small
                        v-if="props.textInformation"
                        class="message"
                        :class="[
                            {
                                'p-text-info': !props.isErrorValidation && !props.isSuccessValidation,
                                'p-success-text-info': props.isSuccessValidation,
                                'p-invalid-text-info': props.isErrorValidation
                            }
                        ]"
                    >
                        <span class="message-text" v-if="props.textInformation.length < 20">
                            {{ props.textInformation }}
                        </span>

                        <span
                            class="message-text"
                            v-else
                            v-tooltip.bottom="{
                                value: props.textInformation,
                                escape: true,
                                class: 'wide-tooltip'
                            }"
                        >
                            {{ truncateText(props.textInformation, 20) }}
                        </span>
                    </small>
                    <small v-else class="p-text-info">&nbsp;</small>
                </transition>
                <!-- Label -->
                <i
                    v-if="props.isMandatory"
                    class="pi pi-info-circle tip-label"
                    v-tooltip.right="{
                        value: props.tooltipText || t('general.is_mandatory'),
                        escape: true,
                        class: 'wide-tooltip'
                    }"
                ></i>
                <label v-if="props.label" :for="props.for">
                    {{ props.label }}
                </label>
                <InputIcon :class="props.icon" />
            </IconField>
        </FloatLabel>
    </div>
</template>

<style>
.Admin-input-text .p-floatlabel label {
    /* margin-top: v-bind(marginTopLabel); */
}
.p-floatlabel:has(input:focus) label,
.p-floatlabel:has(input.p-filled) label {
    /* margin-top: v-bind(marginTopLabel); */
    margin-left: -0.5rem;
    /* font-size: 0.9rem; */
}
</style>
