/*
 * BlochKit — utilidades compartidas para las animaciones cuánticas.
 *
 * Es un script CLÁSICO (no módulo) para que las páginas funcionen también abriéndolas
 * con doble clic (file://). Expone window.BlochKit con:
 *   - Álgebra de qubits: números complejos, estados, puertas, vector de Bloch.
 *   - Formato exacto/aproximado de amplitudes y fases en LaTeX (KaTeX).
 *   - BlochKit.three(THREE): esfera de Bloch 3D con Three.js (r150+).
 *
 * CONVENIO (Nielsen & Chuang):
 *   |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩  →  r = (sinθ cosφ, sinθ sinφ, cosθ)
 *   |0⟩ = +z, |1⟩ = −z, |+⟩ = +x, |−⟩ = −x, |+i⟩ = +y, |−i⟩ = −y.
 *   Los ejes físicos (x, y, z) forman un sistema DEXTRÓGIRO. En Three.js se colocan como
 *   física (x, y, z) → three (y, z, x): permutación cíclica (determinante +1), con lo que
 *   la vista por defecto es la de los libros: x hacia el observador, y a la derecha, z arriba.
 */
(function (global) {
    'use strict';
    const EPS = 1e-9;

    // ───────────────────────── Números complejos
    const C = (re, im = 0) => ({ re, im });
    const add = (a, b) => C(a.re + b.re, a.im + b.im);
    const sub = (a, b) => C(a.re - b.re, a.im - b.im);
    const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
    const conj = (a) => C(a.re, -a.im);
    const scale = (a, s) => C(a.re * s, a.im * s);
    const abs2 = (a) => a.re * a.re + a.im * a.im;
    const abs = (a) => Math.sqrt(abs2(a));
    const expi = (t) => C(Math.cos(t), Math.sin(t));
    const arg = (a) => Math.atan2(a.im, a.re);
    const I = C(0, 1);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const mod2pi = (t) => ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

    // ───────────────────────── Un qubit: estado = [α, β]
    function stateFromAngles(theta, phi) {
        return [C(Math.cos(theta / 2)), scale(expi(phi), Math.sin(theta / 2))];
    }
    function normalize(s) {
        const n = Math.sqrt(s.reduce((acc, c) => acc + abs2(c), 0));
        return s.map((c) => scale(c, 1 / n));
    }
    /** Elimina la fase global para que α sea real y ≥ 0 (o β, si α = 0). */
    function canonical(s) {
        const k = abs(s[0]) > 1e-12 ? 0 : 1;
        const ph = conj(scale(s[k], 1 / abs(s[k])));
        return s.map((c) => mul(c, ph));
    }
    /** Vector de Bloch de un estado puro. */
    function blochFromState([a, b]) {
        const ab = mul(conj(a), b);
        return [2 * ab.re, 2 * ab.im, abs2(a) - abs2(b)];
    }
    /** Vector de Bloch a partir de una matriz densidad 2×2 [[ρ00, ρ01], [ρ10, ρ11]]. */
    function blochFromRho(rho) {
        return [2 * rho[0][1].re, -2 * rho[0][1].im, rho[0][0].re - rho[1][1].re];
    }
    function anglesFromBloch([x, y, z]) {
        const r = Math.hypot(x, y, z);
        if (r < EPS) return { theta: 0, phi: 0, r: 0 };
        const theta = Math.acos(clamp(z / r, -1, 1));
        const phi = Math.hypot(x, y) < 1e-9 ? 0 : mod2pi(Math.atan2(y, x));
        return { theta, phi, r };
    }
    function applyGate(M, [a, b]) {
        return [add(mul(M[0][0], a), mul(M[0][1], b)), add(mul(M[1][0], a), mul(M[1][1], b))];
    }
    /** Rota el vector v un ángulo ang alrededor del eje unitario n (regla de la mano derecha). */
    function rotateVec(v, n, ang) {
        const c = Math.cos(ang), s = Math.sin(ang);
        const dot = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
        const cr = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
        return [0, 1, 2].map((i) => v[i] * c + cr[i] * s + n[i] * dot * (1 - c));
    }
    const h = Math.SQRT1_2;
    // Cada puerta: matriz y rotación equivalente en la esfera (eje físico, ángulo).
    const GATES = {
        X: { M: [[C(0), C(1)], [C(1), C(0)]], axis: [1, 0, 0], angle: Math.PI, info: 'Rotación de 180° alrededor de x (NOT cuántico)' },
        Y: { M: [[C(0), C(0, -1)], [C(0, 1), C(0)]], axis: [0, 1, 0], angle: Math.PI, info: 'Rotación de 180° alrededor de y' },
        Z: { M: [[C(1), C(0)], [C(0), C(-1)]], axis: [0, 0, 1], angle: Math.PI, info: 'Rotación de 180° alrededor de z (cambia la fase)' },
        H: { M: [[C(h), C(h)], [C(h), C(-h)]], axis: [h, 0, h], angle: Math.PI, info: 'Hadamard: 180° alrededor del eje (x+z)/√2. |0⟩ ↔ |+⟩' },
        S: { M: [[C(1), C(0)], [C(0), C(0, 1)]], axis: [0, 0, 1], angle: Math.PI / 2, info: 'Fase S: 90° alrededor de z' },
        Sdg: { M: [[C(1), C(0)], [C(0), C(0, -1)]], axis: [0, 0, 1], angle: -Math.PI / 2, info: 'S†: −90° alrededor de z' },
        T: { M: [[C(1), C(0)], [C(0), expi(Math.PI / 4)]], axis: [0, 0, 1], angle: Math.PI / 4, info: 'Fase T: 45° alrededor de z' },
        Tdg: { M: [[C(1), C(0)], [C(0), expi(-Math.PI / 4)]], axis: [0, 0, 1], angle: -Math.PI / 4, info: 'T†: −45° alrededor de z' },
    };
    /** Proyectores de medida a lo largo de la dirección (θ, φ): |n+⟩ y |n−⟩ (ortogonales). */
    function measurementBasis(theta, phi) {
        const plus = stateFromAngles(theta, phi);
        const minus = [C(Math.sin(theta / 2)), scale(expi(phi), -Math.cos(theta / 2))];
        return [plus, minus];
    }

    // ───────────────────────── Formato LaTeX (exacto solo si es exacto)
    const EXACT_AMPS = [
        [0, '0'], [1, '1'], [0.5, '\\tfrac{1}{2}'], [Math.SQRT1_2, '\\tfrac{1}{\\sqrt{2}}'],
        [Math.sqrt(3) / 2, '\\tfrac{\\sqrt{3}}{2}'],
        [Math.cos(Math.PI / 8), '\\cos\\tfrac{\\pi}{8}'], [Math.sin(Math.PI / 8), '\\sin\\tfrac{\\pi}{8}'],
    ];
    const EXACT_TOL = 1e-6;
    function fmtAmp(v) {
        for (const [val, tex] of EXACT_AMPS) if (Math.abs(v - val) < EXACT_TOL) return { tex, exact: true };
        return { tex: v.toFixed(3), exact: false };
    }
    /** Fase en múltiplos de π/12 (15°) si es exacta; si no, valor decimal en radianes. */
    function fmtPhase(phi) {
        phi = mod2pi(phi);
        const k = Math.round(phi / (Math.PI / 12));
        if (Math.abs(phi - k * Math.PI / 12) < EXACT_TOL) {
            const g = gcd(k, 12), num = k / g, den = 12 / g;
            if (num === 0) return { tex: '0', exact: true };
            const n = num === 1 ? '' : String(num);
            return { tex: den === 1 ? `${n}\\pi` : `\\tfrac{${n}\\pi}{${den}}`, exact: true };
        }
        return { tex: phi.toFixed(3), exact: false };
    }
    function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a) || 1; }

    /** LaTeX de |ψ⟩ = α|0⟩ + β|1⟩ (fase global eliminada). Usa ≈ si algún número es aproximado. */
    function stateTeX(s, name = '\\psi') {
        const [a, b] = canonical(s);
        const ra = abs(a), rb = abs(b);
        const parts = [];
        let exact = true;
        if (ra > 1e-9) {
            const f = fmtAmp(ra); exact = exact && f.exact;
            parts.push(`${f.tex === '1' ? '' : f.tex}|0\\rangle`);
        }
        if (rb > 1e-9) {
            const f = fmtAmp(rb); exact = exact && f.exact;
            const amp = f.tex === '1' ? '' : f.tex;
            const ph = mod2pi(arg(b));
            const near = (t) => Math.abs(ph - t) < EXACT_TOL || Math.abs(ph - t - 2 * Math.PI) < EXACT_TOL;
            let term;
            if (near(0)) term = `+ ${amp}|1\\rangle`;
            else if (near(Math.PI)) term = `- ${amp}|1\\rangle`;
            else if (near(Math.PI / 2)) term = `+ i${amp ? '\\,' + amp : ''}|1\\rangle`;
            else if (near(3 * Math.PI / 2)) term = `- i${amp ? '\\,' + amp : ''}|1\\rangle`;
            else {
                const p = fmtPhase(ph); exact = exact && p.exact;
                term = `+ e^{i${p.exact ? '' : '\\,'}${p.tex}}\\,${amp}|1\\rangle`;
            }
            if (!parts.length) term = term.replace(/^\+ /, '').replace(/^- /, '-');
            parts.push(term);
        }
        return `|${name}\\rangle ${exact ? '=' : '\\approx'} ${parts.join(' ')}`;
    }

    // ───────────────────────── 3D con Three.js
    function three(THREE) {
        const toThree = (v) => new THREE.Vector3(v[1], v[2], v[0]);
        const fromThree = (p) => [p.z, p.x, p.y];

        function makeLabel(text, { color = '#ffffff', size = 0.17, glow = null, weight = 600 } = {}) {
            const fontPx = 96;
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const font = `${weight} ${fontPx}px "Cambria Math", "STIX Two Math", "Segoe UI", system-ui, serif`;
            ctx.font = font;
            const w = Math.ceil(ctx.measureText(text).width) + 40;
            canvas.width = w; canvas.height = 140;
            ctx.font = font;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
            ctx.fillStyle = color;
            ctx.fillText(text, w / 2, 72);
            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
            sprite.scale.set(size * w / 140, size, 1);
            sprite.renderOrder = 10;
            return sprite;
        }

        function circle(plane, color, opacity, dashed) {
            const pts = [];
            for (let i = 0; i <= 128; i++) {
                const t = (i / 128) * Math.PI * 2;
                const v = plane === 'xy' ? [Math.cos(t), Math.sin(t), 0] : plane === 'xz' ? [Math.cos(t), 0, Math.sin(t)] : [0, Math.cos(t), Math.sin(t)];
                pts.push(toThree(v));
            }
            const geo = new THREE.BufferGeometry().setFromPoints(pts);
            const mat = dashed
                ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.05, gapSize: 0.04, depthWrite: false })
                : new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
            const line = new THREE.Line(geo, mat);
            if (dashed) line.computeLineDistances();
            return line;
        }

        function segment(a, b, color, opacity = 1, dashed = false) {
            const geo = new THREE.BufferGeometry().setFromPoints([toThree(a), toThree(b)]);
            const mat = dashed
                ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.04, gapSize: 0.03, depthWrite: false })
                : new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
            const l = new THREE.Line(geo, mat);
            if (dashed) l.computeLineDistances();
            return l;
        }

        /** Flecha 3D (cilindro + cono) desde el origen. */
        function makeArrow(color, radius = 0.022) {
            const g = new THREE.Group();
            const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.1 });
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 20), mat);
            const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 3, 0.14, 24), mat);
            g.add(shaft, head);
            const up = new THREE.Vector3(0, 1, 0);
            g.userData.set = (v) => {
                const dir = toThree(v);
                const len = dir.length();
                g.visible = len > 0.02;
                if (!g.visible) return;
                const headLen = Math.min(0.14, len * 0.5);
                shaft.scale.set(1, Math.max(len - headLen, 0.001), 1);
                shaft.position.set(0, (len - headLen) / 2, 0);
                head.scale.set(1, headLen / 0.14, 1);
                head.position.set(0, len - headLen / 2, 0);
                g.quaternion.setFromUnitVectors(up, dir.normalize());
            };
            g.userData.material = mat;
            return g;
        }

        /**
         * Crea una esfera de Bloch. Devuelve un objeto con:
         *   group, setVector(r[3]), setMeasureAxis(n[3]|null), clearTrail(), setTrail(bool),
         *   showAngles(bool), mesh (para raycasting).
         */
        function createBlochSphere(opts = {}) {
            const o = Object.assign({ tint: 0x6aa8ff, vectorColor: 0xffd43b, stateLabels: true, axisLabels: true, angles: true, labelScale: 1 }, opts);
            const g = new THREE.Group();
            const geo = new THREE.SphereGeometry(1, 64, 32);
            // Cáscara translúcida: cara trasera y delantera por separado, sin escribir profundidad
            // (evita las franjas de ordenación de la versión anterior).
            const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: o.tint, transparent: true, opacity: 0.05, side: THREE.BackSide, depthWrite: false, roughness: 0.6 }));
            const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: o.tint, transparent: true, opacity: 0.1, side: THREE.FrontSide, depthWrite: false, roughness: 0.3 }));
            back.renderOrder = 1; front.renderOrder = 3;
            g.add(back, front);

            g.add(circle('xy', 0xc9d6ea, 0.55, false)); // ecuador
            g.add(circle('xz', 0x9fb0c8, 0.28, true));
            g.add(circle('yz', 0x9fb0c8, 0.28, true));

            const AX = { x: 0xff6b6b, y: 0x51cf66, z: 0x4dabf7 };
            g.add(segment([-1.25, 0, 0], [1.25, 0, 0], AX.x, 0.85));
            g.add(segment([0, -1.25, 0], [0, 1.25, 0], AX.y, 0.85));
            g.add(segment([0, 0, -1.25], [0, 0, 1.25], AX.z, 0.85));
            const ls = o.labelScale;
            if (o.axisLabels) {
                const ax = (t, col, p) => { const s = makeLabel(t, { color: col, size: 0.15 * ls, weight: 700 }); s.position.copy(toThree(p)); g.add(s); };
                ax('x', '#ff8787', [1.5, 0, 0]);
                ax('y', '#69db7c', [0, 1.5, 0]);
                ax('z', '#74c0fc', [0, 0, 1.52]);
            }
            if (o.stateLabels) {
                const st = (t, p, glow) => { const s = makeLabel(t, { size: 0.16 * ls, glow }); s.position.copy(toThree(p)); g.add(s); };
                st('|0⟩', [0.0, 0.0, 1.2], '#4dabf7');
                st('|1⟩', [0.0, 0.0, -1.2], '#ff6b6b');
                st('|+⟩', [1.2, 0, 0.1], null);
                st('|−⟩', [-1.2, 0, 0.1], null);
                st('|+i⟩', [0, 1.24, 0.1], null);
                st('|−i⟩', [0, -1.24, 0.1], null);
            }

            const arrow = makeArrow(o.vectorColor);
            g.add(arrow);
            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 16),
                new THREE.MeshStandardMaterial({ color: o.vectorColor, emissive: o.vectorColor, emissiveIntensity: 0.8 }));
            g.add(tip);
            // Marcador del centro (estado completamente mezclado, |r| = 0)
            const center = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 16),
                new THREE.MeshStandardMaterial({ color: o.vectorColor, emissive: o.vectorColor, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }));
            g.add(center);

            // Guías para leer θ y φ: proyección sobre el ecuador y arcos
            const guideMat = new THREE.LineDashedMaterial({ color: 0xffe066, transparent: true, opacity: 0.55, dashSize: 0.035, gapSize: 0.03, depthWrite: false });
            const guides = new THREE.Group();
            const drop = new THREE.Line(new THREE.BufferGeometry(), guideMat);
            const foot = new THREE.Line(new THREE.BufferGeometry(), guideMat);
            const thetaArc = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.8 }));
            const phiArc = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0.85 }));
            guides.add(drop, foot, thetaArc, phiArc);
            g.add(guides);

            // Eje de medida (opcional)
            const measure = new THREE.Group();
            g.add(measure);

            // Trayectoria (p. ej. al aplicar puertas)
            const trailPts = [];
            const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.45 }));
            g.add(trail);
            let trailOn = false;

            let current = [0, 0, 1];
            let showAngles = o.angles;
            function setVector(r) {
                current = r.slice();
                const len = Math.hypot(r[0], r[1], r[2]);
                arrow.userData.set(r);
                tip.visible = len > 0.02;
                tip.position.copy(toThree(r));
                center.visible = len < 0.02;
                guides.visible = showAngles && len > 0.02;
                if (guides.visible) {
                    const { theta, phi } = anglesFromBloch(r);
                    const fp = [r[0], r[1], 0];
                    const setPts = (line, pts) => { line.geometry.dispose(); line.geometry = new THREE.BufferGeometry().setFromPoints(pts.map(toThree)); if (line.material.isLineDashedMaterial) line.computeLineDistances(); };
                    setPts(drop, [r, fp]);
                    setPts(foot, [[0, 0, 0], fp]);
                    const ta = [], pa = [];
                    const rr = 0.32;
                    for (let i = 0; i <= 32; i++) {
                        const t = theta * i / 32;
                        ta.push([rr * Math.sin(t) * Math.cos(phi), rr * Math.sin(t) * Math.sin(phi), rr * Math.cos(t)]);
                        const p = phi * i / 32;
                        pa.push([0.24 * Math.cos(p), 0.24 * Math.sin(p), 0]);
                    }
                    setPts(thetaArc, ta);
                    setPts(phiArc, pa);
                    phiArc.visible = Math.sin(theta) > 1e-3 && phi > 1e-3;
                }
                if (trailOn) {
                    trailPts.push(toThree(r.map((c) => c / Math.max(len, 1e-6) * Math.min(len, 1))));
                    if (trailPts.length > 600) trailPts.shift();
                    trail.geometry.dispose();
                    trail.geometry = new THREE.BufferGeometry().setFromPoints(trailPts);
                }
            }
            function setMeasureAxis(n, color = 0xf783ac) {
                measure.clear();
                if (!n) return;
                measure.add(segment(n.map((c) => -1.12 * c), n.map((c) => 1.12 * c), color, 0.95, true));
                const cap = (sgn, label) => {
                    const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshBasicMaterial({ color }));
                    m.position.copy(toThree(n.map((c) => sgn * 1.12 * c)));
                    measure.add(m);
                    const s = makeLabel(label, { color: '#faa2c1', size: 0.13 * ls, weight: 700 });
                    s.position.copy(toThree(n.map((c) => sgn * 1.3 * c)));
                    measure.add(s);
                };
                cap(1, '+'); cap(-1, '−');
            }
            function clearTrail() { trailPts.length = 0; trail.geometry.dispose(); trail.geometry = new THREE.BufferGeometry(); }
            setVector(current);
            return {
                group: g, mesh: front, setVector, setMeasureAxis, clearTrail,
                setTrail(on) { trailOn = on; if (!on) clearTrail(); },
                setShowAngles(on) { showAngles = on; setVector(current); },
                getVector: () => current.slice(),
                arrowMaterial: arrow.userData.material, center,
            };
        }

        return { toThree, fromThree, makeLabel, createBlochSphere, makeArrow, segment };
    }

    global.BlochKit = {
        C, add, sub, mul, conj, scale, abs2, abs, expi, arg, I, clamp, mod2pi,
        stateFromAngles, normalize, canonical, blochFromState, blochFromRho, anglesFromBloch,
        applyGate, rotateVec, GATES, measurementBasis, fmtAmp, fmtPhase, stateTeX, three,
        prefersReducedMotion: () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
})(window);
