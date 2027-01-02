#!/usr/bin/env python3
"""
Self-contained binary glTF 2.0 (.glb) generator for the 1963 San-ai Dream Center
& Mitsubishi Electric Roof Neon Tower (Ginza 4-chome, Tokyo).

Supports UV output, embedded procedural PNG textures (F-32), full geometry sync
with the Web Three.js viewer (PR #6–Phase 4), and --lod standard|high (F-33).

Real-world scale: 1 unit = 1.0 meter (Y-up, ground y = 0, neon tower crown 48.0 m, lightning mast 50.6 m).
Usage:
    python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963.glb --lod standard
    python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963_high.glb --lod high
"""

import argparse
import io
import json
import math
import os
import struct
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def project_to_cylinder(lx, ly, lz, base_angle, base_radius, center_y):
    theta = base_angle + lx / base_radius
    r = base_radius + lz
    return (math.sin(theta) * r, center_y + ly, math.cos(theta) * r)


def offset_path(path, dist):
    """Parallel of an open path in plan at the given distance, with mitred corners."""
    def normal(p, q):
        ln = math.hypot(q[0] - p[0], q[1] - p[1])
        return (-(q[1] - p[1]) / ln, (q[0] - p[0]) / ln)

    out = []
    for i, p in enumerate(path):
        n0 = normal(path[i - 1], p) if i > 0 else normal(p, path[i + 1])
        n1 = normal(p, path[i + 1]) if i < len(path) - 1 else n0
        k = dist / (1.0 + n0[0] * n1[0] + n0[1] * n1[1])
        out.append((p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k))
    return out


def smooth_polyline(pts, steps=3):
    """Catmull-Rom subdivision so that script strokes stay round."""
    if len(pts) < 3:
        return list(pts)
    p = [np.asarray(q, dtype=np.float64) for q in pts]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for s in range(steps):
            t = s / steps
            out.append(tuple(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t
                                    + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t
                                    + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3)))
    out.append(tuple(pts[-1]))
    return out


def _load_font(size: int):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/Library/Fonts/Arial Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/segoeuib.ttf",
    ):
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                pass
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def _img_to_png_bytes(img: Image.Image) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


# =============================================================================
# F-32: Procedural Embedded PNG Texture Generators (PIL)
# =============================================================================

def make_belt_png() -> bytes:
    w, h = 4096, 192
    img = Image.new("RGBA", (w, h), (247, 244, 232, 255))
    draw = ImageDraw.Draw(img)
    # Top & bottom brushed metal border bands
    draw.rectangle([0, 0, w, 14], fill=(176, 180, 186, 255))
    draw.rectangle([0, h - 14, w, h], fill=(176, 180, 186, 255))
    # 36 subtle acrylic panel joint seams
    for i in range(36):
        x = int((i / 36.0) * w)
        draw.line([(x, 14), (x, h - 14)], fill=(190, 186, 174, 255), width=2)
    # Jan 1963 wording (same layout as BELT_TEXT_1963 in src/constants.js): condensed capitals, then blank panels
    pitch_deg = 7.4
    words = [("MITSUBISHI", -144.6), ("ELECTRIC", -63.0), ("MFG", 4.0), ("CO", 33.0)]
    px_per_deg = w / 360.0
    font = _load_font(168)
    e_box = draw.textbbox((0, 0), "E", font=font)
    cap_h = e_box[3] - e_box[1]
    scale_x = (px_per_deg * 5.5) / draw.textlength("E", font=font)
    scale_y = (h * 0.63) / cap_h
    for text, start_deg in words:
        for i, ch in enumerate(text):
            box = draw.textbbox((0, 0), ch, font=font)
            glyph = Image.new("L", (box[2] - box[0], box[3] - box[1]), 0)
            ImageDraw.Draw(glyph).text((-box[0], -box[1]), ch, fill=255, font=font)
            gw, gh = max(1, round(glyph.width * scale_x)), max(1, round(glyph.height * scale_y))
            glyph = glyph.resize((gw, gh), Image.LANCZOS)
            # The GLB cylinder's texture seam (u = 0) sits at azimuth 0
            cx = ((start_deg + i * pitch_deg) % 360.0) * px_per_deg
            for wrap in (-w, 0, w):
                img.paste((24, 28, 36, 255), (round(cx - gw / 2) + wrap, round((h - gh) / 2)), glyph)
    return _img_to_png_bytes(img)


def make_luminous_ceiling_png() -> bytes:
    """One pleat of the radial fan ceiling: dark fold at both sides, bright crest in the middle."""
    w, h = 64, 64
    x = np.linspace(0.0, 1.0, w)
    fold = np.interp(x, [0.0, 0.16, 0.42, 0.62, 0.86, 1.0], [0.55, 0.84, 1.0, 1.0, 0.81, 0.55])
    fall = np.linspace(1.0, 0.86, h)[:, None]
    v = fold[None, :] * fall
    rgb = np.stack([v * 255, v * 250, v * 238], axis=-1).clip(0, 255).astype(np.uint8)
    return _img_to_png_bytes(Image.fromarray(rgb, "RGB"))


# Script strokes shared by the roof logo and the lit band between 3F and 4F
SAN_AI_STROKES = [
    [(-0.98, 0.56), (-1.10, 0.76), (-1.38, 0.80), (-1.58, 0.62), (-1.54, 0.36), (-1.26, 0.10),
     (-1.08, -0.18), (-1.14, -0.48), (-1.44, -0.66), (-1.88, -0.64), (-2.38, -0.46)],
    [(-0.58, 0.14), (-0.76, 0.18), (-0.92, 0.02), (-0.94, -0.22), (-0.80, -0.34),
     (-0.62, -0.20), (-0.52, 0.12), (-0.58, -0.28), (-0.44, -0.32)],
    [(-0.36, 0.14), (-0.42, -0.32), (-0.38, -0.02), (-0.20, 0.16), (-0.08, 0.06),
     (-0.14, -0.32), (0.02, -0.28)],
    [(0.14, -0.05), (0.36, -0.02)],
    [(0.86, 0.14), (0.68, 0.18), (0.52, 0.02), (0.50, -0.22), (0.64, -0.34),
     (0.82, -0.20), (0.92, 0.12), (0.86, -0.28), (1.02, -0.30)],
    [(1.22, 0.16), (1.14, -0.26), (1.26, -0.32), (1.40, -0.22)],
]

# Simplified strokes of the two band characters in a 100 x 100 box (drawn, so no CJK font is needed)
BAND_KANJI = {
    "三": [[(22, 20), (78, 20)], [(28, 50), (72, 50)], [(14, 84), (86, 84)]],
    "愛": [
        [(78, 6), (26, 15)], [(28, 22), (34, 34)], [(49, 20), (52, 32)], [(74, 18), (64, 34)],
        [(12, 52), (12, 40), (90, 40), (84, 52)],
        [(26, 50), (20, 62)], [(37, 48), (40, 65), (63, 65), (66, 57)], [(49, 46), (56, 54)], [(74, 50), (84, 61)],
        [(42, 68), (18, 86)], [(38, 75), (69, 75), (48, 90), (18, 98)], [(36, 78), (58, 90), (88, 98)],
    ],
}


def make_san_ai_band_png() -> bytes:
    """Lit band between 3F and 4F over the full circle; the image centre faces the front."""
    w, h = 2048, 96
    img = Image.new("RGB", (w, h), (255, 250, 240))
    draw = ImageDraw.Draw(img)
    ink = (23, 19, 15)

    def px(deg):
        return w * (0.5 + deg / 360.0)

    size = 62
    for ch, deg in (("三", -6.2), ("愛", 6.4)):
        ox, oy = px(deg) - size / 2, (h - size) / 2
        for pts in BAND_KANJI[ch]:
            draw.line([(ox + x * size / 100.0, oy + y * size / 100.0) for x, y in pts], fill=ink, width=5, joint="curve")
    sc = 26.0
    for deg in (-72.0, 72.0):
        x0, y0 = px(deg) + 0.4 * sc, h * 0.53
        for pts in SAN_AI_STROKES:
            draw.line([(x0 + lx * sc, y0 - ly * sc) for lx, ly in smooth_polyline(pts)], fill=ink, width=4, joint="curve")
        draw.ellipse([x0 + 1.28 * sc - 3, y0 - 0.44 * sc - 3, x0 + 1.28 * sc + 3, y0 - 0.44 * sc + 3], fill=ink)
    return _img_to_png_bytes(img)


def make_ashlar_stone_png() -> bytes:
    size = 512
    img = Image.new("RGBA", (size, size), (153, 146, 135, 255))
    draw = ImageDraw.Draw(img)
    rows, cols = 16, 8
    rh, cw = size // rows, size // cols
    for r in range(rows):
        off = (r % 2) * (cw // 2)
        for c in range(-1, cols + 1):
            delta = int(math.sin((r * 37 + c * 19) * 0.71) * 11)
            col = (150 + delta, 144 + delta, 134 + delta, 255)
            x0, y0 = c * cw + off, r * rh
            draw.rectangle([x0 + 1, y0 + 1, x0 + cw - 1, y0 + rh - 1], fill=col, outline=(104, 98, 90, 255))
    return _img_to_png_bytes(img)


def make_wired_glass_png() -> bytes:
    size = 256
    img = Image.new("RGBA", (size, size), (186, 214, 224, 96))
    draw = ImageDraw.Draw(img)
    step = 16
    for x in range(-size, size * 2, step):
        draw.line([(x, 0), (x + size, size)], fill=(70, 82, 92, 165), width=1)
        draw.line([(x, size), (x + size, 0)], fill=(70, 82, 92, 165), width=1)
    return _img_to_png_bytes(img)


def make_ricoh_clock_png() -> bytes:
    size = 512
    img = Image.new("RGBA", (size, size), (154, 148, 138, 255))
    draw = ImageDraw.Draw(img)
    # Subtle stone joints behind the direct-mounted letters
    for y in range(0, size, 64):
        draw.line([(0, y), (size, y)], fill=(120, 114, 106, 255), width=2)
    letters = ["•", "R", "I", "C", "O", "H", "•", "W", "A", "T", "C", "H"]
    font = _load_font(44)
    cx, cy, rad = 256, 256, 186
    for i, ch in enumerate(letters):
        a = (i / 12.0) * math.pi * 2.0 - math.pi * 0.5
        px = cx + math.cos(a) * rad
        py = cy + math.sin(a) * rad
        bbox = draw.textbbox((0, 0), ch, font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.text((px - tw / 2 - bbox[0], py - th / 2 - bbox[1]), ch, fill=(24, 28, 36, 255), font=font)
    return _img_to_png_bytes(img)


# =============================================================================
# glTF 2.0 (.glb) Builder with TEXCOORD_0 & Embedded PNG Textures
# =============================================================================

class GlbBuilder:
    def __init__(self):
        self.materials = []
        self.buckets = {}
        self.textures_data = []  # list of (name, png_bytes, wrap_s, wrap_t)

    def add_png_texture(self, name: str, png_bytes: bytes, wrap_s: int = 10497, wrap_t: int = 10497) -> int:
        idx = len(self.textures_data)
        self.textures_data.append((name, png_bytes, wrap_s, wrap_t))
        return idx

    def add_material(self, name, base_color, metallic=0.1, roughness=0.6,
                     emissive=None, alpha_mode="OPAQUE", double_sided=False,
                     base_color_tex=None, emissive_tex=None):
        pbr = {
            "baseColorFactor": list(base_color),
            "metallicFactor": float(metallic),
            "roughnessFactor": float(roughness),
        }
        if base_color_tex is not None:
            pbr["baseColorTexture"] = {"index": int(base_color_tex)}
        mat = {
            "name": name,
            "pbrMetallicRoughness": pbr,
            "doubleSided": bool(double_sided),
        }
        if emissive is not None:
            mat["emissiveFactor"] = list(emissive)
        if emissive_tex is not None:
            mat["emissiveTexture"] = {"index": int(emissive_tex)}
        if alpha_mode != "OPAQUE":
            mat["alphaMode"] = alpha_mode
        idx = len(self.materials)
        self.materials.append(mat)
        self.buckets[idx] = []
        return idx

    def add_mesh(self, mat_idx, positions, normals, indices, uvs=None):
        pos = np.asarray(positions, dtype=np.float32)
        nrm = np.asarray(normals, dtype=np.float32)
        ind = np.asarray(indices, dtype=np.uint32)
        if uvs is None:
            uv = np.zeros((len(pos), 2), dtype=np.float32)
        else:
            uv = np.asarray(uvs, dtype=np.float32)
        self.buckets[mat_idx].append((pos, nrm, uv, ind))

    def add_box(self, mat_idx, center, size, rot_y=0.0, rot_z=0.0, uv_scale=(1.0, 1.0)):
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        faces = [
            ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
            ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
            ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
            ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
            ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
            ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
        ]
        face_uvs = [(0.0, uv_scale[1]), (uv_scale[0], uv_scale[1]), (uv_scale[0], 0.0), (0.0, 0.0)]
        pos_list, nrm_list, uv_list, idx_list = [], [], [], []
        cz, sz = math.cos(rot_z), math.sin(rot_z)
        cy, sy = math.cos(rot_y), math.sin(rot_y)

        def xform(v, is_dir=False):
            x1 = v[0] * cz - v[1] * sz
            y1 = v[0] * sz + v[1] * cz
            z1 = v[2]
            x2 = x1 * cy + z1 * sy
            y2 = y1
            z2 = -x1 * sy + z1 * cy
            if is_dir:
                return (x2, y2, z2)
            return (x2 + center[0], y2 + center[1], z2 + center[2])

        base = 0
        for n, verts in faces:
            rn = xform(n, is_dir=True)
            for v, uv in zip(verts, face_uvs):
                pos_list.append(xform(v, is_dir=False))
                nrm_list.append(rn)
                uv_list.append(uv)
            idx_list.extend([base, base + 1, base + 2, base, base + 2, base + 3])
            base += 4
        self.add_mesh(mat_idx, pos_list, nrm_list, idx_list, uv_list)

    def add_star_cell(self, mat_idx, angle, plane_radius, center_y, width, height, tip_depth,
                      fin_width=0.05, fin_depth=0.09):
        """Eight fins rising from a lattice cell's corners and edge midpoints to one outward tip."""
        sa, ca = math.sin(angle), math.cos(angle)
        ex, ey, ez = np.array([ca, 0.0, -sa]), np.array([0.0, 1.0, 0.0]), np.array([sa, 0.0, ca])
        origin = ez * plane_radius + ey * center_y
        tip = origin + ez * tip_depth
        hx, hy = width * 0.5, height * 0.5
        pos, nrm, idx = [], [], []
        for fx, fy in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy), (0.0, -hy), (0.0, hy), (-hx, 0.0), (hx, 0.0)):
            foot = origin + ex * fx + ey * fy
            along = tip - foot
            along = along / np.linalg.norm(along)
            side = np.cross(ez, along)
            side = side / np.linalg.norm(side)
            out = np.cross(along, side)
            # Four long faces; the hidden end caps are left out
            for n, t, hn, ht in ((side, out, fin_width, fin_depth), (-side, -out, fin_width, fin_depth),
                                 (out, -side, fin_depth, fin_width), (-out, side, fin_depth, fin_width)):
                n_off, t_off = n * hn * 0.5, t * ht * 0.5
                b = len(pos)
                pos.extend([foot + n_off - t_off, tip + n_off - t_off, tip + n_off + t_off, foot + n_off + t_off])
                nrm.extend([n] * 4)
                # along x t points along n when t follows n in the (along, side, out) frame
                if float(np.dot(np.cross(along, t), n)) > 0.0:
                    idx.extend([b, b + 1, b + 2, b, b + 2, b + 3])
                else:
                    idx.extend([b, b + 2, b + 1, b, b + 3, b + 2])
        self.add_mesh(mat_idx, pos, nrm, idx)

    def add_bulb(self, mat_idx, center, angle, radius):
        """Low six-sided dome: one round light point of the Three-Diamond faces."""
        sa, ca = math.sin(angle), math.cos(angle)
        ex, ey, ez = np.array([ca, 0.0, -sa]), np.array([0.0, 1.0, 0.0]), np.array([sa, 0.0, ca])
        c = np.asarray(center)
        ring = [ex * math.cos(t) + ey * math.sin(t) for t in (k * math.pi / 3.0 for k in range(6))]
        pos = [c + ez * radius * 0.8] + [c + d * radius for d in ring]
        nrm = [ez] + ring
        idx = []
        for k in range(6):
            idx.extend([0, 1 + k, 1 + (k + 1) % 6])
        self.add_mesh(mat_idx, pos, nrm, idx)

    def add_cylinder(self, mat_idx, center, radius, height, segs=36, open_ended=False,
                     theta_start=0.0, theta_length=math.pi * 2.0, uv_repeat=(1.0, 1.0)):
        cx, cy, cz = center
        y0, y1 = cy - height * 0.5, cy + height * 0.5
        pos, nrm, uvs, idx = [], [], [], []

        for i in range(segs + 1):
            frac = i / segs
            a = theta_start + frac * theta_length
            sa, ca = math.sin(a), math.cos(a)
            u = frac * uv_repeat[0]
            pos.append((cx + sa * radius, y0, cz + ca * radius))
            nrm.append((sa, 0.0, ca))
            uvs.append((u, uv_repeat[1]))
            pos.append((cx + sa * radius, y1, cz + ca * radius))
            nrm.append((sa, 0.0, ca))
            uvs.append((u, 0.0))

        for i in range(segs):
            b = i * 2
            idx.extend([b, b + 2, b + 3, b, b + 3, b + 1])

        if not open_ended:
            top_center = len(pos)
            pos.append((cx, y1, cz))
            nrm.append((0.0, 1.0, 0.0))
            uvs.append((0.5, 0.5))
            for i in range(segs + 1):
                a = theta_start + (i / segs) * theta_length
                pos.append((cx + math.sin(a) * radius, y1, cz + math.cos(a) * radius))
                nrm.append((0.0, 1.0, 0.0))
                uvs.append((0.5 + math.sin(a) * 0.5, 0.5 + math.cos(a) * 0.5))
            for i in range(segs):
                idx.extend([top_center, top_center + 1 + i, top_center + 2 + i])

            bot_center = len(pos)
            pos.append((cx, y0, cz))
            nrm.append((0.0, -1.0, 0.0))
            uvs.append((0.5, 0.5))
            for i in range(segs + 1):
                a = theta_start + (i / segs) * theta_length
                pos.append((cx + math.sin(a) * radius, y0, cz + math.cos(a) * radius))
                nrm.append((0.0, -1.0, 0.0))
                uvs.append((0.5 + math.sin(a) * 0.5, 0.5 + math.cos(a) * 0.5))
            for i in range(segs):
                idx.extend([bot_center, bot_center + 2 + i, bot_center + 1 + i])

        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_ring_disk(self, mat_idx, y, r_inner, r_outer, segs=48):
        pos, nrm, uvs, idx = [], [], [], []
        for i in range(segs + 1):
            a = (i / segs) * math.pi * 2.0
            sa, ca = math.sin(a), math.cos(a)
            pos.append((sa * r_inner, y, ca * r_inner))
            nrm.append((0.0, -1.0, 0.0))
            uvs.append((0.5 + (sa * r_inner) / (r_outer * 2.0), 0.5 + (ca * r_inner) / (r_outer * 2.0)))
            pos.append((sa * r_outer, y, ca * r_outer))
            nrm.append((0.0, -1.0, 0.0))
            uvs.append((0.5 + sa * 0.5, 0.5 + ca * 0.5))
        for i in range(segs):
            b = i * 2
            idx.extend([b, b + 3, b + 1, b, b + 2, b + 3])
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_fan_disk(self, mat_idx, y, r0, r1, pleats=72, skip=None):
        """Flat ceiling ring seen from below; u counts radial pleats. skip = (start, sweep, r_in, r_out) leaves a stair well open."""
        segs = pleats * 2
        radii = [r0, r1]
        if skip:
            radii = [r0] + [r for r in skip[2:4] if r0 < r < r1] + [r1]
        pos, nrm, uvs, idx = [], [], [], []
        for ra, rb in zip(radii[:-1], radii[1:]):
            in_well = bool(skip) and ra >= skip[2] and rb <= skip[3]
            for i in range(segs):
                a0, a1 = (i / segs) * math.pi * 2.0, ((i + 1) / segs) * math.pi * 2.0
                if in_well:
                    d = ((a0 + a1) * 0.5 - skip[0] + math.pi) % (math.pi * 2.0) - math.pi
                    if -0.04 <= d <= skip[1] + 0.04:
                        continue
                base = len(pos)
                for r, a in ((ra, a0), (rb, a0), (ra, a1), (rb, a1)):
                    pos.append((math.sin(a) * r, y, math.cos(a) * r))
                    nrm.append((0.0, -1.0, 0.0))
                    uvs.append((a / (math.pi * 2.0) * pleats, 1.0 - (r - r0) / (r1 - r0)))
                idx.extend([base, base + 3, base + 1, base, base + 2, base + 3])
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_torus(self, mat_idx, y, major_r, tube_r, major_segs=48, tube_segs=8):
        pos, nrm, uvs, idx = [], [], [], []
        for i in range(major_segs + 1):
            fu = i / major_segs
            u = fu * math.pi * 2.0
            su, cu = math.sin(u), math.cos(u)
            for j in range(tube_segs + 1):
                fv = j / tube_segs
                v = fv * math.pi * 2.0
                sv, cv = math.sin(v), math.cos(v)
                r = major_r + tube_r * cv
                pos.append((su * r, y + tube_r * sv, cu * r))
                nrm.append((su * cv, sv, cu * cv))
                uvs.append((fu, fv))
        stride = tube_segs + 1
        for i in range(major_segs):
            for j in range(tube_segs):
                a = i * stride + j
                b = (i + 1) * stride + j
                idx.extend([a, b, b + 1, a, b + 1, a + 1])
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_vertical_torus(self, mat_idx, center, major_r, tube_r, rot_y=0.0, major_segs=36, tube_segs=8):
        """Upright torus lying in local XY plane (facing +Z), rotated by rot_y around Y."""
        cx, cy_pos, cz = center
        cr, sr = math.cos(rot_y), math.sin(rot_y)
        pos, nrm, uvs, idx = [], [], [], []
        for i in range(major_segs + 1):
            u = (i / major_segs) * math.pi * 2.0
            cu, su = math.cos(u), math.sin(u)
            for j in range(tube_segs + 1):
                v = (j / tube_segs) * math.pi * 2.0
                cv, sv = math.cos(v), math.sin(v)
                lx = (major_r + tube_r * cv) * cu
                ly = (major_r + tube_r * cv) * su
                lz = tube_r * sv
                nx = cv * cu
                ny = cv * su
                nz = sv
                wx = cx + lx * cr + lz * sr
                wy = cy_pos + ly
                wz = cz - lx * sr + lz * cr
                wnx = nx * cr + nz * sr
                wny = ny
                wnz = -nx * sr + nz * cr
                pos.append((wx, wy, wz))
                nrm.append((wnx, wny, wnz))
                uvs.append((i / major_segs, j / tube_segs))
        stride = tube_segs + 1
        for i in range(major_segs):
            for j in range(tube_segs):
                a = i * stride + j
                b = (i + 1) * stride + j
                idx.extend([a, b, b + 1, a, b + 1, a + 1])
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_tube_polyline(self, mat_idx, points_3d, radius=0.044, radial_segs=6):
        raw_pts = [np.asarray(p, dtype=np.float32) for p in points_3d]
        # Deduplicate consecutive coincident points
        dedup = []
        for pt in raw_pts:
            if not dedup or float(np.linalg.norm(pt - dedup[-1])) > 1e-6:
                dedup.append(pt)
        if len(dedup) < 2:
            return
        # Split polyline at sharp bends (> 100 deg) so Bishop-frame tubes never self-invert
        cos_thresh = math.cos(math.radians(100.0))
        chunks = []
        cur = [dedup[0]]
        for k in range(1, len(dedup) - 1):
            v_prev = dedup[k] - dedup[k - 1]
            v_next = dedup[k + 1] - dedup[k]
            n_prev = float(np.linalg.norm(v_prev))
            n_next = float(np.linalg.norm(v_next))
            cur.append(dedup[k])
            if n_prev > 1e-6 and n_next > 1e-6:
                if float(np.dot(v_prev / n_prev, v_next / n_next)) < cos_thresh:
                    chunks.append(cur)
                    cur = [dedup[k]]
        cur.append(dedup[-1])
        chunks.append(cur)
        for chunk in chunks:
            self._add_tube_polyline_chunk(mat_idx, chunk, radius=radius, radial_segs=radial_segs)

    def _add_tube_polyline_chunk(self, mat_idx, pts, radius=0.044, radial_segs=6):
        if len(pts) < 2:
            return
        pos, nrm, uvs, idx = [], [], [], []
        n_pts = len(pts)
        prev_side1 = None
        for i, p in enumerate(pts):
            if i == 0:
                tangent = pts[1] - pts[0]
            elif i == n_pts - 1:
                tangent = pts[-1] - pts[-2]
            else:
                tangent = pts[i + 1] - pts[i - 1]
            tn = np.linalg.norm(tangent)
            tangent = tangent / (tn if tn > 1e-6 else 1.0)
            if prev_side1 is None:
                up = np.array([0.0, 1.0, 0.0], dtype=np.float32)
                if abs(np.dot(tangent, up)) > 0.92:
                    up = np.array([1.0, 0.0, 0.0], dtype=np.float32)
                side1 = np.cross(tangent, up)
            else:
                # Parallel transport (Bishop frame) to avoid 90/180-deg twist flips on curved strokes
                side1 = prev_side1 - tangent * float(np.dot(prev_side1, tangent))
                if np.linalg.norm(side1) < 1e-5:
                    up = np.array([0.0, 1.0, 0.0], dtype=np.float32)
                    if abs(np.dot(tangent, up)) > 0.92:
                        up = np.array([1.0, 0.0, 0.0], dtype=np.float32)
                    side1 = np.cross(tangent, up)
            side1 /= np.linalg.norm(side1)
            prev_side1 = side1
            side2 = np.cross(tangent, side1)

            for j in range(radial_segs + 1):
                a = (j / radial_segs) * math.pi * 2.0
                d = math.cos(a) * side1 + math.sin(a) * side2
                pos.append(tuple(p + d * radius))
                nrm.append(tuple(d))
                uvs.append((i / max(1, n_pts - 1), j / radial_segs))
        stride = radial_segs + 1
        for i in range(n_pts - 1):
            for j in range(radial_segs):
                a = i * stride + j
                b = (i + 1) * stride + j
                for tri in ((a, b + 1, b), (a, a + 1, b + 1)):
                    p0, p1, p2 = (np.asarray(pos[v]) for v in tri)
                    face_n = np.cross(p1 - p0, p2 - p0)
                    # A thick tube folds over itself on the inside of a tight bend; those faces are hidden
                    if float(np.dot(face_n, sum(np.asarray(nrm[v]) for v in tri))) > 0.0:
                        idx.extend(tri)
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_prism(self, mat_idx, pts, y_bot, y_top):
        """Upright prism over a convex polygon given in plan as world (x, z) points."""
        area = sum(x0 * z1 - x1 * z0 for (x0, z0), (x1, z1) in zip(pts, pts[1:] + pts[:1]))
        if area < 0:
            pts = pts[::-1]
        n = len(pts)
        pos, nrm, uvs, idx = [], [], [], []
        for y, ny in ((y_top, 1.0), (y_bot, -1.0)):
            b = len(pos)
            for x, z in pts:
                pos.append((x, y, z))
                nrm.append((0.0, ny, 0.0))
                uvs.append((0.5, 0.5))
            for i in range(1, n - 1):
                idx.extend([b, b + i + 1, b + i] if ny > 0 else [b, b + i, b + i + 1])
        for i in range(n):
            (x0, z0), (x1, z1) = pts[i], pts[(i + 1) % n]
            ln = math.hypot(x1 - x0, z1 - z0) or 1.0
            wn = ((z1 - z0) / ln, 0.0, -(x1 - x0) / ln)
            b = len(pos)
            for x, y, z in ((x0, y_bot, z0), (x1, y_bot, z1), (x1, y_top, z1), (x0, y_top, z0)):
                pos.append((x, y, z))
                nrm.append(wn)
                uvs.append((0.0, 0.0))
            idx.extend([b, b + 2, b + 1, b, b + 3, b + 2])
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_mirror_column(self, mat_idx, axis, radius, y_bot, y_top, facing, half_angle, segs):
        """Tall convex mirror: an upright part of a cylinder, centred on the direction `facing`."""
        pos, nrm, uvs, idx = [], [], [], []
        for i in range(segs + 1):
            a = facing - half_angle + 2.0 * half_angle * i / segs
            sa, ca = math.sin(a), math.cos(a)
            for y in (y_bot, y_top):
                pos.append((axis[0] + sa * radius, y, axis[1] + ca * radius))
                nrm.append((sa, 0.0, ca))
                uvs.append((i / segs, 0.0 if y == y_bot else 1.0))
        for i in range(segs):
            b = i * 2
            idx.extend([b, b + 2, b + 1, b + 1, b + 2, b + 3])
        self.add_mesh(mat_idx, pos, nrm, idx, uvs)

    def add_curved_three_diamond(self, mat_idx, angle_y, radius, center_y,
                                 length, half_w, depth, subs=8,
                                 bulb_mat_idx=None, bulb_pitch=0.15):
        for k in range(3):
            rz = -k * (2.0 * math.pi / 3.0)
            cz_r, sz_r = math.cos(rz), math.sin(rz)

            def rhombus_xy(u, v):
                x0 = (v - u) * half_w
                y0 = (u + v) * (length * 0.5)
                return (x0 * cz_r - y0 * sz_r, x0 * sz_r + y0 * cz_r)

            pos, nrm, uvs, idx = [], [], [], []
            stride = subs + 1

            for i in range(subs + 1):
                u = i / subs
                for j in range(subs + 1):
                    v = j / subs
                    lx, ly = rhombus_xy(u, v)
                    p = project_to_cylinder(lx, ly, depth, angle_y, radius, center_y)
                    theta = angle_y + lx / radius
                    pos.append(p)
                    nrm.append((math.sin(theta), 0.0, math.cos(theta)))
                    uvs.append((u, v))
            for i in range(subs):
                for j in range(subs):
                    a = i * stride + j
                    b = (i + 1) * stride + j
                    c = (i + 1) * stride + (j + 1)
                    d = i * stride + (j + 1)
                    idx.extend([a, d, c, a, c, b])

            perim = (
                [(i / subs, 0.0) for i in range(subs)]
                + [(1.0, j / subs) for j in range(subs)]
                + [(i / subs, 1.0) for i in range(subs, 0, -1)]
                + [(0.0, j / subs) for j in range(subs, 0, -1)]
                + [(0.0, 0.0)]
            )
            # Rhombus arm center on cylinder for outward normal orientation check
            c_lx, c_ly = rhombus_xy(0.5, 0.5)
            p_arm_ctr = project_to_cylinder(c_lx, c_ly, depth * 0.5, angle_y, radius, center_y)
            for m in range(len(perim) - 1):
                u0, v0 = perim[m]
                u1, v1 = perim[m + 1]
                lx0, ly0 = rhombus_xy(u0, v0)
                lx1, ly1 = rhombus_xy(u1, v1)
                p_b0 = project_to_cylinder(lx0, ly0, 0.0, angle_y, radius, center_y)
                p_b1 = project_to_cylinder(lx1, ly1, 0.0, angle_y, radius, center_y)
                p_f1 = project_to_cylinder(lx1, ly1, depth, angle_y, radius, center_y)
                p_f0 = project_to_cylinder(lx0, ly0, depth, angle_y, radius, center_y)

                # Geometric normal for quad (p_b0, p_b1, p_f1, p_f0)
                e1 = (p_b1[0] - p_b0[0], p_b1[1] - p_b0[1], p_b1[2] - p_b0[2])
                e2 = (p_f0[0] - p_b0[0], p_f0[1] - p_b0[1], p_f0[2] - p_b0[2])
                nx = e1[1] * e2[2] - e1[2] * e2[1]
                ny = e1[2] * e2[0] - e1[0] * e2[2]
                nz = e1[0] * e2[1] - e1[1] * e2[0]
                nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
                nx, ny, nz = nx / nl, ny / nl, nz / nl

                # Ensure outward orientation away from rhombus arm center
                mid = (
                    (p_b0[0] + p_b1[0] + p_f1[0] + p_f0[0]) * 0.25 - p_arm_ctr[0],
                    (p_b0[1] + p_b1[1] + p_f1[1] + p_f0[1]) * 0.25 - p_arm_ctr[1],
                    (p_b0[2] + p_b1[2] + p_f1[2] + p_f0[2]) * 0.25 - p_arm_ctr[2],
                )
                wb = len(pos)
                if nx * mid[0] + ny * mid[1] + nz * mid[2] >= 0.0:
                    wn = (nx, ny, nz)
                    verts = [(p_b0, (u0, 0.0)), (p_b1, (u1, 0.0)), (p_f1, (u1, 1.0)), (p_f0, (u0, 1.0))]
                else:
                    wn = (-nx, -ny, -nz)
                    verts = [(p_b0, (u0, 0.0)), (p_f0, (u0, 1.0)), (p_f1, (u1, 1.0)), (p_b1, (u1, 0.0))]
                for vp, vuv in verts:
                    pos.append(vp)
                    nrm.append(wn)
                    uvs.append(vuv)
                idx.extend([wb, wb + 1, wb + 2, wb, wb + 2, wb + 3])

            self.add_mesh(mat_idx, pos, nrm, idx, uvs)

            # Honeycomb of round light points (Jan 1963 night photo)
            if bulb_mat_idx is not None:
                row_step = bulb_pitch * math.sqrt(3.0) / 2.0
                mid = length * 0.5
                edge = 0.11 * math.hypot(mid, half_w) / mid
                half_rows = int(mid / row_step)
                for r in range(-half_rows, half_rows + 1):
                    dy = r * row_step
                    reach = half_w * (1.0 - abs(dy) / mid) - edge
                    if reach < 0.0:
                        continue
                    shift = 0.0 if r % 2 == 0 else bulb_pitch * 0.5
                    n = math.ceil(reach / bulb_pitch) + 1
                    for m in range(-n, n + 1):
                        x0 = m * bulb_pitch + shift
                        if abs(x0) > reach:
                            continue
                        y0 = mid + dy
                        lx, ly = x0 * cz_r - y0 * sz_r, x0 * sz_r + y0 * cz_r
                        p = project_to_cylinder(lx, ly, depth + 0.01, angle_y, radius, center_y)
                        self.add_bulb(bulb_mat_idx, p, angle_y + lx / radius, 0.052)

    def add_san_ai_script(self, mat_idx, back_mat_idx, base_angle, logo_radius, center_y):
        for pts in SAN_AI_STROKES:
            pts3d = [project_to_cylinder(lx, ly, 0.0, base_angle, logo_radius, center_y)
                     for lx, ly in smooth_polyline(pts)]
            self.add_tube_polyline(mat_idx, pts3d, radius=0.088, radial_segs=6)
        dp = project_to_cylinder(1.28, 0.44, 0.0, base_angle, logo_radius, center_y)
        self.add_cylinder(mat_idx, dp, 0.11, 0.20, segs=10)
        # Two slim curved rails that carry the letters in front of the open gap
        for rail_y in (-0.22, 0.06):
            rail = [project_to_cylinder(-1.75 + k * 0.4, rail_y, -0.20, base_angle, logo_radius, center_y)
                    for k in range(9)]
            self.add_tube_polyline(back_mat_idx, rail, radius=0.028, radial_segs=5)

    def write_glb(self, out_path):
        bin_chunks = bytearray()
        buffer_views = []
        accessors = []
        primitives = []
        images = []
        samplers = []
        textures = []

        def push_bytes(raw: bytes, target=None):
            while len(bin_chunks) % 4 != 0:
                bin_chunks.append(0)
            offset = len(bin_chunks)
            bin_chunks.extend(raw)
            bv_idx = len(buffer_views)
            bv = {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
            }
            if target is not None:
                bv["target"] = target
            buffer_views.append(bv)
            return bv_idx

        # Embed procedural PNG textures into BIN chunk (F-32)
        for name, png_bytes, wrap_s, wrap_t in self.textures_data:
            bv_img = push_bytes(png_bytes, target=None)
            img_idx = len(images)
            images.append({
                "name": name,
                "bufferView": bv_img,
                "mimeType": "image/png",
            })
            samp_idx = len(samplers)
            samplers.append({
                "magFilter": 9729,
                "minFilter": 9987,
                "wrapS": wrap_s,
                "wrapT": wrap_t,
            })
            textures.append({
                "sampler": samp_idx,
                "source": img_idx,
            })

        total_verts = 0
        for mat_idx, items in self.buckets.items():
            if not items:
                continue
            pos_all, nrm_all, uv_all, idx_all = [], [], [], []
            v_offset = 0
            for p, n, uv, ind in items:
                pos_all.append(p)
                nrm_all.append(n)
                uv_all.append(uv)
                idx_all.append(ind + v_offset)
                v_offset += len(p)

            pos_arr = np.vstack(pos_all).astype(np.float32)
            nrm_arr = np.vstack(nrm_all).astype(np.float32)
            uv_arr = np.vstack(uv_all).astype(np.float32)
            idx_arr = np.concatenate(idx_all).astype(np.uint32)
            total_verts += len(pos_arr)

            bv_pos = push_bytes(pos_arr.tobytes(), 34962)
            bv_nrm = push_bytes(nrm_arr.tobytes(), 34962)
            bv_uv = push_bytes(uv_arr.tobytes(), 34962)
            bv_idx = push_bytes(idx_arr.tobytes(), 34963)

            acc_pos = len(accessors)
            accessors.append({
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": int(len(pos_arr)),
                "type": "VEC3",
                "min": [float(x) for x in pos_arr.min(axis=0)],
                "max": [float(x) for x in pos_arr.max(axis=0)],
            })
            acc_nrm = len(accessors)
            accessors.append({
                "bufferView": bv_nrm,
                "componentType": 5126,
                "count": int(len(nrm_arr)),
                "type": "VEC3",
            })
            acc_uv = len(accessors)
            accessors.append({
                "bufferView": bv_uv,
                "componentType": 5126,
                "count": int(len(uv_arr)),
                "type": "VEC2",
            })
            acc_idx = len(accessors)
            accessors.append({
                "bufferView": bv_idx,
                "componentType": 5125,
                "count": int(len(idx_arr)),
                "type": "SCALAR",
            })

            primitives.append({
                "attributes": {
                    "POSITION": acc_pos,
                    "NORMAL": acc_nrm,
                    "TEXCOORD_0": acc_uv,
                },
                "indices": acc_idx,
                "material": mat_idx,
            })

        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)

        gltf = {
            "asset": {
                "version": "2.0",
                "generator": "san-ai-dream-center-neon/scripts/build_glb.py (PR-13 UV+Textures)",
            },
            "scene": 0,
            "scenes": [{"name": "SanAiDreamCenter1963", "nodes": [0]}],
            "nodes": [{"name": "SanAiDreamCenter_48m", "mesh": 0}],
            "meshes": [{"name": "SanAiDreamCenterMesh", "primitives": primitives}],
            "materials": self.materials,
            "buffers": [{"byteLength": len(bin_chunks)}],
            "bufferViews": buffer_views,
            "accessors": accessors,
        }
        if textures:
            gltf["images"] = images
            gltf["samplers"] = samplers
            gltf["textures"] = textures

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "

        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        with open(out_path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, total_len))
            f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
            f.write(json_bytes)
            f.write(struct.pack("<I4s", len(bin_chunks), b"BIN\x00"))
            f.write(bin_chunks)

        return total_len, total_verts, len(textures)


def build_san_ai_glb(out_path: str, lod: str = "standard"):
    is_high = (lod == "high")
    b = GlbBuilder()

    # F-32: Embedded procedural PNG textures
    tex_belt = b.add_png_texture("BeltEnglish1963", make_belt_png())
    tex_ceil = b.add_png_texture("LuminousCeiling2000lx", make_luminous_ceiling_png())
    tex_band = b.add_png_texture("SanAiBand3F4F", make_san_ai_band_png())
    tex_stone = b.add_png_texture("AshlarStone", make_ashlar_stone_png())
    tex_wire = b.add_png_texture("ShinkoWiredGlass", make_wired_glass_png())
    tex_clock = b.add_png_texture("RicohWatchDial", make_ricoh_clock_png(), wrap_s=33071, wrap_t=33071)

    m_stainless = b.add_material("StainlessSteel", [0.85, 0.87, 0.90, 1.0], metallic=0.88, roughness=0.20)
    m_spandrel = b.add_material("SpandrelMetal", [0.64, 0.68, 0.72, 1.0], metallic=0.66, roughness=0.30)
    m_glass = b.add_material("CurvedGlass", [0.76, 0.85, 0.93, 0.28], metallic=0.1, roughness=0.06,
                             alpha_mode="BLEND", double_sided=True)
    m_wire_glass = b.add_material("ShinkoWiredGlass", [0.80, 0.88, 0.92, 0.42], metallic=0.15, roughness=0.12,
                                  alpha_mode="BLEND", double_sided=True, base_color_tex=tex_wire)
    m_concrete = b.add_material("ConcreteSlab", [0.79, 0.76, 0.72, 1.0], metallic=0.05, roughness=0.82,
                                emissive=[0.14, 0.13, 0.11])
    # glTF has no room light, so the core and curtains carry a soft glow of their own for night views
    m_core = b.add_material("CenterCore", [0.73, 0.69, 0.63, 1.0], metallic=0.02, roughness=0.78,
                            emissive=[0.20, 0.18, 0.15])
    m_core_rib = b.add_material("CoreRibs", [0.56, 0.53, 0.48, 1.0], metallic=0.02, roughness=0.80,
                                emissive=[0.11, 0.10, 0.08])
    m_portal = b.add_material("LiftPortalPale", [0.90, 0.87, 0.81, 1.0], metallic=0.04, roughness=0.60,
                              emissive=[0.30, 0.28, 0.24])
    m_curtain = b.add_material("CordCurtain", [0.77, 0.74, 0.67, 1.0], metallic=0.05, roughness=0.80,
                               emissive=[0.18, 0.17, 0.14], double_sided=True)
    m_lamp = b.add_material("LitPanel", [1.0, 0.97, 0.90, 1.0], metallic=0.0, roughness=0.45,
                            emissive=[1.0, 0.94, 0.83], double_sided=True)
    m_band = b.add_material("SanAiBand3F4F", [1.0, 1.0, 1.0, 1.0], metallic=0.0, roughness=0.45,
                            emissive=[1.0, 0.94, 0.83], double_sided=True, base_color_tex=tex_band, emissive_tex=tex_band)
    m_luminous = b.add_material("LuminousCeiling2000lx", [1.0, 0.97, 0.90, 1.0], metallic=0.0, roughness=0.35,
                                emissive=[1.0, 0.95, 0.85], double_sided=True,
                                base_color_tex=tex_ceil, emissive_tex=tex_ceil)
    m_dark = b.add_material("DarkCollarMetal", [0.10, 0.11, 0.13, 1.0], metallic=0.58, roughness=0.40)
    m_sanai_neon = b.add_material("SanAiRedNeon", [1.0, 0.27, 0.29, 1.0], metallic=0.08, roughness=0.2,
                                  emissive=[1.0, 0.15, 0.20])
    m_belt = b.add_material("IlluminatedBelt", [1.0, 1.0, 1.0, 1.0], metallic=0.05, roughness=0.32,
                            emissive=[0.85, 0.82, 0.76], base_color_tex=tex_belt, emissive_tex=tex_belt)
    m_lattice = b.add_material("LatticeWhite", [0.95, 0.94, 0.91, 1.0], metallic=0.05, roughness=0.55)
    # Night colours of the tower are [ASSUMED]: the 1963 photo is black and white
    m_neon_tube = b.add_material("NeonTubeWhite", [1.0, 0.97, 0.88, 1.0], metallic=0.0, roughness=0.25,
                                 emissive=[1.0, 0.95, 0.82])
    m_neon_panel = b.add_material("NeonPanelWhite", [0.72, 0.70, 0.64, 1.0], metallic=0.0, roughness=0.70,
                                  emissive=[0.55, 0.51, 0.43])
    m_diamond = b.add_material("MitsubishiThreeDiamond", [0.71, 0.19, 0.12, 1.0], metallic=0.05, roughness=0.55,
                               emissive=[0.30, 0.04, 0.02])
    m_diamond_bulb = b.add_material("ThreeDiamondLightPoints", [1.0, 0.30, 0.18, 1.0], metallic=0.0, roughness=0.30,
                                    emissive=[1.0, 0.22, 0.12])
    m_rear_stone = b.add_material("RearWingStone", [0.92, 0.90, 0.86, 1.0], metallic=0.05, roughness=0.84,
                                  base_color_tex=tex_stone)
    m_ricoh_dial = b.add_material("RicohWatchDial", [0.96, 0.95, 0.92, 1.0], metallic=0.08, roughness=0.55,
                                  base_color_tex=tex_clock)
    m_bronze = b.add_material("KoiKorinBronze", [0.45, 0.34, 0.22, 1.0], metallic=0.82, roughness=0.30)
    m_podium = b.add_material("DarkBaseStone", [0.17, 0.18, 0.20, 1.0], metallic=0.16, roughness=0.68)
    m_silver = b.add_material("WingSilver", [0.49, 0.51, 0.54, 1.0], metallic=0.30, roughness=0.46)
    m_wing_bar = b.add_material("WingBarBronze", [0.18, 0.14, 0.10, 1.0], metallic=0.55, roughness=0.42)
    m_black_mirror = b.add_material("ConvexBlackMirror", [0.03, 0.04, 0.06, 1.0], metallic=0.96, roughness=0.05)
    m_granite_cat = b.add_material("NorwegianGraniteCat", [0.24, 0.24, 0.26, 1.0], metallic=0.18, roughness=0.54)
    m_fixture = b.add_material("InteriorFixture", [0.85, 0.83, 0.79, 1.0], metallic=0.12, roughness=0.60)
    m_fire_red = b.add_material("FireStandpipeRed", [0.72, 0.11, 0.09, 1.0], metallic=0.35, roughness=0.38)
    m_flag_sanai = b.add_material("SanAiFlag", [0.72, 0.11, 0.13, 1.0], metallic=0.05, roughness=0.72, double_sided=True)

    floor_y = [0.0, 4.0, 7.6, 11.9, 15.1, 18.3, 21.5, 24.7, 27.9, 31.0]
    lit_band_heights = [0.90, 0.85, 1.10]
    side_door_start_deg, side_door_end_deg = 67.0, 82.0
    door_a0, door_a1 = math.radians(side_door_start_deg), math.radians(side_door_end_deg)
    door_head = 2.62

    # 1. Ribbed centre core, lift portals, 9 floors, pleated luminous ceilings, lit bands, guardrails & duplex stairs
    b.add_cylinder(m_core, (0.0, 15.5, 0.0), 3.15, 31.0, segs=72)
    for i in range(48):
        a = (i / 48.0) * math.pi * 2.0
        b.add_box(m_core_rib, (math.sin(a) * 3.155, 15.5, math.cos(a) * 3.155), (0.05, 31.0, 0.03), rot_y=a)
    stair_wells = {3: -1.50, 5: 0.62, 7: -1.75}  # lower floor index -> start angle of the duplex stair
    fan_r1, disc_r = 6.76, 5.50
    for f in range(9):
        yb, yt = floor_y[f], floor_y[f + 1]
        b.add_cylinder(m_concrete, (0.0, yb + 0.17, 0.0), 6.82, 0.34, segs=48)
        # One sheet of glass per storey: only a thin dark line at each floor edge (F-40)
        if f == 0:
            b.add_cylinder(m_dark, (0.0, 0.17, 0.0), 7.13, 0.34, segs=36, open_ended=True,
                           theta_start=-door_a0, theta_length=2.0 * door_a0)
            b.add_cylinder(m_dark, (0.0, 0.17, 0.0), 7.13, 0.34, segs=48, open_ended=True,
                           theta_start=door_a1, theta_length=2.0 * (math.pi - door_a1))
        else:
            b.add_cylinder(m_dark, (0.0, yb + 0.24, 0.0), 7.13, 0.20, segs=72, open_ended=True)

        rim_top = yt + 0.14 if f < 8 else 30.94
        if f in stair_wells:
            # 4F, 6F, 8F: smaller fan disc hung lower, lit rim, six light boxes with dark slots
            b.add_ring_disk(m_portal, yt - 0.22, disc_r - 0.02, fan_r1, segs=72)
            b.add_cylinder(m_portal, (0.0, (rim_top + yt - 0.22) * 0.5, 0.0), 6.85, rim_top - yt + 0.22, segs=72, open_ended=True)
            b.add_cylinder(m_lamp, (0.0, yt - 0.40, 0.0), disc_r, 0.36, segs=72, open_ended=True)
            b.add_fan_disk(m_luminous, yt - 0.58, 3.17, disc_r, skip=(stair_wells[f], 0.92, 3.44, 4.56))
            for i in range(6):
                a = (i / 6.0) * math.pi * 2.0
                b.add_box(m_lamp, (math.sin(a) * 5.60, yt - 0.42, math.cos(a) * 5.60), (1.45, 0.34, 0.46), rot_y=a)
                b.add_box(m_dark, (math.sin(a) * 5.835, yt - 0.38, math.cos(a) * 5.835), (0.98, 0.10, 0.02), rot_y=a)
        else:
            # 1F-3F, 5F, 7F, 9F: one fan from the core to the glass; lit white bands under the 2F, 3F and 4F slabs
            band_h = lit_band_heights[f] if f < 3 else 0.46
            rim_bot = yt - band_h
            b.add_cylinder(m_band if f == 2 else m_lamp, (0.0, (rim_top + rim_bot) * 0.5, 0.0), 6.88, rim_top - rim_bot,
                           segs=96, open_ended=True, theta_start=-math.pi)
            b.add_fan_disk(m_luminous, (rim_bot + 0.02) if f < 3 else (yt - 0.22), 3.17, fan_r1)
            if f < 3:
                b.add_cylinder(m_dark, (0.0, rim_bot, 0.0), 6.89, 0.10 if f == 2 else 0.04, segs=72, open_ended=True)

        # Lift portal on the front of the core (F-43)
        py, pz = yb + 0.34, 3.25
        b.add_box(m_portal, (0.0, py + 1.20, pz - 0.38), (3.00, 2.40, 0.62))
        b.add_box(m_lamp, (0.0, py + 2.40, pz + 0.14), (3.10, 0.20, 0.86))
        for sx in (-1.44, 1.44):
            b.add_box(m_dark, (sx, py + 1.20, pz + 0.05), (0.14, 2.40, 0.34))
        for dx in (-0.68, 0.68):
            for side in (-0.255, 0.255):
                b.add_box(m_core, (dx + side, py + 1.05, pz - 0.045), (0.50, 2.10, 0.06))

        # 2F-9F perimeter guardrails (F-26) and closed cord curtain behind the core [ASSUMED arc]
        if f >= 1:
            b.add_torus(m_stainless, yb + 1.30, 6.40, 0.026, major_segs=40, tube_segs=5)
            cur_top = yt - max(0.34, lit_band_heights[f] if f < 3 else 0.0)
            b.add_cylinder(m_curtain, (0.0, (yb + 0.52 + cur_top) * 0.5, 0.0), 6.51, cur_top - yb - 0.52, segs=40,
                           open_ended=True, theta_start=math.radians(105.0), theta_length=math.radians(150.0))

        # Duplex curved inner stairs on 4F-5F, 6F-7F, 8F-9F (F-27)
        if f in stair_wells:
            for s in range(14):
                fr = (s + 0.5) / 14.0
                ang = stair_wells[f] + fr * 0.92
                b.add_box(m_concrete, (math.sin(ang) * 4.00, yb + 0.34 + fr * (yt - yb), math.cos(ang) * 4.00),
                          (0.96, 0.08, 0.32), rot_y=ang + math.pi / 2)

    # 1F San-ai Cosmetics Donut Showcase & Shiseido / Max Factor Circular Islands (F-28)
    b.add_torus(m_fixture, 0.74, 4.10, 0.38, major_segs=36, tube_segs=8)
    b.add_cylinder(m_fixture, (math.sin(0.55) * 5.05, 0.80, math.cos(0.55) * 5.05), 1.02, 0.90, segs=18)
    b.add_cylinder(m_fixture, (math.sin(-0.55) * 5.05, 0.80, math.cos(-0.55) * 5.05), 1.02, 0.90, segs=18)
    b.add_cylinder(m_dark, (0.0, 31.01, 0.0), 7.16, 0.14, segs=72)  # thin roof edge above the 9F ceiling

    # 24 Compound T-Fin Stainless Mullions & Curved Tempered + Rear 90-deg Wired Glass
    for i in range(24):
        a = (i / 24.0) * math.pi * 2.0
        my = door_head if i in (5, 19) else 0.0  # the mullions at +-75 deg stand on the side entrance doors
        b.add_box(m_stainless, (math.sin(a) * 7.08, (31.0 + my) * 0.5, math.cos(a) * 7.08), (0.11, 31.0 - my, 0.16), rot_y=a)
        b.add_box(m_stainless, (math.sin(a) * 7.16, (31.0 + my) * 0.5, math.cos(a) * 7.16), (0.042, 31.0 - my, 0.24), rot_y=a)
    # Upper front glass (2F–9F, y = 4.0..30.94 m) + 1F glass interrupted only by the two side entrances
    b.add_cylinder(m_glass, (0.0, 17.47, 0.0), 7.04, 26.94, segs=48, open_ended=True,
                   theta_start=-math.pi * 0.75, theta_length=math.pi * 1.5)
    b.add_cylinder(m_glass, (0.0, 2.1, 0.0), 7.04, 3.8, segs=36, open_ended=True,
                   theta_start=-door_a0, theta_length=2.0 * door_a0)
    for ga0, ga1, gy0, gsegs in (
        (door_a1, math.pi * 0.75, 0.2, 10), (-math.pi * 0.75, -door_a1, 0.2, 10),
        (door_a0, door_a1, door_head + 0.10, 4), (-door_a1, -door_a0, door_head + 0.10, 4),
    ):
        b.add_cylinder(m_glass, (0.0, (gy0 + 4.0) * 0.5, 0.0), 7.04, 4.0 - gy0, segs=gsegs, open_ended=True,
                       theta_start=ga0, theta_length=ga1 - ga0)
    b.add_cylinder(m_wire_glass, (0.0, 15.57, 0.0), 7.04, 30.74, segs=18, open_ended=True,
                   theta_start=math.pi * 0.75, theta_length=math.pi * 0.5, uv_repeat=(4.0, 9.0))

    # 1F street level of Jan 1963 (F-46): low dark wall before the glass, doors at both sides
    front_wall_height = 1.15
    wall_path = [(-5.65, 2.3), (-8.5, 3.9), (-6.4, 7.9), (6.4, 7.9), (8.5, 3.9), (5.65, 2.3)]
    for half_t, y0, y1, mat in ((0.11, 0.0, front_wall_height - 0.05, m_podium),
                                (0.13, front_wall_height - 0.05, front_wall_height, m_silver)):
        outer, inner = offset_path(wall_path, half_t), offset_path(wall_path, -half_t)
        for i in range(len(wall_path) - 1):
            b.add_prism(mat, [outer[i], outer[i + 1], inner[i + 1], inner[i]], y0, y1)
    for deg in (-60.0, -45.0, 45.0, 60.0):
        a = math.radians(deg)
        b.add_box(m_lamp, (math.sin(a) * 7.44, 0.14, math.cos(a) * 7.44), (0.12, 0.12, 0.12), rot_y=a)
    door_mid, door_half = (door_a0 + door_a1) * 0.5, math.sin((door_a1 - door_a0) * 0.5) * 7.04
    door_r = math.cos((door_a1 - door_a0) * 0.5) * 7.04
    for d in (1.0, -1.0):
        a = d * door_mid
        sa, ca = math.sin(a), math.cos(a)

        def d_pt(lx, ly, lz):
            return (sa * door_r + lx * ca + lz * sa, ly, ca * door_r - lx * sa + lz * ca)

        b.add_box(m_stainless, d_pt(0.0, door_head, 0.02), (door_half * 2.0 + 0.10, 0.18, 0.24), rot_y=a)
        for sx in (-1.0, 1.0):
            leaf_w, leaf_h = door_half - 0.09, door_head - 0.45
            b.add_box(m_stainless, d_pt(sx * door_half, door_head * 0.5, 0.02), (0.10, door_head, 0.20), rot_y=a)
            b.add_box(m_glass, d_pt(sx * (leaf_w * 0.5 + 0.012), 0.36 + leaf_h * 0.5, 0.02), (leaf_w, leaf_h, 0.018), rot_y=a)
            b.add_box(m_stainless, d_pt(sx * (leaf_w * 0.5 + 0.012), 0.43, 0.02), (leaf_w, 0.14, 0.04), rot_y=a)
        b.add_box(m_rear_stone, d_pt(0.0, 0.17, 0.02), (door_half * 2.0, 0.34, 0.56), rot_y=a)
        b.add_box(m_rear_stone, d_pt(0.0, 0.095, 0.48), (door_half * 2.0, 0.19, 0.36), rot_y=a)
        b.add_prism(m_silver, [(d * x, z) for x, z in ((7.05, 1.02), (9.55, -0.42), (9.55, 2.20), (7.00, 2.20))], 4.00, 4.60)

    # 2. Symmetrical 4-Story Folding-Screen Wing Walls (±30 deg): thin bronze lattice before tall convex mirrors,
    #    silver canopies, flagpoles and Koi-korin cats (F-47 .. F-49)
    wing_ang = 0.52
    wing_length, wing_height, wing_base_height, post_w = 5.5, 15.1, 1.10, 0.30
    wing_bar_x = [0.12, 0.46, 0.92, 1.24, 1.76, 2.08, 2.50, 2.84, 3.34, 3.66, 4.08, 4.38, 4.82, 5.14]
    wing_mirror_widths = [1.32, 1.04, 0.92, 0.80, 0.66]
    wing_canopy_top, wing_canopy_thickness = 12.15, 1.15
    rung_steps = [1.15, 0.55, 1.45, 0.85, 1.70, 0.70]
    mirror_half = 1.36
    lat_h = wing_height - 0.10 - wing_base_height
    lat_y = wing_base_height + lat_h * 0.5
    ax0, az0 = 7.10 * math.sin(math.radians(82.0)), 7.10 * math.cos(math.radians(82.0))
    for d in (1.0, -1.0):
        ry = d * wing_ang
        cy_w, sy_w = math.cos(ry), math.sin(ry)

        def w_pt(lx, ly, lz):
            return (d * ax0 + lx * cy_w + lz * sy_w, ly, az0 - lx * sy_w + lz * cy_w)

        # Structural wall at the back, dark lining and base wall
        b.add_box(m_rear_stone, w_pt(d * 3.01, 7.55, -0.71), (4.98, 15.1, 0.14), rot_y=ry, uv_scale=(2.0, 4.0))
        b.add_box(m_dark, w_pt(d * 2.86, lat_y, -0.625), (4.68, lat_h, 0.03), rot_y=ry)
        b.add_box(m_podium, w_pt(d * 2.66, wing_base_height * 0.5, -0.19), (5.08, wing_base_height, 0.62), rot_y=ry)
        # Silver end post and top line
        b.add_box(m_silver, w_pt(d * 5.35, 7.58, -0.32), (post_w, 15.16, 0.96), rot_y=ry)
        b.add_box(m_silver, w_pt(d * 2.88, 15.06, -0.33), (4.64, 0.10, 0.94), rot_y=ry)
        b.add_box(m_silver, w_pt(d * 0.33, 15.06, 0.06), (0.50, 0.10, 0.16), rot_y=ry)

        # Tall convex mirrors
        mx = 0.40
        for mw in wing_mirror_widths:
            mr = (mw * 0.5) / math.sin(mirror_half)
            ax_w = w_pt(d * (mx + mw * 0.5), 0.0, -0.06 - mr)
            b.add_mirror_column(m_black_mirror, (ax_w[0], ax_w[2]), mr, wing_base_height, wing_height - 0.10,
                                ry, mirror_half, 20 if is_high else 10)
            mx += mw

        # Bronze lattice: thin bars and short staggered rungs
        for bx in wing_bar_x:
            b.add_box(m_wing_bar, w_pt(d * bx, lat_y, 0.06), (0.06, lat_h, 0.12), rot_y=ry)
        for i in range(len(wing_bar_x) - 1):
            x0, x1 = wing_bar_x[i], wing_bar_x[i + 1]
            hy, k = wing_base_height + 0.35 + (i * 0.83) % 1.3, i
            while hy < wing_height - 0.35:
                b.add_box(m_bronze, w_pt(d * (x0 + x1) * 0.5, hy, 0.06), (x1 - x0 - 0.06, 0.085, 0.10), rot_y=ry)
                hy += rung_steps[k % len(rung_steps)]
                k += 1

        # Canopy at the 3F-4F boundary: front face parallel to the street front (F-48)
        can_len = wing_length - post_w
        front = can_len * math.cos(wing_ang) * 0.95
        corners = ((0.0, 0.0), (front * math.cos(wing_ang), front * math.sin(wing_ang)), (can_len, 0.0))
        plan = [w_pt(d * lx, 0.0, lz) for lx, lz in corners]
        b.add_prism(m_silver, [(p[0], p[2]) for p in plan], wing_canopy_top - wing_canopy_thickness, wing_canopy_top)

        # Flagpoles (F-24, F-49): a tall one on each wing, three short ones on the left canopy
        pole_x = 4.85 if d > 0 else 3.70
        poles = [(pole_x, wing_height, -0.39, 4.05)]
        if d < 0:
            poles += [(sx, wing_canopy_top, 0.34, 3.55) for sx in (0.95, 1.55, 2.15)]
        for px, py, pz, ph in poles:
            b.add_cylinder(m_stainless, w_pt(d * px, py + ph * 0.5, pz), 0.036, ph, segs=8)
            b.add_cylinder(m_bronze, w_pt(d * px, py + ph + 0.07, pz), 0.08, 0.14, segs=8)
        b.add_box(m_flag_sanai, w_pt(d * (pole_x + 0.84), wing_height + 3.37, -0.39), (1.56, 1.02, 0.02), rot_y=ry)

        # Granite Pedestal + Bronze Plaque + Koi-korin Cat Sculpture ("ごろべえ" / "のんき", F-23)
        b.add_box(m_rear_stone, w_pt(d * 3.55, 0.19, 0.85), (0.96, 0.38, 1.15), rot_y=ry)
        b.add_box(m_bronze, w_pt(d * 3.55, 0.22, 1.43), (0.46, 0.15, 0.03), rot_y=ry)
        b.add_box(m_granite_cat, w_pt(d * 3.55, 0.58, 0.82), (0.46, 0.38, 0.78), rot_y=ry - d * 0.22)
        b.add_cylinder(m_granite_cat, w_pt(d * 3.55, 0.72, 1.12), 0.19, 0.34, segs=12)

    # 3F-4F Sky Clock perched upright on right canopy with pedestal, 12 ticks, hub & hands (F-33)
    clx, clz = 2.35, 0.75
    cw_c, sw_c = math.cos(wing_ang), math.sin(wing_ang)
    cx_sc = ax0 + clx * cw_c + clz * sw_c
    cz_sc = az0 - clx * sw_c + clz * cw_c
    sc_y = 13.35
    def sc_pt(lx, ly, lz):
        return (cx_sc + lx * cw_c + lz * sw_c, sc_y + ly, cz_sc - lx * sw_c + lz * cw_c)

    # Pedestal seated flush on right triangular canopy top (y = 12.15..12.37 m)
    b.add_cylinder(m_stainless, (cx_sc, 12.26, cz_sc), 0.065, 0.22, segs=10)
    # Upright stainless bezel torus (r = 0.96 m, tube = 0.072 m) & luminous inner rim facing wing_ang
    b.add_vertical_torus(m_stainless, (cx_sc, sc_y, cz_sc), 0.96, 0.072, rot_y=wing_ang, major_segs=36, tube_segs=8)
    b.add_vertical_torus(m_lamp, (cx_sc, sc_y, cz_sc), 0.88, 0.026, rot_y=wing_ang, major_segs=36, tube_segs=6)
    # 12 radial hour tick marks around inner perimeter
    for h_idx in range(12):
        ha = (h_idx / 12.0) * math.pi * 2.0
        tx_l = math.sin(ha) * 0.84
        ty_l = math.cos(ha) * 0.84
        b.add_box(
            m_stainless,
            sc_pt(tx_l, ty_l, 0.0),
            (0.036, 0.11, 0.045),
            rot_y=wing_ang,
            rot_z=-ha,
        )
    # Center hub & properly rotated hour/minute hands
    b.add_box(m_stainless, sc_pt(0.0, 0.0, 0.0), (0.14, 0.14, 0.14), rot_y=wing_ang)
    b.add_box(m_dark, sc_pt(0.0, 0.22, 0.05), (0.085, 0.56, 0.045), rot_y=wing_ang)
    b.add_box(m_dark, sc_pt(0.12, 0.32, 0.07), (0.044, 0.80, 0.045), rot_y=wing_ang, rot_z=-0.52)

    # 3. Rear-Right Service / Staircase Tower (+X / -Z, +16 deg) + Penthouse + Cooling Tower + RICOH Dial (F-17..F-19)
    r_ry = 0.28
    cr, sr = math.cos(r_ry), math.sin(r_ry)

    def r_pt(lx, ly, lz):
        return (8.45 + lx * cr + lz * sr, ly, -6.25 - lx * sr + lz * cr)

    b.add_box(m_rear_stone, (8.45, 15.6, -6.25), (4.9, 31.2, 7.8), rot_y=r_ry, uv_scale=(2.0, 6.0))
    # Rooftop parapet + penthouse bulkhead + cooling tower (F-18)
    b.add_box(m_rear_stone, r_pt(0.0, 32.45, -1.45), (2.65, 2.25, 3.25), rot_y=r_ry)
    b.add_box(m_spandrel, r_pt(0.32, 32.20, 1.72), (1.52, 1.56, 1.52), rot_y=r_ry)
    b.add_cylinder(m_spandrel, r_pt(0.32, 33.18, 1.72), 0.55, 0.42, segs=14, open_ended=True)
    # Rear tower slit windows, loading dock & fire standpipe (F-17)
    for f in range(1, 9):
        wy = floor_y[f] + 1.75
        b.add_box(m_dark, r_pt(2.47, wy, 0.65), (0.08, 1.44, 0.68), rot_y=r_ry)
        b.add_box(m_dark, r_pt(2.47, wy, -1.85), (0.08, 1.44, 0.68), rot_y=r_ry)
    b.add_box(m_dark, r_pt(-0.35, 1.39, -3.92), (2.58, 2.78, 0.16), rot_y=r_ry)
    b.add_box(m_fire_red, r_pt(2.50, 0.92, 2.75), (0.08, 0.52, 0.44), rot_y=r_ry)
    # RICOH WATCH textured dial + 3D metallic hands + twin dial floodlights (F-19)
    b.add_box(m_ricoh_dial, r_pt(0.10, 26.3, 3.93), (3.30, 3.30, 0.04), rot_y=r_ry)
    b.add_box(m_dark, r_pt(0.10, 26.64, 4.00), (0.12, 0.84, 0.07), rot_y=r_ry)
    b.add_box(m_dark, r_pt(0.22, 26.82, 4.04), (0.072, 1.22, 0.07), rot_y=r_ry, rot_z=-0.52)
    for side in (-1.0, 1.0):
        b.add_box(m_dark, r_pt(0.10 + side * 0.96, 28.02, 4.26), (0.14, 0.14, 0.66), rot_y=r_ry)

    # 4. Shadow Gap with Radiating Struts + Bold San-ai Script + Textured Illuminated Belt
    b.add_cylinder(m_dark, (0.0, 32.1, 0.0), 5.90, 2.2, segs=64)
    b.add_cylinder(m_dark, (0.0, 33.18, 0.0), 7.23, 0.05, segs=64)
    strut_r0, strut_y0, strut_r1, strut_y1 = 5.92, 31.30, 7.05, 32.98
    for i in range(24):
        fa = ((i + 0.5) / 24.0) * math.pi * 2.0
        sf, cf = math.sin(fa), math.cos(fa)
        b.add_tube_polyline(m_spandrel, [(sf * strut_r0, strut_y0, cf * strut_r0), (sf * strut_r1, strut_y1, cf * strut_r1)],
                            radius=0.075, radial_segs=4)
        b.add_box(m_spandrel, (sf * 6.545, 33.06, cf * 6.545), (0.13, 0.20, 1.29), rot_y=fa)
    logo_radius, logo_offset = 6.95, -0.122
    for k in range(3):
        a = k * (2.0 * math.pi / 3.0) + logo_offset
        b.add_san_ai_script(m_sanai_neon, m_dark, a, logo_radius, 32.04)

    b.add_cylinder(m_belt, (0.0, 34.15, 0.0), 7.25, 1.9, segs=64)
    joint_count = 36 if is_high else 18
    for i in range(joint_count):
        ja = (i / float(joint_count)) * math.pi * 2.0
        b.add_box(m_stainless, (math.sin(ja) * 7.262, 34.15, math.cos(ja) * 7.262), (0.028, 1.76, 0.026), rot_y=ja)
    b.add_torus(m_stainless, 33.25, 7.295, 0.065, major_segs=64, tube_segs=6)
    b.add_torus(m_stainless, 35.05, 7.295, 0.065, major_segs=64, tube_segs=6)

    # 5. Main Roof Neon Tower (35.1 - 48.0 m): Lit Panels + Vertical Neon Tubes + Star-Cell Lattice + Three-Diamonds
    drum_bot, drum_top = 35.1, 47.9
    drum_h = drum_top - drum_bot
    cols, rows = 48, 8
    row_h = drum_h / rows
    d_theta = (math.pi * 2.0) / cols

    # Lit panel drum behind the tubes
    b.add_cylinder(m_neon_panel, (0.0, drum_bot + drum_h * 0.5, 0.0), 6.92, drum_h, segs=48)

    # Vertical 3D glass neon tubes (3 per cell in high LOD; 1 per cell in standard LOD)
    tubes_per_cell = 3 if is_high else 1
    tube_segs = 6 if is_high else 5
    for r in range(rows):
        ty = drum_bot + (r + 0.5) * row_h
        for c in range(cols):
            for t_i in range(tubes_per_cell):
                off = ((t_i - 1) * 0.27) if tubes_per_cell == 3 else 0.0
                a = (c + 0.5 + off) * d_theta
                b.add_cylinder(m_neon_tube, (math.sin(a) * 7.06, ty, math.cos(a) * 7.06),
                               0.036, row_h * 0.84, segs=tube_segs, open_ended=True)

    for c in range(cols):
        a = c * d_theta
        b.add_box(m_lattice, (math.sin(a) * 7.19, drum_bot + drum_h * 0.5, math.cos(a) * 7.19),
                  (0.055, drum_h + 0.08, 0.30), rot_y=a)

    for r in range(rows + 1):
        b.add_torus(m_lattice, drum_bot + r * row_h, 7.33, 0.05, major_segs=96, tube_segs=6)

    # White star cells: each cell rises to a tip beyond the frame plane
    lattice_radius, star_depth = 7.33, 0.24
    for r in range(rows):
        y = drum_bot + (r + 0.5) * row_h
        for c in range(cols):
            b.add_star_cell(m_lattice, (c + 0.5) * d_theta, lattice_radius * math.cos(d_theta * 0.5), y,
                            2.0 * lattice_radius * math.sin(d_theta * 0.5), row_h, star_depth)

    # 3-Face Curved Mitsubishi Three-Diamonds covered with round light points
    for k in range(3):
        a = k * (2.0 * math.pi / 3.0)
        b.add_curved_three_diamond(m_diamond, a, 7.62, 43.5, length=3.80, half_w=1.10, depth=0.20,
                                   bulb_mat_idx=m_diamond_bulb, bulb_pitch=0.15)

    # 6. Rooftop Spiderweb Truss Deck & Low Roof Rod (clean crown line as in the 1963 / 1964 photos)
    b.add_cylinder(m_dark, (0.0, 47.22, 0.0), 6.90, 0.22, segs=64)
    b.add_torus(m_lattice, 47.92, 7.26, 0.14, major_segs=72, tube_segs=8)
    b.add_torus(m_lattice, 47.90, 5.85, 0.095, major_segs=56, tube_segs=6)
    b.add_torus(m_lattice, 47.90, 4.15, 0.105, major_segs=48, tube_segs=6)
    b.add_torus(m_lattice, 47.94, 2.20, 0.16, major_segs=36, tube_segs=8)
    b.add_cylinder(m_spandrel, (0.0, 47.82, 0.0), 0.90, 0.42, segs=20)
    for ang in (0.0, math.pi / 4.0, math.pi / 2.0, -math.pi / 4.0):
        b.add_box(m_lattice, (0.0, 47.92, 0.0), (4.3, 0.20, 0.18), rot_y=ang)
    for i in range(24):
        a = (i / 24.0) * math.pi * 2.0
        b.add_box(m_lattice, (math.sin(a) * 4.73, 47.90, math.cos(a) * 4.73), (0.16, 0.28, 5.06), rot_y=a)
    b.add_cylinder(m_stainless, (0.0, 48.45, 0.0), 0.06, 0.9, segs=12)

    size_bytes, vert_count, tex_count = b.write_glb(out_path)
    print(
        f"Wrote {out_path} [lod={lod}] "
        f"({size_bytes / 1024:.1f} KB, {vert_count:,} vertices, {tex_count} embedded PNG textures)"
    )


def main():
    parser = argparse.ArgumentParser(description="Build 1963 San-ai Dream Center glTF 2.0 (.glb)")
    parser.add_argument("--out", default="dist/san_ai_dream_center_1963.glb", help="Output .glb path")
    parser.add_argument("--lod", choices=["standard", "high"], default="standard",
                        help="Geometry detail level (standard or high)")
    args = parser.parse_args()
    try:
        build_san_ai_glb(args.out, lod=args.lod)
    except OSError as exc:
        print(f"Error: cannot write GLB to {args.out}: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
