/*
 * Añade un botón «← Galería» a las animaciones para volver al índice del sitio.
 * Uso: <script src="../../shared/nav.js" data-pos="top-left"></script>
 * data-pos: top-left | top-right | bottom-left | bottom-right | bottom-center
 * Script clásico: funciona también abriendo el HTML con doble clic (file://).
 */
(function () {
    var me = document.currentScript;
    var pos = (me && me.getAttribute('data-pos')) || 'top-left';
    var href = me ? new URL('../index.html', me.src).href : '../../index.html';
    function add() {
        var a = document.createElement('a');
        a.href = href;
        a.textContent = '← Galería';
        a.title = 'Volver al índice de animaciones';
        var css = 'position:fixed;z-index:9999;padding:5px 11px;border-radius:999px;font:600 12px/1.4 system-ui,Segoe UI,Arial,sans-serif;' +
            'background:rgba(15,20,32,.72);color:#e8ecf3;text-decoration:none;border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(4px);';
        var p = {
            'top-left': 'top:10px;left:10px;', 'top-right': 'top:10px;right:10px;',
            'bottom-left': 'bottom:10px;left:10px;', 'bottom-right': 'bottom:10px;right:10px;',
            'bottom-center': 'bottom:10px;left:50%;transform:translateX(-50%);'
        }[pos] || 'top:10px;left:10px;';
        a.style.cssText = css + p;
        a.onmouseenter = function () { a.style.background = 'rgba(31,122,82,.9)'; };
        a.onmouseleave = function () { a.style.background = 'rgba(15,20,32,.72)'; };
        document.body.appendChild(a);
    }
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
