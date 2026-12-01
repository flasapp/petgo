<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { companiesSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="companiesSchema" />
</template>
