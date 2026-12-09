#!/usr/bin/env python3
"""
Enrich North America and Eastern Europe / Kievan Rus in viewer/data/world.json
with realistic multi-branch historical city hierarchies, corridors, and dated
satellite towns so the US and Eastern Europe have rich branching networks
instead of single long lines.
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
    # --- NORTH AMERICA ---
    ("Washington", 38.90, -77.04, "North America", 0, 25, 1790, None, [(1790, "Washington")],
     [(1790, 5), (1850, 40), (1900, 279), (1950, 802), (2020, 5350)]),
    ("Baltimore", 39.29, -76.61, "North America", 1, 15, 1729, None, [(1729, "Baltimore")],
     [(1729, 3), (1800, 26), (1850, 169), (1900, 509), (1950, 950), (2020, 2320)]),
    ("Charleston", 32.78, -79.93, "North America", 1, 10, 1670, None, [(1670, "Charleston")],
     [(1670, 3), (1775, 12), (1850, 43), (1900, 56), (1950, 120), (2020, 790)]),
    ("Atlanta", 33.75, -84.39, "North America", 0, 320, 1837, None, [(1837, "Atlanta")],
     [(1837, 3), (1870, 22), (1900, 90), (1950, 508), (2020, 5800)]),
    ("Pittsburgh", 40.44, -80.00, "North America", 0, 230, 1758, None, [(1758, "Pittsburgh")],
     [(1758, 3), (1850, 47), (1900, 322), (1950, 677), (2020, 1740)]),
    ("Detroit", 42.33, -83.05, "North America", 0, 180, 1701, None, [(1701, "Detroit")],
     [(1701, 2), (1850, 21), (1900, 286), (1950, 1850), (2020, 3520)]),
    ("Cincinnati", 39.10, -84.51, "North America", 0, 150, 1788, None, [(1788, "Cincinnati")],
     [(1788, 3), (1850, 115), (1900, 326), (1950, 504), (2020, 1730)]),
    ("St. Louis", 38.63, -90.20, "North America", 0, 140, 1764, None, [(1764, "St. Louis")],
     [(1764, 3), (1850, 78), (1900, 575), (1950, 857), (2020, 2150)]),
    ("Minneapolis", 44.98, -93.27, "North America", 0, 250, 1850, None, [(1850, "Minneapolis")],
     [(1850, 4), (1900, 203), (1950, 522), (2020, 2940)]),
    ("Kansas City", 39.10, -94.58, "North America", 0, 275, 1838, None, [(1838, "Kansas City")],
     [(1838, 3), (1880, 56), (1900, 164), (1950, 457), (2020, 1680)]),
    ("Dallas", 32.78, -96.80, "North America", 0, 130, 1841, None, [(1841, "Dallas")],
     [(1841, 2), (1890, 38), (1920, 159), (1950, 434), (2020, 6300)]),
    ("Houston", 29.76, -95.37, "North America", 1, 15, 1836, None, [(1836, "Houston")],
     [(1836, 3), (1900, 45), (1950, 596), (2020, 6370)]),
    ("Denver", 39.74, -104.99, "North America", 0, 1600, 1858, None, [(1858, "Denver")],
     [(1858, 5), (1900, 134), (1950, 416), (2020, 2820)]),
    ("Salt Lake City", 40.76, -111.89, "North America", 0, 1300, 1847, None, [(1847, "Salt Lake City")],
     [(1847, 4), (1900, 54), (1950, 182), (2020, 1180)]),
    ("Seattle", 47.61, -122.33, "North America", 1, 30, 1851, None, [(1851, "Seattle")],
     [(1851, 3), (1900, 81), (1950, 468), (2020, 3430)]),
    ("Los Angeles", 34.05, -118.24, "North America", 1, 90, 1781, None, [(1781, "Los Angeles")],
     [(1781, 2), (1880, 11), (1900, 102), (1950, 1970), (2020, 12460)]),
    ("Toronto", 43.65, -79.38, "North America", 0, 80, 1793, None, [(1793, "York"), (1834, "Toronto")],
     [(1793, 3), (1850, 31), (1900, 208), (1950, 1117), (2020, 6190)]),
    ("Quebec", 46.81, -71.21, "North America", 1, 45, 1608, None, [(1608, "Quebec")],
     [(1608, 2), (1750, 8), (1850, 42), (1900, 69), (1950, 275), (2020, 830)]),

    # --- EASTERN EUROPE / KIEVAN RUS ---
    ("Minsk", 53.90, 27.56, "Eastern Europe", 0, 220, 1067, None, [(1067, "Minsk")],
     [(1067, 6), (1400, 10), (1700, 12), (1900, 91), (1950, 274), (2020, 2020)]),
    ("Vilnius", 54.68, 25.28, "Eastern Europe", 0, 115, 1323, None, [(1323, "Vilnius")],
     [(1323, 8), (1550, 30), (1800, 25), (1900, 155), (1950, 196), (2020, 588)]),
    ("Lviv", 49.84, 24.03, "Eastern Europe", 0, 290, 1256, None, [(1256, "Lviv")],
     [(1256, 8), (1550, 22), (1800, 41), (1900, 160), (1950, 350), (2020, 720)]),
    ("Gdansk", 54.35, 18.65, "Eastern Europe", 1, 10, 997, None, [(997, "Gdansk")],
     [(997, 8), (1450, 30), (1650, 70), (1850, 65), (1900, 141), (2020, 470)]),
    ("Wroclaw", 51.11, 17.04, "Eastern Europe", 0, 120, 1000, None, [(1000, "Wroclaw")],
     [(1000, 8), (1400, 20), (1750, 52), (1900, 423), (1950, 309), (2020, 643)]),
    ("Chernihiv", 51.50, 31.29, "Eastern Europe", 0, 135, 907, None, [(907, "Chernihiv")],
     [(907, 10), (1150, 28), (1400, 8), (1750, 10), (1900, 28), (2020, 286)]),
    ("Odessa", 46.48, 30.72, "Eastern Europe", 1, 40, 1794, None, [(1794, "Odessa")],
     [(1794, 5), (1850, 90), (1900, 404), (1950, 600), (2020, 1015)]),
    ("Kharkiv", 49.99, 36.23, "Eastern Europe", 0, 150, 1654, None, [(1654, "Kharkiv")],
     [(1654, 6), (1800, 12), (1900, 174), (1950, 833), (2020, 1440)]),
    ("Rostov-on-Don", 47.24, 39.70, "Russia", 1, 70, 1749, None, [(1749, "Rostov-on-Don")],
     [(1749, 4), (1850, 15), (1900, 120), (1950, 550), (2020, 1138)]),
    ("Yaroslavl", 57.63, 39.87, "Russia", 0, 100, 1010, None, [(1010, "Yaroslavl")],
     [(1010, 6), (1300, 14), (1650, 24), (1850, 28), (1900, 72), (2020, 608)]),
]

NEW_EDGES = [
    # North America branching web (Atlantic, Great Lakes, Ohio/Mississippi, Gulf, Rockies, Pacific)
    ("Quebec", "Montreal", 3.0, 0, 1, []),
    ("Montreal", "Toronto", 5.5, 0, 1, []),
    ("Toronto", "Detroit", 4.5, 0, 1, []),
    ("Toronto", "New York", 6.0, 0, 1, [(42.9, -78.9)]),
    ("Philadelphia", "Baltimore", 2.0, 0, 1, []),
    ("Baltimore", "Washington", 1.2, 0, 1, []),
    ("Washington", "Charleston", 7.5, 0, 1, [(35.8, -78.6)]),
    ("Charleston", "Atlanta", 5.0, 0, 1, []),
    ("Atlanta", "New Orleans", 7.5, 0, 1, [(32.4, -86.3)]),
    ("Philadelphia", "Pittsburgh", 5.0, 0, 1, []),
    ("Pittsburgh", "Detroit", 4.5, 0, 1, [(41.5, -81.7)]),
    ("Pittsburgh", "Cincinnati", 5.0, 0, 1, []),
    ("Cincinnati", "Atlanta", 6.5, 0, 1, [(36.2, -86.8)]),
    ("Cincinnati", "St. Louis", 5.5, 0, 1, []),
    ("Detroit", "Chicago", 4.5, 0, 1, []),
    ("Chicago", "Minneapolis", 6.0, 0, 1, []),
    ("Chicago", "St. Louis", 4.5, 0, 1, []),
    ("St. Louis", "New Orleans", 10.0, 0, 1, [(35.1, -90.0)]),
    ("St. Louis", "Kansas City", 4.2, 0, 1, []),
    ("Kansas City", "Dallas", 7.5, 0, 1, [(35.5, -97.5)]),
    ("Dallas", "Houston", 4.0, 0, 1, []),
    ("Houston", "New Orleans", 5.5, 0, 1, []),
    ("Kansas City", "Denver", 8.5, 0, 1, []),
    ("Denver", "Salt Lake City", 7.5, 0, 1, []),
    ("Salt Lake City", "San Francisco", 10.5, 0, 1, [(39.5, -119.8)]),
    ("Salt Lake City", "Seattle", 11.5, 0, 1, [(43.6, -116.2)]),
    ("Salt Lake City", "Los Angeles", 9.5, 0, 1, [(36.2, -115.1)]),
    ("San Francisco", "Los Angeles", 6.0, 0, 1, []),
    ("San Francisco", "Seattle", 11.0, 0, 1, [(45.5, -122.7)]),
    ("Dallas", "Los Angeles", 16.0, 0, 1, [(31.8, -106.5), (33.4, -112.1)]),

    # Eastern Europe / Kievan Rus branching web (Dnieper, Vistula, Baltic, Black Sea, Upper Volga)
    ("Warsaw", "Gdansk", 5.0, 0, 1, []),
    ("Warsaw", "Wroclaw", 5.0, 0, 1, []),
    ("Wroclaw", "Prague", 4.0, 0, 1, []),
    ("Wroclaw", "Berlin", 5.0, 0, 1, []),
    ("Warsaw", "Lviv", 5.5, 0, 1, []),
    ("Krakow", "Lviv", 4.8, 0, 1, []),
    ("Lviv", "Kyiv", 7.5, 0, 1, []),
    ("Warsaw", "Vilnius", 6.0, 0, 1, []),
    ("Vilnius", "Riga", 4.5, 0, 1, []),
    ("Vilnius", "Minsk", 3.0, 0, 1, []),
    ("Minsk", "Smolensk", 5.0, 0, 1, []),
    ("Minsk", "Kyiv", 7.0, 0, 1, []),
    ("Kyiv", "Chernihiv", 2.5, 0, 1, []),
    ("Chernihiv", "Smolensk", 6.5, 0, 1, []),
    ("Chernihiv", "Moscow", 9.0, 0, 1, [(53.2, 34.4)]),
    ("Kyiv", "Odessa", 7.0, 0, 1, []),
    ("Kyiv", "Kharkiv", 7.0, 0, 1, []),
    ("Kharkiv", "Moscow", 9.5, 0, 1, [(51.7, 36.2)]),
    ("Kharkiv", "Rostov-on-Don", 6.5, 0, 1, []),
    ("Rostov-on-Don", "Astrakhan", 10.5, 0, 1, [(48.7, 44.5)]),
    ("Moscow", "Yaroslavl", 4.0, 0, 1, []),
    ("Yaroslavl", "Nizhny Novgorod", 5.0, 0, 1, []),
]

NEW_SATELLITES = [
    # North America dated market/rail/industrial towns
    (41.50, -81.69, 1796, 2020, 1),  # Cleveland
    (42.89, -78.88, 1801, 2020, 1),  # Buffalo
    (37.54, -77.44, 1737, 2020, 2),  # Richmond
    (32.08, -81.09, 1733, 2020, 2),  # Savannah
    (36.16, -86.78, 1779, 2020, 2),  # Nashville
    (35.15, -90.05, 1819, 2020, 2),  # Memphis
    (38.25, -85.76, 1778, 2020, 2),  # Louisville
    (39.77, -86.16, 1821, 2020, 1),  # Indianapolis
    (43.04, -87.91, 1835, 2020, 1),  # Milwaukee
    (41.26, -95.93, 1854, 2020, 1),  # Omaha
    (35.47, -97.52, 1889, 2020, 1),  # Oklahoma City
    (29.42, -98.49, 1718, 2020, 2),  # San Antonio
    (30.27, -97.74, 1839, 2020, 2),  # Austin
    (35.08, -106.65, 1706, 2020, 2), # Albuquerque
    (33.45, -112.07, 1868, 2020, 1), # Phoenix
    (32.72, -117.16, 1769, 2020, 2), # San Diego
    (45.52, -122.68, 1845, 2020, 1), # Portland
    (49.28, -123.12, 1867, 2020, 1), # Vancouver
    (45.42, -75.70, 1826, 2020, 1),  # Ottawa
    (25.76, -80.19, 1896, 2020, 1),  # Miami
    (27.95, -82.46, 1849, 2020, 1),  # Tampa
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
                if abs(nd["lat"] - lat) < 0.45 and abs(nd["lon"] - lon) < 0.45:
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
    print(f"Enriched NA & EE {WORLD_PATH}: +{added_nodes} cities (total {len(nodes)}), +{added_edges} corridors (total {len(edges)}), +{added_sats} satellites (total {len(sats)})")


if __name__ == "__main__":
    main()
