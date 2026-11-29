/*
 * Aviso para páginas que usan módulos ES y modelos .glb.
 * Es un script CLÁSICO (no módulo) a propósito: los navegadores bloquean los
 * <script type="module"> abiertos con doble clic (file://), así que un aviso
 * dentro del módulo nunca llegaría a mostrarse.
 */
(function () {
    if (location.protocol !== 'file:') return;
    function show() {
        var d = document.createElement('div');
        d.setAttribute('role', 'alert');
        d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;' +
            'background:rgba(8,10,16,.92);color:#e8ecf3;font:15px/1.55 system-ui,Segoe UI,Arial,sans-serif;padding:20px';
        d.innerHTML =
            '<div style="max-width:620px;background:#141a26;border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:24px 28px">' +
            '<h2 style="margin:0 0 10px;font-size:20px">Esta página necesita un servidor web</h2>' +
            '<p style="margin:0 0 10px">Has abierto el archivo con doble clic (<code>file://</code>). Por seguridad, el navegador ' +
            'bloquea así los scripts 3D y los modelos <code>.glb</code>, y la escena se queda en negro.</p>' +
            '<p style="margin:0 0 6px"><b>Opción 1 (local):</b> ejecuta <code>start-server.bat</code> en la carpeta del repositorio ' +
            '(o <code>python herramientas/servidor.py</code>) y se abrirá <code>http://localhost:8000</code>.</p>' +
            '<p style="margin:0 0 14px"><b>Opción 2 (web):</b> abre la versión publicada en GitHub Pages; es la única que permite VR en Meta Quest (requiere HTTPS).</p>' +
            '<p style="margin:0;color:#9aa5b8;font-size:13px">Las animaciones AWS, BB84, Entrelazamiento y Esfera de Bloch sí funcionan con doble clic.</p>' +
            '</div>';
        d.querySelectorAll('code').forEach(function (c) { c.style.cssText = 'background:rgba(255,255,255,.1);padding:1px 5px;border-radius:4px'; });
        document.body.appendChild(d);
    }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
