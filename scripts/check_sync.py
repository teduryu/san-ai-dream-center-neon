#!/usr/bin/env python3
"""
Consistency & regression check script for san-ai-dream-center-neon.

Verifies:
1. Key dimensional constants in src/constants.js match scripts/build_glb.py.
2. Preset IDs in index.html <select> controls match src/constants.js.
3. No legacy unused Three.js r128 postprocessing CDN scripts remain in index.html.
4. The Jan 1963 belt wording and letter positions match between the viewer and the GLB.
5. docs/FIDELITY_PLAN.md ledger IDs (F-01..F-NN) are sequential, unique, and summarized.

Usage:
    python3 scripts/check_sync.py
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read_text(rel_path: str) -> str:
    path = ROOT / rel_path
    if not path.exists():
        raise FileNotFoundError(f"Missing required file: {rel_path}")
    return path.read_text(encoding="utf-8")


_JS_TOKEN_RE = re.compile(
    r"""
    '(?:\\.|[^'\\\n])*'       |  # single-quoted string
    "(?:\\.|[^"\\\n])*"       |  # double-quoted string
    `(?:\\.|[^`\\])*`          |  # template literal
    /\*[\s\S]*?\*/               |  # block comment
    //[^\n]*                          # line comment
    """,
    re.X,
)


def _strip_js_comments(src: str) -> str:
    """Strip // and /* */ comments while preserving string/template literals verbatim."""
    def _repl(m: re.Match) -> str:
        tok = m.group(0)
        if tok.startswith("//") or tok.startswith("/*"):
            return ""
        return tok
    return _JS_TOKEN_RE.sub(_repl, src)


def _extract_js_object_body(src: str, export_name: str) -> str:
    cleaned = _strip_js_comments(src)
    m = re.search(rf"export\s+const\s+{re.escape(export_name)}\s*=\s*\{{", cleaned)
    if not m:
        raise ValueError(f"Could not locate `export const {export_name}` in src/constants.js")
    pos = m.end()
    depth = 1
    n = len(cleaned)
    while pos < n and depth > 0:
        ch = cleaned[pos]
        if ch in ("'", '"', '`'):
            quote = ch
            pos += 1
            while pos < n and cleaned[pos] != quote:
                if cleaned[pos] == '\\':
                    pos += 1
                pos += 1
            pos += 1
            continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                return cleaned[m.end():pos]
        pos += 1
    raise ValueError(f"Unterminated object literal for `export const {export_name}`")


def parse_js_dim_numbers(constants_src: str) -> dict:
    body = _extract_js_object_body(constants_src, "DIM")

    dims = {}
    for m in re.finditer(r"^\s*([A-Z0-9_]+)\s*:\s*(-?\d+(?:\.\d+)?)\s*,?", body, re.M):
        dims[m.group(1)] = float(m.group(2))

    floor_match = re.search(r"FLOOR_Y\s*:\s*\[(.*?)\]", body, re.S)
    if floor_match:
        nums = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", floor_match.group(1))]
        dims["FLOOR_Y"] = nums
    for key in ("LIT_BAND_HEIGHTS", "WING_BAR_X", "WING_MIRROR_WIDTHS"):
        list_match = re.search(rf"{key}\s*:\s*\[(.*?)\]", body, re.S)
        if list_match:
            dims[key] = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", list_match.group(1))]
    return dims


def parse_js_preset_keys(constants_src: str, export_name: str) -> list:
    body = _extract_js_object_body(constants_src, export_name)
    pos = 0
    depth = 0
    keys = []
    n = len(body)
    while pos < n:
        ch = body[pos]
        if ch in ("'", '"', '`'):
            # Check for quoted top-level key before skipping string literal
            if depth == 0:
                qm = re.match(r'''(['"])([^'"\\]+)\1\s*:\s*\{''', body[pos:])
                if qm:
                    keys.append(qm.group(2))
                    pos += qm.end()
                    depth += 1
                    continue
            quote = ch
            pos += 1
            while pos < n and body[pos] != quote:
                if body[pos] == '\\':
                    pos += 1
                pos += 1
            pos += 1
            continue
        if depth == 0:
            km = re.match(r"\s*([a-zA-Z0-9_$]+)\s*:\s*\{", body[pos:])
            if km:
                keys.append(km.group(1))
                pos += km.end()
                depth += 1
                continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
        pos += 1
    return keys


def parse_html_select_values(html_src: str, select_id: str) -> list:
    pattern = rf'<select\s+id="{re.escape(select_id)}"[^>]*>(.*?)</select>'
    m = re.search(pattern, html_src, re.S)
    if not m:
        raise ValueError(f'Could not locate <select id="{select_id}"> in index.html')
    return re.findall(r'<option\s+value="([^"]+)"', m.group(1))


def check_glb_dimension_sync(dims: dict, glb_src: str) -> list:
    errors = []

    # 1. FLOOR_Y array exact match
    m_floor = re.search(r"floor_y\s*=\s*\[([^\]]+)\]", glb_src)
    if not m_floor:
        errors.append("build_glb.py: missing `floor_y = [...]` definition")
    else:
        glb_floors = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", m_floor.group(1))]
        if glb_floors != dims.get("FLOOR_Y"):
            errors.append(
                f"FLOOR_Y mismatch: constants.js={dims.get('FLOOR_Y')} vs build_glb.py={glb_floors}"
            )

    # 1b. Lit white band heights under the 2F, 3F and 4F slabs
    m_band = re.search(r"lit_band_heights\s*=\s*\[([^\]]+)\]", glb_src)
    glb_bands = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", m_band.group(1))] if m_band else None
    if glb_bands is None or glb_bands != dims.get("LIT_BAND_HEIGHTS"):
        errors.append(f"LIT_BAND_HEIGHTS mismatch: constants.js={dims.get('LIT_BAND_HEIGHTS')} vs build_glb.py={glb_bands}")

    # 1c. Bar positions and mirror widths of the wings
    for key in ("WING_BAR_X", "WING_MIRROR_WIDTHS"):
        m_list = re.search(rf"{key.lower()}\s*=\s*\[([^\]]+)\]", glb_src)
        glb_list = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", m_list.group(1))] if m_list else None
        if glb_list is None or glb_list != dims.get(key):
            errors.append(f"{key} mismatch: constants.js={dims.get(key)} vs build_glb.py={glb_list}")

    # 2. Key scalar dimensions referenced in build_glb.py
    checks = [
        ("BUILDING_HEIGHT", r"add_cylinder\(m_core,\s*\(0\.0,\s*15\.5,\s*0\.0\),\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)"),
        ("CORE_RADIUS", r"add_cylinder\(m_core,\s*\(0\.0,\s*15\.5,\s*0\.0\),\s*(\d+(?:\.\d+)?)"),
        ("CYL_RADIUS", r"ax0,\s*az0\s*=\s*(\d+(?:\.\d+)?)\s*\*\s*math\.sin"),
        ("CYL_INNER_RADIUS", r"add_cylinder\(m_concrete,\s*\(0\.0,\s*yb\s*\+\s*0\.17,\s*0\.0\),\s*(\d+(?:\.\d+)?)"),
        ("CYL_GLASS_RADIUS", r"add_cylinder\(m_glass,\s*\(0\.0,\s*[^)]+\),\s*(\d+(?:\.\d+)?)"),
        ("CYL_GLASS_RADIUS", r"add_cylinder\(m_wire_glass,\s*\(0\.0,\s*15\.57,\s*0\.0\),\s*(\d+(?:\.\d+)?)"),
        ("CURTAIN_BAYS", r"# 24 Compound T-Fin[\s\S]*?for i in range\((\d+)\):"),
        ("SLAB_THICKNESS", r"add_cylinder\(m_concrete,\s*\(0\.0,\s*yb\s*\+\s*0\.17,\s*0\.0\),\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)"),
        ("FLOOR_LINE_HEIGHT", r"add_cylinder\(m_dark,\s*\(0\.0,\s*yb\s*\+\s*0\.24,\s*0\.0\),\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)"),
        ("COLLAR_RADIUS", r"add_cylinder\(m_dark,\s*\(0\.0,\s*32\.1,\s*0\.0\),\s*(\d+(?:\.\d+)?)"),
        ("BELT_RADIUS", r"add_cylinder\(m_belt,\s*\(0\.0,\s*34\.15,\s*0\.0\),\s*(\d+(?:\.\d+)?)"),
        ("TOWER_BOTTOM", r"drum_bot,\s*drum_top\s*=\s*(\d+(?:\.\d+)?),\s*\d+(?:\.\d+)?"),
        ("TOWER_TOP", r"drum_bot,\s*drum_top\s*=\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)"),
        ("TOWER_INNER_RADIUS", r"add_cylinder\(m_neon_panel,\s*\(0\.0,\s*drum_bot\s*\+\s*drum_h\s*\*\s*0\.5,\s*0\.0\),\s*(\d+(?:\.\d+)?)"),
        ("TOWER_TUBE_RADIUS", r"add_cylinder\(m_neon_tube,\s*\(math\.sin\(a\)\s*\*\s*(\d+(?:\.\d+)?)"),
        ("TOWER_LATTICE_RADIUS", r"add_torus\(m_lattice,\s*drum_bot\s*\+\s*r\s*\*\s*row_h,\s*(\d+(?:\.\d+)?)"),
        ("TOWER_COLS", r"cols,\s*rows\s*=\s*(\d+),\s*\d+"),
        ("TOWER_ROWS", r"cols,\s*rows\s*=\s*\d+,\s*(\d+)"),
        ("DIAMOND_FACES", r"# 3-Face Curved[^\n]*\n\s*for\s+k\s+in\s+range\((\d+)\):"),
        ("DIAMOND_RADIUS", r"add_curved_three_diamond\(m_diamond,\s*a,\s*(\d+(?:\.\d+)?)"),
        ("DIAMOND_CENTER_Y", r"add_curved_three_diamond\(m_diamond,\s*a,\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)"),
        ("DIAMOND_LENGTH", r"add_curved_three_diamond\([^\n]*length=(\d+(?:\.\d+)?)"),
        ("DIAMOND_HALF_W", r"add_curved_three_diamond\([^\n]*half_w=(\d+(?:\.\d+)?)"),
        ("DIAMOND_DEPTH", r"add_curved_three_diamond\([^\n]*depth=(\d+(?:\.\d+)?)"),
        ("DIAMOND_BULB_PITCH", r"bulb_mat_idx=m_diamond_bulb,\s*bulb_pitch=(\d+(?:\.\d+)?)"),
        ("TOWER_STAR_DEPTH", r"lattice_radius,\s*star_depth\s*=\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)"),
        ("LOGO_RADIUS", r"logo_radius,\s*logo_offset\s*=\s*(\d+(?:\.\d+)?)"),
        ("LOGO_OFFSET", r"logo_radius,\s*logo_offset\s*=\s*\d+(?:\.\d+)?,\s*(-?\d+(?:\.\d+)?)"),
        ("WING_ANGLE", r"wing_ang\s*=\s*(\d+(?:\.\d+)?)"),
        ("WING_LENGTH", r"wing_length,\s*wing_height,\s*wing_base_height,\s*post_w\s*=\s*(\d+(?:\.\d+)?)"),
        ("WING_HEIGHT", r"wing_length,\s*wing_height,\s*wing_base_height,\s*post_w\s*=\s*[\d.]+,\s*(\d+(?:\.\d+)?)"),
        ("WING_HEIGHT", r"add_box\(m_rear_stone,\s*w_pt\([^)]+\),\s*\(\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?),\s*\d+(?:\.\d+)?\)"),
        ("WING_BASE_HEIGHT", r"wing_length,\s*wing_height,\s*wing_base_height,\s*post_w\s*=\s*[\d.]+,\s*[\d.]+,\s*(\d+(?:\.\d+)?)"),
        ("WING_CANOPY_TOP", r"wing_canopy_top,\s*wing_canopy_thickness\s*=\s*(\d+(?:\.\d+)?)"),
        ("WING_CANOPY_THICKNESS", r"wing_canopy_top,\s*wing_canopy_thickness\s*=\s*[\d.]+,\s*(\d+(?:\.\d+)?)"),
        ("FRONT_WALL_HEIGHT", r"front_wall_height\s*=\s*(\d+(?:\.\d+)?)"),
        ("SIDE_DOOR_START_DEG", r"side_door_start_deg,\s*side_door_end_deg\s*=\s*(\d+(?:\.\d+)?)"),
        ("SIDE_DOOR_END_DEG", r"side_door_start_deg,\s*side_door_end_deg\s*=\s*[\d.]+,\s*(\d+(?:\.\d+)?)"),
        ("REAR_WING_ROT_Y", r"r_ry\s*=\s*(\d+(?:\.\d+)?)"),
        ("REAR_WING_OFFSET_X", r"add_box\(m_rear_stone,\s*\((-?\d+(?:\.\d+)?),\s*15\.6,\s*-?\d+(?:\.\d+)?\)"),
        ("REAR_WING_OFFSET_Z", r"add_box\(m_rear_stone,\s*\(-?\d+(?:\.\d+)?,\s*15\.6,\s*(-?\d+(?:\.\d+)?)\)"),
        ("REAR_WING_WIDTH", r"add_box\(m_rear_stone,\s*\([^)]+\),\s*\((\d+(?:\.\d+)?),\s*\d+(?:\.\d+)?,\s*\d+(?:\.\d+)?\),\s*rot_y=r_ry"),
        ("REAR_WING_HEIGHT", r"add_box\(m_rear_stone,\s*\([^)]+\),\s*\(\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?),\s*\d+(?:\.\d+)?\),\s*rot_y=r_ry"),
        ("REAR_WING_DEPTH", r"add_box\(m_rear_stone,\s*\([^)]+\),\s*\(\d+(?:\.\d+)?,\s*\d+(?:\.\d+)?,\s*(\d+(?:\.\d+)?)\),\s*rot_y=r_ry"),
    ]

    verified_keys = {"FLOOR_Y", "LIT_BAND_HEIGHTS", "WING_BAR_X", "WING_MIRROR_WIDTHS"}
    verified_assertions = len(verified_keys)
    for key, regex in checks:
        m = re.search(regex, glb_src)
        if not m:
            errors.append(f"build_glb.py: could not extract {key} via pattern")
            continue
        glb_val = float(m.group(1))
        js_val = dims.get(key)
        if js_val is None:
            errors.append(f"constants.js: missing {key}")
        elif abs(glb_val - js_val) > 1e-4:
            errors.append(f"{key} mismatch: constants.js={js_val} vs build_glb.py={glb_val}")
        else:
            verified_assertions += 1
            verified_keys.add(key)

    return errors, len(verified_keys), verified_assertions


def check_belt_text(constants_src: str, glb_src: str) -> list:
    """The Jan 1963 belt wording and letter positions must match in the viewer and the GLB."""
    body = _extract_js_object_body(constants_src, "BELT_TEXT_1963")
    js_pitch = re.search(r"pitchDeg:\s*([\d.]+)", body)
    js_words = [(t, float(a)) for t, a in re.findall(r"text:\s*'([A-Z]+)',\s*startDeg:\s*(-?[\d.]+)", body)]
    glb_pitch = re.search(r"pitch_deg\s*=\s*([\d.]+)", glb_src)
    glb_list = re.search(r"words\s*=\s*\[(.*?)\]", glb_src, re.S)
    if not (js_pitch and js_words and glb_pitch and glb_list):
        return ["belt text: could not read the 1963 wording from constants.js or build_glb.py"]
    glb_words = [(t, float(a)) for t, a in re.findall(r'\("([A-Z]+)",\s*(-?[\d.]+)\)', glb_list.group(1))]
    if float(js_pitch.group(1)) != float(glb_pitch.group(1)) or js_words != glb_words:
        return [f"belt text mismatch: constants.js={js_words} vs build_glb.py={glb_words}"]
    return []


def check_html_presets(constants_src: str, html_src: str) -> list:
    errors = []
    mapping = [
        ("ctrl-time", "TIME_PRESETS"),
        ("ctrl-mode", "NEON_MODES"),
        ("ctrl-belt", "BELT_PRESETS"),
        ("ctrl-banner", "BANNER_PRESETS"),
        ("ctrl-camera", "CAMERA_PRESETS"),
    ]
    for select_id, export_name in mapping:
        js_keys = parse_js_preset_keys(constants_src, export_name)
        html_vals = parse_html_select_values(html_src, select_id)
        if js_keys != html_vals:
            errors.append(
                f"Preset mismatch for #{select_id} vs {export_name}: HTML={html_vals}, JS={js_keys}"
            )
    return errors


def check_legacy_scripts(html_src: str) -> list:
    errors = []
    legacy_patterns = [
        "examples/js/postprocessing/EffectComposer.js",
        "examples/js/postprocessing/RenderPass.js",
        "examples/js/postprocessing/ShaderPass.js",
        "examples/js/shaders/CopyShader.js",
        "examples/js/shaders/LuminosityHighPassShader.js",
        "examples/js/postprocessing/UnrealBloomPass.js",
    ]
    for pat in legacy_patterns:
        if pat in html_src:
            errors.append(f"index.html: legacy unused r128 script still loaded: {pat}")
    return errors



def check_three_esm_hygiene() -> list:
    errors = []
    for js_file in sorted((ROOT / "src").rglob("*.js")):
        txt = _strip_js_comments(js_file.read_text(encoding="utf-8"))
        rel = js_file.relative_to(ROOT)
        if "THREE." in txt and not re.search(r'''import\s+\*\s+as\s+THREE\s+from\s+['"]three['"]''', txt):
            errors.append(f"{rel}: uses THREE.* without `import * as THREE from 'three'`")
        if "sRGBEncoding" in txt or "outputEncoding" in txt:
            errors.append(f"{rel}: contains deprecated r128 encoding API (use SRGBColorSpace/outputColorSpace)")
        if "window.THREE" in txt:
            errors.append(f"{rel}: contains legacy window.THREE reference (use ES module import)")
    return errors


def check_fidelity_plan(plan_src: str) -> tuple:
    errors = []
    rows = re.findall(r"^\|\s*`(F-\d+)`\s*\|\s*\[(x| )\]\s*\|", plan_src, re.M)
    if not rows:
        errors.append("docs/FIDELITY_PLAN.md: no F-xx ledger rows found")
        return errors, 0, 0

    ids = [r[0] for r in rows]
    done = sum(1 for _, state in rows if state == "x")
    total = len(rows)

    expected = [f"F-{i:02d}" for i in range(1, total + 1)]
    if ids != expected:
        errors.append(f"docs/FIDELITY_PLAN.md: non-sequential or duplicate IDs: {ids}")

    return errors, done, total


def main() -> int:
    constants_src = read_text("src/constants.js")
    html_src = read_text("index.html")
    glb_src = read_text("scripts/build_glb.py")
    plan_src = read_text("docs/FIDELITY_PLAN.md")

    dims = parse_js_dim_numbers(constants_src)

    all_errors = []
    glb_errors, verified_unique_dims, verified_assertions = check_glb_dimension_sync(dims, glb_src)
    all_errors.extend(glb_errors)
    all_errors.extend(check_belt_text(constants_src, glb_src))
    all_errors.extend(check_html_presets(constants_src, html_src))
    all_errors.extend(check_legacy_scripts(html_src))
    all_errors.extend(check_three_esm_hygiene())
    plan_errors, done, total = check_fidelity_plan(plan_src)
    all_errors.extend(plan_errors)

    print(f"[check_sync] Dimensions verified: {verified_unique_dims}/{len(dims)} unique DIM constants ({verified_assertions} assertions)")
    print(f"[check_sync] Fidelity Plan progress: {done}/{total} completed")

    if all_errors:
        print("\n[FAIL] Consistency checks found issues:", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print("[PASS] All consistency checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
