// Visor 3D / WebXR: abre cualquier fichero de modelos/ (GLB, GLTF, STL) como
// modelo, escenario o fondo. El listado sale de modelos/catalogo.json, que se
// regenera con:  python herramientas/generar_catalogo.py
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadSkyboxGLB, createGradientSky, updateSkyFollow, setupVRDolly, isFileProtocol, FILE_PROTOCOL_HELP } from '../shared/vr-utils.js';

const MODELS_BASE = '../modelos/';
const CATALOG_URL = MODELS_BASE + 'catalogo.json';
const DEFAULT_MODEL_HEIGHT = 1.5;
const $ = (id) => document.getElementById(id);

// ================================================================= Escena básica
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10141c);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 2000);
camera.position.set(1.5, 1.8, 4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.8, 0);
controls.maxDistance = 500;
controls.update();
const dolly = setupVRDolly(renderer, scene, camera, controls);

scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(4, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
scene.add(sun);

// Suelo simple (cuando no hay escenario)
const simpleGround = new THREE.Group();
{
    const disc = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.9 }));
    disc.rotation.x = -Math.PI / 2;
    disc.receiveShadow = true;
    const grid = new THREE.GridHelper(24, 24, 0x4c5a74, 0x384256);
    grid.position.y = 0.002;
    simpleGround.add(disc, grid);
}
scene.add(simpleGround);

// El modelo siempre está en el origen apoyado en y = 0; el escenario se desplaza
// para que su "punto de aparición" coincida con el origen (suelo de VR en y = 0).
const modelRoot = new THREE.Group();
const scenarioRoot = new THREE.Group();
scene.add(modelRoot, scenarioRoot);
let sky = null;
let mixer = null;

// ================================================================= Catálogo
let catalog = [];
const SPECIAL_SKIES = [
    { id: 'gradient', nombre: 'Cielo degradado (procedural)' },
    { id: 'dark', nombre: 'Color oscuro liso' },
];
const byId = (id) => catalog.find((c) => c.id === id);
const isGLTF = (c) => c && /^(GLB|GLTF)$/.test(c.formato);
const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
const fmt = (n) => Math.round(n).toLocaleString('es-ES');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function toEntry(c) {
    return c && { id: c.id, name: c.titulo || c.nombre, url: MODELS_BASE + c.archivo, kind: c.formato.toLowerCase(), credit: credit(c) };
}
function credit(c) {
    if (!c || !(c.autor || c.licencia)) return '';
    const autor = (c.autor || '').replace(/\s*\(https?:[^)]*\)/, '');
    const lic = (c.licencia || '').replace(/\s*\(https?:[^)]*\)/, '');
    return `"${c.titulo || c.nombre}"${autor ? ' de ' + autor : ''}${lic ? ' — ' + lic : ''}`;
}

// ================================================================= Estado
const params = new URLSearchParams(location.search);
const state = {
    model: params.get('model') ?? 'personajes__leprechaun2',
    scene: params.get('scene') ?? '',
    sky: params.get('sky') ?? 'skyboxes__XR_Arnasa_Skybox',
    height: parseFloat(params.get('height')) || DEFAULT_MODEL_HEIGHT,
    real: params.get('real') === '1',
    rotate: params.get('rotate') !== '0',
    wire: false,
};
let localModel = null; // fichero abierto desde el ordenador

function syncURL() {
    const p = new URLSearchParams();
    p.set('model', localModel ? '' : state.model);
    p.set('scene', state.scene);
    p.set('sky', state.sky);
    if (state.height !== DEFAULT_MODEL_HEIGHT) p.set('height', state.height);
    if (state.real) p.set('real', '1');
    history.replaceState(null, '', '?' + p.toString());
}

function fillSelects() {
    const opt = (id, label) => `<option value="${esc(id)}">${esc(label)}</option>`;
    const groups = {};
    for (const c of catalog) (groups[c.categoria] ||= []).push(c);
    const grouped = (filter) => Object.entries(groups)
        .map(([g, list]) => {
            const items = list.filter(filter);
            return items.length ? `<optgroup label="${esc(g)}">${items.map((c) => opt(c.id, `${c.nombre} · ${mb(c.bytes)}`)).join('')}</optgroup>` : '';
        }).join('');
    $('sel-model').innerHTML = opt('', '— Ninguno —') + (localModel ? opt('__local', '📁 ' + localModel.name) : '') + grouped(() => true);
    $('sel-scene').innerHTML = opt('', '— Ninguno (suelo simple) —') + grouped(isGLTF);
    $('sel-sky').innerHTML = SPECIAL_SKIES.map((s) => opt(s.id, s.nombre)).join('') + grouped((c) => isGLTF(c) && c.uso === 'fondo');
    $('sel-model').value = localModel ? '__local' : state.model;
    $('sel-scene').value = state.scene;
    $('sel-sky').value = state.sky;
}

// ================================================================= Carga con progreso
const loadingItems = new Map();
function setProgress(key, label, frac) {
    if (frac === null) loadingItems.delete(key); else loadingItems.set(key, { label, frac });
    const items = [...loadingItems.values()];
    $('loading').style.display = items.length ? 'block' : 'none';
    if (items.length) {
        $('loading-text').textContent = 'Cargando ' + items.map((i) => i.label).join(' + ') + '…';
        $('loading-bar').style.width = (100 * items.reduce((a, i) => a + i.frac, 0) / items.length).toFixed(0) + '%';
    }
}

function loadAsset(entry, key) {
    setProgress(key, entry.name, 0);
    const onProgress = (e) => { if (e.total) setProgress(key, entry.name, e.loaded / e.total); };
    return new Promise((resolve, reject) => {
        const done = (obj) => { setProgress(key, entry.name, null); resolve(obj); };
        const fail = (err) => { setProgress(key, entry.name, null); reject(err); };
        if (entry.kind === 'stl') new STLLoader().load(entry.url, done, onProgress, fail);
        else new GLTFLoader().load(entry.url, done, onProgress, fail);
    });
}

function disposeTree(root) {
    root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of mats) {
            for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
            m.dispose();
        }
    });
}
function clearGroup(g) { for (const c of [...g.children]) { g.remove(c); disposeTree(c); } }

function showWarn(html, el = 'warn') { $(el).style.display = 'block'; $(el).innerHTML = '⚠️ ' + html; }
function showError(what, err) {
    console.error(what, err);
    showWarn(`No se pudo cargar <b>${esc(what)}</b>.<br>` + (isFileProtocol() ? FILE_PROTOCOL_HELP : esc(err?.message || err || '')));
}

function countGeometry(root) {
    let verts = 0, tris = 0, meshes = 0;
    root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        meshes++;
        const g = o.geometry;
        verts += g.attributes.position.count;
        tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    });
    return { verts, tris, meshes };
}

// ================================================================= Modelo
let modelToken = 0, modelInfo = null, modelObject = null;

async function setModel(entry) {
    const token = ++modelToken;
    clearGroup(modelRoot);
    modelRoot.rotation.set(0, 0, 0);
    modelObject = null; modelInfo = null; mixer = null;
    updateStats();
    if (!entry) { frameCamera(); return; }
    try {
        const res = await loadAsset(entry, 'model');
        if (token !== modelToken) return; // se eligió otro modelo mientras cargaba
        let obj;
        if (res.isBufferGeometry) {
            if (!res.attributes.normal) res.computeVertexNormals();
            obj = new THREE.Mesh(res, new THREE.MeshStandardMaterial({ color: 0x5aa06e, roughness: 0.55, metalness: 0.1, vertexColors: !!res.hasColors }));
            obj.rotation.x = -Math.PI / 2; // los STL suelen venir con Z hacia arriba
        } else {
            obj = res.scene;
            if (res.animations?.length) {
                mixer = new THREE.AnimationMixer(obj);
                res.animations.forEach((clip) => mixer.clipAction(clip).play());
            }
        }
        obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        modelObject = new THREE.Group();
        modelObject.add(obj);
        modelRoot.add(modelObject);
        modelInfo = { ...countGeometry(obj), name: entry.name, credit: entry.credit, anims: res.animations?.length || 0 };
        applyScale();
        applyWireframe();
        frameCamera();
    } catch (err) {
        if (token === modelToken) showError(entry.name, err);
    }
}

// Escala el modelo (a la altura elegida o a tamaño real) y lo apoya centrado en el origen.
function applyScale() {
    if (!modelObject) return;
    modelObject.scale.setScalar(1);
    modelObject.position.set(0, 0, 0);
    modelObject.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(modelObject);
    const size = box.getSize(new THREE.Vector3());
    const s = state.real || size.y <= 0 ? 1 : state.height / size.y;
    const c = box.getCenter(new THREE.Vector3());
    modelObject.scale.setScalar(s);
    modelObject.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    modelInfo.dims = size.multiplyScalar(s);
    updateStats();
}

function applyWireframe() {
    modelRoot.traverse((o) => {
        if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.wireframe = state.wire; });
    });
}

// ================================================================= Escenario
let scenarioToken = 0, scenarioInfo = null;

async function setScenario(entry) {
    const token = ++scenarioToken;
    clearGroup(scenarioRoot);
    scenarioRoot.position.set(0, 0, 0);
    scenarioInfo = null;
    simpleGround.visible = !entry;
    updateStats();
    if (!entry) { frameCamera(); return; }
    try {
        const gltf = await loadAsset(entry, 'scene');
        if (token !== scenarioToken) return;
        const obj = gltf.scene;
        obj.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
        scenarioRoot.add(obj);
        scenarioRoot.updateMatrixWorld(true);
        scenarioRoot.position.copy(findSpawnPoint(obj)).negate();
        scenarioRoot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(scenarioRoot);
        scenarioInfo = { ...countGeometry(obj), name: entry.name, dims: box.getSize(new THREE.Vector3()), credit: entry.credit };
        updateStats();
        frameCamera();
    } catch (err) {
        if (token === scenarioToken) { showError(entry.name, err); simpleGround.visible = true; }
    }
}

// Busca un punto de suelo firme (no agua, superficie casi horizontal) lo más cerca
// posible del centro del escenario, lanzando rayos verticales en espiral.
function findSpawnPoint(root) {
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const ext = box.getSize(new THREE.Vector3());
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const origin = new THREE.Vector3();
    const n = new THREE.Vector3();
    const maxR = Math.max(ext.x, ext.z) / 2;
    const step = Math.max(maxR / 60, 0.25);
    for (let r = 0; r <= maxR; r += step) {
        const samples = r === 0 ? 1 : Math.max(8, Math.round((2 * Math.PI * r) / step));
        for (let i = 0; i < samples; i++) {
            const a = (i / samples) * Math.PI * 2;
            ray.set(origin.set(center.x + Math.cos(a) * r, box.max.y + 5, center.z + Math.sin(a) * r), down);
            const hit = ray.intersectObject(root, true)[0];
            if (!hit) continue;
            if (/water|agua|sea|lake|ocean|mar\b/i.test(hit.object.name + ' ' + (hit.object.material?.name || ''))) continue;
            if (hit.face) {
                n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
                if (Math.abs(n.y) < 0.85) continue; // demasiado inclinado
            }
            return hit.point.clone();
        }
    }
    return new THREE.Vector3(center.x, box.min.y, center.z);
}

// ================================================================= Fondo
let skyToken = 0, skyCredit = '';
async function setSky(id) {
    const token = ++skyToken;
    if (sky) { scene.remove(sky); disposeTree(sky); sky = null; }
    skyCredit = '';
    updateStats();
    if (id === 'dark') return;
    const c = byId(id);
    if (!c || !isGLTF(c)) { sky = createGradientSky(); scene.add(sky); return; }
    const entry = toEntry(c);
    setProgress('sky', entry.name, 0);
    try {
        const s = await loadSkyboxGLB(entry.url);
        if (token !== skyToken) { disposeTree(s); return; }
        sky = s;
        skyCredit = entry.credit;
        scene.add(sky);
    } catch (err) {
        if (token !== skyToken) return;
        console.warn('Fondo no disponible, se usa el procedural', err);
        sky = createGradientSky();
        scene.add(sky);
    } finally {
        setProgress('sky', entry.name, null);
        updateStats();
    }
}

// ================================================================= Cámara
function frameCamera() {
    if (renderer.xr.isPresenting) return;
    const h = modelInfo?.dims ? Math.max(modelInfo.dims.y, 0.2) : 1.7;
    const w = modelInfo?.dims ? Math.max(modelInfo.dims.x, modelInfo.dims.z) : 1;
    if (modelObject) {
        const dist = Math.max(Math.max(h, w) * 1.9, 2.5);
        controls.target.set(0, h * 0.5, 0);
        camera.position.set(dist * 0.35, h * 0.6 + Math.min(dist * 0.15, 1), dist);
    } else if (scenarioInfo) {
        const dist = Math.max(scenarioInfo.dims.x, scenarioInfo.dims.z) * 0.7;
        controls.target.set(0, 1, 0);
        camera.position.set(dist * 0.5, dist * 0.45, dist);
    } else {
        controls.target.set(0, 0.8, 0);
        camera.position.set(1.5, 1.8, 4);
    }
    controls.update();
    const r = Math.max(h, w) * 1.5 + 2;
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: Math.max(30, r * 4) });
    sun.position.set(0.5, 1, 0.6).multiplyScalar(Math.max(10, r * 1.5));
    sun.shadow.camera.updateProjectionMatrix();
}

// ================================================================= Estadísticas
function updateStats() {
    const lines = [];
    if (modelInfo) {
        lines.push(`<b>Modelo:</b> ${esc(modelInfo.name)}`);
        lines.push(`${fmt(modelInfo.verts)} vértices · ${fmt(modelInfo.tris)} triángulos · ${modelInfo.meshes} mallas` + (modelInfo.anims ? ` · ${modelInfo.anims} animaciones` : ''));
        if (modelInfo.dims) lines.push(`Tamaño: ${modelInfo.dims.x.toFixed(2)} × ${modelInfo.dims.y.toFixed(2)} × ${modelInfo.dims.z.toFixed(2)} m`);
    }
    if (scenarioInfo) {
        lines.push(`<b>Escenario:</b> ${esc(scenarioInfo.name)}`);
        lines.push(`${fmt(scenarioInfo.verts)} vértices · ${scenarioInfo.meshes} mallas · ${scenarioInfo.dims.x.toFixed(0)} × ${scenarioInfo.dims.z.toFixed(0)} m`);
    }
    $('stats').innerHTML = lines.join('<br>');
    const credits = [modelInfo?.credit, scenarioInfo?.credit, skyCredit].filter(Boolean);
    $('credits').innerHTML = credits.length ? 'Créditos: ' + credits.map(esc).join('<br>') : '';
}

// ================================================================= Ventana de selección
function renderCatalog() {
    const q = $('search').value.trim().toLowerCase();
    const list = catalog.filter((c) => !q || [c.nombre, c.archivo, c.titulo, c.autor, c.categoria].join(' ').toLowerCase().includes(q));
    if (!list.length) { $('catalog').innerHTML = `<p class="empty">${catalog.length ? 'Ningún modelo coincide con la búsqueda.' : 'No hay modelos en el catálogo.'}</p>`; return; }
    const groups = {};
    for (const c of list) (groups[c.categoria] ||= []).push(c);
    $('catalog').innerHTML = Object.entries(groups).map(([g, items]) => `
        <section class="group"><h3>${esc(g)} (${items.length})</h3><div class="cards">
        ${items.map((c) => {
            const current = [state.model, state.scene, state.sky].includes(c.id);
            const btn = (role, label) => `<button data-id="${esc(c.id)}" data-role="${role}" class="${c.uso === role ? 'primary' : ''}">${label}</button>`;
            return `<div class="card${current ? ' current' : ''}">
                <div class="name">${esc(c.titulo || c.nombre)}</div>
                <div class="file">modelos/${esc(c.archivo)}</div>
                <div class="meta">
                    <span class="badge">${esc(c.formato)}</span><span class="badge">${mb(c.bytes)}</span>
                    ${c.vertices ? `<span class="badge">${fmt(c.vertices)} vért.</span>` : ''}
                    ${c.animaciones ? `<span class="badge">${c.animaciones} anim.</span>` : ''}
                    ${c.autor ? `<br>Autor: ${esc(c.autor.replace(/\s*\(https?:[^)]*\)/, ''))}` : ''}
                    ${c.licencia ? `<br>Licencia: ${esc(c.licencia.replace(/\s*\(https?:[^)]*\)/, ''))}` : ''}
                </div>
                <div class="actions">
                    ${btn('modelo', 'Ver como modelo')}
                    ${isGLTF(c) ? btn('escenario', 'Como escenario') : ''}
                    ${isGLTF(c) && c.uso === 'fondo' ? btn('fondo', 'Como fondo') : ''}
                </div>
            </div>`;
        }).join('')}
        </div></section>`).join('');
}

function useCatalogItem(id, role) {
    const c = byId(id);
    if (!c) return;
    if (role === 'escenario') {
        state.scene = id;
        // Si el modelo actual es el mismo escenario, quitarlo para no duplicarlo
        if (state.model === id) { state.model = ''; setModel(null); }
        setScenario(toEntry(c));
    } else if (role === 'fondo') {
        state.sky = id;
        setSky(id);
    } else {
        localModel = null;
        state.model = id;
        if (state.scene === id) { state.scene = ''; setScenario(null); }
        setModel(toEntry(c));
    }
    fillSelects();
    syncURL();
    $('browser').close();
}

$('catalog').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (b) useCatalogItem(b.dataset.id, b.dataset.role);
});
$('search').addEventListener('input', renderCatalog);
$('btn-browse').addEventListener('click', openBrowser);
$('btn-close').addEventListener('click', () => $('browser').close());
$('browser').addEventListener('click', (e) => { if (e.target === $('browser')) $('browser').close(); }); // clic fuera
function openBrowser() { renderCatalog(); $('browser').showModal(); $('search').focus(); }

// ================================================================= Ficheros locales
function openLocalFile(file) {
    if (!/\.(glb|gltf|stl)$/i.test(file.name)) { showWarn('Formato no soportado: ' + esc(file.name)); return; }
    if (localModel) URL.revokeObjectURL(localModel.url);
    localModel = { id: '__local', name: file.name, url: URL.createObjectURL(file), kind: file.name.split('.').pop().toLowerCase() };
    state.model = '';
    fillSelects();
    syncURL();
    setModel(localModel);
    if ($('browser').open) $('browser').close();
}
$('file-local').addEventListener('change', (e) => { if (e.target.files[0]) openLocalFile(e.target.files[0]); e.target.value = ''; });

let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove('dragging');
    if (e.dataTransfer.files[0]) openLocalFile(e.dataTransfer.files[0]);
});

// ================================================================= Controles del panel
$('sel-model').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '__local') return setModel(localModel);
    localModel = null;
    state.model = v;
    fillSelects(); syncURL();
    setModel(toEntry(byId(v)));
});
$('sel-scene').addEventListener('change', (e) => { state.scene = e.target.value; syncURL(); setScenario(toEntry(byId(state.scene))); });
$('sel-sky').addEventListener('change', (e) => { state.sky = e.target.value; syncURL(); setSky(state.sky); });
$('rng-height').addEventListener('input', (e) => {
    state.height = parseFloat(e.target.value);
    $('val-height').textContent = state.height.toFixed(1);
    if (state.real) { state.real = false; $('chk-real').checked = false; }
    applyScale();
});
$('rng-height').addEventListener('change', () => { syncURL(); frameCamera(); });
$('chk-real').addEventListener('change', (e) => { state.real = e.target.checked; applyScale(); frameCamera(); syncURL(); });
$('chk-rotate').addEventListener('change', (e) => { state.rotate = e.target.checked; });
$('chk-wire').addEventListener('change', (e) => { state.wire = e.target.checked; applyWireframe(); });
$('btn-reset').addEventListener('click', () => { modelRoot.rotation.set(0, 0, 0); frameCamera(); });
$('btn-panel').addEventListener('click', () => $('panel').classList.add('collapsed'));
$('toggle').addEventListener('click', () => $('panel').classList.remove('collapsed'));

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ================================================================= Locomoción VR
// Stick izquierdo: desplazarse en la dirección de la mirada. Stick derecho: giro de 30°.
let snapReady = true;
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
function updateXRLocomotion(dt) {
    const session = renderer.xr.getSession();
    if (!session) return;
    for (const src of session.inputSources) {
        const gp = src.gamepad;
        if (!gp || gp.axes.length < 4) continue;
        const x = gp.axes[2], y = gp.axes[3];
        if (src.handedness === 'left' && (Math.abs(x) > 0.15 || Math.abs(y) > 0.15)) {
            renderer.xr.getCamera().getWorldDirection(fwd);
            fwd.y = 0;
            fwd.normalize();
            right.crossVectors(fwd, THREE.Object3D.DEFAULT_UP);
            dolly.position.addScaledVector(fwd, -y * 2 * dt).addScaledVector(right, x * 2 * dt);
        }
        if (src.handedness === 'right') {
            if (Math.abs(x) > 0.7 && snapReady) { dolly.rotation.y -= Math.sign(x) * Math.PI / 6; snapReady = false; }
            if (Math.abs(x) < 0.3) snapReady = true;
        }
    }
}

// ================================================================= Bucle de render
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    if (state.rotate && modelObject) modelRoot.rotation.y += dt * 0.4;
    if (mixer) mixer.update(dt);
    if (renderer.xr.isPresenting) updateXRLocomotion(dt); else controls.update();
    updateSkyFollow(sky, renderer.xr.isPresenting ? renderer.xr.getCamera() : camera);
    renderer.render(scene, camera);
});

// ================================================================= Inicio
async function start() {
    $('rng-height').value = state.height;
    $('val-height').textContent = state.height.toFixed(1);
    $('chk-real').checked = state.real;
    $('chk-rotate').checked = state.rotate;
    if (isFileProtocol()) {
        showWarn(FILE_PROTOCOL_HELP + '<br>Mientras tanto puedes usar <b>Archivo del ordenador…</b> en la ventana «Abrir modelo».');
        showWarn(FILE_PROTOCOL_HELP, 'dlg-warn');
    }
    try {
        const res = await fetch(CATALOG_URL, { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
        catalog = (await res.json()).modelos || [];
    } catch (err) {
        console.error('No se pudo leer el catálogo', err);
        if (!isFileProtocol()) showWarn('No se pudo leer <code>modelos/catalogo.json</code>. Ejecuta <code>python herramientas/generar_catalogo.py</code>.', 'dlg-warn');
    }
    if (state.model && !byId(state.model)) state.model = '';
    if (state.scene && !byId(state.scene)) state.scene = '';
    if (!SPECIAL_SKIES.some((s) => s.id === state.sky) && !byId(state.sky)) state.sky = 'gradient';
    fillSelects();
    syncURL();
    setSky(state.sky);
    setScenario(toEntry(byId(state.scene)));
    setModel(toEntry(byId(state.model)));
    // Primera visita sin parámetros: abrir directamente la ventana de selección
    if (!params.has('model') || isFileProtocol()) openBrowser();
}
start();
