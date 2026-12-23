# SeCayó

Herramienta abierta para preparar en el celular una reclamación por interrupciones de internet hogar en Colombia. El objetivo es obtener un borrador en menos de dos minutos. No requiere cuenta y **no radica la solicitud**. No es asesoría jurídica.

## Usar la web

1. Elige Tigo, Claro, Movistar, ETB, Somos u Otro. Registra una o varias interrupciones en hora colombiana. Las fechas no se pueden superponer.
2. Ajusta las solicitudes y completa los datos del titular. Si omites el contrato, busca `[COMPLETAR]` antes de radicar.
3. Edita por separado la carta y el mensaje para chat. Confirma tu responsabilidad para copiar o descargar. El PDF conserva la carta editada. La versión para chat resume los primeros tres periodos y el total.
4. Radica personalmente por un canal oficial y conserva la constancia. Después indica la fecha efectiva para descargar el recordatorio de calendario. Es una estimación y puede haber ampliaciones.

Los datos del formulario viven en la pestaña. Recargar descarta el borrador. La aplicación no envía datos del titular ni usa IA, analítica o fuentes remotas. El portapapeles y los documentos descargados quedan bajo tu control. Los sitios del operador tienen sus propias políticas. Se requiere conexión para la primera carga pública y para recursos aún no descargados.

## Desarrollo

Usa Node.js 24 con npm y Go 1.24.4 o posterior. En Windows con restricciones de PowerShell usa `npm.cmd`. Desde la raíz ejecuta:

```sh
npm ci
npm run dev
```

Para comprobar la web, en otra terminal:

```sh
npm run lint
npm test
npm run build
npm run test:mobile
```

La prueba móvil abre Chrome instalado en modo headless y espera la web en `http://127.0.0.1:5173`. Acepta otra URL local como argumento, por ejemplo `npm run test:mobile -- http://localhost:4173` con `npm run preview` activo. Usa datos ficticios y guarda capturas y descargas en `output/`. Comprueba las copias, la aceptación obligatoria, la exportación y que la web no contacte servicios externos durante el flujo. El portapapeles del equipo puede cambiar.

## Monitor opcional

Usa el ZIP de Windows x64 o un servidor Ubuntu en la red de casa. Consulta la [guía de instalación y compilación](packaging/README.md). Para Docker en Ubuntu:

```sh
docker compose up --build -d
```

En el equipo abre `http://localhost:8787`. En un servidor sin escritorio usa el túnel SSH de la guía. Confirma que estás en la red que deseas medir y pulsa **Activar medición**. Esta elección se conserva entre reinicios. Mantén el equipo encendido y el proceso abierto. Pausa desde el tablero.

- Cada 30 segundos se comprueba la puerta de enlace IPv4 y varios destinos HTTPS. La primera red identificable con salida a internet queda registrada mediante una huella de la MAC de la puerta de enlace y la subred. Si cambias de router, utiliza otro directorio de datos para separar las redes.
- Los destinos predeterminados son Google, Cloudflare y Microsoft. Verán la IP pública y los metadatos normales de conexión. Para cambiarlos define `PQRS_TARGETS` con entre dos y cinco URLs HTTPS de hosts diferentes, separadas por comas y sin credenciales ni parámetros. En Compose añádela a `environment`.
- Una respuesta HTTPS, incluso una redirección o un error HTTP, demuestra conectividad con ese destino. Un fallo parcial no se suma. Tres muestras fallidas consecutivas en la misma red con el router accesible confirman una interrupción observada. Esta regla técnica no define derechos de compensación. La resolución temporal es de 30 segundos.
- El equipo apagado, las pausas y los cambios de red no generan horas reclamadas. Los microcortes y el router inaccesible se pueden declarar manualmente tras revisarlos. VPN, doble conexión, cambios de puerta de enlace y filtros de red pueden alterar la medición. El registro no certifica la causa ni es resistente a manipulación local.
- SQLite conserva hasta 90 días consultables en `%LOCALAPPDATA%\PQRS-Monitor` o `/data`. Las muestras vencidas se sobrescriben en un anillo o se anonimizan al iniciar y cada hora. La huella de red de referencia y la preferencia de activación se conservan.
- Selecciona el mes y las caídas para preparar una PQRS. El QR comparte el mes completo, no los datos del titular. El celular debe estar en la misma red. El acceso es de un solo uso y caduca a los dos minutos. El puerto privado 8788 sigue sirviendo los archivos estáticos hasta 30 minutos. HTTP local no cifra el tráfico. Utiliza solo redes de confianza, nunca abras puertos hacia internet y no publiques el QR.

```sh
cd monitor
go test ./...
go vet ./...
```

Después de crear el ZIP, `npm run test:monitor` desde la raíz comprueba el ejecutable Windows con una base de prueba aislada y un mes simulado. Para probar también un QR real en una interfaz privada del equipo, establece `PQRS_TEST_LAN=1` únicamente en una red de confianza y deja libres 8787 y 8788.

Si el contenedor de compilación no confía en el certificado del proxy de Go, conserva TLS y proporciona los módulos desde una caché local verificada. En PowerShell, desde la raíz y con Docker Desktop activo:

```powershell
$env:GOPATH = "$PWD\.cache\gopath"
go -C monitor mod download
go -C monitor mod verify
docker buildx build --load --build-context gomodules=.cache/gopath/pkg/mod/cache/download -t secayo-monitor:latest .
```

## Organización

```text
src/
  App.tsx, components/   Flujo, consentimiento y panel
  data/                  Operadores, documentos, pretensiones y fuentes
  engine/                Carta, chat, PDF, calendario y pruebas
  summary.ts, time.ts    Recorte mensual y validación de fechas
public/                  Marca e ilustración locales
monitor/
  main.go, http.go       Servicio local y acceso temporal
  internal/probe/        Red y comprobaciones HTTPS
  internal/history/      SQLite, clasificación y eventos locales
packaging/               ZIP, Inno Setup y guía de operación
scripts/                 Pruebas de navegador
.github/workflows/       Pages y paquetes Windows
```

El futuro adaptador para Telegram u OpenClaw puede consumir `history.Events` localmente. Todavía no hay bot, envío automático ni transferencia a terceros. Cualquier integración externa requiere autorización y debe limitarse a avisos mínimos.

## Publicación

Revisa [VERIFY_BEFORE_DEPLOY](#verify_before_deploy). En el repositorio GitHub habilita **Settings → Pages → GitHub Actions**. El flujo `deploy.yml` prueba la web y el monitor en Linux y Windows y publica únicamente `dist/` desde `main`. Con GitHub CLI autenticado y los workflows ya disponibles en GitHub puedes activar las ejecuciones manuales:

```sh
gh workflow run deploy.yml --ref main
gh workflow run release.yml --ref main
```

La segunda ejecución genera artefactos de Windows. Para crear una publicación descargable usa un tag de versión estable, por ejemplo `v0.1.0`, en GitHub. El enlace público a las descargas depende de que exista una publicación. No subas el proyecto completo a Pages.

## VERIFY_BEFORE_DEPLOY

- [ ] Revisar la vigencia, modificaciones y suspensiones de la CRC 5050, las excepciones al CUN y la procedencia de los recursos con las [fuentes oficiales](src/data/sources.md).
- [ ] Confirmar el calendario aplicable, los festivos y posibles ampliaciones. El recordatorio inicial no declara silencio administrativo positivo.
- [ ] Comprobar los canales de los cinco operadores, especialmente Tigo y Movistar. No inferir enlaces para Otro.
- [ ] Validar en Ubuntu con Ethernet y un celular real la recuperación de la conexión, el cambio de red, la suspensión y el QR. Probar un navegador integrado de redes sociales.
- [ ] Probar el instalador en Windows limpio, comparar los hashes y revisar el acceso público de Pages y Releases.
- [ ] Medir el tiempo real con personas usuarias sin telemetría. Confirmar el uso de marcas de operadores antes de difusión.

Las referencias a los operadores son identificativas. El proyecto es independiente. Consulta [CONTRIBUTING.md](CONTRIBUTING.md) y la [licencia MIT](LICENSE).
