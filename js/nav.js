// Línea morada debajo del enlace de la barra: se mueve al hacer clic
// y, en páginas como Quejas, se queda debajo de la página actual.
(function () {
    const items = document.querySelectorAll('.navbar .enlaces > a');
    const highlight = document.querySelector('.navbar .highlight');
    if (!highlight) return;
    function mover(item) {
        highlight.style.width = item.offsetWidth + 'px';
        highlight.style.left = item.offsetLeft + 'px';
    }
    items.forEach(item => item.addEventListener('click', () => mover(item)));
    const actual = document.querySelector('.navbar .enlaces > a[aria-current="page"]');
    if (actual) {
        const colocar = () => { highlight.style.transition = 'none'; mover(actual); requestAnimationFrame(() => highlight.style.transition = ''); };
        colocar();
        window.addEventListener('load', colocar);
        window.addEventListener('resize', colocar);
    }
})();
