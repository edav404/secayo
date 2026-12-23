# Contribuir a SeCayó

Lee [AGENTS.md](AGENTS.md) antes de modificar el proyecto. Trabaja en una rama enfocada y escribe el asunto del commit en imperativo español, por ejemplo `Corrige el cálculo al cambiar de mes`.

## Cómo preparar un cambio

- Para actualizar operadores o textos normativos, edita `src/data/`, cita la fuente primaria y la fecha de consulta en `src/data/sources.md`. Documenta las excepciones. Marca cualquier punto pendiente con `VERIFY_BEFORE_DEPLOY`. Nunca adivines enlaces, artículos ni umbrales.
- Para cambiar una plantilla, usa casos sintéticos en Vitest. Comprueba la carta, la versión de chat, los campos opcionales y las solicitudes desmarcadas.
- Para cambiar el monitor, simula estados y tiempos en Go. Incluye ausencia de datos y cambios de red. No uses clientes reales, credenciales, identificadores de red ni archivos SQLite de usuarios.
- Conserva la navegación por teclado, los mensajes de error accesibles y la compatibilidad a 320 px. Usa solo recursos locales.

## Antes del PR

Ejecuta `npm run lint`, `npm test` y `npm run build`. Para cambios en la interfaz, ejecuta también `npm run test:mobile` con el servidor local activo. Para el monitor, ejecuta `go test ./...` y `go vet ./...` dentro de `monitor/`. Los pasos de instalación están en [README.md](README.md).

Describe el problema y el resultado, enlaza la incidencia si existe e indica qué probaste, qué no y por qué. Incluye capturas móviles cuando cambie la interfaz. Oculta datos personales, direcciones de red y QR. No incluyas bases de datos, archivos de entorno, registros privados, ejecutables ni credenciales en el PR.
