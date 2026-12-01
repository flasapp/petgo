# Regla de filtros del Admin

Toda pantalla con filtros debe mostrar un botón **Filtrar** que abre un modal. Los controles de filtro van dentro del modal, nunca en una barra visible junto a la lista. El modal debe tener **Limpiar filtros**, **Cancelar** y **Filtrar**.

Mantener los valores editados en un borrador separado de los filtros aplicados. **Cancelar** cierra el modal sin ejecutar una búsqueda ni modificar los resultados. **Filtrar** aplica el borrador y actualiza los resultados. **Limpiar filtros** restablece los valores y actualiza los resultados. Usar `AdminCrud.vue` y la pantalla de Contactos como referencia para nuevas pantallas.
