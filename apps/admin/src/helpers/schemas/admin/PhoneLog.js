const phoneLogSchema = {
    model: 'phone_log',
    route: '/notas-telefonicas',
    title: 'Notas telefonicas',
    description: 'Registro histórico de notas telefónicas por cliente.',
    menu: { group: 'Seguimiento', label: 'Notas telefonicas', icon: 'pi pi-fw pi-phone' },
    newButtonLabel: 'Nota telefonica',
    searchFields: [{ model: 'company_id', placeholder: 'Buscar por cliente', type: 'select', optionsEndpoint: 'companies', optionLabel: 'name', optionValue: 'id' }],
    columns: [
        { field: 'company_id', header: 'Cliente', optionsEndpoint: 'companies', optionLabel: 'name', optionValue: 'id' },
        { field: 'date', header: 'Fecha', type: 'date', style: 'width: 10rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, value: null },
        { model: 'company_id', label: 'Cliente', type: 'company-select', isMandatory: true, value: null },
        { model: 'date', label: 'Fecha', type: 'date', isMandatory: true, value: null }
    ],
    titleNew: 'Agregando nota telefonica',
    titleEdit: 'Editando nota telefonica'
};

export default phoneLogSchema;
