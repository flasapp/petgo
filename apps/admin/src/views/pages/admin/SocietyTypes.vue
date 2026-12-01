<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { societyTypesSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="societyTypesSchema" />
</template>
