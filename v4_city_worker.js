// Off-thread Non-Grid 2.5D Heightfield City Synthesizer calibrated directly on palmerston_north_real_hf.py
// Input: compact ~7-20 KB v4_dna RGBA8 packet (160x160 or 256x256: R=urban, G=park_tree, B=bitmask, A=red_roof)
// Output: 512x512 RGBA8 2.5D heightfield-shaded tile — ZERO regular waffle-iron grid, variable-aspect staggered parcels,
//         soft 1px grey aprons around commercial peaks, organic fBm forest canopies (H=2.2..3.2), and low-relief cohesive roofs (H=1.1..1.8)!
"use strict";

function hash2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) * (1.0 / 4294967296.0);
}

function vNoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s);
  const c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
}

function fbm2(x, y, s) {
  return 0.62 * vNoise(x, y, s) + 0.38 * vNoise(x * 2.03 + 11.7, y * 2.03 - 7.3, s + 31);
}

function computeDist(mask, N) {
  const INF = 9999.0;
  const d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = mask[i] ? 0.0 : INF;
  for (let y = 0; y < N; y++) {
    const row = y * N;
    for (let x = 0; x < N; x++) {
      let v = d[row + x];
      if (v === 0) continue;
      if (x > 0) { const a = d[row + x - 1] + 1.0; if (a < v) v = a; }
      if (y > 0) {
        const up = row - N + x;
        const b = d[up] + 1.0; if (b < v) v = b;
        if (x > 0) { const c = d[up - 1] + 1.414; if (c < v) v = c; }
        if (x + 1 < N) { const e = d[up + 1] + 1.414; if (e < v) v = e; }
      }
      d[row + x] = v;
    }
  }
  for (let y = N - 1; y >= 0; y--) {
    const row = y * N;
    for (let x = N - 1; x >= 0; x--) {
      let v = d[row + x];
      if (v === 0) continue;
      if (x + 1 < N) { const a = d[row + x + 1] + 1.0; if (a < v) v = a; }
      if (y + 1 < N) {
        const dn = row + N + x;
        const b = d[dn] + 1.0; if (b < v) v = b;
        if (x + 1 < N) { const c = d[dn + 1] + 1.414; if (c < v) v = c; }
        if (x > 0) { const e = d[dn - 1] + 1.414; if (e < v) v = e; }
      }
      d[row + x] = v;
    }
  }
  return d;
}

// Calibrated 5-tone cohesive regional palettes (distinct per region — NZ, Australia, Rome/Med, Paris, London, Marrakech, Damascus, Tokyo, Nordic, SE Asia!)
function getRegionalPalette(lat, lon) {
  if (lon >= 164.0 && lat <= -30.0) {
    // Aotearoa NZ (neutral-cool corrugated iron grey + warm ochre-brown accents — zero pink tint!)
    return {
      ground: [106, 110, 98], conc: [116, 118, 118], grass: [82, 100, 56], grassHi: [104, 116, 66],
      forest: [42, 60, 34], darkSlate: [88, 92, 92], midGrey: [122, 124, 124],
      warmRoof: [130, 116, 94], silverGrey: [164, 168, 168], whitePeak: [208, 210, 208],
      apron: [142, 144, 144], road: [132, 134, 134], majorRoad: [152, 150, 144], railBed: [150, 134, 108],
      warmBias: -0.04,
    };
  }
  if (lon >= 112.0 && lon < 164.0 && lat <= -10.0) {
    // Australia (Sydney / Melbourne / Brisbane — warm terracotta-tile suburbs, sandstone & coastal eucalyptus!)
    return {
      ground: [124, 120, 106], conc: [138, 134, 126], grass: [86, 102, 60], grassHi: [108, 118, 70],
      forest: [44, 64, 38], darkSlate: [96, 94, 92], midGrey: [132, 128, 122],
      warmRoof: [158, 104, 82], silverGrey: [168, 166, 162], whitePeak: [202, 200, 196],
      apron: [148, 146, 142], road: [138, 136, 132], majorRoad: [158, 152, 142], railBed: [150, 136, 116],
      warmBias: 0.14,
    };
  }
  if (lon >= -14.0 && lon <= 12.0 && lat >= 20.0 && lat <= 36.0) {
    // Maghreb / Marrakech (sun-bleached yellowish-grey adobe, soft shadows)
    return {
      ground: [168, 156, 132], conc: [176, 164, 142], grass: [104, 110, 68], grassHi: [122, 124, 78],
      forest: [54, 70, 38], darkSlate: [146, 136, 116], midGrey: [174, 162, 140],
      warmRoof: [188, 174, 148], silverGrey: [194, 182, 158], whitePeak: [208, 198, 178],
      apron: [178, 166, 144], road: [162, 150, 128], majorRoad: [178, 166, 142], railBed: [164, 148, 124],
      warmBias: 0.20,
    };
  }
  if (lon >= 28.0 && lon <= 66.0 && lat >= 12.0 && lat <= 42.0) {
    // Levant / Mesopotamia / Damascus / Cairo (warm pale limestone & ochre flat roofs)
    return {
      ground: [164, 154, 134], conc: [172, 162, 142], grass: [92, 102, 60], grassHi: [110, 116, 70],
      forest: [48, 66, 36], darkSlate: [138, 130, 114], midGrey: [166, 156, 138],
      warmRoof: [182, 170, 148], silverGrey: [188, 180, 162], whitePeak: [204, 196, 178],
      apron: [174, 164, 146], road: [156, 148, 130], majorRoad: [174, 164, 144], railBed: [158, 144, 122],
      warmBias: 0.18,
    };
  }
  if (lon >= 4.0 && lon <= 32.0 && lat >= 55.0) {
    // Nordic / Stockholm (warm grey-brown roofs, never blue-grey)
    return {
      ground: [102, 104, 92], conc: [118, 114, 110], grass: [74, 92, 54], grassHi: [94, 108, 64],
      forest: [38, 56, 32], darkSlate: [86, 82, 78], midGrey: [116, 110, 104],
      warmRoof: [126, 112, 102], silverGrey: [148, 144, 138], whitePeak: [178, 174, 168],
      apron: [132, 128, 124], road: [126, 124, 120], majorRoad: [146, 142, 136], railBed: [138, 126, 112],
      warmBias: 0.0,
    };
  }
  if (lon >= -10.0 && lon <= 30.0 && lat >= 34.0 && lat <= 45.0) {
    // Mediterranean / Rome / Florence / Athens (warm cream travertine streets + rich terracotta roofs matching city_hf/rome.bin!)
    return {
      ground: [168, 158, 138], conc: [178, 168, 148], grass: [88, 100, 58], grassHi: [108, 116, 68],
      forest: [44, 62, 34], darkSlate: [138, 96, 76], midGrey: [158, 132, 112],
      warmRoof: [176, 104, 74], silverGrey: [178, 170, 154], whitePeak: [204, 198, 184],
      apron: [168, 160, 144], road: [176, 168, 148], majorRoad: [192, 184, 164], railBed: [156, 142, 120],
      warmBias: 0.30,
    };
  }
  if (lon >= 129.0 && lon <= 146.0 && lat >= 30.0 && lat <= 46.0) {
    // Japan / Tokyo-Kyoto (warm brownish-grey concrete + smoked slate)
    return {
      ground: [104, 104, 98], conc: [120, 118, 114], grass: [72, 90, 52], grassHi: [90, 106, 62],
      forest: [38, 56, 32], darkSlate: [88, 86, 86], midGrey: [118, 114, 110],
      warmRoof: [128, 120, 114], silverGrey: [150, 148, 144], whitePeak: [182, 180, 176],
      apron: [136, 134, 130], road: [126, 124, 120], majorRoad: [146, 144, 138], railBed: [136, 128, 118],
      warmBias: -0.05,
    };
  }
  if (lon >= -12.0 && lon <= 20.0 && lat >= 45.0 && lat <= 60.0) {
    // NW Europe (Paris Haussmann zinc-slate + cream limestone vs London brick + slate)
    const isParis = Math.abs(lat - 48.86) < 0.35 && Math.abs(lon - 2.35) < 0.45;
    if (isParis) {
      return {
        ground: [142, 138, 126], conc: [156, 152, 142], grass: [76, 94, 54], grassHi: [94, 110, 64],
        forest: [42, 60, 34], darkSlate: [102, 108, 116], midGrey: [136, 142, 148],
        warmRoof: [178, 170, 152], silverGrey: [164, 166, 168], whitePeak: [198, 194, 184],
        apron: [158, 156, 148], road: [152, 148, 140], majorRoad: [176, 170, 158], railBed: [144, 134, 120],
        warmBias: 0.08,
      };
    }
    return {
      ground: [108, 108, 98], conc: [122, 120, 116], grass: [78, 96, 54], grassHi: [96, 112, 64],
      forest: [40, 58, 32], darkSlate: [92, 90, 88], midGrey: [122, 120, 116],
      warmRoof: [140, 102, 86], silverGrey: [156, 156, 154], whitePeak: [188, 188, 184],
      apron: [140, 140, 136], road: [130, 130, 126], majorRoad: [150, 146, 138], railBed: [142, 132, 118],
      warmBias: 0.08,
    };
  }
  // Default global regional palette
  return {
    ground: [110, 110, 98], conc: [122, 120, 116], grass: [82, 98, 56], grassHi: [102, 114, 66],
    forest: [42, 60, 34], darkSlate: [94, 92, 90], midGrey: [124, 122, 118],
    warmRoof: [134, 114, 104], silverGrey: [158, 158, 156], whitePeak: [192, 192, 188],
    apron: [142, 142, 138], road: [132, 132, 128], majorRoad: [150, 146, 138], railBed: [144, 134, 118],
    warmBias: 0.0,
  };
}

// Irregular staggered strip-packed parcel lookup (ZERO uniform checkerboard periodicity!)
// Returns { inside, bHash, aspectHash, isGap }
function evalIrregularParcel(rx, ry, rowPitch, minW, maxW, gapFrac, seed) {
  // Subtle organic warp so rows never look like ruler-drawn waffle lines
  const wY = ry + (vNoise(rx * 0.045, ry * 0.045, seed + 7) - 0.5) * 1.4;
  const rowIdx = Math.floor(wY / rowPitch);
  const rowH = rowPitch * (0.78 + 0.44 * hash2(rowIdx, 3, seed + 19));
  const rowLocalY = ((wY % rowPitch) + rowPitch) % rowPitch;
  // Stagger each row randomly along rx + vary parcel width per block!
  const rowShift = hash2(rowIdx, 13, seed + 23) * 37.0;
  const colScale = minW + (maxW - minW) * hash2(rowIdx, Math.floor((rx + rowShift) / 18.0), seed + 31);
  const sx = rx + rowShift;
  const colIdx = Math.floor(sx / colScale);
  const fx = ((sx % colScale) + colScale) % colScale / colScale;
  const fy = rowLocalY / rowPitch;
  const bHash = hash2(colIdx, rowIdx, seed + 41);
  const szHash = hash2(colIdx, rowIdx, seed + 59);
  const mx = gapFrac * (0.55 + 0.9 * szHash);
  const my = gapFrac * (0.55 + 0.9 * hash2(colIdx, rowIdx, seed + 71));
  const inside = (fx > mx && fx < 1.0 - mx && fy > my && fy < 1.0 - my);
  return { inside, bHash, szHash, colIdx, rowIdx };
}

function buildCityPalette(cityPal, lat, lon) {
  if (!cityPal || cityPal.length < 18) return getRegionalPalette(lat, lon);
  const gnd  = [cityPal[0],  cityPal[1],  cityPal[2]];
  const dark = [cityPal[3],  cityPal[4],  cityPal[5]];
  const mid  = [cityPal[6],  cityPal[7],  cityPal[8]];
  const warm = [cityPal[9],  cityPal[10], cityPal[11]];
  const brt  = [cityPal[12], cityPal[13], cityPal[14]];
  const tree = [cityPal[15], cityPal[16], cityPal[17]];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const lift = (c, d) => [Math.min(232, c[0] + d), Math.min(232, c[1] + d), Math.min(232, c[2] + d)];
  // Derive full 14-slot cohesive heightfield palette directly from THIS city's own 6 empirical satellite colors!
  const grass   = [Math.max(46, tree[0] + 10), Math.min(138, tree[1] + 22), Math.max(36, tree[2] - 4)];
  const grassHi = lift(grass, 18);
  const forest  = [Math.max(26, tree[0] - 24), Math.max(40, tree[1] - 18), Math.max(20, tree[2] - 22)];
  const whitePk = lift(brt, 28);
  const silver  = lift(brt, 8);
  const apron   = lerp(gnd, whitePk, 0.36);
  const road    = lift(gnd, 10);
  const majRoad = lift(gnd, 24);
  const railBed = [Math.min(210, gnd[0] + 24), Math.min(198, gnd[1] + 14), Math.max(70, gnd[2] - 4)];
  return {
    ground: gnd, conc: lift(gnd, 4), grass, grassHi, forest,
    darkSlate: dark, midGrey: mid, warmRoof: lift(warm, 6),
    silverGrey: silver, whitePeak: whitePk, apron, road, majorRoad: majRoad, railBed,
    warmBias: 0.0,
  };
}

function synthesizeV4City(rgba, dim, lat, lon, axisRad, gridness, seed, cityPal) {
  const N = 768;
  const NN = N * N;
  const coordS = 512.0 / N; // Keep physical block/tree/noise sizes identical while rendering 2.25x sharper at 768x768!
  const pal = buildCityPalette(cityPal, lat, lon);

  const urbanF   = new Float32Array(NN);
  const parkF    = new Float32Array(NN);
  const redF     = new Float32Array(NN);
  const water    = new Uint8Array(NN);
  const shingle  = new Uint8Array(NN);
  const arterial = new Uint8Array(NN);
  const rail     = new Uint8Array(NN);
  const commM    = new Uint8Array(NN);
  const localSt  = new Uint8Array(NN);

  // 1. Bilinearly upsample continuous fields + exact nearest bitmask
  const scale = dim / N;
  for (let y = 0; y < N; y++) {
    const sy = (y + 0.5) * scale - 0.5;
    const y0 = Math.max(0, Math.min(dim - 2, Math.floor(sy)));
    const fy = Math.max(0, Math.min(1, sy - y0));
    const ny = Math.max(0, Math.min(dim - 1, Math.floor((y + 0.5) * scale)));
    const row = y * N;
    for (let x = 0; x < N; x++) {
      const sx = (x + 0.5) * scale - 0.5;
      const x0 = Math.max(0, Math.min(dim - 2, Math.floor(sx)));
      const fx = Math.max(0, Math.min(1, sx - x0));
      const nx = Math.max(0, Math.min(dim - 1, Math.floor((x + 0.5) * scale)));
      const o00 = (y0 * dim + x0) * 4;
      const o10 = o00 + 4, o01 = o00 + dim * 4, o11 = o01 + 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const idx = row + x;
      urbanF[idx] = (rgba[o00] * w00 + rgba[o10] * w10 + rgba[o01] * w01 + rgba[o11] * w11) / 255.0;
      parkF[idx]  = (rgba[o00 + 1] * w00 + rgba[o10 + 1] * w10 + rgba[o01 + 1] * w01 + rgba[o11 + 1] * w11) / 255.0;
      redF[idx]   = (rgba[o00 + 3] * w00 + rgba[o10 + 3] * w10 + rgba[o01 + 3] * w01 + rgba[o11 + 3] * w11) / 255.0;
      const bits = rgba[(ny * dim + nx) * 4 + 2];
      if (bits & 1)  arterial[idx] = 1;
      if (bits & 2)  rail[idx]     = 1;
      if (bits & 4)  commM[idx]    = 1;
      if (bits & 8)  shingle[idx]  = 1;
      if (bits & 16) water[idx]    = 1;
      if (bits & 32) localSt[idx]  = 1;
    }
  }

  const distW    = computeDist(water, N);
  const distRail = computeDist(rail, N);

  // Coherent primary street angle (gentle organic bend across the city — ZERO hard Voronoi seams!)
  const isPN = Math.abs(lat - (-40.356)) < 0.2 && Math.abs(lon - 175.611) < 0.2;
  const baseAng = isPN ? (32.0 * Math.PI / 180.0) : (Number.isFinite(axisRad) ? axisRad : 0.42);
  const cosB = Math.cos(baseAng), sinB = Math.sin(baseAng);

  const colR = new Float32Array(NN);
  const colG = new Float32Array(NN);
  const colB = new Float32Array(NN);
  const H    = new Float32Array(NN);
  const whiteMask = new Uint8Array(NN);
  const alphaOut  = new Uint8Array(NN);

  // Pass 1: Build contiguous 5-tone heightfield (exact palmerston_north_real_hf.py material hierarchy!)
  for (let y = 0; y < N; y++) {
    const row = y * N;
    const edgeY = Math.min(y, N - 1 - y) / (N * 0.03);
    for (let x = 0; x < N; x++) {
      const idx = row + x;
      const isWat = water[idx] === 1;
      const dw = distW[idx];
      const isArt = arterial[idx] === 1;
      const isRail = rail[idx] === 1;
      const isCommM = commM[idx] === 1;
      const isShing = shingle[idx] === 1;
      const isLocSt = localSt[idx] === 1;
      const uF = urbanF[idx];
      const pF = parkF[idx];
      const rF = redF[idx];

      const isBridge = isArt && dw <= 1.6;
      const edgeX = Math.min(x, N - 1 - x) / (N * 0.03);
      const edgeW = Math.max(0.0, Math.min(1.0, Math.min(edgeX, edgeY)));
      if (isWat && !isBridge) {
        // Draw real harbour/bay/river water (e.g. Wellington Harbour, Sydney Harbour) instead of transparent green land!
        colR[idx] = 20.0; colG[idx] = 48.0; colB[idx] = 76.0;
        H[idx] = 0.0;
        alphaOut[idx] = Math.round(edgeW * 245.0);
        continue;
      }

      const sxC = x * coordS, syC = y * coordS;
      const mN = fbm2(sxC * 0.022, syC * 0.022, seed + 401) - 0.5;
      // Only paint urban footprint + inner-city parks (NEVER paint rural mountain forest outside the city as a square box!)
      const innerPark = (uF > 0.12) ? pF * 0.90 : 0.0;
      const densityMask = Math.max(uF, innerPark, isArt ? 0.9 : 0.0, isRail ? 0.9 : 0.0, isShing ? 0.85 : 0.0);
      const dSmooth = Math.max(0.0, Math.min(1.0, (densityMask - 0.10) / 0.22));
      const aVal = Math.round(Math.max(0.0, Math.min(1.0, dSmooth * edgeW)) * 255.0);
      alphaOut[idx] = aVal;
      if (aVal === 0) { H[idx] = 0.20; continue; }

      const isRip = (!isWat) && dw <= 8.0;
      const isTruePark = (pF > 0.38) && (pF > uF + 0.10 || uF < 0.32);

      // Gentle smooth local rotation bend (no colliding seam lines!)
      const bend = (vNoise(sxC * 0.008, syC * 0.008, seed + 99) - 0.5) * (isPN ? 0.10 : (gridness > 0.62 ? 0.12 : 0.34));
      const rx = (sxC * cosB - syC * sinB) + bend * syC * 0.15;
      const ry = (sxC * sinB + syC * cosB) - bend * sxC * 0.15;

      // Base warm-neutral ground / concrete underlay (palmerston_north_real_hf.py lines 112-116!)
      let R = pal.ground[0], G = pal.ground[1], B = pal.ground[2], h = 0.20;
      if (isTruePark || isRip) {
        const hi = mN > 0.06;
        R = hi ? pal.grassHi[0] : pal.grass[0];
        G = hi ? pal.grassHi[1] : pal.grass[1];
        B = hi ? pal.grassHi[2] : pal.grass[2];
      } else if (uF > 0.32 || isCommM) {
        const cMix = Math.max(0.0, Math.min(1.0, (uF - 0.25) * 1.3 + (isCommM ? 0.5 : 0.0)));
        R = pal.ground[0] * (1 - cMix) + pal.conc[0] * cMix;
        G = pal.ground[1] * (1 - cMix) + pal.conc[1] * cMix;
        B = pal.ground[2] * (1 - cMix) + pal.conc[2] * cMix;
      }

      // Organic multi-scale fBm forest / tree canopy clusters (NOT polka dots! H = 2.2..3.2!)
      const canN = fbm2(sxC * 0.18, syC * 0.18, seed + 211);
      const canFine = vNoise(sxC * 0.42, syC * 0.42, seed + 251);
      const treeThresh = isTruePark
        ? Math.max(0.28, 0.72 - pF * 0.55)
        : (isRip ? 0.46 : Math.min(0.84, 0.74 - Math.max(0.0, pF - uF * 0.55) * 0.45));
      const isForest = (!isArt && !isRail && !isShing && !isCommM) && (canN * 0.68 + canFine * 0.32 > treeThresh);

      if (isForest) {
        const tv = (canFine - 0.5) * 18.0;
        R = pal.forest[0] + tv; G = pal.forest[1] + tv; B = pal.forest[2] + tv * 0.8;
        h = 2.2 + canFine * 1.0;
      }

      // Exposed braided river shingle gravel bars
      if (isShing || (dw <= 2.4 && !isWat && mN > -0.06)) {
        R = 172.0 + mN * 16.0; G = 166.0 + mN * 16.0; B = 150.0 + mN * 14.0;
        h = 0.15;
      }

      // Real OSM arterials, local streets & railway ballast + dark steel tracks
      if (isLocSt && !isTruePark && !isRip) {
        R = pal.road[0]; G = pal.road[1]; B = pal.road[2]; h = 0.18;
      }
      if (isArt) {
        R = pal.majorRoad[0]; G = pal.majorRoad[1]; B = pal.majorRoad[2]; h = 0.18;
      }
      if (distRail[idx] <= 2.6 && !isWat) {
        R = pal.railBed[0]; G = pal.railBed[1]; B = pal.railBed[2]; h = 0.22;
      }
      if (isRail) {
        R = 62.0; G = 62.0; B = 64.0; h = 0.35;
      }

      // Non-grid irregular staggered commercial & residential footprints (low cohesive relief H=1.1..1.8!)
      if (!isArt && !isRail && !isShing && !isTruePark && !isRip && !isForest && !isLocSt) {
        if (isCommM) {
          // Large irregular variable-aspect commercial/industrial roofs (5..13 px, non-periodic!)
          const cp = evalIrregularParcel(rx, ry, 8.2, 5.2, 12.8, 0.08, seed + 131);
          if (cp.inside) {
            if (cp.bHash > 0.36) {
              R = pal.whitePeak[0]; G = pal.whitePeak[1]; B = pal.whitePeak[2];
              h = 1.4 + cp.szHash * 0.4;
              whiteMask[idx] = 1;
            } else {
              R = pal.silverGrey[0]; G = pal.silverGrey[1]; B = pal.silverGrey[2];
              h = 1.2 + cp.szHash * 0.4;
            }
          }
        } else if (uF > 0.22) {
          // Irregular staggered residential houses (variable widths 2.4..5.2 px, organic setbacks, ZERO checkerboard!)
          const hp = evalIrregularParcel(rx, ry, 3.9, 2.4, 5.2, 0.11, seed + 17);
          const occGate = Math.max(0.10, 0.52 - uF * 0.50);
          if (hp.inside && hp.bHash > occGate) {
            const tone = hash2(hp.colIdx, hp.rowIdx, seed + 53);
            const redCut = Math.max(0.18, Math.min(0.68, 0.62 - rF * 0.42 - (pal.warmBias || 0.0)));
            if (tone > redCut) {
              // Warm-iron muted red-grey medium (visually contiguous with grey!)
              R = pal.warmRoof[0]; G = pal.warmRoof[1]; B = pal.warmRoof[2];
            } else if (tone > 0.32) {
              R = pal.midGrey[0]; G = pal.midGrey[1]; B = pal.midGrey[2];
            } else if (tone > 0.14) {
              R = pal.darkSlate[0]; G = pal.darkSlate[1]; B = pal.darkSlate[2];
            } else {
              R = pal.silverGrey[0]; G = pal.silverGrey[1]; B = pal.silverGrey[2];
            }
            h = 1.15 + hp.szHash * 0.45;
          }
        }
      }

      if (isBridge) {
        R = 178.0; G = 176.0; B = 170.0; h = 1.3;
      }

      // Subtle macro tone cohesion
      colR[idx] = R + mN * 14.0;
      colG[idx] = G + mN * 14.0;
      colB[idx] = B + mN * 12.0;
      H[idx] = h;
    }
  }

  // Pass 2: Soft 1-px grey transition apron around white commercial roofs (palmerston_north_real_hf.py lines 145-147!)
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const idx = row + x;
      if (whiteMask[idx] || alphaOut[idx] === 0 || water[idx]) continue;
      if (whiteMask[idx - 1] || whiteMask[idx + 1] || whiteMask[idx - N] || whiteMask[idx + N]) {
        if (H[idx] < 1.9) { // never overwrite tall forest canopy!
          colR[idx] = pal.apron[0]; colG[idx] = pal.apron[1]; colB[idx] = pal.apron[2];
          if (H[idx] < 1.1) H[idx] = 1.1;
        }
      }
    }
  }

  // Pass 3: Gentle 2.5D NW-sun relief lighting & soft cast shadows (palmerston_north_real_hf.py lines 164-175!)
  const out = new Uint8Array(NN * 4);
  for (let y = 0; y < N; y++) {
    const row = y * N;
    const yNW = y > 0 ? (y - 1) * N : 0;
    const yNW2 = y > 1 ? (y - 2) * N : 0;
    const ySE = y + 1 < N ? (y + 1) * N : (N - 1) * N;
    for (let x = 0; x < N; x++) {
      const idx = row + x;
      const o = idx * 4;
      const a = alphaOut[idx];
      if (a === 0) {
        out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; out[o + 3] = 0;
        continue;
      }
      const xNW = x > 0 ? x - 1 : 0;
      const xNW2 = x > 1 ? x - 2 : 0;
      const xSE = x + 1 < N ? x + 1 : N - 1;
      const hC   = H[idx];
      const hNW  = H[yNW + xNW];
      const hNW2 = H[yNW2 + xNW2];
      const hSE  = H[ySE + xSE];

      let lit = (hC - hNW) * 8.0 - (hSE - hC) * 5.0;
      if (lit < -14.0) lit = -14.0; else if (lit > 14.0) lit = 14.0;
      const gr = (hash2(x, y, seed + 307) - 0.5) * 5.0;

      let R = colR[idx] + gr + lit;
      let G = colG[idx] + gr + lit * 0.96;
      let B = colB[idx] + gr * 0.8 + lit * 0.92;
      if ((hNW > hC + 1.25 || hNW2 > hC + 2.4) && water[idx] === 0) {
        R *= 0.84; G *= 0.85; B *= 0.86;
      }
      out[o]     = R < 0 ? 0 : (R > 255 ? 255 : R | 0);
      out[o + 1] = G < 0 ? 0 : (G > 255 ? 255 : G | 0);
      out[o + 2] = B < 0 ? 0 : (B > 255 ? 255 : B | 0);
      out[o + 3] = a;
    }
  }
  return out;
}

if (typeof self !== "undefined" && typeof self.postMessage === "function") {
  self.onmessage = (e) => {
    const { id, rgba, dim, lat, lon, axisRad, gridness, seed, cityPal } = e.data;
    const out = synthesizeV4City(new Uint8Array(rgba), dim || 160, lat || 0, lon || 0, axisRad || 0.42, gridness || 0.5, seed || 42, cityPal || null);
    self.postMessage({ id, out, size: 768 }, [out.buffer]);
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { synthesizeV4City };
}
