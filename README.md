# Animaciones VR y visor 3D

Ejemplos interactivos para el navegador (Three.js / WebXR, compatibles con Meta Quest) y un visor 3D para los modelos `.glb` / `.stl` del repositorio.

## Estructura

```
.
├── index.html                  Galería con enlaces a todo
├── animaciones/                Cada subcarpeta es una animación completa (HTML + anexos)
│   ├── aws-elastic/            AWS Learner Lab: Ubuntu Server en EC2 + SSH (index), nivel 2 de arquitectura (arquitectura.html)
│   ├── bb84-qkd/               Protocolo BB84 de distribución cuántica de claves
│   ├── entrelazamiento-cuantico/  Medida y colapso de dos qubits (index) · correlaciones y test de Bell (avanzado.html)
│   ├── esfera-bloch/           Un qubit en la esfera de Bloch: puertas y medición
│   │                           (AWS y las tres cuánticas guardan su versión anterior en original.html)
│   └── leprechaun-3d/          Escena VR con el leprechaun y skybox
├── visor/                      Visor 3D / VR genérico
│   ├── index.html
│   └── viewer.js
├── modelos/                    Todos los modelos 3D
│   ├── personajes/             Objetos centrales (se escalan a 1,5 m)
│   ├── escenarios/             Entornos a escala real
│   ├── skyboxes/               Esferas de cielo para el fondo
│   └── catalogo.json           Índice que lee el visor (se genera solo, ver abajo)
├── shared/                     Código común
│   ├── vr-utils.js             Skybox, cielo procedural, ajuste para VR
│   ├── bloch-kit.js            Física de qubits y esfera de Bloch 3D (Bloch y Entrelazamiento)
│   ├── quantum.css             Estilos de las animaciones cuánticas
│   ├── nav.js / file-guard.js  Botón «← Galería» y aviso al abrir con doble clic
├── herramientas/
│   ├── generar_catalogo.py     Escanea modelos/ y escribe catalogo.json
│   └── servidor.py             Servidor local (catálogo en vivo, MIME correctos, puerto libre)
├── .github/workflows/pages.yml Publica en GitHub Pages regenerando el catálogo
└── start-server.bat            Lanza el servidor local y abre el navegador
```

## Cómo verlo

**Web (GitHub Pages):** https://jc-csl.github.io/animaciones-vr/
Funciona con HTTPS, que es obligatorio para el botón *ENTER VR* en Meta Quest.

**En local:** haz doble clic en `start-server.bat` (o ejecuta `python herramientas/servidor.py`). Se abrirá <http://localhost:8000>, o el siguiente puerto libre si el 8000 está ocupado.
- `start-server.bat --red` lo hace accesible desde otros equipos de la red local, aunque sin VR porque WebXR exige HTTPS.
- Con doble clic sobre los HTML (`file://`), **solo** funcionan la galería y las animaciones AWS, BB84, Entrelazamiento y Esfera de Bloch. El visor y Leprechaun 3D necesitan servidor, porque el navegador bloquea los módulos JS y los `.glb`, y lo indican con un aviso.

| Página | Doble clic (`file://`) | Servidor local | GitHub Pages |
|---|:-:|:-:|:-:|
| Galería | ✅ (sin lista de modelos) | ✅ | ✅ |
| AWS, BB84, Entrelazamiento, Esfera de Bloch | ✅ | ✅ | ✅ |
| Leprechaun 3D, Visor 3D | ⚠️ aviso | ✅ | ✅ + VR |

## Visor 3D

`visor/index.html` muestra una ventana **«Abrir modelo…»** con todos los ficheros de `modelos/`, agrupados por tipo, con tamaño, vértices, autor y licencia. Cada fichero se puede usar como:

- **Modelo:** objeto central que gira; altura ajustable o tamaño real.
- **Escenario:** entorno a escala real. El modelo se coloca solo sobre suelo firme (no sobre el agua).
- **Fondo:** skybox esférico.

Además puedes abrir un `.glb` / `.gltf` / `.stl` de tu ordenador o arrastrarlo a la ventana.
La URL guarda la combinación elegida para compartirla, por ejemplo:
`visor/index.html?model=personajes__leprechaun2&scene=escenarios__house_on_lake&sky=skyboxes__XR_Arnasa_Skybox`

En VR, el stick izquierdo te desplaza y el derecho gira en pasos de 30°.

### Añadir modelos nuevos (detección automática)

Copia el `.glb`, `.gltf` o `.stl` dentro de `modelos/`. **No hay que editar nada más.**

- **En local** (`start-server.bat`): el servidor genera el catálogo en cada petición. Recarga la página y el modelo aparece en la ventana «Abrir modelo…» y en la galería. `modelos/catalogo.json` también se actualiza en disco.
- **En GitHub Pages:** haz `git add` + `commit` + `push`. La Action `.github/workflows/pages.yml` regenera el catálogo y publica el sitio en 1-2 minutos.

La subcarpeta decide el uso por defecto: `personajes/` (modelo), `escenarios/` (escenario), `skyboxes/` (fondo). Cualquier otra subcarpeta, por ejemplo `modelos/mobiliario/`, aparece como una categoría nueva de modelos. Si sirves la web con otro servidor, ejecuta antes `python herramientas/generar_catalogo.py`.

GitHub rechaza ficheros de más de 100 MB. Para modelos tan grandes, comprímelos (p. ej. `npx @gltf-transform/cli optimize in.glb out.glb`) o usa Git LFS.

## Laboratorio de AWS

- **Nivel 1 (`aws-elastic/index.html`): AWS Academy Learner Lab simulado.** Start Lab, descarga de `labsuser.pem` en *AWS Details*, asistente «Lanzar instancia» de EC2 (AMI Ubuntu Server 24.04, t2.micro, par de claves `vockey`, grupo de seguridad con SSH/HTTP/HTTPS, datos de usuario), página *Conectar* y una terminal de tu ordenador (Linux/macOS o Windows) donde se ejecutan `chmod 400 labsuser.pem` y `ssh -i labsuser.pem ubuntu@…` con los mensajes y errores reales (timeout por el grupo de seguridad, *UNPROTECTED PRIVATE KEY FILE*, usuario incorrecto…). También permite instalar Apache y ver la web en un navegador simulado. Botón **▶ Ver demostración**: recorre todo el proceso automáticamente.
- **Nivel 2 (`aws-elastic/arquitectura.html`)**: 10 misiones con VPC propia, balanceador, Auto Scaling, RDS Multi-AZ, caída de una zona y costes.

## Animaciones cuánticas (versión 2)

Las tres se reescribieron para corregir errores de física y mejorar el diseño. Las versiones anteriores siguen en `original.html`, dentro de cada carpeta, y se enlazan desde la galería.

| Animación | Corrección de física | Novedades |
|---|---|---|
| Esfera de Bloch | Los ejes estaban en espejo (sistema levógiro): φ giraba al revés. Las amplitudes aproximadas se mostraban como raíces exactas (0,70 → 1/√2) | Deslizadores θ/φ, 6 estados de referencia, puertas X Y Z H S S† T T† animadas como rotaciones, medida con colapso, histograma de N medidas con error típico y arcos θ/φ |
| Entrelazamiento (versión sencilla en `index.html`, completa en `avanzado.html`) | Cada qubit tenía su propio estado puro y su P(0) variaba. En un estado de Bell cada qubit es una **mezcla** (vector en el centro, 50/50), y las partículas viajando sugerían una señal | 4 estados de Bell y un estado producto de control, medida con colapso de la pareja, tabla de correlaciones con marginales (no hay señal) y test de Bell CHSH (≈ 2√2 frente al límite clásico 2) |
| BB84 | El QBER se calculaba con la clave entera, lo que en la práctica la revelaría. Con N = 10, Eve pasaba sin ser detectada el 24 % de las veces | N hasta 2000, Eve parcial, ruido del canal, paso de **muestra pública** con intervalo de confianza del 95 %, notación + / × (antes ⊕ ⊗, que significan XOR y producto tensorial), polarizaciones dibujadas con su ángulo y relación con la esfera de Bloch |

Las tres funcionan también con doble clic (`file://`), se adaptan al móvil y respetan `prefers-reduced-motion`. La física común está en `shared/bloch-kit.js`, y sus fórmulas se comprobaron con tests automáticos (todas las puertas coinciden con su rotación en la esfera).

## Problemas corregidos en `leprechaun-3d`

| Problema | Causa | Solución |
|---|---|---|
| Página en negro | `cdn.skypack.dev` bloquea `GLTFLoader.js` por CORS, así que el módulo no cargaba | Three.js 0.170 desde jsDelivr con *import map* |
| Fondo invisible | Las texturas `threejs.org/examples/textures/cube/skybox/*.jpg` ya no existen (404) y la niebla tapaba el cubo | Skybox local `modelos/skyboxes/XR_Arnasa_Skybox.glb` que ignora la niebla, con cielo procedural si falla |
| Skybox sin textura en Three.js moderno | El GLB usa `KHR_materials_pbrSpecularGlossiness`, eliminada en r148 | Se convierte a `MeshBasicMaterial` con su textura (`shared/vr-utils.js`) |
| Iluminación distinta | Desde r155 las luces usan unidades físicas | Intensidades multiplicadas por π |
| En VR el usuario aparecía dentro del modelo | La cámara XR empieza en el origen | La cámara va en un *dolly* que se sitúa donde estaba la vista orbital |

## Créditos de los modelos

- *House on Lake*: Bogdan Streletskiy, [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/) ([Sketchfab](https://sketchfab.com/3d-models/house-on-lake-150b3f1249874c049bcb9c5915cc0409)). Uso **no comercial**.
- *FREE - SkyBox Cliffside*: Paul, [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) ([Sketchfab](https://sketchfab.com/3d-models/free-skybox-cliffside-372f7f0333a84c2085708ce7c6477afd)).
- *XR Arnasagune*: versión exportada con Vectary del escenario anterior.
