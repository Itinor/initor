// ===== Estadísticas anónimas de Initor =====
// Registra: visitas, qué secciones se ven y cuánto tiempo, reproducciones de video y clics importantes.
// No guarda nombres, correos ni direcciones IP: cada visitante es un número al azar.
// Con Supabase configurado (js/config.js) los datos van a tu base; si no, se quedan en este navegador (modo de prueba).
(function () {
    'use strict';

    const leer = (almacen, clave) => { try { return window[almacen].getItem(clave); } catch (e) { return null; } };
    const guardar = (almacen, clave, valor) => { try { window[almacen].setItem(clave, valor); } catch (e) {} };

    // Tus propias visitas no cuentan (el panel marca este navegador)
    if (leer('localStorage', 'initor_no_contar') === '1') return;

    const CFG = (window.INITOR_CONFIG && window.INITOR_CONFIG.supabase) || {};
    const conServidor = !!(CFG.url && CFG.clave);
    const nuevoId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

    let visitante = leer('localStorage', 'initor_visitante');
    if (!visitante) { visitante = nuevoId(); guardar('localStorage', 'initor_visitante', visitante); }
    let sesion = leer('sessionStorage', 'initor_sesion');
    if (!sesion) { sesion = nuevoId(); guardar('sessionStorage', 'initor_sesion', sesion); }

    const pagina = (location.pathname.split('/').pop() || 'index.html').slice(0, 80);
    const dispositivo = matchMedia('(max-width: 800px)').matches ? 'celular' : 'computadora';

    // ---------- Envío por tandas ----------
    let cola = [];
    function registrar(tipo, detalle) {
        cola.push({ tipo, pagina, detalle: detalle || {}, visitante, sesion, dispositivo, creado: new Date().toISOString() });
        if (cola.length >= 10) enviar(false);
    }
    function enviar(alSalir) {
        if (!cola.length) return;
        const lote = cola; cola = [];
        if (!conServidor) {
            // Modo de prueba: se guarda en este navegador (máximo 3000 eventos)
            let todos = [];
            try { todos = JSON.parse(leer('localStorage', 'initor_eventos_local') || '[]'); } catch (e) {}
            guardar('localStorage', 'initor_eventos_local', JSON.stringify(todos.concat(lote).slice(-3000)));
            return;
        }
        fetch(CFG.url.replace(/\/$/, '') + '/rest/v1/initor_eventos', {
            method: 'POST',
            keepalive: !!alSalir,   // permite terminar el envío aunque la persona cierre la pestaña
            headers: { apikey: CFG.clave, Authorization: 'Bearer ' + CFG.clave, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify(lote.map(({ creado, ...resto }) => resto))   // la fecha la pone la base de datos
        }).catch(() => {});
    }
    setInterval(() => enviar(false), 15000);

    // ---------- 1. Visita ----------
    let origen = 'directo';
    try { if (document.referrer) { const h = new URL(document.referrer).hostname; origen = h === location.hostname ? 'desde otra página de Initor' : h.replace(/^www\./, ''); } } catch (e) {}
    registrar('visita', { origen });

    // ---------- 2. Secciones vistas y tiempo en cada una ----------
    const nombreSeccion = el => el.dataset.seccion;
    const vistas = new Set(), desde = new Map(), acumulado = {};
    let activoDesde = document.visibilityState === 'visible' ? Date.now() : 0, tiempoPagina = 0;
    const observador = 'IntersectionObserver' in window ? new IntersectionObserver(entradas => {
        entradas.forEach(e => {
            const n = nombreSeccion(e.target);
            if (e.isIntersecting) {
                desde.set(n, Date.now());
                if (!vistas.has(n)) { vistas.add(n); registrar('seccion', { nombre: n }); }
            } else if (desde.has(n)) {
                acumulado[n] = (acumulado[n] || 0) + (Date.now() - desde.get(n)); desde.delete(n);
            }
        });
    }, { threshold: 0.4 }) : null;
    if (observador) document.querySelectorAll('[data-seccion]').forEach(s => observador.observe(s));

    // Al ocultar o cerrar la pestaña se manda el tiempo de esta parte de la visita
    function cerrarTiempos() {
        const ahora = Date.now();
        if (activoDesde) { tiempoPagina += ahora - activoDesde; activoDesde = 0; }
        desde.forEach((inicio, n) => { acumulado[n] = (acumulado[n] || 0) + (ahora - inicio); desde.set(n, ahora); });
        const secciones = {};
        Object.entries(acumulado).forEach(([n, ms]) => { if (ms >= 1000) secciones[n] = Math.round(ms / 1000); });
        const segundos = Math.round(tiempoPagina / 1000);
        if (segundos >= 1) registrar('tiempo', { segundos, secciones });
        tiempoPagina = 0; Object.keys(acumulado).forEach(k => delete acumulado[k]);
        enviar(true);
    }
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') cerrarTiempos();
        else { activoDesde = Date.now(); desde.forEach((_, n) => desde.set(n, Date.now())); }
    });
    window.addEventListener('pagehide', cerrarTiempos);

    // ---------- 3. Videos: reproducciones y hasta dónde los vieron ----------
    const nombreVideo = v => v.dataset.video || decodeURIComponent((v.currentSrc || v.src || 'video').split('/').pop());
    // Cada video cuenta una vez por visita, aunque se vea en dos lugares (la sección y la ventana de detalle)
    const hitos = new Map();
    document.addEventListener('play', e => {
        const v = e.target; if (!(v instanceof HTMLVideoElement)) return;
        const n = nombreVideo(v);
        if (!hitos.has(n)) { hitos.set(n, new Set()); registrar('video', { nombre: n, evento: 'reproducción' }); }
    }, true);
    document.addEventListener('timeupdate', e => {
        const v = e.target; if (!(v instanceof HTMLVideoElement) || !v.duration || !hitos.has(nombreVideo(v))) return;
        const pct = (v.currentTime / v.duration) * 100, h = hitos.get(nombreVideo(v));
        [25, 50, 75, 100].forEach(p => { if (pct >= (p === 100 ? 97 : p) && !h.has(p)) { h.add(p); registrar('video', { nombre: nombreVideo(v), evento: p + '%' }); } });
    }, true);

    // ---------- 4. Clics importantes (los que tienen data-evento) ----------
    document.addEventListener('click', e => {
        const el = e.target.closest && e.target.closest('[data-evento]');
        if (el) registrar('clic', { nombre: el.dataset.evento.slice(0, 60) });
    }, true);
    window.initorEvento = nombre => registrar('clic', { nombre: String(nombre).slice(0, 60) });
})();
