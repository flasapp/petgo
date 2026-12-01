const faxLogSchema = {
    model: 'fax_log',
    route: '/faxes',
    title: 'Faxes',
    description: 'Registro histórico de faxes vinculados a clientes.',
    menu: { group: 'Seguimiento', label: 'Faxes', icon: 'pi pi-fw pi-send' },
    newButtonLabel: 'Fax',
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
    titleNew: 'Agregando fax',
    titleEdit: 'Editando fax'
};

export default faxLogSchema;
