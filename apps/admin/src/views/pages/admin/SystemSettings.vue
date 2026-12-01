<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { systemSettingsSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="systemSettingsSchema" />
</template>
