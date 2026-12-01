<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { conceptsSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="conceptsSchema" />
</template>
