# Animaciones VR y visor 3D

Animaciones interactivas para el navegador sobre física cuántica, AWS y escenas 3D/VR, y un visor 3D para los modelos `.glb` / `.stl` del repositorio. Funcionan en ordenador, en móvil y en gafas Meta Quest (WebXR).

**Web publicada:** https://jc-csl.github.io/animaciones-vr/

## Contenido

| Animación | Qué muestra |
|---|---|
| **Visor 3D / VR** (`visor/`) | Abre cualquier modelo de `modelos/` como objeto, escenario o fondo, o un archivo de tu ordenador. Compatible con VR. |
| **Leprechaun 3D** (`animaciones/leprechaun-3d/`) | Escena VR con un modelo 3D sobre un pedestal y un skybox de acantilados. |
| **Esfera de Bloch** (`animaciones/esfera-bloch/`) | Estados de un qubit: ángulos θ y φ, puertas cuánticas (X, Y, Z, H, S, T) y medición. |
| **Entrelazamiento** (`animaciones/entrelazamiento-cuantico/`) | Dos qubits entrelazados: mide uno y el otro colapsa. Pares iguales, opuestos, a 90° o sin entrelazar. Modo avanzado con test de Bell en `avanzado.html`. |
| **BB84** (`animaciones/bb84-qkd/`) | Distribución cuántica de claves paso a paso, con espía (Eve), ruido y estimación del QBER. |
| **AWS Learner Lab** (`animaciones/aws-elastic/`) | Crear una máquina Ubuntu Server en EC2 y conectarse por SSH con `labsuser.pem`, como en el AWS Academy Learner Lab. Nivel 2 de arquitectura en `arquitectura.html`. |

Algunas carpetas incluyen `original.html`, la versión anterior de esa animación, enlazada desde la galería.

## Estructura

```
.
├── index.html            Galería: punto de entrada con enlaces a todo
├── animaciones/          Una subcarpeta por animación (HTML + anexos)
├── visor/                Visor 3D / VR
├── modelos/              Modelos 3D
│   ├── personajes/       Objetos (se muestran escalados a 1,5 m)
│   ├── escenarios/       Entornos a escala real
│   ├── skyboxes/         Fondos esféricos
│   └── catalogo.json     Índice de modelos (se genera solo)
├── shared/               Código y estilos comunes
├── herramientas/         Servidor local y generador del catálogo
├── .github/workflows/    Publicación automática en GitHub Pages
└── start-server.bat      Arranca el servidor local
```

## Cómo verlas

### En la web
Abre https://jc-csl.github.io/animaciones-vr/ y elige una animación. Es la opción recomendada para **gafas VR**: el botón *ENTER VR* necesita HTTPS.

### En tu ordenador
1. Descarga o clona el repositorio.
2. Haz doble clic en **`start-server.bat`** o ejecuta `python herramientas/servidor.py`. Necesitas Python 3.
3. Se abre el navegador en `http://localhost:8000`. Si el puerto está ocupado, se usa el siguiente libre.

Opciones: `start-server.bat --red` permite entrar desde otros equipos de la red local (sin VR).

### Abriendo los HTML con doble clic
Funcionan la galería, Esfera de Bloch, Entrelazamiento, BB84 y AWS. El **visor 3D** y **Leprechaun 3D** necesitan el servidor local, porque el navegador bloquea la carga de modelos 3D desde `file://`; esas páginas lo indican con un aviso.

| Página | Doble clic | Servidor local | Web |
|---|:-:|:-:|:-:|
| Galería y animaciones cuánticas | ✅ | ✅ | ✅ |
| AWS Learner Lab | ✅ | ✅ | ✅ |
| Visor 3D, Leprechaun 3D | ⚠️ aviso | ✅ | ✅ + VR |

## Uso del visor 3D

- **📂 Abrir modelo…** muestra todos los modelos de `modelos/` agrupados por tipo. Cada uno se puede usar como **modelo**, **escenario** o **fondo**.
- También puedes abrir un `.glb`, `.gltf` o `.stl` de tu ordenador, o arrastrarlo a la ventana.
- Ratón: arrastrar = girar, rueda = zoom, botón derecho = desplazar.
- En VR: stick izquierdo = moverse, stick derecho = girar.
- La dirección de la página guarda la combinación elegida, así que se puede compartir.

### Añadir modelos
Copia el archivo dentro de `modelos/`: en `personajes/`, `escenarios/`, `skyboxes/` o una carpeta nueva, que aparecerá como otra categoría.
- **En local**, aparece al recargar la página.
- **En la web**, aparece tras `git push`: la publicación regenera el catálogo automáticamente.

GitHub no admite archivos de más de 100 MB.

## Créditos de los modelos

- *House on Lake*: Bogdan Streletskiy, [CC-BY-NC-4.0](http://creativecommons.org/licenses/by-nc/4.0/) ([Sketchfab](https://sketchfab.com/3d-models/house-on-lake-150b3f1249874c049bcb9c5915cc0409)). Uso no comercial.
- *FREE - SkyBox Cliffside*: Paul, [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) ([Sketchfab](https://sketchfab.com/3d-models/free-skybox-cliffside-372f7f0333a84c2085708ce7c6477afd)).
- *XR Arnasagune*: versión del escenario anterior exportada con Vectary.
