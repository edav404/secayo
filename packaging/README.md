# Empaquetado y operación

## Windows: instalar o ejecutar el ZIP

El release contiene `pqrs-monitor-setup.exe`, `pqrs-monitor-windows-amd64.zip` y `SHA256SUMS.txt`. El instalador trabaja para el usuario actual, sin permisos de administrador. Instala en `%LOCALAPPDATA%\Programs\PQRS Monitor`, crea el acceso en el menú Inicio y ofrece acceso en el escritorio e inicio de sesión como opciones desmarcadas.

Para la edición portátil, extrae todo el ZIP y abre `pqrs-monitor.exe`. Mantén `dist/` junto al ejecutable. No requiere Node.js, Go ni un servidor externo. La consola debe permanecer abierta; usa Ctrl+C para detener el monitor. El tablero se abre en `http://localhost:8787`. Los datos se conservan en la ubicación del usuario elegida por el monitor, fuera de la carpeta del programa. Antes de actualizar, detén el proceso. La desinstalación no elimina el historial de la base de datos.

No hay firma de código configurada ni certificado requerido. Windows puede pedir confirmación por un ejecutable sin firma. Comprueba su procedencia y compara los hashes con `Get-FileHash` antes de abrirlo.

## Compilar en Windows

Requisitos: Node.js 24, npm y Go compatible con `monitor/go.mod`. Desde la raíz:

```powershell
./packaging/build-windows.ps1
```

El script ejecuta instalación reproducible, pruebas web, compilación web, pruebas Go y compilación Windows x64 con CGO desactivado. Guarda el ZIP y su carpeta en `artifacts/`. Para conservar compilaciones anteriores, elige otra carpeta:

```powershell
./packaging/build-windows.ps1 -Version 0.1.0 -OutputDirectory artifacts/local-002
```

Con `-SkipWebBuild` reutiliza un `dist/` previamente compilado y verificado. El script no descarga ni instala herramientas globales. Para el instalador se necesita Inno Setup 6 disponible de antemano:

```powershell
& 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe' packaging/windows.iss
```

Si el paquete está en otra carpeta, pasa `/DPackageDirectory=C:\ruta\absoluta\al\paquete` al compilador. `AppVersion` puede definirse con `/DAppVersion=0.1.0`.

## Ubuntu con Docker

Requisitos: Docker Engine y Docker Compose en un equipo Ubuntu x86-64 conectado a la red que se desea observar. Descarga el paquete del release y comprueba el hash:

```sh
curl -LO https://github.com/edav404/secayo/releases/latest/download/secayo-monitor-linux-amd64.tar.gz
curl -LO https://github.com/edav404/secayo/releases/latest/download/SHA256SUMS.txt
sha256sum -c --ignore-missing SHA256SUMS.txt
tar xzf secayo-monitor-linux-amd64.tar.gz
cd secayo-monitor
docker load -i secayo-monitor-linux-amd64.tar
docker compose up -d --no-build
```

Para actualizar, detén el servicio, extrae la nueva versión en la misma carpeta y repite los dos últimos comandos. El nombre de la carpeta identifica el volumen con el historial.

Si prefieres compilarlo, desde la raíz del repositorio:

```sh
docker compose up --build -d
docker compose logs --tail 100 monitor
```

El servicio usa la red del host para observar su puerta de enlace y dirección MAC. La imagen incluye `iproute2` e `iputils-ping`. No necesita contenedor privilegiado. El volumen `pqrs-data` monta `/data`; `PQRS_DATA_DIR=/data` mantiene SQLite fuera de la imagen. El proceso usa UID/GID 10001. Si sustituyes el volumen por una carpeta del host, esa carpeta debe permitir escritura a ese UID.

El tablero sigue restringido a loopback: abre `http://localhost:8787` desde el host. Para acceder desde otro equipo, usa un túnel:

```sh
ssh -N -L 8787:127.0.0.1:8787 usuario@equipo-ubuntu
```

Después abre `http://localhost:8787` en el equipo cliente. Docker Desktop en Windows no sustituye el monitor nativo: su red virtual no es la red física de Ubuntu. El acceso temporal por QR, cuando se active desde la aplicación, utiliza el puerto LAN 8788; no publiques el tablero 8787 en la LAN.

Para detener y conservar el historial:

```sh
docker compose stop
```

No retires el volumen de datos. Antes de hacer una copia de SQLite, detén el servicio y conserva la carpeta completa, incluidos sus archivos auxiliares. No ejecutes dos instancias contra la misma base.

## Automatización

`deploy.yml` verifica la web y Go (Windows y Linux). En `main` publica exclusivamente `dist/` en GitHub Pages. Configura Pages para usar GitHub Actions en los ajustes del repositorio. Pages conserva el modo web manual; no ejecuta el monitor ni almacena SQLite.

`release.yml` construye el ZIP y el instalador en un runner Windows al recibir un tag estable `vMAJOR.MINOR.PATCH`. El runner descarga Inno Setup 6.7.4 desde el proyecto oficial, verifica el hash SHA256 y la firma del editor y usa el compilador en modo portátil. En un runner Linux construye la imagen Docker, arma `secayo-monitor-linux-amd64.tar.gz` y comprueba que arranca. Publica las tres descargas y `SHA256SUMS.txt` en el release del tag. La ejecución manual solo genera artefactos, sin crear un release. El token efímero de GitHub Actions es suficiente; no se requieren claves privadas ni tokens personalizados.

Crear o enviar tags, habilitar Pages y ejecutar despliegues son acciones separadas: estos archivos solamente definen su automatización. El repositorio no firma, no sube imágenes a un registro Docker ni consume servicios pagos.
