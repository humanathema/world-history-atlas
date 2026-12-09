#!/usr/bin/env python3
"""
Add real Eurasian Steppe capitals, mobile courts (ordos), and the Steppe Yam
(Ortoo) relay highway corridors to viewer/data/world.json:
  Ordu-Baliq, Almaliq, Otrar, Sarai, Itil, Sarkel, Shangdu, Tabriz, Urgench
connected along the Dzungarian Gate, Orkhon, Ili, Syr Darya, Lower Volga, and Don.
"""
import json
import math
import re
from pathlib import Path

WORLD_PATH = Path(__file__).resolve().parent / "data" / "world.json"
SYNTH_RE = re.compile(r"^(desert|steppe|forest|farmland)\s+[-0-9]", re.I)


def latlon_to_grid(lat, lon, g):
    gx = (lon - g["lon0"]) / (g["lon1"] - g["lon0"]) * (g["cols"] - 1)
    gy = (lat - g["lat0"]) / (g["lat1"] - g["lat0"]) * (g["rows"] - 1)
    return round(gx, 2), round(gy, 2)


def make_curved_poly(n1, n2, waypoints_ll, g):
    pts_ll = [(n1["lat"], n1["lon"])] + waypoints_ll + [(n2["lat"], n2["lon"])]
    out = []
    for k in range(len(pts_ll) - 1):
        la0, lo0 = pts_ll[k]
        la1, lo1 = pts_ll[k + 1]
        steps = max(2, int(math.hypot(la1 - la0, lo1 - lo0) * 1.4))
        for s in range(steps):
            t = s / steps
            gx, gy = latlon_to_grid(la0 + (la1 - la0) * t, lo0 + (lo1 - lo0) * t, g)
            out.append([gx, gy])
    gx_end, gy_end = latlon_to_grid(pts_ll[-1][0], pts_ll[-1][1], g)
    out.append([gx_end, gy_end])
    return out


def interp_pop(yr, anchors):
    if yr < anchors[0][0]:
        return 0.0
    if yr >= anchors[-1][0]:
        return float(anchors[-1][1])
    for i in range(len(anchors) - 1):
        y0, p0 = anchors[i]
        y1, p1 = anchors[i + 1]
        if y0 <= yr <= y1:
            t = (yr - y0) / max(1, y1 - y0)
            return round(p0 * (1 - t) + p1 * t, 1)
    return 0.0


STEPPE_CITIES = [
    ("Ordu-Baliq", 47.43, 102.66, "Central Asia", 0, 1380, 744, 860, [(744, "Ordu-Baliq")],
     [(744, 15), (800, 35), (840, 20), (860, 5)]),
    ("Shangdu", 42.36, 116.18, "East Asia", 0, 1250, 1256, 1430, [(1256, "Shangdu (Xanadu)")],
     [(1256, 20), (1280, 85), (1358, 45), (1430, 5)]),
    ("Almaliq", 44.23, 80.53, "Central Asia", 0, 720, 1150, 1550, [(1150, "Almaliq")],
     [(1150, 10), (1260, 35), (1350, 28), (1550, 5)]),
    ("Otrar", 42.85, 68.30, "Central Asia", 0, 215, -100, 1750, [(-100, "Farab"), (900, "Otrar")],
     [(-100, 10), (600, 25), (1150, 45), (1220, 10), (1400, 25), (1750, 4)]),
    ("Urgench", 42.33, 59.15, "Central Asia", 0, 70, -100, 1650, [(-100, "Gurganj"), (1000, "Urgench")],
     [(-100, 12), (900, 45), (1200, 95), (1221, 15), (1350, 60), (1650, 8)]),
    ("Sarai", 47.18, 47.46, "Russia", 0, -10, 1242, 1502, [(1242, "Sarai Batu"), (1340, "New Sarai")],
     [(1242, 25), (1300, 85), (1350, 120), (1450, 40), (1502, 5)]),
    ("Itil", 46.20, 48.05, "Russia", 1, -20, 720, 969, [(720, "Atil (Itil)")],
     [(720, 15), (850, 45), (950, 40), (969, 4)]),
    ("Sarkel", 47.70, 42.27, "Russia", 0, 50, 833, 1117, [(833, "Sarkel")],
     [(833, 10), (950, 18), (1117, 4)]),
    ("Tabriz", 38.08, 46.29, "Iran", 0, 1350, 200, None, [(200, "Tabriz")],
     [(200, 10), (900, 35), (1265, 120), (1330, 220), (1500, 150), (1850, 110), (1950, 290), (2020, 1640)]),
]

# Real Steppe Yam / Pastoralist Relay Corridors (tag isRoad=2 for steppe Yam relay!)
STEPPE_EDGES = [
    ("Beijing", "Shangdu", 6.0, 0, 1, [(40.8, 115.6)]),
    ("Shangdu", "Karakorum", 16.0, 0, 1, [(44.8, 109.5)]),
    ("Karakorum", "Ordu-Baliq", 1.2, 0, 1, []),
    ("Karakorum", "Almaliq", 22.0, 0, 1, [(46.5, 92.5), (45.2, 85.0)]),  # Dzungarian Gate Yam!
    ("Ordu-Baliq", "Almaliq", 22.0, 0, 1, [(46.5, 92.5), (45.2, 85.0)]),
    ("Almaliq", "Otrar", 14.0, 0, 1, [(43.2, 74.6)]),                    # Zhetysu / Talas steppe corridor!
    ("Otrar", "Urgench", 12.0, 0, 1, [(43.5, 63.5)]),
    ("Urgench", "Sarai", 16.0, 0, 1, [(45.8, 53.5)]),                    # Lower Volga Yam!
    ("Urgench", "Itil", 16.0, 0, 1, [(45.5, 53.5)]),
    ("Sarai", "Astrakhan", 2.0, 0, 1, []),
    ("Sarai", "Samara", 12.0, 0, 1, [(50.2, 47.0)]),                     # Volga steppe-forest highway
    ("Sarai", "Sarkel", 8.0, 0, 1, [(48.0, 44.5)]),                      # Volga-Don portage!
    ("Itil", "Sarkel", 8.5, 0, 1, [(47.5, 44.8)]),
    ("Sarkel", "Rostov-on-Don", 3.5, 0, 1, []),
    ("Sarkel", "Kyiv", 13.0, 0, 1, [(49.2, 36.5)]),                      # Pontic Steppe corridor!
    ("Sarai", "Moscow", 16.0, 0, 1, [(51.7, 42.5)]),                     # Golden Horde tributary spine!
    ("Sarai", "Tabriz", 15.0, 0, 1, [(42.0, 48.2)]),                     # Derbent Pass (Golden Horde <-> Ilkhanate)
    ("Tabriz", "Baghdad", 11.0, 0, 1, [(35.5, 45.4)]),
    ("Tabriz", "Tehran", 9.0, 0, 1, [(36.6, 48.5)]),
    ("Tabriz", "Artaxata", 4.5, 0, 1, []),
]


def main():
    world = json.loads(WORLD_PATH.read_text())
    g = world["grid"]
    nodes = world["nodes"]
    edges = world["edges"]
    cp_years = world["city_pop"]["years"]
    urb_k = world["city_pop"]["urb_k"]

    def find_node(name, lat=None, lon=None):
        low = name.lower()
        for nd in nodes:
            if SYNTH_RE.match(nd["name"]):
                continue
            if nd["name"].lower() == low:
                return nd
            if nd.get("nt"):
                for _, nm in nd["nt"]:
                    if nm.lower() == low:
                        return nd
        if lat is not None and lon is not None:
            for nd in nodes:
                if SYNTH_RE.match(nd["name"]):
                    continue
                if abs(nd["lat"] - lat) < 0.40 and abs(nd["lon"] - lon) < 0.40:
                    return nd
        return None

    added_n = 0
    for (name, lat, lon, macro, port, elev, fy, ty, nt, pop_anchors) in STEPPE_CITIES:
        if find_node(name, lat, lon) is not None:
            continue
        nid = len(nodes)
        gx, gy = latlon_to_grid(lat, lon, g)
        nodes.append({
            "id": nid, "name": name, "lat": lat, "lon": lon, "gx": gx, "gy": gy,
            "macro": macro, "port": port, "elev": elev, "ca": 0,
            "fy": fy, "ty": ty, "nt": nt, "ht": "none", "hv": 0.05,
        })
        for ti, yr in enumerate(cp_years):
            urb_k[ti].append(interp_pop(yr, pop_anchors))
        added_n += 1

    existing_pairs = {(min(e[0], e[1]), max(e[0], e[1])) for e in edges}
    added_e = 0
    for (nA, nB, days, is_sea, is_road, wpts) in STEPPE_EDGES:
        ndA = find_node(nA)
        ndB = find_node(nB)
        if ndA is None or ndB is None or ndA["id"] == ndB["id"]:
            continue
        pair = (min(ndA["id"], ndB["id"]), max(ndA["id"], ndB["id"]))
        if pair in existing_pairs:
            continue
        poly = make_curved_poly(ndA, ndB, wpts, g)
        edges.append([ndA["id"], ndB["id"], days, is_sea, is_road, poly])
        existing_pairs.add(pair)
        added_e += 1

    WORLD_PATH.write_text(json.dumps(world, separators=(",", ":")))
    print(f"Added steppe Yam network to {WORLD_PATH}: +{added_n} steppe hubs (total {len(nodes)}), +{added_e} Yam corridors (total {len(edges)})")


if __name__ == "__main__":
    main()
