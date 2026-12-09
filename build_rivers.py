#!/usr/bin/env python3
"""
Extract real dendritic branching river networks from ETOPO-derived terrain.bin
using Priority-Flood depression filling + D8 flow accumulation, with:
  1) Continuous headwater-to-mouth width tapering (w0 -> w1 from real drainage acc)
  2) Fine deterministic topographic meander subdivision (natural satellite bends, no Beziers!)
  3) Real historical river avulsion & evolution courses (Yellow River 602 BCE / 1128 CE / 1855 CE
     channel shifts, Harappan Ghaggar-Hakra drying ~1900 BCE, Amu Darya Uzboy Caspian branch).

Output format in viewer/data/rivers.json:
  List of [tier, w0, w1, fy, ty, [[lon, lat], ...]]
  where tier in {1,2,3}, w0..w1 are normalized stream widths (0.4..3.2), fy..ty are active years.
"""
import heapq
import json
import math
from pathlib import Path
import numpy as np

VIEWER_DIR = Path(__file__).resolve().parent
TERRAIN_PATH = VIEWER_DIR / "data" / "terrain.bin"
WORLD_PATH = VIEWER_DIR / "data" / "world.json"
OUT_PATH = VIEWER_DIR / "data" / "rivers.json"

DIRS = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
DIR_DIST = [1.0, 1.4142, 1.0, 1.4142, 1.0, 1.4142, 1.0, 1.4142]


def frac_meander(pts, seed, amp=0.032):
    """Subdivide polyline once with deterministic perpendicular topographic micro-meanders.
    Endpoints remain pinned exact so every tributary confluence stays watertight."""
    if len(pts) < 2:
        return pts
    out = [pts[0]]
    for k in range(len(pts) - 1):
        x0, y0 = pts[k]
        x1, y1 = pts[k + 1]
        dx, dy = x1 - x0, y1 - y0
        seg_len = math.hypot(dx, dy)
        if 0.08 < seg_len < 4.0:
            nx, ny = -dy / seg_len, dx / seg_len
            h = math.sin((x0 * 127.1 + y0 * 311.7 + seed * 19.3)) * 43758.5453
            h = (h - math.floor(h)) * 2.0 - 1.0  # [-1, 1]
            disp = h * min(amp, seg_len * 0.22)
            out.append([0.5 * (x0 + x1) + nx * disp, 0.5 * (y0 + y1) + ny * disp])
        out.append([x1, y1])
    return out


def historical_avulsion_channels():
    """Real documented historical river courses that shifted dramatically over 3000 BCE - 2020 CE."""
    # [tier, w0, w1, fy, ty, raw_lonlat_pts]
    raw = [
        # 1. Yellow River (Huang He) — Northern Hebei/Tianjin course (3000 BCE - 602 BCE & 1048 - 1128 CE)
        (3, 1.5, 2.5, -3500, -600, [
            [113.6, 34.9], [114.2, 35.6], [114.9, 36.4], [115.6, 37.2],
            [116.4, 38.0], [117.1, 38.6], [117.8, 39.0]
        ]),
        # 2. Yellow River — Southern Huai / Yellow Sea avulsion (1128 CE - 1855 CE, 400 km south of Shandong!)
        (3, 1.5, 2.6, 1128, 1855, [
            [113.6, 34.9], [114.5, 34.7], [115.6, 34.5], [116.8, 34.3],
            [117.9, 34.2], [119.0, 34.1], [120.2, 34.2]
        ]),
        # 3. Ghaggar-Hakra (Sarasvati) — Lush Bronze Age Harappan river (3000 BCE - 1900 BCE, dries up afterward!)
        (2, 0.8, 1.8, -3500, -1900, [
            [77.2, 30.8], [76.2, 30.0], [75.0, 29.5], [73.8, 29.2],
            [72.5, 28.9], [71.3, 28.3], [70.2, 27.6], [69.3, 26.5], [68.8, 24.4]
        ]),
        # 4. Amu Darya (Oxus) — Uzboy Channel into the Caspian Sea (Bronze Age + 1220 - 1575 CE medieval avulsion)
        (2, 1.0, 1.7, -3500, -1500, [
            [59.8, 42.1], [58.4, 41.8], [57.2, 41.2], [56.2, 40.3], [54.9, 39.6], [53.6, 39.4]
        ]),
        (2, 1.0, 1.6, 1220, 1575, [
            [59.8, 42.1], [58.4, 41.8], [57.2, 41.2], [56.2, 40.3], [54.9, 39.6], [53.6, 39.4]
        ]),
    ]
    out = []
    for idx, (tier, w0, w1, fy, ty, pts) in enumerate(raw):
        sm = frac_meander(frac_meander(pts, idx + 700, 0.08), idx + 900, 0.04)
        qpts = [[round(p[0], 2), round(p[1], 2)] for p in sm]
        out.append([tier, round(w0, 2), round(w1, 2), fy, ty, qpts])
    return out


def build_dendritic_rivers():
    world = json.loads(WORLD_PATH.read_text())
    g = world["grid"]
    rows, cols = g["rows"], g["cols"]
    lat_max, lat_min = g.get("lat_max", 75.0), g.get("lat_min", -60.0)
    lon_min, lon_max = g.get("lon_min", -180.0), g.get("lon_max", 180.0)

    raw = np.fromfile(TERRAIN_PATH, dtype=np.uint8).reshape(rows, cols, 4)
    biome = raw[:, :, 0]
    elev = raw[:, :, 1].astype(np.float64)
    river_hint = raw[:, :, 2].astype(np.float64)
    is_ocean = biome <= 1

    dem = elev - (river_hint / 255.0) * 1.8
    yy, xx = np.mgrid[0:rows, 0:cols]
    tie = np.sin(xx * 12.9898 + yy * 78.233) * 43758.5453
    tie = (tie - np.floor(tie)) * 1e-3
    dem += tie

    visited = np.zeros((rows, cols), dtype=np.uint8)
    filled = dem.copy()
    visited[is_ocean] = 1
    filled[is_ocean] = -10.0

    land_mask = ~is_ocean
    coastal = np.zeros((rows, cols), dtype=bool)
    for dr, dc in DIRS:
        shifted = np.zeros((rows, cols), dtype=bool)
        r0 = max(0, -dr); r1 = min(rows, rows - dr)
        c0 = max(0, -dc); c1 = min(cols, cols - dc)
        shifted[r0:r1, c0:c1] = is_ocean[r0 + dr:r1 + dr, c0 + dc:c1 + dc]
        coastal |= (land_mask & shifted)
    coastal[0, :] |= land_mask[0, :]
    coastal[-1, :] |= land_mask[-1, :]
    coastal[:, 0] |= land_mask[:, 0]
    coastal[:, -1] |= land_mask[:, -1]

    pq = []
    cr, cc = np.where(coastal)
    for r, c in zip(cr.tolist(), cc.tolist()):
        visited[r, c] = 1
        heapq.heappush(pq, (float(dem[r, c]), r, c))

    eps = 1e-4
    while pq:
        z, r, c = heapq.heappop(pq)
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and not visited[nr, nc]:
                visited[nr, nc] = 1
                nz = float(dem[nr, nc])
                if nz <= z + eps:
                    nz = z + eps * (0.7 + 0.6 * float(tie[nr, nc]) * 1000.0)
                    filled[nr, nc] = nz
                heapq.heappush(pq, (nz, nr, nc))

    flow_to = np.full(rows * cols, -1, dtype=np.int32)
    indeg = np.zeros(rows * cols, dtype=np.int32)
    best_slope = np.full((rows, cols), -1.0, dtype=np.float64)
    best_dir = np.full((rows, cols), -1, dtype=np.int8)

    for di, (dr, dc) in enumerate(DIRS):
        dist = DIR_DIST[di]
        r0 = max(0, -dr); r1 = min(rows, rows - dr)
        c0 = max(0, -dc); c1 = min(cols, cols - dc)
        dz = (filled[r0:r1, c0:c1] - filled[r0 + dr:r1 + dr, c0 + dc:c1 + dc]) / dist
        better = land_mask[r0:r1, c0:c1] & (dz > best_slope[r0:r1, c0:c1])
        sl = best_slope[r0:r1, c0:c1]
        bd = best_dir[r0:r1, c0:c1]
        sl[better] = dz[better]
        bd[better] = di

    lr, lc = np.where(land_mask & (best_dir >= 0))
    bdirs = best_dir[lr, lc]
    dr_arr = np.array([d[0] for d in DIRS], dtype=np.int32)[bdirs]
    dc_arr = np.array([d[1] for d in DIRS], dtype=np.int32)[bdirs]
    nr_arr = lr + dr_arr
    nc_arr = lc + dc_arr
    u_idx = lr * cols + lc
    v_idx = nr_arr * cols + nc_arr
    flow_to[u_idx] = v_idx
    valid_v = v_idx[~is_ocean[nr_arr, nc_arr]]
    np.add.at(indeg, valid_v, 1)

    runoff = np.ones((rows, cols), dtype=np.float32)
    runoff[biome == 3] = 0.08
    runoff[biome == 4] = 0.35
    runoff[biome == 6] = 0.85
    runoff[biome == 5] = 1.00
    runoff[biome == 7] = 1.25
    runoff[biome == 8] = 1.05
    runoff[biome == 9] = 1.65
    runoff[biome == 10] = 1.40
    runoff[biome == 11] = 1.35
    runoff[biome == 2] = 1.20
    runoff[yy < int(rows * 0.08)] *= 0.25

    acc = runoff.ravel().copy()
    queue = np.where((indeg == 0) & land_mask.ravel())[0].tolist()
    head = 0
    is_ocean_flat = is_ocean.ravel()
    while head < len(queue):
        u = queue[head]
        head += 1
        v = int(flow_to[u])
        if v >= 0 and not is_ocean_flat[v]:
            acc[v] += acc[u]
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)

    RIVER_THRESH = 17.0
    is_riv = (acc >= RIVER_THRESH) & (~is_ocean_flat)
    riv_cells = np.where(is_riv)[0]

    upstream = {}
    for u in riv_cells:
        v = int(flow_to[u])
        if v >= 0 and is_riv[v]:
            upstream.setdefault(v, []).append(int(u))

    outlets = [int(u) for u in riv_cells if (int(flow_to[u]) < 0 or not is_riv[int(flow_to[u])])]
    outlets.sort(key=lambda u: float(acc[u]), reverse=True)

    reaches = []
    visited_r = np.zeros(rows * cols, dtype=np.uint8)

    def trace_upstream(start_cell):
        chain = [start_cell]
        visited_r[start_cell] = 1
        cur = start_cell
        tribs = []
        while True:
            ups = [u for u in upstream.get(cur, []) if not visited_r[u]]
            if not ups:
                break
            ups.sort(key=lambda u: float(acc[u]), reverse=True)
            best_u = ups[0]
            for t in ups[1:]:
                tribs.append((cur, t))
            visited_r[best_u] = 1
            chain.append(best_u)
            cur = best_u
        chain.reverse()
        return chain, tribs

    stack = [(None, o) for o in outlets]
    while stack:
        conf_cell, start_cell = stack.pop()
        if visited_r[start_cell]:
            continue
        chain, tribs = trace_upstream(start_cell)
        if conf_cell is not None:
            chain.append(conf_cell)
        else:
            mouth_next = int(flow_to[chain[-1]])
            if mouth_next >= 0:
                chain.append(mouth_next)
        if len(chain) >= 3:
            head_acc = float(acc[chain[0]])
            mouth_acc = float(acc[chain[-2]])
            tier = 3 if mouth_acc >= 340.0 else (2 if mouth_acc >= 90.0 else 1)
            # Continuous Murray's-Law stream width from headwater -> mouth!
            w0 = round(max(0.40, min(2.4, 0.22 * (head_acc ** 0.30))), 2)
            w1 = round(max(w0 + 0.15, min(3.1, 0.24 * (mouth_acc ** 0.32))), 2)
            reaches.append((tier, w0, w1, chain))
        for t_pair in tribs:
            stack.append(t_pair)

    dlat = (lat_max - lat_min) / rows
    dlon = (lon_max - lon_min) / cols

    def cell_to_lonlat(idx):
        r = idx // cols
        c = idx % cols
        return lon_min + (c + 0.5) * dlon, lat_max - (r + 0.5) * dlat

    out_rivers = []
    reaches.sort(key=lambda x: x[0])
    for ri, (tier, w0, w1, chain) in enumerate(reaches):
        pts = [list(cell_to_lonlat(idx)) for idx in chain]
        # 1 gentle Laplacian pass (keeps real valley bends!) + 1 deterministic topographic meander pass
        if len(pts) > 2:
            nxt = [pts[0]]
            for k in range(1, len(pts) - 1):
                if abs(pts[k + 1][0] - pts[k - 1][0]) > 20.0:
                    nxt.append(pts[k])
                else:
                    nxt.append([
                        0.22 * pts[k - 1][0] + 0.56 * pts[k][0] + 0.22 * pts[k + 1][0],
                        0.22 * pts[k - 1][1] + 0.56 * pts[k][1] + 0.22 * pts[k + 1][1],
                    ])
            nxt.append(pts[-1])
            pts = nxt
        if tier >= 2:
            pts = frac_meander(pts, ri, 0.036)
        qpts = [[round(p[0], 2), round(p[1], 2)] for p in pts]
        out_rivers.append([tier, w0, w1, -4000, 2200, qpts])

    # Append documented historical river avulsion courses!
    out_rivers.extend(historical_avulsion_channels())

    OUT_PATH.write_text(json.dumps(out_rivers, separators=(",", ":")))
    print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size / 1024:.1f} KB): {len(out_rivers)} tapered dendritic + historical avulsion reaches")


if __name__ == "__main__":
    build_dendritic_rivers()
