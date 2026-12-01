const movementTypeOptions = [
    { label: 'Debe', value: 'D' },
    { label: 'Haber', value: 'H' }
];

const creditApplicationOptions = [
    { label: 'Aplicado 100%', value: 'full' },
    { label: 'No aplicado 100%', value: 'pending' }
];

const debitApplicationOptions = [
    { label: 'No aplicado', value: 'none' },
    { label: 'Aplicado parcial', value: 'partial' },
    { label: 'Aplicado 100%', value: 'full' }
];

const movementsSchema = {
    model: 'movements',
    route: '/movimientos',
    title: 'Movimientos',
    description: 'Movimientos financieros consolidados por cliente, moneda y concepto.',
    menu: { group: 'Contabilidad', label: 'Movimientos', icon: 'pi pi-fw pi-arrow-right-arrow-left' },
    searchFields: [
        { model: 'id', placeholder: '# Movimiento', type: 'text', value: '' },
        { model: 'empresa_id', placeholder: 'Cliente', type: 'company-select', value: null },
        { model: 'date_from', placeholder: 'Desde', type: 'date', value: null },
        { model: 'date_to', placeholder: 'Hasta', type: 'date', value: null },
        { model: 'currency_id', placeholder: 'Moneda', type: 'select', optionsEndpoint: 'currencies', optionLabel: 'name', optionValue: 'id', value: null },
        { model: 'concept_id', placeholder: 'Concepto', type: 'select', optionsEndpoint: 'concepts', optionLabel: 'name', optionValue: 'id', value: null },
        { model: 'type', placeholder: 'Tipo', type: 'select', value: '', options: movementTypeOptions },
        { model: 'credit_application', placeholder: 'Aplicacion del Haber', type: 'select', value: '', options: creditApplicationOptions },
        { model: 'debit_application', placeholder: 'Aplicacion del Debe', type: 'select', value: '', options: debitApplicationOptions }
    ],
    columns: [
        { field: 'id', header: '# Movimiento', type: 'number', style: 'width: 9rem' },
        { field: 'empresa_id', header: 'Cliente', type: 'company', style: 'min-width: 18rem' },
        { field: 'value_date', header: 'Fecha valor', type: 'date', style: 'width: 9rem' },
        { field: 'concept_name', fallbackField: 'concept_id', header: 'Concepto / descripcion', type: 'movement-concept', style: 'min-width: 20rem' },
        { field: 'amount', header: 'Importe', type: 'movement-money', style: 'width: 11rem' }
    ],
    fields: [
        { model: 'id', label: 'ID', type: 'number', hidden: true, value: null },
        { model: 'empresa_id', label: 'Cliente', type: 'company-select', isMandatory: true, value: null },
        { model: 'currency_id', label: 'Moneda', type: 'select', isMandatory: true, hidden: true, value: null },
        {
            model: 'amount',
            label: 'Importe',
            type: 'movement-amount',
            currencyModel: 'currency_id',
            amountModel: 'amount',
            isMandatory: true,
            optionsEndpoint: 'currencies',
            optionLabel: 'name',
            optionValue: 'id',
            minFractionDigits: 2,
            maxFractionDigits: 2,
            value: null
        },
        { model: 'concept_id', label: 'Concepto', type: 'select', optionsEndpoint: 'concepts', optionLabel: 'name', optionValue: 'id', isMandatory: true, value: null },
        { model: 'description', label: 'Descripcion', type: 'textarea', rows: 3, fullWidth: true, value: null },
        { model: 'date', label: 'Fecha', type: 'date', selectionMode: 'single', isMandatory: true, value: null },
        { model: 'value_date', label: 'Fecha valor', type: 'date', selectionMode: 'single', value: null },
    ],
    titleNew: 'Agregando movimiento',
    titleEdit: 'Editando movimiento'
};

export default movementsSchema;
