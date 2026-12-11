# Automatización diaria de Sputify y PINTARREST

## Qué hace

- Intenta agregar hasta **30 canciones** al array `tracks` de `sputify/sputify.js`, con IDs correlativos, categorías variadas y sin repetir los datos ya presentes ni el historial de control.
- Intenta agregar hasta **30 futbolistas** nuevos a `pinterest/index.html`, con imágenes descargadas a `pinterest/imagenes/` y nombres en el atributo `alt`.
- Actualiza `pinterest/creditos.html` con el autor, licencia y enlace al archivo original de cada imagen nueva.
- Guarda los identificadores y nombres usados en `data/auto-added.json` para reducir duplicados entre ejecuciones.
- Se ejecuta todos los días a las **10:00 de Argentina (UTC-3)** y también se puede iniciar a mano desde GitHub Actions.

La cifra 30 es un objetivo máximo por ejecución, no una garantía: si las fuentes no ofrecen suficientes canciones o fotografías que pasen las verificaciones, incorpora las disponibles y termina sin fallar por esa razón.

## Por qué no se usa Spotify Client Credentials para llenar el array

Spotify restringe la creación de copias persistentes y bases de datos con contenido/metadatos obtenidos de su plataforma. Por eso la automatización obtiene los datos básicos de grabaciones desde MusicBrainz (núcleo CC0) y conserva la búsqueda existente de Spotify dentro de Sputify: cuando el usuario reproduce una canción, el reproductor la busca en Spotify después del inicio de sesión OAuth PKCE.

Así, **no hay que crear un Client Secret ni guardarlo en GitHub Actions**. Tampoco debe escribirse un Client Secret en `sputify.js` ni en ningún archivo público. La integración actual de Spotify y su `SPOTIFY_REDIRECT_URI` dinámico quedan intactos.

MusicBrainz no requiere clave para consultas públicas no comerciales, pero solicita un `User-Agent` identificable y limita las peticiones a una por segundo. Para uso comercial, hay que consultar sus condiciones/planes.

## Fuentes de imágenes

Wikidata se usa para identificar futbolistas y los archivos asociados. Antes de descargar una imagen, el script consulta los metadatos de Wikimedia Commons. Solo acepta archivos raster con una licencia libre identificada (CC0, dominio público, CC BY o CC BY-SA) y el campo de autoría (Artist) informado en la ficha de Commons. Rechaza licencias no comerciales, sin obras derivadas y archivos sin autor identificable. Los créditos automáticos incluyen el nombre del autor, la licencia, el enlace a la licencia y el enlace al archivo original.

Las condiciones se aplican a cada archivo por separado. Revisá la ficha de Commons si vas a reutilizar una foto para otro proyecto o con fines comerciales.

## Configuración en GitHub

1. Abrí el repositorio `martindalucero-creator/portfolio` en GitHub.
2. Subí el contenido de este ZIP directamente a la **raíz** del repositorio (donde ya están `index.html`, `pinterest/` y `sputify/`). No dejes una carpeta contenedora adicional.
3. Confirmá que existan estos archivos:
   - `.github/workflows/diario.yml`
   - `scripts/diario.js`
   - `data/auto-added.json`
   - `README_AUTOMATIZACION.md`
4. Entrá a **Settings → Actions → General → Workflow permissions**.
5. Seleccioná **Read and write permissions** y guardá con **Save**.
6. No hace falta crear Secrets para esta versión: no usa Spotify Client Credentials ni una API key privada para MusicBrainz/Wikimedia.

## Cómo probarlo por primera vez

1. Hacé commit y push de los archivos nuevos a la rama `main`.
2. Abrí la pestaña **Actions** del repositorio.
3. En la lista de la izquierda seleccioná **Actualizar Sputify y PINTARREST**.
4. Presioná **Run workflow**, elegí `main` y volvé a presionar **Run workflow**.
5. Abrí la ejecución para ver el resumen. Si las fuentes tienen suficientes resultados válidos, el script agregará hasta 30 canciones y hasta 30 futbolistas; si hay menos, agregará los disponibles.
6. Cuando termine, revisá `sputify/sputify.js`, `pinterest/index.html`, `pinterest/creditos.html`, `pinterest/imagenes/` y `data/auto-added.json`. El commit automático aparecerá en `main`.

Con GitHub Pages configurado como **Deploy from a branch → main → /(root)**, el push a `main` publica los cambios automáticamente. El workflow existente `.github/workflows/static.yml` se conserva sin modificaciones.

## Comprobación local opcional

Desde la carpeta raíz del repositorio, con Node.js instalado, ejecutá:

```bash
node scripts/diario.js --check
```

Este modo solo cuenta las entradas actuales y no llama a las APIs ni modifica archivos. Para la ejecución diaria real, GitHub Actions ejecuta `node scripts/diario.js`.

## Si un día no aparecen 30 novedades

No es un error: el script informa cuántos resultados pudo validar, conserva el historial y continúa. Si una fuente limita temporalmente las consultas, podés volver a ejecutar el workflow manualmente más tarde. No borres `data/auto-added.json`, porque contiene el historial que evita repeticiones.
