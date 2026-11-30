# Integraciones y analítica

Estado: **Instrumentación y propiedad GA4 creadas; activación en producción pendiente de revisión de privacidad y despliegue**.

## Integraciones candidatas

- Mapas: distancia, tiempo estimado y zonas de cobertura.
- Mensajería: consultas, confirmaciones y avisos de viaje.
- Calendario: disponibilidad y prevención de reservas superpuestas.
- Pagos: estado de transacción y conciliación.
- Correo: mensajes de confirmación y soporte.

Para cada integración se anotarán proveedor, costo, datos compartidos, límites, funcionamiento ante una caída y alternativa manual.

## Eventos de medición posibles

Visita a página de servicio, clic de contacto, solicitud de cotización, cotización emitida, reserva confirmada y pago completado. El seguimiento debe corresponder a los objetivos de [Marketing](../05-marketing/metricas.md) y respetar los requisitos de privacidad aplicables.

La primera medición de la web usa `page_view` de GA4 y los eventos `quote_open`, `quote_submit`, `quote_price_shown`, `quote_without_price` y `quote_whatsapp_click`. Solo se carga GA4 con consentimiento, si existe `GA4_MEASUREMENT_ID`. Los eventos no incluyen datos del viaje. Se mide el clic hacia WhatsApp, no el envío del mensaje ni una reserva. La configuración y los pasos de activación están en [apps/web/README.md](../../apps/web/README.md#analítica-de-visitas-y-cotizaciones).
