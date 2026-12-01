<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { tripStatesSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="tripStatesSchema" />
</template>
