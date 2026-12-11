#!/usr/bin/env node
'use strict';

/*
 * Actualización diaria de Sputify y PINTARREST.
 * - Música: MusicBrainz (datos básicos de grabaciones; no se guardan metadatos de Spotify).
 * - Futbolistas: Wikidata + Wikimedia Commons, con verificación de licencia y autor.
 * - No requiere dependencias npm ni credenciales privadas.
 */

const fs = require('node:fs/promises');
const path = require('node:path');

// La raíz se calcula desde este archivo, así también funciona al ejecutarlo desde otra carpeta.
const ROOT = path.resolve(__dirname, '..');
const FILES = {
  tracks: path.join(ROOT, 'sputify', 'sputify.js'),
  gallery: path.join(ROOT, 'pinterest', 'index.html'),
  credits: path.join(ROOT, 'pinterest', 'creditos.html'),
  images: path.join(ROOT, 'pinterest', 'imagenes'),
  control: path.join(ROOT, 'data', 'auto-added.json')
};

const USER_AGENT = 'MartinPortfolioDailyUpdater/1.0 (https://github.com/martindalucero-creator/portfolio)';
const TARGET_TRACKS = positiveInteger(process.env.TARGET_TRACKS, 30);
const TARGET_PLAYERS = positiveInteger(process.env.TARGET_PLAYERS, 30);
const WIKIDATA_PAGE_SIZE = 180;
const WIKIDATA_MAX_PAGES = 3;
const COMMONS_BATCH_SIZE = 45;
const IMAGE_WIDTH = 960;

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/&amp;/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtml(value) {
  const named = {
    amp: '&', quot: '"', apos: "'", '#39': "'", nbsp: ' ',
    aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
    Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
    ntilde: 'ñ', Ntilde: 'Ñ', auml: 'ä', ouml: 'ö', uuml: 'ü'
  };
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/g, (match, entity) => {
      if (entity.startsWith('#x')) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
      if (entity.startsWith('#')) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
      return Object.prototype.hasOwnProperty.call(named, entity) ? named[entity] : match;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function readText(filePath) {
  return fs.readFile(filePath, 'utf8');
}

async function readControl() {
  const empty = {
    version: 1,
    runCount: 0,
    lastRunAt: null,
    tracks: { musicbrainzIds: [], keys: [] },
    players: { wikidataIds: [], commonsFiles: [], names: [], entries: [] },
    wikidataOffset: 0
  };

  try {
    const saved = JSON.parse(await readText(FILES.control));
    return {
      ...empty,
      ...saved,
      tracks: {
        ...empty.tracks,
        ...(saved.tracks || {}),
        musicbrainzIds: Array.isArray(saved.tracks?.musicbrainzIds) ? saved.tracks.musicbrainzIds : [],
        keys: Array.isArray(saved.tracks?.keys) ? saved.tracks.keys : []
      },
      players: {
        ...empty.players,
        ...(saved.players || {}),
        wikidataIds: Array.isArray(saved.players?.wikidataIds) ? saved.players.wikidataIds : [],
        commonsFiles: Array.isArray(saved.players?.commonsFiles) ? saved.players.commonsFiles : [],
        names: Array.isArray(saved.players?.names) ? saved.players.names : [],
        entries: Array.isArray(saved.players?.entries) ? saved.players.entries : []
      }
    };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`No pude leer ${path.relative(ROOT, FILES.control)}; voy a reconstruir el control desde los archivos actuales.`);
    }
    return empty;
  }
}

function trackKey(title, artist) {
  return `${normalize(title)}::${normalize(artist)}`;
}

function extractExistingTracks(source) {
  const start = source.indexOf('const tracks = [');
  if (start < 0) throw new Error('No encontré "const tracks = [" en sputify/sputify.js.');
  const end = source.indexOf('\n];', start);
  if (end < 0) throw new Error('No encontré el cierre del array tracks en sputify/sputify.js.');

  const arraySource = source.slice(start, end);
  const objects = arraySource.match(/\{[^{}]*\}/g) || [];
  const records = [];

  for (const objectSource of objects) {
    const id = objectSource.match(/\bid\s*:\s*(\d+)/);
    const title = objectSource.match(/\btitle\s*:\s*("(?:\\.|[^"\\])*")/);
    const artist = objectSource.match(/\bartist\s*:\s*("(?:\\.|[^"\\])*")/);
    if (!id || !title || !artist) continue;

    try {
      records.push({
        id: Number(id[1]),
        title: JSON.parse(title[1]),
        artist: JSON.parse(artist[1])
      });
    } catch (_) {
      // Una entrada mal formada no debe impedir leer las demás.
    }
  }
  return { records, start, end };
}

function extractExistingPlayers(html) {
  const names = [];
  const articlePattern = /<article\b[^>]*class=["'][^"']*\bfutbolitos\b[^"']*["'][^>]*>[\s\S]*?<\/article>/gi;
  for (const article of html.match(articlePattern) || []) {
    const title = article.match(/\bdata-titulo=["']([^"']+)["']/i);
    const heading = article.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
    const name = decodeHtml(title?.[1] || heading?.[1] || '');
    if (name) names.push(name);
  }
  return names;
}

function seedControlFromCurrentFiles(control, trackSource, galleryHtml) {
  const currentTracks = extractExistingTracks(trackSource).records;
  for (const track of currentTracks) {
    const key = trackKey(track.title, track.artist);
    if (key !== '::' && !control.tracks.keys.includes(key)) control.tracks.keys.push(key);
  }

  const currentPlayers = extractExistingPlayers(galleryHtml);
  for (const name of currentPlayers) {
    const key = normalize(name);
    if (key && !control.players.names.includes(key)) control.players.names.push(key);
  }
}

/* ------------------------------ MUSICBRAINZ ------------------------------ */

const MUSIC_GROUPS = [
  {
    genre: 'hiphop', genreLabel: 'Rap / Hip-hop',
    artists: ['Eminem', 'Kendrick Lamar', '50 Cent', 'Drake', 'J. Cole', 'Nas'],
    always: 'Eminem'
  },
  {
    genre: 'latin', genreLabel: 'Latino / Español',
    artists: ['Duki', 'Trueno', 'Bizarrap', 'Nicki Nicole', 'Wos', 'Milo J', 'YSY A']
  },
  {
    genre: 'reggaeton', genreLabel: 'Reggaetón',
    artists: ['Bad Bunny', 'Karol G', 'Feid', 'Rauw Alejandro', 'Daddy Yankee', 'J Balvin']
  },
  {
    genre: 'rock', genreLabel: 'Rock',
    artists: ['Linkin Park', 'Soda Stereo', 'Foo Fighters', 'Nirvana', 'Queen', 'Metallica']
  },
  {
    genre: 'pop', genreLabel: 'Pop',
    artists: ['The Weeknd', 'Dua Lipa', 'Taylor Swift', 'Billie Eilish', 'Daft Punk', 'Avicii']
  }
];

function getDailyMusicQueries(runCount) {
  const queries = [];
  for (const group of MUSIC_GROUPS) {
    const picks = [];
    if (group.always) picks.push(group.always);

    const rotating = group.artists.filter(artist => artist !== group.always);
    const firstIndex = runCount % rotating.length;
    const secondIndex = (firstIndex + 1) % rotating.length;
    picks.push(rotating[firstIndex]);
    if (!group.always) picks.push(rotating[secondIndex]);

    for (const artist of [...new Set(picks)]) {
      queries.push({ artist, genre: group.genre, genreLabel: group.genreLabel });
    }
  }
  return queries;
}

let lastMusicBrainzRequestAt = 0;

async function fetchMusicBrainzRecordings(artist) {
  const elapsed = Date.now() - lastMusicBrainzRequestAt;
  if (lastMusicBrainzRequestAt && elapsed < 1100) await sleep(1100 - elapsed);

  const query = `artist:"${artist.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  const params = new URLSearchParams({ query, fmt: 'json', limit: '100' });
  const url = `https://musicbrainz.org/ws/2/recording/?${params.toString()}`;
  lastMusicBrainzRequestAt = Date.now();

  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json'
    },
    signal: AbortSignal.timeout(25000)
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`MusicBrainz respondió ${response.status} para ${artist}. ${detail.slice(0, 180)}`);
  }

  const data = await response.json();
  return Array.isArray(data.recordings) ? data.recordings : [];
}

function getArtistCredit(recording) {
  const credit = recording['artist-credit'];
  if (!Array.isArray(credit)) return '';
  return credit.map(part => {
    if (typeof part === 'string') return part;
    const name = part.name || part.artist?.name || '';
    return `${name}${part.joinphrase || ''}`;
  }).join('').trim();
}

function getLeadArtist(recording) {
  const first = recording['artist-credit']?.[0];
  if (!first || typeof first === 'string') return String(first || '').trim();
  return String(first.name || first.artist?.name || '').trim();
}

function getMusicSymbol(artist) {
  const clean = String(artist || '').trim();
  if (/^50\s*cent$/i.test(clean)) return '50';
  const words = clean.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  return initials || '♪';
}

function makeTrackCandidate(recording, query) {
  const title = String(recording.title || '').trim();
  const artist = getArtistCredit(recording);
  const leadArtist = getLeadArtist(recording);
  if (!recording.id || !title || !artist || !leadArtist || recording.video) return null;

  const album = String(recording.releases?.[0]?.title || 'Sencillo').trim();
  return {
    musicbrainzId: recording.id,
    title,
    artist,
    album,
    genre: query.genre,
    genreLabel: query.genreLabel,
    leadArtist: normalize(leadArtist),
    symbol: getMusicSymbol(leadArtist)
  };
}

async function collectNewTracks(control, trackSource) {
  const current = extractExistingTracks(trackSource);
  const knownKeys = new Set(control.tracks.keys);
  const knownMbids = new Set(control.tracks.musicbrainzIds);
  const groups = [];
  const queries = getDailyMusicQueries(control.runCount);

  console.log(`\nMúsica: consultando ${queries.length} artistas en MusicBrainz...`);

  for (const query of queries) {
    try {
      const recordings = await fetchMusicBrainzRecordings(query.artist);
      const candidates = [];
      for (const recording of recordings) {
        const candidate = makeTrackCandidate(recording, query);
        if (!candidate) continue;
        const key = trackKey(candidate.title, candidate.artist);
        if (knownMbids.has(candidate.musicbrainzId) || knownKeys.has(key)) continue;
        candidates.push(candidate);
      }
      groups.push({ ...query, candidates });
      console.log(`  ${query.artist}: ${candidates.length} grabaciones nuevas posibles.`);
    } catch (error) {
      console.warn(`  Aviso: no pude consultar ${query.artist}: ${error.message}`);
      groups.push({ ...query, candidates: [] });
    }
  }

  const selected = [];
  const selectedMbids = new Set();
  const selectedKeys = new Set();
  const perArtist = new Map();
  const perGenre = new Map();
  const cursors = groups.map(() => 0);
  let madeProgress = true;

  // Recorre las listas alternando artistas y géneros para evitar bloques repetitivos.
  while (selected.length < TARGET_TRACKS && madeProgress) {
    madeProgress = false;
    for (let groupIndex = 0; groupIndex < groups.length && selected.length < TARGET_TRACKS; groupIndex++) {
      const group = groups[groupIndex];
      const genreCount = perGenre.get(group.genre) || 0;
      if (genreCount >= 10) continue;

      while (cursors[groupIndex] < group.candidates.length) {
        const candidate = group.candidates[cursors[groupIndex]++];
        const artistCount = perArtist.get(candidate.leadArtist) || 0;
        const key = trackKey(candidate.title, candidate.artist);
        if (artistCount >= 3 || selectedMbids.has(candidate.musicbrainzId) || selectedKeys.has(key)) continue;

        selected.push(candidate);
        selectedMbids.add(candidate.musicbrainzId);
        selectedKeys.add(key);
        perArtist.set(candidate.leadArtist, artistCount + 1);
        perGenre.set(group.genre, genreCount + 1);
        madeProgress = true;
        break;
      }
    }
  }

  if (selected.length < TARGET_TRACKS) {
    console.log(`  Se encontraron ${selected.length} canciones válidas; no hay suficientes resultados nuevos para llegar a ${TARGET_TRACKS}.`);
  } else {
    console.log(`  Se seleccionaron ${selected.length} canciones nuevas.`);
  }

  if (!selected.length) return { source: trackSource, added: [] };

  const maxId = current.records.reduce((max, track) => Math.max(max, track.id), 0);
  const covers = ['cover-pink', 'cover-teal', 'cover-taupe', 'cover-sage'];
  const added = selected.map((candidate, index) => ({
    id: maxId + index + 1,
    title: candidate.title,
    artist: candidate.artist,
    album: candidate.album,
    genre: candidate.genre,
    genreLabel: candidate.genreLabel,
    cover: covers[(maxId + index) % covers.length],
    symbol: candidate.symbol,
    musicbrainzId: candidate.musicbrainzId
  }));

  const insertion = added.map(track => {
    const fields = [
      `id: ${track.id}`,
      `title: ${JSON.stringify(track.title)}`,
      `artist: ${JSON.stringify(track.artist)}`,
      `album: ${JSON.stringify(track.album)}`,
      `genre: ${JSON.stringify(track.genre)}`,
      `genreLabel: ${JSON.stringify(track.genreLabel)}`,
      `cover: ${JSON.stringify(track.cover)}`,
      `symbol: ${JSON.stringify(track.symbol)}`
    ];
    return `  { ${fields.join(', ')} }`;
  }).join(',\n');

  const beforeEnd = trackSource.slice(0, current.end).trimEnd();
  const comma = beforeEnd.endsWith(',') ? '\n' : ',\n';
  const updated = `${beforeEnd}${comma}${insertion}${trackSource.slice(current.end)}`;

  for (const track of added) {
    const sourceCandidate = selected.find(item => item.musicbrainzId === track.musicbrainzId);
    control.tracks.musicbrainzIds.push(track.musicbrainzId);
    const key = trackKey(track.title, track.artist);
    if (!control.tracks.keys.includes(key)) control.tracks.keys.push(key);
    if (sourceCandidate) delete sourceCandidate.musicbrainzId;
  }

  return { source: updated, added };
}

/* ------------------------------- WIKIDATA -------------------------------- */

async function fetchWikidataCandidates(offset, limit) {
  const query = `
    SELECT ?item ?itemLabel ?image ?countryLabel WHERE {
      ?item wdt:P106 wd:Q937857;
            wdt:P18 ?image.
      OPTIONAL { ?item wdt:P27 ?country. }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". }
    }
    ORDER BY ?item
    LIMIT ${limit}
    OFFSET ${offset}
  `;
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}&format=json`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/sparql-results+json'
    },
    signal: AbortSignal.timeout(45000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Wikidata respondió ${response.status}. ${detail.slice(0, 180)}`);
  }
  const data = await response.json();
  return (data.results?.bindings || []).map(binding => {
    const imageUrl = binding.image?.value || '';
    const url = imageUrl ? new URL(imageUrl) : null;
    const rawFileName = url ? decodeURIComponent(url.pathname.split('/').pop() || '') : '';
    const fileName = rawFileName.replace(/_/g, ' ').trim();
    return {
      wikidataId: (binding.item?.value || '').split('/').pop(),
      name: String(binding.itemLabel?.value || '').trim(),
      country: String(binding.countryLabel?.value || 'Otros países').trim(),
      fileName
    };
  }).filter(candidate => candidate.wikidataId && candidate.name && candidate.fileName);
}

function chunks(array, size) {
  const result = [];
  for (let index = 0; index < array.length; index += size) result.push(array.slice(index, index + size));
  return result;
}

async function fetchCommonsMetadata(fileNames) {
  const titles = fileNames.map(fileName => `File:${fileName}`);
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: String(IMAGE_WIDTH),
    titles: titles.join('|')
  });
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json'
    },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`Wikimedia Commons respondió ${response.status}.`);
  const data = await response.json();
  return Object.values(data.query?.pages || {}).map(page => {
    const imageInfo = page.imageinfo?.[0];
    if (!imageInfo) return null;
    const metadata = imageInfo.extmetadata || {};
    return {
      title: page.title || '',
      fileName: String(page.title || '').replace(/^File:/i, ''),
      thumbUrl: imageInfo.thumburl || imageInfo.url || '',
      mime: imageInfo.thumbmime || imageInfo.mime || '',
      width: Number(imageInfo.thumbwidth || imageInfo.width || 0),
      height: Number(imageInfo.thumbheight || imageInfo.height || 0),
      // Artist identifica al creador. No usamos Credit como sustituto porque
      // puede ser una fuente o un crédito distinto del autor.
      author: decodeHtml(metadata.Artist?.value || ''),
      license: decodeHtml(metadata.LicenseShortName?.value || metadata.UsageTerms?.value || ''),
      licenseUrl: String(metadata.LicenseUrl?.value || '').trim(),
      description: decodeHtml(metadata.ImageDescription?.value || metadata.ObjectName?.value || '')
    };
  }).filter(Boolean);
}

function isPermittedLicense(license) {
  const value = String(license || '').trim();
  if (!value) return false;
  if (/non.?commercial|no.?derivatives|\bNC\b|\bND\b|all rights reserved|fair use/i.test(value)) return false;
  return /^(CC0\b|Public domain\b|PD\b|CC BY(?:-SA)?\b|Creative Commons Attribution(?:-ShareAlike)?\b)/i.test(value);
}

function hasNamedAuthor(author) {
  const value = normalize(author);
  return Boolean(value) && !/^(unknown|unknown author|anonymous|not provided|none|n a)$/.test(value);
}

function makeLicenseUrl(license) {
  const value = String(license || '').toLowerCase();
  if (value.includes('cc by-sa 4.0')) return 'https://creativecommons.org/licenses/by-sa/4.0/';
  if (value.includes('cc by-sa 3.0')) return 'https://creativecommons.org/licenses/by-sa/3.0/';
  if (value.includes('cc by 4.0')) return 'https://creativecommons.org/licenses/by/4.0/';
  if (value.includes('cc by 3.0')) return 'https://creativecommons.org/licenses/by/3.0/';
  if (value.includes('cc0')) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if (value.includes('public domain') || value.startsWith('pd')) return 'https://commons.wikimedia.org/wiki/Commons:Public_domain';
  return 'https://commons.wikimedia.org/wiki/Commons:Licensing';
}

function categoryForCountry(country) {
  const key = normalize(country);
  const aliases = {
    argentina: 'argentina', brasil: 'brasil', brazil: 'brasil', portugal: 'portugal',
    francia: 'francia', france: 'francia', noruega: 'noruega', norway: 'noruega',
    uruguay: 'uruguay', croacia: 'croacia', croatia: 'croacia', egipto: 'egipto', egypt: 'egipto',
    espana: 'espana', spain: 'espana', inglaterra: 'inglaterra', england: 'inglaterra',
    'reino unido': 'inglaterra', 'united kingdom': 'inglaterra', belgica: 'belgica', belgium: 'belgica',
    'paises bajos': 'paises-bajos', netherlands: 'paises-bajos', holanda: 'paises-bajos',
    polonia: 'polonia', poland: 'polonia', alemania: 'alemania', germany: 'alemania',
    italia: 'italia', italy: 'italia', suecia: 'suecia', sweden: 'suecia',
    'corea del sur': 'corea-del-sur', 'south korea': 'corea-del-sur',
    senegal: 'senegal', 'costa de marfil': 'costa-de-marfil', 'ivory coast': 'costa-de-marfil',
    camerun: 'camerun', cameroon: 'camerun', colombia: 'colombia', chile: 'chile', australia: 'australia'
  };
  return aliases[key] || 'otros';
}

function makeCommonsFilePageUrl(fileName) {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName.replace(/ /g, '_'))}`;
}

function enrichPlayerCandidate(candidate, metadata) {
  const license = metadata.license;
  if (!metadata.thumbUrl || !isPermittedLicense(license) || !hasNamedAuthor(metadata.author)) return null;
  if (!/^image\/(jpeg|png|webp)$/i.test(metadata.mime)) return null;
  if (metadata.width && metadata.width < 250) return null;
  if (metadata.height && metadata.height < 250) return null;

  const fileName = metadata.fileName || candidate.fileName;
  const filePageUrl = makeCommonsFilePageUrl(fileName);
  const licenseUrl = /^https?:\/\//i.test(metadata.licenseUrl) ? metadata.licenseUrl : makeLicenseUrl(license);
  return {
    ...candidate,
    fileName,
    fileKey: normalize(fileName),
    category: categoryForCountry(candidate.country),
    author: metadata.author,
    license,
    licenseUrl,
    filePageUrl,
    thumbUrl: metadata.thumbUrl,
    mime: metadata.mime
  };
}

function extensionForMime(mime) {
  if (/image\/png/i.test(mime)) return 'png';
  if (/image\/webp/i.test(mime)) return 'webp';
  return 'jpg';
}

async function downloadCommonsImage(player, imageId) {
  const response = await fetch(player.thumbUrl, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`No pude descargar la foto de ${player.name} (${response.status}).`);
  const contentType = response.headers.get('content-type') || player.mime;
  if (!/^image\/(jpeg|png|webp)/i.test(contentType)) throw new Error(`La miniatura de ${player.name} no es una imagen raster permitida.`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 8000) throw new Error(`La imagen de ${player.name} es demasiado pequeña o está incompleta.`);

  const extension = extensionForMime(contentType);
  const localImageFileName = `${imageId}.${extension}`;
  const imagePath = path.join(FILES.images, localImageFileName);
  await fs.writeFile(imagePath, buffer);
  return { localImageFileName, relativePath: `imagenes/${localImageFileName}` };
}

async function downloadWithConcurrency(players, startId, limit = 4) {
  const results = [];
  let nextIndex = 0;
  const workerCount = Math.min(limit, players.length);

  const workers = Array.from({ length: workerCount }, async () => {
    while (nextIndex < players.length) {
      const index = nextIndex++;
      const player = players[index];
      // El número es temporal: al terminar, los éxitos se compactan sin huecos.
      const imageId = startId + index;
      try {
        const saved = await downloadCommonsImage(player, imageId);
        results[index] = { ...player, ...saved, imageId };
      } catch (error) {
        console.warn(`  Aviso: ${error.message}`);
        results[index] = null;
      }
    }
  });

  await Promise.all(workers);

  // Compactamos los éxitos para que los IDs y nombres de archivo sean correlativos
  // incluso cuando alguna descarga intermedia falla.
  const downloaded = results.filter(Boolean);
  for (let index = 0; index < downloaded.length; index++) {
    const player = downloaded[index];
    const finalId = startId + index;
    if (player.imageId !== finalId) {
      const oldPath = path.join(FILES.images, player.localImageFileName);
      const extension = path.extname(player.localImageFileName);
      const newFileName = `${finalId}${extension}`;
      const newPath = path.join(FILES.images, newFileName);
      await fs.rename(oldPath, newPath);
      player.localImageFileName = newFileName;
      player.relativePath = `imagenes/${newFileName}`;
      player.imageId = finalId;
    }
  }
  return downloaded;
}

async function collectNewPlayers(control, galleryHtml) {
  const existingNames = new Set(control.players.names);
  const existingWikidata = new Set(control.players.wikidataIds);
  const existingFiles = new Set(control.players.commonsFiles);
  const localNames = new Set();
  const localFiles = new Set();
  const selected = [];
  let offset = Math.max(0, Number(control.wikidataOffset) || 0);
  let reachedEnd = false;

  console.log(`\nFutbolistas: buscando hasta ${TARGET_PLAYERS} imágenes con licencia libre...`);

  for (let pageNumber = 0; pageNumber < WIKIDATA_MAX_PAGES && selected.length < TARGET_PLAYERS; pageNumber++) {
    let candidates;
    try {
      candidates = await fetchWikidataCandidates(offset, WIKIDATA_PAGE_SIZE);
    } catch (error) {
      console.warn(`  Aviso: no pude consultar Wikidata: ${error.message}`);
      break;
    }

    if (!candidates.length) {
      offset = 0;
      reachedEnd = true;
      break;
    }

    const pageCount = candidates.length;
    offset += pageCount;
    if (pageCount < WIKIDATA_PAGE_SIZE) {
      offset = 0;
      reachedEnd = true;
    }

    const eligible = candidates.filter(candidate => {
      const nameKey = normalize(candidate.name);
      const fileKey = normalize(candidate.fileName);
      if (!nameKey || !fileKey) return false;
      if (existingNames.has(nameKey) || localNames.has(nameKey)) return false;
      if (existingWikidata.has(candidate.wikidataId)) return false;
      if (existingFiles.has(fileKey) || localFiles.has(fileKey)) return false;
      return true;
    });

    if (!eligible.length) {
      if (reachedEnd) break;
      continue;
    }

    for (const batch of chunks(eligible, COMMONS_BATCH_SIZE)) {
      let metadata;
      try {
        metadata = await fetchCommonsMetadata(batch.map(item => item.fileName));
      } catch (error) {
        console.warn(`  Aviso: no pude consultar metadatos de Wikimedia Commons: ${error.message}`);
        continue;
      }

      const byFile = new Map(metadata.map(item => [normalize(item.fileName), item]));
      for (const candidate of batch) {
        if (selected.length >= TARGET_PLAYERS) break;
        const details = byFile.get(normalize(candidate.fileName));
        if (!details) continue;
        const valid = enrichPlayerCandidate(candidate, details);
        if (!valid) continue;

        // Wikidata puede devolver al mismo jugador más de una vez si tiene
        // varias nacionalidades. Revalidamos aquí, no solo al filtrar la página.
        const nameKey = normalize(valid.name);
        if (localNames.has(nameKey) || localFiles.has(valid.fileKey) || existingNames.has(nameKey) || existingFiles.has(valid.fileKey)) continue;

        selected.push(valid);
        localNames.add(nameKey);
        localFiles.add(valid.fileKey);
      }
      await sleep(250);
      if (selected.length >= TARGET_PLAYERS) break;
    }

    console.log(`  Página ${pageNumber + 1}: ${selected.length}/${TARGET_PLAYERS} imágenes aprobadas hasta ahora.`);
    if (reachedEnd) break;
  }

  control.wikidataOffset = reachedEnd ? 0 : offset;
  if (selected.length < TARGET_PLAYERS) {
    console.log(`  Se encontraron ${selected.length} futbolistas con fotografía, autor y licencia verificables; no hay suficientes resultados nuevos para llegar a ${TARGET_PLAYERS}.`);
  } else {
    console.log(`  Se seleccionaron ${selected.length} futbolistas nuevos.`);
  }

  if (!selected.length) return { html: galleryHtml, added: [] };

  const existingImageIds = [...galleryHtml.matchAll(/\bid=["']img(\d+)["']/g)].map(match => Number(match[1]));
  let nextImageId = existingImageIds.length ? Math.max(...existingImageIds) + 1 : 1;
  const downloaded = await downloadWithConcurrency(selected, nextImageId, 4);
  if (!downloaded.length) return { html: galleryHtml, added: [] };

  const addedCards = downloaded.map(player => {
    const displayName = escapeHtml(player.name);
    const displayCountry = escapeHtml(player.country.toLocaleUpperCase('es'));
    const titleAttr = escapeHtml(player.name);
    const imageAlt = escapeHtml(player.name);
    const category = escapeHtml(player.category);
    return `    <article class="futbolitos" data-categoria="${category}" data-titulo="${titleAttr}">
        <img id="img${player.imageId}" class="recorte" src="${escapeHtml(player.relativePath)}" alt="${imageAlt}" loading="lazy" onclick="preguntarGuardar(this)">
        <button class="guardar" title="Descargar imagen" aria-label="Descargar imagen de ${displayName}" onclick="descargarImagen(document.getElementById('img${player.imageId}'))">⬇</button>
        <div class="info"><h3>${displayName}</h3><p>${displayCountry} • FOTOGRAFÍA DE WIKIMEDIA COMMONS</p></div>
    </article>`;
  }).join('\n\n');

  const startMarker = '<!-- INICIO JUGADORES AGREGADOS AUTOMÁTICAMENTE -->';
  const endMarker = '<!-- FIN JUGADORES AGREGADOS AUTOMÁTICAMENTE -->';
  if (galleryHtml.includes(startMarker) && galleryHtml.includes(endMarker)) {
    const endPosition = galleryHtml.indexOf(endMarker);
    galleryHtml = `${galleryHtml.slice(0, endPosition)}${addedCards}\n    ${galleryHtml.slice(endPosition)}`;
  } else {
    const galleryClose = galleryHtml.indexOf('</main>');
    if (galleryClose < 0) throw new Error('No encontré el cierre de la galería principal en pinterest/index.html.');
    const block = `\n    ${startMarker}\n${addedCards}\n    ${endMarker}\n`;
    galleryHtml = `${galleryHtml.slice(0, galleryClose)}${block}${galleryHtml.slice(galleryClose)}`;
  }

  // Los países fuera de los filtros actuales quedan bajo una categoría "Otros países".
  if (downloaded.some(player => player.category === 'otros') && !/filtrar\('otros',\s*this\)/.test(galleryHtml)) {
    const sectionPattern = /(<section\b[^>]*class=["']categorias["'][^>]*>[\s\S]*?)(<\/section>)/i;
    if (sectionPattern.test(galleryHtml)) {
      galleryHtml = galleryHtml.replace(sectionPattern, '$1\n    <button onclick="filtrar(\'otros\', this)">Otros países</button>\n$2');
    }
  }

  const totalCards = (galleryHtml.match(/<article\b[^>]*class=["'][^"']*\bfutbolitos\b[^"']*["'][^>]*>/gi) || []).length;
  galleryHtml = galleryHtml.replace(
    /(<p\b[^>]*id=["']contador-jugadores["'][^>]*>)[\s\S]*?(<\/p>)/i,
    `$1${totalCards} futbolistas en la galería$2`
  );

  const finalAdded = downloaded.map(player => ({
    wikidataId: player.wikidataId,
    name: player.name,
    nameKey: normalize(player.name),
    country: player.country,
    category: player.category,
    fileName: player.fileName,
    fileKey: player.fileKey,
    filePageUrl: player.filePageUrl,
    author: player.author,
    license: player.license,
    licenseUrl: player.licenseUrl,
    imagePath: `pinterest/${player.relativePath}`,
    imageId: player.imageId
  }));

  for (const player of finalAdded) {
    if (!control.players.wikidataIds.includes(player.wikidataId)) control.players.wikidataIds.push(player.wikidataId);
    if (!control.players.commonsFiles.includes(player.fileKey)) control.players.commonsFiles.push(player.fileKey);
    if (!control.players.names.includes(player.nameKey)) control.players.names.push(player.nameKey);
    control.players.entries.push(player);
  }

  return { html: galleryHtml, added: finalAdded };
}

/* --------------------------------- CRÉDITOS ------------------------------- */

function renderAutomaticCredits(entries) {
  const rows = entries.map(entry => {
    const name = escapeHtml(entry.name);
    const author = escapeHtml(entry.author);
    const license = escapeHtml(entry.license);
    const fileUrl = escapeHtml(entry.filePageUrl);
    const licenseUrl = escapeHtml(entry.licenseUrl || makeLicenseUrl(entry.license));
    return `  <div class="credit"><strong>${name}</strong>Autor: ${author}. Licencia: <a href="${licenseUrl}" target="_blank" rel="noopener">${license}</a>. <a href="${fileUrl}" target="_blank" rel="noopener">Ver archivo original en Wikimedia Commons</a>.</div>`;
  }).join('\n');

  return `<!-- INICIO CREDITOS AUTOMATICOS -->
<section id="creditos-automaticos">
<h2>Fotografías nuevas añadidas automáticamente</h2>
<p class="intro">Las siguientes fotografías se descargaron de Wikimedia Commons. Se incluyen el autor indicado en la ficha del archivo, la licencia y el enlace al original.</p>
${rows || '<p class="intro">Todavía no se agregaron fotografías mediante la automatización.</p>'}
</section>
<!-- FIN CREDITOS AUTOMATICOS -->`;
}

async function updateCreditsPage(entries) {
  let html = await readText(FILES.credits);
  const block = renderAutomaticCredits(entries);
  const startMarker = '<!-- INICIO CREDITOS AUTOMATICOS -->';
  const endMarker = '<!-- FIN CREDITOS AUTOMATICOS -->';

  if (html.includes(startMarker) && html.includes(endMarker)) {
    const start = html.indexOf(startMarker);
    const end = html.indexOf(endMarker, start) + endMarker.length;
    html = `${html.slice(0, start)}${block}${html.slice(end)}`;
  } else {
    const notePosition = html.search(/<p\b[^>]*class=["']nota["']/i);
    if (notePosition >= 0) html = `${html.slice(0, notePosition)}${block}\n${html.slice(notePosition)}`;
    else html = html.replace('</main>', `${block}\n</main>`);
  }
  await fs.writeFile(FILES.credits, html, 'utf8');
}

/* ---------------------------------- MAIN ---------------------------------- */

async function checkLocalProject() {
  const trackSource = await readText(FILES.tracks);
  const galleryHtml = await readText(FILES.gallery);
  const tracks = extractExistingTracks(trackSource).records;
  const players = extractExistingPlayers(galleryHtml);
  console.log('Comprobación local (sin llamadas a internet ni modificaciones):');
  console.log(`  Canciones detectadas en tracks: ${tracks.length}. Último ID: ${Math.max(0, ...tracks.map(track => track.id))}.`);
  console.log(`  Futbolistas detectados en PINTARREST: ${players.length}.`);
  console.log(`  Archivo de control: ${path.relative(ROOT, FILES.control)}.`);
}

async function main() {
  if (process.argv.includes('--check')) {
    await checkLocalProject();
    return;
  }

  await fs.mkdir(FILES.images, { recursive: true });
  await fs.mkdir(path.dirname(FILES.control), { recursive: true });

  let trackSource = await readText(FILES.tracks);
  let galleryHtml = await readText(FILES.gallery);
  const control = await readControl();
  seedControlFromCurrentFiles(control, trackSource, galleryHtml);

  const music = await collectNewTracks(control, trackSource);
  trackSource = music.source;
  if (music.added.length) await fs.writeFile(FILES.tracks, trackSource, 'utf8');

  const football = await collectNewPlayers(control, galleryHtml);
  galleryHtml = football.html;
  if (football.added.length) await fs.writeFile(FILES.gallery, galleryHtml, 'utf8');

  // El control se escribe incluso cuando hoy no hubo resultados: conserva los cursores.
  control.runCount = (Number(control.runCount) || 0) + 1;
  control.lastRunAt = new Date().toISOString();
  await fs.writeFile(FILES.control, `${JSON.stringify(control, null, 2)}\n`, 'utf8');
  await updateCreditsPage(control.players.entries);

  console.log('\nResumen de la actualización:');
  console.log(`  Canciones agregadas: ${music.added.length}/${TARGET_TRACKS}.`);
  console.log(`  Futbolistas agregados: ${football.added.length}/${TARGET_PLAYERS}.`);
  console.log('  No se considera un error que alguna fuente no entregue 30 novedades; se agregan las disponibles.');
}

main().catch(error => {
  console.error('\nError fatal en la actualización diaria:', error);
  process.exitCode = 1;
});
