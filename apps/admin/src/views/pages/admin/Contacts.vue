<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { contactsSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="contactsSchema" />
</template>
