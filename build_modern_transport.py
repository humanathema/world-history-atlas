#!/usr/bin/env python3
"""
Parse real Natural Earth 10m Railroads (ne_10m_railroads.shp) and Major Roads
(ne_10m_roads.shp) directly into a compact, polity-tinteable viewer layer
(viewer/data/modern_transport.json).

Each entry is [tier, [[lon, lat], ...]] where:
  tier 1 = major inter-regional rail trunk (emerges 1845-1890 CE)
  tier 2 = dense regional rail network (emerges 1885-1930 CE)
  tier 3 = modern expressway / major highway network (emerges 1935-2020 CE)
"""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAIL_SHP = ROOT / "data" / "raw" / "transport" / "railroads" / "ne_10m_railroads.shp"
ROAD_SHP = ROOT / "data" / "raw" / "transport" / "roads" / "ne_10m_roads.shp"
OUT_PATH = Path(__file__).resolve().parent / "data" / "modern_transport.json"


def simplify(pl, tol=0.08):
    if len(pl) <= 2:
        return pl
    x0, y0 = pl[0]
    x1, y1 = pl[-1]
    dx, dy = x1 - x0, y1 - y0
    denom = math.hypot(dx, dy)
    max_d, idx = -1.0, 0
    for i in range(1, len(pl) - 1):
        px, py = pl[i]
        d = math.hypot(px - x0, py - y0) if denom < 1e-9 else abs((px - x0) * dy - (py - y0) * dx) / denom
        if d > max_d:
            max_d, idx = d, i
    if max_d > tol:
        left = simplify(pl[:idx + 1], tol)
        right = simplify(pl[idx:], tol)
        return left[:-1] + right
    return [pl[0], pl[-1]]


def parse_shp_polylines(shp_path, min_len_deg=0.22, tol=0.08, max_count=9000):
    out = []
    if not shp_path.exists():
        return out
    with open(shp_path, "rb") as f:
        f.seek(100)
        while True:
            rh = f.read(8)
            if len(rh) < 8:
                break
            _, rlen = struct.unpack(">ii", rh)
            rec = f.read(rlen * 2)
            if len(rec) < 44:
                continue
            stype = struct.unpack("<i", rec[:4])[0]
            if stype not in (3, 13, 23):
                continue
            nparts, npts = struct.unpack("<ii", rec[36:44])
            parts = list(struct.unpack(f"<{nparts}i", rec[44:44 + 4 * nparts]))
            pts_off = 44 + 4 * nparts
            coords = struct.unpack(f"<{2 * npts}d", rec[pts_off:pts_off + 16 * npts])
            parts.append(npts)
            for pi in range(nparts):
                s, e = parts[pi], parts[pi + 1]
                if e - s < 2:
                    continue
                pl = [(coords[2 * k], coords[2 * k + 1]) for k in range(s, e)]
                tot = sum(math.hypot(pl[k + 1][0] - pl[k][0], pl[k + 1][1] - pl[k][1]) for k in range(len(pl) - 1))
                if tot < min_len_deg:
                    continue
                sm = simplify(pl, tol)
                if len(sm) >= 2:
                    out.append((tot, [[round(p[0], 2), round(p[1], 2)] for p in sm]))
    # Keep longest / highest-continuity trunks first so file stays fast & compact
    out.sort(key=lambda x: x[0], reverse=True)
    return out[:max_count]


def main():
    rails = parse_shp_polylines(RAIL_SHP, min_len_deg=0.25, tol=0.09, max_count=5500)
    roads = parse_shp_polylines(ROAD_SHP, min_len_deg=0.45, tol=0.11, max_count=4500)

    # Split rails into major trunks (length >= 1.1 deg -> emerges 1845+) vs regional branches (1885+)
    rail_major = [pts for tot, pts in rails if tot >= 1.05]
    rail_reg = [pts for tot, pts in rails if tot < 1.05]
    road_major = [pts for tot, pts in roads]

    pack = {
        "rail_major": rail_major,
        "rail_reg": rail_reg,
        "road_major": road_major,
    }
    OUT_PATH.write_text(json.dumps(pack, separators=(",", ":")))
    print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size / 1024:.1f} KB): rail_major={len(rail_major)}, rail_reg={len(rail_reg)}, road_major={len(road_major)}")


if __name__ == "__main__":
    main()
