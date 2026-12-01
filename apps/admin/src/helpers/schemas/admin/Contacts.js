import { createContactFields } from './contactFields';

const contactsSchema = {
    model: 'contacts',
    route: '/contactos',
    title: 'Contactos',
    description: 'Catalogo de contactos.',
    menu: { group: 'Catalogos', label: 'Contactos', icon: 'pi pi-fw pi-id-card' },
    newButtonLabel: 'Contacto',
    searchFields: [
        { model: 'name', placeholder: 'Buscar por nombre' },
        { model: 'phone', placeholder: 'Buscar por telefono' },
        { model: 'email', placeholder: 'Buscar por email' },
        {
            model: 'status',
            placeholder: 'Estado',
            type: 'select',
            value: 'active',
            options: [
                { label: 'Activos', value: 'active' },
                { label: 'Inactivos', value: 'deleted' },
                { label: 'Todos', value: 'all' }
            ]
        }
    ],
    columns: [
        { field: 'name', header: 'Nombre' },
        { field: 'phone', header: 'Telefono' },
        { field: 'email', header: 'Email' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: createContactFields(),
    titleNew: 'Agregando contacto',
    titleEdit: 'Editando contacto'
};

export default contactsSchema;
