const societyTypesSchema = {
    model: 'society_types',
    route: '/tipos-sociedad',
    title: 'Jurisdicción',
    description: 'Jurisdicciones societarias.',
    menu: { group: 'Catalogos', label: 'Jurisdicción', icon: 'pi pi-fw pi-sitemap' },
    newButtonLabel: 'Jurisdicción',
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
    titleNew: 'Agregando jurisdicción',
    titleEdit: 'Editando jurisdicción'
};

export default societyTypesSchema;
