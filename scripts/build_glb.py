#!/usr/bin/env python3
"""
Self-contained binary glTF 2.0 (.glb) generator for the 1963 San-ai Dream Center
& Mitsubishi Electric Roof Neon Tower (Ginza 4-chome, Tokyo).

Real-world scale: 1 unit = 1.0 meter (Y-up, ground y = 0, total height 48.0 m).
Usage:
    python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963.glb
"""

import argparse
import json
import math
import os
import struct
import numpy as np


def project_to_cylinder(lx, ly, lz, base_angle, base_radius, center_y):
    theta = base_angle + lx / base_radius
    r = base_radius + lz
    return (math.sin(theta) * r, center_y + ly, math.cos(theta) * r)


class GlbBuilder:
    def __init__(self):
        self.materials = []
        self.buckets = {}

    def add_material(self, name, base_color, metallic=0.1, roughness=0.6,
                     emissive=None, alpha_mode="OPAQUE", double_sided=False):
        mat = {
            "name": name,
            "pbrMetallicRoughness": {
                "baseColorFactor": list(base_color),
                "metallicFactor": float(metallic),
                "roughnessFactor": float(roughness),
            },
            "doubleSided": bool(double_sided),
        }
        if emissive is not None:
            mat["emissiveFactor"] = list(emissive)
        if alpha_mode != "OPAQUE":
            mat["alphaMode"] = alpha_mode
        idx = len(self.materials)
        self.materials.append(mat)
        self.buckets[idx] = []
        return idx

    def add_mesh(self, mat_idx, positions, normals, indices):
        pos = np.asarray(positions, dtype=np.float32)
        nrm = np.asarray(normals, dtype=np.float32)
        ind = np.asarray(indices, dtype=np.uint32)
        self.buckets[mat_idx].append((pos, nrm, ind))

    def add_box(self, mat_idx, center, size, rot_y=0.0, rot_z=0.0):
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        faces = [
            ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
            ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
            ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
            ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
            ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
            ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
        ]
        pos_list, nrm_list, idx_list = [], [], []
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
            for v in verts:
                pos_list.append(xform(v, is_dir=False))
                nrm_list.append(rn)
            idx_list.extend([base, base + 1, base + 2, base, base + 2, base + 3])
            base += 4
        self.add_mesh(mat_idx, pos_list, nrm_list, idx_list)

    def add_cylinder(self, mat_idx, center, radius, height, segs=36, open_ended=False):
        cx, cy, cz = center
        y0, y1 = cy - height * 0.5, cy + height * 0.5
        pos, nrm, idx = [], [], []

        for i in range(segs + 1):
            a = (i / segs) * math.pi * 2.0
            sa, ca = math.sin(a), math.cos(a)
            pos.append((cx + sa * radius, y0, cz + ca * radius))
            nrm.append((sa, 0.0, ca))
            pos.append((cx + sa * radius, y1, cz + ca * radius))
            nrm.append((sa, 0.0, ca))

        for i in range(segs):
            b = i * 2
            idx.extend([b, b + 2, b + 3, b, b + 3, b + 1])

        if not open_ended:
            top_center = len(pos)
            pos.append((cx, y1, cz))
            nrm.append((0.0, 1.0, 0.0))
            for i in range(segs + 1):
                a = (i / segs) * math.pi * 2.0
                pos.append((cx + math.sin(a) * radius, y1, cz + math.cos(a) * radius))
                nrm.append((0.0, 1.0, 0.0))
            for i in range(segs):
                idx.extend([top_center, top_center + 1 + i, top_center + 2 + i])

            bot_center = len(pos)
            pos.append((cx, y0, cz))
            nrm.append((0.0, -1.0, 0.0))
            for i in range(segs + 1):
                a = (i / segs) * math.pi * 2.0
                pos.append((cx + math.sin(a) * radius, y0, cz + math.cos(a) * radius))
                nrm.append((0.0, -1.0, 0.0))
            for i in range(segs):
                idx.extend([bot_center, bot_center + 2 + i, bot_center + 1 + i])

        self.add_mesh(mat_idx, pos, nrm, idx)

    def add_ring_disk(self, mat_idx, y, r_inner, r_outer, segs=48):
        pos, nrm, idx = [], [], []
        for i in range(segs + 1):
            a = (i / segs) * math.pi * 2.0
            sa, ca = math.sin(a), math.cos(a)
            pos.append((sa * r_inner, y, ca * r_inner))
            nrm.append((0.0, -1.0, 0.0))
            pos.append((sa * r_outer, y, ca * r_outer))
            nrm.append((0.0, -1.0, 0.0))
        for i in range(segs):
            b = i * 2
            idx.extend([b, b + 1, b + 3, b, b + 3, b + 2])
        self.add_mesh(mat_idx, pos, nrm, idx)

    def add_torus(self, mat_idx, y, major_r, tube_r, major_segs=48, tube_segs=8):
        pos, nrm, idx = [], [], []
        for i in range(major_segs + 1):
            u = (i / major_segs) * math.pi * 2.0
            su, cu = math.sin(u), math.cos(u)
            for j in range(tube_segs + 1):
                v = (j / tube_segs) * math.pi * 2.0
                sv, cv = math.sin(v), math.cos(v)
                r = major_r + tube_r * cv
                pos.append((su * r, y + tube_r * sv, cu * r))
                nrm.append((su * cv, sv, cu * cv))
        stride = tube_segs + 1
        for i in range(major_segs):
            for j in range(tube_segs):
                a = i * stride + j
                b = (i + 1) * stride + j
                idx.extend([a, b, b + 1, a, b + 1, a + 1])
        self.add_mesh(mat_idx, pos, nrm, idx)

    def add_tube_polyline(self, mat_idx, points_3d, radius=0.044, radial_segs=6):
        pts = [np.asarray(p, dtype=np.float32) for p in points_3d]
        if len(pts) < 2:
            return
        pos, nrm, idx = [], [], []
        for i, p in enumerate(pts):
            if i == 0:
                tangent = pts[1] - pts[0]
            elif i == len(pts) - 1:
                tangent = pts[-1] - pts[-2]
            else:
                tangent = pts[i + 1] - pts[i - 1]
            tn = np.linalg.norm(tangent)
            tangent = tangent / (tn if tn > 1e-6 else 1.0)
            up = np.array([0.0, 1.0, 0.0], dtype=np.float32)
            if abs(np.dot(tangent, up)) > 0.92:
                up = np.array([1.0, 0.0, 0.0], dtype=np.float32)
            side1 = np.cross(tangent, up)
            side1 /= np.linalg.norm(side1)
            side2 = np.cross(tangent, side1)

            for j in range(radial_segs + 1):
                a = (j / radial_segs) * math.pi * 2.0
                d = math.cos(a) * side1 + math.sin(a) * side2
                pos.append(tuple(p + d * radius))
                nrm.append(tuple(d))
        stride = radial_segs + 1
        for i in range(len(pts) - 1):
            for j in range(radial_segs):
                a = i * stride + j
                b = (i + 1) * stride + j
                idx.extend([a, b, b + 1, a, b + 1, a + 1])
        self.add_mesh(mat_idx, pos, nrm, idx)

    def add_curved_three_diamond(self, mat_idx, angle_y, radius, center_y,
                                 length=3.38, half_w=1.12, depth=0.34, subs=8):
        for k in range(3):
            rz = -k * (2.0 * math.pi / 3.0)
            cz_r, sz_r = math.cos(rz), math.sin(rz)

            def rhombus_xy(u, v):
                x0 = (v - u) * half_w
                y0 = (u + v) * (length * 0.5)
                return (x0 * cz_r - y0 * sz_r, x0 * sz_r + y0 * cz_r)

            pos, nrm, idx = [], [], []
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
            wb = len(pos)
            for u, v in perim:
                lx, ly = rhombus_xy(u, v)
                theta = angle_y + lx / radius
                pos.append(project_to_cylinder(lx, ly, 0.0, angle_y, radius, center_y))
                nrm.append((math.sin(theta), 0.0, math.cos(theta)))
                pos.append(project_to_cylinder(lx, ly, depth, angle_y, radius, center_y))
                nrm.append((math.sin(theta), 0.0, math.cos(theta)))
            for m in range(len(perim) - 1):
                b0 = wb + m * 2
                b1 = wb + (m + 1) * 2
                idx.extend([b0, b1, b1 + 1, b0, b1 + 1, b0 + 1])

            self.add_mesh(mat_idx, pos, nrm, idx)

    def add_san_ai_neon_3d(self, mat_idx, base_angle, collar_radius, center_y):
        strokes = [
            [(-1.08, 0.56), (-1.22, 0.66), (-1.44, 0.62), (-1.54, 0.44), (-1.46, 0.22),
             (-1.22, 0.06), (-1.06, -0.14), (-1.12, -0.38), (-1.36, -0.50), (-1.66, -0.46), (-1.78, -0.30)],
            [(-0.58, 0.14), (-0.76, 0.18), (-0.92, 0.02), (-0.94, -0.22), (-0.80, -0.34),
             (-0.62, -0.20), (-0.52, 0.12), (-0.58, -0.28), (-0.44, -0.32)],
            [(-0.36, 0.14), (-0.42, -0.32), (-0.38, -0.02), (-0.20, 0.16), (-0.08, 0.06),
             (-0.14, -0.32), (0.02, -0.28)],
            [(0.14, -0.05), (0.36, -0.02)],
            [(0.86, 0.14), (0.68, 0.18), (0.52, 0.02), (0.50, -0.22), (0.64, -0.34),
             (0.82, -0.20), (0.92, 0.12), (0.86, -0.28), (1.02, -0.30)],
            [(1.22, 0.16), (1.14, -0.26), (1.26, -0.32), (1.40, -0.22)],
        ]
        neon_r = collar_radius + 0.16
        for pts in strokes:
            pts3d = [project_to_cylinder(lx, ly, 0.0, base_angle, neon_r, center_y) for lx, ly in pts]
            self.add_tube_polyline(mat_idx, pts3d, radius=0.044, radial_segs=6)
        dp = project_to_cylinder(1.26, 0.36, 0.0, base_angle, neon_r, center_y)
        self.add_cylinder(mat_idx, dp, 0.06, 0.08, segs=8)

    def write_glb(self, out_path):
        bin_chunks = bytearray()
        buffer_views = []
        accessors = []
        primitives = []

        def push_bytes(raw: bytes, target: int):
            while len(bin_chunks) % 4 != 0:
                bin_chunks.append(0)
            offset = len(bin_chunks)
            bin_chunks.extend(raw)
            bv_idx = len(buffer_views)
            buffer_views.append({
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
                "target": target,
            })
            return bv_idx

        for mat_idx, items in self.buckets.items():
            if not items:
                continue
            pos_all, nrm_all, idx_all = [], [], []
            v_offset = 0
            for p, n, ind in items:
                pos_all.append(p)
                nrm_all.append(n)
                idx_all.append(ind + v_offset)
                v_offset += len(p)

            pos_arr = np.vstack(pos_all).astype(np.float32)
            nrm_arr = np.vstack(nrm_all).astype(np.float32)
            idx_arr = np.concatenate(idx_all).astype(np.uint32)

            bv_pos = push_bytes(pos_arr.tobytes(), 34962)
            bv_nrm = push_bytes(nrm_arr.tobytes(), 34962)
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
            acc_idx = len(accessors)
            accessors.append({
                "bufferView": bv_idx,
                "componentType": 5125,
                "count": int(len(idx_arr)),
                "type": "SCALAR",
            })

            primitives.append({
                "attributes": {"POSITION": acc_pos, "NORMAL": acc_nrm},
                "indices": acc_idx,
                "material": mat_idx,
            })

        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)

        gltf = {
            "asset": {
                "version": "2.0",
                "generator": "san-ai-dream-center-neon/scripts/build_glb.py",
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

        return total_len, sum(a["count"] for a in accessors if a["type"] == "VEC3") // 2


def build_san_ai_glb(out_path):
    b = GlbBuilder()

    m_stainless = b.add_material("StainlessSteel", [0.85, 0.87, 0.90, 1.0], metallic=0.88, roughness=0.20)
    m_spandrel = b.add_material("SpandrelMetal", [0.64, 0.68, 0.72, 1.0], metallic=0.66, roughness=0.30)
    m_glass = b.add_material("CurvedGlass", [0.76, 0.85, 0.93, 0.28], metallic=0.1, roughness=0.06,
                             alpha_mode="BLEND", double_sided=True)
    m_concrete = b.add_material("ConcreteSlab", [0.79, 0.76, 0.72, 1.0], metallic=0.05, roughness=0.82)
    m_core = b.add_material("CenterCore", [0.49, 0.48, 0.45, 1.0], metallic=0.08, roughness=0.78)
    m_luminous = b.add_material("LuminousCeiling2000lx", [1.0, 0.96, 0.85, 1.0], metallic=0.0, roughness=0.35,
                                emissive=[1.0, 0.85, 0.55], double_sided=True)
    m_dark = b.add_material("DarkCollarMetal", [0.10, 0.11, 0.13, 1.0], metallic=0.58, roughness=0.40)
    m_sanai_neon = b.add_material("SanAiRedNeon", [1.0, 0.23, 0.18, 1.0], metallic=0.08, roughness=0.2,
                                  emissive=[1.0, 0.15, 0.10])
    m_belt = b.add_material("IlluminatedBelt", [0.96, 0.95, 0.91, 1.0], metallic=0.05, roughness=0.34,
                            emissive=[0.85, 0.82, 0.76])
    m_lattice = b.add_material("LatticeAluminum", [0.93, 0.94, 0.94, 1.0], metallic=0.38, roughness=0.38)
    m_neon_red = b.add_material("NeonDrumRed", [1.0, 0.20, 0.10, 1.0], metallic=0.0, roughness=0.3,
                                emissive=[1.0, 0.18, 0.08])
    m_diamond = b.add_material("MitsubishiThreeDiamond", [1.0, 0.48, 0.10, 1.0], metallic=0.30, roughness=0.44,
                               emissive=[1.0, 0.45, 0.08])
    m_rear_stone = b.add_material("RearWingStone", [0.60, 0.58, 0.54, 1.0], metallic=0.05, roughness=0.84)
    m_bronze = b.add_material("KoiKorinBronze", [0.45, 0.34, 0.22, 1.0], metallic=0.82, roughness=0.30)
    m_black_mirror = b.add_material("ConvexBlackMirror", [0.03, 0.04, 0.06, 1.0], metallic=0.96, roughness=0.05)
    m_car_body = b.add_material("ShowroomCarBody", [0.78, 0.80, 0.78, 1.0], metallic=0.55, roughness=0.30)

    floor_y = [0.0, 4.2, 7.7, 11.1, 14.4, 17.7, 21.0, 24.3, 27.6, 31.0]

    # 1. Center Core & 9 Floors + 2,000-lux Radial Luminous Ceilings + Curved Inner Stairs
    b.add_cylinder(m_core, (0.0, 15.5, 0.0), 2.20, 31.0, segs=36)
    for f in range(9):
        yb, yt = floor_y[f], floor_y[f + 1]
        b.add_cylinder(m_concrete, (0.0, yb + 0.17, 0.0), 6.82, 0.34, segs=48)
        b.add_cylinder(m_spandrel, (0.0, yb + 0.26, 0.0), 7.12, 0.52, segs=48, open_ended=True)
        b.add_torus(m_stainless, yb + 0.52, 7.155, 0.028, major_segs=48, tube_segs=6)
        b.add_ring_disk(m_luminous, yt - 0.22, 2.42, 6.64, segs=48)
        b.add_torus(m_stainless, yb + (yt - yb) * 0.52, 7.12, 0.030, major_segs=48, tube_segs=6)

        for i in range(12):
            a = (i / 12.0) * math.pi * 2.0
            b.add_box(m_stainless, (math.sin(a) * 4.5, yt - 0.27, math.cos(a) * 4.5), (0.045, 0.11, 4.1), rot_y=a)

        if f in (3, 5, 7):
            sa = -0.42 * math.pi if f == 3 else (0.12 * math.pi if f == 5 else -0.22 * math.pi)
            for s in range(12):
                fr = (s + 0.5) / 12.0
                ang = sa + fr * 0.72
                b.add_box(m_concrete, (math.sin(ang) * 3.25, yb + 0.34 + fr * (yt - yb), math.cos(ang) * 3.25),
                          (0.95, 0.08, 0.32), rot_y=ang + math.pi / 2)

    b.add_box(m_car_body, (3.2, 0.98, 3.6), (1.48, 0.60, 3.80), rot_y=0.65)
    b.add_box(m_car_body, (-2.9, 5.18, 3.8), (1.48, 0.60, 3.80), rot_y=-0.55)
    b.add_cylinder(m_spandrel, (0.0, 30.85, 0.0), 7.16, 0.45, segs=48)

    # 24 Compound T-Fin Stainless Mullions & Curved Glass Curtain Wall
    for i in range(24):
        a = (i / 24.0) * math.pi * 2.0
        b.add_box(m_stainless, (math.sin(a) * 7.08, 15.5, math.cos(a) * 7.08), (0.11, 31.0, 0.16), rot_y=a)
        b.add_box(m_stainless, (math.sin(a) * 7.16, 15.5, math.cos(a) * 7.16), (0.042, 31.0, 0.24), rot_y=a)
    b.add_cylinder(m_glass, (0.0, 15.5, 0.0), 7.04, 30.6, segs=48, open_ended=True)

    # 1F Entrance Portal
    b.add_box(m_stainless, (0.0, 2.75, 7.28), (3.2, 0.24, 0.55))
    b.add_box(m_stainless, (-1.55, 1.38, 7.20), (0.14, 2.75, 0.35))
    b.add_box(m_stainless, (1.55, 1.38, 7.20), (0.14, 2.75, 0.35))

    # Symmetrical 4-Story Folding-Screen Wing Walls (y = 0..14.4 m, ±30 deg) + Bronze/Black-Mirror Facade + Sky Clock
    wing_ang = 0.52
    ax0, az0 = 7.10 * math.sin(math.radians(82.0)), 7.10 * math.cos(math.radians(82.0))
    for d in (1.0, -1.0):
        ry = d * wing_ang
        lx, lz = d * 2.75, -0.39
        wx = d * ax0 + lx * math.cos(ry) + lz * math.sin(ry)
        wz = az0 - lx * math.sin(ry) + lz * math.cos(ry)
        b.add_box(m_rear_stone, (wx, 7.2, wz), (5.5, 14.4, 0.78), rot_y=ry)
        # Front black-mirror backing + staggered bronze rectangular lattice ribs (8 cols x 8 staggered rows)
        mlx, mlz = d * 2.75, 0.04
        mx = d * ax0 + mlx * math.cos(ry) + mlz * math.sin(ry)
        mz = az0 - mlx * math.sin(ry) + mlz * math.cos(ry)
        b.add_box(m_black_mirror, (mx, 7.2, mz), (5.3, 14.1, 0.06), rot_y=ry)
        b.add_box(m_bronze, (wx, 14.48, wz), (5.64, 0.20, 0.94), rot_y=ry)
        cw = 5.26 / 8.0
        ch = 14.16 / 8.0
        for ci in range(9):
            rlx, rlz = d * (0.12 + ci * cw), 0.075
            rx = d * ax0 + rlx * math.cos(ry) + rlz * math.sin(ry)
            rz = az0 - rlx * math.sin(ry) + rlz * math.cos(ry)
            b.add_box(m_bronze, (rx, 7.2, rz), (0.075, 14.4, 0.11), rot_y=ry)
        for ci in range(8):
            hlx, hlz = d * (0.12 + (ci + 0.5) * cw), 0.075
            hx = d * ax0 + hlx * math.cos(ry) + hlz * math.sin(ry)
            hz = az0 - hlx * math.sin(ry) + hlz * math.cos(ry)
            offs = [(r + 0.5) * ch for r in range(8)] if (ci % 2 == 1) else [r * ch for r in range(1, 8)]
            for hy in offs:
                b.add_box(m_bronze, (hx, 0.12 + hy, hz), (cw - 0.04, 0.135, 0.105), rot_y=ry)
        # Outer vertical flagpole
        flx, flz = d * 5.18, -0.39
        fx = d * ax0 + flx * math.cos(ry) + flz * math.sin(ry)
        fz = az0 - flx * math.sin(ry) + flz * math.cos(ry)
        b.add_cylinder(m_stainless, (fx, 16.3, fz), 0.04, 3.8, segs=8)
    # 3F-4F Sky Clock perched upright on 3F-4F canopy (y = 11.1 m -> center 12.18 m, +30 deg)
    clx, clz = 1.85, 0.62
    cx = ax0 + clx * math.cos(wing_ang) + clz * math.sin(wing_ang)
    cz = az0 - clx * math.sin(wing_ang) + clz * math.cos(wing_ang)
    b.add_cylinder(m_stainless, (cx, 12.18, cz), 0.96, 0.12, segs=24, open_ended=True)

    # Rear-Right Service / Staircase Tower (+X / -Z, rotated +16 deg) + rooftop bulkhead
    r_ry = 0.28
    b.add_box(m_rear_stone, (8.45, 15.6, -6.25), (4.9, 31.2, 7.8), rot_y=r_ry)
    b.add_box(m_rear_stone, (8.45 - 1.2 * math.sin(r_ry), 31.88, -6.25 - 1.2 * math.cos(r_ry)), (2.5, 1.35, 3.2), rot_y=r_ry)
    h_lx, h_lz = 0.10, 3.98
    hx = 8.45 + h_lx * math.cos(r_ry) + h_lz * math.sin(r_ry)
    hz = -6.25 - h_lx * math.sin(r_ry) + h_lz * math.cos(r_ry)
    b.add_box(m_dark, (hx, 26.64, hz), (0.12, 0.84, 0.08), rot_y=r_ry)
    b.add_box(m_dark, (hx + 0.02, 26.82, hz + 0.04), (0.072, 1.22, 0.08), rot_y=r_ry, rot_z=-0.52)

    # 2. Recessed Fluted San-ai Dark Collar + 3D Cursive Neon Logo + Belt
    b.add_cylinder(m_dark, (0.0, 32.1, 0.0), 6.85, 2.2, segs=64)
    for k in range(3):
        a = k * (2.0 * math.pi / 3.0)
        b.add_san_ai_neon_3d(m_sanai_neon, a, 6.85, 32.06)

    b.add_cylinder(m_belt, (0.0, 34.15, 0.0), 7.36, 1.9, segs=64)
    b.add_torus(m_stainless, 33.25, 7.405, 0.065, major_segs=64, tube_segs=6)
    b.add_torus(m_stainless, 35.05, 7.405, 0.065, major_segs=64, tube_segs=6)

    # 3. Main Roof Neon Tower (35.1 - 48.0 m)
    drum_bot, drum_top = 35.1, 47.9
    drum_h = drum_top - drum_bot
    cols, rows = 36, 12
    row_h = drum_h / rows
    d_theta = (math.pi * 2.0) / cols

    b.add_cylinder(m_neon_red, (0.0, drum_bot + drum_h * 0.5, 0.0), 7.12, drum_h, segs=48)

    for c in range(cols):
        a = c * d_theta
        b.add_box(m_lattice, (math.sin(a) * 7.32, drum_bot + drum_h * 0.5, math.cos(a) * 7.32),
                  (0.092, drum_h + 0.12, 0.42), rot_y=a)

    for r in range(rows + 1):
        b.add_torus(m_lattice, drum_bot + r * row_h, 7.46, 0.06, major_segs=72, tube_segs=6)

    outer_w = 2.0 * 7.46 * math.tan(d_theta * 0.5)
    diag_len = math.hypot(outer_w * 0.92, row_h * 0.92)
    diag_ang = math.atan2(row_h, outer_w)
    for r in range(rows):
        y = drum_bot + (r + 0.5) * row_h
        for c in range(cols):
            a = (c + 0.5) * d_theta
            px, pz = math.sin(a) * 7.40, math.cos(a) * 7.40
            b.add_box(m_lattice, (px, y, pz), (diag_len, 0.040, 0.22), rot_y=a, rot_z=diag_ang)
            b.add_box(m_lattice, (px, y, pz), (diag_len, 0.040, 0.22), rot_y=a, rot_z=-diag_ang)
            b.add_box(m_lattice, (px, y, pz), (0.038, row_h * 0.94, 0.18), rot_y=a)
            b.add_box(m_lattice, (px, y, pz), (outer_w * 0.94, 0.038, 0.18), rot_y=a)

    for k in range(3):
        a = k * (2.0 * math.pi / 3.0)
        b.add_curved_three_diamond(m_diamond, a, 7.56, 43.75, length=3.38, half_w=1.12, depth=0.34)

    # Concentric 4-Ring 24-Spoke Spiderweb Roof Truss Deck (matching 4.pdf aerial!)
    b.add_cylinder(m_dark, (0.0, 47.22, 0.0), 7.06, 0.22, segs=64)
    b.add_torus(m_lattice, 47.92, 7.38, 0.14, major_segs=72, tube_segs=8)
    b.add_torus(m_lattice, 47.90, 5.85, 0.095, major_segs=56, tube_segs=6)
    b.add_torus(m_lattice, 47.90, 4.15, 0.105, major_segs=48, tube_segs=6)
    b.add_torus(m_lattice, 47.94, 2.20, 0.16, major_segs=36, tube_segs=8)
    b.add_cylinder(m_spandrel, (0.0, 47.82, 0.0), 0.90, 0.42, segs=20)
    for ang in (0.0, math.pi / 4.0, math.pi / 2.0, -math.pi / 4.0):
        b.add_box(m_lattice, (0.0, 47.92, 0.0), (4.3, 0.20, 0.18), rot_y=ang)
    for i in range(24):
        a = (i / 24.0) * math.pi * 2.0
        b.add_box(m_lattice, (math.sin(a) * 4.76, 47.90, math.cos(a) * 4.76), (0.16, 0.28, 5.23), rot_y=a)

    b.add_torus(m_stainless, 48.50, 7.24, 0.032, major_segs=48, tube_segs=6)
    b.add_torus(m_stainless, 49.00, 7.24, 0.032, major_segs=48, tube_segs=6)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + math.pi / 6.0
        b.add_box(m_spandrel, (math.sin(a) * 6.81, 48.52, math.cos(a) * 6.81), (0.24, 1.05, 0.24), rot_y=a)
    b.add_cylinder(m_stainless, (0.0, 49.3, 0.0), 0.07, 2.6, segs=12)

    size_bytes, vert_count = b.write_glb(out_path)
    print(f"Wrote {out_path} ({size_bytes / 1024:.1f} KB, ~{vert_count:,} vertices)")


def main():
    parser = argparse.ArgumentParser(description="Build 1963 San-ai Dream Center glTF 2.0 (.glb)")
    parser.add_argument("--out", default="dist/san_ai_dream_center_1963.glb", help="Output .glb path")
    args = parser.parse_args()
    build_san_ai_glb(args.out)


if __name__ == "__main__":
    main()
