"""Bake the Tactile Fractal Earth base raster (675 x 1800 x 4 uint8: R, G, B, dynamic_forest_strength)
and calibrate ancient urban pop curves for added European capitals so Rome remains Rome's core in Antiquity.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw"
CLEAN = ROOT / "data/clean"
VDATA = Path(__file__).resolve().parent / "data"


def smooth_noise(x, y, freq, seed):
    fx, fy = x * freq, y * freq
    ix, iy = np.floor(fx).astype(np.int64), np.floor(fy).astype(np.int64)
    tx, ty = fx - ix, fy - iy
    u = tx * tx * (3.0 - 2.0 * tx)
    v = ty * ty * (3.0 - 2.0 * ty)

    def h2(a, b):
        n = (a * 374761393) ^ (b * 668265263) ^ (seed * 1442695041)
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967296.0

    return (h2(ix, iy) * (1 - u) + h2(ix + 1, iy) * u) * (1 - v) + (h2(ix, iy + 1) * (1 - u) + h2(ix + 1, iy + 1) * u) * v


def main():
    w = json.load(open(VDATA / "world.json"))
    rows, cols = w["grid"]["rows"], w["grid"]["cols"]
    lat = np.linspace(w["grid"]["lat0"], w["grid"]["lat1"], rows)
    lon = np.linspace(w["grid"]["lon0"], w["grid"]["lon1"], cols)
    lon2, lat2 = np.meshgrid(lon, lat)

    kg = np.asarray(Image.open(RAW / "koppen/1901_1930/koppen_geiger_0p1.tif"), dtype=np.uint8)
    L5 = np.load(CLEAN / "landscape_5min.npz")
    l5_lat = L5["lat"].astype(float)
    l5_lon = L5["lon"].astype(float)
    l5_elev = L5["elev"].astype(float)
    if l5_lat[0] < l5_lat[-1]:
        l5_lat = l5_lat[::-1]
        l5_elev = l5_elev[::-1]

    fbm_macro = 0.55 * smooth_noise(lon2, lat2, 0.42, 11) + 0.30 * smooth_noise(lon2, lat2, 1.05, 23) + 0.15 * smooth_noise(lon2, lat2, 2.5, 37)
    fbm_fine = 0.65 * smooth_noise(lon2, lat2, 2.1, 53) + 0.35 * smooth_noise(lon2, lat2, 5.0, 71)
    dune_wave = np.sin(lon2 * 3.6 + lat2 * 2.1 + fbm_macro * 5.0) * 0.5 + 0.5

    rf = np.clip((89.95 - lat2) * 10.0, 0, 1798.99)
    cf = np.clip((lon2 + 179.95) * 10.0, 0, 3598.99)
    r0, c0 = rf.astype(int), cf.astype(int)
    fy, fx = (rf - r0), (cf - c0)
    land_g = (kg > 0).astype(np.float32)
    l_bi = land_g[r0, c0] * (1 - fx) * (1 - fy) + land_g[r0, c0 + 1] * fx * (1 - fy) + land_g[r0 + 1, c0] * (1 - fx) * fy + land_g[r0 + 1, c0 + 1] * fx * fy
    # Intersect with terrain.bin's true land/water mask so inland seas (Caspian Sea, etc.)
    # match 1:1 between macro view and zoomed fractal satellite terrain (never disappearing at any zoom!)
    terr = np.fromfile(VDATA / "terrain.bin", dtype=np.uint8).reshape(rows, cols, 4)
    is_land = ((l_bi + (fbm_fine - 0.5) * 0.14) >= 0.48) & (terr[:, :, 0] > 1)
    kg_here = kg[np.clip(np.round(rf).astype(int), 0, 1799), np.clip(np.round(cf).astype(int), 0, 3599)]

    # Elevation + sculpted hillshade (L5 where available, smooth Koppen alpine fallback elsewhere)
    el2 = np.where(is_land, 240.0, -200.0)
    in_l5 = (lat2 >= l5_lat.min()) & (lat2 <= l5_lat.max()) & (lon2 >= l5_lon.min()) & (lon2 <= l5_lon.max())
    if in_l5.any():
        l5_ri = np.clip((l5_lat[0] - lat2[in_l5]) / (l5_lat[0] - l5_lat[-1]) * (len(l5_lat) - 1), 0, len(l5_lat) - 2)
        l5_ci = np.clip((lon2[in_l5] - l5_lon[0]) / (l5_lon[-1] - l5_lon[0]) * (len(l5_lon) - 1), 0, len(l5_lon) - 2)
        lr0, lc0 = l5_ri.astype(int), l5_ci.astype(int)
        lfy, lfx = l5_ri - lr0, l5_ci - lc0
        el2[in_l5] = (
            l5_elev[lr0, lc0] * (1 - lfx) * (1 - lfy) + l5_elev[lr0, lc0 + 1] * lfx * (1 - lfy)
            + l5_elev[lr0 + 1, lc0] * (1 - lfx) * lfy + l5_elev[lr0 + 1, lc0 + 1] * lfx * lfy
        )
    # Andean / Rocky / NZ Alps visual relief outside L5 using Koppen ET/EF
    el2 = np.where(~in_l5 & is_land & (kg_here == 29), 2100.0 + fbm_macro * 900.0, el2)
    el2 = np.where(~in_l5 & is_land & (kg_here == 30), 2900.0 + fbm_macro * 800.0, el2)

    el_f = el2 + (fbm_fine - 0.5) * np.clip(el2 * 0.16, 0, 300)
    gy2, gx2 = np.gradient(gaussian_filter(el_f, sigma=0.7))
    shade = np.clip((-gx2 - gy2) * 0.14, -1.0, 1.0)

    out = np.zeros((rows, cols, 3), dtype=np.float32)

    # 1. Ocean with subtle bathymetric coastal shelf bands
    d_sea = distance_transform_edt(~is_land)
    band1 = np.exp(-d_sea / 4.0)
    band2 = np.exp(-d_sea / 16.0)
    out[:, :, 0] = 16 + band2 * 13 + band1 * 17
    out[:, :, 1] = 33 + band2 * 22 + band1 * 30
    out[:, :, 2] = 52 + band2 * 28 + band1 * 32
    shore = (~is_land) & (d_sea <= 1.4)
    out[shore] = out[shore] * 0.68 + np.array([112, 158, 182]) * 0.32

    # 2. Tactile biome-differentiated land base (sunlit golden-sage meadows, Mediterranean scrub, steppe, rippled desert)
    is_trop = np.isin(kg_here, [1, 2])
    is_sav = (kg_here == 3)
    is_desert = np.isin(kg_here, [4, 5])
    is_steppe = np.isin(kg_here, [6, 7])
    is_med = np.isin(kg_here, [8, 9, 10])
    is_boreal = (kg_here >= 17) & (kg_here <= 28)
    is_ice = (kg_here == 30)

    land_c = np.stack([122 + (fbm_macro - 0.5) * 18, 134 + (fbm_macro - 0.5) * 18, 84 + (fbm_macro - 0.5) * 12], axis=-1)
    land_c[is_trop] = np.stack([52 + (fbm_macro[is_trop] - 0.5) * 14, 82 + (fbm_macro[is_trop] - 0.5) * 16, 48 + (fbm_macro[is_trop] - 0.5) * 10], axis=-1)
    land_c[is_sav] = np.stack([114 + (fbm_macro[is_sav] - 0.5) * 18, 122 + (fbm_macro[is_sav] - 0.5) * 16, 74 + (fbm_macro[is_sav] - 0.5) * 12], axis=-1)
    land_c[is_med] = np.stack([142 + (fbm_macro[is_med] - 0.5) * 20, 134 + (fbm_macro[is_med] - 0.5) * 16, 86 + (fbm_macro[is_med] - 0.5) * 12], axis=-1)
    land_c[is_steppe] = np.stack([170 + (fbm_macro[is_steppe] - 0.5) * 18, 152 + (fbm_macro[is_steppe] - 0.5) * 16, 108 + (fbm_macro[is_steppe] - 0.5) * 14], axis=-1)
    dw = (dune_wave[is_desert] - 0.5) * 18
    land_c[is_desert] = np.stack([206 + dw, 182 + dw * 0.9, 136 + dw * 0.7], axis=-1)

    # Sculpted rocky mountains (>1200m) + crisp snow peaks ONLY on true high ridges (>4200m in Asia / >2700m Europe) + Greenland ice
    snow_thresh = np.where((lat2 > 38) & (lon2 < 50), 2600.0, 4300.0)
    rk = np.clip((el_f - 1250.0) / 1300.0, 0.0, 0.76)
    sn = np.clip((el_f - snow_thresh) / 1000.0, 0.0, 0.85)
    sn = np.where(is_ice, 0.90, sn)
    land_c = land_c * (1 - rk[:, :, None]) + np.array([124, 118, 110])[None, None, :] * rk[:, :, None]
    land_c = land_c * (1 - sn[:, :, None]) + np.array([228, 234, 240])[None, None, :] * sn[:, :, None]

    # Warm-sun / cool-shadow sculpted hillshade
    land_c = land_c + np.maximum(0.0, shade)[:, :, None] * np.array([26, 22, 12]) - np.maximum(0.0, -shade)[:, :, None] * np.array([24, 20, 12])
    out[is_land] = np.clip(land_c[is_land], 0, 255)

    # 4th channel: dynamic forest potential (0..255) so JS can dynamically clear/regrow lifted forest massifs over time!
    # 0 = non-forest (desert/high-alpine/ocean), 1..255 = organic fBm canopy density (highest in boreal/tropical/primeval lowlands)
    f_pot = np.where(
        ~is_land | is_desert | is_ice | (el2 > 1950),
        0.0,
        np.where(is_trop, 0.95, np.where(is_boreal, 0.86, np.where(is_steppe, 0.18, np.where(is_med, 0.45, 0.72))))
    )
    # Subtract organic fBm so dense core woods have high value (survive to 2020) while outer lowland woods clear first!
    f_val = np.clip((f_pot - (fbm_macro * 0.68 + fbm_fine * 0.32) + 0.38) / 1.15, 0.0, 1.0)
    f_val = np.where(f_pot <= 0.0, 0.0, f_val)
    f_u8 = np.round(f_val * 255.0).astype(np.uint8)

    rgba = np.concatenate([np.clip(out, 0, 255).astype(np.uint8), f_u8[:, :, None]], axis=-1)
    rgba.tofile(VDATA / "tactile_earth.bin")
    print(f"Saved tactile_earth.bin ({rows}x{cols}x4 = {rgba.nbytes/1024:.1f} KB)")

    # Calibrate early pop for added European capitals (Paris, Vienna, Madrid, etc.) so Rome stays Rome's core in Antiquity!
    yrs = w["city_pop"]["years"]
    for nd in w["nodes"]:
        if nd["name"] in ("Paris", "Vienna", "Madrid", "Berlin", "Moscow", "Kyiv", "Amsterdam"):
            nid = nd["id"]
            for yi, hy in enumerate(yrs):
                if hy <= 500:
                    w["city_pop"]["urb_k"][yi][nid] = min(w["city_pop"]["urb_k"][yi][nid], 8.0)
                elif hy <= 1000:
                    w["city_pop"]["urb_k"][yi][nid] = min(w["city_pop"]["urb_k"][yi][nid], 25.0)
    json.dump(w, open(VDATA / "world.json", "w"), separators=(",", ":"))
    print("Calibrated early urban pop for added European capitals in world.json")


if __name__ == "__main__":
    main()
