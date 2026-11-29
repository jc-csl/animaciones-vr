# Animaciones VR y visor 3D

Ejemplos interactivos para el navegador (Three.js / WebXR, compatibles con Meta Quest) y un visor 3D para los modelos `.glb` / `.stl` del repositorio.

## Estructura

```
.
├── index.html                  Galería con enlaces a todo
├── animaciones/                Cada subcarpeta es una animación completa (HTML + anexos)
│   ├── aws-elastic/            Contenedores Elastic en AWS
│   ├── bb84-qkd/               Protocolo BB84 de distribución cuántica de claves
│   ├── entrelazamiento-cuantico/  Entrelazamiento de dos qubits (+ GIF de muestra)
│   ├── esfera-bloch/           Superposición de un qubit en la esfera de Bloch
│   └── leprechaun-3d/          Escena VR con el leprechaun y skybox
├── visor/                      Visor 3D / VR genérico
│   ├── index.html
│   └── viewer.js
├── modelos/                    Todos los modelos 3D
│   ├── personajes/             Objetos centrales (se escalan a 1,5 m)
│   ├── escenarios/             Entornos a escala real
│   ├── skyboxes/               Esferas de cielo para el fondo
│   └── catalogo.json           Índice que lee el visor (generado)
├── shared/vr-utils.js          Código común: skybox, cielo procedural, ajuste para VR
├── herramientas/generar_catalogo.py
└── start-server.bat            Servidor local en http://localhost:8000
```

## Cómo verlo

**En local:** ejecuta `start-server.bat` (o `python -m http.server 8000` en esta carpeta) y abre <http://localhost:8000>.
No abras los HTML con doble clic: con `file://` el navegador bloquea la carga de los `.glb`.

**En la web / Meta Quest:** la versión publicada en GitHub Pages funciona con HTTPS, que WebXR necesita para el botón *ENTER VR*.

## Visor 3D

`visor/index.html` muestra una ventana **«Abrir modelo…»** con todos los ficheros de `modelos/`, agrupados por tipo, con tamaño, vértices, autor y licencia. Cada fichero se puede usar como:

- **Modelo:** objeto central que gira; altura ajustable o tamaño real.
- **Escenario:** entorno a escala real. El modelo se coloca solo sobre suelo firme (no sobre el agua).
- **Fondo:** skybox esférico.

Además puedes abrir un `.glb` / `.gltf` / `.stl` de tu ordenador o arrastrarlo a la ventana.
La URL guarda la combinación elegida para compartirla, por ejemplo:
`visor/index.html?model=personajes__leprechaun2&scene=escenarios__house_on_lake&sky=skyboxes__XR_Arnasa_Skybox`

En VR, el stick izquierdo te desplaza y el derecho gira en pasos de 30°.

### Añadir modelos nuevos

1. Copia el fichero a `modelos/personajes/`, `modelos/escenarios/` o `modelos/skyboxes/`.
2. Ejecuta `python herramientas/generar_catalogo.py`.
3. Haz commit de los dos cambios: el modelo y `modelos/catalogo.json`.

GitHub rechaza ficheros de más de 100 MB. Para modelos tan grandes, comprímelos (p. ej. `npx @gltf-transform/cli optimize in.glb out.glb`) o usa Git LFS.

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
