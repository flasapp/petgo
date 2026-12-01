<script setup>
import API from '@/service/Api.service';
import { convertImage } from '@/helpers/Images';
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { getImageUrl } from '@/helpers/Utils';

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
    autoUpload: { type: Boolean, required: false, default: false }
});

// emit event to sync the parent value
const emits = defineEmits(['updateValue', 'onBlur']);
const modelValue = ref(props.value);
const src = ref(null);
const uploading = ref(false);

onMounted(() => {
    if (props.value && props.value.length > 0) {
        if (props.value.includes('http') || props.value.includes('data:image')) {
            src.value = props.value;
        } else {
            src.value = getImageUrl(props.value);
        }
    }
});

// watch the prop value to make the full sync
const onBlur = () => {
    emits('onBlur');
};
async function onFileSelect(event) {
    const file = event.files[0];
    
    let newFile = file;
    if (file.type !== 'application/pdf') {
        newFile = await convertImage(file);
    }

    if (props.autoUpload) {
        uploading.value = true;
        const formData = new FormData();
        formData.append('image', newFile);
        const resp = await API.postFormData('bucket', formData);
        uploading.value = false;
        if (resp && resp.data && resp.data.filename) {
            src.value = getImageUrl(resp.data.filename);
            emits('updateValue', resp.data.filename);
        } else {
            console.error('Error uploading file', resp);
        }
    } else {
        const reader = new FileReader();
        reader.onload = async (e) => {
            src.value = e.target.result;
            emits('updateValue', src.value);
        };
        reader.readAsDataURL(newFile);
    }
}

const openLink = (url) => {
    if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
    }
};
</script>

<template>
    <div class="w-full Admin-input-image">
        <label>
            {{ props.label }} <small v-if="props.isMandatory" class="text-red-500">*</small>
            <FileUpload
                accept="image/*, application/pdf"
                mode="basic"
                @select="onFileSelect"
                customUpload
                auto
                severity="secondary"
                class="p-button-outlined"
                chooseLabel="Seleccionar archivo..."
                :maxFileSize="10485760"
                invalidFileSizeMessage="Archivo demasiado pesado"
                :fileLimit="1"
                :class="'w-full'"
                :disabled="uploading"
            />
        <div v-if="uploading" class="mt-2 w-full sm:w-64 h-32 flex items-center justify-center bg-gray-100 rounded-xl">
            <ProgressSpinner style="width: 30px; height: 30px" strokeWidth="8" fill="transparent" animationDuration=".5s" />
        </div>
        <div v-else-if="src && src.includes('.pdf')" 
             @click="openLink(src)"
             class="mt-2 w-full sm:w-64 h-64 border rounded-xl overflow-hidden shadow-md relative group cursor-pointer">
            <embed :src="src" type="application/pdf" class="w-full h-full pointer-events-none" />
            <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                <span class="text-white font-medium text-sm flex items-center"><i class="pi pi-external-link mr-2"></i> Abrir PDF</span>
            </div>
        </div>
        <div v-else-if="src" 
             @click="openLink(src)"
             class="relative group cursor-pointer mt-2 shadow-md rounded-xl w-full sm:w-64 overflow-hidden">
            <img :src="src" alt="Image" class="w-full block" />
            <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                <span class="text-white font-medium text-sm flex items-center"><i class="pi pi-external-link mr-2"></i> Ampliar</span>
            </div>
        </div>
    </label>
</div>
</template>

<style>
.Admin-input-image {
    margin-top: -1rem;

    label {
        font-size: 0.9rem;
        color: var(--p-surface-600);
    }
}
</style>
