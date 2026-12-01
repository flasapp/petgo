<script setup>
import { useGeneralSettings } from '@/stores/shared/generalSettings.js';
import Paginator from 'primevue/paginator';
import { ref, watch } from 'vue';
const generalSettingsStore = useGeneralSettings();
// Props, all of them are required to use AquilaPaginator
const props = defineProps({
    pageSize: { type: Number }, // Number of rows for each page
    offset: { type: Number }, // offset for querystring
    countItems: { type: Number }, // Number of all rows of the query to generate pagination
    action: { type: Function }, // action to be made when page changes,
    countItemsOnPage: { type: Number } // Number of items on page
});
const pageSize = ref(props.pageSize || generalSettingsStore._pageSize);
const offset = ref(props.offset ?? 0);
const totalRecords = ref(props.countItems);

watch(
    () => props.offset,
    (newVal, oldVal) => {
        offset.value = newVal ?? 0;
    }
);

watch(
    () => props.countItems,
    (newVal, oldVal) => {
        totalRecords.value = newVal;
    }
);

function handlePage(event) {
    props.action(+(event.page * pageSize.value).toFixed(0));
}
</script>

<template>
    <div class="paginator-container">
        <Paginator
            :template="{
                default: 'PrevPageLink PageLinks NextPageLink'
            }"
            :rows="pageSize"
            :totalRecords="totalRecords"
            v-model:first="offset"
            @page="handlePage"
        >
            <template #start="slotProps">
                <span> {{ offset + 1 }}-{{ Math.ceil(props.countItemsOnPage + offset) }} de {{ totalRecords }} </span>
            </template>
        </Paginator>
    </div>
</template>

<style>
.p-paginator {
    justify-content: right !important;
}
</style>
