// Off-thread 1:1 JS port of our Python v4 Trends+Exceptions Bottom-Up 2.5D City Synthesizer
// (src/morphology/palmerston_north_trends_exceptions_test.py)
// Input: compact ~7-20 KB v4_dna RGBA8 buffer (160x160 or 256x256: R=urban, G=park_tree, B=bitmask, A=red_roof)
// Output: crisp 512x512 RGBA8 2.5D heightfield-shaded city tile (RGB=shaded roofs/streets/trees/rail, A=organic feathered mask)
"use strict";

function hash2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) * (1.0 / 4294967296.0);
}

// Fast 2-pass Chamfer distance transform (L1/L2 approx in pixels, O(N)!)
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

// Calibrated 14-region palettes (exact match to gl_terrain.js subregionalEraRoofColor & global_regional_palettes.py)
function getRegionalPalette(lat, lon) {
  // Returns { roofA, roofB, conc, grass, commA, commB, treeBase, railBed }
  if (lon >= 140.0 && lat <= -10.0) {
    // Aotearoa NZ & Oceania (calibrated on Palmerston North)
    return {
      roofA: [150, 104, 90], roofB: [118, 116, 112],
      conc: [134, 134, 132], grass: [74, 90, 52],
      commA: [192, 194, 192], commB: [174, 176, 174],
      treeBase: [38, 56, 30], railBed: [152, 138, 118],
    };
  }
  if (lon >= -14.0 && lon <= 12.0 && lat >= 20.0 && lat <= 36.0) {
    // Maghreb / Oasis-Medina (calibrated on Marrakech)
    return {
      roofA: [188, 174, 148], roofB: [174, 160, 136],
      conc: [172, 158, 134], grass: [94, 104, 62],
      commA: [196, 184, 160], commB: [182, 170, 146],
      treeBase: [48, 66, 34], railBed: [164, 148, 124],
    };
  }
  if (lon >= 4.0 && lon <= 32.0 && lat >= 55.0) {
    // Nordic / Baltic (calibrated on Stockholm)
    return {
      roofA: [126, 116, 108], roofB: [108, 102, 98],
      conc: [122, 118, 114], grass: [64, 84, 48],
      commA: [164, 162, 158], commB: [148, 146, 142],
      treeBase: [36, 54, 30], railBed: [134, 124, 112],
    };
  }
  if (lon >= -10.0 && lon <= 30.0 && lat >= 34.0 && lat <= 45.0) {
    // Mediterranean / Classical Italy & Greece (calibrated on Rome)
    return {
      roofA: [164, 108, 86], roofB: [136, 124, 116],
      conc: [142, 136, 128], grass: [78, 92, 52],
      commA: [180, 176, 168], commB: [164, 160, 152],
      treeBase: [42, 62, 34], railBed: [148, 136, 118],
    };
  }
  if (lon >= 129.0 && lon <= 146.0 && lat >= 30.0 && lat <= 46.0) {
    // Japan (calibrated on Kyoto / Tokyo — warm brownish-grey concrete + slate)
    return {
      roofA: [134, 128, 122], roofB: [112, 110, 106],
      conc: [126, 122, 118], grass: [64, 86, 48],
      commA: [168, 166, 162], commB: [152, 150, 146],
      treeBase: [36, 56, 32], railBed: [136, 128, 118],
    };
  }
  if (lon >= 92.0 && lon <= 126.0 && lat >= -10.0 && lat <= 24.0) {
    // SE Asia Monsoon (calibrated on Hanoi)
    return {
      roofA: [148, 106, 94], roofB: [124, 118, 114],
      conc: [130, 126, 122], grass: [62, 86, 46],
      commA: [176, 174, 170], commB: [158, 156, 152],
      treeBase: [34, 58, 28], railBed: [142, 130, 116],
    };
  }
  if (lon >= -12.0 && lon <= 20.0 && lat >= 45.0 && lat <= 60.0) {
    // NW Europe (London / Paris / Germany — muted terracotta + warm slate grey)
    const isParis = Math.abs(lat - 48.86) < 0.35 && Math.abs(lon - 2.35) < 0.45;
    if (isParis) {
      return {
        roofA: [144, 148, 152], roofB: [184, 176, 160],
        conc: [148, 146, 140], grass: [66, 88, 48],
        commA: [176, 174, 168], commB: [160, 158, 152],
        treeBase: [40, 60, 32], railBed: [144, 134, 120],
      };
    }
    return {
      roofA: [144, 102, 86], roofB: [118, 116, 114],
      conc: [132, 130, 126], grass: [68, 88, 48],
      commA: [172, 172, 168], commB: [156, 156, 152],
      treeBase: [38, 58, 30], railBed: [144, 134, 120],
    };
  }
  if (lon >= 28.0 && lon <= 66.0 && lat >= 12.0 && lat <= 42.0) {
    // Levant / Mesopotamia / Persia (calibrated on Damascus)
    return {
      roofA: [176, 164, 142], roofB: [158, 148, 130],
      conc: [162, 152, 134], grass: [84, 96, 56],
      commA: [188, 180, 164], commB: [174, 166, 150],
      treeBase: [44, 62, 32], railBed: [158, 144, 124],
    };
  }
  // Default global modern/regional (Americas / East Asia / Global)
  return {
    roofA: [142, 114, 102], roofB: [120, 118, 114],
    conc: [132, 130, 126], grass: [70, 88, 50],
    commA: [178, 178, 174], commB: [160, 160, 156],
    treeBase: [38, 56, 30], railBed: [144, 134, 118],
  };
}

function synthesizeV4City(rgba, dim, lat, lon, axisRad, gridness, seed) {
  const N = 512;
  const NN = N * N;
  const pal = getRegionalPalette(lat, lon);

  const urbanF = new Float32Array(NN);
  const parkF  = new Float32Array(NN);
  const redF   = new Float32Array(NN);
  const water    = new Uint8Array(NN);
  const shingle  = new Uint8Array(NN);
  const arterial = new Uint8Array(NN);
  const rail     = new Uint8Array(NN);
  const commM    = new Uint8Array(NN);
  const localSt  = new Uint8Array(NN);

  // 1. Bilinearly upsample continuous fields (urban, park, red) + exact nearest bitmask (water, art, rail, comm, shingle)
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
      const o10 = o00 + 4;
      const o01 = o00 + dim * 4;
      const o11 = o01 + 4;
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

  // 2. Riparian & railway ballast distance transforms (exact match to Python!)
  const distW   = computeDist(water, N);
  const distArt = computeDist(arterial, N);
  const distRail = computeDist(rail, N);

  // 3. Coherent surveyed neighborhood orientations (14 Voronoi subdivisions with gentle +/-5 deg jitter for grid cities, +/-14 deg for organic cities!)
  const nCells = 14;
  const cxV = new Float32Array(nCells);
  const cyV = new Float32Array(nCells);
  const cosA = new Float32Array(nCells);
  const sinA = new Float32Array(nCells);
  const isPN = Math.abs(lat - (-40.356)) < 0.2 && Math.abs(lon - 175.611) < 0.2;
  const baseAng = isPN ? (32.0 * Math.PI / 180.0) : (Number.isFinite(axisRad) ? axisRad : 0.42);
  const maxJit = isPN ? (5.0 * Math.PI / 180.0) : ((gridness > 0.62 ? 6.0 : 16.0) * Math.PI / 180.0);
  for (let c = 0; c < nCells; c++) {
    cxV[c] = hash2(c, 11, seed + 99) * N;
    cyV[c] = hash2(c, 29, seed + 99) * N;
    const jit = (hash2(c, 47, seed + 99) - 0.5) * 2.0 * maxJit;
    const a = baseAng + jit;
    cosA[c] = Math.cos(a);
    sinA[c] = Math.sin(a);
  }

  // 4. Smooth low-freq macro noise on 32x32 grid
  const MN = 32;
  const mGrid = new Float32Array(MN * MN);
  for (let i = 0; i < MN * MN; i++) mGrid[i] = hash2(i & 31, i >> 5, seed + 401) - 0.5;
  const sampleMacro = (x, y) => {
    const fx = (x / N) * (MN - 1), fy = (y / N) * (MN - 1);
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const x1 = Math.min(MN - 1, x0 + 1), y1 = Math.min(MN - 1, y0 + 1);
    const v00 = mGrid[y0 * MN + x0], v10 = mGrid[y0 * MN + x1];
    const v01 = mGrid[y1 * MN + x0], v11 = mGrid[y1 * MN + x1];
    return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
  };

  // 5. Synthesize RGB + Heightfield H (exact 1:1 port of palmerston_north_trends_exceptions_test.py lines 185-291!)
  const colR = new Float32Array(NN);
  const colG = new Float32Array(NN);
  const colB = new Float32Array(NN);
  const H    = new Float32Array(NN);
  const alphaOut = new Uint8Array(NN);

  const gR = pal.grass[0], gG = pal.grass[1], gB = pal.grass[2];
  const cR = pal.conc[0],  cG = pal.conc[1],  cB = pal.conc[2];
  const rAR = pal.roofA[0], rAG = pal.roofA[1], rAB = pal.roofA[2];
  const rBR = pal.roofB[0], rBG = pal.roofB[1], rBB = pal.roofB[2];
  const cmAR = pal.commA[0], cmAG = pal.commA[1], cmAB = pal.commA[2];
  const cmBR = pal.commB[0], cmBG = pal.commB[1], cmBB = pal.commB[2];
  const tR = pal.treeBase[0], tG = pal.treeBase[1], tB = pal.treeBase[2];
  const rbR = pal.railBed[0], rbG = pal.railBed[1], rbB = pal.railBed[2];

  const invHalf = 1.0 / (N * 0.55);
  const cx0 = N * 0.46, cy0 = N * 0.48;

  for (let y = 0; y < N; y++) {
    const row = y * N;
    const edgeY = Math.min(y, N - 1 - y) / (N * 0.12);
    for (let x = 0; x < N; x++) {
      const idx = row + x;
      const isWat = water[idx] === 1;
      const dw = distW[idx];
      const isRip = (!isWat) && dw <= 6.0;
      const isArt = arterial[idx] === 1;
      const isRail = rail[idx] === 1;
      const isCommM = commM[idx] === 1;
      const isShing = shingle[idx] === 1;
      const isLocSt = localSt[idx] === 1;
      const uF = urbanF[idx];
      const pF = parkF[idx];
      const rF = redF[idx];

      // Organic feathered alpha mask (zero hard square box border, zero water overwrite except bridges!)
      const edgeX = Math.min(x, N - 1 - x) / (N * 0.12);
      const edgeW = Math.max(0.0, Math.min(1.0, Math.min(edgeX, edgeY)));
      const mN = sampleMacro(x, y);
      const isBridge = isArt && dw <= 1.6;
      if (isWat && !isBridge) {
        alphaOut[idx] = 0;
        H[idx] = 0.0;
        continue;
      }
      const densityMask = Math.max(uF, pF * 0.85, isArt ? 0.9 : 0.0, isRail ? 0.9 : 0.0, isShing ? 0.85 : 0.0);
      const eFade = Math.max(0.0, Math.min(1.0, edgeW + mN * 0.28));
      const dSmooth = Math.max(0.0, Math.min(1.0, (densityMask - 0.06) / 0.24));
      const eSmooth = Math.max(0.0, Math.min(1.0, (eFade - 0.04) / 0.62));
      const aVal = Math.round(Math.max(0.0, Math.min(1.0, dSmooth * eSmooth)) * 255.0);
      alphaOut[idx] = aVal;
      if (aVal === 0) {
        H[idx] = 1.0;
        continue;
      }

      // Nearest neighborhood cell orientation
      let bestC = 0, bestD2 = 1e18;
      for (let c = 0; c < nCells; c++) {
        const dx = x - cxV[c], dy = y - cyV[c];
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) { bestD2 = d2; bestC = c; }
      }
      const rx = x * cosA[bestC] - y * sinA[bestC];
      const ry = x * sinA[bestC] + y * cosA[bestC];
      const rCenter = Math.hypot(x - cx0, y - cy0) * invHalf;

      // True park mask: distinguishes real parks (high park_tree, low urban) from dense leafy European cities (high both!)
      const isTruePark = (pF > 0.38) && (pF > uF + 0.10 || uF < 0.32);

      // Base ground medium (grass <-> concrete)
      let urbConc = Math.max(0.0, Math.min(0.90, uF * 0.72 + (isCommM ? 0.55 : 0.0) - (isTruePark ? 0.85 : 0.0)));
      if (isRip) urbConc *= 0.12;
      let R = gR * (1.0 - urbConc) + cR * urbConc + mN * 20.0;
      let G = gG * (1.0 - urbConc) + cG * urbConc + mN * 20.0;
      let B = gB * (1.0 - urbConc) + cB * urbConc + mN * 20.0;
      let h = 1.0;

      // Braided river shingle / pale sand gravel bars
      const shingExp = isShing || (dw <= 2.6 && !isWat && mN > -0.08);
      if (shingExp) {
        R = 174.0 + mN * 18.0;
        G = 166.0 + mN * 18.0;
        B = 146.0 + mN * 18.0;
        h = 0.4;
      }

      // 3-tier subtle hairline streets
      const modPos = (v, m) => ((v % m) + m) % m;
      const t2U = modPos(rx, 28.0), t2V = modPos(ry, 22.0);
      const isT2 = (t2U < 1.05 || t2V < 0.95) && uF > 0.34 && !isRip && !isTruePark;
      const blkS = rCenter < 0.42 ? 12.5 : 15.5;
      const t3U = modPos(rx, blkS), t3V = modPos(ry, blkS * 0.88);
      const isT3 = (isLocSt || t3U < 0.65 || t3V < 0.60) && uF > 0.42 && !isRip && !isTruePark && !isCommM;

      if (isT3) { R = R * 0.55 + 112.0 * 0.45; G = G * 0.55 + 114.0 * 0.45; B = B * 0.55 + 110.0 * 0.45; }
      if (isT2) { R = R * 0.40 + 124.0 * 0.60; G = G * 0.40 + 124.0 * 0.60; B = B * 0.40 + 120.0 * 0.60; }
      if (isArt) { R = R * 0.25 + 144.0 * 0.75; G = G * 0.25 + 142.0 * 0.75; B = B * 0.25 + 138.0 * 0.75; }
      if (distRail[idx] <= 3.0 && !isWat) { R = rbR; G = rbG; B = rbB; }
      if (isRail) { R = 86.0; G = 80.0; B = 74.0; }

      // Tightly packed variable-size residential houses (with variable setbacks & aspect ratios!)
      const lotS = 3.4;
      const lu = Math.floor(rx / lotS), lv = Math.floor(ry / lotS);
      const flu = modPos(rx, lotS) / lotS, flv = modPos(ry, lotS) / lotS;
      const hLot = hash2(lu, lv, seed + 17);
      const hCol = hash2(lu, lv, seed + 53);
      const hSz  = hash2(lu, lv, seed + 89);
      const mg = 0.08 + 0.14 * hSz;
      const inHouse = (flu > mg && flu < 1.0 - mg && flv > mg && flv < 1.0 - mg) &&
        !isRip && !isArt && !isT2 && !isT3 && !isRail && !isCommM && !shingExp &&
        !isTruePark && uF > 0.24 && hLot > 0.14;

      // Variable-aspect commercial/industrial blocks (separated cleanly by internal lanes!)
      const cGap = (modPos(rx, 9.5) < 0.85 || modPos(ry, 7.5) < 0.80) && distArt[idx] > 1.5;
      const inComm = isCommM && !cGap && !isRip && !isArt && !isRail && !shingExp;

      if (inHouse) {
        const redThresh = Math.max(0.22, Math.min(0.56, 0.50 - rF * 0.45));
        if (hCol > redThresh) { R = rAR; G = rAG; B = rAB; }
        else                  { R = rBR; G = rBG; B = rBB; }
        h = 3.0 + 0.5 * hSz;
      } else if (inComm) {
        const chId = hash2(Math.floor(rx / 9.5), Math.floor(ry / 7.5), seed + 131);
        if (chId > 0.48) { R = cmAR; G = cmAG; B = cmAB; }
        else             { R = cmBR; G = cmBG; B = cmBB; }
        h = 3.1;
      } else if (!isArt && !shingExp && !isRail) {
        // Coordinate-seeded organic tree canopies (overhanging residential verges!)
        const tCell = 3.4;
        const tu = Math.floor(x / tCell), tv = Math.floor(y / tCell);
        const ftu = modPos(x, tCell) / tCell - 0.5;
        const ftv = modPos(y, tCell) / tCell - 0.5;
        if (ftu * ftu + ftv * ftv < 0.24) {
          const tOcc = hash2(tu, tv, seed + 211);
          const tThresh = isTruePark
            ? Math.min(0.92, pF * 1.15 + 0.25)
            : Math.min(0.45, Math.max(0.0, pF - uF * 0.65) * 1.2 + 0.12);
          if (tOcc < tThresh) {
            const tVar = hash2(tu, tv, seed + 251);
            R = tR + tVar * 24.0;
            G = tG + tVar * 24.0;
            B = tB + tVar * 24.0;
            h = 2.6 + 0.7 * tVar;
          }
        }
      }

      if (isBridge) {
        R = 186.0; G = 184.0; B = 178.0;
        h = 2.2;
      }

      colR[idx] = R; colG[idx] = G; colB[idx] = B; H[idx] = h;
    }
  }

  // 6. Soft NW/SE 2.5D heightfield relief & cast shadows (exact match to Python lines 278-290!)
  const out = new Uint8Array(NN * 4);
  for (let y = 0; y < N; y++) {
    const row = y * N;
    const yNW = y > 0 ? (y - 1) * N : 0;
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
      const xSE = x + 1 < N ? x + 1 : N - 1;
      const hC  = H[idx];
      const hNW = H[yNW + xNW];
      const hSE = H[ySE + xSE];
      let lit = (hC - hNW) * 9.0 - (hSE - hC) * 5.5;
      if (lit < -16.0) lit = -16.0; else if (lit > 16.0) lit = 16.0;
      const gr = (hash2(x, y, seed + 307) - 0.5) * 9.0;

      let R = colR[idx] + gr + lit;
      let G = colG[idx] + gr + lit * 0.96;
      let B = colB[idx] + gr * 0.85 + lit * 0.88;
      if (hNW > hC + 1.2 && water[idx] === 0) {
        R *= 0.86; G *= 0.86; B *= 0.88;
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
    const { id, rgba, dim, lat, lon, axisRad, gridness, seed } = e.data;
    const out = synthesizeV4City(new Uint8Array(rgba), dim || 160, lat || 0, lon || 0, axisRad || 0.42, gridness || 0.5, seed || 42);
    self.postMessage({ id, out, size: 512 }, [out.buffer]);
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { synthesizeV4City };
}
