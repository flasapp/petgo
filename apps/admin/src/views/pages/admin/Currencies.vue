<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { currenciesSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="currenciesSchema" />
</template>
