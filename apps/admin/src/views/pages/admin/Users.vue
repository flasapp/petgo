<script setup>
import AdminCrud from '@/components/admin/AdminCrud.vue';
import { usersSchema } from '@/helpers/schemas/admin';
</script>

<template>
    <AdminCrud :schema="usersSchema" />
</template>
