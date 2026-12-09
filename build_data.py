"""Build compact binary + JSON data bundle for the expanded Afro-Indo-Pacific pixel-art Atlas.

Covers -10°S to +65°N, -20°W to +150°E (450 x 1020 10-arcmin grid from data/clean/net_wide/):
  - All of Europe, Mediterranean, West/Central/East Africa, Near East, Central Asia,
    Indian Ocean, India, Sri Lanka, China, Korea, Japan, Mainland & Maritime Southeast Asia,
    and Western Oceania (New Guinea / Northern Australia).
  - High-resolution 10-arcmin Cliopatria vector borders (3000 BCE - 2020 CE, 251 frames).
  - Indian Ocean monsoon maritime trade corridors & curved overland paths.
  - Enriched African & Southeast Asian historical hubs (Angkor, Srivijaya/Palembang,
    Majapahit/Trowulan, Malacca, Pagan, Ayutthaya, Thang Long, Kilwa, Mombasa, Timbuktu, etc.).
  - Four-type hydraulic model: arid river canals/weirs, gravity dams, piedmont qanats,
    AND humid monsoon baray reservoirs (Angkor Wat, Anuradhapura, Java).
  - Indo-Sinic cultural diffusion field across South, Southeast, and East Asia.
  - Cliopatria+ Central Asia interior-proxy priors (200 BCE - 790 CE) + Second Pandemic plague (1501-1700).
"""
from __future__ import annotations

import json
import time
from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw"
CLEAN = ROOT / "data/clean"
WIDE = CLEAN / "net_wide"
OUT = ROOT / "out"
VDATA = Path(__file__).resolve().parent / "data"

# Curated historical toponym & lifespan evolution: (end_year_or_None, [(start_year, name), ...])
# end_year = historical abandonment/destruction year (None = still inhabited today)
HISTORICAL_NAMES = {
    "Constantinople": (None, [(-660, "Byzantion"), (330, "Constantinople"), (1453, "Kostantiniyye"), (1930, "Istanbul")]),
    "Chang'an": (None, [(-1050, "Haojing"), (-202, "Chang'an"), (1369, "Xi'an")]),
    "Baghdad": (None, [(-2300, "Babylon"), (-305, "Seleucia"), (762, "Baghdad")]),
    "Ctesiphon": (850, [(-140, "Ctesiphon"), (762, "Al-Mada'in")]),
    "Fustat": (None, [(-3000, "Memphis"), (641, "Fustat"), (969, "Cairo")]),
    "Alexandria": (None, [(-331, "Alexandria")]),
    "Aelia Capitolina": (None, [(-1000, "Jerusalem"), (135, "Aelia Capitolina"), (325, "Jerusalem")]),
    "Rayy": (None, [(-600, "Rhagae"), (643, "Rayy"), (1796, "Tehran")]),
    "Samarkand": (None, [(-700, "Marakanda"), (712, "Samarkand")]),
    "Balkh": (None, [(-1500, "Bactra"), (650, "Balkh")]),
    "Pataliputra": (None, [(-490, "Pataliputra"), (1541, "Patna")]),
    "London": (None, [(43, "Londinium"), (886, "Lundenburh"), (1100, "London")]),
    "Londinium": (None, [(43, "Londinium"), (886, "Lundenburh"), (1100, "London")]),
    "Paris": (None, [(-250, "Lutetia"), (360, "Paris")]),
    "Vienna": (None, [(15, "Vindobona"), (1137, "Vienna")]),
    "Milan": (None, [(-400, "Mediolanum"), (1000, "Milan")]),
    "Mediolanum (Italia (XI Transpadana))": (None, [(-400, "Mediolanum"), (900, "Milan")]),
    "Lugdunum": (None, [(-43, "Lugdunum"), (600, "Lyon")]),
    "Argentoratum": (None, [(-12, "Argentoratum"), (600, "Strasbourg")]),
    "Mogontiacum": (None, [(-13, "Mogontiacum"), (600, "Mainz")]),
    "Colonia Augusta Treverorum": (None, [(-16, "Augusta Treverorum"), (500, "Trier")]),
    "Noviomagus (Germania Inferior)": (None, [(-19, "Noviomagus"), (777, "Nijmegen")]),
    "Augusta Taurinorum": (None, [(-28, "Augusta Taurinorum"), (700, "Turin")]),
    "Augusta Vindelicum": (None, [(-15, "Augusta Vindelicum"), (700, "Augsburg")]),
    "Augusta Ambianorum": (None, [(-50, "Samarobriva"), (500, "Amiens")]),
    "Augusta Suessionum": (None, [(-50, "Augusta Suessionum"), (500, "Soissons")]),
    "Agedincum": (None, [(-50, "Agedincum"), (500, "Sens")]),
    "Autricum": (None, [(-50, "Autricum"), (500, "Chartres")]),
    "Avaricum": (None, [(-100, "Avaricum"), (500, "Bourges")]),
    "Vesontio": (None, [(-100, "Vesontio"), (500, "Besancon")]),
    "Narbo Martius": (None, [(-118, "Narbo Martius"), (500, "Narbonne")]),
    "Nemausus": (None, [(-100, "Nemausus"), (500, "Nimes")]),
    "Augustodunum": (None, [(-15, "Augustodunum"), (500, "Autun")]),
    "Divona": (None, [(-50, "Divona"), (500, "Cahors")]),
    "Augustoritum": (None, [(-10, "Augustoritum"), (500, "Limoges")]),
    "Augustonemetum": (None, [(-10, "Augustonemetum"), (500, "Clermont-Ferrand")]),
    "Mediolanum (Gallia Aquitania)": (None, [(-20, "Mediolanum Santonum"), (500, "Saintes")]),
    "Noviomagus (Gallia Lugdunensis)": (None, [(50, "Noviomagus"), (600, "Lisieux")]),
    "Forum Iulii (Gallia Narbonensis)": (None, [(-49, "Forum Iulii"), (600, "Frejus")]),
    "Aquincum": (None, [(89, "Aquincum"), (895, "Buda"), (1873, "Budapest")]),
    "Olisipo": (None, [(-205, "Olisipo"), (714, "Al-Ushbuna"), (1147, "Lisbon")]),
    "Caesaraugusta": (None, [(-14, "Caesaraugusta"), (714, "Saraqusta"), (1118, "Zaragoza")]),
    "Valentia (Hispania Tarraconensis) (1)": (None, [(-138, "Valentia"), (714, "Balansiya"), (1238, "Valencia")]),
    "Tarraco": (None, [(-218, "Tarraco"), (1118, "Tarragona")]),
    "Carthago Nova": (None, [(-227, "Qart Hadasht"), (-209, "Carthago Nova"), (714, "Cartagena")]),
    "Salmantica": (None, [(-220, "Salmantica"), (1085, "Salamanca")]),
    "Lucus Augusti (Hispania Tarraconensis)": (None, [(-25, "Lucus Augusti"), (740, "Lugo")]),
    "Gades": (None, [(-1100, "Gadir"), (-200, "Gades"), (711, "Cadiz")]),
    "Augusta Emerita": (None, [(-25, "Augusta Emerita"), (713, "Merida")]),
    "Athenae": (None, [(-1400, "Athens")]),
    "Syracusae": (None, [(-734, "Syracuse")]),
    "Rhodus": (None, [(-408, "Rhodes")]),
    "Tarentum": (None, [(-706, "Taras"), (-272, "Tarentum"), (600, "Taranto")]),
    "Iader": (None, [(-300, "Iader"), (900, "Zadar")]),
    "Ancyra": (None, [(-300, "Ancyra"), (1073, "Ankara")]),
    "Serdica": (None, [(-300, "Serdica"), (809, "Sredets"), (1382, "Sofia")]),
    "Philippopolis (Thracia)": (None, [(-342, "Philippopolis"), (1364, "Plovdiv")]),
    "Hadrianopolis (Thracia)": (None, [(125, "Hadrianopolis"), (1362, "Edirne")]),
    "Dyrrachium": (None, [(-627, "Epidamnos"), (-229, "Dyrrachium"), (1000, "Durres")]),
    "Tomis": (None, [(-600, "Tomis"), (330, "Constantiana"), (1420, "Constanta")]),
    "Lindum": (None, [(48, "Lindum"), (900, "Lincoln")]),
    "Durnovaria": (None, [(70, "Durnovaria"), (900, "Dorchester")]),
    "Corinium Dobunnorum": (None, [(49, "Corinium"), (600, "Cirencester")]),
    "Altinum": (None, [(100, "Altinum"), (697, "Venice")]),
    "Augusta Raurica": (None, [(-44, "Augusta Raurica"), (450, "Basel")]),
    "Salona": (None, [(-200, "Salona"), (614, "Split")]),
    "Andautonia": (None, [(50, "Andautonia"), (1094, "Zagreb")]),
    "Ovilava": (None, [(120, "Ovilava"), (800, "Wels")]),
    "Luca": (None, [(-180, "Luca"), (700, "Lucca")]),
    "Iguvium": (None, [(-300, "Iguvium"), (800, "Gubbio")]),
    "Edessa": (None, [(-303, "Edessa"), (1517, "Urfa")]),
    "Melitene": (None, [(72, "Melitene"), (1000, "Malatya")]),
    # Abandoned / destroyed Roman & Classical settlements (retire at historical end date!)
    "Viroconium": (600, [(58, "Viroconium")]),
    "Carnuntum (2)": (433, [(6, "Carnuntum")]),
    "Volubilis": (1050, [(-300, "Volubilis")]),
    "Clunia": (450, [(-100, "Clunia")]),
    "Castulo": (1200, [(-400, "Castulo")]),
    "Virunum": (600, [(45, "Virunum")]),
    "Nasium": (450, [(-50, "Nasium")]),
    "Romula": (450, [(106, "Romula")]),
    "Margum": (580, [(50, "Margum")]),
    "Amorium": (838, [(-200, "Amorium")]),
    "Anemurium": (660, [(-400, "Anemurium")]),
    "Selge": (1200, [(-500, "Selge")]),
    "Ulpiana": (600, [(100, "Ulpiana")]),
    "Grumentum": (950, [(-300, "Grumentum")]),
    "Delos": (100, [(-700, "Delos")]),
    "Ephesus": (1300, [(-1000, "Ephesus")]),
    "Pergamum": (1330, [(-400, "Pergamum")]),
    "Amphipolis": (800, [(-437, "Amphipolis")]),
    "Nicopolis (Achaea)": (1050, [(-31, "Nicopolis")]),
    "Anazarbus": (1375, [(-19, "Anazarbus")]),
    "Zeugma": (700, [(-300, "Zeugma")]),
    "Gortyna": (828, [(-600, "Gortyna")]),
    "Cyzicus": (1063, [(-756, "Cyzicus")]),
    "Sirmium": (582, [(-100, "Sirmium")]),
    "Lambaesis": (500, [(81, "Lambaesis")]),
    "Thelepte": (700, [(75, "Thelepte")]),
    "Pliska": (1050, [(681, "Pliska")]),
    "Pompeiopolis": (528, [(-67, "Pompeiopolis")]),
    "Vindobriga (Gallia Aquitania) (1)": (450, [(50, "Vindobriga")]),
    "Carthage": (None, [(-814, "Carthage"), (698, "Tunis")]),
    "Smyrna": (None, [(-1000, "Smyrna"), (1425, "Izmir")]),
    "Nanjing": (None, [(-472, "Jianye"), (313, "Jiankang"), (1368, "Nanjing")]),
    "Beijing": (None, [(-1045, "Ji"), (1271, "Dadu"), (1403, "Beijing")]),
    "Delhi": (None, [(-1000, "Indraprastha"), (1206, "Delhi")]),
    "Merv": (None, [(-500, "Margiana"), (651, "Merv"), (1884, "Mary")]),
    "Khiva": (None, [(-500, "Chorasmia"), (600, "Khiva")]),
    "Bukhara": (None, [(-500, "Numijkat"), (709, "Bukhara")]),
    "Tashkent": (None, [(-200, "Chach"), (1000, "Tashkent")]),
    "Khujand": (None, [(-329, "Alexandria Eschate"), (700, "Khujand")]),
    "Kandahar": (None, [(-330, "Alexandria Arachosia"), (1000, "Kandahar")]),
    "Herat": (None, [(-500, "Artacoana"), (650, "Herat")]),
    "Hecatompylos": (856, [(-330, "Hecatompylos"), (650, "Damghan")]),
    "Ecbatana": (None, [(-700, "Ecbatana"), (642, "Hamadan")]),
    "Rome": (None, [(-753, "Rome")]),
    # Famous destroyed / abandoned ancient cities
    "Loulan": (330, [(-200, "Loulan / Kroran")]),
    "Niya": (400, [(-200, "Niya / Cadota")]),
    "Meroe": (350, [(-800, "Meroe")]),
    "Oc Eo": (650, [(100, "Oc Eo")]),
    "Taxila": (480, [(-600, "Taxila")]),
    "Begram": (600, [(-329, "Kapisa / Begram")]),
    "Berenike": (550, [(-275, "Berenike")]),
    "Myos Hormos": (300, [(-270, "Myos Hormos")]),
    "Charax Spasinu": (400, [(-324, "Alexandria / Charax Spasinu")]),
    "Hatra": (241, [(-200, "Hatra")]),
    "Palmyra": (800, [(-1900, "Tadmor / Palmyra")]),
    "Istakhr": (1050, [(-500, "Persepolis / Istakhr")]),
    "Suyab": (1050, [(500, "Suyab")]),
    "Otrar": (1750, [(-100, "Farab / Otrar")]),
    "Barbaricum": (400, [(-200, "Barbaricum")]),
    "Arikamedu": (300, [(-200, "Arikamedu")]),
    "Muziris": (1341, [(-200, "Muziris")]),
    "Adulis": (710, [(-300, "Adulis")]),
    "Siraf": (1050, [(600, "Siraf")]),
}

# Canonical Afro-Indo-Pacific hubs to enrich unnamed filler nodes in Africa & Southeast Asia
EXTRA_HUBS = [
    # (name, lat, lon, macro, port, from_yr, hyd_type, hyd_val, rank, names_timeline)
    ("Angkor", 13.41, 103.87, "Southeast Asia", 0, 802, "baray", 1.0, "Khmer Imperial Capital", [(802, "Yasodharapura / Angkor"), (1500, "Siem Reap")]),
    ("Pagan", 21.17, 94.86, "Southeast Asia", 0, 849, "baray", 0.82, "Pagan Capital", [(849, "Pagan"), (1800, "Bagan")]),
    ("Ayutthaya", 14.35, 100.57, "Southeast Asia", 1, 1351, "baray", 0.85, "Siamese Capital", [(1351, "Ayutthaya"), (1782, "Bangkok")]),
    ("Thang Long", 21.03, 105.85, "Southeast Asia", 1, 200, "canal", 0.80, "Dai Viet Capital", [(200, "Long Bien"), (1010, "Thang Long"), (1831, "Hanoi")]),
    ("Palembang", -2.99, 104.76, "Southeast Asia", 1, 650, "none", 0.0, "Srivijaya Thalassocracy", [(650, "Srivijaya / Palembang"), (1400, "Palembang")]),
    ("Malacca", 2.19, 102.25, "Southeast Asia", 1, 1400, "none", 0.0, "Malacca Entrepot", [(1400, "Malacca")]),
    ("Trowulan", -7.55, 112.38, "Southeast Asia", 1, 900, "baray", 0.88, "Majapahit Capital", [(900, "Mataram / Java"), (1293, "Majapahit / Trowulan"), (1600, "Surabaya")]),
    ("Champa", 15.88, 108.33, "Southeast Asia", 1, 192, "none", 0.0, "Champa Maritime Port", [(192, "Indrapura / Champa"), (1600, "Hoi An")]),
    ("Manila", 14.60, 120.98, "Southeast Asia", 1, 900, "none", 0.0, "Luzon Port", [(900, "Tondo / Maynila"), (1571, "Manila")]),
    ("Makassar", -5.14, 119.41, "Southeast Asia", 1, 1300, "none", 0.0, "Spice Trade Port", [(1300, "Gowa / Makassar")]),
    ("Kilwa", -8.96, 39.51, "Africa", 1, 800, "none", 0.0, "Swahili Sultanate", [(800, "Kilwa Kisiwani")]),
    ("Mombasa", -4.04, 39.67, "Africa", 1, 900, "none", 0.0, "Swahili Port", [(900, "Mombasa")]),
    ("Mogadishu", 2.05, 45.32, "Africa", 1, 800, "none", 0.0, "Indian Ocean Port", [(800, "Mogadishu")]),
    ("Timbuktu", 16.77, -3.01, "Africa", 0, 1100, "canal", 0.72, "Trans-Saharan Hub", [(1100, "Timbuktu")]),
    ("Jenne-Jeno", 13.91, -4.55, "Africa", 0, -250, "canal", 0.78, "Niger Delta Urban Center", [(-250, "Jenne-Jeno"), (1400, "Djenne")]),
    ("Gao", 16.27, -0.04, "Africa", 0, 700, "canal", 0.68, "Songhai Capital", [(700, "Gao")]),
    ("Kano", 12.00, 8.52, "Africa", 0, 999, "none", 0.0, "Hausa City-State", [(999, "Kano")]),
    ("Benin City", 6.34, 5.63, "Africa", 0, 1180, "none", 0.0, "Edo Kingdom Capital", [(1180, "Edo / Benin City")]),
]

# Additional Southern Hemisphere & Americas canonical historical hubs appended to global atlas
GLOBAL_EXTRA_CITIES = [
    # (name, lat, lon, macro, port, fy, ty, rank, peak_urb_k, names_timeline)
    ("Great Zimbabwe", -20.27, 30.93, "Southern Africa", 0, 1050, 1480, "Zimbabwe Stone Capital", 20.0, [(1050, "Great Zimbabwe")]),
    ("Mapungubwe", -22.21, 29.37, "Southern Africa", 0, 1050, 1300, "Limpopo Kingdom", 9.0, [(1050, "Mapungubwe")]),
    ("Cape Town", -33.92, 18.42, "Southern Africa", 1, 1652, None, "Cape Colony Port", 4200.0, [(1652, "Cape Town")]),
    ("Antananarivo", -18.88, 47.51, "Southern Africa", 0, 1610, None, "Merina Kingdom Capital", 3200.0, [(1610, "Antananarivo")]),
    ("Luanda", -8.84, 13.23, "Southern Africa", 1, 1576, None, "Atlantic Port", 8000.0, [(1576, "Luanda")]),
    ("Sydney", -33.87, 151.21, "Oceania", 1, 1788, None, "Port Jackson", 5200.0, [(1788, "Sydney")]),
    ("Melbourne", -37.81, 144.96, "Oceania", 1, 1835, None, "Victoria Port", 5000.0, [(1835, "Melbourne")]),
    ("Perth", -31.95, 115.86, "Oceania", 1, 1829, None, "Swan River Port", 2100.0, [(1829, "Perth")]),
    ("Auckland", -36.85, 174.76, "Oceania", 1, 1350, None, "Tamaki Makaurau / Auckland", 1650.0, [(1350, "Tamaki Makaurau"), (1840, "Auckland")]),
    ("Wellington", -41.29, 174.78, "Oceania", 1, 1840, None, "Cook Strait Port", 420.0, [(1840, "Wellington")]),
    ("Cusco", -13.53, -71.97, "South America", 0, 1100, None, "Inca Imperial Capital", 430.0, [(1100, "Cusco / Qosqo")]),
    ("Tiwanaku", -16.55, -68.67, "South America", 0, 300, 1000, "Andean Ceremonial Capital", 40.0, [(300, "Tiwanaku")]),
    ("Lima", -12.05, -77.04, "South America", 1, 1535, None, "Viceroyalty Capital", 10500.0, [(1535, "Lima")]),
    ("Buenos Aires", -34.60, -58.38, "South America", 1, 1580, None, "Rio de la Plata Port", 15000.0, [(1580, "Buenos Aires")]),
    ("Rio de Janeiro", -22.91, -43.17, "South America", 1, 1565, None, "Brazilian Imperial Port", 13000.0, [(1565, "Rio de Janeiro")]),
    ("Tenochtitlan", 19.43, -99.13, "Mesoamerica", 0, 1325, None, "Mexica Imperial Capital", 21500.0, [(1325, "Tenochtitlan"), (1521, "Mexico City")]),
    ("Teotihuacan", 19.69, -98.84, "Mesoamerica", 0, -100, 650, "Mesoamerican Metropolis", 125.0, [(-100, "Teotihuacan")]),
    ("Tikal", 17.22, -89.62, "Mesoamerica", 0, -400, 900, "Classic Maya Capital", 60.0, [(-400, "Tikal / Mutul")]),
    ("Cahokia", 38.65, -90.06, "North America", 0, 1050, 1350, "Mississippian Chiefdom", 20.0, [(1050, "Cahokia")]),
    ("New York", 40.71, -74.01, "North America", 1, 1624, None, "Atlantic Metropolis", 19000.0, [(1624, "New Amsterdam"), (1664, "New York")]),
]

# Explicit Indian Ocean monsoon shipping corridors (curved [lon, lat] waypoints)
INDIAN_OCEAN_LANES = [
    # Swahili Coast -> Horn -> Aden -> West India (SW/NE Monsoon trunk)
    [[39.5, -9.0], [39.7, -4.0], [45.3, 2.0], [51.0, 11.5], [45.0, 12.8]],
    [[45.0, 12.8], [54.0, 15.5], [64.0, 18.5], [72.8, 19.0]],
    # Persian Gulf -> Oman -> Gujarat / Malabar
    [[48.0, 29.8], [56.3, 26.2], [58.5, 23.6], [67.0, 24.5], [72.8, 21.7]],
    [[72.8, 21.7], [73.0, 16.0], [76.2, 10.2], [79.8, 7.5]],
    # Sri Lanka -> Bay of Bengal -> Strait of Malacca
    [[79.8, 7.5], [82.0, 11.0], [88.2, 21.5]],
    [[79.8, 7.5], [88.0, 7.0], [95.5, 5.8], [100.5, 4.0], [102.2, 2.2]],
    [[88.2, 21.5], [93.0, 16.0], [97.5, 11.0], [100.5, 4.0], [102.2, 2.2]],
    # Strait of Malacca -> Srivijaya -> Java -> Spice Islands
    [[102.2, 2.2], [104.8, 1.2], [105.0, -2.5], [107.0, -5.8], [112.4, -7.2], [119.4, -5.1]],
    # Malacca -> Angkor/Oc Eo -> Champa -> Guangzhou (South China Sea monsoon trunk)
    [[102.2, 2.2], [104.8, 1.2], [104.5, 8.5], [105.2, 10.2], [108.5, 12.0], [109.5, 16.0], [113.3, 22.8]],
    # Champa -> Manila -> Guangzhou
    [[109.5, 16.0], [115.0, 15.5], [120.8, 14.6], [119.5, 20.0], [113.3, 22.8]],
]


def haversine(lat1, lon1, lat2, lon2):
    lat1, lon1, lat2, lon2 = map(np.radians, (lat1, lon1, lat2, lon2))
    a = np.sin((lat2 - lat1) / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin((lon2 - lon1) / 2) ** 2
    return 6371.0 * 2.0 * np.arcsin(np.sqrt(np.clip(a, 0.0, 1.0)))


def sample_nearest(R, key, lat, lon):
    i = np.clip(np.searchsorted(R["lat"], lat), 0, len(R["lat"]) - 1)
    j = np.clip(np.searchsorted(R["lon"], lon), 0, len(R["lon"]) - 1)
    if R["lat"][0] > R["lat"][-1]:
        i = np.clip(len(R["lat"]) - 1 - np.searchsorted(R["lat"][::-1], lat), 0, len(R["lat"]) - 1)
    return R[key][np.ix_(i, j)]


# Cultural / civilisational lineage base RGBs (continuity across dynasties, blended when multi-regional)
LINEAGE_RGB = {
    "sinic":   (208, 62, 58),    # Imperial crimson / vermilion (China, Korea, Japan, Dai Viet)
    "indic":   (232, 162, 42),   # Saffron / turmeric gold (India, Sri Lanka, Angkor, Majapahit)
    "iranic":  (46, 158, 126),   # Persian turquoise / jade (Iran, Parthia, Sasanian, Samanid, Safavid)
    "islamic": (214, 134, 62),   # Warm desert amber / ochre (Arabia, Levant, Mesopotamia, Caliphates)
    "euro":    (74, 114, 198),   # Imperial cobalt / indigo (Rome, Byzantium, Europe, Russia)
    "steppe":  (168, 126, 78),   # Steppe bronze / umber (Xiongnu, Gokturk, Mongol, Central Asia)
    "african": (184, 92, 62),    # Terracotta / sienna (Egypt, Aksum, Mali, Songhai, Swahili, Zimbabwe)
    "seasia":  (124, 174, 72),   # Monsoon jade-olive (Maritime SE Asia / Mandala)
    "americas": (64, 168, 118),  # Mesoamerican / Andean jade-emerald
    "oceania": (58, 156, 188),   # Pacific oceanic cerulean
}


def lineage_color(name, centroid_lat, centroid_lon, idx):
    """Assign a continuity-preserving color based on cultural/geographic lineage + subtle dynasty shade."""
    nl = name.lower()
    # Blend weights across lineages based on name/dynasty cues & geographic core
    w = {}
    if any(k in nl for k in ("han", "tang", "song", "ming", "qing", "qin", "sui", "zhou", "shang", "china", "chinese", "jin", "wei", "shu", "wu", "korea", "goryeo", "joseon", "silla", "japan", "tokugawa", "yamato", "viet")):
        w["sinic"] = w.get("sinic", 0) + 1.5
    if any(k in nl for k in ("mongol", "xiongnu", "turk", "gokturk", "khagan", "horde", "chagatai", "timur", "hephthalite", "kushan", "hun", "scyth", "saka", "uyghur", "kazakh", "uzbek", "seljuk", "kipchak")):
        w["steppe"] = w.get("steppe", 0) + 1.4
    if any(k in nl for k in ("persia", "sasan", "parth", "achaemen", "iran", "safavid", "qajar", "samanid", "buyid", "ghaznavid", "khwarazm", "elam", "media")):
        w["iranic"] = w.get("iranic", 0) + 1.5
    if any(k in nl for k in ("maurya", "gupta", "chola", "pandya", "pallava", "delhi", "mughal", "maratha", "vijayanagara", "india", "bengal", "sri lanka", "anuradhapura", "khmer", "angkor", "pagan", "champa", "srivijaya", "majapahit", "ayutthaya", "siam")):
        w["indic"] = w.get("indic", 0) + 1.4
    if any(k in nl for k in ("umayyad", "abbasid", "fatimid", "mamluk", "ayyubid", "caliph", "arab", "babylon", "assyria", "sumer", "akkad", "ottoman", "syria", "iraq", "yemen", "oman")):
        w["islamic"] = w.get("islamic", 0) + 1.4
    if any(k in nl for k in ("roman", "byzant", "frank", "caroling", "france", "french", "spain", "castile", "england", "britain", "british", "german", "holy roman", "austria", "russia", "poland", "greece", "macedon", "italy", "venice", "portugal", "sweden", "netherland")):
        w["euro"] = w.get("euro", 0) + 1.5
    if any(k in nl for k in ("egypt", "aksum", "ethiop", "kush", "nubia", "mali", "songhai", "ghana", "kanem", "bornu", "benin", "kilwa", "swahili", "zimbabwe", "kongo", "zulu", "mutapa", "merina", "south africa", "morocco", "algeria", "tunisia", "carthage")):
        w["african"] = w.get("african", 0) + 1.5
    if any(k in nl for k in ("inca", "aztec", "maya", "mexic", "peru", "brazil", "argentin", "chile", "colombia", "tiwanaku", "wari", "chimu", "zapotec", "olmec", "iroquois", "united states", "canada")):
        w["americas"] = w.get("americas", 0) + 1.5
    if any(k in nl for k in ("australia", "new zealand", "maori", "tonga", "hawaii", "polynes", "fiji")):
        w["oceania"] = w.get("oceania", 0) + 1.5

    # Geographic fallback/blending from centroid (so mixed empires like Yuan, Mughal, Kushan blend naturally!)
    if centroid_lon < -30:
        w["americas"] = w.get("americas", 0) + 0.9
    elif centroid_lon > 110 and centroid_lat < -10:
        w["oceania"] = w.get("oceania", 0) + 0.9
    elif centroid_lon > 100 and centroid_lat > 20:
        w["sinic"] = w.get("sinic", 0) + 0.8
    elif centroid_lon > 92 and centroid_lat <= 22:
        w["seasia"] = w.get("seasia", 0) + 0.6
        w["indic"] = w.get("indic", 0) + 0.5
    elif 66 <= centroid_lon <= 92 and centroid_lat <= 34:
        w["indic"] = w.get("indic", 0) + 0.9
    elif 48 <= centroid_lon <= 68 and 24 <= centroid_lat <= 38:
        w["iranic"] = w.get("iranic", 0) + 0.8
    elif 50 <= centroid_lon <= 105 and centroid_lat > 38:
        w["steppe"] = w.get("steppe", 0) + 0.9
    elif 32 <= centroid_lon <= 56 and 12 <= centroid_lat <= 36:
        w["islamic"] = w.get("islamic", 0) + 0.8
    elif centroid_lat < 26 and centroid_lon < 52:
        w["african"] = w.get("african", 0) + 0.9
    else:
        w["euro"] = w.get("euro", 0) + 0.9

    tot = sum(w.values())
    r = sum(LINEAGE_RGB[k][0] * v for k, v in w.items()) / tot
    g = sum(LINEAGE_RGB[k][1] * v for k, v in w.items()) / tot
    b = sum(LINEAGE_RGB[k][2] * v for k, v in w.items()) / tot

    # Subtle deterministic dynasty shade shift (±18%) so consecutive dynasties are distinguishable yet continuous
    shift = (((idx * 37) % 11) - 5) * 4.5
    r = int(max(30, min(242, r + shift)))
    g = int(max(30, min(242, g + shift * 0.85)))
    b = int(max(30, min(242, b + shift * 0.7)))
    return "#{:02x}{:02x}{:02x}".format(r, g, b)


def palette_color(idx):
    return lineage_color("", 35.0, 45.0, idx)


def rle_encode_u16(arr):
    n = len(arr)
    if n == 0:
        return np.empty(0, dtype=np.uint16)
    chg = np.flatnonzero(arr[1:] != arr[:-1]) + 1
    starts = np.concatenate([[0], chg])
    ends = np.concatenate([chg, [n]])
    vals = arr[starts]
    lens = ends - starts
    if lens.max() <= 65535:
        out = np.empty(len(vals) * 2, dtype=np.uint16)
        out[0::2] = vals
        out[1::2] = lens
        return out
    out_list = []
    for v, l in zip(vals, lens):
        while l > 65535:
            out_list.append(v); out_list.append(65535)
            l -= 65535
        out_list.append(v); out_list.append(l)
    return np.array(out_list, dtype=np.uint16)


def rasterize_cliopatria(decades, lat, lon, land_mask):
    t0 = time.time()
    rows, cols = len(lat), len(lon)
    lon0, lon1 = float(lon[0]), float(lon[-1])
    lat0, lat1 = float(lat[0]), float(lat[-1])
    sx = (cols - 1) / (lon1 - lon0)
    sy = (rows - 1) / (lat1 - lat0)

    gj = json.load(open(RAW / "cliopatria/cliopatria.geojson"))
    name_to_id = {}
    pol_centroids = {}
    feats_by_dec = {y: [] for y in decades}
    min_y, max_y = decades[0], decades[-1]

    def proj_ring(ring):
        return [(int(round((pt[0] - lon0) * sx)), int(round((pt[1] - lat0) * sy))) for pt in ring]

    for f in gj["features"]:
        p = f["properties"]
        if p.get("MemberOf"):
            continue
        fy, ty = p.get("FromYear"), p.get("ToYear")
        if fy is None or ty is None or ty < min_y or fy > max_y:
            continue
        geom = f.get("geometry")
        if not geom:
            continue
        gtype = geom["type"]
        polys = [geom["coordinates"]] if gtype == "Polygon" else (geom["coordinates"] if gtype == "MultiPolygon" else [])
        rings_px = []
        in_box = False
        sum_x, sum_y, cnt_pt = 0.0, 0.0, 0
        for poly in polys:
            if not poly or not poly[0]:
                continue
            ext = poly[0]
            xs = [pt[0] for pt in ext]
            ys = [pt[1] for pt in ext]
            if max(xs) < lon0 - 1 or min(xs) > lon1 + 1 or max(ys) < min(lat0, lat1) - 1 or min(ys) > max(lat0, lat1) + 1:
                continue
            in_box = True
            sum_x += sum(xs); sum_y += sum(ys); cnt_pt += len(xs)
            rings_px.append(proj_ring(ext))
        if not in_box:
            continue
        nm = str(p.get("Name", "Unknown")).strip()
        if nm not in name_to_id:
            name_to_id[nm] = len(name_to_id) + 1
        pid = name_to_id[nm]
        if pid not in pol_centroids and cnt_pt > 0:
            pol_centroids[pid] = (sum_y / cnt_pt, sum_x / cnt_pt)
        area = float(p.get("Area") or 0.0)
        for y in decades:
            if fy <= y <= ty:
                feats_by_dec[y].append((area, pid, rings_px))

    rle_chunks, offsets = [], []
    cur = 0
    for y in decades:
        img = Image.new("I", (cols, rows), 0)
        draw = ImageDraw.Draw(img)
        for _, pid, rings_px in sorted(feats_by_dec[y], key=lambda t: -t[0]):
            for ring in rings_px:
                if len(ring) >= 3:
                    draw.polygon(ring, fill=pid)
        arr = np.asarray(img, dtype=np.uint16)
        arr[~land_mask] = 0
        enc = rle_encode_u16(arr.ravel())
        offsets.append([cur, len(enc)])
        rle_chunks.append(enc)
        cur += len(enc)

    rle_all = np.concatenate(rle_chunks) if rle_chunks else np.empty(0, dtype=np.uint16)
    pol_dict = {}
    for nm, pid in name_to_id.items():
        cla, clo = pol_centroids.get(pid, (35.0, 45.0))
        pol_dict[str(pid)] = dict(name=nm, color=lineage_color(nm, cla, clo, pid))
    print(f"Rasterized {len(decades)} frames ({len(pol_dict)} polities) on {rows}x{cols} in {time.time() - t0:.1f}s -> {rle_all.nbytes / 1024:.1f} KB RLE")
    return pol_dict, rle_all, offsets


def extract_satellites(lat, lon, land_mask, n_lat, n_lon):
    """Extract compact dated secondary towns/settlements from CHGIS, Hanson 2016, and al-Thurayya
    that sit on land and aren't duplicates of primary network nodes.
    Returns list of [gx, gy, from_yr, to_yr, kind_id] (kind: 0=Roman, 1=CHGIS, 2=al-Thurayya).
    """
    rows, cols = len(lat), len(lon)
    lon0, lon1 = float(lon[0]), float(lon[-1])
    lat0, lat1 = float(lat[0]), float(lat[-1])
    sx = (cols - 1) / (lon1 - lon0)
    sy = (rows - 1) / (lat1 - lat0)
    sats = []
    seen_cell = set()

    def add_pt(la, lo, fy, ty, kind):
        if not (np.isfinite(la) and np.isfinite(lo)): return
        gx = (lo - lon0) * sx
        gy = (la - lat0) * sy
        ix, iy = int(round(gx)), int(round(gy))
        if ix < 0 or ix >= cols or iy < 0 or iy >= rows or not land_mask[iy, ix]: return
        key = (ix // 2, iy // 2)  # deduplicate within ~35 km so towns stay legible
        if key in seen_cell: return
        seen_cell.add(key)
        sats.append([round(gx, 1), round(gy, 1), int(fy), int(ty), int(kind)])

    # 1. Hanson 2016 Roman towns
    try:
        hc = pd.read_csv(RAW / "hanson2016/Hanson2016_Cities_OxREP.csv", encoding="latin-1")
        for r in hc.itertuples(index=False):
            la = pd.to_numeric(getattr(r, "_10", np.nan), errors="coerce") if hasattr(r, "_10") else np.nan
            lo = pd.to_numeric(getattr(r, "_9", np.nan), errors="coerce") if hasattr(r, "_9") else np.nan
            sd = pd.to_numeric(getattr(r, "_7", -200), errors="coerce") if hasattr(r, "_7") else -200
            add_pt(la, lo, int(sd) if np.isfinite(sd) else -200, 2025, 0)
    except Exception:
        pass

    # 2. CHGIS Chinese county seats (with real beg_yr / end_yr!)
    try:
        ch = pd.read_csv(CLEAN / "chgis_seats.csv")
        for r in ch.itertuples(index=False):
            fy = int(r.beg_yr) if pd.notna(r.beg_yr) else -200
            ty = int(r.end_yr) if pd.notna(r.end_yr) and int(r.end_yr) < 1911 else 2025
            add_pt(float(r.lat), float(r.lon), fy, max(ty, fy + 200), 1)
    except Exception:
        pass

    # 3. al-Thurayya Islamic-world towns & villages
    try:
        gj = json.load(open(RAW / "althurayya/places_new_structure.geojson"))
        for f in gj["features"]:
            if not f.get("geometry"): continue
            tp = f["properties"]["althurayyaData"].get("top_type", "")
            if tp not in ("metropoles", "capitals", "towns", "villages"): continue
            lo, la = f["geometry"]["coordinates"][:2]
            add_pt(float(la), float(lo), 650, 2025, 2)
    except Exception:
        pass

    print(f"Extracted {len(sats)} dated satellite towns/settlements")
    return sats


def main():
    VDATA.mkdir(parents=True, exist_ok=True)
    R10 = np.load(WIDE / "raster_10min.npz")
    L5 = np.load(CLEAN / "landscape_5min.npz")
    nodes = pd.read_csv(WIDE / "nodes.csv").sort_values("node_id").reset_index(drop=True)
    edges = pd.read_csv(WIDE / "edges.csv")

    # Build FULL GLOBAL 675 x 1800 grid (-60°S..+75°N, -180°W..+180°E, 0.20° square cells — 2.25x sharper coastlines!)
    # Base coastlines & 30 climate biomes from global Koppen-Geiger 0.1°, enriched with
    # high-res R10 + L5 elevation, rivers & relief inside Afro-Eurasia + Indo-Pacific!
    rows, cols = 675, 1800
    lat = np.linspace(74.90, -59.90, rows)
    lon = np.linspace(-179.90, 179.90, cols)

    kg_im = Image.open(RAW / "koppen/1901_1930/koppen_geiger_0p1.tif")
    kg = np.asarray(kg_im, dtype=np.uint8)  # (1800, 3600), lat +89.95..-89.95, lon -179.95..+179.95
    kg_r = np.clip(np.round((89.95 - lat) * 10.0).astype(int), 0, kg.shape[0] - 1)
    kg_c = np.clip(np.round((lon + 179.95) * 10.0).astype(int), 0, kg.shape[1] - 1)
    kg_sub = kg[np.ix_(kg_r, kg_c)]

    # Map Koppen 0..30 -> our 12 pixel-art biomes
    kg_lut = np.array([
        0,                  # 0 ocean
        9, 9, 5,            # 1-3 Af, Am -> jungle; Aw -> grassland/savanna
        3, 3, 4, 4,         # 4-7 BWh, BWk -> desert; BSh, BSk -> steppe
        6, 6, 6,            # 8-10 Csa, Csb, Csc -> Mediterranean woodland
        7, 7, 7, 7, 7, 7,   # 11-16 Cw/Cf -> temperate broadleaf
        8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8,  # 17-28 D* -> boreal/montane conifer
        10, 11,             # 29 ET -> highland/tundra; 30 EF -> alpine/ice
    ], dtype=np.uint8)
    biome = kg_lut[np.clip(kg_sub, 0, 30)].copy()
    land = kg_sub > 0
    elev = np.where(land, 320.0, -200.0)
    logacc = np.zeros((rows, cols), float)
    rugged = np.where(kg_sub >= 29, 260.0, 45.0)

    # Composite high-res R10 terrain inside Afro-Eurasia + Indo-Pacific (-10..65N, -20..150E)
    r10_lat = R10["lat"].astype(float)
    r10_lon = R10["lon"].astype(float)
    in_r10_lat = (lat >= r10_lat.min()) & (lat <= r10_lat.max())
    in_r10_lon = (lon >= r10_lon.min()) & (lon <= r10_lon.max())
    if in_r10_lat.any() and in_r10_lon.any():
        ri = np.flatnonzero(in_r10_lat); rj = np.flatnonzero(in_r10_lon)
        r_elev = sample_nearest(R10, "elev", lat[ri], lon[rj]).astype(float)
        r_water = sample_nearest(R10, "water", lat[ri], lon[rj]).astype(bool)
        r_desert = sample_nearest(R10, "desert", lat[ri], lon[rj]).astype(bool)
        r_steppe = sample_nearest(R10, "steppe", lat[ri], lon[rj]).astype(bool)
        r_forest = sample_nearest(R10, "forest", lat[ri], lon[rj]).astype(bool)
        r_land = ~r_water
        elev[np.ix_(ri, rj)] = r_elev
        land[np.ix_(ri, rj)] = r_land
        sub_b = np.full(r_elev.shape, 5, dtype=np.uint8)
        lat_sub = lat[ri][:, None]
        lon_sub = lon[rj][None, :]
        sub_b[r_water] = 0
        sub_b[r_land & r_desert] = 3
        sub_b[r_land & r_steppe & ~r_desert] = 4
        sub_b[r_land & r_forest & (lat_sub < 23.0)] = 9
        sub_b[r_land & r_forest & (lat_sub >= 23.0) & (lat_sub < 44.0) & (r_elev < 1100)] = 7
        sub_b[r_land & r_forest & (lat_sub >= 30.0) & (lat_sub < 44.0) & (lon_sub > -12) & (lon_sub < 42) & (r_elev < 900)] = 6
        sub_b[r_land & r_forest & ((lat_sub >= 48.0) | (r_elev >= 1100))] = 8
        sub_b[r_land & (r_elev >= 1600) & (r_elev < 3100) & ~r_desert] = 10
        sub_b[r_land & (r_elev >= 3100)] = 11
        biome[np.ix_(ri, rj)] = sub_b

    # Sample L5 rivers/rugged where overlapping (0..60N, -20..135E)
    in_l5_lat = (lat >= L5["lat"].min()) & (lat <= L5["lat"].max())
    in_l5_lon = (lon >= L5["lon"].min()) & (lon <= L5["lon"].max())
    if in_l5_lat.any() and in_l5_lon.any():
        li = np.flatnonzero(in_l5_lat); lj = np.flatnonzero(in_l5_lon)
        logacc[np.ix_(li, lj)] = sample_nearest(L5, "logacc", lat[li], lon[lj]).astype(float)
        rugged[np.ix_(li, lj)] = sample_nearest(L5, "rugged", lat[li], lon[lj]).astype(float)

    is_sea = ~land
    coastal_band = np.zeros_like(land)
    for dr in (-2, -1, 0, 1, 2):
        for dc in (-2, -1, 0, 1, 2):
            r0, r1 = max(0, dr), min(rows, rows + dr)
            c0, c1 = max(0, dc), min(cols, cols + dc)
            coastal_band[r0:r1, c0:c1] |= land[r0 - dr:r1 - dr, c0 - dc:c1 - dc]
    biome[is_sea] = 0
    biome[is_sea & coastal_band] = 1
    river_u8 = np.clip((logacc - 1.5) / 8.0 * 255.0, 0, 255).astype(np.uint8)
    biome[land & (logacc >= 5.2) & (elev < 2800)] = 2
    elev_u8 = np.clip((elev + 100.0) / 5200.0 * 255.0, 0, 255).astype(np.uint8)
    rough_u8 = np.clip(rugged / 400.0 * 255.0, 0, 255).astype(np.uint8)
    np.stack([biome, elev_u8, river_u8, rough_u8], axis=-1).astype(np.uint8).tofile(VDATA / "terrain.bin")

    # Snap canonical Africa & Southeast Asia historical hubs onto nearest unnamed filler node in net_wide
    n_lat = nodes.lat.values.copy()
    n_lon = nodes.lon.values.copy()
    n_names = nodes.name.astype(str).values.copy()
    n_port = nodes.port.values.copy()
    n_from = nodes.from_yr.fillna(-3000).values.astype(int).copy()
    hub_meta = {}
    for h_nm, hla, hlo, hmac, hport, hfy, hht, hhv, hrk, hnt in EXTRA_HUBS:
        d = haversine(hla, hlo, n_lat, n_lon)
        ni = int(d.argmin())
        if d[ni] <= 400.0:
            n_names[ni] = h_nm
            n_lat[ni] = hla
            n_lon[ni] = hlo
            n_port[ni] = hport
            n_from[ni] = hfy
            hub_meta[ni] = (hht, hhv, hrk, hnt)

    # Nearest network node map on 450 x 1020 land pixels
    node_map = np.full((rows, cols), 65535, dtype=np.uint16)
    cos_lat = np.cos(np.radians(lat))
    for r in range(rows):
        land_c = np.flatnonzero(land[r])
        if len(land_c) == 0:
            continue
        dlat = lat[r] - n_lat[None, :]
        dlon = (lon[land_c][:, None] - n_lon[None, :]) * cos_lat[r]
        d2 = dlat * dlat + dlon * dlon
        nearest = d2.argmin(axis=1)
        ok = d2[np.arange(len(land_c)), nearest] <= 26.0
        node_map[r, land_c[ok]] = nearest[ok].astype(np.uint16)
    node_map.tofile(VDATA / "node_map.bin")

    # Rasterize Cliopatria 3000 BCE - 2020 CE on 450 x 1020
    decades = list(range(-3000, -200, 100)) + list(range(-200, 2021, 10))
    pol_dict, rle_all, rle_offsets = rasterize_cliopatria(decades, lat, lon, land)
    rle_all.tofile(VDATA / "polity_rle.bin")

    def to_gx(lo): return float((lo - lon[0]) / (lon[-1] - lon[0]) * (cols - 1))
    def to_gy(la): return float((la - lat[0]) / (lat[-1] - lat[0]) * (rows - 1))

    # Map existing 559-node hydraulic/CA/plague tables onto 679 net_wide nodes by nearest coord (< 80 km)
    orig_nodes = pd.read_csv(CLEAN / "nodes.csv").sort_values("node_id").reset_index(drop=True)
    D_map = haversine(n_lat[:, None], n_lon[:, None], orig_nodes.lat.values[None], orig_nodes.lon.values[None])
    orig_match = np.where(D_map.min(1) <= 80.0, D_map.argmin(1), -1)

    hyd_w = pd.read_csv(CLEAN / "hydraulic_works.csv").set_index("node_id")
    hyd_idx_df = pd.read_csv(CLEAN / "hydraulic_index.csv").set_index("node_id")

    # Compute Indo-Sinic Cultural Diffusion field (0..100 Indian maritime vs Chinese overland/coastal)
    ind_cores = np.array([[25.6, 85.1], [12.8, 79.7], [8.3, 80.4], [19.0, 72.8]])   # Pataliputra, Kanchipuram, Anuradhapura, West India
    chi_cores = np.array([[34.3, 108.9], [32.1, 118.8], [23.1, 113.3], [39.9, 116.4]]) # Chang'an, Nanjing, Guangzhou, Beijing
    d_ind = np.min([haversine(c[0], c[1], n_lat, n_lon) for c in ind_cores], axis=0)
    d_chi = np.min([haversine(c[0], c[1], n_lat, n_lon) for c in chi_cores], axis=0)
    # Maritime boost for SE Asia / Indian Ocean ports receiving Indianization
    in_indo_zone = (n_lon >= 68) & (n_lon <= 135) & (n_lat >= -10) & (n_lat <= 42)
    ind_inf = np.where(in_indo_zone, np.exp(-d_ind / 2400.0) * (1.0 + 0.35 * (n_lat < 18)), 0.0)
    chi_inf = np.where(in_indo_zone, np.exp(-d_chi / 1900.0) * (1.0 + 0.25 * (n_lat > 18)), 0.0)
    ind_pct = np.round(np.clip(ind_inf, 0.0, 1.0) * 100).astype(int).tolist()
    chi_pct = np.round(np.clip(chi_inf, 0.0, 1.0) * 100).astype(int).tolist()

    # Load Hanson 2016 Start/End dates and Pleiades min/max dates to constrain uncurated cities too
    hanson_start = {}
    try:
        hc = pd.read_csv(RAW / "hanson2016/Hanson2016_Cities_OxREP.csv", encoding="latin-1")
        hla = pd.to_numeric(hc["Latitude (Y)"], errors="coerce").values
        hlo = pd.to_numeric(hc["Longitude (X)"], errors="coerce").values
        hsd = pd.to_numeric(hc["Start Date"], errors="coerce").values
        ok = np.isfinite(hla) & np.isfinite(hlo) & np.isfinite(hsd)
        Dh = haversine(hla[ok][:, None], hlo[ok][:, None], n_lat[None], n_lon[None])
        h_near = Dh.argmin(1); h_keep = Dh.min(1) <= 60.0
        for k, ni in zip(np.flatnonzero(ok)[h_keep], h_near[h_keep]):
            ni = int(ni); sy = int(hsd[k])
            if ni not in hanson_start or sy < hanson_start[ni]:
                hanson_start[ni] = sy
    except Exception:
        pass

    ca_macros = {"Central Asia", "Tarim"}
    node_list = []
    hyd_pct = []
    city_hist = {}
    for i, r in enumerate(nodes.itertuples(index=False)):
        nid = int(r.node_id)
        nm = str(n_names[i])
        # Use nodes.csv from_yr/to_yr when genuinely set; avoid defaulting European/later cities to -3000!
        raw_fy = int(r.from_yr) if pd.notna(r.from_yr) else None
        raw_ty = int(r.to_yr) if pd.notna(r.to_yr) else None
        nt_entry = HISTORICAL_NAMES.get(nm)
        if nt_entry:
            ty_cur, nt = nt_entry
            fy = nt[0][0]
            ty = ty_cur
        else:
            nt = None
            if i in hub_meta:
                fy = int(n_from[i])
                ty = None
            elif i in hanson_start:
                fy = hanson_start[i]
                ty = None
            elif raw_fy is not None and raw_fy > -2900:
                fy = raw_fy
                ty = raw_ty if (raw_ty is not None and raw_ty < 1800) else None
            else:
                # Default founding floor by macro-region when no exact date is recorded:
                # only ancient cradle regions (Egypt, Mesopotamia, Levant, Iran, India, China) appear in 3000-1500 BCE
                cradles = {"Egypt", "Mesopotamia", "Levant", "Iran", "India", "China", "Anatolia"}
                fy = -2500 if str(r.macro) in cradles else -600
                ty = None
        om = int(orig_match[i])
        hw_type = str(hyd_w.loc[om, "dom_type"]) if (om >= 0 and om in hyd_w.index) else "none"
        hw_val = float(hyd_w.loc[om, "hyd_max"]) if (om >= 0 and om in hyd_w.index) else 0.0
        hp_v = float(hyd_idx_df.loc[om, "hydraulic_idx"]) if (om >= 0 and om in hyd_idx_df.index) else 0.0
        if i in hub_meta:
            hht, hhv, hrk, hnt = hub_meta[i]
            hw_type, hw_val = hht, hhv
            if hht == "baray":
                hp_v = max(hp_v, hhv)
            if hnt:
                nt = hnt
            city_hist[str(nid)] = dict(ha=0, rank=hrk, pl=None, m=0, c=0, t=1 if hht == "baray" else 0, mo=0, src=["Historical Hub"])
        hyd_pct.append(int(round(np.clip(hp_v / 1.2, 0.0, 1.0) * 100)))
        node_list.append(dict(
            id=nid, name=nm, lat=round(float(n_lat[i]), 3), lon=round(float(n_lon[i]), 3),
            gx=round(to_gx(float(n_lon[i])), 2), gy=round(to_gy(float(n_lat[i])), 2),
            macro=str(r.macro), port=int(n_port[i]),
            elev=int(round(float(r.elev_m))) if pd.notna(r.elev_m) else 0,
            ca=1 if str(r.macro) in ca_macros else 0,
            fy=fy, ty=ty, nt=nt, ht=hw_type, hv=round(hw_val, 2),
        ))

    # Edges with curved paths + Indian Ocean monsoon lanes
    ep_raw = json.load(open(WIDE / "edge_paths.json"))
    edge_list = []
    for r in edges.itertuples(index=False):
        u, v = int(r.u), int(r.v)
        mode = str(r.mode)
        is_sea = 1 if mode == "sea" else 0
        is_road = 1 if (not is_sea and float(r.km_road) >= 0.35 * max(float(r.km), 1.0)) else 0
        pts = ep_raw.get(f"{mode}:{u}-{v}") or ep_raw.get(f"{mode}:{v}-{u}")
        if pts and len(pts) >= 2:
            step = max(1, len(pts) // 16)
            sub = pts[::step]
            if sub[-1] != pts[-1]: sub.append(pts[-1])
            poly = [[round(to_gx(float(p[0])), 1), round(to_gy(float(p[1])), 1)] for p in sub]
        else:
            poly = []
        edge_list.append([u, v, round(float(r.days), 1), is_sea, is_road, poly])

    monsoon_lanes = [
        [[round(to_gx(p[0]), 1), round(to_gy(p[1]), 1)] for p in lane]
        for lane in INDIAN_OCEAN_LANES
    ]

    # HYDE urban pop for net_wide
    hyde = pd.read_csv(WIDE / "hyde_node_pop_all.csv")
    h_years = sorted(int(y) for y in hyde.year.unique() if y >= 0)
    keep_hy = [y for y in h_years if (y <= 1800 and y % 100 == 0) or y in (1850, 1900, 1950, 1980, 2000, 2020)]
    hyi = {y: i for i, y in enumerate(keep_hy)}
    urb_k = np.zeros((len(keep_hy), len(nodes)), dtype=np.float32)
    pop_k = np.zeros((len(keep_hy), len(nodes)), dtype=np.float32)
    for r in hyde[hyde.year.isin(keep_hy)].itertuples(index=False):
        ni = int(r.node_id)
        if ni < len(nodes):
            urb_k[hyi[int(r.year)], ni] = float(r.urban_pop) / 1000.0
            pop_k[hyi[int(r.year)], ni] = float(r.pop) / 1000.0

    # Append canonical Southern Hemisphere & Americas cities so they appear and grow on the global map!
    base_n = len(node_list)
    extra_urb = np.zeros((len(keep_hy), len(GLOBAL_EXTRA_CITIES)), dtype=np.float32)
    for k_ex, (enm, ela, elo, emac, eport, efy, ety, erk, epeak, ent) in enumerate(GLOBAL_EXTRA_CITIES):
        eid = base_n + k_ex
        node_list.append(dict(
            id=eid, name=enm, lat=round(ela, 3), lon=round(elo, 3),
            gx=round(to_gx(elo), 2), gy=round(to_gy(ela), 2),
            macro=emac, port=eport, elev=200, ca=0,
            fy=efy, ty=ety, nt=ent, ht="none", hv=0.0,
        ))
        hyd_pct.append(0)
        ind_pct.append(0)
        chi_pct.append(0)
        city_hist[str(eid)] = dict(ha=0, rank=erk, pl=None, m=0, c=0, t=0, mo=0, src=["Global Historical Hub"])
        for yi_k, hy_yr in enumerate(keep_hy):
            if hy_yr >= efy and (ety is None or hy_yr <= ety):
                if ety is not None:
                    extra_urb[yi_k, k_ex] = epeak * 0.7
                else:
                    frac = np.clip((hy_yr - efy) / max(1.0, 2020.0 - efy), 0.02, 1.0)
                    extra_urb[yi_k, k_ex] = max(2.0, epeak * (frac ** 2.2))
    urb_k = np.concatenate([urb_k, extra_urb], axis=1)
    pop_k = np.concatenate([pop_k, extra_urb * 2.5], axis=1)

    # Map Cliopatria+ CA priors & Plague 1y preds via orig_match -> net_wide node IDs
    orig_to_wide = {int(om): int(i) for i, om in enumerate(orig_match) if om >= 0}
    cp_df = pd.read_csv(CLEAN / "cliopatria_plus_ca.csv")
    ca_decades = list(range(-200, 800, 10))
    cyi = {y: i for i, y in enumerate(ca_decades)}
    ca_pairs = sorted((orig_to_wide[int(x)], int(x)) for x in cp_df.node_id.unique() if int(x) in orig_to_wide)
    ca_ids = [w for w, _ in ca_pairs]
    ca_pos = {o: idx for idx, (_, o) in enumerate(ca_pairs)}
    T_ca, n_ca = len(ca_decades), len(ca_ids)
    st_mu = np.zeros((T_ca, n_ca)); st_sd = np.zeros((T_ca, n_ca)); st_obs = np.zeros((T_ca, n_ca))
    sz_mu = np.zeros((T_ca, n_ca)); sz_sd = np.zeros((T_ca, n_ca)); ca_conf = np.zeros((T_ca, n_ca))
    ca_tier = np.zeros((T_ca, n_ca), dtype=np.uint8)
    ca_pl = np.zeros((T_ca, n_ca), dtype=np.uint16); ca_aa = np.zeros((T_ca, n_ca), dtype=np.uint16)
    ca_sy = [0] * n_ca; ca_th = [0] * n_ca; ca_hops = [1] * n_ca
    tier_code = {"cliopatria_mapped": 0, "proxy_supported_gap": 1, "extrapolated_gap": 2}
    for r in cp_df.itertuples(index=False):
        o = int(r.node_id)
        if int(r.year) in cyi and o in ca_pos:
            ti, ci = cyi[int(r.year)], ca_pos[o]
            st_mu[ti, ci] = np.clip(float(r.inpaint_st_mu), 0.0, 1.0)
            st_sd[ti, ci] = float(r.inpaint_st_sd)
            st_obs[ti, ci] = float(r.cliopatria_statehood)
            sz_mu[ti, ci] = max(float(r.inpaint_sz_mu), 0.0)
            sz_sd[ti, ci] = float(r.inpaint_sz_sd)
            ca_conf[ti, ci] = float(r.confidence)
            ca_tier[ti, ci] = tier_code.get(str(r.evidence_tier), 2)
            ca_pl[ti, ci] = int(r.proxy_pleiades_act)
            ca_aa[ti, ci] = int(r.proxy_aadr_act)
            ca_sy[ci] = int(r.proxy_syriaca)
            ca_th[ci] = int(r.proxy_althurayya)
            ca_hops[ci] = int(r.hop)

    # Cultural overlap mapped to wide nodes
    co_df = pd.read_csv(CLEAN / "cultural_overlap_nodes.csv")
    co_cents = sorted(int(x) for x in co_df.year.unique())
    co_ci = {c: i for i, c in enumerate(co_cents)}
    co_mode = np.zeros((len(co_cents), len(nodes)), dtype=np.uint8)
    for r in co_df.itertuples(index=False):
        o = int(r.node_id)
        if o in orig_to_wide:
            k, i = co_ci[int(r.year)], orig_to_wide[o]
            if r.cross_cult_conq: co_mode[k, i] = 3
            elif r.steppe_conq: co_mode[k, i] = 4
            elif r.layered_empire: co_mode[k, i] = 1
            elif r.frontier_cross_cult: co_mode[k, i] = 2

    # Plague 1y preds mapped to wide nodes
    pl_df = pd.read_csv(OUT / "plague2_filter_1y_preds.csv")
    pl_years = sorted(int(x) for x in pl_df.year.unique())
    pl_pairs = sorted((orig_to_wide[int(x)], int(x)) for x in pl_df.node_id.unique() if int(x) in orig_to_wide)
    pl_nodes = [w for w, _ in pl_pairs]
    pni = {o: idx for idx, (_, o) in enumerate(pl_pairs)}
    pyi = {y: i for i, y in enumerate(pl_years)}
    pl_obs = np.zeros((len(pl_years), len(pl_nodes)), dtype=np.uint8)
    pl_pred = np.zeros((len(pl_years), len(pl_nodes)), dtype=np.uint8)
    for r in pl_df.itertuples(index=False):
        o = int(r.node_id)
        if o in pni:
            ti, ni = pyi[int(r.year)], pni[o]
            pl_obs[ti, ni] = int(r.y_obs)
            pl_pred[ti, ni] = int(round(np.clip(float(r.p_netspread), 0.0, 1.0) * 100))

    satellites = extract_satellites(lat, lon, land, n_lat, n_lon)

    world = dict(
        grid=dict(rows=rows, cols=cols, lat0=float(lat[0]), lat1=float(lat[-1]), lon0=float(lon[0]), lon1=float(lon[-1])),
        nodes=node_list,
        satellites=satellites,
        edges=edge_list,
        monsoon_lanes=monsoon_lanes,
        polities=pol_dict,
        decades=decades,
        rle_offsets=rle_offsets,
        city_hist=city_hist,
        hydraulic_pct=hyd_pct,
        indo_sinic=dict(ind=ind_pct, chi=chi_pct),
        ca=dict(
            max_year=790, node_ids=ca_ids, hops=ca_hops, syriaca=ca_sy, althurayya=ca_th,
            st_mu=np.round(st_mu, 3).tolist(), st_sd=np.round(st_sd, 3).tolist(),
            st_obs=np.round(st_obs, 3).tolist(), sz_mu=np.round(sz_mu, 2).tolist(),
            sz_sd=np.round(sz_sd, 2).tolist(), conf=np.round(ca_conf, 2).tolist(),
            tier=ca_tier.tolist(), pleiades=ca_pl.tolist(), aadr=ca_aa.tolist(),
        ),
        overlap=dict(centuries=co_cents, mode=co_mode.tolist()),
        city_pop=dict(years=keep_hy, urb_k=np.round(urb_k, 1).tolist(), pop_k=np.round(pop_k, 1).tolist()),
        plague=dict(years=pl_years, node_ids=pl_nodes, obs=pl_obs.tolist(), pred_pct=pl_pred.tolist()),
    )
    (VDATA / "world.json").write_text(json.dumps(world, separators=(",", ":")))
    print(f"Built expanded Afro-Indo-Pacific viewer data in {VDATA}:")
    for p in sorted(VDATA.iterdir()):
        print(f"  {p.name:16s} {p.stat().st_size / 1024:7.1f} KB")


if __name__ == "__main__":
    main()
