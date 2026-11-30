# Decisiones financieras

Registro de decisiones sobre costos, tarifas, algoritmo, descuentos y objetivos económicos. Usar la [plantilla común](../00-coordinacion/plantilla-de-decision.md).

## 2026-11-15 · Cantidad de mascotas y precio

- Estado: regla indicada por el emprendedor; tarifas y fórmula general pendientes.
- Decisión: la cantidad de mascotas no modifica el precio dentro del cupo declarado. Se consulta para organizar el viaje.
- Fuente: indicación del emprendedor del 2026-11-15 para el texto explicativo del recorrido web.
- Consecuencia: [Precios](precios.md) y [Algoritmo de cotización](algoritmo-de-cotizacion.md) no deben aplicar un recargo por cantidad.

## 2026-11-26 · Precio por fin de semana y feriados

- Estado: aprobado por el emprendedor e implementado para las cotizaciones automáticas de Montevideo.
- Decisión: aumentar un 20 % el precio ya calculado cuando la fecha de salida sea sábado o domingo. Aumentarlo un 30 % cuando sea 1.º de enero, 1.º de mayo, 18 de julio, 25 de agosto o 25 de diciembre. Si coinciden feriado y fin de semana, aplicar solo el 30 %.
- Presentación: mostrar el precio total correspondiente a la fecha en el cotizador y en el mensaje de WhatsApp, sin informar al cliente de un aumento ni mostrarlo por separado.
- Motivo y evidencia: pedido explícito del emprendedor en la conversación del 2026-11-26; los cinco feriados fueron enumerados por él.
- Consecuencias y documentos afectados: [Precios](precios.md), [Algoritmo de cotización](algoritmo-de-cotizacion.md) y [cotizador web](../../apps/web/README.md). El porcentaje se aplica después de la fórmula base y antes del descuento para seguidores; el total se redondea hacia arriba al múltiplo de UYU 5.

## 2026-11-26 · Horario nocturno y prioridad entre aumentos

- Estado: aprobado por el emprendedor e implementado para las cotizaciones automáticas de Montevideo.
- Decisión: si algún tramo con la mascota, de ida o vuelta, transcurre entre las 22:00 y las 06:00, aplicar el mismo 20 % del fin de semana. Los aumentos de noche y fin de semana no se suman; si la fecha es uno de los cinco feriados definidos, aplicar solo el 30 %.
- Motivo y evidencia: pedido explícito del emprendedor en la conversación del 2026-11-26 de tratar el viaje nocturno como uno de fin de semana, manteniendo la regla de no acumulación.
- Consecuencias y documentos afectados: [Precios](precios.md) y [Algoritmo de cotización](algoritmo-de-cotizacion.md). El cálculo usa la hora de salida elegida, la duración estimada de la ida y, si corresponde, la espera y la duración estimada de la vuelta. El cliente ve el importe total sin desglose del aumento.
