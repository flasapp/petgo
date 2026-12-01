const billingRegionsSchema = {
    model: 'billing_regions',
    route: '/regiones-cobro',
    title: 'Regiones de cobro',
    description: 'Plazas o regiones usadas para la cobranza.',
    menu: { group: 'Catalogos', label: 'Regiones de cobro', icon: 'pi pi-fw pi-map-marker' },
    newButtonLabel: 'Region de cobro',
    searchFields: [
        { model: 'name', placeholder: 'Buscar por nombre' },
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
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, omitFromPayload: true, value: null },
        { model: 'name', label: 'Nombre', type: 'text', isMandatory: true, value: null }
    ],
    titleNew: 'Agregando region de cobro',
    titleEdit: 'Editando region de cobro'
};

export default billingRegionsSchema;
