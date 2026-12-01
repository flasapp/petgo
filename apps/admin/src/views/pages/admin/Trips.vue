<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { tripsSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="tripsSchema" />
</template>
