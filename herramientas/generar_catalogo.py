#!/usr/bin/env python3
"""Genera modelos/catalogo.json escaneando la carpeta modelos/.

El visor 3D (visor/index.html) lee este catálogo para mostrar la ventana de
selección de modelos. Ejecuta este script cada vez que añadas, borres o renombres
un fichero .glb / .gltf / .stl dentro de modelos/:

    python herramientas/generar_catalogo.py

Subcarpetas de modelos/ y uso por defecto en el visor:
    personajes/  -> se cargan como "modelo" (objeto central, escalado a 1.5 m)
    escenarios/  -> se cargan como "escenario" (entorno a escala real)
    skyboxes/    -> se cargan como "fondo" (esfera de cielo)
    (otras)      -> "modelo"
"""
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "modelos"
OUT = MODELS_DIR / "catalogo.json"
EXTS = {".glb", ".gltf", ".stl"}
USO = {"personajes": "modelo", "escenarios": "escenario", "skyboxes": "fondo"}
CATEGORIA = {"personajes": "Personajes / objetos", "escenarios": "Escenarios", "skyboxes": "Fondos (skybox)"}


def glb_info(path: Path) -> dict:
    """Lee la cabecera JSON de un .glb (sin cargar la geometría)."""
    with path.open("rb") as f:
        magic, _version, _length = struct.unpack("<4sII", f.read(12))
        if magic != b"glTF":
            return {}
        chunk_len, _chunk_type = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(chunk_len))
    return gltf_summary(gltf)


def gltf_summary(gltf: dict) -> dict:
    accessors = gltf.get("accessors", [])
    verts = 0
    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            idx = prim.get("attributes", {}).get("POSITION")
            if idx is not None and idx < len(accessors):
                verts += accessors[idx].get("count", 0)
    extras = gltf.get("asset", {}).get("extras", {}) or {}
    info = {
        "vertices": verts,
        "mallas": len(gltf.get("meshes", [])),
        "texturas": len(gltf.get("textures", [])),
        "animaciones": len(gltf.get("animations", [])),
        "generador": gltf.get("asset", {}).get("generator"),
    }
    for src, dst in (("title", "titulo"), ("author", "autor"), ("license", "licencia"), ("source", "fuente")):
        if extras.get(src):
            info[dst] = extras[src]
    return {k: v for k, v in info.items() if v not in (None, "")}


def stl_info(path: Path) -> dict:
    size = path.stat().st_size
    with path.open("rb") as f:
        header = f.read(84)
    if len(header) == 84:
        (tris,) = struct.unpack("<I", header[80:84])
        if 84 + tris * 50 == size:  # STL binario
            return {"vertices": tris * 3, "triangulos": tris, "mallas": 1}
    return {"mallas": 1}


def main() -> None:
    items = []
    for path in sorted(MODELS_DIR.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in EXTS:
            continue
        rel = path.relative_to(MODELS_DIR)
        carpeta = rel.parts[0] if len(rel.parts) > 1 else ""
        ext = path.suffix.lower()
        try:
            if ext == ".glb":
                meta = glb_info(path)
            elif ext == ".gltf":
                meta = gltf_summary(json.loads(path.read_text(encoding="utf-8")))
            else:
                meta = stl_info(path)
        except Exception as exc:  # fichero dañado: se lista igualmente
            meta = {"error": str(exc)}
        items.append({
            "id": rel.with_suffix("").as_posix().replace("/", "__"),
            "nombre": path.stem.replace("_", " "),
            "archivo": rel.as_posix(),  # relativo a modelos/
            "formato": ext[1:].upper(),
            "categoria": CATEGORIA.get(carpeta, carpeta or "General"),
            "uso": USO.get(carpeta, "modelo"),
            "bytes": path.stat().st_size,
            **meta,
        })
    OUT.write_text(json.dumps({"modelos": items}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(items)} ficheros -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
