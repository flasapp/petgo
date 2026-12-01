import { adminSchemaGroups, adminSchemas } from '@/helpers/schemas/admin';

const hiddenMenuGroups = ['Seguimiento'];
const hiddenMenuModels = ['billing_regions', 'system_settings'];

const adminTableGroups = adminSchemaGroups
    .filter((group) => !hiddenMenuGroups.includes(group.label))
    .map((group) => ({
        label: group.label,
        items: group.items
            .filter((schema) => !hiddenMenuModels.includes(schema.model))
            .map((schema) => ({
                label: schema.menu.label,
                icon: schema.menu.icon,
                route: schema.route,
                model: schema.model
            }))
    }))
    .filter((group) => group.items.length > 0);

export { adminTableGroups, adminSchemas };
