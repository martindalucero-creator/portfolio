/* PINTARREST — filtros, búsqueda, zoom y descarga */
let categoriaActiva = 'todo';

const normalizarTexto = texto => (texto || '').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function preguntarGuardar(imagen) {
    const respuesta = confirm('¿Querés guardar esta imagen en tu dispositivo?');
    if (respuesta) descargarImagen(imagen);
    else zoomImagen(imagen);
}

async function descargarImagen(imagen) {
    if (!imagen) return alert('No se encontró la imagen.');
    const ruta = imagen.currentSrc || imagen.src;
    if (!ruta || !imagen.complete || imagen.naturalWidth === 0) {
        return alert('La imagen todavía no se pudo cargar.');
    }
    let nombre = 'pintarrest-futbolista.jpg';
    try {
        const url = new URL(ruta, document.baseURI);
        nombre = decodeURIComponent(url.pathname.split('/').pop()) || nombre;
    } catch (_) {}

    try {
        const respuesta = await fetch(ruta, { mode: 'cors' });
        if (!respuesta.ok) throw new Error('No se pudo descargar la imagen.');
        const blob = await respuesta.blob();
        const temporal = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = temporal;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(temporal), 1200);
    } catch (error) {
        // Algunos servidores externos pueden bloquear la descarga directa.
        window.open(ruta, '_blank', 'noopener');
        alert('Abrí la imagen en otra pestaña. Allí podés guardarla con clic derecho → Guardar imagen.');
    }
}

function zoomImagen(imagen) {
    const visor = document.getElementById('visor');
    const grande = document.getElementById('imagenGrande');
    grande.src = imagen.currentSrc || imagen.src;
    grande.alt = imagen.alt || 'Imagen ampliada';
    visor.classList.add('abierto');
    document.body.classList.add('modo-zoom');
}

function cerrarZoom(event) {
    const visor = document.getElementById('visor');
    if (event && event.target && event.target.id !== 'visor' && !event.target.classList.contains('cerrar-visor')) return;
    visor.classList.remove('abierto');
    document.body.classList.remove('modo-zoom');
}

function aplicarFiltros() {
    const campo = document.getElementById('buscador');
    const busqueda = normalizarTexto(campo.value).trim();
    document.querySelectorAll('.futbolitos').forEach(tarjeta => {
        const titulo = normalizarTexto(tarjeta.dataset.titulo || '');
        const descripcion = normalizarTexto(tarjeta.querySelector('p')?.textContent || '');
        const coincidePais = categoriaActiva === 'todo' || tarjeta.dataset.categoria === categoriaActiva;
        const coincideTexto = !busqueda || titulo.includes(busqueda) || descripcion.includes(busqueda);
        tarjeta.style.display = coincidePais && coincideTexto ? 'inline-block' : 'none';
    });
    const visibles = Array.from(document.querySelectorAll('.futbolitos')).filter(t => t.style.display !== 'none').length;
    const contador = document.getElementById('contador-jugadores');
    if (contador) contador.textContent = `${visibles} ${visibles === 1 ? 'futbolista' : 'futbolistas'} en la galería`;
}

function filtrar(categoria, boton) {
    categoriaActiva = categoria;
    document.querySelectorAll('.categorias button').forEach(b => b.classList.remove('seleccionada'));
    boton.classList.add('seleccionada');
    document.getElementById('buscador').value = '';
    aplicarFiltros();
}


async function obtenerMiniaturaWikipedia(titulo) {
    const idiomas = ['en', 'es'];
    for (const idioma of idiomas) {
        try {
            const parametros = new URLSearchParams({
                action: 'query', format: 'json', formatversion: '2', origin: '*',
                prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '720', titles: titulo
            });
            const respuesta = await fetch(`https://${idioma}.wikipedia.org/w/api.php?${parametros.toString()}`);
            if (!respuesta.ok) continue;
            const datos = await respuesta.json();
            const pagina = datos.query?.pages?.[0];
            const url = pagina?.thumbnail?.source;
            if (url) return url;
        } catch (error) {
            // Si un idioma no responde, se intenta el siguiente.
        }
    }
    return null;
}

async function cargarMiniaturasWikipedia() {
    const imagenes = Array.from(document.querySelectorAll('img[data-wiki-title]'));
    let siguiente = 0;
    const trabajadores = Array.from({ length: 5 }, async () => {
        while (siguiente < imagenes.length) {
            const imagen = imagenes[siguiente++];
            const miniatura = await obtenerMiniaturaWikipedia(imagen.dataset.wikiTitle);
            if (miniatura) {
                imagen.onerror = () => { imagen.onerror = null; imagen.src = 'imagenes/fallback-football.svg'; };
                imagen.src = miniatura;
            }
        }
    });
    await Promise.all(trabajadores);
}

document.getElementById('buscador').addEventListener('input', aplicarFiltros);
aplicarFiltros();
cargarMiniaturasWikipedia();
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') cerrarZoom({ target: document.getElementById('visor') });
});
