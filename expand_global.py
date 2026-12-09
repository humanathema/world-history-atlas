#!/usr/bin/env python3
"""
Idempotently expand viewer/data/world.json with historically grounded cities,
population trajectories, dated satellite towns, and real overland/river/maritime
corridors across:
  - Korea & Steppe Bridge (linking China <-> Japan & Eurasia)
  - Southeast Asia & Maritime Nusantara
  - Sub-Saharan Africa (Sahel, Ethiopia, Swahili Coast, Southern Africa)
  - The Americas (Mesoamerica, Andes + Qhapaq Nan, North America)
  - Australasia & Oceania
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
    # --- KOREA & STEPPE BRIDGE ---
    ("Gyeongju", 35.85, 129.22, "East Asia", 0, 50, -57, None, [(-57, "Seorabeol"), (935, "Gyeongju")],
     [(-57, 15), (400, 60), (750, 180), (1000, 40), (1600, 20), (1900, 25), (2020, 255)]),
    ("Seoul", 37.56, 126.98, "East Asia", 0, 45, 18, None, [(18, "Wiryeseong"), (1394, "Hanyang"), (1945, "Seoul")],
     [(18, 12), (900, 25), (1400, 100), (1700, 190), (1900, 200), (1950, 1020), (2020, 9770)]),
    ("Kaesong", 37.97, 126.56, "East Asia", 0, 80, 918, None, [(918, "Gaegyeong"), (1392, "Kaesong")],
     [(918, 40), (1150, 130), (1392, 60), (1700, 25), (1900, 35), (2020, 310)]),
    ("Pyongyang", 39.03, 125.75, "East Asia", 0, 35, -194, None, [(-194, "Wanggom-song"), (427, "Pyongyang")],
     [(-194, 18), (500, 80), (1100, 40), (1600, 35), (1900, 45), (1950, 515), (2020, 3080)]),
    ("Busan", 35.18, 129.07, "East Asia", 1, 20, 500, None, [(500, "Dongnae"), (1407, "Busan")],
     [(500, 8), (1400, 18), (1700, 25), (1900, 38), (1950, 950), (2020, 3400)]),
    ("Shenyang", 41.80, 123.43, "East Asia", 0, 55, -300, None, [(-300, "Houcheng"), (1625, "Mukden"), (1914, "Shenyang")],
     [(-300, 10), (1100, 30), (1630, 85), (1850, 160), (1900, 250), (1950, 2090), (2020, 7200)]),
    ("Karakorum", 47.20, 102.84, "Central Asia", 0, 1460, 1220, 1585, [(1220, "Karakorum")],
     [(1220, 15), (1250, 35), (1388, 12), (1585, 5)]),

    # --- SOUTHEAST ASIA ---
    ("Angkor", 13.41, 103.87, "Southeast Asia", 0, 25, 802, 1550, [(802, "Yasodharapura"), (1150, "Angkor")],
     [(802, 40), (1050, 220), (1200, 450), (1350, 180), (1450, 40), (1550, 10)]),
    ("Ayutthaya", 14.35, 100.57, "Southeast Asia", 0, 10, 1351, 1767, [(1351, "Ayutthaya")],
     [(1351, 45), (1500, 150), (1680, 250), (1767, 15)]),
    ("Bangkok", 13.75, 100.50, "Southeast Asia", 1, 5, 1782, None, [(1782, "Bangkok")],
     [(1782, 45), (1850, 160), (1900, 370), (1950, 1360), (2020, 10540)]),
    ("Bagan", 21.17, 94.86, "Southeast Asia", 0, 65, 849, 1350, [(849, "Pagan")],
     [(849, 25), (1100, 120), (1250, 150), (1350, 18)]),
    ("Hanoi", 21.03, 105.85, "Southeast Asia", 0, 15, 200, None, [(200, "Long Bien"), (1010, "Thang Long"), (1831, "Hanoi")],
     [(200, 20), (1010, 50), (1450, 95), (1750, 110), (1900, 120), (1950, 280), (2020, 4870)]),
    ("Ho Chi Minh City", 10.82, 106.63, "Southeast Asia", 1, 10, 1698, None, [(1698, "Saigon"), (1976, "Ho Chi Minh City")],
     [(1698, 15), (1850, 55), (1900, 190), (1950, 1210), (2020, 8830)]),
    ("Malacca", 2.19, 102.25, "Southeast Asia", 1, 10, 1400, None, [(1400, "Malacca")],
     [(1400, 20), (1500, 100), (1650, 30), (1900, 25), (2020, 580)]),
    ("Singapore", 1.35, 103.82, "Southeast Asia", 1, 15, 1299, None, [(1299, "Temasek"), (1819, "Singapore")],
     [(1299, 10), (1400, 5), (1819, 10), (1900, 228), (1950, 1022), (2020, 5685)]),
    ("Palembang", -2.99, 104.76, "Southeast Asia", 1, 10, 650, None, [(650, "Srivijaya"), (1377, "Palembang")],
     [(650, 35), (900, 85), (1200, 45), (1600, 35), (1900, 60), (2020, 1660)]),
    ("Jakarta", -6.21, 106.85, "Southeast Asia", 1, 10, 1527, None, [(1527, "Jayakarta"), (1619, "Batavia"), (1945, "Jakarta")],
     [(1527, 15), (1700, 75), (1850, 95), (1900, 145), (1950, 1450), (2020, 10770)]),
    ("Manila", 14.60, 120.98, "Southeast Asia", 1, 10, 1250, None, [(1250, "Maynila"), (1571, "Manila")],
     [(1250, 10), (1571, 25), (1700, 45), (1850, 140), (1900, 220), (1950, 1540), (2020, 13920)]),

    # --- SUB-SAHARAN AFRICA ---
    ("Timbuktu", 16.77, -3.01, "Africa", 0, 260, 1100, None, [(1100, "Timbuktu")],
     [(1100, 10), (1350, 40), (1550, 75), (1750, 25), (1900, 10), (2020, 55)]),
    ("Gao", 16.27, -0.05, "Africa", 0, 225, 700, None, [(700, "Gao")],
     [(700, 12), (1050, 35), (1490, 70), (1700, 18), (1900, 10), (2020, 86)]),
    ("Djenne", 13.91, -4.55, "Africa", 0, 275, -250, None, [(-250, "Jenne-Jeno"), (1200, "Djenne")],
     [(-250, 8), (800, 25), (1400, 35), (1700, 20), (1900, 12), (2020, 33)]),
    ("Kano", 12.00, 8.52, "Africa", 0, 480, 999, None, [(999, "Kano")],
     [(999, 12), (1450, 45), (1700, 50), (1850, 40), (1900, 50), (1950, 130), (2020, 3990)]),
    ("Benin City", 6.34, 5.63, "Africa", 0, 80, 900, None, [(900, "Edo"), (1440, "Benin City")],
     [(900, 15), (1450, 60), (1650, 70), (1850, 30), (1900, 20), (1950, 55), (2020, 1730)]),
    ("Lagos", 6.52, 3.38, "Africa", 1, 10, 1600, None, [(1600, "Eko"), (1851, "Lagos")],
     [(1600, 8), (1800, 20), (1900, 42), (1950, 325), (2020, 14370)]),
    ("Aksum", 14.12, 38.72, "Africa", 0, 2130, -100, None, [(-100, "Aksum")],
     [(-100, 15), (350, 45), (650, 25), (1000, 8), (1900, 10), (2020, 70)]),
    ("Gondar", 12.60, 37.47, "Africa", 0, 2130, 1636, None, [(1636, "Gondar")],
     [(1636, 35), (1720, 65), (1850, 25), (1900, 15), (2020, 360)]),
    ("Addis Ababa", 9.03, 38.74, "Africa", 0, 2355, 1886, None, [(1886, "Addis Ababa")],
     [(1886, 15), (1900, 50), (1950, 392), (2020, 4790)]),
    ("Kilwa", -8.96, 39.51, "Africa", 1, 10, 950, 1840, [(950, "Kilwa Kisiwani")],
     [(950, 10), (1330, 30), (1500, 25), (1750, 10), (1840, 4)]),
    ("Mombasa", -4.04, 39.67, "Africa", 1, 15, 900, None, [(900, "Mombasa")],
     [(900, 8), (1400, 20), (1700, 18), (1900, 27), (1950, 94), (2020, 1290)]),
    ("Great Zimbabwe", -20.27, 30.93, "Africa", 0, 1140, 1050, 1500, [(1050, "Great Zimbabwe")],
     [(1050, 8), (1350, 22), (1450, 18), (1500, 4)]),
    ("Cape Town", -33.92, 18.42, "Africa", 1, 25, 1652, None, [(1652, "Cape Town")],
     [(1652, 4), (1800, 16), (1900, 170), (1950, 618), (2020, 4620)]),
    ("Johannesburg", -26.20, 28.05, "Africa", 0, 1750, 1886, None, [(1886, "Johannesburg")],
     [(1886, 10), (1900, 105), (1950, 900), (2020, 5780)]),

    # --- THE AMERICAS ---
    ("Teotihuacan", 19.69, -98.84, "Mesoamerica", 0, 2300, -100, 650, [(-100, "Teotihuacan")],
     [(-100, 30), (200, 100), (450, 150), (650, 25)]),
    ("Mexico City", 19.43, -99.13, "Mesoamerica", 0, 2240, 1325, None, [(1325, "Tenochtitlan"), (1521, "Mexico City")],
     [(1325, 25), (1500, 220), (1600, 75), (1800, 137), (1900, 369), (1950, 2880), (2020, 21780)]),
    ("Tikal", 17.22, -89.62, "Mesoamerica", 0, 250, -300, 920, [(-300, "Yax Mutal"), (300, "Tikal")],
     [(-300, 10), (500, 50), (750, 75), (920, 8)]),
    ("Chichen Itza", 20.68, -88.57, "Mesoamerica", 0, 30, 600, 1250, [(600, "Chichen Itza")],
     [(600, 12), (950, 45), (1150, 40), (1250, 8)]),
    ("Veracruz", 19.17, -96.13, "Mesoamerica", 1, 10, 1519, None, [(1519, "Veracruz")],
     [(1519, 5), (1700, 15), (1900, 30), (1950, 105), (2020, 810)]),
    ("Cusco", -13.53, -71.97, "South America", 0, 3400, 1100, None, [(1100, "Cusco")],
     [(1100, 12), (1450, 60), (1520, 150), (1700, 35), (1900, 20), (2020, 430)]),
    ("Tiwanaku", -16.55, -68.67, "South America", 0, 3850, 100, 1050, [(100, "Tiwanaku")],
     [(100, 10), (600, 40), (850, 50), (1050, 8)]),
    ("Lima", -12.05, -77.04, "South America", 1, 150, 1535, None, [(1535, "Lima")],
     [(1535, 10), (1700, 37), (1850, 85), (1900, 130), (1950, 1066), (2020, 10720)]),
    ("Quito", -0.18, -78.47, "South America", 0, 2850, 1480, None, [(1480, "Quito")],
     [(1480, 25), (1700, 30), (1900, 52), (1950, 212), (2020, 1870)]),
    ("Bogota", 4.71, -74.07, "South America", 0, 2640, 1538, None, [(1538, "Santafe de Bogota"), (1819, "Bogota")],
     [(1538, 12), (1750, 22), (1900, 100), (1950, 676), (2020, 10980)]),
    ("Potosi", -19.58, -65.75, "South America", 0, 4060, 1545, None, [(1545, "Potosi")],
     [(1545, 15), (1610, 160), (1750, 35), (1900, 22), (2020, 190)]),
    ("Buenos Aires", -34.60, -58.38, "South America", 1, 25, 1580, None, [(1580, "Buenos Aires")],
     [(1580, 4), (1750, 18), (1850, 90), (1900, 821), (1950, 5098), (2020, 15150)]),
    ("Rio de Janeiro", -22.91, -43.17, "South America", 1, 15, 1565, None, [(1565, "Rio de Janeiro")],
     [(1565, 5), (1750, 30), (1850, 205), (1900, 692), (1950, 2950), (2020, 13460)]),
    ("Sao Paulo", -23.55, -46.63, "South America", 0, 760, 1554, None, [(1554, "Sao Paulo")],
     [(1554, 4), (1850, 25), (1900, 240), (1950, 2334), (2020, 22040)]),
    ("Santiago", -33.45, -70.67, "South America", 0, 570, 1541, None, [(1541, "Santiago")],
     [(1541, 4), (1750, 22), (1900, 296), (1950, 1322), (2020, 6770)]),
    ("Cahokia", 38.65, -90.06, "North America", 0, 125, 900, 1360, [(900, "Cahokia")],
     [(900, 8), (1100, 28), (1250, 18), (1360, 4)]),
    ("New York", 40.71, -74.01, "North America", 1, 15, 1624, None, [(1624, "New Amsterdam"), (1664, "New York")],
     [(1624, 3), (1750, 14), (1800, 60), (1850, 696), (1900, 4242), (1950, 12338), (2020, 18800)]),
    ("Boston", 42.36, -71.06, "North America", 1, 15, 1630, None, [(1630, "Boston")],
     [(1630, 3), (1750, 16), (1850, 137), (1900, 560), (1950, 2551), (2020, 4310)]),
    ("Philadelphia", 39.95, -75.16, "North America", 1, 15, 1682, None, [(1682, "Philadelphia")],
     [(1682, 4), (1775, 35), (1850, 408), (1900, 1294), (1950, 3128), (2020, 5720)]),
    ("Chicago", 41.88, -87.63, "North America", 0, 180, 1833, None, [(1833, "Chicago")],
     [(1833, 4), (1870, 299), (1900, 1699), (1950, 4999), (2020, 8865)]),
    ("New Orleans", 29.95, -90.07, "North America", 1, 5, 1718, None, [(1718, "New Orleans")],
     [(1718, 4), (1800, 10), (1850, 116), (1900, 287), (1950, 661), (2020, 1020)]),
    ("San Francisco", 37.77, -122.42, "North America", 1, 20, 1776, None, [(1776, "San Francisco")],
     [(1776, 3), (1850, 35), (1900, 343), (1950, 1855), (2020, 3315)]),
    ("Montreal", 45.50, -73.57, "North America", 1, 35, 1642, None, [(1642, "Ville-Marie"), (1760, "Montreal")],
     [(1642, 3), (1760, 8), (1850, 58), (1900, 268), (1950, 1343), (2020, 4220)]),

    # --- AUSTRALASIA & OCEANIA ---
    ("Sydney", -33.87, 151.21, "Oceania", 1, 20, 1788, None, [(1788, "Sydney")],
     [(1788, 3), (1850, 54), (1900, 488), (1950, 1690), (2020, 4925)]),
    ("Melbourne", -37.81, 144.96, "Oceania", 1, 25, 1835, None, [(1835, "Melbourne")],
     [(1835, 4), (1860, 125), (1900, 496), (1950, 1332), (2020, 4968)]),
    ("Brisbane", -27.47, 153.02, "Oceania", 1, 25, 1824, None, [(1824, "Brisbane")],
     [(1824, 3), (1900, 119), (1950, 442), (2020, 2406)]),
    ("Auckland", -36.85, 174.76, "Oceania", 1, 25, 1840, None, [(1840, "Auckland")],
     [(1840, 4), (1900, 67), (1950, 319), (2020, 1606)]),
    ("Wellington", -41.29, 174.78, "Oceania", 1, 20, 1840, None, [(1840, "Wellington")],
     [(1840, 4), (1900, 49), (1950, 208), (2020, 415)]),
]

NEW_EDGES = [
    # Korea & Steppe Bridge (linking China <-> Korea <-> Japan!)
    ("Beijing", "Shenyang", 9.0, 0, 1, [(40.0, 119.7)]),
    ("Shenyang", "Pyongyang", 6.5, 0, 1, [(40.1, 124.4)]),
    ("Pyongyang", "Kaesong", 3.5, 0, 1, []),
    ("Kaesong", "Seoul", 1.8, 0, 1, []),
    ("Seoul", "Gyeongju", 6.2, 0, 1, [(36.5, 128.2)]),
    ("Gyeongju", "Busan", 1.8, 0, 1, []),
    ("Busan", "Fukuoka", 2.5, 1, 0, [(34.4, 129.4)]),  # Korea Strait maritime bridge!
    ("Beijing", "Karakorum", 18.0, 0, 1, [(43.5, 111.5)]),

    # Southeast Asia
    ("Hanoi", "Angkor", 14.0, 0, 1, [(17.5, 105.0)]),
    ("Angkor", "Ayutthaya", 7.5, 0, 1, []),
    ("Angkor", "Bangkok", 8.0, 0, 1, []),
    ("Ayutthaya", "Bangkok", 1.5, 0, 1, []),
    ("Bangkok", "Ho Chi Minh City", 11.0, 0, 1, [(11.5, 104.9)]),
    ("Ayutthaya", "Bagan", 13.0, 0, 1, [(18.8, 99.0)]),
    ("Bangkok", "Malacca", 15.0, 0, 1, [(7.0, 100.5)]),
    ("Malacca", "Singapore", 3.5, 0, 1, []),
    ("Singapore", "Palembang", 4.5, 1, 0, [(0.0, 104.5)]),
    ("Palembang", "Jakarta", 6.0, 1, 0, [(-4.8, 106.0)]),
    ("Singapore", "Ho Chi Minh City", 6.5, 1, 0, [(6.0, 105.5)]),
    ("Ho Chi Minh City", "Manila", 8.0, 1, 0, [(12.5, 114.0)]),
    ("Guangzhou", "Hanoi", 11.0, 0, 1, [(22.8, 108.3)]),

    # Sub-Saharan Africa
    ("Timbuktu", "Djenne", 6.5, 0, 1, [(15.2, -3.8)]),
    ("Timbuktu", "Gao", 6.0, 0, 1, [(16.8, -1.5)]),
    ("Gao", "Kano", 14.0, 0, 1, [(13.5, 4.5)]),
    ("Kano", "Benin City", 12.0, 0, 1, [(9.0, 7.0)]),
    ("Benin City", "Lagos", 4.5, 0, 1, []),
    ("Aksum", "Gondar", 5.5, 0, 1, []),
    ("Gondar", "Addis Ababa", 8.5, 0, 1, [(10.8, 38.0)]),
    ("Mombasa", "Kilwa", 6.0, 1, 0, [(-6.2, 39.3)]),
    ("Kilwa", "Great Zimbabwe", 16.0, 0, 1, [(-15.5, 36.0)]),
    ("Cape Town", "Johannesburg", 14.0, 0, 1, [(-29.5, 24.0)]),

    # The Americas
    ("Teotihuacan", "Mexico City", 1.2, 0, 1, []),
    ("Mexico City", "Veracruz", 7.0, 0, 1, [(19.0, -98.2)]),
    ("Veracruz", "Tikal", 13.0, 0, 1, [(18.0, -93.0)]),
    ("Tikal", "Chichen Itza", 8.5, 0, 1, [(19.0, -89.2)]),
    ("Bogota", "Quito", 12.0, 0, 1, [(2.5, -76.5)]),
    ("Quito", "Lima", 16.0, 0, 1, [(-6.8, -79.8)]),     # Qhapaq Nan (Andean Royal Road)
    ("Lima", "Cusco", 11.0, 0, 1, [(-13.2, -74.2)]),
    ("Cusco", "Tiwanaku", 8.5, 0, 1, [(-15.5, -70.1)]),
    ("Tiwanaku", "Potosi", 7.5, 0, 1, [(-18.0, -67.1)]),
    ("Potosi", "Buenos Aires", 18.0, 0, 1, [(-26.8, -65.2), (-31.4, -64.2)]),
    ("Santiago", "Buenos Aires", 14.0, 0, 1, [(-32.9, -68.8)]),
    ("Buenos Aires", "Sao Paulo", 16.0, 0, 1, [(-30.0, -51.2)]),
    ("Sao Paulo", "Rio de Janeiro", 5.5, 0, 1, []),
    ("Boston", "New York", 4.0, 0, 1, []),
    ("New York", "Philadelphia", 2.0, 0, 1, []),
    ("New York", "Montreal", 6.5, 0, 1, [(42.6, -73.7)]),
    ("Philadelphia", "Chicago", 11.0, 0, 1, [(40.4, -80.0)]),
    ("Chicago", "Cahokia", 5.5, 0, 1, []),
    ("Cahokia", "New Orleans", 11.0, 0, 1, [(35.1, -90.0)]),
    ("Chicago", "New Orleans", 13.0, 0, 1, [(35.1, -90.0)]),
    ("Chicago", "San Francisco", 18.0, 0, 1, [(41.2, -96.0), (41.1, -104.8), (40.7, -111.9)]),

    # Australasia
    ("Brisbane", "Sydney", 9.5, 0, 1, [(-30.3, 153.1)]),
    ("Sydney", "Melbourne", 9.0, 0, 1, [(-35.3, 149.1)]),
    ("Auckland", "Wellington", 7.5, 0, 1, [(-38.7, 176.1)]),
    ("Sydney", "Auckland", 6.5, 1, 0, [(-35.5, 163.0)]),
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

    WORLD_PATH.write_text(json.dumps(world, separators=(",", ":")))
    print(f"Expanded globally {WORLD_PATH}: +{added_nodes} cities (total {len(nodes)}), +{added_edges} corridors (total {len(edges)})")


if __name__ == "__main__":
    main()
