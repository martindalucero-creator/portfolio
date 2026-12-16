PORTFOLIO DE MARTÍN
===================

CÓMO ABRIRLO
1. Descomprimí la carpeta martin-portfolio.
2. Abrí index.html con tu navegador.
3. Para editarlo, abrí la carpeta en Visual Studio Code.

PROYECTOS INCLUIDOS
- sputify/sputify.html: plataforma musical con playlists propias, modo aleatorio y reproducción con Spotify Premium.
- pinterest/index.html: PINTARREST, mini Pinterest de fútbol.
- carta-presentacion.html: carta independiente de presentación.
- xXMARTIN777Xx/index.html: carta coleccionable Icon Series — Lionel Messi, hecha solo con CSS.

CONTACTO
- Email: martindalucero@gmail.com
- WhatsApp: +54 261 701 6135 (en el enlace se usa el formato internacional móvil de Argentina).
Los botones de contacto abren un mensaje precargado que se puede editar antes de enviarlo.

ARCHIVOS PRINCIPALES
- index.html: portfolio.
- style.css: estilos del portfolio.
- script.js: menú móvil y animaciones de entrada.
- carta-presentacion.html y carta.css: carta independiente.
- referencias/: imágenes que llegaron como material de referencia.

NOTAS
El portfolio y los proyectos utilizan Google Fonts en algunas páginas; con conexión a internet se cargarán las tipografías elegidas y, sin conexión, se usarán fuentes alternativas.


SPUTIFY — PLAYLISTS, ALEATORIO Y REPRODUCCIÓN CON SPOTIFY PREMIUM
- Playlists propias: se crean con el botón ＋ de la barra lateral o desde "Nueva playlist". Se agregan temas con el botón ＋ de cada canción.
- Las playlists y el modo aleatorio se guardan en este navegador (localStorage); no se suben a tu cuenta de Spotify.
- Modo aleatorio: botón ⤮ del reproductor, o "Aleatorio" en la portada y en cada colección.
- Funciona sin conexión a Spotify para armar listas; para escuchar el tema completo hace falta Premium.

- Sputify se conecta a tu cuenta mediante Spotify Authorization Code + PKCE.
- Usa el Web Playback SDK oficial: las canciones se transmiten desde Spotify y no se descargan ni se guardan en este proyecto.
- El Client ID público de tu aplicación ya está configurado en sputify/sputify.js.
- No hay Client Secret, contraseña ni token privado guardado en los archivos.

CÓMO ABRIR SPUTIFY PARA AUTORIZAR LA CUENTA
1. Abrí la carpeta martin-portfolio en Visual Studio Code.
2. Iniciá Live Server desde el archivo raíz index.html (la carpeta raíz debe quedar en el puerto 5500).
3. Abrí esta dirección exacta: http://127.0.0.1:5500/sputify/sputify.html
4. En Spotify Developer Dashboard, verificá que Redirect URI incluya exactamente:
   http://127.0.0.1:5500/sputify/sputify.html
5. En Sputify, tocá “Conectar Spotify” y aceptá los permisos.
6. Al volver a Sputify, elegí una canción. Los controles inferiores permiten reproducir, pausar, cambiar de tema, mover la posición y ajustar el volumen.

REQUISITOS Y NOTAS
- Se necesita una cuenta Spotify Premium para Web Playback SDK.
- Hace falta conexión a internet y permitir que el navegador cargue Spotify SDK.
- La primera conexión requiere autorización explícita de la cuenta en Spotify.
- El Client ID es público. Nunca agregues Client Secret, contraseñas o tokens privados al frontend.
- El reproductor puede fallar si la app de Spotify no está habilitada para tu cuenta, si el Redirect URI no coincide exactamente, si la cuenta no tiene Premium o si Spotify limita el acceso de la aplicación.
- Para usar otra dirección/puerto de Live Server, registrá también esa nueva URL en Redirect URIs y actualizá SPOTIFY_REDIRECT_URI en sputify/sputify.js.
