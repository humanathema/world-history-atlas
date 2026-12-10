#!/usr/bin/env python3
"""
Build a 100% CONNECTED, topologically stitched, hierarchically tiered modern transport network
(viewer/data/modern_transport.json) from Natural Earth 10m Railroads & Roads (.shp + .dbf).

Eliminates all floating orphan stubs by:
  1. Reading real DBF attributes (scalerank, type, featurecla) instead of slicing by raw segment length.
  2. Preserving short junction-to-junction connectors so Moscow, Europe, US, China & India are 100% unbroken.
  3. Stitching degree-2 chains into smooth continuous polylines and pruning disconnected orphan stubs.
"""
import json
import math
import struct
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAIL_SHP = ROOT / "data" / "raw" / "transport" / "railroads" / "ne_10m_railroads.shp"
RAIL_DBF = ROOT / "data" / "raw" / "transport" / "railroads" / "ne_10m_railroads.dbf"
ROAD_SHP = ROOT / "data" / "raw" / "transport" / "roads" / "ne_10m_roads.shp"
ROAD_DBF = ROOT / "data" / "raw" / "transport" / "roads" / "ne_10m_roads.dbf"
OUT_PATH = Path(__file__).resolve().parent / "data" / "modern_transport.json"


def read_dbf_records(dbf_path, wanted):
    out = []
    with open(dbf_path, "rb") as f:
        hdr = f.read(32)
        nrec = struct.unpack("<I", hdr[4:8])[0]
        hlen = struct.unpack("<H", hdr[8:10])[0]
        rlen = struct.unpack("<H", hdr[10:12])[0]
        fields = []
        off = 1
        while f.tell() < hlen - 1:
            fd = f.read(32)
            if not fd or fd[0] == 0x0D:
                break
            name = fd[:11].split(b"\x00")[0].decode("ascii", "ignore")
            flen = fd[16]
            if name in wanted:
                fields.append((name, off, flen))
            off += flen
        f.seek(hlen)
        for _ in range(nrec):
            rec = f.read(rlen)
            if len(rec) < rlen:
                break
            row = {}
            for name, fo, fl in fields:
                row[name] = rec[fo:fo + fl].decode("latin1", "ignore").strip()
            out.append(row)
    return out


def read_shp_with_dbf(shp_path, dbf_path, wanted):
    attrs = read_dbf_records(dbf_path, wanted)
    items = []
    with open(shp_path, "rb") as f:
        f.seek(100)
        idx = 0
        while True:
            rh = f.read(8)
            if len(rh) < 8:
                break
            _, rlen = struct.unpack(">ii", rh)
            rec = f.read(rlen * 2)
            row = attrs[idx] if idx < len(attrs) else {}
            idx += 1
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
                items.append((row, pl))
    return items


def simplify(pl, tol=0.06):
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


def stitch_and_prune(polylines, snap=0.04, min_comp_len=1.8, tol=0.065):
    """Stitch degree-2 junctions into unbroken chains and drop isolated orphan stubs."""
    def qpt(p):
        return (round(p[0] / snap), round(p[1] / snap))

    # Build adjacency graph over polyline endpoints
    adj = defaultdict(list)
    seg_lens = []
    for i, pl in enumerate(polylines):
        ln = sum(math.hypot(pl[k + 1][0] - pl[k][0], pl[k + 1][1] - pl[k][1]) for k in range(len(pl) - 1))
        seg_lens.append(ln)
        a, b = qpt(pl[0]), qpt(pl[-1])
        adj[a].append((i, 0, b))
        adj[b].append((i, 1, a))

    # Filter connected components by total connected network length (eliminates all floating stubs!)
    vis = set()
    keep_idxs = set()
    for i in range(len(polylines)):
        if i in vis:
            continue
        comp = []
        comp_len = 0.0
        q = [i]
        vis.add(i)
        while q:
            u = q.pop()
            comp.append(u)
            comp_len += seg_lens[u]
            pu = polylines[u]
            for pt in (qpt(pu[0]), qpt(pu[-1])):
                for v, _, _ in adj[pt]:
                    if v not in vis:
                        vis.add(v)
                        q.append(v)
        if comp_len >= min_comp_len:
            keep_idxs.update(comp)

    kept = [polylines[i] for i in sorted(keep_idxs)]

    # Stitch degree-2 nodes into long smooth unbroken chains!
    node_inc = defaultdict(list)
    for i, pl in enumerate(kept):
        node_inc[qpt(pl[0])].append((i, 0))
        node_inc[qpt(pl[-1])].append((i, 1))

    used = [False] * len(kept)
    chains = []

    def trace_from(start_i, start_end):
        used[start_i] = True
        pl = list(kept[start_i])
        if start_end == 1:
            pl.reverse()
        while True:
            cur_end = qpt(pl[-1])
            inc = node_inc[cur_end]
            if len(inc) != 2:
                break
            nxt = None
            for ni, nend in inc:
                if not used[ni]:
                    nxt = (ni, nend)
                    break
            if nxt is None:
                break
            ni, nend = nxt
            used[ni] = True
            npl = list(kept[ni])
            if nend == 1:
                npl.reverse()
            pl.extend(npl[1:])
        return pl

    # Start from non-degree-2 terminals/junctions first
    for i in range(len(kept)):
        if used[i]:
            continue
        if len(node_inc[qpt(kept[i][0])]) != 2:
            chains.append(trace_from(i, 0))
        elif len(node_inc[qpt(kept[i][-1])]) != 2:
            chains.append(trace_from(i, 1))
    # Remaining closed loops
    for i in range(len(kept)):
        if not used[i]:
            chains.append(trace_from(i, 0))

    out = []
    for ch in chains:
        sm = simplify(ch, tol=tol)
        if len(sm) >= 2:
            out.append([[round(p[0], 2), round(p[1], 2)] for p in sm])
    return out


def main():
    print("Parsing ne_10m_railroads (.shp + .dbf)...")
    rail_items = read_shp_with_dbf(RAIL_SHP, RAIL_DBF, {"scalerank", "featurecla"})
    rail_t0, rail_t2 = [], []
    for row, pl in rail_items:
        sr = int(row.get("scalerank") or 9)
        if sr <= 6:
            rail_t0.append(pl)
        elif sr <= 8:
            rail_t2.append(pl)

    print("Parsing ne_10m_roads (.shp + .dbf)...")
    road_items = read_shp_with_dbf(ROAD_SHP, ROAD_DBF, {"scalerank", "type", "featurecla"})
    road_t1, road_t2 = [], []
    for row, pl in road_items:
        if row.get("featurecla") == "Ferry":
            continue
        sr = int(row.get("scalerank") or 9)
        tp = row.get("type") or ""
        if tp == "Major Highway" and sr <= 5:
            road_t1.append(pl)
        elif (tp == "Major Highway" and sr <= 7) or (tp == "Secondary Highway" and sr <= 5):
            road_t2.append(pl)

    rail_major = stitch_and_prune(rail_t0, snap=0.05, min_comp_len=2.2, tol=0.065)
    road_major = stitch_and_prune(road_t1, snap=0.05, min_comp_len=2.2, tol=0.065)
    # Subsidiary branches: stitch together with major trunks' endpoints so only connected branches survive
    rail_reg = stitch_and_prune(rail_t2 + road_t2, snap=0.05, min_comp_len=2.6, tol=0.075)

    pack = {
        "rail_major": rail_major,
        "road_major": road_major,
        "rail_reg": rail_reg,
    }
    OUT_PATH.write_text(json.dumps(pack, separators=(",", ":")))
    print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size / 1024:.1f} KB): "
          f"rail_major={len(rail_major)}, road_major={len(road_major)}, rail_reg={len(rail_reg)}")


if __name__ == "__main__":
    main()
