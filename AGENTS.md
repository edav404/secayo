# AGENTS.md

Instrucciones para agentes de código (Codex, Claude Code, etc.) que trabajen en este repo.

## Qué es

**SeCayó** es una web open source para que cualquier persona en Colombia con caídas de internet hogar genere en menos
de 2 minutos, desde el celular, una PQRS formal contra su operador.

**Estado:** el repo solo tiene documentación. La app está por construir.

Antes de escribir código, lee:

- [`docs/SPEC.md`](docs/SPEC.md): alcance, flujo, entregables y criterios de terminado del MVP v1.
- [`docs/LEGAL.md`](docs/LEGAL.md): base legal, qué está confirmado y qué falta verificar.

## Líneas rojas

No se negocian. Si una tarea las contradice, detente y dilo.

1. **Sin servidor.** Sitio 100% estático para GitHub Pages: sin backend, base de datos ni funciones serverless.
2. **Privacidad total.** Ningún dato personal sale del navegador. Sin analytics, telemetría, fuentes ni scripts de
   terceros en tiempo de ejecución. Los datos del titular viven solo en memoria: nada de `localStorage` ni de ponerlos
   en la URL.
3. **Costo $0 por uso.** La PQRS sale de plantillas determinísticas en TypeScript. Sin IA ni APIs de pago.
4. **Nada legal inventado.** No escribas artículos, umbrales de horas, plazos ni URLs sin fuente oficial. Lo que no
   puedas verificar se marca `VERIFY_BEFORE_DEPLOY` y se redacta en términos generales.
5. **Aviso legal visible** en la interfaz y el README, y **checkbox obligatorio** de responsabilidad antes de copiar o
   descargar.

## Stack

React, TypeScript (`strict`), Vite, Tailwind CSS, `lucide-react`, Vitest y `jspdf` o `pdf-lib` para el PDF. Usa npm.
Antes de agregar otra dependencia, justifica por qué no basta con lo que hay.

## Arquitectura

```
src/
  data/
    isps.ts            Registro declarativo de operadores
    legal-co.ts        Referencias legales, avisos y festivos de Colombia
  engine/              TypeScript puro: sin React ni DOM
    types.ts           Modelo de datos (Outage, Claim, Holder, Isp)
    duration.ts        Horas sin servicio
    businessDays.ts    Días hábiles en Colombia
    pqrsGenerator.ts   Versión completa, versión corta y estructura del PDF
    pdfExporter.ts     PDF en el navegador
    icsExporter.ts     Recordatorio de calendario
  components/          Interfaz accesible y mobile-first
```

- `components` depende de `engine` y `data`; nunca al revés.
- Agregar un operador debe requerir editar solo `src/data/isps.ts`.
- Los textos legales viven solo en `src/data/legal-co.ts`, no dentro de componentes ni del generador.
- El reclamo recibe `outages: Outage[]`, aunque la interfaz v1 capture una sola caída. Así v2 puede sumar varias.
- Las funciones que dependen de la fecha actual la reciben como parámetro (`now`), para poder probarlas.

## Convenciones

- Interfaz, documentación y textos de la PQRS en español colombiano. Identificadores de código en inglés.
- Fechas en `America/Bogota`.
- Todo cambio en `engine/` lleva tests.
- Commits pequeños con [Conventional Commits](https://www.conventionalcommits.org/es/).
- Accesibilidad: labels reales, foco visible, contraste AA y áreas táctiles de al menos 44 px.

## Comandos

Aún no existen. Al crear el proyecto, define estos scripts y mantenlos funcionando:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local |
| `npm run build` | Verifica tipos y compila |
| `npm test` | Tests del motor |
| `npm run lint` | Lint |

Antes de dar algo por terminado deben pasar `lint`, `test` y `build`. Si alguno falla o no se corrió, dilo.
