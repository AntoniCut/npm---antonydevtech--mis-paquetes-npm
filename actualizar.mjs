/*
    *  ------------------------------------------------------------------------------------------  *
    *  -----  actualizar.mjs  --  /home/antonydev/antonydev-desarrollos/npm/actualizar.mjs  -----  *
    *  ------------------------------------------------------------------------------------------  *
*/

//  -----  uso: node actualizar.mjs (descarga sólo las versiones nuevas y regenera INDEX.md)  -----

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

/** - `directorio destino del historial de paquetes` */
const DEST = '/home/antonydev/antonydev-desarrollos/npm';

/** - `paquetes publicados por la cuenta antonydevtech` */
const PACKAGES = [
    '@antonydevtech/dev-logger',
    '@antonydevtech/jquery-spa-core',
    '@antonydevtech/spa-build',
    '@antonydevtech/spa-loading-effect',
    '@antonydevtech/spa-server',
    '@antonydevtech/vanilla-spa-core',
];

/**
 * - Descarga el texto de una URL y falla si la respuesta no es OK.
 * @param {string} url - URL a pedir.
 * @return {Promise<string>} - `cuerpo de la respuesta`.
 */
const fetchText = async (url) => {

    const response = await fetch(url);

    //  -----  fallar si la respuesta no es OK  -----
    if (!response.ok)
        throw new Error(`HTTP ${response.status} en ${url}`);

    //  -----  devolver el cuerpo como texto  -----
    return response.text();
};

/**
 * - Calcula el sha1 y el integrity sha512 de un buffer.
 * @param {Buffer} buffer - Contenido del tarball.
 * @return {{ sha1: string, sha512: string }} - `Hashes calculados`.
 */
const hashBuffer = (buffer) => ({

    sha1: createHash('sha1').update(buffer).digest('hex'),
    sha512: `sha512-${createHash('sha512').update(buffer).digest('base64')}`,
});

/** - `tar del sistema para descomprimir los tarballs` */
const execFileAsync = promisify(execFile);

/**
 * - Extrae el tarball en la carpeta de su código para poder leerlo sin abrir el archivo.
 * @param {string} tarball - Ruta del tarball ya verificado.
 * @param {string} targetDir - Carpeta destino del árbol extraído.
 * @param {boolean} force - `true para re-extraer aunque el árbol ya exista`.
 * @return {Promise<boolean>} - `true si extrajo ahora, false si ya estaba extraído`.
 */
const extractTarball = async (tarball, targetDir, force) => {

    //  -----  no extraer si el árbol ya está descomprimido  -----
    if (!force && existsSync(join(targetDir, 'package', 'package.json')))
        return false;

    /** - `carpeta temporal para no dejar el árbol a medias si tar falla` */
    const staging = `${targetDir}.tmp`;

    //  -----  limpiar restos de una corrida anterior  -----
    await rm(staging, { recursive: true, force: true });
    await mkdir(staging, { recursive: true });

    //  -----  descomprimir con el tar del sistema  -----
    try {

        await execFileAsync('tar', ['-xzf', tarball, '-C', staging]);
    }
    catch (error) {

        //  -----  si falla, borrar el temporal y cortar la corrida  -----
        await rm(staging, { recursive: true, force: true });
        throw new Error(`no se pudo extraer ${tarball}: ${error.message}`);
    }

    //  -----  reemplazar el árbol anterior por el recién extraído  -----
    await rm(targetDir, { recursive: true, force: true });
    await rename(staging, targetDir);
    return true;
};

/** 
 * @type {Array<{ 
     * pkg: string, 
     * version: string, 
     * date: string, 
     * size: number, 
     * shasum: string, 
     * ok: boolean, 
    * file: string, 
    * estado: string, 
    * deprecated: string|undefined 
    * }> }>} - `filas para el índice` 
 */
const rows = [];

/** @type {number} - `versiones descargadas en esta corrida` */
let descargadas = 0;

//  -----  recorrer los paquetes de la cuenta  -----
for (const pkg of PACKAGES) {

    /** - `packumento completo del paquete desde el registry` */
    const packument = JSON.parse(await fetchText(`https://registry.npmjs.org/${pkg.replace('/', '%2F')}`));

    /** - `directorio del paquete en el destino` */
    const pkgDir = join(DEST, ...pkg.split('/'));

    //  -----  crear el directorio del paquete  -----
    await mkdir(pkgDir, { recursive: true });

    //  -----  guardar el packumento como metadato de historial  -----
    await writeFile(join(pkgDir, 'packument.json'), JSON.stringify(packument, null, 2));

    /** @type {string[]} - `versiones publicadas del paquete` */
    const versions = Object.keys(packument.versions);

    console.log(`${pkg} → ${versions.join(', ')}`);

    //  -----  revisar cada versión publicada  -----
    for (const version of versions) {

        /** - `metadatos de distribución de la versión` */
        const dist = packument.versions[version].dist;

        /** - `nombre del archivo tarball en el registry` */
        const fileName = dist.tarball.split('/').pop();

        /** - `directorio de la versión en el destino` */
        const versionDir = join(pkgDir, version);

        /** - `ruta final del tarball en el destino` */
        const target = join(versionDir, fileName);

        //  -----  crear el directorio de la versión  -----
        await mkdir(versionDir, { recursive: true });

        /** @type {Buffer|undefined} - `tarball ya descargado, si existe` */
        let buffer;

        //  -----  intentar leer el tarball ya descargado  -----
        try {

            buffer = await readFile(target);

        }

        //  -----  si no existe, se descarga más abajo  -----
        catch {

            buffer = undefined;
        }

        /** - `hashes del tarball que ya estaba en disco` */
        const existing = buffer ? hashBuffer(buffer) : undefined;

        /** - `true si el tarball en disco sigue íntegro` */
        const existingOk = existing?.sha1 === dist.shasum && (!dist.integrity || existing.sha512 === dist.integrity);

        /** - `estado de la versión en esta corrida` */
        let estado;

        //  -----  descargar sólo si falta o si el archivo en disco está corrupto  -----
        if (buffer && existingOk) {

            estado = 'ya estaba';
        }
        else {

            /** - `respuesta con el tarball publicado` */
            const response = await fetch(dist.tarball);

            //  -----  fallar si el tarball no se puede descargar  -----
            if (!response.ok)
                throw new Error(`HTTP ${response.status} en ${dist.tarball}`);

            //  -----  leer el contenido descargado  -----
            buffer = Buffer.from(await response.arrayBuffer());

            //  -----  guardar el tarball publicado  -----
            await writeFile(target, buffer);

            estado = 'descargada';
            descargadas += 1;
        }

        /** - `hashes del tarball final` */
        const hashes = hashBuffer(buffer);

        /** - `true si los hashes coinciden con los publicados` */
        const ok = hashes.sha1 === dist.shasum && (!dist.integrity || hashes.sha512 === dist.integrity);

        /** - `carpeta donde queda el código descomprimido de la versión` */
        const extractDir = join(versionDir, fileName.replace(/\.tgz$/, ''));

        /** - `true si se extrajo el código en esta corrida` */
        const extraida = ok ? await extractTarball(target, extractDir, estado === 'descargada') : false;

        rows.push({
            pkg,
            version,
            date: packument.time?.[version] ?? '',
            size: buffer.length,
            shasum: hashes.sha1,
            ok,
            file: `${pkg.split('/').join('/')}/${version}/${fileName}`,
            estado,
            deprecated: packument.versions[version].deprecated,
        });

        /** - `estado del código descomprimido de la versión` */
        const codeState = extraida ? 'código extraído' : (ok ? 'código ya estaba' : 'código sin extraer');

        console.log(`  ${version}: ${buffer.length} bytes · sha1/sha512 ${ok ? 'OK' : 'MISMATCH'} · ${estado} · ${codeState}`);
    }
}

/** - `líneas markdown del índice` */
const lines = [
    '# Historial de paquetes npm de antonydevtech',
    '',
    'Descargado del registry público de npm: tarballs publicados (todas las versiones), el packumento de cada paquete y su código descomprimido en `<paquete>/<versión>/<archivo>/package/`.',
    'Regenerado con `node actualizar.mjs` (sólo baja las versiones nuevas, verifica la integridad de todo y descomprime el código que falte).',
    '',
    '| Paquete | Versión | Publicado | Tamaño | SHA-1 | Estado | Archivo |',
    '|---|---|---|---:|---|---|---|',
];

//  -----  agregar una fila al índice por cada versión  -----
for (const row of rows) {

    //  -----  describir el estado: deprecada, integridad o descarga  -----
    const note = row.deprecated ? `deprecada: ${String(row.deprecated).replace(/\|/g, '\\|')}` : (row.ok ? 'OK' : 'INTEGRIDAD FALLIDA');

    lines.push(`| \`${row.pkg}\` | ${row.version} | ${row.date.slice(0, 10)} | ${row.size} B | \`${row.shasum.slice(0, 12)}…\` | ${note} | [\`${row.file}\`](./${row.file}) |`);
}

lines.push('');

//  -----  guardar el índice regenerado  -----
await writeFile(join(DEST, 'INDEX.md'), lines.join('\n'));

console.log(`\nfilas: ${rows.length} · descargadas ahora: ${descargadas} · todas OK: ${rows.every((row) => row.ok)}`);
