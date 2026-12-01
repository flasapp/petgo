<script setup>
import Button from 'primevue/button';

const props = defineProps({
    label: { type: String, required: false, default: '' }, //Label or Text Button
    icon: { type: String, required: false, default: '' }, //Icon Button
    severity: { type: String, required: false, deafult: '' }, //Color Button (secondary, success, info, warning, danger, help)
    iconPos: { type: String, required: false, default: 'left' }, //Position of the icon Button left/right
    raised: { type: Boolean, required: false, default: false }, //Raised Button, add shadow on the bottom
    rounded: { type: Boolean, required: false, default: false }, //Rounded Button
    textual: { type: Boolean, required: false, default: false }, //Make the button like a text
    outlined: { type: Boolean, required: false, default: false }, //Invert the colors
    size: { type: String, required: false, default: '' }, //Size of the button, small, medium and large
    type: { type: String, required: false, default: 'button' },
    fnClick: { type: Function, required: true }, //Function to execute when the button is clicked
    isDisabled: { type: Boolean, required: false, default: false }, // Disabled the component
    isLoading: { type: Boolean, required: false, default: false }, // Make loading effect the component
    link: { type: Boolean, required: false, default: false }, // Make the button a link styles
    tooltipText: { type: String, required: false, default: '' } // Tooltip text
});

const handleClick = () => {
    if (props.type !== 'submit') props.fnClick();
};
</script>

<template>
    <Button
        :label="label"
        :icon="icon"
        :severity="severity"
        :iconPos="iconPos"
        :raised="raised"
        :rounded="rounded"
        :text="props.textual"
        :outlined="outlined"
        :size="'small'"
        :disabled="isDisabled || isLoading"
        :loading="isLoading"
        :type="props.type"
        @click="handleClick"
        :link="link"
        style="height: 35px"
        v-tooltip.top="{
            value: props.tooltipText,
            escape: true,
            class: 'wide-tooltip'
        }"
    />
</template>

<style>
.p-button-label {
    /* font-weight: bold; */
}
.p-button-secondary span {
    /* color: #333643 !important */
}
</style>
