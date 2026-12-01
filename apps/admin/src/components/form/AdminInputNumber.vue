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
    isErrorValidation: { type: Boolean, required: false, default: false }, // Bool
    isSuccessValidation: { type: Boolean, required: false, default: false }, // Bool success
    textInformation: { type: [String, null], required: false, default: '' }, // Text to show info under the input
    isDisabled: { type: Boolean, required: false, default: false },
    prefix: { type: String, required: false, default: '' }, // Prefix to show before the value
    isMandatory: { type: Boolean, required: false, default: false }, // Tooltip "This field is mandatory"
    minFractionDigits: { type: Number, required: false, default: 2 },
    maxFractionDigits: { type: Number, required: false, default: undefined },
    min: { type: Number, required: false, default: undefined },
    tooltipText: { type: String, required: false, default: '' }, // Tooltip text
    maxLength: { type: Number, required: false, default: 255 }, // Max length of the input
    isRedStar: { type: Boolean, required: false, default: false } // * red When the field is mandatory"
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
    <div class="w-full mt-2 Admin-input-number">
        <FloatLabel>
            <IconField>
                <!-- Input -->
                <InputNumber
                    v-if="!props.isLoading"
                    v-model="modelValue"
                    :minFractionDigits="props.minFractionDigits"
                    :maxFractionDigits="props.maxFractionDigits !== undefined ? props.maxFractionDigits : props.minFractionDigits"
                    :id="props.for"
                    :placeholder="placeholder"
                    :disabled="isDisabled"
                    :useGrouping="false"
                    :min="props.min"
                    class="w-full appearance-none font-mono text-base tabular-nums text-color surface-overlay outline-none focus:border-primary"
                    :class="[
                        {
                            'p-success': props.isSuccessValidation,
                            'p-invalid': props.isErrorValidation
                        }
                    ]"
                    @blur="onBlur"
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
.Admin-input-number .p-floatlabel label {
    /* margin-top: 0rem; */
}
.Admin-input-number .p-floatlabel:has(input:focus) label,
.Admin-input-number .p-floatlabel:has(input[aria-valuenow]) label {
    /* margin-top: v-bind(marginTopLabel); */
    margin-left: -0.5rem;
    font-size: 0.9rem;
}
.p-inputnumber-input {
    max-width: 100%;
}
</style>
