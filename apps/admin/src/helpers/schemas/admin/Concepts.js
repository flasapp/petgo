const conceptTypeMap = {
    D: 'Debe',
    H: 'Haber'
};

const conceptsSchema = {
    model: 'concepts',
    route: '/conceptos',
    title: 'Conceptos',
    description: 'Conceptos contables aplicados a movimientos.',
    menu: { group: 'Catalogos', label: 'Conceptos', icon: 'pi pi-fw pi-tags' },
    newButtonLabel: 'Concepto',
    searchFields: [
        { model: 'name', placeholder: 'Buscar por nombre' },
        {
            model: 'type',
            placeholder: 'Tipo',
            type: 'select',
            value: '',
            options: [
                { label: 'Todos', value: '' },
                { label: 'Debe', value: 'D' },
                { label: 'Haber', value: 'H' }
            ]
        },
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
        { field: 'type', header: 'Tipo', map: conceptTypeMap, style: 'width: 8rem' },
        // { field: 'is_placeholder', header: 'Placeholder', type: 'boolean', style: 'width: 10rem' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, omitFromPayload: true, value: null },
        { model: 'name', label: 'Nombre', type: 'text', isMandatory: true, fullWidth: true, value: null },
        {
            model: 'type',
            label: 'Tipo',
            type: 'select',
            isMandatory: true,
            options: [
                { label: 'Debe', value: 'D' },
                { label: 'Haber', value: 'H' }
            ],
            value: 'D'
        },
        { model: 'is_placeholder', label: 'Es placeholder?', type: 'boolean', value: false }
    ],
    titleNew: 'Agregando concepto',
    titleEdit: 'Editando concepto'
};

export default conceptsSchema;
