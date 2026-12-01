const companiesSchema = {
    model: 'companies',
    route: '/clientes',
    title: 'Clientes',
    description: 'Datos de contacto y mascotas de cada cliente.',
    menu: { group: 'Clientes', label: 'Clientes', icon: 'pi pi-fw pi-users' },
    newButtonLabel: 'Cliente',
    searchFields: [
        { model: 'name', placeholder: 'Buscar por nombre' },
        { model: 'phones', placeholder: 'Buscar por teléfono' },
        { model: 'email', placeholder: 'Buscar por email' },
        {
            model: 'status', placeholder: 'Estado', type: 'select', value: 'active',
            options: [
                { label: 'Activos', value: 'active' },
                { label: 'Inactivos', value: 'deleted' },
                { label: 'Todos', value: 'all' }
            ]
        }
    ],
    columns: [
        { field: 'name', header: 'Nombre' },
        { field: 'phones', header: 'Teléfono' },
        { field: 'email', header: 'Email' },
        { field: 'instagram', header: 'Instagram' },
        { field: 'pet_count', header: 'Mascotas', type: 'number' },
        { field: 'pet_names', header: 'Nombres de mascotas' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, value: null },
        { model: 'name', label: 'Nombre', type: 'text', isMandatory: true, value: null },
        { model: 'phones', label: 'Teléfono', type: 'text', value: null },
        { model: 'email', label: 'Email', type: 'text', value: null },
        { model: 'instagram', label: 'Instagram', type: 'text', value: null },
        { model: 'pets_description', label: 'Qué mascotas tiene', type: 'textarea', rows: 2, halfWidth: true, value: null },
        { model: 'pet_names', label: 'Nombres de las mascotas', type: 'textarea', rows: 2, halfWidth: true, value: null },
        { model: 'pet_count', label: 'Cantidad de mascotas', type: 'number', minFractionDigits: 0, maxFractionDigits: 0, min: 1, value: null },
        { model: 'pet_ages', label: 'Edades de las mascotas', type: 'textarea', rows: 2, halfWidth: true, value: null },
        { model: 'notes', label: 'Notas', type: 'textarea', rows: 3, value: null },
        // Preserve fields used by existing accounting modules when editing a client.
        { model: 'legacy_code', type: 'number', hidden: true, value: null },
        { model: 'digit', type: 'number', hidden: true, value: 0 },
        { model: 'tax_id', type: 'text', hidden: true, value: null },
        { model: 'address', type: 'text', hidden: true, value: null },
        { model: 'city', type: 'text', hidden: true, value: null },
        { model: 'country', type: 'text', hidden: true, value: null },
        { model: 'contacts', type: 'text', hidden: true, value: null },
        { model: 'contact_phones', type: 'text', hidden: true, value: null },
        { model: 'balance_date', type: 'date', hidden: true, value: null },
        { model: 'agreement_date', type: 'date', hidden: true, value: null },
        { model: 'has_fax', type: 'boolean', hidden: true, value: false },
        { model: 'society_type_id', type: 'number', hidden: true, value: null },
        { model: 'billing_region_id', type: 'number', hidden: true, value: null },
        { model: 'contact_ids', type: 'multiselect', hidden: true, value: [] },
        { model: 'management_notes', type: 'textarea', hidden: true, value: null }
    ],
    titleNew: 'Nuevo cliente',
    titleEdit: 'Editar cliente'
};

export default companiesSchema;
