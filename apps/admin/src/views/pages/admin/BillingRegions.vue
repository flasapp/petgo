<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { billingRegionsSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="billingRegionsSchema" />
</template>
