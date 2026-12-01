<script setup>
import { ref } from 'vue';

import { adminTableGroups } from '@/config/adminTables';
import AppMenuItem from './AppMenuItem.vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

function toMenuItem(item) {
    return {
        label: item.label,
        icon: item.icon,
        to: item.route,
        visible: true
    };
}

function toMenuGroup(group) {
    const items = group.items.map(toMenuItem);

    if (group.label === 'Contabilidad') {
        items.unshift({ label: 'Estados de cuenta', icon: 'pi pi-fw pi-wallet', to: '/estados-cuenta', visible: true });
    }
    if (group.label === 'Traslados') {
        items.unshift({ label: 'Cotizaciones', icon: 'pi pi-fw pi-file-edit', to: '/cotizaciones', visible: true });
    }

    return {
        label: group.label,
        visible: true,
        items
    };
}

const options = ref([
    {
        label: 'Principal',
        visible: true,
        items: [{ label: t('navigation.home'), icon: 'pi pi-fw pi-home', to: '/home', visible: true }]
    },
    ...adminTableGroups.map(toMenuGroup)
]);
</script>

<template>
    <ul class="layout-menu">
        <template v-for="(item, i) in options" :key="item">
            <app-menu-item v-if="!item.separator && item.visible" :item="item" :index="i"></app-menu-item>
            <li v-if="item.separator" class="menu-separator"></li>
        </template>
    </ul>
</template>

<style lang="scss" scoped></style>
