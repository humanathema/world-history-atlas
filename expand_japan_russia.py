#!/usr/bin/env python3
"""
Idempotently expand viewer/data/world.json with historically grounded cities,
population timelines, dated satellite towns, and real highway/river corridors
for Japan, Russia, Eastern Europe, and Scandinavia.
"""
import json
import math
from pathlib import Path

WORLD_PATH = Path(__file__).resolve().parent / "data" / "world.json"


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
        steps = max(2, int(math.hypot(la1 - la0, lo1 - lo0) * 1.5))
        for s in range(steps):
            t = s / steps
            gx, gy = latlon_to_grid(la0 + (la1 - la0) * t, lo0 + (lo1 - lo0) * t, g)
            out.append([gx, gy])
    gx_end, gy_end = latlon_to_grid(pts_ll[-1][0], pts_ll[-1][1], g)
    out.append([gx_end, gy_end])
    return out


def interp_pop(yr, anchors):
    """Piecewise-linear historical urban population (in thousands) from (year, urb_k) anchors."""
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


NEW_CITIES = [
    # --- JAPAN ---
    ("Kyoto", 35.01, 135.77, "Japan", 0, 110, 794, None, [(794, "Heian-kyo"), (1185, "Kyoto")],
     [(794, 100), (1000, 175), (1400, 150), (1600, 300), (1800, 380), (1900, 350), (2020, 1460)]),
    ("Nara", 34.68, 135.80, "Japan", 0, 105, 710, None, [(710, "Heijo-kyo"), (794, "Nara")],
     [(710, 100), (800, 45), (1200, 35), (1600, 30), (1900, 35), (2020, 355)]),
    ("Osaka", 34.69, 135.50, "Japan", 1, 20, 400, None, [(400, "Naniwa"), (1496, "Osaka")],
     [(400, 15), (750, 35), (1500, 60), (1650, 220), (1800, 380), (1900, 995), (2020, 2750)]),
    ("Kamakura", 35.32, 139.55, "Japan", 1, 25, 1180, None, [(1180, "Kamakura")],
     [(1180, 25), (1250, 180), (1333, 150), (1500, 18), (1800, 15), (1950, 85), (2020, 172)]),
    ("Tokyo", 35.68, 139.77, "Japan", 1, 35, 1457, None, [(1457, "Edo"), (1868, "Tokyo")],
     [(1457, 15), (1603, 150), (1720, 1000), (1850, 1100), (1900, 1500), (1950, 6270), (2020, 13960)]),
    ("Nagoya", 35.18, 136.91, "Japan", 1, 25, 1520, None, [(1520, "Nagoya")],
     [(1520, 15), (1650, 65), (1800, 95), (1900, 245), (1950, 1030), (2020, 2330)]),
    ("Fukuoka", 33.59, 130.40, "Japan", 1, 15, 100, None, [(100, "Hakata"), (1601, "Fukuoka")],
     [(100, 8), (800, 20), (1300, 35), (1600, 45), (1800, 50), (1900, 66), (2020, 1610)]),
    ("Hiroshima", 34.39, 132.46, "Japan", 1, 15, 1589, None, [(1589, "Hiroshima")],
     [(1589, 25), (1700, 50), (1850, 65), (1900, 122), (1950, 285), (2020, 1200)]),
    ("Kanazawa", 36.56, 136.66, "Japan", 1, 30, 1546, None, [(1546, "Kanazawa")],
     [(1546, 15), (1650, 80), (1800, 110), (1900, 99), (2020, 463)]),
    ("Sendai", 38.27, 140.87, "Japan", 0, 45, 1600, None, [(1600, "Sendai")],
     [(1600, 30), (1700, 52), (1850, 55), (1900, 83), (2020, 1090)]),
    ("Nagasaki", 32.75, 129.88, "Japan", 1, 20, 1571, None, [(1571, "Nagasaki")],
     [(1571, 12), (1650, 45), (1800, 42), (1900, 107), (2020, 409)]),
    ("Sapporo", 43.06, 141.35, "Japan", 0, 30, 1869, None, [(1869, "Sapporo")],
     [(1869, 5), (1900, 37), (1950, 314), (2020, 1970)]),

    # --- RUSSIA, EASTERN EUROPE & SCANDINAVIA ---
    ("Novgorod", 58.52, 31.27, "Russia", 0, 30, 859, None, [(859, "Novgorod")],
     [(859, 12), (1100, 30), (1350, 50), (1500, 35), (1700, 12), (1900, 26), (2020, 225)]),
    ("Smolensk", 54.78, 32.04, "Russia", 0, 220, 863, None, [(863, "Smolensk")],
     [(863, 10), (1150, 30), (1400, 25), (1600, 30), (1800, 15), (1900, 47), (2020, 325)]),
    ("Vladimir", 56.13, 40.41, "Russia", 0, 150, 990, None, [(990, "Vladimir")],
     [(990, 8), (1200, 32), (1400, 14), (1700, 10), (1900, 28), (2020, 352)]),
    ("Nizhny Novgorod", 56.33, 44.00, "Russia", 0, 110, 1221, None, [(1221, "Nizhny Novgorod")],
     [(1221, 10), (1400, 18), (1650, 25), (1850, 40), (1900, 95), (2020, 1250)]),
    ("Kazan", 55.80, 49.11, "Russia", 0, 80, 1005, None, [(1005, "Kazan")],
     [(1005, 10), (1300, 25), (1500, 45), (1700, 30), (1850, 55), (1900, 130), (2020, 1260)]),
    ("Samara", 53.20, 50.15, "Russia", 0, 75, 1586, None, [(1586, "Samara")],
     [(1586, 5), (1750, 10), (1850, 22), (1900, 90), (1950, 660), (2020, 1145)]),
    ("Astrakhan", 46.35, 48.04, "Russia", 1, -20, 1250, None, [(1250, "Xacitarxan"), (1556, "Astrakhan")],
     [(1250, 15), (1400, 25), (1600, 25), (1800, 35), (1900, 113), (2020, 524)]),
    ("St. Petersburg", 59.93, 30.36, "Russia", 1, 10, 1703, None, [(1703, "St. Petersburg"), (1924, "Leningrad"), (1991, "St. Petersburg")],
     [(1703, 15), (1750, 95), (1800, 220), (1850, 485), (1900, 1440), (1950, 2900), (2020, 5380)]),
    ("Yekaterinburg", 56.84, 60.61, "Russia", 0, 270, 1723, None, [(1723, "Yekaterinburg")],
     [(1723, 8), (1800, 12), (1900, 55), (1950, 640), (2020, 1495)]),
    ("Riga", 56.95, 24.11, "Northern Europe", 1, 10, 1201, None, [(1201, "Riga")],
     [(1201, 8), (1400, 14), (1650, 25), (1800, 30), (1900, 282), (2020, 615)]),
    ("Warsaw", 52.23, 21.01, "Eastern Europe", 0, 110, 1300, None, [(1300, "Warsaw")],
     [(1300, 6), (1500, 12), (1650, 30), (1800, 75), (1900, 686), (2020, 1795)]),
    ("Krakow", 50.06, 19.94, "Eastern Europe", 0, 220, 700, None, [(700, "Krakow")],
     [(700, 6), (1000, 14), (1350, 24), (1550, 32), (1800, 24), (1900, 91), (2020, 780)]),
    ("Prague", 50.08, 14.44, "Central Europe", 0, 235, 870, None, [(870, "Prague")],
     [(870, 10), (1100, 22), (1378, 40), (1600, 60), (1800, 76), (1900, 382), (2020, 1335)]),
    ("Stockholm", 59.33, 18.07, "Northern Europe", 1, 15, 1252, None, [(1252, "Stockholm")],
     [(1252, 6), (1450, 10), (1650, 40), (1800, 75), (1900, 300), (2020, 975)]),
    ("Copenhagen", 55.68, 12.57, "Northern Europe", 1, 10, 1167, None, [(1167, "Copenhagen")],
     [(1167, 6), (1450, 12), (1650, 35), (1800, 101), (1900, 400), (2020, 638)]),
]

# Real historical highway, river & coastal corridors: (nameA, nameB, days, isSea, isRoad, waypoints_ll)
NEW_EDGES = [
    # Japan: Tokaido, Nakasendo, Sanyodo, Oshu Kaido, Nagasaki Kaido, Seto Inland Sea
    ("Kyoto", "Nara", 1.2, 0, 1, []),
    ("Kyoto", "Osaka", 1.4, 0, 1, []),
    ("Kyoto", "Nagoya", 3.5, 0, 1, [(35.10, 136.35)]),
    ("Nagoya", "Kamakura", 6.5, 0, 1, [(34.97, 138.38)]),
    ("Kamakura", "Tokyo", 1.5, 0, 1, []),
    ("Kyoto", "Kanazawa", 5.8, 0, 1, [(35.80, 136.22)]),
    ("Kanazawa", "Tokyo", 8.5, 0, 1, [(36.35, 138.20)]),
    ("Osaka", "Hiroshima", 6.8, 0, 1, [(34.66, 133.92)]),
    ("Hiroshima", "Fukuoka", 5.8, 0, 1, [(33.96, 130.94)]),
    ("Fukuoka", "Nagasaki", 3.2, 0, 1, [(33.25, 130.25)]),
    ("Tokyo", "Sendai", 7.8, 0, 1, [(36.90, 140.15)]),
    ("Sendai", "Sapporo", 12.0, 0, 1, [(40.82, 140.74)]),
    ("Osaka", "Fukuoka", 4.5, 1, 0, [(34.10, 133.00)]),

    # Russia & Eastern Europe: Volga, Dnieper-Volkhov, Warsaw-Moscow, Baltic/Hanseatic
    ("Moscow", "Vladimir", 3.5, 0, 1, []),
    ("Vladimir", "Nizhny Novgorod", 4.5, 0, 1, []),
    ("Nizhny Novgorod", "Kazan", 7.2, 0, 1, [(56.10, 46.50)]),
    ("Kazan", "Samara", 6.5, 0, 1, [(54.40, 49.40)]),
    ("Samara", "Astrakhan", 13.5, 0, 1, [(49.80, 46.20)]),
    ("Kazan", "Yekaterinburg", 14.0, 0, 1, [(56.50, 54.80)]),
    ("Moscow", "Smolensk", 7.2, 0, 1, []),
    ("Smolensk", "Novgorod", 9.0, 0, 1, [(56.60, 31.60)]),
    ("Novgorod", "St. Petersburg", 3.8, 0, 1, []),
    ("Moscow", "Novgorod", 9.5, 0, 1, [(57.20, 34.80)]),
    ("Smolensk", "Kyiv", 9.5, 0, 1, [(52.60, 31.00)]),
    ("Smolensk", "Warsaw", 11.5, 0, 1, [(53.90, 27.56)]),
    ("Warsaw", "Krakow", 5.8, 0, 1, []),
    ("Warsaw", "Berlin", 9.5, 0, 1, [(52.40, 16.92)]),
    ("Warsaw", "Riga", 11.0, 0, 1, [(54.68, 25.28)]),
    ("Riga", "Novgorod", 8.5, 0, 1, [(57.82, 28.33)]),
    ("Riga", "St. Petersburg", 9.5, 0, 1, [(59.43, 24.75)]),
    ("Krakow", "Prague", 8.0, 0, 1, [(50.20, 17.20)]),
    ("Krakow", "Budapest", 6.8, 0, 1, [(48.80, 19.60)]),
    ("Prague", "Berlin", 6.2, 0, 1, [(51.05, 13.74)]),
    ("Prague", "Vienna", 5.5, 0, 1, []),
    ("Berlin", "Copenhagen", 6.5, 0, 1, [(54.10, 12.10)]),
    ("Copenhagen", "Stockholm", 9.5, 0, 1, [(57.50, 15.00)]),
    ("Stockholm", "St. Petersburg", 6.5, 1, 0, [(59.70, 23.50)]),
    ("Stockholm", "Riga", 4.5, 1, 0, [(58.00, 21.00)]),
]

# Dated historical satellite towns in Japan & Russia/Eastern Europe: (lat, lon, fy, ty, kind)
NEW_SATELLITES = [
    # Japan
    (35.02, 135.86, 700, 2020, 2),   # Otsu
    (34.57, 135.48, 1200, 2020, 2),  # Sakai
    (34.69, 135.19, 1180, 2020, 2),  # Kobe/Hyogo
    (34.84, 134.69, 1346, 2020, 2),  # Himeji
    (34.66, 133.92, 1573, 2020, 2),  # Okayama
    (34.97, 138.38, 1400, 2020, 2),  # Shizuoka/Sunpu
    (34.71, 137.73, 1570, 2020, 2),  # Hamamatsu
    (35.25, 139.15, 1495, 2020, 2),  # Odawara
    (35.44, 139.64, 1859, 2020, 1),  # Yokohama
    (36.65, 138.19, 1100, 2020, 2),  # Nagano
    (37.91, 139.04, 1600, 2020, 2),  # Niigata
    (32.80, 130.71, 1588, 2020, 2),  # Kumamoto
    (31.59, 130.56, 1340, 2020, 2),  # Kagoshima
    (33.84, 132.77, 1602, 2020, 2),  # Matsuyama
    # Russia & Eastern Europe
    (57.82, 28.33, 903, 2020, 2),    # Pskov
    (57.63, 39.87, 1010, 2020, 2),   # Yaroslavl
    (56.42, 40.45, 1024, 2020, 2),   # Suzdal
    (56.86, 35.90, 1135, 2020, 2),   # Tver
    (54.20, 37.62, 1146, 2020, 2),   # Tula
    (54.63, 39.74, 1095, 2020, 2),   # Ryazan
    (51.67, 39.20, 1586, 2020, 2),   # Voronezh
    (51.53, 46.03, 1590, 2020, 2),   # Saratov
    (48.71, 44.51, 1589, 2020, 2),   # Tsaritsyn/Volgograd
    (53.90, 27.56, 1067, 2020, 2),   # Minsk
    (54.68, 25.28, 1323, 2020, 2),   # Vilnius
    (54.35, 18.65, 997, 2020, 2),    # Gdansk
    (52.41, 16.92, 968, 2020, 2),    # Poznan
    (51.11, 17.04, 1000, 2020, 2),   # Wroclaw
    (49.84, 24.03, 1256, 2020, 2),   # Lviv
    (59.44, 24.75, 1154, 2020, 2),   # Tallinn
    (59.86, 17.64, 1164, 2020, 2),   # Uppsala
]


def main():
    world = json.loads(WORLD_PATH.read_text())
    g = world["grid"]
    nodes = world["nodes"]
    edges = world["edges"]
    cp_years = world["city_pop"]["years"]
    urb_k = world["city_pop"]["urb_k"]

    import re
    synth_re = re.compile(r"^(desert|steppe|forest|farmland)\s+[-0-9]", re.I)

    def find_node(name, lat=None, lon=None):
        low = name.lower()
        for nd in nodes:
            if synth_re.match(nd["name"]):
                continue
            if nd["name"].lower() == low:
                return nd
            if nd.get("nt"):
                for _, nm in nd["nt"]:
                    if nm.lower() == low:
                        return nd
        if lat is not None and lon is not None:
            for nd in nodes:
                if synth_re.match(nd["name"]):
                    continue
                if abs(nd["lat"] - lat) < 0.45 and abs(nd["lon"] - lon) < 0.45:
                    return nd
        return None

    added_nodes = 0
    for (name, lat, lon, macro, port, elev, fy, ty, nt, pop_anchors) in NEW_CITIES:
        existing = find_node(name, lat, lon)
        if existing is not None:
            continue
        nid = len(nodes)
        gx, gy = latlon_to_grid(lat, lon, g)
        nodes.append({
            "id": nid,
            "name": name,
            "lat": lat,
            "lon": lon,
            "gx": gx,
            "gy": gy,
            "macro": macro,
            "port": port,
            "elev": elev,
            "ca": 0,
            "fy": fy,
            "ty": ty,
            "nt": nt,
            "ht": "none",
            "hv": 0.05,
        })
        for ti, yr in enumerate(cp_years):
            urb_k[ti].append(interp_pop(yr, pop_anchors))
        added_nodes += 1

    # Add edges (avoiding duplicates)
    existing_pairs = set()
    for e in edges:
        existing_pairs.add((min(e[0], e[1]), max(e[0], e[1])))

    added_edges = 0
    for (nA, nB, days, is_sea, is_road, wpts) in NEW_EDGES:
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
        added_edges += 1

    # Add dated satellites (avoiding duplicates within 0.3 cells)
    sats = world.setdefault("satellites", [])
    added_sats = 0
    for (lat, lon, fy, ty, kind) in NEW_SATELLITES:
        gx, gy = latlon_to_grid(lat, lon, g)
        if any(abs(s[0] - gx) < 0.4 and abs(s[1] - gy) < 0.4 for s in sats):
            continue
        sats.append([gx, gy, fy, ty, kind])
        added_sats += 1

    WORLD_PATH.write_text(json.dumps(world, separators=(",", ":")))
    print(f"Expanded {WORLD_PATH}: +{added_nodes} cities (total {len(nodes)}), +{added_edges} corridors (total {len(edges)}), +{added_sats} satellites (total {len(sats)})")


if __name__ == "__main__":
    main()
