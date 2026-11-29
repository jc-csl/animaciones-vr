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
├── shared/                     Código común: skybox y VR (vr-utils.js), botón «← Galería» (nav.js), aviso file:// (file-guard.js)
├── herramientas/generar_catalogo.py
├── herramientas/servidor.py     Servidor local (tipos MIME correctos, puerto libre)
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
