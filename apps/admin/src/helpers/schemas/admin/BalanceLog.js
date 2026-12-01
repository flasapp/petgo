const balanceLogSchema = {
    model: 'balance_log',
    route: '/balances-enviados',
    title: 'Balances enviados',
    description: 'Registro histórico de balances enviados a clientes.',
    menu: { group: 'Seguimiento', label: 'Balances enviados', icon: 'pi pi-fw pi-file' },
    newButtonLabel: 'Balance enviado',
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
    titleNew: 'Agregando balance enviado',
    titleEdit: 'Editando balance enviado'
};

export default balanceLogSchema;
