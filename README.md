# Archivo de paquetes npm de antonydevtech

Espejo local de todo lo publicado en npm por la cuenta `@antonydevtech`: los tarballs publicados de todas las versiones, el packumento de cada paquete y **el código ya descomprimido** para poder leerlo cuando quieras sin abrir un `.tgz`.

Los datos salen del registry público de npm y se regeneran con `node actualizar.mjs`.

## Paquetes

| Paquete | Versiones | Última |
|---|---|---|
| `@antonydevtech/dev-logger` | 0.0.0-stage, 0.1.0, 0.1.1, 0.1.2 | 0.1.2 |
| `@antonydevtech/jquery-spa-core` | 0.0.0-stage, 0.1.0, 0.1.1, 0.1.2, 0.1.3 | 0.1.3 |
| `@antonydevtech/spa-build` | 0.0.0-stage, 0.1.0 | 0.1.0 |
| `@antonydevtech/spa-loading-effect` | 0.0.0-stage, 0.1.0, 0.1.1 | 0.1.1 |
| `@antonydevtech/spa-server` | 0.0.0-stage, 0.1.0, 0.1.1 | 0.1.1 |
| `@antonydevtech/vanilla-spa-core` | 0.0.0-stage, 0.1.0 | 0.1.0 |

El detalle de cada versión (fecha, tamaño, SHA-1, estado de integridad y ruta del tarball) está en [`INDEX.md`](./INDEX.md), que se regenera en cada corrida.

## Estructura

```
.
├── actualizar.mjs            script que sincroniza todo el archivo
├── INDEX.md                  tabla generada con todas las versiones
├── @antonydevtech/
│   └── <paquete>/
│       ├── packument.json    metadatos del registry (versiones, hashes, fechas, readme)
│       └── <versión>/
│           ├── <paquete>-<versión>.tgz            tarball publicado
│           └── <paquete>-<versión>/package/…      el mismo tarball descomprimido
├── .gitignore
└── npm_recovery_codes.txt    SECRETO — ignorado por git, nunca versionar
```

Carpetas de herramientas que no forman parte del archivo: `.atl/` (caché local de Gentle Shell, ignorada por git) y `workflows/` (notas locales, ignorada por git).

Para ver el código de un paquete abrí directamente, por ejemplo:

```
@antonydevtech/spa-server/0.1.0/spa-server-0.1.0/package/src/
```

Las versiones `0.0.0-stage` son marcadores de publicación: solo traen `package.json` y `README.md`.

## Uso

Requisitos: Node 18 o superior (el entorno actual usa Node 24) y el comando `tar` del sistema para descomprimir. No hay dependencias: no hace falta `npm install`. El script no necesita `package.json` y tampoco acepta flags.

```
node actualizar.mjs
```

Qué hace, en orden, para cada paquete de la lista `PACKAGES`:

1. Baja el packumento del registry y **sobrescribe** `packument.json` (registro de los metadatos publicados).
2. Recorre cada versión publicada y crea su carpeta.
3. Si el `.tgz` ya existe en disco, lo verifica contra el `shasum` (SHA-1) y el `integrity` (SHA-512) del registry; si está íntegro no lo vuelve a bajar.
4. Si falta o no coincide, descarga el tarball publicado; si falló la descarga corta la corrida con error.
5. Verifica los hashes del archivo final y, si coincide, descomprime el código en `<versión>/<archivo>/` (convención de npm: el contenido queda dentro de `package/`). Si el árbol ya existía y el tarball no cambió, no lo toca; si el tarball se volvió a descargar, reemplaza el árbol. La extracción se hace en una carpeta temporal y recién al terminar bien se mueve, así nunca queda un árbol a medias.
6. Regenera `INDEX.md` y muestra el resumen final: `filas`, `descargadas ahora` y `todas OK`.

Detalle: si alguna versión no coincide con sus hashes, la fila queda como `INTEGRIDAD FALLIDA` en el índice pero el proceso **no** sale con error; revisá que el resumen diga `todas OK: true`.

## Agregar un paquete nuevo

1. Agregá el nombre a la lista `PACKAGES` de `actualizar.mjs`, en orden alfabético.
2. Corré `node actualizar.mjs`: descarga todas las versiones publicadas, verifica, descomprime y regenera `INDEX.md`.

La ruta de destino está fija en la constante `DEST` de `actualizar.mjs`; si movés la carpeta, actualizala.

## Notas

- `node actualizar.mjs` es idempotente: correrlo dos veces sin cambios en npm deja todo igual (`descargadas ahora: 0`).
- El código descomprimido es estado derivado de los tarballs verificados (se puede reconstruir con el script). Si editás código de un paquete, hacelo en el repo de origen, no acá: la próxima re-descarga lo reemplaza.
- `npm_recovery_codes.txt` está ignorado por git; nunca lo agregues al historial ni lo compartas.
- Rama inicial del repo: `main`.
