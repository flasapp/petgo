import balanceLogSchema from './BalanceLog';
import billingRegionsSchema from './BillingRegions';
import companiesSchema from './Companies';
import tripStatesSchema from './TripStates';
import conceptsSchema from './Concepts';
import contactsSchema from './Contacts';
import currenciesSchema from './Currencies';
import faxLogSchema from './FaxLog';
import movementsSchema from './Movements';
import phoneLogSchema from './PhoneLog';
import societyTypesSchema from './SocietyTypes';
import systemSettingsSchema from './SystemSettings';
import usersSchema from './Users';
import tripsSchema from './Trips';

const adminSchemas = [
    movementsSchema,
    companiesSchema,
    tripsSchema,
    contactsSchema,
    tripStatesSchema,
    societyTypesSchema,
    conceptsSchema,
    currenciesSchema,
    billingRegionsSchema,
    usersSchema,
    systemSettingsSchema,
    balanceLogSchema,
    faxLogSchema,
    phoneLogSchema
];

const adminSchemaGroups = adminSchemas.reduce((groups, schema) => {
    const groupName = schema.menu.group;
    let group = groups.find((item) => item.label === groupName);
    if (!group) {
        group = { label: groupName, items: [] };
        groups.push(group);
    }
    group.items.push(schema);
    return groups;
}, []);

export {
    adminSchemaGroups,
    adminSchemas,
    balanceLogSchema,
    billingRegionsSchema,
    companiesSchema,
    tripStatesSchema,
    conceptsSchema,
    contactsSchema,
    currenciesSchema,
    faxLogSchema,
    movementsSchema,
    phoneLogSchema,
    societyTypesSchema,
    systemSettingsSchema,
    usersSchema,
    tripsSchema
};
