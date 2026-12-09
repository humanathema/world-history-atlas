#!/usr/bin/env python3
"""
Idempotently expand viewer/data/world.json with:
  1) North Africa / Maghreb & Phoenician-Carthaginian circum-Mediterranean cities,
     coastal highways, Punic sea lanes, and Trans-Saharan bridges.
  2) Southern Siberian river-portage & Trans-Siberian corridor (16th-20th c.).
  3) Dense historically dated subsidiary/satellite towns across Maghreb, Siberia,
     Eastern Europe, Korea, SE Asia, Sub-Saharan Africa, and the Americas.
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
        steps = max(2, int(math.hypot(la1 - la0, lo1 - lo0) * 1.3))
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


NEW_CITIES = [
    # --- PHOENICIA, CARTHAGE & NORTH AFRICA (MAGHREB) ---
    ("Tyre", 33.27, 35.20, "Levant", 1, 15, -2750, None, [(-2750, "Tyre")],
     [(-1200, 35), (-800, 45), (-332, 40), (100, 30), (1200, 20), (1900, 8), (2020, 174)]),
    ("Sidon", 33.56, 35.37, "Levant", 1, 20, -2500, None, [(-2500, "Sidon")],
     [(-1200, 30), (-600, 40), (100, 25), (1200, 15), (1900, 12), (2020, 266)]),
    ("Cagliari", 39.22, 9.12, "Italy", 1, 25, -750, None, [(-750, "Karaly"), (-238, "Caralis"), (1000, "Cagliari")],
     [(-750, 10), (-300, 22), (200, 25), (1300, 18), (1900, 54), (2020, 154)]),
    ("Palermo", 38.12, 13.36, "Italy", 1, 20, -734, None, [(-734, "Ziz"), (-254, "Panormus"), (831, "Balarm"), (1072, "Palermo")],
     [(-734, 10), (-300, 35), (200, 30), (1000, 100), (1300, 50), (1800, 140), (1900, 310), (2020, 648)]),
    ("Tunis", 36.81, 10.18, "Maghreb", 1, 20, 698, None, [(698, "Tunis")],
     [(698, 15), (1000, 40), (1300, 95), (1600, 80), (1850, 110), (1900, 170), (2020, 2365)]),
    ("Tripoli", 32.89, 13.19, "Maghreb", 1, 15, -700, None, [(-700, "Oea"), (643, "Tripoli")],
     [(-700, 8), (150, 25), (800, 20), (1500, 25), (1850, 30), (1900, 40), (1950, 110), (2020, 1165)]),
    ("Benghazi", 32.12, 20.07, "Maghreb", 1, 15, -525, None, [(-525, "Euesperides"), (-246, "Berenice"), (1450, "Benghazi")],
     [(-525, 8), (100, 18), (800, 8), (1700, 10), (1900, 20), (1950, 70), (2020, 807)]),
    ("Algiers", 36.75, 3.06, "Maghreb", 1, 45, -500, None, [(-500, "Ikosim"), (-146, "Icosium"), (944, "Algiers")],
     [(-500, 8), (100, 18), (944, 15), (1550, 60), (1700, 95), (1850, 50), (1900, 140), (1950, 445), (2020, 2768)]),
    ("Oran", 35.70, -0.63, "Maghreb", 1, 50, 903, None, [(903, "Oran")],
     [(903, 10), (1400, 25), (1700, 20), (1900, 88), (1950, 275), (2020, 899)]),
    ("Tlemcen", 34.88, -1.32, "Maghreb", 0, 810, 100, None, [(100, "Pomaria"), (790, "Tlemcen")],
     [(100, 10), (1150, 35), (1350, 75), (1600, 25), (1900, 35), (2020, 175)]),
    ("Fez", 34.02, -5.01, "Maghreb", 0, 410, 789, None, [(789, "Fez")],
     [(789, 20), (1000, 75), (1200, 160), (1350, 150), (1600, 90), (1850, 95), (1900, 100), (2020, 1224)]),
    ("Tangier", 35.76, -5.83, "Maghreb", 1, 35, -700, None, [(-700, "Tingi"), (705, "Tangier")],
     [(-700, 8), (100, 22), (1100, 25), (1500, 20), (1850, 20), (1900, 40), (2020, 1198)]),
    ("Marrakech", 31.63, -7.98, "Maghreb", 0, 465, 1070, None, [(1070, "Marrakech")],
     [(1070, 25), (1150, 130), (1200, 150), (1600, 80), (1850, 50), (1900, 60), (2020, 1002)]),
    ("Casablanca", 33.57, -7.59, "Maghreb", 1, 25, 1100, None, [(1100, "Anfa"), (1515, "Casablanca")],
     [(1100, 10), (1500, 12), (1850, 8), (1900, 25), (1950, 682), (2020, 3752)]),
    ("Sijilmasa", 31.28, -4.28, "Maghreb", 0, 760, 757, 1750, [(757, "Sijilmasa")],
     [(757, 10), (1000, 35), (1250, 40), (1500, 18), (1750, 5)]),

    # --- SOUTHERN SIBERIAN CORRIDOR (16th-20th c.) ---
    ("Perm", 58.01, 56.25, "Russia", 0, 150, 1723, None, [(1723, "Perm")],
     [(1723, 5), (1850, 15), (1900, 46), (1950, 498), (2020, 1055)]),
    ("Tobolsk", 58.20, 68.25, "Russia", 0, 85, 1587, None, [(1587, "Tobolsk")],
     [(1587, 4), (1700, 14), (1850, 18), (1900, 21), (2020, 99)]),
    ("Omsk", 54.99, 73.37, "Russia", 0, 85, 1716, None, [(1716, "Omsk")],
     [(1716, 4), (1850, 16), (1900, 53), (1950, 444), (2020, 1154)]),
    ("Tomsk", 56.48, 84.95, "Russia", 0, 120, 1604, None, [(1604, "Tomsk")],
     [(1604, 4), (1750, 10), (1900, 55), (1950, 178), (2020, 576)]),
    ("Novosibirsk", 55.01, 82.93, "Russia", 0, 150, 1893, None, [(1893, "Novonikolayevsk"), (1926, "Novosibirsk")],
     [(1893, 8), (1920, 70), (1950, 672), (2020, 1625)]),
    ("Krasnoyarsk", 56.01, 92.85, "Russia", 0, 160, 1628, None, [(1628, "Krasnoyarsk")],
     [(1628, 3), (1850, 10), (1900, 33), (1950, 290), (2020, 1094)]),
    ("Irkutsk", 52.29, 104.28, "Russia", 0, 440, 1661, None, [(1661, "Irkutsk")],
     [(1661, 4), (1800, 14), (1900, 51), (1950, 314), (2020, 623)]),
    ("Vladivostok", 43.12, 131.89, "Russia", 1, 30, 1860, None, [(1860, "Vladivostok")],
     [(1860, 4), (1900, 38), (1950, 265), (2020, 606)]),
]

NEW_EDGES = [
    # Circum-Mediterranean & Punic Maritime / Coastal Arc
    ("Tyre", "Sidon", 1.2, 0, 1, []),
    ("Tyre", "Jerusalem", 3.5, 0, 1, []),
    ("Tyre", "Neapaphus", 4.5, 1, 0, []),
    ("Carthage", "Tunis", 0.8, 0, 1, []),
    ("Carthage", "Palermo", 3.8, 1, 0, []),
    ("Carthage", "Cagliari", 3.5, 1, 0, []),
    ("Palermo", "Syracusae", 3.5, 0, 1, []),
    ("Palermo", "Rome", 5.5, 1, 0, []),
    ("Cagliari", "Rome", 4.8, 1, 0, []),
    ("Cagliari", "Tarraco", 7.2, 1, 0, [(39.6, 4.0)]),
    ("Carthage", "Tripoli", 9.5, 0, 1, [(34.7, 10.7)]),
    ("Tunis", "Kairouan", 2.5, 0, 1, []),
    ("Tunis", "Tripoli", 9.5, 0, 1, [(34.7, 10.7)]),
    ("Tripoli", "Benghazi", 13.5, 0, 1, [(31.2, 16.6)]),  # Coastal Sirte highway!
    ("Tripoli", "Benghazi", 6.5, 1, 0, [(32.5, 16.5)]),   # Coastal sea link!
    ("Benghazi", "Alexandria", 14.5, 0, 1, [(32.1, 24.0), (31.3, 27.2)]),
    ("Benghazi", "Alexandria", 7.0, 1, 0, [(32.3, 25.0)]),
    ("Tunis", "Algiers", 10.5, 0, 1, [(36.8, 7.7), (36.7, 5.1)]),
    ("Carthage", "Algiers", 10.5, 0, 1, [(36.8, 7.7), (36.7, 5.1)]),
    ("Algiers", "Oran", 6.5, 0, 1, [(36.2, 1.3)]),
    ("Oran", "Tlemcen", 2.5, 0, 1, []),
    ("Tlemcen", "Fez", 5.5, 0, 1, [(34.6, -2.9)]),
    ("Fez", "Tangier", 4.8, 0, 1, [(35.1, -5.3)]),
    ("Tangier", "Gades", 2.0, 1, 0, []),  # Strait of Gibraltar Punic/Almohad crossing!
    ("Fez", "Casablanca", 4.5, 0, 1, [(34.0, -6.8)]),
    ("Casablanca", "Marrakech", 4.2, 0, 1, []),
    ("Fez", "Marrakech", 7.5, 0, 1, [(32.9, -6.5)]),
    ("Fez", "Sijilmasa", 6.5, 0, 1, [(32.6, -4.7)]),
    ("Marrakech", "Sijilmasa", 7.5, 0, 1, [(31.0, -6.5)]),
    ("Sijilmasa", "Timbuktu", 19.5, 0, 1, [(26.5, -5.0), (21.5, -4.0)]),  # Trans-Saharan Gold Route!

    # Southern Siberian Corridor (16th-20th c.)
    ("Kazan", "Perm", 8.5, 0, 1, [(57.0, 52.5)]),
    ("Perm", "Yekaterinburg", 5.8, 0, 1, []),
    ("Yekaterinburg", "Tobolsk", 8.5, 0, 1, [(57.1, 65.5)]),
    ("Tobolsk", "Omsk", 7.8, 0, 1, [(56.5, 71.0)]),
    ("Yekaterinburg", "Omsk", 12.0, 0, 1, [(55.4, 65.3)]),
    ("Omsk", "Novosibirsk", 9.5, 0, 1, [(55.2, 78.3)]),
    ("Omsk", "Tomsk", 11.5, 0, 1, [(55.8, 79.5)]),
    ("Novosibirsk", "Tomsk", 3.5, 0, 1, []),
    ("Novosibirsk", "Krasnoyarsk", 10.5, 0, 1, [(55.8, 88.0)]),
    ("Tomsk", "Krasnoyarsk", 8.5, 0, 1, [(56.2, 89.0)]),
    ("Krasnoyarsk", "Irkutsk", 14.0, 0, 1, [(54.8, 98.5)]),
    ("Irkutsk", "Karakorum", 10.5, 0, 1, [(49.8, 103.5)]),
    ("Irkutsk", "Shenyang", 18.0, 0, 1, [(51.8, 113.5), (47.3, 121.0)]),
    ("Shenyang", "Vladivostok", 12.0, 0, 1, [(43.8, 126.6)]),
]

# Dense dated subsidiary/satellite towns across underserved regions (Maghreb, Siberia, Korea, SE Asia, Africa, Americas)
NEW_SATELLITES = [
    # Maghreb & Phoenician Mediterranean
    (36.90, 7.77, -800, 2020, 2),   # Hippo Regius / Annaba
    (36.36, 6.61, -300, 2020, 2),   # Cirta / Constantine
    (36.75, 5.06, -500, 2020, 2),   # Saldae / Bejaia
    (35.83, 10.64, -900, 2020, 2),  # Hadrumetum / Sousse
    (34.74, 10.76, -800, 2020, 2),  # Taparura / Sfax
    (33.88, 10.10, -500, 2020, 2),  # Tacape / Gabes
    (32.79, 12.48, -500, 700, 2),   # Sabratha
    (34.02, -6.83, 1150, 2020, 2),  # Rabat
    (33.89, -5.55, 1050, 2020, 2),  # Meknes
    (35.17, -6.15, -700, 600, 2),   # Lixus
    (30.43, -9.60, 1505, 2020, 2),  # Agadir
    (37.06, 10.06, -1100, 700, 2),  # Utica
    (38.91, 1.43, -654, 2020, 2),   # Ibiza (Ibossim)
    (37.80, 12.43, -750, 2020, 2),  # Motya / Marsala
    (34.12, 35.65, -3000, 2020, 2), # Byblos
    (34.44, 35.85, -800, 2020, 2),  # Tripoli (Lebanon)
    (34.92, 33.63, -1200, 2020, 2), # Kition / Larnaca
    # Southern Siberia & Urals
    (57.15, 65.53, 1586, 2020, 2),  # Tyumen
    (55.16, 61.40, 1736, 2020, 1),  # Chelyabinsk
    (54.74, 55.97, 1574, 2020, 2),  # Ufa
    (55.44, 65.34, 1679, 2020, 2),  # Kurgan
    (53.35, 83.76, 1730, 2020, 2),  # Barnaul
    (55.35, 86.09, 1701, 2020, 1),  # Kemerovo
    (51.83, 107.61, 1666, 2020, 2), # Ulan-Ude
    (52.03, 113.50, 1653, 2020, 2), # Chita
    (48.48, 135.07, 1858, 2020, 1), # Khabarovsk
    # Korea & SE Asia
    (35.87, 128.60, 500, 2020, 2),  # Daegu
    (35.16, 126.85, 500, 2020, 2),  # Gwangju
    (36.35, 127.38, 1000, 2020, 2), # Daejeon
    (16.46, 107.59, 1306, 2020, 2), # Hue
    (18.79, 98.98, 1296, 2020, 2),  # Chiang Mai
    (16.87, 96.20, 1000, 2020, 2),  # Yangon
    (21.97, 96.08, 1857, 2020, 2),  # Mandalay
    (-7.25, 112.75, 1293, 2020, 2), # Surabaya
    (-7.80, 110.36, 1580, 2020, 2), # Yogyakarta
    (5.41, 100.33, 1786, 2020, 1),  # Penang
    # Sub-Saharan Africa
    (13.00, 5.24, 1804, 2020, 2),   # Sokoto
    (7.48, 4.56, 800, 2020, 2),     # Ife
    (6.69, -1.62, 1680, 2020, 2),   # Kumasi
    (12.64, -8.00, 1650, 2020, 2),  # Bamako
    (12.03, 39.05, 1180, 2020, 2),  # Lalibela
    (2.05, 45.32, 950, 2020, 2),    # Mogadishu
    (-6.16, 39.20, 1100, 2020, 2),  # Zanzibar
    (-29.86, 31.02, 1835, 2020, 1), # Durban
    # Americas (Mesoamerica, Andes, South America)
    (17.04, -96.77, -500, 800, 2),  # Monte Alban
    (17.48, -92.05, 200, 850, 2),   # Palenque
    (20.66, -103.35, 1532, 2020, 2),# Guadalajara
    (19.04, -98.21, 1531, 2020, 2), # Puebla
    (-8.11, -79.07, 850, 1500, 2),  # Chan Chan
    (-16.40, -71.54, 1540, 2020, 2),# Arequipa
    (-2.19, -79.89, 1538, 2020, 2), # Guayaquil
    (10.40, -75.51, 1533, 2020, 2), # Cartagena (Colombia)
    (-12.97, -38.50, 1549, 2020, 2),# Salvador da Bahia
    (-34.90, -56.16, 1724, 2020, 2),# Montevideo
    (-31.42, -64.18, 1573, 2020, 2),# Cordoba (Argentina)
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
                if abs(nd["lat"] - lat) < 0.42 and abs(nd["lon"] - lon) < 0.42:
                    return nd
        return None

    added_nodes = 0
    for (name, lat, lon, macro, port, elev, fy, ty, nt, pop_anchors) in NEW_CITIES:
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
        added_nodes += 1

    existing_pairs = {(min(e[0], e[1]), max(e[0], e[1])) for e in edges}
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

    sats = world.setdefault("satellites", [])
    added_sats = 0
    for (lat, lon, fy, ty, kind) in NEW_SATELLITES:
        gx, gy = latlon_to_grid(lat, lon, g)
        if any(abs(s[0] - gx) < 0.4 and abs(s[1] - gy) < 0.4 for s in sats):
            continue
        sats.append([gx, gy, fy, ty, kind])
        added_sats += 1

    WORLD_PATH.write_text(json.dumps(world, separators=(",", ":")))
    print(f"Expanded Maghreb/Siberia/Global {WORLD_PATH}: +{added_nodes} cities (total {len(nodes)}), +{added_edges} corridors (total {len(edges)}), +{added_sats} satellites (total {len(sats)})")


if __name__ == "__main__":
    main()
