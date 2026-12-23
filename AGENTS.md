# Repository Guidelines

## Objetivo y alcance

SeCayó permite a cualquier persona en Colombia preparar desde el celular una PQRS por interrupciones de internet hogar en menos de dos minutos. Mantén dos rutas independientes. La web admite el registro manual sin instalar nada. El monitor opcional para Windows y Ubuntu con Docker permite revisar un resumen mensual. La persona decide qué incluir y radica el documento.

El alcance original está en `docs/SPEC.md` y la verificación jurídica en `docs/LEGAL.md`. El monitor pasó de v2 a v1 por decisión expresa.

## Arquitectura y convenciones

- Usa React, TypeScript estricto, Vite, Tailwind y Lucide. Diseña primero para móviles, con teclado, etiquetas visibles y contraste WCAG AA.
- Mantén operadores, guías y fuentes legales en `src/data/`. Verifica cada cambio con fuentes oficiales y registra la fecha. Marca enlaces, umbrales o afirmaciones pendientes con `VERIFY_BEFORE_DEPLOY`.
- Separa la interfaz en `src/components/` del generador determinístico en `src/engine/`. Recibe múltiples caídas y una hora explícita. Respeta el texto editado al copiar y exportar con jsPDF. Usa `[COMPLETAR]` si falta el contrato. Calcula el recordatorio desde la radicación.
- Mantén en `monitor/` las sondas, SQLite local con retención de 90 días y el acceso temporal por QR. Separa los microcortes, cambios de red, periodos sin datos e incidentes por revisar del total observado.

## Líneas rojas

Publica solo recursos estáticos en GitHub Pages. Sin backend central, IA, analítica ni servicios de pago. Los datos del titular permanecen en memoria del navegador. No registres identificadores personales ni los envíes en sondas o enlaces. Telegram y OpenClaw quedan para futuras integraciones voluntarias.

Muestra «No es asesoría jurídica» y exige aceptación antes de copiar o descargar. No atribuyas automáticamente las fallas al operador ni prometas compensación.

## Desarrollo y revisión

Instala con `npm ci`, inicia con `npm run dev`, revisa con `npm run lint`, ejecuta Vitest con `npm test` y compila con `npm run build`. En `monitor/`, ejecuta `go test ./...`. Usa identificadores en inglés, textos en español colombiano y pruebas `*.test.ts` o `*_test.go`.

Escribe commits en imperativo español. En cada PR describe el cambio, vincula la incidencia aplicable y registra verificaciones. Para cambios visuales adjunta capturas móviles con datos ficticios. Nunca incluyas secretos.