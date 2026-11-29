@echo off
REM Sirve el repositorio en http://localhost:8000 y abre el navegador.
REM Necesario porque los navegadores bloquean la carga de .glb abriendo los HTML con doble clic.
cd /d "%~dp0"
start "" "http://localhost:8000/"
where python >nul 2>nul && (python -m http.server 8000 & goto :eof)
where py >nul 2>nul && (py -m http.server 8000 & goto :eof)
where npx >nul 2>nul && (npx --yes http-server -p 8000 -c-1 & goto :eof)
echo No se encontro Python ni Node.js. Instala uno de los dos para servir la web en local.
pause
