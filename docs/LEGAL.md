# Base legal (Colombia)

> La consulta posterior, con artículos y pendientes por fuente, está en [`src/data/sources.md`](../src/data/sources.md) y
> prevalece sobre estas notas iniciales.

> Notas de trabajo, no asesoría jurídica. Punto de partida del proyecto.

Norma principal: **Resolución CRC 5050 de 2016** y sus modificaciones, Título II, Capítulo 1 (Régimen de Protección de
los Derechos de los Usuarios de Servicios de Comunicaciones).
Texto vigente: [compilación oficial de la CRC](https://normograma.crcom.gov.co/crc/compilacion/docs/resolucion_crc_5050_2016.htm).

**Alcance de esta revisión (diciembre de 2026):** se hizo con extractos de un buscador, sin poder abrir el texto oficial.
Nada de esta página se debe publicar sin contrastarlo con la compilación.

## Encontrado en extractos de fuentes de la CRC

| Tema | Qué dice | Referencia |
|---|---|---|
| Compensación | Compensación automática por falta de disponibilidad de telefonía e internet, según el Anexo 2.1 | Art. 2.1.11.1 |
| Compensación y PQR | La compensación automática no impide presentar una PQR en cualquier momento | Num. 2.1.11.1.2 |
| Respuesta | 15 días hábiles | Artículo por confirmar |
| Silencio administrativo positivo | Sin respuesta a tiempo, la PQR se entiende resuelta a favor; el operador lo hace efectivo en 72 horas | Una comunicación de la CRC cita el 2.1.25.2.5 |
| Recursos | Reposición ante el operador y, en subsidio, apelación ante la SIC, dentro de los 10 días hábiles siguientes a la notificación | Artículo por confirmar |
| CUN | Código Único Numérico que identifica el trámite, incluso en apelación | Artículo por confirmar |

## VERIFY_BEFORE_DEPLOY

- [x] Texto vigente del artículo 2.1.11.1 y su alcance. Modificado por la Resolución 5929 de 2020.
- [x] Anexo 2.1, numeral 1.1: más de 2,5 horas continuas o interrumpidas en un mismo mes por causas imputables al operador; 7 horas para proveedores de menos de 30.000 accesos que cumplan el Anexo 2.10, en sus municipios. En pospago, valor mensual / 720 × horas sin servicio. La app explica los umbrales y no calcula valores.
- [x] Numeración de PQR y recursos: serie 2.1.24. La 2.1.25 trata los medios de atención.
- [x] Plazos de 15 días hábiles y 72 horas (2.1.24.3) y 10 días hábiles (2.1.24.5).
- [x] Modificaciones de 2026: la 8171 cambió recursos y envío de decisiones; la 8332 fijó medidas temporales por el sismo hasta el 31 de diciembre de 2026.
- [x] Excepciones al CUN: [Circular Única de la SIC, Título III](https://sedeelectronica.sic.gov.co/sites/default/files/normatividad/092022/T%C3%ADtulo%20III%20Versi%C3%B3n%2029-09-2022.pdf), num. 3.2.1, versión del 29 de septiembre de 2022, la más reciente que se encontró. No se asigna a solicitudes que el operador resuelve de inmediato y a favor, reconocimiento del silencio positivo, respuestas automáticas de llamadas, centrales de riesgo, datos personales y garantías de equipos. Una PQR por caídas debe recibir CUN salvo que se resuelva de inmediato a favor.
- [ ] Razón social y canales de PQRS de Tigo, Claro, Movistar, ETB y Somos, en sus sitios oficiales.

Mientras un punto siga pendiente, la PQRS cita la Resolución CRC 5050 de 2016 «y sus modificaciones», sin número de
artículo.
