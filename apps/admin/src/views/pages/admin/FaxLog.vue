<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { faxLogSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="faxLogSchema" />
</template>
