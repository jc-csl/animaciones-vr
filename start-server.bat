@echo off
REM Sirve el repositorio en http://localhost:8000 (o el siguiente puerto libre) y abre el navegador.
REM Necesario porque los navegadores bloquean los modelos 3D abriendo los HTML con doble clic.
REM Opciones: start-server.bat --red   (accesible desde otros equipos de la red local)
cd /d "%~dp0"
python --version >nul 2>nul && (python herramientas\servidor.py %* & goto :eof)
py --version >nul 2>nul && (py herramientas\servidor.py %* & goto :eof)
where npx >nul 2>nul && (start "" "http://localhost:8000/" & npx --yes http-server -p 8000 -c-1 & goto :eof)
echo No se encontro Python ni Node.js. Instala Python desde https://www.python.org/downloads/
pause
