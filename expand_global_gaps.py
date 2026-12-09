#!/usr/bin/env python3
"""
Global coverage gap expansion for viewer/data/world.json:
Populates every major historically deforesting / settled region that previously relied on
synthetic placeholders (or had 0 real cities):
  - Ireland, Scotland, Wales/SW England, Iceland
  - Norway, N. Sweden, Finland, Estonia
  - Tibet, Nepal, Bhutan, Ladakh
  - Manchuria & Russian Far East
  - Taiwan, Philippines, Sri Lanka, Maritime SE Asia (Java/Sumatra/Borneo/Moluccas)
  - West, Central, East, Southern Africa & Madagascar
  - Caribbean, Brazil, Southern Cone, Northern Andes, Central America/Mexico
  - Canada & Australasia (plus connecting isolated Perth & Antananarivo)

Snaps coastal coordinates onto true land pixels in terrain.bin so zero cities sit in Deep Sea.
"""
import json
import math
import re
from pathlib import Path
import numpy as np

VDATA = Path(__file__).resolve().parent / "data"
WORLD_PATH = VDATA / "world.json"
TERR_PATH = VDATA / "terrain.bin"
SYNTH_RE = re.compile(
    r"^(desert|steppe|forest|farmland|tundra|marsh|mountain|savanna|grassland|coast|plains|highland)\s+[-0-9]",
    re.I,
)


def latlon_to_grid(lat, lon, g):
    gx = (lon - g["lon0"]) / (g["lon1"] - g["lon0"]) * (g["cols"] - 1)
    gy = (lat - g["lat0"]) / (g["lat1"] - g["lat0"]) * (g["rows"] - 1)
    return round(gx, 2), round(gy, 2)


def snap_to_land(lat, lon, g, terr):
    gx, gy = latlon_to_grid(lat, lon, g)
    rows, cols = g["rows"], g["cols"]
    ix = min(cols - 1, max(0, int(round(gx))))
    iy = min(rows - 1, max(0, int(round(gy))))
    if terr[iy, ix, 0] > 1:
        return lat, lon, gx, gy
    best = None
    for r in range(1, 5):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                yy, xx = iy + dy, ix + dx
                if 0 <= yy < rows and 0 <= xx < cols and terr[yy, xx, 0] > 1:
                    d2 = dx * dx + dy * dy
                    if best is None or d2 < best[0]:
                        best = (d2, xx, yy)
        if best is not None:
            break
    if best is None:
        return lat, lon, gx, gy
    _, nx, ny = best
    nlon = g["lon0"] + nx / (cols - 1) * (g["lon1"] - g["lon0"])
    nlat = g["lat0"] + ny / (rows - 1) * (g["lat1"] - g["lat0"])
    return round(nlat, 3), round(nlon, 3), round(float(nx), 2), round(float(ny), 2)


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


# (name, lat, lon, macro, port, elev, fy, ty, nt, pop_anchors)
NEW_CITIES = [
    # --- British Isles & North Atlantic ---
    ("Dublin", 53.35, -6.26, "Europe", 1, 20, 841, None, [(841, "Dyflin"), (1171, "Dublin")],
     [(841, 4), (1100, 12), (1500, 18), (1750, 130), (1850, 260), (1950, 520), (2020, 1250)]),
    ("Cork", 51.90, -8.47, "Europe", 1, 15, 600, None, [(600, "Corcach"), (1185, "Cork")],
     [(600, 2), (1200, 6), (1600, 12), (1800, 75), (1950, 110), (2020, 210)]),
    ("Galway", 53.27, -9.05, "Europe", 1, 15, 1124, None, [(1124, "Galway")],
     [(1124, 3), (1500, 8), (1800, 20), (1950, 22), (2020, 85)]),
    ("Belfast", 54.60, -5.93, "Europe", 1, 15, 445, None, [(445, "Armagh"), (1613, "Belfast")],
     [(445, 3), (1000, 6), (1700, 10), (1850, 100), (1950, 440), (2020, 640)]),
    ("Limerick", 52.66, -8.63, "Europe", 1, 15, 812, None, [(812, "Limerick")],
     [(812, 3), (1200, 7), (1700, 18), (1850, 55), (1950, 50), (2020, 95)]),
    ("Edinburgh", 55.95, -3.19, "Europe", 1, 50, 600, None, [(600, "Din Eidyn"), (1124, "Edinburgh")],
     [(600, 3), (1200, 12), (1550, 28), (1750, 58), (1850, 160), (1950, 467), (2020, 540)]),
    ("Glasgow", 55.86, -4.25, "Europe", 1, 30, 550, None, [(550, "Glasgow")],
     [(550, 2), (1200, 6), (1650, 15), (1800, 80), (1850, 330), (1950, 1090), (2020, 1680)]),
    ("Aberdeen", 57.15, -2.10, "Europe", 1, 20, 1100, None, [(1100, "Aberdeen")],
     [(1100, 4), (1500, 9), (1800, 27), (1950, 182), (2020, 230)]),
    ("Scone", 56.40, -3.43, "Europe", 0, 25, 843, None, [(843, "Scone"), (1200, "Perth (Scotland)")],
     [(843, 3), (1200, 8), (1600, 10), (1850, 24), (1950, 40), (2020, 48)]),
    ("Inverness", 57.48, -4.22, "Europe", 1, 15, 565, None, [(565, "Inverness")],
     [(565, 2), (1200, 4), (1700, 8), (1900, 22), (2020, 65)]),
    ("Cardiff", 51.48, -3.18, "Europe", 1, 15, 75, None, [(75, "Cardiff")],
     [(75, 3), (1200, 5), (1800, 12), (1900, 165), (1950, 244), (2020, 480)]),
    ("Bristol", 51.45, -2.59, "Europe", 1, 20, 1000, None, [(1000, "Bristol")],
     [(1000, 6), (1400, 14), (1700, 28), (1850, 138), (1950, 442), (2020, 690)]),
    ("Exeter", 50.72, -3.53, "Europe", 0, 40, 55, None, [(55, "Isca Dumnoniorum"), (900, "Exeter")],
     [(55, 5), (1100, 7), (1600, 14), (1850, 40), (1950, 75), (2020, 135)]),
    ("Reykjavik", 64.15, -21.94, "Europe", 1, 15, 874, None, [(874, "Reykjavik")],
     [(874, 1), (1500, 2), (1800, 3), (1900, 7), (1950, 56), (2020, 235)]),

    # --- Scandinavia, Finland & Estonia ---
    ("Oslo", 59.91, 10.75, "Europe", 1, 25, 1000, None, [(1000, "Oslo"), (1624, "Christiania"), (1925, "Oslo")],
     [(1000, 4), (1300, 8), (1650, 10), (1850, 40), (1950, 434), (2020, 1040)]),
    ("Bergen", 60.39, 5.32, "Europe", 1, 20, 1070, None, [(1070, "Bergen")],
     [(1070, 5), (1350, 14), (1650, 16), (1850, 26), (1950, 113), (2020, 285)]),
    ("Trondheim", 63.43, 10.40, "Europe", 1, 20, 997, None, [(997, "Nidaros"), (1537, "Trondheim")],
     [(997, 4), (1250, 8), (1650, 8), (1850, 16), (1950, 57), (2020, 205)]),
    ("Stavanger", 58.97, 5.73, "Europe", 1, 20, 1125, None, [(1125, "Stavanger")],
     [(1125, 3), (1600, 4), (1850, 12), (1950, 51), (2020, 230)]),
    ("Tromso", 69.65, 18.96, "Europe", 1, 15, 1250, None, [(1250, "Tromso")],
     [(1250, 1), (1794, 2), (1900, 7), (1950, 12), (2020, 77)]),
    ("Uppsala", 59.86, 17.64, "Europe", 0, 25, 400, None, [(400, "Gamla Uppsala"), (1273, "Uppsala")],
     [(400, 4), (1100, 6), (1500, 8), (1850, 8), (1950, 63), (2020, 230)]),
    ("Gothenburg", 57.71, 11.97, "Europe", 1, 15, 1621, None, [(1621, "Gothenburg")],
     [(1621, 5), (1750, 12), (1850, 26), (1950, 354), (2020, 610)]),
    ("Turku", 60.45, 22.27, "Europe", 1, 15, 1229, None, [(1229, "Abo (Turku)")],
     [(1229, 3), (1500, 6), (1800, 12), (1950, 102), (2020, 280)]),
    ("Helsinki", 60.17, 24.94, "Europe", 1, 15, 1550, None, [(1550, "Helsingfors"), (1812, "Helsinki")],
     [(1550, 3), (1750, 5), (1850, 22), (1950, 369), (2020, 1300)]),
    ("Viipuri", 60.71, 28.75, "Europe", 1, 15, 1293, None, [(1293, "Viipuri"), (1944, "Vyborg")],
     [(1293, 3), (1600, 6), (1900, 32), (1950, 50), (2020, 75)]),
    ("Oulu", 65.01, 25.47, "Europe", 1, 15, 1605, None, [(1605, "Oulu")],
     [(1605, 2), (1800, 5), (1950, 38), (2020, 207)]),
    ("Tallinn", 59.44, 24.75, "Europe", 1, 20, 1154, None, [(1154, "Reval"), (1918, "Tallinn")],
     [(1154, 4), (1400, 10), (1700, 12), (1900, 65), (1950, 210), (2020, 440)]),

    # --- Tibet, Nepal & Himalayas ---
    ("Lhasa", 29.65, 91.11, "East Asia", 0, 3650, 633, None, [(633, "Lhasa")],
     [(633, 12), (800, 30), (1400, 25), (1650, 45), (1850, 50), (1950, 45), (2020, 560)]),
    ("Shigatse", 29.27, 88.88, "East Asia", 0, 3840, 1447, None, [(1447, "Shigatse")],
     [(1447, 8), (1700, 18), (1900, 20), (1950, 25), (2020, 120)]),
    ("Kathmandu", 27.72, 85.32, "South Asia", 0, 1400, -200, None, [(-200, "Patan"), (723, "Kathmandu")],
     [(-200, 8), (600, 20), (1200, 35), (1600, 55), (1850, 70), (1950, 150), (2020, 1440)]),
    ("Leh", 34.15, 77.58, "South Asia", 0, 3500, 950, None, [(950, "Leh")],
     [(950, 4), (1600, 10), (1900, 8), (2020, 35)]),
    ("Thimphu", 27.47, 89.64, "South Asia", 0, 2320, 1637, None, [(1637, "Punakha"), (1961, "Thimphu")],
     [(1637, 4), (1850, 6), (1950, 10), (2020, 115)]),

    # --- Manchuria & Russian Far East ---
    ("Harbin", 45.80, 126.53, "East Asia", 0, 150, 1115, None, [(1115, "Shangjing"), (1898, "Harbin")],
     [(1115, 35), (1234, 10), (1898, 40), (1950, 1012), (2020, 6400)]),
    ("Changchun", 43.82, 125.32, "East Asia", 0, 210, 1800, None, [(1800, "Changchun")],
     [(1800, 15), (1900, 80), (1950, 765), (2020, 4450)]),
    ("Dalian", 38.91, 121.61, "East Asia", 1, 25, 1898, None, [(1898, "Dalny"), (1905, "Dalian")],
     [(1898, 25), (1930, 300), (1950, 678), (2020, 5700)]),
    ("Jilin", 43.84, 126.55, "East Asia", 0, 200, 1673, None, [(1673, "Jilin")],
     [(1673, 12), (1850, 45), (1950, 360), (2020, 1900)]),
    ("Qiqihar", 47.35, 123.92, "East Asia", 0, 150, 1691, None, [(1691, "Qiqihar")],
     [(1691, 10), (1850, 35), (1950, 270), (2020, 1400)]),
    ("Khabarovsk", 48.48, 135.07, "Russia", 0, 75, 1858, None, [(1858, "Khabarovsk")],
     [(1858, 4), (1900, 16), (1950, 260), (2020, 616)]),

    # --- Taiwan, Philippines, Sri Lanka & Maritime SE Asia ---
    ("Tainan", 22.99, 120.21, "East Asia", 1, 15, 1624, None, [(1624, "Fort Zeelandia"), (1661, "Tainan")],
     [(1624, 12), (1750, 45), (1900, 60), (1950, 230), (2020, 1870)]),
    ("Taipei", 25.03, 121.56, "East Asia", 1, 20, 1709, None, [(1709, "Taipei")],
     [(1709, 10), (1850, 50), (1900, 90), (1950, 604), (2020, 7030)]),
    ("Cebu", 10.32, 123.89, "SE Asia", 1, 15, 1200, None, [(1200, "Sugbu"), (1565, "Cebu")],
     [(1200, 8), (1565, 15), (1850, 45), (1950, 178), (2020, 2850)]),
    ("Iloilo", 10.72, 122.56, "SE Asia", 1, 10, 1566, None, [(1566, "Iloilo")],
     [(1566, 6), (1850, 35), (1950, 115), (2020, 460)]),
    ("Davao", 7.07, 125.61, "SE Asia", 1, 20, 1848, None, [(1848, "Davao")],
     [(1848, 5), (1920, 30), (1950, 124), (2020, 1825)]),
    ("Zamboanga", 6.92, 122.08, "SE Asia", 1, 15, 1635, None, [(1635, "Zamboanga")],
     [(1635, 6), (1850, 20), (1950, 103), (2020, 977)]),
    ("Colombo", 6.93, 79.86, "South Asia", 1, 10, 1100, None, [(1100, "Colombo")],
     [(1100, 10), (1518, 25), (1800, 45), (1950, 425), (2020, 2320)]),
    ("Kandy", 7.29, 80.63, "South Asia", 0, 500, 1469, None, [(1469, "Kandy")],
     [(1469, 12), (1700, 25), (1900, 30), (1950, 57), (2020, 125)]),
    ("Surabaya", -7.26, 112.75, "SE Asia", 1, 10, 1293, None, [(1293, "Surabaya")],
     [(1293, 15), (1600, 40), (1850, 100), (1950, 679), (2020, 2940)]),
    ("Yogyakarta", -7.80, 110.36, "SE Asia", 0, 115, 1587, None, [(1587, "Mataram"), (1755, "Yogyakarta")],
     [(1587, 30), (1755, 50), (1900, 80), (1950, 244), (2020, 1150)]),
    ("Banda Aceh", 5.55, 95.32, "SE Asia", 1, 10, 1496, None, [(1496, "Aceh")],
     [(1496, 18), (1620, 55), (1850, 35), (1950, 30), (2020, 260)]),
    ("Medan", 3.59, 98.67, "SE Asia", 1, 25, 1590, None, [(1590, "Medan")],
     [(1590, 5), (1880, 25), (1950, 250), (2020, 2435)]),
    ("Banjarmasin", -3.32, 114.59, "SE Asia", 1, 5, 1526, None, [(1526, "Banjarmasin")],
     [(1526, 12), (1750, 25), (1950, 150), (2020, 670)]),
    ("Brunei", 4.90, 114.94, "SE Asia", 1, 15, 1368, None, [(1368, "Brunei")],
     [(1368, 12), (1521, 35), (1850, 20), (1950, 25), (2020, 280)]),
    ("Ternate", 0.79, 127.38, "SE Asia", 1, 20, 1257, None, [(1257, "Ternate")],
     [(1257, 8), (1550, 22), (1850, 15), (1950, 25), (2020, 205)]),

    # --- Sub-Saharan Africa & Madagascar ---
    ("Timbuktu", 16.77, -3.01, "Sub-Saharan Africa", 0, 260, 1100, None, [(1100, "Timbuktu")],
     [(1100, 10), (1350, 45), (1550, 75), (1800, 18), (1950, 8), (2020, 55)]),
    ("Gao", 16.27, -0.04, "Sub-Saharan Africa", 0, 230, 700, None, [(700, "Gao")],
     [(700, 10), (1100, 30), (1500, 65), (1800, 12), (1950, 10), (2020, 90)]),
    ("Kumasi", 6.69, -1.62, "Sub-Saharan Africa", 0, 250, 1680, None, [(1680, "Kumasi")],
     [(1680, 15), (1800, 45), (1900, 25), (1950, 99), (2020, 3350)]),
    ("Accra", 5.56, -0.20, "Sub-Saharan Africa", 1, 20, 1500, None, [(1500, "Accra")],
     [(1500, 8), (1800, 18), (1900, 25), (1950, 177), (2020, 2515)]),
    ("Dakar", 14.69, -17.44, "Sub-Saharan Africa", 1, 20, 1659, None, [(1659, "Goree"), (1857, "Dakar")],
     [(1659, 6), (1857, 15), (1950, 223), (2020, 3140)]),
    ("Abomey", 7.18, 1.99, "Sub-Saharan Africa", 0, 220, 1620, None, [(1620, "Abomey")],
     [(1620, 12), (1800, 30), (1950, 20), (2020, 100)]),
    ("Ife", 7.49, 4.56, "Sub-Saharan Africa", 0, 275, 800, None, [(800, "Ile-Ife")],
     [(800, 12), (1300, 40), (1700, 35), (1950, 110), (2020, 390)]),
    ("Sokoto", 13.06, 5.24, "Sub-Saharan Africa", 0, 280, 1804, None, [(1804, "Sokoto")],
     [(1804, 25), (1850, 60), (1950, 50), (2020, 640)]),
    ("Abidjan", 5.36, -4.01, "Sub-Saharan Africa", 1, 15, 1898, None, [(1898, "Abidjan")],
     [(1898, 5), (1950, 65), (2020, 5200)]),
    ("Mbanza-Kongo", -6.27, 14.25, "Sub-Saharan Africa", 0, 570, 1390, None, [(1390, "Mbanza-Kongo")],
     [(1390, 20), (1550, 50), (1700, 25), (1950, 12), (2020, 180)]),
    ("Kinshasa", -4.32, 15.31, "Sub-Saharan Africa", 0, 280, 1881, None, [(1881, "Leopoldville"), (1966, "Kinshasa")],
     [(1881, 8), (1920, 35), (1950, 202), (2020, 14340)]),
    ("Kampala", 0.35, 32.58, "Sub-Saharan Africa", 0, 1190, 1500, None, [(1500, "Buganda"), (1890, "Kampala")],
     [(1500, 12), (1850, 35), (1950, 53), (2020, 3298)]),
    ("Nairobi", -1.29, 36.82, "Sub-Saharan Africa", 0, 1795, 1899, None, [(1899, "Nairobi")],
     [(1899, 10), (1950, 137), (2020, 4735)]),
    ("Zanzibar", -6.16, 39.20, "Sub-Saharan Africa", 1, 15, 1000, None, [(1000, "Zanzibar")],
     [(1000, 8), (1500, 18), (1850, 60), (1950, 49), (2020, 700)]),
    ("Dar es Salaam", -6.79, 39.21, "Sub-Saharan Africa", 1, 15, 1862, None, [(1862, "Dar es Salaam")],
     [(1862, 6), (1950, 84), (2020, 6700)]),
    ("Gondar", 12.60, 37.47, "Sub-Saharan Africa", 0, 2130, 1636, None, [(1636, "Gondar")],
     [(1636, 20), (1750, 55), (1900, 15), (1950, 22), (2020, 360)]),
    ("Addis Ababa", 9.03, 38.74, "Sub-Saharan Africa", 0, 2355, 1886, None, [(1886, "Addis Ababa")],
     [(1886, 25), (1950, 392), (2020, 4794)]),
    ("Harar", 9.31, 42.12, "Sub-Saharan Africa", 0, 1885, 1520, None, [(1520, "Harar")],
     [(1520, 20), (1800, 35), (1950, 40), (2020, 150)]),
    ("Mogadishu", 2.05, 45.32, "Sub-Saharan Africa", 1, 15, 900, None, [(900, "Mogadishu")],
     [(900, 10), (1330, 30), (1800, 18), (1950, 65), (2020, 2282)]),
    ("Khartoum", 15.50, 32.56, "Sub-Saharan Africa", 0, 380, 1504, None, [(1504, "Sennar"), (1821, "Khartoum")],
     [(1504, 15), (1700, 35), (1880, 60), (1950, 183), (2020, 5829)]),
    ("Sofala", -20.15, 34.72, "Sub-Saharan Africa", 1, 10, 915, None, [(915, "Sofala"), (1890, "Beira")],
     [(915, 6), (1400, 15), (1950, 42), (2020, 530)]),
    ("Johannesburg", -26.20, 28.04, "Sub-Saharan Africa", 0, 1753, 1886, None, [(1886, "Johannesburg")],
     [(1886, 20), (1900, 150), (1950, 900), (2020, 5783)]),
    ("Durban", -29.86, 31.02, "Sub-Saharan Africa", 1, 20, 1824, None, [(1824, "Durban")],
     [(1824, 5), (1900, 68), (1950, 484), (2020, 3158)]),
    ("Maputo", -25.97, 32.58, "Sub-Saharan Africa", 1, 30, 1782, None, [(1782, "Lourenco Marques"), (1976, "Maputo")],
     [(1782, 4), (1900, 15), (1950, 92), (2020, 1110)]),
    ("Windhoek", -22.56, 17.08, "Sub-Saharan Africa", 0, 1650, 1840, None, [(1840, "Windhoek")],
     [(1840, 3), (1950, 20), (2020, 431)]),
    ("Toamasina", -18.15, 49.40, "Sub-Saharan Africa", 1, 10, 1700, None, [(1700, "Toamasina")],
     [(1700, 5), (1850, 12), (1950, 30), (2020, 326)]),
    ("Mahajanga", -15.72, 46.32, "Sub-Saharan Africa", 1, 10, 1700, None, [(1700, "Mahajanga")],
     [(1700, 5), (1850, 12), (1950, 35), (2020, 246)]),

    # --- Caribbean & Latin America ---
    ("Santo Domingo", 18.49, -69.93, "Americas", 1, 15, 1496, None, [(1496, "Santo Domingo")],
     [(1496, 6), (1600, 12), (1850, 25), (1950, 219), (2020, 3318)]),
    ("Havana", 23.11, -82.37, "Americas", 1, 20, 1515, None, [(1515, "Havana")],
     [(1515, 5), (1650, 25), (1800, 85), (1850, 180), (1950, 1147), (2020, 2140)]),
    ("Santiago de Cuba", 20.02, -75.83, "Americas", 1, 30, 1515, None, [(1515, "Santiago de Cuba")],
     [(1515, 4), (1750, 18), (1950, 163), (2020, 433)]),
    ("San Juan", 18.47, -66.11, "Americas", 1, 15, 1508, None, [(1508, "San Juan")],
     [(1508, 4), (1750, 10), (1900, 32), (1950, 451), (2020, 2448)]),
    ("Kingston", 18.00, -76.79, "Americas", 1, 20, 1518, None, [(1518, "Port Royal"), (1692, "Kingston")],
     [(1518, 4), (1750, 18), (1900, 48), (1950, 285), (2020, 591)]),
    ("Port-au-Prince", 18.54, -72.34, "Americas", 1, 30, 1749, None, [(1749, "Port-au-Prince")],
     [(1749, 8), (1800, 20), (1950, 133), (2020, 2774)]),
    ("Salvador", -12.97, -38.50, "Americas", 1, 25, 1549, None, [(1549, "Salvador da Bahia")],
     [(1549, 8), (1650, 25), (1800, 60), (1900, 205), (1950, 404), (2020, 3836)]),
    ("Recife", -8.05, -34.88, "Americas", 1, 10, 1537, None, [(1537, "Olinda"), (1630, "Recife")],
     [(1537, 6), (1700, 20), (1850, 65), (1950, 661), (2020, 4127)]),
    ("Belem", -1.46, -48.50, "Americas", 1, 15, 1616, None, [(1616, "Belem")],
     [(1616, 4), (1800, 15), (1900, 100), (1950, 237), (2020, 2335)]),
    ("Manaus", -3.12, -60.02, "Americas", 0, 45, 1669, None, [(1669, "Manaus")],
     [(1669, 3), (1900, 50), (1950, 110), (2020, 2255)]),
    ("Porto Alegre", -30.03, -51.23, "Americas", 1, 20, 1772, None, [(1772, "Porto Alegre")],
     [(1772, 5), (1850, 25), (1950, 429), (2020, 4137)]),
    ("Fortaleza", -3.72, -38.54, "Americas", 1, 20, 1726, None, [(1726, "Fortaleza")],
     [(1726, 4), (1850, 20), (1950, 264), (2020, 4073)]),
    ("Asuncion", -25.26, -57.58, "Americas", 0, 80, 1537, None, [(1537, "Asuncion")],
     [(1537, 6), (1750, 15), (1900, 52), (1950, 223), (2020, 3336)]),
    ("Montevideo", -34.90, -56.16, "Americas", 1, 25, 1724, None, [(1724, "Montevideo")],
     [(1724, 5), (1850, 35), (1900, 268), (1950, 1143), (2020, 1752)]),
    ("Cordoba", -31.42, -64.18, "Americas", 0, 400, 1573, None, [(1573, "Cordoba")],
     [(1573, 5), (1750, 12), (1900, 55), (1950, 416), (2020, 1570)]),
    ("Cartagena", 10.39, -75.48, "Americas", 1, 10, 1533, None, [(1533, "Cartagena")],
     [(1533, 6), (1650, 18), (1800, 22), (1950, 111), (2020, 1036)]),
    ("Caracas", 10.48, -66.90, "Americas", 0, 900, 1567, None, [(1567, "Caracas")],
     [(1567, 5), (1750, 22), (1850, 45), (1950, 676), (2020, 2940)]),
    ("Panama City", 8.98, -79.52, "Americas", 1, 20, 1519, None, [(1519, "Panama City")],
     [(1519, 6), (1700, 12), (1900, 30), (1950, 171), (2020, 1860)]),
    ("Guatemala City", 14.63, -90.51, "Americas", 0, 1500, 1524, None, [(1524, "Antigua Guatemala"), (1776, "Guatemala City")],
     [(1524, 10), (1700, 35), (1850, 50), (1950, 337), (2020, 2935)]),
    ("Guadalajara", 20.66, -103.35, "Americas", 0, 1560, 1542, None, [(1542, "Guadalajara")],
     [(1542, 6), (1750, 25), (1850, 70), (1950, 403), (2020, 5179)]),
    ("Monterrey", 25.69, -100.32, "Americas", 0, 540, 1596, None, [(1596, "Monterrey")],
     [(1596, 4), (1800, 10), (1900, 62), (1950, 356), (2020, 4874)]),

    # --- Canada & Australasia ---
    ("Quebec City", 46.81, -71.21, "Americas", 1, 60, 1608, None, [(1608, "Quebec City")],
     [(1608, 3), (1750, 10), (1850, 45), (1950, 270), (2020, 825)]),
    ("Halifax", 44.65, -63.57, "Americas", 1, 20, 1749, None, [(1749, "Halifax")],
     [(1749, 4), (1850, 22), (1950, 134), (2020, 448)]),
    ("Ottawa", 45.42, -75.70, "Americas", 0, 70, 1826, None, [(1826, "Bytown"), (1855, "Ottawa")],
     [(1826, 4), (1870, 22), (1950, 282), (2020, 1393)]),
    ("Winnipeg", 49.90, -97.14, "Americas", 0, 238, 1738, None, [(1738, "Fort Rouge"), (1873, "Winnipeg")],
     [(1738, 2), (1880, 10), (1950, 357), (2020, 822)]),
    ("Calgary", 51.05, -114.07, "Americas", 0, 1045, 1875, None, [(1875, "Calgary")],
     [(1875, 3), (1910, 45), (1950, 132), (2020, 1543)]),
    ("Edmonton", 53.54, -113.49, "Americas", 0, 645, 1795, None, [(1795, "Edmonton")],
     [(1795, 2), (1910, 30), (1950, 163), (2020, 1461)]),
    ("Vancouver", 49.28, -123.12, "Americas", 1, 20, 1867, None, [(1867, "Vancouver")],
     [(1867, 4), (1900, 30), (1950, 556), (2020, 2581)]),
    ("Adelaide", -34.93, 138.60, "Oceania", 1, 40, 1836, None, [(1836, "Adelaide")],
     [(1836, 6), (1900, 140), (1950, 429), (2020, 1336)]),
    ("Hobart", -42.88, 147.33, "Oceania", 1, 20, 1804, None, [(1804, "Hobart")],
     [(1804, 3), (1900, 35), (1950, 86), (2020, 238)]),
    ("Darwin", -12.46, 130.84, "Oceania", 1, 20, 1869, None, [(1869, "Darwin")],
     [(1869, 2), (1950, 8), (2020, 147)]),
    ("Christchurch", -43.53, 172.64, "Oceania", 1, 20, 1850, None, [(1850, "Christchurch")],
     [(1850, 4), (1900, 57), (1950, 174), (2020, 383)]),
    ("Dunedin", -45.87, 170.50, "Oceania", 1, 25, 1848, None, [(1848, "Dunedin")],
     [(1848, 3), (1900, 52), (1950, 95), (2020, 128)]),
]

# (cityA, cityB, days, isSea, isRoad, waypoints_ll)
NEW_EDGES = [
    # British Isles & North Atlantic
    ("London", "Bristol", 3.5, 0, 1, []),
    ("Bristol", "Cardiff", 1.2, 0, 1, []),
    ("Bristol", "Exeter", 2.5, 0, 1, []),
    ("Bristol", "Viroconium", 3.2, 0, 1, []),
    ("Viroconium", "Edinburgh", 7.5, 0, 1, [(54.0, -2.8)]),
    ("London", "Edinburgh", 10.5, 0, 1, [(53.9, -1.1)]),
    ("Edinburgh", "Glasgow", 1.5, 0, 1, []),
    ("Edinburgh", "Scone", 1.8, 0, 1, []),
    ("Scone", "Aberdeen", 3.2, 0, 1, []),
    ("Scone", "Inverness", 4.0, 0, 1, []),
    ("Aberdeen", "Inverness", 3.5, 0, 1, []),
    ("Glasgow", "Belfast", 2.8, 1, 0, []),
    ("Viroconium", "Dublin", 3.5, 1, 0, []),
    ("Cardiff", "Cork", 4.5, 1, 0, []),
    ("Dublin", "Belfast", 3.2, 0, 1, []),
    ("Dublin", "Cork", 4.8, 0, 1, []),
    ("Dublin", "Galway", 4.0, 0, 1, []),
    ("Dublin", "Limerick", 3.8, 0, 1, []),
    ("Cork", "Limerick", 2.2, 0, 1, []),
    ("Limerick", "Galway", 2.2, 0, 1, []),
    ("Galway", "Belfast", 5.0, 0, 1, []),
    ("Inverness", "Reykjavik", 9.5, 1, 0, []),
    ("Bergen", "Reykjavik", 10.5, 1, 0, []),
    ("Edinburgh", "Bergen", 6.5, 1, 0, []),

    # Scandinavia, Finland & Baltics
    ("Copenhagen", "Gothenburg", 4.5, 0, 1, []),
    ("Gothenburg", "Oslo", 4.8, 0, 1, []),
    ("Oslo", "Stockholm", 8.0, 0, 1, []),
    ("Oslo", "Stavanger", 7.5, 0, 1, []),
    ("Stavanger", "Bergen", 3.5, 0, 1, []),
    ("Oslo", "Bergen", 7.5, 0, 1, []),
    ("Oslo", "Trondheim", 8.5, 0, 1, []),
    ("Bergen", "Trondheim", 8.0, 1, 0, []),
    ("Trondheim", "Tromso", 11.0, 1, 0, []),
    ("Stockholm", "Uppsala", 1.5, 0, 1, []),
    ("Uppsala", "Trondheim", 10.5, 0, 1, []),
    ("Stockholm", "Turku", 4.5, 1, 0, []),
    ("Turku", "Helsinki", 3.2, 0, 1, []),
    ("Helsinki", "Viipuri", 4.5, 0, 1, []),
    ("Viipuri", "St. Petersburg", 2.8, 0, 1, []),
    ("Turku", "Oulu", 10.5, 0, 1, [(63.1, 21.6)]),
    ("Oulu", "Tromso", 12.0, 0, 1, [(67.5, 23.0)]),
    ("Helsinki", "Tallinn", 1.8, 1, 0, []),
    ("Tallinn", "St. Petersburg", 6.0, 0, 1, []),
    ("Tallinn", "Riga", 5.8, 0, 1, []),

    # Tibet, Nepal & Himalayas
    ("Kathmandu", "Shigatse", 9.5, 0, 1, []),
    ("Shigatse", "Lhasa", 5.5, 0, 1, []),
    ("Lhasa", "Thimphu", 8.5, 0, 1, []),
    ("Kathmandu", "Thimphu", 8.0, 0, 1, []),
    ("Kathmandu", "Pataliputra", 6.5, 0, 1, []),
    ("Lhasa", "Chengdu", 22.0, 0, 1, [(30.0, 99.0)]),
    ("Lhasa", "Lanzhou", 24.0, 0, 1, [(33.0, 96.8), (36.6, 101.8)]),
    ("Shigatse", "Leh", 22.0, 0, 1, [(31.5, 81.5)]),
    ("Leh", "Taxila", 10.5, 0, 1, []),
    ("Leh", "Kashgar", 16.0, 0, 1, [(37.0, 77.5)]),

    # Manchuria & Far East
    ("Shenyang", "Dalian", 6.5, 0, 1, []),
    ("Shenyang", "Changchun", 5.5, 0, 1, []),
    ("Changchun", "Jilin", 2.2, 0, 1, []),
    ("Changchun", "Harbin", 4.8, 0, 1, []),
    ("Harbin", "Qiqihar", 5.5, 0, 1, []),
    ("Harbin", "Vladivostok", 10.5, 0, 1, []),
    ("Harbin", "Khabarovsk", 13.5, 0, 1, []),
    ("Khabarovsk", "Vladivostok", 12.0, 0, 1, []),
    ("Qiqihar", "Irkutsk", 24.0, 0, 1, [(51.5, 114.0)]),

    # Taiwan, Philippines, Sri Lanka & Maritime SE Asia
    ("Tainan", "Taipei", 5.5, 0, 1, []),
    ("Putian Xian", "Taipei", 3.8, 1, 0, []),
    ("Putian Xian", "Tainan", 4.2, 1, 0, []),
    ("Taipei", "Manila", 10.5, 1, 0, []),
    ("Manila", "Iloilo", 5.8, 1, 0, []),
    ("Iloilo", "Cebu", 2.8, 1, 0, []),
    ("Cebu", "Zamboanga", 5.2, 1, 0, []),
    ("Cebu", "Davao", 5.5, 1, 0, []),
    ("Zamboanga", "Davao", 5.5, 0, 1, []),
    ("Zamboanga", "Brunei", 7.8, 1, 0, []),
    ("Davao", "Ternate", 6.8, 1, 0, []),
    ("Colombo", "Anuradhapura", 4.0, 0, 1, []),
    ("Colombo", "Kandy", 2.5, 0, 1, []),
    ("Anuradhapura", "Kandy", 2.8, 0, 1, []),
    ("Colombo", "Madurai", 5.0, 1, 0, []),
    ("Jakarta", "Yogyakarta", 8.5, 0, 1, []),
    ("Yogyakarta", "Surabaya", 5.8, 0, 1, []),
    ("Surabaya", "Trowulan", 1.5, 0, 1, []),
    ("Surabaya", "Banjarmasin", 5.5, 1, 0, []),
    ("Surabaya", "Makassar", 8.5, 1, 0, []),
    ("Makassar", "Ternate", 10.5, 1, 0, []),
    ("Banjarmasin", "Brunei", 11.5, 0, 1, [(1.0, 115.5)]),
    ("Brunei", "Singapore", 10.5, 1, 0, []),
    ("Palembang", "Medan", 14.0, 0, 1, [(0.5, 101.4)]),
    ("Medan", "Banda Aceh", 8.5, 0, 1, []),
    ("Medan", "Malacca", 4.0, 1, 0, []),

    # Sub-Saharan Africa & Madagascar
    ("Jenne-Jeno", "Timbuktu", 6.5, 0, 1, []),
    ("Timbuktu", "Gao", 6.8, 0, 1, []),
    ("Gao", "Sokoto", 10.5, 0, 1, []),
    ("Sokoto", "Kano", 7.5, 0, 1, []),
    ("Jenne-Jeno", "Dakar", 22.0, 0, 1, [(14.0, -11.5)]),
    ("Jenne-Jeno", "Kumasi", 15.0, 0, 1, [(10.5, -3.0)]),
    ("Kumasi", "Accra", 4.5, 0, 1, []),
    ("Kumasi", "Abidjan", 7.5, 0, 1, []),
    ("Accra", "Abomey", 5.5, 0, 1, []),
    ("Abomey", "Lagos", 3.5, 0, 1, []),
    ("Lagos", "Ife", 4.0, 0, 1, []),
    ("Ife", "Benin City", 3.8, 0, 1, []),
    ("Ife", "Kano", 13.5, 0, 1, [(10.0, 6.5)]),
    ("Benin City", "Mbanza-Kongo", 24.0, 0, 1, [(0.5, 11.5)]),
    ("Mbanza-Kongo", "Luanda", 6.5, 0, 1, []),
    ("Mbanza-Kongo", "Kinshasa", 5.0, 0, 1, []),
    ("Kinshasa", "Kampala", 26.0, 0, 1, [(0.5, 24.5)]),
    ("Kampala", "Nairobi", 10.5, 0, 1, []),
    ("Nairobi", "Mombasa", 8.0, 0, 1, []),
    ("Mombasa", "Zanzibar", 3.5, 1, 0, []),
    ("Zanzibar", "Dar es Salaam", 1.5, 1, 0, []),
    ("Dar es Salaam", "Kilwa", 4.5, 0, 1, []),
    ("Mombasa", "Mogadishu", 10.0, 1, 0, []),
    ("Mogadishu", "Harar", 14.0, 0, 1, [(5.5, 44.0)]),
    ("Harar", "Addis Ababa", 7.5, 0, 1, []),
    ("Addis Ababa", "Gondar", 9.0, 0, 1, []),
    ("Gondar", "Aksum", 4.5, 0, 1, []),
    ("Gondar", "Khartoum", 11.5, 0, 1, []),
    ("Khartoum", "Meroe", 4.0, 0, 1, []),
    ("Kilwa", "Sofala", 11.5, 1, 0, []),
    ("Sofala", "Great Zimbabwe", 7.5, 0, 1, []),
    ("Sofala", "Maputo", 12.0, 0, 1, []),
    ("Great Zimbabwe", "Mapungubwe", 5.5, 0, 1, []),
    ("Mapungubwe", "Johannesburg", 8.0, 0, 1, []),
    ("Johannesburg", "Maputo", 8.5, 0, 1, []),
    ("Johannesburg", "Durban", 9.5, 0, 1, []),
    ("Durban", "Cape Town", 20.0, 0, 1, [(-33.5, 25.5)]),
    ("Johannesburg", "Cape Town", 20.0, 0, 1, [(-30.5, 24.0)]),
    ("Cape Town", "Windhoek", 20.0, 0, 1, [(-27.5, 17.5)]),
    ("Windhoek", "Luanda", 22.0, 0, 1, [(-15.5, 14.5)]),
    ("Kilwa", "Mahajanga", 9.5, 1, 0, []),
    ("Sofala", "Mahajanga", 11.5, 1, 0, []),
    ("Mahajanga", "Antananarivo", 8.5, 0, 1, []),
    ("Antananarivo", "Toamasina", 5.5, 0, 1, []),

    # Caribbean & Latin America
    ("Havana", "Veracruz", 11.0, 1, 0, []),
    ("Havana", "New Orleans", 9.5, 1, 0, []),
    ("Havana", "Santiago de Cuba", 12.5, 0, 1, [(21.5, -78.5)]),
    ("Havana", "Kingston", 7.5, 1, 0, []),
    ("Santiago de Cuba", "Port-au-Prince", 4.5, 1, 0, []),
    ("Kingston", "Port-au-Prince", 5.0, 1, 0, []),
    ("Port-au-Prince", "Santo Domingo", 5.5, 0, 1, []),
    ("Santo Domingo", "San Juan", 4.5, 1, 0, []),
    ("Kingston", "Cartagena", 8.5, 1, 0, []),
    ("Cartagena", "Panama City", 5.8, 1, 0, []),
    ("Cartagena", "Caracas", 12.5, 0, 1, [(10.6, -71.6)]),
    ("Cartagena", "Bogota", 13.0, 0, 1, [(7.5, -75.0)]),
    ("Panama City", "Guatemala City", 18.0, 0, 1, [(11.5, -85.5)]),
    ("Guatemala City", "Tenochtitlan", 16.0, 0, 1, [(17.0, -96.5)]),
    ("Tenochtitlan", "Guadalajara", 8.5, 0, 1, []),
    ("Tenochtitlan", "Monterrey", 12.5, 0, 1, [(22.5, -101.0)]),
    ("Monterrey", "New Orleans", 16.0, 0, 1, [(28.5, -96.5)]),
    ("Caracas", "Belem", 28.0, 0, 1, [(5.0, -58.0)]),
    ("Belem", "Manaus", 18.0, 0, 1, [(-2.2, -54.5)]),
    ("Belem", "Fortaleza", 18.0, 0, 1, [(-2.5, -44.2)]),
    ("Fortaleza", "Recife", 11.0, 0, 1, []),
    ("Recife", "Salvador", 11.5, 0, 1, []),
    ("Salvador", "Rio de Janeiro", 20.0, 0, 1, [(-18.5, -40.5)]),
    ("Sao Paulo", "Porto Alegre", 14.5, 0, 1, [(-26.5, -49.5)]),
    ("Porto Alegre", "Montevideo", 11.5, 0, 1, []),
    ("Montevideo", "Buenos Aires", 2.5, 1, 0, []),
    ("Buenos Aires", "Cordoba", 10.5, 0, 1, []),
    ("Cordoba", "Santiago", 11.5, 0, 1, [(-32.8, -68.8)]),
    ("Buenos Aires", "Asuncion", 16.0, 0, 1, [(-29.5, -59.0)]),
    ("Asuncion", "Sao Paulo", 16.5, 0, 1, [(-24.5, -52.5)]),
    ("Asuncion", "Potosi", 18.0, 0, 1, [(-21.5, -62.0)]),

    # Canada & Australasia
    ("Montreal", "Quebec", 4.5, 0, 1, []),
    ("Quebec", "Halifax", 12.0, 0, 1, [(45.9, -66.6)]),
    ("Montreal", "Ottawa", 3.2, 0, 1, []),
    ("Ottawa", "Toronto", 6.0, 0, 1, []),
    ("Minneapolis", "Winnipeg", 10.5, 0, 1, []),
    ("Toronto", "Winnipeg", 22.0, 0, 1, [(48.4, -89.2)]),
    ("Winnipeg", "Calgary", 18.0, 0, 1, [(50.4, -104.6)]),
    ("Calgary", "Edmonton", 5.0, 0, 1, []),
    ("Calgary", "Vancouver", 12.5, 0, 1, [(50.7, -120.3)]),
    ("Vancouver", "Seattle", 3.8, 0, 1, []),
    ("Melbourne", "Adelaide", 10.5, 0, 1, []),
    ("Melbourne", "Hobart", 5.5, 1, 0, []),
    ("Adelaide", "Perth", 28.0, 0, 1, [(-32.0, 126.5)]),
    ("Adelaide", "Darwin", 30.0, 0, 1, [(-23.7, 133.9)]),
    ("Brisbane", "Darwin", 32.0, 0, 1, [(-20.0, 139.0)]),
    ("Wellington", "Christchurch", 4.5, 1, 0, []),
    ("Christchurch", "Dunedin", 5.5, 0, 1, []),
]


def main():
    world = json.loads(WORLD_PATH.read_text())
    g = world["grid"]
    terr = np.fromfile(TERR_PATH, dtype=np.uint8).reshape(g["rows"], g["cols"], 4)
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

    added_n = 0
    for (name, lat, lon, macro, port, elev, fy, ty, nt, pop_anchors) in NEW_CITIES:
        if find_node(name, lat, lon) is not None:
            continue
        nid = len(nodes)
        slat, slon, gx, gy = snap_to_land(lat, lon, g, terr)
        nodes.append({
            "id": nid, "name": name, "lat": slat, "lon": slon, "gx": gx, "gy": gy,
            "macro": macro, "port": port, "elev": elev, "ca": 0,
            "fy": fy, "ty": ty, "nt": nt, "ht": "none", "hv": 0.05,
        })
        for ti, yr in enumerate(cp_years):
            urb_k[ti].append(interp_pop(yr, pop_anchors))
        added_n += 1

    existing_pairs = {(min(e[0], e[1]), max(e[0], e[1])) for e in edges}
    added_e = 0
    skipped_e = []
    for (nA, nB, days, is_sea, is_road, wpts) in NEW_EDGES:
        ndA = find_node(nA)
        ndB = find_node(nB)
        if ndA is None or ndB is None or ndA["id"] == ndB["id"]:
            skipped_e.append((nA, nB, ndA is not None, ndB is not None))
            continue
        pair = (min(ndA["id"], ndB["id"]), max(ndA["id"], ndB["id"]))
        if pair in existing_pairs:
            continue
        poly = make_curved_poly(ndA, ndB, wpts, g)
        edges.append([ndA["id"], ndB["id"], days, is_sea, is_road, poly])
        existing_pairs.add(pair)
        added_e += 1

    WORLD_PATH.write_text(json.dumps(world, separators=(",", ":")))
    print(f"Added +{added_n} real global cities (total {len(nodes)}), +{added_e} corridors (total {len(edges)})")
    if skipped_e:
        print(f"Skipped {len(skipped_e)} edges (missing anchor):", skipped_e[:12])


if __name__ == "__main__":
    main()
