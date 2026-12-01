const usersSchema = {
    model: 'users',
    route: '/usuarios',
    title: 'Usuarios',
    description: 'Usuarios internos del backoffice.',
    menu: { group: 'Sistema', label: 'Usuarios', icon: 'pi pi-fw pi-users' },
    newButtonLabel: 'Usuario',
    searchFields: [
        { model: 'username', placeholder: 'Buscar por usuario' },
        { model: 'email', placeholder: 'Buscar por email' },
        { model: 'roleId', placeholder: 'Buscar por rol', type: 'select', optionsEndpoint: 'roles', optionLabel: 'name', optionValue: 'id' },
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
        { field: 'username', header: 'Usuario' },
        { field: 'email', header: 'Email' },
        { field: 'role.name', header: 'Rol' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, omitFromPayload: true, value: null },
        { model: 'username', label: 'Usuario', type: 'text', isMandatory: true, value: null },
        { model: 'email', label: 'Email', type: 'text', isMandatory: true, value: null },
        {
            model: 'roleId',
            label: 'Rol',
            type: 'select',
            isMandatory: true,
            optionsEndpoint: 'roles',
            optionLabel: 'name',
            optionValue: 'id',
            value: null
        },
        { model: 'initials', label: 'Iniciales', type: 'text', value: null },
        { model: 'password', label: 'Password', type: 'password', isMandatoryOnCreate: true, omitWhenEmpty: true, value: null }
    ],
    titleNew: 'Agregando usuario',
    titleEdit: 'Editando usuario'
};

export default usersSchema;
