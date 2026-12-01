const tripsSchema = {
    model: 'trips',
    route: '/traslados',
    title: 'Traslados',
    description: 'Registro de viajes realizados para clientes y sus mascotas.',
    menu: { group: 'Traslados', label: 'Registro de traslados', icon: 'pi pi-fw pi-car' },
    newButtonLabel: 'Traslado',
    searchFields: [
        {
            model: 'client_id', label: 'Cliente', placeholder: 'Filtrar por cliente', type: 'select', value: '',
            optionsEndpoint: 'companies', optionLabel: 'name', optionValue: 'id', remoteFilter: true, remoteFilterField: 'name'
        },
        {
            model: 'departure_range', label: 'Fecha de salida', type: 'date-range',
            fromModel: 'date_from', toModel: 'date_to', value: null
        },
        { model: 'state_id', label: 'Estado de traslado', type: 'select', value: '',
            optionsEndpoint: 'trip_states', optionLabel: 'name', optionValue: 'id' },
        {
            model: 'status', label: 'Estado', type: 'select', value: 'active',
            options: [
                { label: 'Activos', value: 'active' },
                { label: 'Inactivos', value: 'deleted' },
                { label: 'Todos', value: 'all' }
            ]
        }
    ],
    columns: [
        { field: 'client_name', header: 'Cliente' },
        { field: 'state_name', header: 'Estado de traslado', type: 'color-tag', colorField: 'state_color' },
        { field: 'quote_code', header: 'Cotización' },
        { field: 'agreed_price_uyu', header: 'Precio acordado (UYU)', type: 'money' },
        { field: 'departure_at', header: 'Fecha y hora', type: 'datetime' },
        { field: 'origin_address', header: 'Origen' },
        { field: 'destination_address', header: 'Destino' },
        { field: 'pet_count', header: 'Mascotas', type: 'number' },
        { field: 'round_trip', header: 'Ida y vuelta', type: 'boolean' },
        { field: 'wait_hours', header: 'Espera (h)', type: 'number' },
        { field: 'deletedAt', header: 'Estado', type: 'status', style: 'width: 8rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, value: null },
        { model: 'client_name', type: 'text', hidden: true, omitFromPayload: true, value: null },
        { model: 'state_name', type: 'text', hidden: true, omitFromPayload: true, value: null },
        { model: 'state_color', type: 'text', hidden: true, omitFromPayload: true, value: null },
        { model: 'quote_code', type: 'text', hidden: true, omitFromPayload: true, value: null },
        { model: 'quote_label', type: 'text', hidden: true, omitFromPayload: true, value: null },
        { model: 'client_id', label: 'Cliente', type: 'company-select', isMandatory: true, selectedNameModel: 'client_name', showTaxId: false, searchTaxId: false, showCode: false, value: null },
        { model: 'state_id', label: 'Estado de traslado', type: 'select', isMandatory: true, value: 1,
            optionsEndpoint: 'trip_states', optionLabel: 'name', optionValue: 'id' },
        { model: 'quote_id', label: 'Cotización', type: 'select', value: null,
            optionsEndpoint: 'quotes?where[available]=true', optionLabel: 'display_label', optionValue: 'id', remoteFilter: true,
            remoteFilterField: 'search', selectedLabelModel: 'quote_label', preserveOptions: true, variant: 'quote',
            textInformation: 'Buscá por nombre, teléfono o código.' },
        { model: 'quote_contact_name', label: 'Contacto de la cotización', type: 'text', quoteOnly: true, omitFromPayload: true, isDisabled: true, value: null },
        { model: 'quote_contact_phone', label: 'Teléfono de la cotización', type: 'text', quoteOnly: true, omitFromPayload: true, isDisabled: true, value: null },
        { model: 'agreed_price_uyu', label: 'Precio acordado (UYU)', type: 'number', minFractionDigits: 0, maxFractionDigits: 2, min: 0, value: null },
        { model: 'departure_at', label: 'Fecha y hora de salida', type: 'datetime', value: null },
        { model: 'origin_address', label: 'Dirección de origen', type: 'text', value: null },
        { model: 'destination_address', label: 'Dirección de destino', type: 'text', value: null },
        { model: 'pet_count', label: 'Cantidad de mascotas', type: 'number', minFractionDigits: 0, maxFractionDigits: 0, min: 1, value: null },
        { model: 'pets_description', label: 'Mascotas', type: 'text', value: null },
        { model: 'round_trip', label: 'Ida y vuelta', type: 'boolean', value: false },
        { model: 'wait_hours', label: 'Horas de espera', type: 'number', minFractionDigits: 0, maxFractionDigits: 2, min: 0, value: null },
        { model: 'return_address', label: 'Destino final de la vuelta', type: 'text', value: null },
        { model: 'notes', label: 'Notas del traslado', type: 'textarea', rows: 3, value: null }
    ],
    titleNew: 'Nuevo traslado',
    titleEdit: 'Editar traslado'
};

export default tripsSchema;
