# Cómo contribuir

Gracias por ayudar. El proyecto está empezando: antes de un cambio grande, abre un issue para acordarlo.

## Reglas básicas

- Respeta las líneas rojas de [`AGENTS.md`](AGENTS.md): sin servidor, sin rastreo y sin datos legales inventados.
- Una sola cosa por Pull Request, con tests si tocas `src/engine/`.
- **Nunca publiques datos personales** en issues, capturas o ejemplos: nombres, cédulas, direcciones, contratos ni
  radicados. Usa datos ficticios.

## Agregar o corregir un operador

Los operadores estarán en `src/data/isps.ts`. Incluye nombre comercial, razón social, canales de PQRS, el enlace a la
fuente oficial y la fecha en que lo verificaste.

## Corregir un texto legal

Los textos estarán en `src/data/legal-co.ts` y el estado de verificación en [`docs/LEGAL.md`](docs/LEGAL.md). Enlaza la
norma vigente en una fuente oficial; un blog o una respuesta de IA no son suficientes.
