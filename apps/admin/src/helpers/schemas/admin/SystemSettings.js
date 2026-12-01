const systemSettingsSchema = {
    model: 'system_settings',
    route: '/parametros',
    title: 'Parametros',
    description: 'Parametros generales del estudio.',
    menu: { group: 'Sistema', label: 'Parametros', icon: 'pi pi-fw pi-cog' },
    columns: [
        { field: 'firm_name', header: 'Firma' },
        { field: 'vat', header: 'IVA', type: 'money', style: 'width: 8rem' },
        { field: 'national_currency_id', header: 'Moneda nacional', optionsEndpoint: 'currencies', optionLabel: 'name', optionValue: 'id', style: 'width: 11rem' },
        { field: 'arbitrage_currency_id', header: 'Moneda arbitraje', optionsEndpoint: 'currencies', optionLabel: 'name', optionValue: 'id', style: 'width: 12rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, value: null },
        { model: 'vat', label: 'IVA', type: 'number', isMandatory: true, minFractionDigits: 2, maxFractionDigits: 2, value: 22 },
        { model: 'firm_name', label: 'Firma', type: 'text', value: null },
        { model: 'national_currency_id', label: 'Moneda nacional', type: 'select', optionsEndpoint: 'currencies', optionLabel: 'name', optionValue: 'id', value: null },
        { model: 'arbitrage_currency_id', label: 'Moneda arbitraje', type: 'select', optionsEndpoint: 'currencies', optionLabel: 'name', optionValue: 'id', value: null },
        { model: 'consolidation_code', label: 'Codigo consolidacion', type: 'number', value: null }
    ],
    titleNew: 'Agregando parametro',
    titleEdit: 'Editando parametro'
};

export default systemSettingsSchema;
