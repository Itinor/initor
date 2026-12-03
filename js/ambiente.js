// ===== Comportamiento compartido por todas las páginas de Initor =====
(function () {
    'use strict';

    // Guardar y leer preferencias sin romper la página si el navegador las bloquea
    const leer = (almacen, clave) => { try { return window[almacen].getItem(clave); } catch (e) { return null; } };
    const guardar = (almacen, clave, valor) => { try { window[almacen].setItem(clave, valor); } catch (e) {} };

    // ---------- 1. Barra de desplazamiento: solo aparece mientras te desplazas ----------
    document.addEventListener('scroll', () => {
        const html = document.documentElement;
        html.classList.add('desplazando');
        clearTimeout(html._tDesp);
        html._tDesp = setTimeout(() => html.classList.remove('desplazando'), 900);
    }, { capture: true, passive: true });

    // ---------- 2. Portada que se desvanece al bajar ----------
    const portada = document.querySelector('[data-portada]');
    const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (portada && !sinMovimiento) {
        let pendiente = false;
        const actualizar = () => {
            const y = window.scrollY;
            const alto = portada.offsetHeight || 600;
            portada.style.opacity = Math.max(0, 1 - y / (alto * 0.75));
            portada.style.transform = `translateY(${y * 0.35}px) scale(${Math.max(0.9, 1 - y / 2200)})`;
            pendiente = false;
        };
        window.addEventListener('scroll', () => {
            if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); }
        }, { passive: true });
        actualizar();
    }

    // ---------- 3. Secciones que aparecen suavemente ----------
    const porRevelar = document.querySelectorAll('[data-revela]');
    if ('IntersectionObserver' in window && !sinMovimiento) {
        const observador = new IntersectionObserver(entradas => {
            entradas.forEach(e => {
                if (e.isIntersecting) { e.target.classList.add('visto'); observador.unobserve(e.target); }
            });
        }, { threshold: 0.1 });
        porRevelar.forEach((el, i) => {
            el.classList.add('revela');
            el.style.transitionDelay = (i % 3) * 40 + 'ms';
            observador.observe(el);
        });
    }

    // ---------- 4. Música ambiental (muy bajita) ----------
    const VOLUMEN = 0.05;           // 5 %: casi imperceptible; súbelo o bájalo aquí
    const musica = new Audio('musica/ultima_esperanza.mp3');
    musica.loop = true;
    musica.volume = 0;
    musica.preload = 'auto';

    const boton = document.getElementById('boton-musica');
    let silenciada = leer('localStorage', 'initor_musica') === 'apagada';

    // Continuar la canción donde iba al cambiar de página
    const posicion = parseFloat(leer('sessionStorage', 'initor_musica_pos'));
    if (!isNaN(posicion)) {
        musica.addEventListener('loadedmetadata', () => { musica.currentTime = posicion % (musica.duration || Infinity); }, { once: true });
    }
    window.addEventListener('pagehide', () => guardar('sessionStorage', 'initor_musica_pos', musica.currentTime));

    function pintarBoton() {
        if (!boton) return;
        const sonando = !silenciada && !musica.paused;
        boton.classList.toggle('sonando', sonando);
        boton.innerHTML = sonando ? "<i class='bx bx-volume-low'></i>" : "<i class='bx bx-volume-mute'></i>";
        boton.title = sonando ? 'Silenciar música' : 'Activar música';
        boton.setAttribute('aria-label', boton.title);
    }

    // Sube el volumen poco a poco para que no entre de golpe
    function entrarSuave() {
        clearInterval(musica._fade);
        musica._fade = setInterval(() => {
            musica.volume = Math.min(VOLUMEN, musica.volume + VOLUMEN / 30);
            if (musica.volume >= VOLUMEN) clearInterval(musica._fade);
        }, 100);
    }

    // Aviso pequeño la primera vez que suena, con opción para silenciar
    function mostrarAviso() {
        if (leer('sessionStorage', 'initor_aviso_musica')) return;
        guardar('sessionStorage', 'initor_aviso_musica', '1');
        const aviso = document.createElement('div');
        aviso.className = 'aviso-musica';
        aviso.setAttribute('role', 'status');
        aviso.innerHTML = "<i class='bx bx-music'></i><span>Música ambiental</span><button type='button'>Silenciar</button>";
        document.body.appendChild(aviso);
        requestAnimationFrame(() => aviso.classList.add('visible'));
        const quitar = () => { aviso.classList.remove('visible'); setTimeout(() => aviso.remove(), 400); };
        aviso.querySelector('button').addEventListener('click', e => { e.stopPropagation(); silenciar(true); quitar(); });
        setTimeout(quitar, 7000);
    }

    function reproducir() {
        if (silenciada || !musica.paused) return Promise.resolve();
        return musica.play().then(() => { entrarSuave(); pintarBoton(); mostrarAviso(); quitarEscuchas(); });
    }

    function silenciar(si) {
        silenciada = si;
        guardar('localStorage', 'initor_musica', si ? 'apagada' : 'encendida');
        if (si) { musica.pause(); pintarBoton(); }
        else reproducir().catch(() => {});
    }

    // Los navegadores no dejan sonar música sola hasta que la persona interactúa
    // con la página, así que empieza en el primer clic, toque o tecla.
    const EVENTOS = ['pointerdown', 'click', 'keydown', 'touchend'];
    const primerToque = e => {
        if (e.target.closest && e.target.closest('#boton-musica, .aviso-musica')) return;
        reproducir().catch(() => {});
    };
    function quitarEscuchas() { EVENTOS.forEach(ev => document.removeEventListener(ev, primerToque, true)); }
    EVENTOS.forEach(ev => document.addEventListener(ev, primerToque, true));

    if (boton) {
        boton.addEventListener('click', e => {
            e.stopPropagation();
            // Si está sonando, la silencia; si no, la enciende
            silenciar(!silenciada && !musica.paused);
        });
    }

    reproducir().catch(() => {}); // intenta empezar sola en cuanto abre la página

    // ---------- 5. Copiar el correo: clic, doble clic o mantener presionado (celular) ----------
    function avisoCopiado(texto) {
        document.querySelectorAll('.aviso-copiado').forEach(x => x.remove());   // un solo aviso aunque den doble clic
        const a = document.createElement('div');
        a.className = 'aviso-copiado'; a.setAttribute('role', 'status');
        a.innerHTML = "<i class='bx bx-check-circle'></i>";
        a.appendChild(document.createTextNode(texto));
        document.body.appendChild(a);
        requestAnimationFrame(() => a.classList.add('visible'));
        setTimeout(() => { a.classList.remove('visible'); setTimeout(() => a.remove(), 300); }, 2200);
    }
    async function copiar(texto) {
        try { await navigator.clipboard.writeText(texto); return true; } catch (e) {}
        // Respaldo para cuando el navegador no deja usar el portapapeles moderno (por ejemplo, abriendo el archivo directo)
        const t = document.createElement('textarea'); t.value = texto; t.setAttribute('readonly', '');
        t.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(t); t.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        t.remove(); return ok;
    }
    document.querySelectorAll('[data-copiar]').forEach(el => {
        const hacer = async e => {
            e.preventDefault();
            const ok = await copiar(el.dataset.copiar);
            avisoCopiado(ok ? 'Correo copiado: ' + el.dataset.copiar : 'Copia este correo: ' + el.dataset.copiar);
        };
        el.addEventListener('click', hacer);
        el.addEventListener('contextmenu', hacer);   // mantener presionado en el celular (y clic derecho)
    });
    pintarBoton();
})();
