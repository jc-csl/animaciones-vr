// Utilidades compartidas para los visores 3D / VR del repositorio.
// Requiere un import map que defina "three" y "three/addons/".
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Carga un skybox en formato GLB (esfera texturizada, p. ej. XR_Arnasa_Skybox.glb).
 * El GLB de Sketchfab usa KHR_materials_pbrSpecularGlossiness, que Three.js ya no
 * soporta (r148+), así que convertimos su material a MeshBasicMaterial (sin luces)
 * usando la textura difusa/emisiva. El cielo se dibuja siempre detrás de todo y
 * sigue a la cámara, de modo que nunca se "atraviesa" ni lo tapa la niebla.
 */
export function loadSkyboxGLB(url, manager) {
    return new Promise((resolve, reject) => {
        const loader = new GLTFLoader(manager);
        // Declarar la extensión como "conocida" evita el aviso; el material se convierte abajo.
        loader.register(() => ({ name: 'KHR_materials_pbrSpecularGlossiness' }));
        loader.load(url, (gltf) => {
            const sky = gltf.scene;
            sky.traverse((o) => {
                if (!o.isMesh) return;
                const old = o.material;
                const map = old.map || old.emissiveMap || null;
                if (map) map.colorSpace = THREE.SRGBColorSpace;
                o.material = new THREE.MeshBasicMaterial({
                    map,
                    color: map ? 0xffffff : 0x87b5e0,
                    // DoubleSide: la esfera de Sketchfab tiene las caras orientadas hacia dentro
                    side: THREE.DoubleSide,
                    fog: false,
                    depthWrite: false,
                    depthTest: false,
                });
                o.renderOrder = -1000;
                o.frustumCulled = false;
                old.dispose();
            });
            // Normalizar a un radio fijo (cabe en el far de cualquier cámara >= 1000)
            const box = new THREE.Box3().setFromObject(sky);
            const radius = box.getSize(new THREE.Vector3()).length() / (2 * Math.sqrt(3));
            sky.scale.setScalar(400 / radius);
            const wrapper = new THREE.Group();
            wrapper.name = 'skybox';
            wrapper.add(sky);
            wrapper.userData.followCamera = true;
            resolve(wrapper);
        }, undefined, reject);
    });
}

/** Cielo procedural (degradado) que no depende de ningún fichero externo. */
export function createGradientSky(top = 0x0b1d3a, horizon = 0x6f8fb5, bottom = 0x1a1a22) {
    const geo = new THREE.SphereGeometry(400, 48, 24);
    const mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: {
            top: { value: new THREE.Color(top) },
            horizon: { value: new THREE.Color(horizon) },
            bottom: { value: new THREE.Color(bottom) },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vPos;
            void main(){ float h = vPos.y; vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.6)) : mix(horizon, bottom, pow(-h, 0.4));
            gl_FragColor = vec4(c, 1.0); }`,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.name = 'skybox';
    sky.renderOrder = -1000;
    sky.frustumCulled = false;
    sky.userData.followCamera = true;
    return sky;
}

/** Mantiene el cielo centrado en la cámara (llamar en cada frame). */
export function updateSkyFollow(sky, camera) {
    if (sky && sky.userData.followCamera) camera.getWorldPosition(sky.position);
}

/**
 * Prepara la cámara para WebXR: la mete en un "dolly" (grupo) y, al entrar en VR,
 * coloca al usuario de pie donde estaba la cámara orbital, mirando al objetivo.
 * Así no aparece "dentro" del modelo. Al salir de VR se restaura la vista.
 */
export function setupVRDolly(renderer, scene, camera, controls) {
    const dolly = new THREE.Group();
    dolly.name = 'vr-dolly';
    scene.add(dolly);
    dolly.add(camera);
    let saved = null;
    renderer.xr.addEventListener('sessionstart', () => {
        saved = { pos: camera.position.clone(), quat: camera.quaternion.clone(), target: controls ? controls.target.clone() : new THREE.Vector3() };
        const t = saved.target;
        dolly.position.set(saved.pos.x, 0, saved.pos.z);
        dolly.rotation.set(0, Math.atan2(saved.pos.x - t.x, saved.pos.z - t.z), 0);
        if (controls) controls.enabled = false;
    });
    renderer.xr.addEventListener('sessionend', () => {
        dolly.position.set(0, 0, 0);
        dolly.rotation.set(0, 0, 0);
        if (saved) { camera.position.copy(saved.pos); camera.quaternion.copy(saved.quat); }
        if (controls) { controls.enabled = true; controls.update(); }
    });
    return dolly;
}

/** true si la página se abrió con doble clic (file://), donde fetch() de .glb falla. */
export function isFileProtocol() {
    return window.location.protocol === 'file:';
}

export const FILE_PROTOCOL_HELP =
    'Los navegadores bloquean la carga de modelos .glb abriendo el HTML con doble clic (file://).<br>' +
    'Ejecuta <code>start-server.bat</code> (o <code>python -m http.server 8000</code>) en la carpeta del repositorio ' +
    'y abre <code>http://localhost:8000</code>, o usa la versión publicada en GitHub Pages.';
