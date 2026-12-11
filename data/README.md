# Automatización diaria del portfolio

Este proyecto agrega novedades a **Sputify** y **PINTARREST** con GitHub Actions. No necesita frameworks ni paquetes de npm; requiere Node.js 22, que GitHub Actions instala automáticamente.

## Archivos de esta automatización

- `.github/workflows/diario.yml`: ejecución diaria y ejecución manual.
- `scripts/diario.js`: consulta las fuentes, detecta duplicados, descarga imágenes y actualiza los archivos del sitio.
- `data/auto-added.json`: historial persistente de canciones, futbolistas, archivos y cursor de búsqueda. No lo borres: se usa para evitar repeticiones.
- `pinterest/creditos.html`: recibe los créditos de las fotografías nuevas.

## Fuentes y licencias

- **Canciones:** MusicBrainz Web Service. Se guardan metadatos básicos (título, artista y lanzamiento) del núcleo de datos CC0. La API no exige clave para consultas públicas no comerciales; sí exige un `User-Agent` identificable y un máximo de una petición por segundo. Los géneros se asignan por grupos de artistas configurados en `scripts/diario.js`.
- **Vinculación con Spotify:** `sputify.js` conserva la búsqueda de la canción en Spotify al reproducirla después de que el usuario inicie sesión con OAuth PKCE. La automatización no copia ni almacena metadatos de Spotify.
- **Futbolistas:** Wikidata aporta el jugador y el archivo relacionado. Antes de descargarlo, se consulta la ficha de Wikimedia Commons. Solo se admiten imágenes raster con licencia identificable CC0, dominio público, CC BY o CC BY-SA, con el campo de autoría (Artist) informado en la ficha del archivo. Se rechazan licencias NC/ND y archivos sin autor verificable.
- **Créditos:** cada fotografía agregada incluye autor, licencia, enlace a la licencia y enlace a la página del archivo en Commons. Las licencias pueden imponer condiciones de atribución o compartir igual; revisá la ficha original si vas a reutilizar una imagen fuera de este proyecto.

La API de MusicBrainz es gratuita para uso no comercial. Para un uso comercial, consultá sus condiciones y planes.
