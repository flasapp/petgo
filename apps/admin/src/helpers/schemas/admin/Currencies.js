const currenciesSchema = {
    model: 'currencies',
    route: '/monedas',
    title: 'Monedas',
    description: 'Monedas disponibles para importes y saldos.',
    menu: { group: 'Catalogos', label: 'Monedas', icon: 'pi pi-fw pi-dollar' },
    newButtonLabel: 'Moneda',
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
        { field: 'symbol', header: 'Simbolo', style: 'width: 8rem' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, omitFromPayload: true, value: null },
        { model: 'name', label: 'Nombre', type: 'text', isMandatory: true, value: null },
        { model: 'symbol', label: 'Simbolo', type: 'text', isMandatory: true, value: null }
    ],
    titleNew: 'Agregando moneda',
    titleEdit: 'Editando moneda'
};

export default currenciesSchema;
