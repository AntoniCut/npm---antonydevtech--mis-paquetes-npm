# AGENTS.md

Guía para agentes que trabajen en esta carpeta.

## Qué es este repo

Archivo local (espejo) de todo lo publicado en npm por la cuenta `@antonydevtech`: tarballs publicados, metadatos del registry y código descomprimido para lectura. **No es el código fuente** de los paquetes: el código de los paquetes vive en su repo de origen (los `package.json` publicados apuntan a un monorepo upstream). Ver `README.md` para la descripción completa y la estructura.

Cuenta con 6 paquetes publicados (13 versiones en total): `dev-logger`, `jquery-spa-core`, `spa-build`, `spa-loading-effect`, `spa-server` y `vanilla-spa-core`, todos bajo el scope `@antonydevtech`.

## Comandos

```bash
node actualizar.mjs   # sincroniza: baja versiones nuevas, verifica hashes, descomprime y regenera INDEX.md
```

- Sin flags, sin `npm install`: script ESM plano sin dependencias.
- Requiere Node 18+ y el `tar` del sistema (la extracción usa `tar -xzf` vía `child_process`).
- La ruta destino está fija en `DEST` dentro de `actualizar.mjs`; si se mueve la carpeta, hay que actualizarla.
- No hay suite de tests. Al tocar el script, la verificación es correrlo y comprobar: código de salida 0, resumen `todas OK: true`, `INDEX.md` con las filas esperadas, y que cada árbol extraído coincida con el contenido de su tarball (se puede comparar con `tar -xzf` a un temporal + `diff -r`).

## Reglas

- **Nunca leer, imprimir ni versionar `npm_recovery_codes.txt`**: son códigos de recuperación de npm. Está en `.gitignore`; no lo agregues al repo ni lo pegues en salidas.
- **No editar a mano** lo que genera el script: `INDEX.md`, los `packument.json` y los árboles descomprimidos `@antonydevtech/<paquete>/<versión>/<paquete>-<versión>/package/…`. Se regeneran o reemplazan en cada sincronización; los cambios se harían en el repo de origen de cada paquete.
- **No editar tarballs** (`.tgz`): la integridad se valida contra los hashes del registry; si uno no coincide, el script lo vuelve a descargar.
- Para **agregar un paquete publicado**: sumarlo a `PACKAGES` en `actualizar.mjs` (orden alfabético) y correr `node actualizar.mjs`.
- Al **cambiar el comportamiento del script**, mantener la verificación de integridad (SHA-1 `shasum` + SHA-512 `integrity`) antes de extraer y no dejar árboles a medias (extracción en carpeta temporal y reemplazo al final).
- **Idioma**: los comentarios del código y la documentación de este repo van en español, siguiendo la convención existente (comentarios con separadores `// ----- texto -----`, JSDoc en español, encabezado de archivo con su ruta).
- **`.gitignore`**: mantener ignorados `npm_recovery_codes.txt`, `.atl/` (caché local de herramientas) y `workflows/` (notas locales). Rama del repo: `main`. No commitear ni empujar sin pedido explícito del humano.
- Las carpetas `.atl/` y `workflows/` son locales y descartables; no son parte del archivo.
