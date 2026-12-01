export function createContactFields(item = {}) {
    return [
        { model: 'id', label: 'ID', type: 'number', hidden: true, omitFromPayload: true, value: item.id ?? null },
        { model: 'name', label: 'Nombre', type: 'text', isMandatory: true, fullWidth: true, value: item.name ?? null },
        { model: 'phone', label: 'Telefono', type: 'text', value: item.phone ?? null },
        { model: 'email', label: 'Email', type: 'text', value: item.email ?? null },
        { model: 'observations', label: 'Observaciones', type: 'textarea', fullWidth: true, value: item.observations ?? null }
    ];
}
