#!/usr/bin/env python3
"""Export Afro-Eurasian Ruling Houses, Cross-House Marriage Bridges, and Major Archival /
Textual Transmission Hubs to viewer/data/houses_overlay.json for the live atlas."""
import json
from pathlib import Path
from src.houses.dynasty_registry import get_house_dicts, OBSERVED_MARRIAGES

ROOT = Path(__file__).resolve().parents[1]
WORLD_PATH = ROOT / "viewer/data/world.json"
OUT_JSON = ROOT / "viewer/data/houses_overlay.json"

ARCHIVAL_HUBS = [
    {"id": "alexandria", "name": "Alexandria Library", "lat": 31.20, "lon": 29.92, "y0": -300, "y1": 642, "shocks": [-48, 272, 391, 642]},
    {"id": "athens", "name": "Athens Academy", "lat": 37.98, "lon": 23.72, "y0": -450, "y1": 529, "shocks": [-86, 529]},
    {"id": "rome", "name": "Rome Archives", "lat": 41.89, "lon": 12.48, "y0": -250, "y1": 1800, "shocks": [410, 455]},
    {"id": "constantinople", "name": "Imperial Library (Constantinople)", "lat": 41.01, "lon": 28.98, "y0": 330, "y1": 1453, "shocks": [1204, 1453]},
    {"id": "gundishapur", "name": "Academy of Gundishapur", "lat": 32.28, "lon": 48.52, "y0": 270, "y1": 900, "shocks": []},
    {"id": "baghdad", "name": "Baghdad (Bayt al-Hikma)", "lat": 33.31, "lon": 44.36, "y0": 762, "y1": 1258, "shocks": [1258]},
    {"id": "toledo", "name": "Cordoba / Toledo Translators", "lat": 39.86, "lon": -4.02, "y0": 756, "y1": 1800, "shocks": []},
    {"id": "changan", "name": "Chang'an / Imperial Chancery", "lat": 34.26, "lon": 108.94, "y0": -300, "y1": 1800, "shocks": [-213, 190]},
    {"id": "dunhuang", "name": "Dunhuang (Mogao Cave 17)", "lat": 40.04, "lon": 94.81, "y0": 366, "y1": 1035, "shocks": []},
    {"id": "nalanda", "name": "Nalanda Mahavihara", "lat": 25.13, "lon": 85.44, "y0": 427, "y1": 1193, "shocks": [1193]},
    {"id": "kyoto", "name": "Kyoto Imperial Archives", "lat": 35.01, "lon": 135.77, "y0": 794, "y1": 1800, "shocks": []},
    {"id": "leiden", "name": "Republic of Letters (Paris/Leiden/Venice)", "lat": 48.86, "lon": 2.35, "y0": 1150, "y1": 1950, "shocks": []},
]

ARCHIVAL_LINKS = [
    ("alexandria", "rome", -200, 400),
    ("alexandria", "constantinople", 330, 642),
    ("athens", "constantinople", 330, 529),
    ("alexandria", "gundishapur", 300, 642),
    ("constantinople", "baghdad", 762, 1000),
    ("gundishapur", "baghdad", 762, 900),
    ("baghdad", "toledo", 800, 1258),
    ("toledo", "leiden", 1150, 1500),
    ("constantinople", "leiden", 1350, 1460),
    ("nalanda", "changan", 450, 1000),
    ("changan", "dunhuang", 400, 1035),
    ("changan", "kyoto", 794, 1400),
]


def ll2g(lat, lon, g):
    gx = (lon - g["lon0"]) / (g["lon1"] - g["lon0"]) * (g["cols"] - 1)
    gy = (lat - g["lat0"]) / (g["lat1"] - g["lat0"]) * (g["rows"] - 1)
    return round(gx, 2), round(gy, 2)


def main():
    w = json.loads(WORLD_PATH.read_text())
    g = w["grid"]
    houses = []
    for h in get_house_dicts():
        gx, gy = ll2g(h["lat"], h["lon"], g)
        houses.append({
            "id": h["id"], "name": h["name"], "y0": h["start_yr"], "y1": h["end_yr"],
            "gx": gx, "gy": gy, "ydna": h["ydna"], "mrule": h["marriage_rule"],
            "srule": h["succ_rule"], "clade": h["mytho_rel"],
        })
    marriages = [
        {"a": a, "b": b, "yr": yr, "note": note}
        for (a, b, yr, note) in OBSERVED_MARRIAGES if a != b
    ]
    archives = []
    for a in ARCHIVAL_HUBS:
        gx, gy = ll2g(a["lat"], a["lon"], g)
        archives.append({**a, "gx": gx, "gy": gy})
    payload = {
        "houses": houses,
        "marriages": marriages,
        "archives": archives,
        "arch_links": ARCHIVAL_LINKS,
    }
    OUT_JSON.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"Exported {OUT_JSON} ({OUT_JSON.stat().st_size / 1024:.1f} KB): {len(houses)} houses, {len(marriages)} marriage bridges, {len(archives)} archives")


if __name__ == "__main__":
    main()
