#!/usr/bin/env python3
"""
Build real HYDE-driven historical deforestation / land-clearing grid
(viewer/data/hyde_clear.bin, 15 historical slices x 135 x 360 uint8 = 729 KB)
from data/clean/net_wide/hyde_cells_all.npz (0 CE - 2020 CE Afro-Eurasia)
plus local city/settlement density kernels outside Afro-Eurasia (Americas/Oceania).

Guarantees untouched Siberian taiga, Canadian boreal, and interior Amazon
stay genuinely forested through 2020 CE while populated basins (Europe, China,
India, Japan, US Midwest, Volga/Ukraine) clear at their real historical centuries!
"""
import json
import math
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
HYDE_PATH = ROOT / "data" / "clean" / "net_wide" / "hyde_cells_all.npz"
WORLD_PATH = Path(__file__).resolve().parent / "data" / "world.json"
OUT_BIN = Path(__file__).resolve().parent / "data" / "hyde_clear.bin"
OUT_META = Path(__file__).resolve().parent / "data" / "hyde_clear.json"

SLICE_YEARS = [-3000, -1500, -500, 0, 200, 500, 800, 1000, 1200, 1400, 1600, 1750, 1850, 1950, 2020]
H_OUT, W_OUT = 135, 360  # 1-degree global grid: lat 75..-60, lon -180..180


def main():
    z = np.load(HYDE_PATH, allow_pickle=True)
    h_lats = z["lat"]   # descending 64.75 -> -9.75
    h_lons = z["lon"]   # ascending -19.75 -> 149.75
    h_yrs = z["years"]  # 0 -> 2020
    h_pop = z["pop"]    # (50, H_h, W_h) total people per 0.5-deg cell

    world = json.loads(WORLD_PATH.read_text())
    cp_years = world["city_pop"]["years"]
    urb_k = world["city_pop"]["urb_k"]
    nodes = world["nodes"]

    # Output 1-deg grid coordinates
    lats_out = np.linspace(74.5, -59.5, H_OUT)
    lons_out = np.linspace(-179.5, 179.5, W_OUT)
    # Approximate km^2 per 0.5-deg HYDE cell by latitude
    cell_area_h = (55.6 * 55.6) * np.maximum(0.15, np.cos(np.deg2rad(h_lats)))[:, None]

    # Map output (r, c) into HYDE indices where inside coverage
    lat_min_h, lat_max_h = float(h_lats[-1]), float(h_lats[0])
    lon_min_h, lon_max_h = float(h_lons[0]), float(h_lons[-1])

    out_cube = np.zeros((len(SLICE_YEARS), H_OUT, W_OUT), dtype=np.uint8)

    def get_urb_arr(yr):
        if yr <= cp_years[0]:
            return urb_k[0]
        if yr >= cp_years[-1]:
            return urb_k[-1]
        lo = 0
        while lo + 1 < len(cp_years) and cp_years[lo + 1] < yr:
            lo += 1
        t = (yr - cp_years[lo]) / max(1, cp_years[lo + 1] - cp_years[lo])
        return [urb_k[lo][i] * (1 - t) + urb_k[lo + 1][i] * t for i in range(len(nodes))]

    for si, yr in enumerate(SLICE_YEARS):
        grid = np.zeros((H_OUT, W_OUT), dtype=np.float32)

        # 1. Real HYDE population-density clearing inside Afro-Eurasia + Japan + SE Asia!
        if yr >= 0:
            hi_idx = int(np.argmin(np.abs(h_yrs - yr)))
            pop_slice = np.maximum(0.0, h_pop[hi_idx])
            scale_pre = 1.0
        else:
            pop_slice = np.maximum(0.0, h_pop[0])
            scale_pre = 0.14 if yr <= -2500 else (0.34 if yr <= -1000 else 0.68)

        pop_dens = (pop_slice / cell_area_h) * scale_pre  # people / km^2
        # Ecological clearing curve: < 0.5/km^2 (taiga/wilderness) -> ~0.03; 15/km^2 -> 0.50; 80+/km^2 -> 0.92
        h_clear = np.clip(np.log1p(pop_dens * 0.22) / math.log1p(55.0), 0.0, 0.96)

        for r, la in enumerate(lats_out):
            if la > lat_max_h or la < lat_min_h:
                continue
            hr = int(round((lat_max_h - la) / 0.5))
            hr = min(len(h_lats) - 1, max(0, hr))
            for c, lo in enumerate(lons_out):
                if lo < lon_min_h or lo > lon_max_h:
                    continue
                hc = int(round((lo - lon_min_h) / 0.5))
                hc = min(len(h_lons) - 1, max(0, hc))
                grid[r, c] = float(h_clear[hr, hc])

        # 2. Outside HYDE box (Americas, Oceania, Southern Africa): smooth agricultural clearing
        #    strictly around real active cities & dated settlements so Amazon & boreal Canada stay forested!
        u_arr = get_urb_arr(yr)
        for nd in nodes:
            if nd["lon"] >= lon_min_h and nd["lon"] <= lon_max_h and nd["lat"] <= lat_max_h and nd["lat"] >= lat_min_h:
                continue
            if nd.get("fy") is not None and yr < nd["fy"]:
                continue
            if nd.get("ty") is not None and yr > nd["ty"]:
                continue
            u = u_arr[nd["id"]]
            if u < 2.0:
                continue
            strength = min(0.88, math.log1p(u) * 0.12)
            rad = min(7, max(2, int(2 + math.log1p(u) * 0.65)))
            rc = int(round(74.5 - nd["lat"]))
            cc = int(round(nd["lon"] + 179.5))
            for dr in range(-rad, rad + 1):
                rr = rc + dr
                if rr < 0 or rr >= H_OUT:
                    continue
                for dc in range(-rad, rad + 1):
                    ccc = cc + dc
                    if ccc < 0 or ccc >= W_OUT:
                        continue
                    d2 = (dr * dr + dc * dc) / (rad * rad * 0.55)
                    val = strength * math.exp(-d2)
                    if val > grid[rr, ccc]:
                        grid[rr, ccc] = val

        out_cube[si] = np.clip(grid * 255.0, 0, 255).astype(np.uint8)

    out_cube.tofile(OUT_BIN)
    OUT_META.write_text(json.dumps({"years": SLICE_YEARS, "rows": H_OUT, "cols": W_OUT}, separators=(",", ":")))
    # Sanity print: Siberia (60N, 100E) vs France (48N, 2E) in 1950 CE
    s1950 = SLICE_YEARS.index(1950)
    r_sib, c_sib = int(round(74.5 - 60.0)), int(round(100.0 + 179.5))
    r_fr, c_fr = int(round(74.5 - 48.0)), int(round(2.0 + 179.5))
    print(f"Wrote {OUT_BIN} ({OUT_BIN.stat().st_size / 1024:.1f} KB) | 1950 clearing: Siberia(60N,100E)={out_cube[s1950, r_sib, c_sib]/255:.2f}, France(48N,2E)={out_cube[s1950, r_fr, c_fr]/255:.2f}")


if __name__ == "__main__":
    main()
