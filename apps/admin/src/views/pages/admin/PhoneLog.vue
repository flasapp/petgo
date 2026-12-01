<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { phoneLogSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="phoneLogSchema" />
</template>
