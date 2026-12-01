const tripStatesSchema = {
    model: 'trip_states',
    route: '/estados-traslado',
    title: 'Estados de traslado',
    description: 'Definí los estados y colores de los traslados.',
    menu: { group: 'Catalogos', label: 'Estados de traslado', icon: 'pi pi-fw pi-flag' },
    newButtonLabel: 'Estado de traslado',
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
        { field: 'name', header: 'Nombre', type: 'color-tag', colorField: 'color' },
        { field: 'color', header: 'Color' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, omitFromPayload: true, value: null },
        { model: 'name', label: 'Nombre', type: 'text', isMandatory: true, value: null },
        { model: 'color', label: 'Color del tag', type: 'color', isMandatory: true, value: '#9CE6BD' }
    ],
    titleNew: 'Agregando estado',
    titleEdit: 'Editando estado'
};

export default tripStatesSchema;
