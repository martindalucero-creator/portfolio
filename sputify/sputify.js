/* ==========================================================
   SPUTIFY — reproductor real con Spotify Web Playback SDK
   OAuth Authorization Code + PKCE (sin Client Secret).
   El sitio no descarga ni aloja música: Spotify transmite
   las canciones al reproductor web de la cuenta Premium.
========================================================== */
'use strict';

const SPOTIFY_CLIENT_ID = '3d959bcc6e6b48a1a7f7b89aa0510683';
// Usa la dirección de la página actual: funciona en Live Server y en GitHub Pages.
// Ambas direcciones tienen que estar cargadas en el Spotify Developer Dashboard.
const SPOTIFY_REDIRECT_URI = window.location.origin + window.location.pathname;
const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state'
].join(' ');
const TOKEN_STORAGE_KEY = 'sputify-spotify-session';
const VERIFIER_STORAGE_KEY = 'sputify-pkce-verifier';
const STATE_STORAGE_KEY = 'sputify-oauth-state';
const PENDING_TRACK_KEY = 'sputify-pending-track';

const tracks = [
  { id: 1, title: "Lose Yourself", artist: "Eminem", album: "8 Mile Soundtrack", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 2, title: "Without Me", artist: "Eminem", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 3, title: "Mockingbird", artist: "Eminem", album: "Encore", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E" },
  { id: 4, title: "'Till I Collapse", artist: "Eminem, Nate Dogg", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 5, title: "Houdini", artist: "Eminem", album: "The Death of Slim Shady", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E" },
  { id: 6, title: "Godzilla", artist: "Eminem, Juice WRLD", album: "Music to Be Murdered By", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 7, title: "The Real Slim Shady", artist: "Eminem", album: "The Marshall Mathers LP", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 8, title: "Rap God", artist: "Eminem", album: "The Marshall Mathers LP 2", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E" },
  { id: 9, title: "Not Afraid", artist: "Eminem", album: "Recovery", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E" },
  { id: 10, title: "Stan", artist: "Eminem, Dido", album: "The Marshall Mathers LP", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 11, title: "Love The Way You Lie", artist: "Eminem, Rihanna", album: "Recovery", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 12, title: "Superman", artist: "Eminem", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E" },
  { id: 13, title: "When I’m Gone", artist: "Eminem", album: "Curtain Call", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E" },
  { id: 14, title: "Business", artist: "Eminem", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 15, title: "The Monster", artist: "Eminem, Rihanna", album: "The Marshall Mathers LP 2", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 16, title: "In Da Club", artist: "50 Cent", album: "Get Rich or Die Tryin’", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "50" },
  { id: 17, title: "Many Men (Wish Death)", artist: "50 Cent", album: "Get Rich or Die Tryin’", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "50" },
  { id: 18, title: "In the End", artist: "Linkin Park", album: "Hybrid Theory", genre: "rock", genreLabel: "Rock", cover: "cover-teal", symbol: "LP" },
  { id: 19, title: "Numb", artist: "Linkin Park", album: "Meteora", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "LP" },
  { id: 20, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", genre: "pop", genreLabel: "Pop", cover: "cover-pink", symbol: "✦" },
  { id: 21, title: "Levitating", artist: "Dua Lipa", album: "Future Nostalgia", genre: "pop", genreLabel: "Pop", cover: "cover-sage", symbol: "☼" },
  { id: 22, title: "Los del Espacio", artist: "LIT killah, Duki, Emilia, Tiago PZK, María Becerra", album: "Los del Espacio", genre: "latin", genreLabel: "Latino / Español", cover: "cover-pink", symbol: "AR" },
  { id: 23, title: "Además de Mí (Remix)", artist: "Rusherking, KHEA, Duki, María Becerra", album: "Además de Mí", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "AR" },
  { id: 24, title: "Givenchy", artist: "Duki", album: "Antes de Ameri", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "D" },
  { id: 25, title: "La Morocha", artist: "Luck Ra, BM", album: "La Morocha", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "AR" },
  { id: 26, title: "Un Finde", artist: "Ke Personajes, FMK, Big One", album: "Un Finde", genre: "latin", genreLabel: "Latino / Español", cover: "cover-taupe", symbol: "AR" },
  { id: 27, title: "BZRP Music Sessions, Vol. 52", artist: "Bizarrap, Quevedo", album: "BZRP Music Sessions", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "BZ" },
  { id: 28, title: "Hawái", artist: "Maluma", album: "PAPI JUANCHO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "M" },
  { id: 29, title: "Tusa", artist: "KAROL G, Nicki Minaj", album: "KG0516", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "KG" },
  { id: 30, title: "Provenza", artist: "KAROL G", album: "MAÑANA SERÁ BONITO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "KG" },
  { id: 31, title: "QLONA", artist: "KAROL G, Peso Pluma", album: "MAÑANA SERÁ BONITO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "KG" },
  { id: 32, title: "Me Porto Bonito", artist: "Bad Bunny, Chencho Corleone", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "BB" },
  { id: 33, title: "Tití Me Preguntó", artist: "Bad Bunny", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "BB" },
  { id: 34, title: "Moscow Mule", artist: "Bad Bunny", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "BB" },
  { id: 35, title: "LA CANCIÓN", artist: "J Balvin, Bad Bunny", album: "OASIS", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "JB" },
  { id: 36, title: "DÁKITI", artist: "Bad Bunny, Jhayco", album: "EL ÚLTIMO TOUR DEL MUNDO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "BB" },
  { id: 37, title: "Classy 101", artist: "Feid, Young Miko", album: "MOR, No Le Temas a La Oscuridad", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "F" },
  { id: 38, title: "LALA", artist: "Myke Towers", album: "LA VIDA ES UNA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "MT" },
  { id: 39, title: "Todo de Ti", artist: "Rauw Alejandro", album: "VICE VERSA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "R" },
  { id: 40, title: "Desesperados", artist: "Rauw Alejandro, Chencho Corleone", album: "VICE VERSA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "R" },
  { id: 41, title: "Con Calma", artist: "Daddy Yankee, Snow", album: "Con Calma", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "DY" },
  { id: 42, title: "Gasolina", artist: "Daddy Yankee", album: "Barrio Fino", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "DY" },
  { id: 43, title: "Danza Kuduro", artist: "Don Omar, Lucenzo", album: "Meet the Orphans", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "DO" },
  { id: 44, title: "La Bachata", artist: "Manuel Turizo", album: "2000", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "MT" },
  { id: 45, title: "Despacito", artist: "Luis Fonsi, Daddy Yankee", album: "VIDA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "LF" },
  { id: 46, title: "Fuel", artist: "Eminem, JID", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E", spotifyId: "5In8B6Om5OKrhwBMB4tXSi" },
  { id: 47, title: "Temporary", artist: "Eminem, Skylar Grey", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E", spotifyId: "6uMGHQvhZq8YyT4kdnG1L3" },
  { id: 48, title: "Lucifer", artist: "Eminem, Sly Pyper", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E", spotifyId: "7rmwxGeUylxyZtMielQEhu" },
  { id: 49, title: "Habits", artist: "Eminem, White Gold", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E", spotifyId: "7I3RalBqE7ZE0RSxgGlGlm" },
  { id: 50, title: "Goteo", artist: "Duki", album: "Súper Sangre Joven", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "D", spotifyId: "1EoEU4HY57qaITp06TkC6B" },
  { id: 51, title: "Rockstar", artist: "Duki", album: "Freestyle", genre: "latin", genreLabel: "Latino / Español", cover: "cover-pink", symbol: "D", spotifyId: "795q7zLS5A0xgxGOdosEej" },
  { id: 52, title: "REAL GANGSTA LOVE", artist: "Trueno", album: "EL ÚLTIMO BAILE", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "T", spotifyId: "1pymWRCuZfCd0zdiBJo0Hj" },
  { id: 53, title: "Wapo Traketero", artist: "Nicki Nicole", album: "Wapo Traketero", genre: "latin", genreLabel: "Latino / Español", cover: "cover-taupe", symbol: "N", spotifyId: "5ctNuquTVDsfMb9jKzsYu0" },
  { id: 54, title: "MONACO", artist: "Bad Bunny", album: "nadie sabe lo que va a pasar mañana", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "BB", spotifyId: "4MjDJD8cW7iVeWInc2Bdyj" },
  { id: 55, title: "Efecto", artist: "Bad Bunny", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "BB", spotifyId: "5Eax0qFko2dh7Rl2lYs3bx" },
  { id: 56, title: "Si Antes Te Hubiera Conocido", artist: "KAROL G", album: "Si Antes Te Hubiera Conocido", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "KG", spotifyId: "6WatFBLVB0x077xWeoVc2k" },
  { id: 57, title: "LUNA", artist: "Feid, ATL Jacob", album: "FERXXOCALIPSIS", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "F", spotifyId: "7bywjHOc0wSjGGbj04XbVi" },
  { id: 58, title: "God's Plan", artist: "Drake", album: "Scorpion", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "D", spotifyId: "6T8cJz5lAqGer9GUHGyelE" },
  { id: 59, title: "What I've Done", artist: "Linkin Park", album: "Minutes to Midnight", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "LP", spotifyId: "18lR4BzEs7e3qzc0KVkTpU" },
  { id: 60, title: "Mamichula", artist: "Trueno, Nicki Nicole, Bizarrap", album: "Atrevido", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "AR", spotifyId: "0TUW9faHNaBmi89wsYGp9y" }
];

const trackList = document.getElementById('track-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const playerTitle = document.getElementById('player-title');
const playerArtist = document.getElementById('player-artist');
const playerCover = document.getElementById('player-cover');
const playerLike = document.getElementById('player-like');
const playerStatus = document.getElementById('player-status');
const loginButton = document.getElementById('spotify-login');
const playPauseButton = document.getElementById('play-pause');
const previousButton = document.getElementById('previous-track');
const nextButton = document.getElementById('next-track');
const seekBar = document.getElementById('seek-bar');
const elapsedLabel = document.getElementById('elapsed-time');
const durationLabel = document.getElementById('duration-time');
const volumeBar = document.getElementById('volume-bar');

let currentTrackId = 1;
let activeFilter = 'all';
let searchQuery = '';
let favoriteIds = readFavorites();
let spotifyTokens = readSpotifyTokens();
let spotifyPlayer = null;
let spotifyDeviceId = null;
let spotifySdkLoading = false;
let spotifySdkReady = false;
let pendingTrackId = Number(sessionStorage.getItem(PENDING_TRACK_KEY)) || null;

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem('sputify-favorites') || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch (error) { return new Set(); }
}

function saveFavorites() {
  try { localStorage.setItem('sputify-favorites', JSON.stringify([...favoriteIds])); }
  catch (error) { /* Los favoritos siguen funcionando durante esta sesión. */ }
}

function readSpotifyTokens() {
  try { return JSON.parse(sessionStorage.getItem(TOKEN_STORAGE_KEY) || 'null'); }
  catch (error) { return null; }
}

function saveSpotifyTokens(tokens) {
  spotifyTokens = {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token || spotifyTokens?.refresh_token || null,
    expires_at: Date.now() + (Number(tokens.expires_in || 3600) * 1000),
    token_type: tokens.token_type || 'Bearer'
  };
  sessionStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(spotifyTokens));
}

function clearSpotifySession() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(VERIFIER_STORAGE_KEY);
  sessionStorage.removeItem(STATE_STORAGE_KEY);
  sessionStorage.removeItem(PENDING_TRACK_KEY);
  spotifyTokens = null;
  pendingTrackId = null;
  spotifyDeviceId = null;
  if (spotifyPlayer) spotifyPlayer.disconnect();
  spotifyPlayer = null;
  spotifySdkReady = false;
  setConnectionUi(false);
  setStatus('Desconectado. Conectá Spotify Premium para escuchar canciones completas.');
  setPlaybackControlsEnabled(false);
}

function setStatus(message) {
  playerStatus.textContent = message;
}

function setConnectionUi(connected, label) {
  if (!loginButton) return;
  loginButton.disabled = Boolean(label === 'Conectando…');
  loginButton.classList.toggle('is-connected', connected);
  loginButton.textContent = label || (connected ? 'Spotify conectado' : 'Conectar Spotify');
}

function setPlaybackControlsEnabled(enabled) {
  [playPauseButton, previousButton, nextButton, seekBar, volumeBar].forEach(control => {
    if (control) control.disabled = !enabled;
  });
}

function getTrackById(id) {
  return tracks.find(track => track.id === Number(id)) || null;
}

function getVisibleTracks() {
  const query = searchQuery.trim().toLocaleLowerCase('es');
  return tracks.filter(track => {
    const matchesFilter = activeFilter === 'all'
      || (activeFilter === 'favorites' && favoriteIds.has(track.id))
      || track.genre === activeFilter;
    const searchable = `${track.title} ${track.artist} ${track.album} ${track.genreLabel}`.toLocaleLowerCase('es');
    return matchesFilter && (!query || searchable.includes(query));
  });
}

function updatePlayerMetadata(track) {
  if (!track) return;
  currentTrackId = track.id;
  playerTitle.textContent = track.title;
  playerArtist.textContent = `${track.artist} · ${track.genreLabel}`;
  playerCover.className = `now-cover ${track.cover}`;
  playerCover.replaceChildren();
  const icon = document.createElement('span');
  icon.textContent = track.symbol;
  playerCover.appendChild(icon);
  const liked = favoriteIds.has(track.id);
  playerLike.classList.toggle('liked', liked);
  playerLike.textContent = liked ? '♥' : '♡';
  playerLike.setAttribute('aria-pressed', String(liked));
  playerLike.setAttribute('aria-label', liked ? 'Quitar de favoritos' : 'Agregar a favoritos');
  renderTrackList();
}

function base64UrlEncode(bytes) {
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function randomUrlSafeString(byteLength = 64) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function createCodeChallenge(verifier) {
  const bytes = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return base64UrlEncode(new Uint8Array(digest));
}

async function beginSpotifyLogin() {
  if (!window.crypto?.subtle) {
    setStatus('Tu navegador no permite la conexión segura. Abrí Sputify desde una dirección https:// o desde http://127.0.0.1 con Live Server.');
    return;
  }
  const verifier = randomUrlSafeString(64);
  const state = randomUrlSafeString(24);
  const challenge = await createCodeChallenge(verifier);
  sessionStorage.setItem(VERIFIER_STORAGE_KEY, verifier);
  sessionStorage.setItem(STATE_STORAGE_KEY, state);

  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    scope: SPOTIFY_SCOPES
  });
  window.location.assign(`https://accounts.spotify.com/authorize?${params.toString()}`);
}

async function exchangeAuthorizationCode(code, returnedState) {
  const expectedState = sessionStorage.getItem(STATE_STORAGE_KEY);
  const verifier = sessionStorage.getItem(VERIFIER_STORAGE_KEY);
  if (!expectedState || returnedState !== expectedState || !verifier) {
    throw new Error('No se pudo validar la autorización. Volvé a conectar Spotify.');
  }

  const body = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_verifier: verifier
  });
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error_description || result.error || 'Spotify rechazó la autorización.');
  saveSpotifyTokens(result);
  sessionStorage.removeItem(VERIFIER_STORAGE_KEY);
  sessionStorage.removeItem(STATE_STORAGE_KEY);
  return result;
}

async function refreshSpotifyToken() {
  if (!spotifyTokens?.refresh_token) return null;
  const body = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    grant_type: 'refresh_token',
    refresh_token: spotifyTokens.refresh_token
  });
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error_description || result.error || 'No se pudo renovar la sesión de Spotify.');
  saveSpotifyTokens(result);
  return spotifyTokens.access_token;
}

async function getAccessToken(forceRefresh = false) {
  if (!spotifyTokens) return null;
  if (!forceRefresh && spotifyTokens.access_token && spotifyTokens.expires_at > Date.now() + 60000) {
    return spotifyTokens.access_token;
  }
  try { return await refreshSpotifyToken(); }
  catch (error) {
    clearSpotifySession();
    throw error;
  }
}

function loadSpotifySdk() {
  if (spotifySdkLoading || spotifySdkReady) return;
  spotifySdkLoading = true;
  window.onSpotifyWebPlaybackSDKReady = createSpotifyPlayer;
  const sdk = document.createElement('script');
  sdk.src = 'https://sdk.scdn.co/spotify-player.js';
  sdk.async = true;
  sdk.onerror = () => {
    spotifySdkLoading = false;
    setStatus('No se pudo cargar el reproductor de Spotify. Revisá tu conexión o los bloqueadores del navegador.');
  };
  document.head.appendChild(sdk);
}

async function createSpotifyPlayer() {
  if (spotifyPlayer || !window.Spotify) return;
  spotifySdkReady = true;
  spotifyPlayer = new Spotify.Player({
    name: 'Sputify Web Player',
    volume: 0.72,
    getOAuthToken: async callback => {
      try {
        const token = await getAccessToken();
        if (token) callback(token);
      } catch (error) {
        setStatus(error.message);
      }
    }
  });

  spotifyPlayer.addListener('ready', ({ device_id }) => {
    spotifyDeviceId = device_id;
    setConnectionUi(true, 'Spotify conectado');
    setPlaybackControlsEnabled(true);
    setStatus('Conectado a Spotify Premium. Elegí una canción y reproducila desde Sputify.');
    if (pendingTrackId) {
      const id = pendingTrackId;
      pendingTrackId = null;
      sessionStorage.removeItem(PENDING_TRACK_KEY);
      playTrack(id);
    }
  });

  spotifyPlayer.addListener('not_ready', () => {
    spotifyDeviceId = null;
    setPlaybackControlsEnabled(false);
    setStatus('El reproductor de Spotify se desconectó. Esperando que vuelva a estar disponible…');
  });

  spotifyPlayer.addListener('player_state_changed', updatePlaybackState);
  spotifyPlayer.addListener('autoplay_failed', () => {
    setStatus('Spotify está conectado. Presioná Play para iniciar la reproducción.');
  });
  spotifyPlayer.addListener('initialization_error', ({ message }) => setStatus(`Error al iniciar Spotify: ${message}`));
  spotifyPlayer.addListener('authentication_error', ({ message }) => setStatus(`Spotify no autorizó el reproductor: ${message}. Volvé a conectar tu cuenta.`));
  spotifyPlayer.addListener('account_error', ({ message }) => setStatus(`La cuenta no puede usar el reproductor web: ${message}. Se necesita Premium.`));
  spotifyPlayer.addListener('playback_error', ({ message }) => setStatus(`Spotify no pudo reproducir este tema: ${message}`));

  setConnectionUi(false, 'Conectando…');
  setStatus('Autorización recibida. Iniciando el reproductor de Spotify…');
  const connected = await spotifyPlayer.connect();
  if (!connected) {
    setConnectionUi(false, 'Reintentar Spotify');
    setStatus('No se pudo conectar el reproductor. Probá volver a conectar Spotify.');
  }
}

async function handleSpotifyApi(path, options = {}) {
  let token = await getAccessToken();
  if (!token) throw new Error('Primero conectá tu cuenta de Spotify.');
  const send = accessToken => fetch(`https://api.spotify.com/v1${path}`, {
    ...options,
    headers: { ...(options.headers || {}), Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  });
  let response = await send(token);
  if (response.status === 401) {
    token = await getAccessToken(true);
    response = await send(token);
  }
  if (!response.ok) {
    let detail = '';
    try { const data = await response.json(); detail = data.error?.message || data.error_description || ''; }
    catch (error) { /* La respuesta podría no contener JSON. */ }
    const message = response.status === 403
      ? (detail || 'Spotify bloqueó el control de reproducción. Revisá que tu app permita streaming y que la cuenta Premium sea la que autorizaste.')
      : response.status === 404
        ? 'Spotify no encontró un dispositivo de reproducción activo. Esperá unos segundos y volvé a intentar.'
        : (detail || `Spotify respondió con el error ${response.status}.`);
    throw new Error(message);
  }
  return response;
}

async function resolveSpotifyTrackId(track) {
  if (track.spotifyId) return track.spotifyId;
  const query = `track:"${track.title}" artist:"${track.artist.split(',')[0]}"`;
  const response = await handleSpotifyApi(`/search?type=track&limit=5&q=${encodeURIComponent(query)}`, { method: 'GET' });
  const data = await response.json();
  const candidates = data.tracks?.items || [];
  const wantedArtist = track.artist.split(',')[0].trim().toLowerCase();
  const match = candidates.find(item => item.name.toLowerCase() === track.title.toLowerCase() && item.artists.some(a => a.name.toLowerCase() === wantedArtist)) || candidates[0];
  if (!match) throw new Error(`No encontré “${track.title}” en Spotify.`);
  track.spotifyId = match.id;
  return match.id;
}

async function playTrack(id) {
  const track = getTrackById(id);
  if (!track) return;
  updatePlayerMetadata(track);
  pendingTrackId = track.id;
  sessionStorage.setItem(PENDING_TRACK_KEY, String(track.id));

  if (!spotifyTokens) {
    setStatus('Elegiste el tema. Tocá “Conectar Spotify” para escuchar la canción completa.');
    return;
  }
  if (!spotifyPlayer || !spotifyDeviceId) {
    setStatus('Spotify se está conectando. El tema quedó preparado para reproducirse…');
    return;
  }

  try {
    const resolvedId = await resolveSpotifyTrackId(track);
    await spotifyPlayer.activateElement();
    await handleSpotifyApi(`/me/player/play?device_id=${encodeURIComponent(spotifyDeviceId)}`, {
      method: 'PUT',
      body: JSON.stringify({ uris: [`spotify:track:${resolvedId}`] })
    });
    pendingTrackId = null;
    sessionStorage.removeItem(PENDING_TRACK_KEY);
    setStatus(`Reproduciendo ${track.title} desde Spotify Premium.`);
  } catch (error) {
    setStatus(error.message);
  }
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor((milliseconds || 0) / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function updatePlaybackState(state) {
  if (!state) return;
  const current = state.track_window?.current_track;
  if (current) {
    const track = tracks.find(item => item.spotifyId === current.id);
    if (track && track.id !== currentTrackId) updatePlayerMetadata(track);
  }
  playPauseButton.textContent = state.paused ? '▶' : 'Ⅱ';
  playPauseButton.setAttribute('aria-label', state.paused ? 'Reproducir' : 'Pausar');
  seekBar.max = String(state.duration || 1);
  seekBar.value = String(state.position || 0);
  elapsedLabel.textContent = formatTime(state.position);
  durationLabel.textContent = formatTime(state.duration);
  if (state.paused && state.position === 0) setStatus('Listo para reproducir desde Spotify.');
}

function renderTrackList() {
  const visibleTracks = getVisibleTracks();
  trackList.replaceChildren();
  emptyState.hidden = visibleTracks.length > 0;

  visibleTracks.forEach(track => {
    const row = document.createElement('tr');
    row.className = 'track-row';
    row.dataset.trackId = String(track.id);
    if (track.id === currentTrackId) row.classList.add('is-playing');

    const numberCell = document.createElement('td');
    numberCell.className = 'row-number';
    const loadButton = document.createElement('button');
    loadButton.className = 'row-play';
    loadButton.type = 'button';
    loadButton.dataset.playId = String(track.id);
    loadButton.textContent = track.id === currentTrackId ? '▶' : '▶';
    loadButton.setAttribute('aria-label', `Reproducir ${track.title} en Spotify`);
    numberCell.appendChild(loadButton);

    const titleCell = document.createElement('td');
    const titleWrap = document.createElement('div');
    titleWrap.className = 'track-cell';
    const thumb = document.createElement('span');
    thumb.className = `track-thumb ${track.cover}`;
    thumb.setAttribute('aria-hidden', 'true');
    thumb.textContent = track.symbol;
    const copy = document.createElement('span');
    copy.className = 'track-cell-copy';
    const title = document.createElement('strong');
    title.className = 'track-title';
    title.textContent = track.title;
    const artist = document.createElement('span');
    artist.className = 'track-artist';
    artist.textContent = `${track.artist} · ${track.genreLabel}`;
    const spotifyLink = document.createElement('a');
    spotifyLink.className = 'track-spotify';
    spotifyLink.href = track.spotifyId ? `https://open.spotify.com/track/${track.spotifyId}` : `https://open.spotify.com/search/${encodeURIComponent(`${track.title} ${track.artist}`)}`;
    spotifyLink.target = '_blank';
    spotifyLink.rel = 'noopener noreferrer';
    spotifyLink.textContent = 'Abrir en Spotify ↗';
    copy.append(title, artist, spotifyLink);
    titleWrap.append(thumb, copy);
    titleCell.appendChild(titleWrap);

    const albumCell = document.createElement('td');
    albumCell.className = 'album-name';
    albumCell.textContent = track.album;

    const favoriteCell = document.createElement('td');
    favoriteCell.style.textAlign = 'center';
    const favoriteButton = document.createElement('button');
    const liked = favoriteIds.has(track.id);
    favoriteButton.className = `heart-button${liked ? ' liked' : ''}`;
    favoriteButton.type = 'button';
    favoriteButton.dataset.favoriteId = String(track.id);
    favoriteButton.setAttribute('aria-label', liked ? 'Quitar de favoritos' : 'Agregar a favoritos');
    favoriteButton.setAttribute('aria-pressed', String(liked));
    favoriteButton.textContent = liked ? '♥' : '♡';
    favoriteCell.appendChild(favoriteButton);

    row.append(numberCell, titleCell, albumCell, favoriteCell);
    trackList.appendChild(row);
  });
}

function toggleFavorite(id) {
  const numericId = Number(id);
  if (!getTrackById(numericId)) return;
  if (favoriteIds.has(numericId)) favoriteIds.delete(numericId);
  else favoriteIds.add(numericId);
  saveFavorites();
  renderTrackList();
  if (currentTrackId) updatePlayerMetadata(getTrackById(currentTrackId));
}

function setFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.classList.toggle('active', button.dataset.filter === filter);
  });
  renderTrackList();
}

function loadFirstVisible() {
  const selection = getVisibleTracks();
  if (!selection.length) {
    setStatus('No hay canciones en esta selección todavía.');
    return;
  }
  playTrack(selection[0].id);
}

function moveWithinSelection(direction) {
  const selection = getVisibleTracks().length ? getVisibleTracks() : tracks;
  let index = selection.findIndex(track => track.id === currentTrackId);
  if (index < 0) index = 0;
  const nextIndex = (index + direction + selection.length) % selection.length;
  playTrack(selection[nextIndex].id);
}

trackList.addEventListener('click', event => {
  const loadControl = event.target.closest('[data-play-id]');
  const favoriteControl = event.target.closest('[data-favorite-id]');
  if (loadControl) playTrack(Number(loadControl.dataset.playId));
  if (favoriteControl) toggleFavorite(favoriteControl.dataset.favoriteId);
});

document.addEventListener('click', event => {
  const mixControl = event.target.closest('[data-mix]');
  const filterControl = event.target.closest('[data-filter]');
  const loadAllControl = event.target.closest('[data-play-all]');

  if (mixControl) {
    const mixName = mixControl.dataset.mix;
    setFilter(mixName === 'favorites' ? 'favorites' : (['hiphop', 'rock', 'pop', 'latin', 'reggaeton'].includes(mixName) ? mixName : 'all'));
    document.getElementById('canciones').scrollIntoView({ behavior: 'smooth' });
    loadFirstVisible();
  }
  if (filterControl) setFilter(filterControl.dataset.filter);
  if (loadAllControl) loadFirstVisible();
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value;
  renderTrackList();
});

document.getElementById('search-form').addEventListener('submit', event => {
  event.preventDefault();
  document.getElementById('canciones').scrollIntoView({ behavior: 'smooth' });
});

document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
});

loginButton.addEventListener('click', () => {
  if (spotifyTokens && spotifyPlayer) {
    clearSpotifySession();
  } else {
    beginSpotifyLogin().catch(error => setStatus(error.message));
  }
});

playPauseButton.addEventListener('click', async () => {
  if (!spotifyPlayer) {
    setStatus('Conectá Spotify para reproducir canciones completas.');
    return;
  }
  try { await spotifyPlayer.togglePlay(); }
  catch (error) { setStatus(`No se pudo cambiar la reproducción: ${error.message}`); }
});
previousButton.addEventListener('click', () => moveWithinSelection(-1));
nextButton.addEventListener('click', () => moveWithinSelection(1));
seekBar.addEventListener('change', async () => {
  if (!spotifyPlayer) return;
  try { await spotifyPlayer.seek(Number(seekBar.value)); }
  catch (error) { setStatus(`No se pudo mover la canción: ${error.message}`); }
});
volumeBar.addEventListener('input', async () => {
  if (!spotifyPlayer) return;
  try { await spotifyPlayer.setVolume(Number(volumeBar.value) / 100); }
  catch (error) { setStatus(`No se pudo cambiar el volumen: ${error.message}`); }
});
playerLike.addEventListener('click', () => {
  if (currentTrackId) toggleFavorite(currentTrackId);
});

async function initializeSpotify() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const authError = params.get('error');

  if (authError) {
    history.replaceState({}, document.title, SPOTIFY_REDIRECT_URI);
    setStatus(`Spotify canceló la autorización: ${authError}. Podés intentarlo nuevamente.`);
    return;
  }
  if (code) {
    try {
      setConnectionUi(false, 'Autorizando…');
      await exchangeAuthorizationCode(code, state);
      history.replaceState({}, document.title, SPOTIFY_REDIRECT_URI);
      loadSpotifySdk();
      return;
    } catch (error) {
      history.replaceState({}, document.title, SPOTIFY_REDIRECT_URI);
      setConnectionUi(false, 'Conectar Spotify');
      setStatus(error.message);
      return;
    }
  }

  if (spotifyTokens?.refresh_token || (spotifyTokens?.access_token && spotifyTokens.expires_at > Date.now())) {
    setConnectionUi(false, 'Conectando…');
    loadSpotifySdk();
  } else {
    setConnectionUi(false, 'Conectar Spotify');
    setStatus('Conectá tu cuenta Spotify Premium para escuchar las canciones completas desde Sputify.');
  }
}

renderTrackList();
updatePlayerMetadata(getTrackById(1));
setPlaybackControlsEnabled(false);
initializeSpotify();
