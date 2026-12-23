# Especificación del MVP v1

> Documento de alcance original. El monitor local, previsto para v2, entró en v1 por decisión posterior. El reclamo admite
> varias caídas. La estructura real del código está en el [README](../README.md).

## Problema

Los servicios de internet hogar fallan y reclamar es tedioso: hay que saber qué pedir, con qué fundamento, por dónde
radicarlo y qué hacer si el operador no responde. SeCayó reduce eso a un formulario corto.

La difusión inicial será por TikTok, así que la mayoría llegará desde el celular y con datos móviles, muchas veces en
plena caída. La carga debe ser liviana.

## Flujo

Interfaz mobile-first, de alto contraste y usable con una mano. Badge visible:
*«100% en tu navegador · Tus datos no se envían ni se guardan en ningún servidor»*.

### 1. Operador

Selector visual: Tigo, Claro, Movistar, ETB, Somos y «Otro operador» (campo libre).

### 2. Falla

- Fecha y hora de inicio.
- «Sigue caído ahora mismo» (activado por defecto) o fecha y hora de restablecimiento.
- Horas acumuladas sin servicio, calculadas en tiempo real.
- Afectación, opcional: teletrabajo o ingresos, estudio, falla recurrente este mes, sin respuesta efectiva en soporte.
- Número de ticket o reporte previo, opcional.
- Descripción breve, opcional.

Validar que el inicio no esté en el futuro y que el restablecimiento sea posterior al inicio.

### 3. Pretensiones (premarcadas)

- Restablecimiento inmediato y estable del servicio. Desmarcada si el servicio ya volvió.
- Compensación o descuento por el tiempo sin servicio, según la regulación vigente de la CRC.
- Entrega del número de radicado o CUN.
- Constancia formal del incumplimiento de calidad y continuidad.

### 4. Titular

- Obligatorios: nombre completo, tipo y número de documento (CC, CE, PPT, NIT), correo, teléfono, ciudad o municipio
  y dirección del servicio.
- Opcional: número de cuenta, contrato o suscriptor. Si queda vacío, el texto muestra `[COMPLETAR]`.

### 5. Resultado

Copiar y descargar permanecen bloqueados hasta marcar el checkbox en el que la persona confirma que revisó datos, fechas
y hechos, y que asume la responsabilidad por la petición que radique.

1. **Vista previa editable.** Las ediciones se reflejan en el texto completo copiado y en el PDF.
2. **Copiar texto completo**, para portales y correo.
3. **Copiar versión corta**, para WhatsApp y chats con límite de caracteres.
4. **Descargar PDF formal:** ciudad y fecha, destinatario, asunto, hechos con la duración calculada, pretensiones
   numeradas, fundamento, datos de notificación y firma. Tildes y eñes correctas, y varias páginas si hace falta.
5. **Recordatorio `.ics`** a 15 días hábiles.
6. **Guía de radicación del operador:** canales oficiales, qué pedir (CUN o radicado), guardar pantallazos y, en 3
   líneas, qué hacer si no responden o responden en contra.

Si se edita la vista previa y luego cambia el formulario, avisar antes de perder las ediciones.

## Días hábiles

Excluir sábados, domingos y festivos de Colombia, incluidos los trasladados al lunes y los que dependen de la Pascua.
El conteo empieza el día hábil siguiente a la radicación. Probar contra calendarios oficiales de al menos dos años,
con cruce de fin de año.

## Datos de operadores

Cada operador tiene: `id`, nombre comercial, razón social, canales de PQRS (tipo, etiqueta, valor), consejos y fecha de
última verificación con su fuente. Un canal sin verificar no se muestra como oficial: se remite al sitio del operador.

## Publicación

- `.github/workflows/deploy.yml` prueba, compila y publica en GitHub Pages.
- `base` de Vite configurado para `/secayo/`.
- En el plan gratuito de GitHub, Pages requiere que el repo sea público. Mientras sea privado, el despliegue puede
  fallar: que no bloquee los tests.

## Fuera de alcance en v1

- **v2 · Historial y monitor:** detectar caídas, registrarlas y armar una sola PQRS de fin de mes con todas ellas. Una
  página web solo mide mientras está abierta; el monitoreo continuo necesita un programa en un equipo de la casa.
- **v3 · Más cobertura:** telefonía, televisión, otros tipos de reclamo y otros países.

## Terminado cuando

- [ ] `npm run lint`, `npm test` y `npm run build` pasan.
- [ ] Hay tests de duración, días hábiles, generador (con y sin campos opcionales) e ICS.
- [ ] El flujo completo se probó en vista móvil: copiar ambas versiones y descargar PDF e ICS.
- [ ] El panel de red no muestra ninguna petición con datos del usuario ni a terceros.
- [ ] El README tiene los comandos reales y `docs/LEGAL.md` refleja lo verificado y lo pendiente.
