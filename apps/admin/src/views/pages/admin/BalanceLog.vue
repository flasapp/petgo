<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { balanceLogSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="balanceLogSchema" />
</template>
