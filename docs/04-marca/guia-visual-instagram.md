# PetWay · guía visual para publicaciones de Instagram

**Estado:** sistema de trabajo derivado de `PetWay Mascot Transport Ad.png`, aportado por el emprendedor el 2026-11-24. Esta guía sirve para producir piezas nuevas con la misma identidad visual. El PNG de referencia permanece fuera del repositorio, en `/Users/flasap/Downloads/PetWay Mascot Transport Ad.png`.

## 1. Qué es dato y qué es decisión de sistema

- **Comprobado en el archivo:** PNG RGB opaco, cuadrado, **1254 × 1254 px**. La composición, textos, recursos y colores descritos abajo se observan en esa imagen.
- **Colores:** los hexadecimales son **muestras aproximadas** de un raster con antialiasing y ligeras variaciones tonales. No son códigos originales de una paleta entregada por el diseñador.
- **Tipografía:** un PNG no permite identificar la familia ni el peso exactos. Las fuentes propuestas abajo son una **normalización para reproducir el aspecto**, no una identificación forense.
- **Reglas futuras:** los límites de longitud, márgenes y plantilla de prompt son decisiones operativas para mantener consistencia. No deben confundirse con mediciones exactas del original.
- **Jerarquía de referencias:** para publicaciones de Instagram, esta imagen y esta guía prevalecen visualmente sobre la exploración pastel anterior en `direccion-visual-verde-pastel.md`. La voz y los hechos del negocio siguen gobernados por sus documentos respectivos y por las indicaciones actuales del emprendedor.

## 2. Formato y retícula

| Elemento | Regla para nuevas piezas |
| --- | --- |
| Lienzo maestro | Cuadrado **1:1, 1254 × 1254 px**, RGB, exportación PNG. No estirar ni recortar para convertirlo en vertical. |
| Fondo | Blanco cálido casi puro, visualmente `#FDFDFD`, sin textura visible ni fotografía de fondo. |
| Área segura de contenido | **96 px** de margen uniforme arriba, abajo, izquierda y derecha. Este valor normaliza la composición para cumplir la preferencia de márgenes iguales. Las manchas menta de esquina pueden salir del lienzo; son decoración, no contenido. |
| Alineación | Logo, título, texto explicativo e inicio del CTA alineados sobre el mismo eje izquierdo. No centrar cada bloque por separado. |
| Distribución | Lectura vertical: **logo → anuncio → explicación → tres ideas breves → mapa/recorrido → CTA → nota**. Dejar aire entre grupos, no entre cada palabra. |
| Ancho útil | Unos **1062 px** entre márgenes. Ningún texto, icono importante ni vehículo debe tocar el borde. |
| Salida alternativa | Si una plataforma exige 1080 × 1080, escalar la pieza completa de forma proporcional; no remaquetar ni cambiar las relaciones. |

En el PNG aportado el logo comienza más cerca del borde superior que los demás elementos. La regla de **96 px iguales** es la corrección deliberada para las próximas piezas, coherente con la preferencia expresada durante la creación del post.

## 3. Paleta tomada de la imagen

| Rol | Valor de trabajo | Uso |
| --- | --- | --- |
| Blanco de fondo | `#FDFDFD` | Superficie principal, espacio negativo. |
| Verde oscuro de marca | `#004C27` | Titulares oscuros, cuerpo, iconos, bordes y botón principal. |
| Verde vivo | `#32D465` | Una frase o palabra protagonista, ruta y acentos puntuales. |
| Menta clara | `#D4F5DB` | Formas orgánicas de las esquinas, sin texto encima. |
| Verde suave de mapa | `#9DE7B2` | Calles finas y detalles secundarios; mantener baja presencia. |
| Blanco sobre botón | `#FFFFFF` | Texto e icono del CTA oscuro. |

**Proporción visual de trabajo:** aproximadamente 75–80 % de blanco, 12–18 % de verde oscuro, 3–6 % de verde vivo y 2–5 % de menta clara. Son límites de composición, no una cuantificación exacta del PNG.

El verde vivo es un acento. Usarlo en letras **muy grandes**, el trayecto o detalles. El texto informativo pequeño va en verde oscuro sobre blanco. Evitar fondos verdes saturados detrás de párrafos.

## 4. Marca y recursos visuales

### Logo

- Usar el **logo horizontal PetWay existente**, con camioneta, perro, gato y nombre. Archivo fuente de marca: `docs/04-marca/activos/logo/petway-horizontal.png`.
- Mantener proporciones, color y transparencia originales. No reescribir «PetWay», redibujar animales ni pedirle al generador que invente una versión del logo.
- Colocarlo arriba a la izquierda, aproximadamente a **40–45 % del ancho del lienzo** como máximo. Debe tener espacio libre antes del título.
- No agregar un segundo logo ni convertirlo en sello circular dentro de la pieza.

### Esquinas

- Dos formas orgánicas menta muy pálidas, **recortadas por el borde**: una entra desde la esquina superior derecha y otra desde la inferior izquierda.
- Bordes suaves y fluidos, sin trazo ni sombra. No deben parecer tarjetas, burbujas de diálogo o pegatinas.
- No poner información encima. Su función es dar continuidad visual entre publicaciones.

### Recorrido y vehículo

- El tercio inferior medio contiene un **fragmento de mapa dibujado**: calles finas e irregulares en verde suave, sin nombres, cuadrícula exacta ni pretensión de representar un mapa real.
- Una ruta de verde vivo, claramente más gruesa que las calles, atraviesa el mapa de izquierda a derecha. Tiene un punto circular de inicio y otro de destino. No usar pines grandes.
- La camioneta plateada con cúpula oscura y **perro visible en la ventana trasera** se coloca sobre la ruta, orientada hacia la derecha, a escala pequeña. Recurso preferido: `apps/web/public/assets/camioneta-perro-viajando.png`, que conserva el motivo usado en la web.
- El vehículo ocupa aproximadamente **16–22 % del ancho**. Nunca tapa el titular, las tres ideas o el CTA. No introducir otra mascota, otra camioneta ni equipamiento que no esté en el recurso.
- Las calles son contexto; ruta y camioneta son protagonistas del mapa. Reducir el mapa antes de reducir la legibilidad del texto.

### Iconos y separadores

- En la referencia hay **tres mensajes breves** en una sola fila: un icono de escudo con huella, un corazón y un calendario con tilde.
- Iconos de **contorno uniforme**, sin rellenos pesados, en verde oscuro. Tamaño visual aproximado: **70–85 px** de alto.
- Dos separadores verticales finos en verde suave ordenan los tres grupos. Mantener ancho y espacio similares.
- El motivo de cada icono puede cambiar con el tema del post, pero los tres deben pertenecer al mismo sistema de trazo. Usar iconos comprensibles, no emojis.
- Los textos de esta fila son de **1 a 3 palabras por grupo**, máximo dos líneas. No usar la fila para párrafos ni afirmaciones no verificadas.

## 5. Tipografía y jerarquía

La imagen muestra una sans serif redondeada, robusta y legible. Para reproducirla con archivos editables, fijar este par **como elección de producción**:

| Nivel | Fuente de producción | Peso | Tamaño guía en 1254 px | Tratamiento |
| --- | --- | --- | --- | --- |
| Titular | **Fredoka** | Bold / 700 | **95–110 px** | Dos líneas como máximo; primera verde oscuro y segunda verde vivo cuando exista un remate natural. |
| Bajada | **Nunito Sans** | Bold / 700 | **43–50 px** | Una o dos líneas; verde oscuro; frase concreta sobre el servicio o tema. |
| Tres ideas | **Nunito Sans** | SemiBold / 600 | **28–34 px** | Dos líneas como máximo por grupo. |
| Texto del CTA | **Nunito Sans** | ExtraBold / 800 | **40–48 px** | Blanco, una línea si cabe; verbo o herramienta concreta. |
| Nota final | **Nunito Sans** | SemiBold / 600 | **34–38 px** | Verde oscuro, centrada bajo el CTA. |

Estas familias y tamaños son la forma de **estandarizar** una apariencia cercana; el archivo raster no demuestra que sean las fuentes originales. Una vez elegidas, mantenerlas en todas las publicaciones. No alternar con serif, scripts ni fuentes condensadas. Priorizar la lectura móvil: si el texto no cabe, **acortarlo antes de achicar la fuente**.

## 6. Bloques de contenido

1. **Logo:** identificación inmediata, sin eslogan añadido.
2. **Titular:** una sola noticia o idea. El ejemplo «¡Ya estamos listos!» usa exclamación y un remate en verde vivo. En futuras piezas no repetir la frase si el tema cambió.
3. **Bajada:** explica qué significa el titular para una persona. Ejemplo de estructura: servicio + lugar, o problema concreto + respuesta.
4. **Tres ideas:** beneficios, pasos o datos breves. Mantener tres grupos solo cuando existan tres ideas verdaderas y útiles; si hay dos, adaptar la misma franja con dos grupos equilibrados. La precisión manda sobre la simetría.
5. **Mapa:** firma visual constante de PetWay. Puede cambiar la posición de la camioneta sobre la misma ruta para sugerir avance, pero no cambiar su estilo entre posts.
6. **CTA:** franja verde oscura en forma de píldora, de ancho casi completo y altura aproximada de **100–110 px**, con radio igual a la mitad de la altura. Icono lineal blanco a la izquierda y texto blanco. Un solo CTA por pieza.
7. **Nota inferior:** una aclaración corta, como «(link en bio)», centrada y flanqueada por dos líneas verdes finas. Omitirla si no aporta información útil; no rellenar espacio con decoración.

## 7. Voz de PetWay

- **Voseo rioplatense:** «contanos», «escribinos», «cotizá», «tu mascota». No mezclar con «tú», «cuéntanos» o fórmulas corporativas.
- Cercanía profesional: hablar como una persona que organiza un traslado con cuidado y explica los pasos con claridad. Frases sencillas, concretas y tranquilizadoras.
- La imagen comunica **una idea principal**. El pie de foto amplía detalles; el banner no tiene que explicar todo el servicio.
- Preferir «Traslados de perros y gatos en Montevideo» o una frase específica al tema antes que promesas abstractas.
- Una invitación clara al final: cotizar, consultar o escribir. Si el CTA lleva a la web, indicar **`www.petway.uy`** y, cuando corresponda, «link en bio».
- No inventar testimonios, tiempos de respuesta, precios, zonas, permisos, seguros, rutas o garantías. «Seguro», «cómodo» y similares son **afirmaciones que deben estar respaldadas** por el servicio real antes de repetirse como beneficios.
- Evitar clichés como «tu mejor amigo merece lo mejor», exceso de signos, preguntas de interacción vacías, listas de emojis y frases que podrían servir para cualquier marca.
- No usar nombres técnicos del vehículo ni describir sus colores en el texto público si no ayudan al usuario; el recurso visual ya muestra la camioneta.

## 8. Constantes y variables de cada publicación

| Siempre constante | Puede variar según el contenido |
| --- | --- |
| Lienzo cuadrado, fondo blanco, paleta y tipografías de esta guía. | Titular y palabra/frase resaltada. |
| Logo horizontal original, misma zona superior izquierda. | Bajada y pie de foto. |
| Formas menta en las dos esquinas. | Los 2–3 iconos y textos de la franja intermedia. |
| Mapa ilustrado, ruta verde y camioneta con perro. | Posición de la camioneta sobre la ruta. |
| CTA en píldora verde oscuro y estructura de nota inferior. | Acción, URL o canal del CTA, según el destino real. |
| Alineación, escala relativa, márgenes y espacio negativo. | Contenido factual verificado del post. |

Si una publicación necesita mucho más texto, **hacer un carrusel** con la misma portada visual y desarrollar la información en las láminas siguientes. No comprimir seis mensajes dentro de esta composición.

## 9. Prompt maestro reutilizable

Este es el prompt **listo para copiar** en cada publicación. Adjuntar tres imágenes como referencias: **(1)** `PetWay Mascot Transport Ad.png`, **(2)** el logo horizontal original y **(3)** la camioneta con perro de la animación web. Después del prompt, agregar el contenido de esa publicación en el bloque final. El contenido puede ser una idea en lenguaje natural o textos ya redactados; **la guía no fija el mensaje de futuras publicaciones**.

```text
Actuá como director/a de arte y community manager de PetWay. Creá UNA imagen final cuadrada para el feed de Instagram, 1254 × 1254 px. Usá la imagen de referencia adjunta «PetWay Mascot Transport Ad.png» como modelo obligatorio de identidad visual, composición y nivel de detalle. El contenido de ESTA publicación aparece al final de este mensaje. No copies las frases del ejemplo de referencia, salvo que yo las incluya expresamente en el contenido nuevo.

IDENTIDAD VISUAL FIJA
- Fondo blanco cálido casi puro #FDFDFD, sin fotografía ni textura visible.
- Verde oscuro #004C27 para texto principal, iconos y CTA; verde vivo #32D465 solo para una palabra o frase protagonista y la ruta; menta clara #D4F5DB para dos formas orgánicas que entran desde la esquina superior derecha e inferior izquierda. Calles del mapa en verde suave #9DE7B2.
- Lienzo 1:1. Margen seguro uniforme de 96 px arriba, abajo, izquierda y derecha para todo el contenido. Solo las formas menta decorativas pueden sangrar hasta los bordes. Eje izquierdo común para logo, titular y bajada. Mucho espacio blanco y ritmo vertical ordenado.
- Insertá el logo horizontal PetWay adjunto arriba a la izquierda, sin modificar su forma, colores, proporciones, texto, perro ni gato. No generes un logo nuevo.
- Tipografía visualmente equivalente a Fredoka Bold para el titular y Nunito Sans SemiBold/Bold para el resto: redondeada, clara y robusta. Titular grande de una o dos líneas; una sola palabra o frase corta en verde vivo. Texto de apoyo más pequeño en verde oscuro. No reducir la tipografía hasta volverla difícil de leer en móvil: abreviá el texto si hace falta.
- Franja intermedia de hasta tres ideas breves, cada una con un icono lineal verde de trazo uniforme. Separadores verticales finos en verde suave. Si el contenido solo aporta una o dos ideas verdaderas, usá una o dos y equilibrá el espacio; no inventes beneficios para completar tres columnas.
- Debajo, fragmento de mapa urbano dibujado: calles finas e irregulares, sin nombres de calles ni afirmación de ruta real. Ruta verde más gruesa entre dos pequeños puntos circulares. Colocá la camioneta plateada con perro de la animación web adjunta, pequeña y orientada a la derecha, sobre el recorrido. Preservá ese recurso, sin inventar otro vehículo o mascota.
- CTA único en la parte inferior: píldora verde oscuro de ancho casi completo, icono lineal blanco y texto blanco. Si corresponde una aclaración como «link en bio», ponerla centrada debajo, entre dos líneas verdes finas. No crear una segunda llamada a la acción.

CONTENIDO Y VOZ
- El mensaje lo proporciono yo en el bloque «CONTENIDO DE ESTA PUBLICACIÓN» de abajo. Adaptá la cantidad de texto a la retícula sin cambiar los hechos, la intención ni el tono. Si entrego textos exactos entre comillas, reproducilos literalmente, con las mismas tildes, signos, URL y mayúsculas.
- Si entrego una idea en vez de copy final, redactá un titular breve, una bajada concreta, hasta tres ideas breves si hay información suficiente y un CTA pertinente. Hablá de vos: «contanos», «escribinos», «cotizá». Tono cercano, serio, empático y directo. Una sola idea principal por imagen.
- No agregues precios, cobertura, descuentos, beneficios, garantías, testimonios ni condiciones que no estén en mi contenido. No agregues promesas genéricas ni frases de plantilla. Si un bloque no tiene contenido sustentado, omitilo y conservá el aire de la composición.

RESTRICCIONES DE DISEÑO
Mantené la misma identidad estética de la referencia aunque cambie el tema. No uses fotografías de fondo, tarjetas, sombras, degradados, stickers, emojis, huellas decorativas, personajes nuevos, mapas geográficos falsamente precisos ni texto extra. No recortes letras, logo, iconos, camioneta o CTA. La imagen debe poder leerse de un vistazo en un teléfono.

Antes de entregar, comprobá cada palabra y la URL carácter por carácter; revisá que la marca sea fiel, que la imagen mida 1254 × 1254 px, que los cuatro márgenes de contenido sean iguales y que la camioneta esté realmente sobre el trayecto.

CONTENIDO DE ESTA PUBLICACIÓN:
[PEGAR AQUÍ MI IDEA O EL TEXTO EXACTO PARA ESTA PUBLICACIÓN]
```

**Uso:** reemplazar solo la última línea con el contenido nuevo. Si hay textos que deben aparecer exactamente, escribirlos entre comillas. Si el contenido no permite deducir un CTA sin inventar información, pedir ese dato antes de generar; nunca dejar una píldora vacía. El pie de foto puede redactarse aparte y no debe meterse dentro de la imagen.

**Límite del prompt:** un generador de imágenes puede alterar letras, logo o medidas aunque se le pida precisión. Para piezas finales, revisar el resultado y corregir errores de texto, URL, márgenes y marca con una composición editable. No publicar un texto casi correcto.

## 10. Control antes de publicar

- [ ] El archivo final mide 1254 × 1254 px o una reducción proporcional cuadrada.
- [ ] Logo original completo, sin letras redibujadas ni animales modificados.
- [ ] Fondo blanco, una sola zona de verde vivo y esquinas menta discretas.
- [ ] Márgenes seguros uniformes; la decoración es lo único que puede sangrar al borde.
- [ ] Titular entendible en una mirada; bajada legible en móvil.
- [ ] Máximo tres ideas breves; iconos del mismo trazo.
- [ ] Mapa fino, ruta clara y camioneta con perro pequeña, sin tapar texto.
- [ ] Un CTA visible; URL, tildes y puntuación comprobadas carácter por carácter.
- [ ] Frases de servicio, cobertura y beneficios vigentes y verificadas.
- [ ] Pie de foto en voz de PetWay y texto alternativo que describa la imagen.
