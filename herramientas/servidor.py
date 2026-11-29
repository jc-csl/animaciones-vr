#!/usr/bin/env python3
"""Servidor web local para ver el repositorio en el navegador.

    python herramientas/servidor.py               # http://localhost:8000 y abre el navegador
    python herramientas/servidor.py 8080          # otro puerto
    python herramientas/servidor.py --red         # accesible desde otros equipos de la red (p. ej. Meta Quest)
    python herramientas/servidor.py --sin-navegador

Ventajas frente a "python -m http.server":
  * Fuerza los tipos MIME correctos (.js, .glb, .json...). En algunos Windows el registro
    asocia .js a text/plain y el navegador rechaza los módulos ES (página en negro).
  * Si el puerto está ocupado prueba el siguiente.
  * Desactiva la caché para ver los cambios al recargar.
  * Genera modelos/catalogo.json AL VUELO en cada petición: si copias un .glb/.stl nuevo
    a modelos/, aparece en el visor y en la galería con solo recargar la página
    (y el fichero catalogo.json del disco se actualiza para que lo subas con git).
Nota: en las gafas VR, el botón ENTER VR solo funciona con HTTPS o en localhost; desde la red
local se ve la escena pero sin VR. Para VR usa la versión publicada en GitHub Pages.
"""
import functools
import http.server
import socket
import sys
import threading
import webbrowser
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generar_catalogo  # noqa: E402  (mismo directorio: herramientas/)

CATALOG_LOCK = threading.Lock()  # el servidor atiende peticiones en paralelo

ROOT = Path(__file__).resolve().parent.parent
MIME = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".md": "text/markdown; charset=utf-8",
    ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".stl": "model/stl", ".wasm": "application/wasm",
    ".gif": "image/gif", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **MIME}

    def do_GET(self):
        if urlsplit(self.path).path == "/modelos/catalogo.json":
            return self.send_catalog()
        return super().do_GET()

    def send_catalog(self):
        try:
            with CATALOG_LOCK:
                if generar_catalogo.write_if_changed():
                    print("  Catálogo actualizado: modelos/catalogo.json")
                body = generar_catalogo.OUT.read_bytes()
        except Exception as exc:  # no romper la web si un fichero da problemas
            self.send_error(500, f"Error generando el catálogo: {exc}")
            return
        self.send_response(200)
        self.send_header("Content-Type", MIME[".json"])
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):  # solo errores
            sys.stderr.write("  [%s] %s\n" % (args[1], args[0]))


class Server(http.server.ThreadingHTTPServer):
    # En Windows, SO_REUSEADDR permite que dos procesos abran el MISMO puerto y se
    # repartan las peticiones al azar. Pedimos uso exclusivo para detectar el conflicto.
    allow_reuse_address = sys.platform != "win32"

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return None


def main():
    args = sys.argv[1:]
    port = next((int(a) for a in args if a.isdigit()), 8000)
    host = "0.0.0.0" if "--red" in args else "127.0.0.1"
    handler = functools.partial(Handler, directory=str(ROOT))
    for p in range(port, port + 20):
        try:
            server = Server((host, p), handler)
            break
        except OSError:
            print(f"Puerto {p} ocupado, probando {p + 1}...")
    else:
        sys.exit("No hay puertos libres entre %d y %d" % (port, port + 19))
    url = f"http://localhost:{p}/"
    print(f"\n  Sirviendo {ROOT}\n  Abre: {url}")
    if host == "0.0.0.0" and lan_ip():
        print(f"  Desde otro equipo de la red: http://{lan_ip()}:{p}/  (sin VR: WebXR exige HTTPS)")
    print("  Pulsa Ctrl+C para detener.\n")
    if "--sin-navegador" not in args:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")


if __name__ == "__main__":
    main()
