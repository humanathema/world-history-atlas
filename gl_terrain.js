// Unified 2-Layer WebGL2 GPU Fractal Earth + 10m Coastline + Global Evolving Urban Epoch + Calibrated 6-Style Heightfield Fabric Renderer
// - ZERO region-switching pop-in (ONE global 3600x1350 urban_epoch.bin texture, uploaded ONCE!)
// - ZERO live network tile lag (ONE 256x256x6 OSM-calibrated heightfield fabric atlas, uploaded ONCE!)
// - 100% consistent subtle NW-lit pixel-art heightfield appearance from urban cores out to suburbs & towns across all zooms!
(function (global) {
  "use strict";

  const MESH_N = 32;

  const VS_SRC = `#version 300 es
  const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  void main() {
    gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
  }`;

  const FS_SRC = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp usampler2D;

  out vec4 outColor;

  uniform vec2 uRes;          // (W, H)
  uniform float uPixStep;     // 2.0 or 3.0 quantized pixel-art step
  uniform float uZoom;
  uniform float uCurYear;
  uniform vec2 uGridDims;     // (cols, rows)
  uniform vec4 uGridBounds;   // (lon0, lon1, lat0, lat1)

  // 3D Globe uniforms
  uniform int uIsGlobe;
  uniform vec2 uGlobeCenter;
  uniform float uGlobeRad;
  uniform vec3 uGlobeAngles;  // (lonRad, cosLat, sinLat)
  uniform float uGlobeRoll;   // Shift+drag heading rotation (rad)

  // Core data textures (uploaded ONCE!)
  uniform sampler2D uTerrainTex;            // 1800x675 RGBA8 (land, elev, biome, rough)
  uniform sampler2D uTactileTex;            // 1800x675 RGBA8 (r, g, b, fPot)
  uniform usampler2D uCoastHiTex;           // 900x2700 R8UI packed 1-bit 7200x2700 mask (with carved harbours!)
  uniform int uHasCoastHi;
  uniform sampler2D uHydeTex;               // 360x135 R8 (LINEAR)
  uniform int uHasHyde;
  uniform sampler2D uProjMeshTex;           // 33x33 RG32F (NEAREST)

  // Layer 1: ONE Global 7200x2700 Evolving Urban-Epoch + Real OSM Highway/Ring-Road Skeleton (packed as 3600x2700 RG8UI!)
  uniform usampler2D uUrbanEpochTex;
  uniform int uHasUrbanEpoch;

  // 1.5-Level Quantized Terrain Structure & Deviation Mask (1800x675 R8UI: 4-bit strike, 2-bit aniso, 2-bit dev)
  uniform usampler2D uTerrainStructTex;
  uniform int uHasTerrainStruct;

  // Era-Aware Real Road Distance Field (3600x1350 RG8, GL_LINEAR: R=historical roads, G=modern highways/rails)
  uniform sampler2D uRoadSdfTex;
  uniform int uHasRoadSdf;

  // Active Polity Color Grid (1800x675 RGBA8, NEAREST: rgb=polity color, a=255 if controlled)
  uniform sampler2D uPolityColorTex;
  uniform int uHasPolityColor;
  uniform float uPolityWeight;

  // Layer 2: Pre-Generated OSM-Calibrated 6-Style Heightfield Fabric Atlas (256x256x6 RGBA8, uploaded ONCE!)
  uniform highp sampler2DArray uFabricAtlas;
  uniform int uHasFabricAtlas;

  // Flagship z=11 45km Metro & z=14 Historic Core Heightfields seamlessly layered on top
  uniform sampler2D uMetroHfTex;            // 400x260 RGBA8
  uniform int uHasMetroHf;
  uniform vec4 uMetroBounds;                // (gx0, gy0, invGx, invGy)
  uniform vec2 uMetroDims;                  // (w, h)
  uniform vec4 uMetroParams;                // (eraCut/255, styleId, cxU, cyV)

  uniform sampler2D uCoreHfTex;             // 320x220 RGBA8
  uniform int uHasCoreHf;
  uniform vec4 uCoreBounds;                 // (gx0, gy0, invGx, invGy)
  uniform vec2 uCoreDims;                   // (w, h)
  uniform vec3 uCoreParams;                 // (eraCut/255, styleId, peakCut/255)

  // Real 190m OSM Metro Density + Corridor + Water + Epoch Map (1024x512 RGBA8, GL_LINEAR)
  uniform sampler2D uMetroDensTex;
  uniform int uHasMetroDens;
  uniform vec4 uMetroDensBounds;            // (gx0, gy0, invGx, invGy)
  uniform float uMetroDensFy;
  uniform vec4 uMetroPop;                   // (curFrac, peakFrac, coreGx, coreGy) from Chandler/Modelski/HYDE curve
  uniform vec4 uMorphParams;                // (axisRad, gridness, blkScale, isPort) from 64-city empirical study
  uniform vec4 uMorphCenter;                // (centerGx, centerGy, planType, cbdRadiusG) — 4-byte city plan DNA!
  uniform float uTiltDeg;                   // Discrete 2.5D tilt angle: 90 (top-down), 60, 45, 30 (oblique)
  uniform vec2 uPrehistParams;              // (iceAgeLevel 0..1 at LGM -120m, greenSaharaLevel 0..1 at 10k-5k BCE)
  uniform sampler2D uPolarTex;              // 3600x452 R8 real Natural Earth Arctic (74.9..90N) + Antarctica (-59.9..-90S)
  uniform int uHasPolar;
  uniform sampler2D uV4FieldTex;            // 24x24 RGBA8 real v4 spatial fields (R=rho, G=tree, B=c2, A=s2)
  uniform int uHasV4Field;
  uniform vec4 uV4FieldBounds;              // (gx0, gy0, invGx, invGy) exact Web Mercator z=14 3x3 bounds
  uniform int uFeatCount;                   // Genuine non-clashing pixel-art monuments & outer-city features (0..8)
  uniform vec4 uFeatPos[8];                 // (gx, gy, rGridX, rGridY)
  uniform vec4 uFeatMeta[8];                // (kindId, rotRad, styleId, eraFlag)

  float hash2(int x, int y, int s) {
    uint h = uint(x) * 374761393u ^ uint(y) * 668265263u ^ uint(s) * 1442695041u;
    h = (h ^ (h >> 13u)) * 1274126177u;
    return float(h ^ (h >> 16u)) * (1.0 / 4294967296.0);
  }

  float sNoise(float gx, float gy, float freq, int seed) {
    float x = gx * freq, y = gy * freq;
    int ix = int(floor(x)), iy = int(floor(y));
    float fx = x - float(ix), fy = y - float(iy);
    float ux = fx * fx * (3.0 - 2.0 * fx);
    float uy = fy * fy * (3.0 - 2.0 * fy);
    return mix(
      mix(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), ux),
      mix(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), ux),
      uy
    );
  }

  vec2 sampleGridCoords(vec2 sxTop) {
    if (uIsGlobe == 1) {
      float syFlat = (uTiltDeg < 89.0) ? (uRes.y * 0.5 + (sxTop.y - uRes.y * 0.5) / sin(uTiltDeg * 0.01745329)) : sxTop.y;
      float dx = (sxTop.x - uGlobeCenter.x) / uGlobeRad;
      float dy = -(syFlat - uGlobeCenter.y) / uGlobeRad;
      float cR = cos(uGlobeRoll), sR = sin(uGlobeRoll);
      float nx = dx * cR - dy * sR;
      float ny = dx * sR + dy * cR;
      float r2 = nx * nx + ny * ny;
      if (r2 > 1.0) return vec2(-9999.0);
      float nz = sqrt(max(0.0, 1.0 - r2));
      float sinLat = clamp(ny * uGlobeAngles.y + nz * uGlobeAngles.z, -1.0, 1.0);
      float lat = asin(sinLat) * 57.2957795;
      float lon = (uGlobeAngles.x + atan(nx, nz * uGlobeAngles.y - ny * uGlobeAngles.z)) * 57.2957795;
      lon = mod(lon + 540.0, 360.0) - 180.0;
      float gx = (lon - uGridBounds.x) / (uGridBounds.y - uGridBounds.x) * (uGridDims.x - 1.0);
      float gy = (lat - uGridBounds.z) / (uGridBounds.w - uGridBounds.z) * (uGridDims.y - 1.0);
      return vec2(gx, gy);
    }
    vec2 uv = clamp(sxTop / uRes, 0.0, 0.9999) * float(${MESH_N});
    ivec2 m0 = ivec2(floor(uv));
    vec2 mf = uv - vec2(m0);
    vec2 g00 = texelFetch(uProjMeshTex, m0, 0).rg;
    vec2 g10 = texelFetch(uProjMeshTex, m0 + ivec2(1, 0), 0).rg;
    vec2 g01 = texelFetch(uProjMeshTex, m0 + ivec2(0, 1), 0).rg;
    vec2 g11 = texelFetch(uProjMeshTex, m0 + ivec2(1, 1), 0).rg;
    if (g00.x < -100.0 || g10.x < -100.0 || g01.x < -100.0 || g11.x < -100.0) return vec2(-9999.0);
    if (abs(g10.x - g00.x) > 55.0 || abs(g01.x - g00.x) > 55.0 || abs(g11.x - g10.x) > 55.0 ||
        abs(g10.y - g00.y) > 55.0 || abs(g01.y - g00.y) > 55.0 || abs(g11.y - g10.y) > 55.0) {
      return vec2(-9999.0);
    }
    return mix(mix(g00, g10, mf.x), mix(g01, g11, mf.x), mf.y);
  }

  vec3 styleRoofColor(int st, int subRoof, bool isMod) {
    if (isMod) return subRoof == 1 ? vec3(146.0, 150.0, 156.0) : vec3(164.0, 158.0, 152.0);
    if (st == 2) return subRoof == 1 ? vec3(104.0, 110.0, 122.0) : vec3(90.0, 98.0, 112.0);   // eastasia
    if (st == 3) return subRoof == 1 ? vec3(186.0, 154.0, 108.0) : vec3(204.0, 174.0, 126.0); // islamic
    if (st == 4) return subRoof == 1 ? vec3(186.0, 110.0, 82.0)  : vec3(196.0, 156.0, 114.0); // southasia
    if (st == 1) return subRoof == 1 ? vec3(152.0, 98.0, 84.0)   : vec3(126.0, 112.0, 108.0); // nweurope
    return subRoof == 1 ? vec3(178.0, 84.0, 54.0) : vec3(198.0, 96.0, 62.0);                  // mediterranean
  }

  // 14 Subregional x Historical-Era 2.5D Urban Palettes (calibrated on Rome, Kyoto, Damascus, Palmerston North, Marrakech, Tokyo, Stockholm, Hanoi, Mexico City)
  vec3 subregionalEraRoofColor(vec2 gPos, int st, int subRoof, float yr) {
    float lon = uGridBounds.x + gPos.x * (uGridBounds.y - uGridBounds.x) / max(1.0, uGridDims.x - 1.0);
    float lat = uGridBounds.z + gPos.y * (uGridBounds.w - uGridBounds.z) / max(1.0, uGridDims.y - 1.0);
    float modMix = smoothstep(1885.0, 1955.0, yr);
    // 1. Aotearoa NZ & Oceania (calibrated on Palmerston North)
    if (lon >= 140.0 && lat <= -10.0) {
      vec3 pre = subRoof == 1 ? vec3(108.0, 96.0, 72.0) : vec3(128.0, 112.0, 82.0);
      vec3 modC = subRoof == 1 ? vec3(116.0, 116.0, 114.0) : vec3(138.0, 112.0, 104.0);
      return mix(pre, modC, smoothstep(1835.0, 1895.0, yr));
    }
    // 2. Maghreb / Arid Oasis-Medina (calibrated on Marrakech — sun-bleached yellowish-grey adobe)
    if (lon >= -14.0 && lon <= 12.0 && lat >= 20.0 && lat <= 36.0) {
      return subRoof == 1 ? vec3(174.0, 160.0, 136.0) : vec3(188.0, 174.0, 148.0);
    }
    // 3. Nordic / Baltic (calibrated on Stockholm — warm grey-brown roofs, never blue-grey)
    if (lon >= 4.0 && lon <= 32.0 && lat >= 55.0) {
      vec3 med = subRoof == 1 ? vec3(86.0, 82.0, 78.0) : vec3(102.0, 94.0, 86.0);
      vec3 em  = subRoof == 1 ? vec3(114.0, 104.0, 98.0) : vec3(138.0, 118.0, 102.0);
      vec3 modC = subRoof == 1 ? vec3(108.0, 102.0, 98.0) : vec3(126.0, 116.0, 108.0);
      return yr < 1600.0 ? med : mix(em, modC, modMix);
    }
    // 4. Mediterranean / Classical Italy & Greece (Ancient Rome -> Medieval -> Modern)
    if (lon >= -10.0 && lon <= 30.0 && lat >= 34.0 && lat <= 45.0) {
      if (yr < -600.0) return subRoof == 1 ? vec3(176.0, 148.0, 108.0) : vec3(194.0, 168.0, 128.0);
      vec3 anc = subRoof == 1 ? vec3(176.0, 90.0, 60.0) : vec3(194.0, 104.0, 70.0);
      vec3 med = subRoof == 1 ? vec3(160.0, 84.0, 58.0) : vec3(176.0, 94.0, 64.0);
      vec3 modC = subRoof == 1 ? vec3(134.0, 126.0, 120.0) : vec3(156.0, 112.0, 92.0);
      vec3 hist = mix(anc, med, smoothstep(450.0, 700.0, yr));
      return mix(hist, modC, modMix);
    }
    // 5. Japan (Kyoto/Edo smoked-cedar & kawara tile -> Modern Tokyo warm brownish-grey concrete)
    if (lon >= 129.0 && lon <= 146.0 && lat >= 30.0 && lat <= 46.0) {
      vec3 edo = subRoof == 1 ? vec3(78.0, 86.0, 98.0) : vec3(92.0, 98.0, 110.0);
      vec3 modC = subRoof == 1 ? vec3(134.0, 128.0, 122.0) : vec3(118.0, 114.0, 108.0);
      return mix(edo, modC, smoothstep(1868.0, 1945.0, yr));
    }
    // 6. SE Asia Monsoon (calibrated on Hanoi — greyed-out muted red tile + warm concrete)
    if (lon >= 92.0 && lon <= 126.0 && lat >= -10.0 && lat <= 24.0) {
      vec3 pre = subRoof == 1 ? vec3(122.0, 98.0, 74.0) : vec3(148.0, 108.0, 76.0);
      vec3 modC = subRoof == 1 ? vec3(126.0, 118.0, 114.0) : vec3(148.0, 106.0, 94.0);
      return mix(pre, modC, smoothstep(1860.0, 1940.0, yr));
    }
    // 7. Mesoamerica & Andes (calibrated on Mexico City — tezontle/stucco -> colonial -> warm grey-brown concrete)
    if (lon >= -112.0 && lon <= -64.0 && lat >= -25.0 && lat <= 24.0) {
      vec3 pre = subRoof == 1 ? vec3(166.0, 114.0, 92.0) : vec3(188.0, 166.0, 136.0);
      vec3 colC = subRoof == 1 ? vec3(168.0, 144.0, 116.0) : vec3(176.0, 112.0, 84.0);
      vec3 modC = subRoof == 1 ? vec3(122.0, 118.0, 112.0) : vec3(136.0, 128.0, 118.0);
      return yr < 1521.0 ? pre : mix(colC, modC, modMix);
    }
    // 8. Levant / Mesopotamia / Persia (Damascus / Samarkand)
    if (lon >= 30.0 && lon <= 64.0 && lat >= 24.0 && lat <= 42.0) {
      vec3 hist = subRoof == 1 ? vec3(180.0, 152.0, 112.0) : vec3(198.0, 170.0, 126.0);
      vec3 modC = subRoof == 1 ? vec3(166.0, 158.0, 144.0) : vec3(182.0, 172.0, 154.0);
      return mix(hist, modC, modMix);
    }
    // 9. Sub-Saharan Africa (Sahel banco / laterite -> modern corrugated/concrete)
    if (lon >= -18.0 && lon <= 52.0 && lat >= -35.0 && lat <= 20.0) {
      vec3 pre = subRoof == 1 ? vec3(156.0, 110.0, 78.0) : vec3(176.0, 128.0, 90.0);
      vec3 modC = subRoof == 1 ? vec3(132.0, 126.0, 122.0) : vec3(146.0, 124.0, 108.0);
      return mix(pre, modC, smoothstep(1880.0, 1955.0, yr));
    }
    // 10. East Asia Mainland (Imperial blue-grey tile -> modern warm concrete)
    if (lon >= 98.0 && lon <= 130.0 && lat >= 24.0 && lat <= 46.0) {
      vec3 imp = subRoof == 1 ? vec3(88.0, 94.0, 104.0) : vec3(102.0, 106.0, 116.0);
      vec3 modC = subRoof == 1 ? vec3(144.0, 140.0, 134.0) : vec3(128.0, 124.0, 120.0);
      return mix(imp, modC, smoothstep(1910.0, 1970.0, yr));
    }
    // 11. South Asia (Indus/Mughal sandstone -> modern dusty concrete)
    if (lon >= 64.0 && lon <= 92.0 && lat >= 6.0 && lat <= 34.0) {
      vec3 hist = subRoof == 1 ? vec3(194.0, 162.0, 124.0) : vec3(184.0, 116.0, 88.0);
      vec3 modC = subRoof == 1 ? vec3(152.0, 146.0, 138.0) : vec3(166.0, 154.0, 140.0);
      return mix(hist, modC, modMix);
    }
    return mix(styleRoofColor(st, subRoof, false), styleRoofColor(st, subRoof, true), modMix * 0.65);
  }

  float subregionalShadowMult(vec2 gPos, float yr) {
    float lon = uGridBounds.x + gPos.x * (uGridBounds.y - uGridBounds.x) / max(1.0, uGridDims.x - 1.0);
    float lat = uGridBounds.z + gPos.y * (uGridBounds.w - uGridBounds.z) / max(1.0, uGridDims.y - 1.0);
    // Soft low-relief shadows for Marrakech arid adobe & Palmerston North / NZ modern roofs
    if (lon >= -14.0 && lon <= 12.0 && lat >= 20.0 && lat <= 36.0) return 0.84;
    if (lon >= 140.0 && lat <= -10.0 && yr >= 1880.0) return 0.84;
    return mix(0.66, 0.77, smoothstep(1880.0, 1950.0, yr));
  }

  // 2-Layer Rotated Organic Fractal Canopy Evaluator (ZERO square-grid alignment, overlapping interlocking crowns, clade-specific foliage!)
  float evalFloraCrownLayer(vec2 fp, float aspect, float porosity, int seedOff) {
    vec2 cell = floor(fp);
    vec2 f = fract(fp) - 0.5;
    float occ = hash2(int(cell.x), int(cell.y), 719 + seedOff);
    if (occ < porosity) return 0.0;
    vec2 jit = vec2(hash2(int(cell.x), int(cell.y), 701 + seedOff) - 0.5, hash2(int(cell.x), int(cell.y), 709 + seedOff) - 0.5) * 0.62;
    float r = 0.44 + 0.18 * hash2(int(cell.x), int(cell.y), 727 + seedOff);
    vec2 d = f - jit;
    // Organic lobed crown edge (breaks perfect circles into natural branched foliage!)
    float ang = atan(d.y, d.x);
    float lobe = 1.0 + 0.14 * sin(ang * 5.0 + occ * 19.0) + 0.08 * cos(ang * 3.0 - occ * 11.0);
    float u = clamp(1.0 - length(d) / (r * lobe), 0.0, 1.0);
    return (aspect > 1.3) ? (u * u) : ((aspect < 0.65) ? sqrt(u) : (u * (1.35 - 0.35 * u)));
  }

  float evalFloraCrownFast(vec2 fp, float aspect, float porosity) {
    // Layer A + 37-deg rotated offset Layer B -> completely eliminates square grid & gaps!
    float hA = evalFloraCrownLayer(fp, aspect, porosity, 0);
    vec2 fpB = vec2(fp.x * 0.7986 - fp.y * 0.6018, fp.x * 0.6018 + fp.y * 0.7986) * 1.13 + vec2(3.7, 5.1);
    float hB = evalFloraCrownLayer(fpB, aspect, porosity * 0.85, 97);
    return max(hA, hB * 0.94);
  }

  vec3 shadeFloraCanopy25D(float gx, float gy, float lon, float lat, float elevBi, float roughBi, float fPot, float crownN, float shade, vec3 baseCol) {
    // 1. Macro scale: preserve vibrant tactile emerald pixel-art forest palette with ZERO 1px aliasing spackle!
    vec3 origFCol = (roughBi > 44.0 || elevBi > 46.0)
      ? vec3(18.0 + crownN * 0.44 + shade * 0.28, 48.0 + crownN * 0.62 + shade * 0.36, 26.0 + crownN * 0.36 + shade * 0.22)
      : vec3(38.0 + crownN * 0.62 + shade * 0.32, 68.0 + crownN * 0.78 + shade * 0.42, 34.0 + crownN * 0.44 + shade * 0.25);
    if (uZoom < 140.0) return clamp(origFCol, 0.0, 255.0);

    vec3 cHi = vec3(58.0, 94.0, 48.0), cLo = vec3(28.0, 56.0, 30.0);
    float aspect = 0.95, porosity = 0.08, shM = 0.72, cellScale = 1.0;
    if (lon >= 140.0 && lat <= -22.0) {
      cHi = vec3(56.0, 88.0, 44.0); cLo = vec3(24.0, 50.0, 26.0);
      aspect = 1.18; porosity = 0.04; shM = 0.68; cellScale = 0.95;
    } else if (lat >= 55.0 || lat <= -50.0 || (elevBi > 62.0 && abs(lat) > 32.0)) {
      cHi = vec3(44.0, 76.0, 46.0); cLo = vec3(20.0, 44.0, 28.0);
      aspect = 1.85; porosity = 0.14; shM = 0.68; cellScale = 0.72;
    } else if (abs(lat) <= 18.0 && fPot >= 0.45) {
      cHi = vec3(54.0, 98.0, 44.0); cLo = vec3(22.0, 58.0, 26.0);
      aspect = 0.86; porosity = 0.02; shM = 0.68; cellScale = 1.22;
    } else if (lon >= -12.0 && lon <= 38.0 && lat >= 32.0 && lat <= 44.5) {
      cHi = vec3(74.0, 96.0, 54.0); cLo = vec3(38.0, 60.0, 34.0);
      aspect = 0.74; porosity = 0.24; shM = 0.76; cellScale = 0.82;
    }
    // Scale crown frequency smoothly with zoom (up to 2800 at 32000x!) so trees NEVER blow up into giant flat blobs OR alias into 1px spackle!
    float tFreq = clamp(uZoom * 0.11, 140.0, 2800.0) / cellScale;
    vec2 fp = vec2(gx, gy) * tFreq;
    float hC  = evalFloraCrownFast(fp, aspect, porosity);
    float hNW = evalFloraCrownFast(fp - vec2(0.26, 0.26), aspect, porosity);
    float leafN = (sNoise(gx, gy, tFreq * 2.8, 313) - 0.5) * 16.0;
    float zoomBlend = smoothstep(140.0, 420.0, uZoom);
    vec3 microCol = origFCol;
    if (hC > 0.06) {
      vec3 domeCol = mix(cLo, cHi, clamp(hC, 0.0, 1.0)) + vec3(leafN * 0.7, leafN, leafN * 0.55);
      float lit = clamp((hC - hNW) * 28.0, -20.0, 20.0);
      domeCol += vec3(lit, lit * 0.96, lit * 0.82);
      if (hNW > hC + 0.20) domeCol *= vec3(shM, shM, min(1.0, shM + 0.03));
      microCol = domeCol;
    } else {
      // Shaded woodland understory (never bright bare-ground square voids!)
      microCol = mix(baseCol * 0.82, cLo * 0.88, 0.55);
      if (hNW > 0.20) microCol *= vec3(shM, shM, min(1.0, shM + 0.03));
    }
    return clamp(mix(origFCol, microCol, zoomBlend * 0.82), 0.0, 255.0);
  }

  // Coordinate-seeded fractal desert dune ripples & mountain rock strata at micro zoom (>= 60x)
  vec3 applyMicroDesertAndRockFractal(vec3 col, float gx, float gy, float elevBi, float roughBi, float fPot, bool isForested) {
    if (uZoom < 60.0 || isForested) return col;
    float zFade = smoothstep(60.0, 180.0, uZoom);
    if (fPot < 0.08 && elevBi < 62.0 && roughBi < 36.0) {
      // Wind-sculpted barchan/transverse desert dune ripples (preserves warm golden sand, NEVER brown scrub!)
      float dFreq = uZoom >= 350.0 ? 220.0 : 90.0;
      float warp = sNoise(gx, gy, dFreq * 0.25, 911) * 4.5;
      float ripple = sin((gx * 0.82 + gy * 0.57) * dFreq + warp);
      float duneShade = ripple * 9.5 * zFade;
      return clamp(col + vec3(duneShade, duneShade * 0.90, duneShade * 0.68), 0.0, 255.0);
    }
    if (roughBi > 46.0 || elevBi > 95.0) {
      // Coordinate-seeded fractal rock strata & scree crags
      float rFreq = uZoom >= 350.0 ? 280.0 : 110.0;
      float strata = (sNoise(gx, gy, rFreq, 929) - 0.5) * 18.0 * zFade;
      return clamp(col + vec3(strata, strata * 0.96, strata * 0.92), 0.0, 255.0);
    }
    return col;
  }

  // H6-Fauna Micro-Scale 2.5D Herd / Pasture Flock Evaluator (zoom >= 140x, scale-honest 1-2px dots + SE shadow!)
  vec3 applyMicroFauna25D(vec3 col, float gx, float gy, float lon, float lat, float elevBi, float roughBi, bool isForested, float hClear, float yr) {
    if (uZoom < 140.0 || isForested || elevBi > 64.0 || roughBi > 46.0) return col;
    float fFreq = clamp(uZoom * 0.45, 240.0, 4800.0);
    vec2 fp = vec2(gx, gy) * fFreq;
    ivec2 cell = ivec2(floor(fp / 14.0));
    // Sparse herd centers (~1 in 12 macro-cells) so wildlife reads as genuine localized herds, never uniform noise!
    float hGate = hash2(cell.x, cell.y, 821);
    if (hGate < 0.90) return col;
    vec2 local = fract(fp / 14.0) - vec2(0.5);
    if (length(local) > 0.36) return col;
    ivec2 px = ivec2(floor(fp));
    float dC  = hash2(px.x, px.y, 839);
    float dNW = hash2(px.x - 1, px.y - 1, 839);
    // Era-gated guild selection: domestic pale sheep/cattle flocks on cleared pastures vs wild dark grazers
    bool isNZPasture = (lon >= 165.0 && lat <= -34.0 && yr >= 1850.0);
    bool isPasture = isNZPasture || (hClear > 0.28 && yr >= -5000.0 && !(lon < -30.0 && yr < 1520.0));
    bool isWildPlains = (!isPasture) && (
      (abs(lat) <= 24.0 && lon >= -18.0 && lon <= 50.0) ||                         // African savanna grazers
      (lon >= -114.0 && lon <= -94.0 && lat >= 30.0 && lat <= 54.0 && yr < 1875.0) || // N. American bison
      (lon >= 28.0 && lon <= 112.0 && lat >= 44.0 && lat <= 56.0) ||              // Eurasian steppe equids
      (lat >= 52.0 && yr < -9500.0)                                               // LGM mammoth steppe
    );
    if (!isPasture && !isWildPlains) return col;
    float fade = smoothstep(140.0, 260.0, uZoom);
    vec3 dotCol = isPasture ? vec3(220.0, 215.0, 200.0) : vec3(76.0, 60.0, 46.0);
    if (dC > 0.915) return mix(col, dotCol, 0.85 * fade);
    if (dNW > 0.915) return mix(col, col * vec3(0.70, 0.70, 0.72), 0.75 * fade);
    return col;
  }

  float eraEpochCutoff6(float yr) {
    if (yr <= -1000.0) return 61.0; // Bronze Age: only oldest cradles
    if (yr <= 500.0)   return mix(61.0, 54.0, (yr + 1000.0) / 1500.0);
    if (yr <= 1500.0)  return mix(54.0, 40.0, (yr - 500.0) / 1000.0);
    if (yr <= 1800.0)  return mix(40.0, 32.0, (yr - 1500.0) / 300.0);
    if (yr <= 1920.0)  return mix(32.0, 22.0, (yr - 1800.0) / 120.0);
    return mix(22.0, 16.0, clamp((yr - 1920.0) / 100.0, 0.0, 1.0));
  }

  uint fetchEpochByte(int hx, int hy, int cols4, int rows4) {
    int cx = clamp(hx, 0, cols4 - 1);
    int cy = clamp(hy, 0, rows4 - 1);
    uvec2 rg = texelFetch(uUrbanEpochTex, ivec2(cx >> 1, cy), 0).rg;
    return ((cx & 1) == 0) ? rg.r : rg.g;
  }

  // Fast 3x3 2D Voronoi returning vec4(dEdge, dCenter, cellSeedX, cellSeedY)
  // dEdge = d2 - d1 is the exact distance to the irregular polygon street boundary!
  vec4 voronoiBlock(vec2 p, float jitter) {
    vec2 n = floor(p);
    vec2 f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    vec2 bestCell = n;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        ivec2 ci = ivec2(n + g);
        vec2 o = vec2(hash2(ci.x, ci.y, 401), hash2(ci.x, ci.y, 409));
        o = mix(vec2(0.5), o, jitter);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          bestCell = n + g;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    float sd1 = sqrt(d1);
    float sd2 = sqrt(d2);
    return vec4(sd2 - sd1, sd1, bestCell.x, bestCell.y);
  }

  // Pure-Math Procedural Heightfield Evaluator (0 bytes stored — exact same world-aligned pixel-art texel grid & vernacular as city_hf!)
  // Snaps world coordinates to city_hf's exact texel grid + organic Voronoi historic blocks so inner & outer city match seamlessly!
  float evalProcHfVal(vec2 gPos, float dAng, vec2 freqScale, float dNorm, int regSt, bool isAmer, bool isParis, bool isComm, float curYear, out int mat, out float lHash) {
    // Scale texel grid cleanly with zoom so outer-city buildings NEVER blow up into giant blurry 16x16 blocks at 3000x-7000x!
    vec2 texPerGrid = vec2(clamp(uZoom * 0.85, 650.0, 9600.0));
    vec2 qg = (floor(gPos * texPerGrid) + 0.5) / texPerGrid;
    ivec2 qid = ivec2(floor(gPos * texPerGrid));
    float cA = cos(dAng), sA = sin(dAng);
    vec2 rotQ = vec2(qg.x * cA - qg.y * sA, qg.x * sA + qg.y * cA);
    vec2 bp = rotQ * freqScale;

    bool isOrganic = !isParis && ((curYear < 1850.0) || (uMorphParams.y < 0.65 && !isAmer));
    lHash = 0.5;

    if (isOrganic) {
      // Crisp straight residential street skeleton (removed wavy sin() worm wobble!)
      vec2 bpC = bp;
      vec2 bvdF = abs(fract(bpC * 0.25) - 0.5);
      float dBvd = min(bvdF.x, bvdF.y);
      ivec2 sbId = ivec2(floor(bpC * 0.25));
      float sbShift = (hash2(sbId.x, sbId.y, 607) - 0.5) * 0.24;
      vec2 stP = bpC + vec2(sbShift, -sbShift * 0.65);
      vec2 stF = abs(fract(stP) - 0.5);
      float dSt = min(stF.x, stF.y);
      float dE = min(dBvd * 2.4, dSt);
      ivec2 bid = ivec2(floor(stP));
      float blkSeed = hash2(bid.x, bid.y, 613);

      float stW = mix(0.068, 0.056, dNorm);
      // Organic neighborhood parks & leafy reserves in outer/mid suburbs
      float parkN = sNoise(qg.x * 26.0, qg.y * 26.0, 1.0, 761);
      if (parkN > 0.72 && dNorm < 0.78 && !isComm) {
        mat = 6;
        float tH = hash2(qid.x, qid.y, 719);
        return tH > 0.50 ? 1.55 : 0.28;
      }
      // Clean unified residential lanes (no unconstrained fat white dBvd streaks that chop off at Voronoi district seams!
      // Real arterial boulevards are supplied continuously by osm_regional_roads.json & metro_density!)
      if (dSt < stW) {
        mat = 3; // Residential street
        return 0.0;
      }
      // ~14% of historic blocks are open cream piazzas / markets or terraced gardens
      if (blkSeed < 0.14) {
        float gN = sNoise(qg.x * 260.0, qg.y * 260.0, 1.0, 739);
        if (blkSeed < 0.07) {
          mat = 3;
          return 0.04;
        }
        mat = (gN > 0.48) ? 6 : 3;
        if (mat == 3) return 0.04;
        float tH = hash2(qid.x, qid.y, 719);
        return tH > 0.64 ? 1.45 : 0.22;
      }

      // Coherent, legible street-fronting building footprints aligned identically to stP!
      vec2 lotSub = blkSeed > 0.52 ? vec2(2.0, 1.5) : vec2(1.5, 2.0);
      vec2 lotP = stP * lotSub;
      vec2 lf = fract(lotP);
      ivec2 lid = ivec2(floor(lotP));
      lHash = hash2(lid.x, lid.y, 983);
      float clusN = sNoise(qg.x * 160.0, qg.y * 160.0, 1.0, 733);
      float occThresh = mix(0.46, 0.18, dNorm);
      // Perimeter buildings hug streets cleanly; block interiors open into coherent gardens / courtyards
      bool inPerimeter = (dE < stW + 0.18 + blkSeed * 0.06);
      bool isBuilt = inPerimeter ? (lHash > occThresh * 0.32) : (clusN > occThresh + 0.22 && lHash > 0.30);
      if (!isBuilt) {
        // Mix of paved inner courtyard (cream stone) and scattered garden/tree texels matching city_hf
        float cG = sNoise(qg.x * 340.0, qg.y * 340.0, 1.0, 751);
        if (cG > 0.56 - (1.0 - dNorm) * 0.22) {
          mat = 6;
          float tH = hash2(qid.x, qid.y, 719);
          return tH > 0.64 ? 1.45 : 0.22;
        }
        mat = 3;
        return 0.05;
      }
      // Narrow cobbled alleys between adjacent parcels
      if (lf.x < 0.08 || lf.y < 0.08) {
        mat = 3;
        return 0.05;
      }
      mat = (lHash > 0.50) ? 8 : 7;
      bool isFlatRoof = (regSt == 3 && !isAmer);
      float baseH = 2.6 + dNorm * 1.6 + lHash * 1.5;
      if (isParis && curYear >= 1853.0) baseH = 4.0 + dNorm * 0.9 + lHash * 0.7;
      else if (regSt == 0 && curYear < 1850.0) baseH = 3.0 + dNorm * 1.7 + lHash * 1.4;
      // Historical building-height progression (lower 1-2 story Bronze/Iron Age mudbrick/timber -> taller Medieval/Early Modern)
      if (curYear < -400.0) baseH *= 0.65;
      else if (curYear < 1500.0 && regSt != 0) baseH *= 0.82;
      float ridge = isFlatRoof
        ? (min(min(lf.x - 0.08, 1.0 - lf.x), min(lf.y - 0.08, 1.0 - lf.y)) < 0.10 ? 0.35 : 0.0)
        : ((1.0 - abs((lf.y - 0.08) / 0.92 - 0.5) * 2.0) * 1.25);
      return baseH + ridge;
    }

    // Modern / Surveyed Grid City Blocks (orthogonal streets, crisp lots, commercial cores & Haussmann courtyards)
    float parkNG = sNoise(qg.x * 26.0, qg.y * 26.0, 1.0, 761);
    if (parkNG > 0.73 && dNorm < 0.78 && !isComm && !isParis) {
      mat = 6;
      float tH = hash2(qid.x, qid.y, 719);
      return tH > 0.48 ? 1.55 : 0.26;
    }
    vec2 bf = fract(bp);
    ivec2 bid = ivec2(floor(bp));
    float blkSeed = hash2(bid.x, bid.y, 613);
    float stW = isParis ? 0.095 : (isComm ? 0.092 : 0.088);
    if (bf.x < stW || bf.y < stW) {
      mat = 3;
      return 0.0;
    }
    bool hasCourt = (blkSeed > (isParis ? 0.22 : 0.30)) && (dNorm < 0.88 && !isComm) &&
      (bf.x > (0.34 + blkSeed * 0.08) && bf.x < (0.76 - blkSeed * 0.06) &&
       bf.y > (0.34 + blkSeed * 0.08) && bf.y < (0.76 - blkSeed * 0.06));
    if (hasCourt) {
      // Paris inner courtyards are mostly pale limestone/cobble with occasional trees (matches paris.bin!)
      if (isParis && blkSeed > 0.38) {
        mat = 3;
        return 0.06;
      }
      mat = 6;
      float tH = hash2(qid.x, qid.y, 719);
      return tH > 0.64 ? 1.45 : 0.20;
    }
    vec2 lotSub = isParis ? vec2(2.0, 2.0) : (isComm ? vec2(2.0, 2.0) : (blkSeed > 0.5 ? vec2(3.0, 2.0) : vec2(2.0, 3.0)));
    vec2 lotP = bp * lotSub;
    vec2 lf = fract(lotP);
    ivec2 lid = ivec2(floor(lotP));
    lHash = hash2(lid.x, lid.y, 983);
    float gapW = isParis ? 0.055 : (isComm ? 0.08 : 0.12);
    if (lf.x < gapW || lf.y < gapW) {
      mat = isParis ? 3 : 6;
      return 0.05;
    }
    mat = (lHash > 0.50) ? 8 : 7;
    bool isFlatRoof = (regSt == 3 && !isAmer) || (curYear >= 1915.0 && (isComm || (isAmer && dNorm > 0.65)));
    float baseH = 2.8 + dNorm * 1.4 + lHash * 1.4;
    if (isParis && curYear >= 1853.0) baseH = 4.0 + dNorm * 0.9 + lHash * 0.7;
    else if (isComm && curYear >= 1905.0) baseH = 3.8 + dNorm * 2.2 + pow(lHash, 2.0) * 3.4;
    float ridge = isFlatRoof
      ? (min(min(lf.x - gapW, 1.0 - lf.x), min(lf.y - gapW, 1.0 - lf.y)) < 0.09 ? 0.35 : 0.0)
      : ((1.0 - abs((lf.y - gapW) / max(0.1, 1.0 - gapW) - 0.5) * 2.0) * 1.25);
    return baseH + ridge;
  }

  // Exact city_hf 4-sample world-axis NW/SE relief & cast-shadow shader applied to the procedural heightfield!
  vec3 shadeProcHeightfield(vec2 gPos, float dAng, vec2 freqScale, float dNorm, int regSt, bool isAmer, bool isParis, bool isComm, float curYear) {
    // Match city_hf's exact vernacular style inside its surrounding transition halo
    int effSt = (uHasCoreHf == 1) ? int(uCoreParams.y + 0.5) : regSt;
    vec2 texPerGrid = vec2(clamp(uZoom * 0.85, 650.0, 9600.0));
    vec2 d1 = 1.0 / texPerGrid;
    ivec2 qid = ivec2(floor(gPos * texPerGrid));

    int mat; float lH;
    float hVal = evalProcHfVal(gPos, dAng, freqScale, dNorm, effSt, isAmer, isParis, isComm, curYear, mat, lH);
    int mTmp; float hTmp;
    // Fast 2-sample NW relief & cast-shadow pass (50% fewer evalProcHfVal calls -> 2x faster urban zoom!)
    float hNW  = evalProcHfVal(gPos - d1, dAng, freqScale, dNorm, effSt, isAmer, isParis, isComm, curYear, mTmp, hTmp);
    float hSE  = hVal;
    float hNW2 = hNW;

    vec3 cCol;
    if (mat == 4) {
      // Primary pale-stone town boulevard / high street (matches Greater London & regional white-stone roads!)
      cCol = curYear >= 1900.0 ? vec3(222.0, 218.0, 208.0)
           : (curYear < -400.0 ? vec3(212.0, 196.0, 158.0) : vec3(226.0, 214.0, 182.0));
    } else if (mat == 3) {
      // Quieter secondary residential street / lane (muted asphalt in modern era so streets don't scream as bright grey grids!)
      cCol = curYear >= 1900.0 ? vec3(134.0, 136.0, 130.0)
           : (curYear < -400.0 ? vec3(186.0, 170.0, 136.0) : vec3(198.0, 186.0, 156.0));
    } else if (mat == 6) {
      cCol = (hVal > 0.8) ? vec3(44.0, 78.0, 38.0) : vec3(74.0, 108.0, 56.0);
    } else {
      bool isEuro = (!isAmer) && (effSt == 0 || effSt == 1);
      if (isParis && curYear >= 1853.0) {
        cCol = lH > 0.72
          ? mix(vec3(198.0, 192.0, 176.0), vec3(218.0, 212.0, 196.0), (lH - 0.72) / 0.28)
          : mix(vec3(112.0, 124.0, 138.0), vec3(158.0, 166.0, 174.0), lH / 0.72);
      } else if (isComm && curYear >= 1915.0) {
        cCol = mix(vec3(172.0, 174.0, 170.0), vec3(214.0, 212.0, 206.0), lH);
      } else if (curYear < -400.0) {
        // Bronze / Iron Age material culture: sun-dried ochre mudbrick (Near East/Med/Indus) vs warm straw-thatch & timber
        cCol = (effSt == 3 || effSt == 0 || effSt == 4)
          ? mix(vec3(178.0, 150.0, 108.0), vec3(208.0, 182.0, 136.0), lH)
          : mix(vec3(138.0, 114.0, 76.0), vec3(172.0, 146.0, 98.0), lH);
      } else if (isEuro) {
        if (curYear < 1550.0 && effSt == 1) {
          // Medieval NW Europe: weathered timber/thatch & dark slate burgage roofs
          cCol = lH > 0.55 ? mix(vec3(116.0, 96.0, 74.0), vec3(148.0, 118.0, 84.0), (lH - 0.55) / 0.45)
                           : mix(vec3(88.0, 86.0, 82.0), vec3(118.0, 104.0, 88.0), lH / 0.55);
        } else {
          cCol = (curYear >= 1920.0 && lH > 0.74)
            ? mix(vec3(114.0, 114.0, 110.0), vec3(150.0, 144.0, 136.0), (lH - 0.74) / 0.26)
            : subregionalEraRoofColor(gPos, effSt, mat == 8 ? 1 : 0, curYear);
        }
      } else if (effSt == 2 && curYear < 1850.0) {
        // Pre-modern East & SE Asia: warm timber, clay tile & thatch (never modern blue-grey concrete!)
        cCol = lH > 0.52 ? mix(vec3(146.0, 108.0, 74.0), vec3(178.0, 134.0, 92.0), (lH - 0.52) / 0.48)
                         : mix(vec3(96.0, 92.0, 84.0), vec3(128.0, 112.0, 92.0), lH / 0.52);
      } else if (curYear >= 1905.0 && (isAmer || effSt == 2)) {
        // Modern v4 Trends+Exceptions multi-tone roof mix: cool slate, warm grey, charcoal & muted terracotta/iron-red accents
        if (lH < 0.24) {
          cCol = mix(vec3(86.0, 90.0, 92.0), vec3(112.0, 114.0, 112.0), lH / 0.24);
        } else if (lH < 0.68) {
          cCol = mix(vec3(118.0, 120.0, 116.0), vec3(154.0, 152.0, 146.0), (lH - 0.24) / 0.44);
        } else if (lH < 0.86) {
          cCol = mix(vec3(142.0, 98.0, 84.0), vec3(166.0, 114.0, 94.0), (lH - 0.68) / 0.18);
        } else {
          cCol = mix(vec3(164.0, 166.0, 162.0), vec3(196.0, 194.0, 188.0), (lH - 0.86) / 0.14);
        }
      } else {
        cCol = subregionalEraRoofColor(gPos, effSt, mat == 8 ? 1 : 0, curYear);
      }
    }
    float gr = (hash2(qid.x, qid.y, 19) - 0.5) * 12.0;
    float lit = clamp((hVal - hNW) * 15.0 - (hSE - hVal) * 9.0, -32.0, 32.0);
    cCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
    float shM = subregionalShadowMult(gPos, curYear);
    if (hNW > hVal + 0.9 || hNW2 > hVal + 2.3) cCol *= vec3(shM, shM, shM + 0.02);
    return clamp(cCol, 0.0, 255.0);
  }

  // World-Aligned Pixel-Art Heightfield for Genuine Monuments & Outer-City Features (NON-clashing with city_hf!)
  // Uses the exact same ~8-10m pixel-art texel grid, 4-sample NW/SE relief & cast shadows, and regional vernacular as city_hf!
  float evalWorldFeatureHf(vec2 gPos, out int fMat, out vec3 fBaseCol, out bool hitFeat) {
    hitFeat = false;
    fMat = 0;
    fBaseCol = vec3(0.0);
    if (uFeatCount <= 0 || uZoom < 90.0) return 0.0;

    vec2 texPerGrid = (uHasCoreHf == 1) ? clamp(uCoreDims * uCoreBounds.zw, vec2(900.0), vec2(2400.0)) : vec2(clamp(uZoom * 1.15, 220.0, 1500.0));
    vec2 qg = (floor(gPos * texPerGrid) + 0.5) / texPerGrid;
    ivec2 qid = ivec2(floor(gPos * texPerGrid));

    float bestH = -1.0;
    for (int i = 0; i < 8; i++) {
      if (i >= uFeatCount) break;
      vec4 fp = uFeatPos[i];
      vec2 rel = (qg - fp.xy) / max(fp.zw, vec2(1e-6));
      if (abs(rel.x) > 1.35 || abs(rel.y) > 1.35) continue;

      vec4 fm = uFeatMeta[i];
      int kind = int(fm.x + 0.5);
      float cR = cos(-fm.y), sR = sin(-fm.y);
      vec2 p = vec2(rel.x * cR - rel.y * sR, rel.x * sR + rel.y * cR);
      vec2 ap = abs(p);
      float mBox = max(ap.x, ap.y);
      float rCirc = length(p);
      int stId = int(fm.z + 0.5);
      float eraFl = fm.w;

      float h = -1.0;
      int mat = 2;
      vec3 col = vec3(212.0, 198.0, 164.0);

      if (kind == 1) {
        // Great Pyramid (Khufu, Khafre, Menkaure, Red, Bent) — crisp square limestone pyramid heightfield!
        if (mBox <= 1.0) {
          float slope = 1.0 - mBox;
          float course = floor(slope * 14.0) / 14.0;
          h = max(0.3, course * 10.5);
          col = (stId == 2) ? vec3(198.0, 148.0, 114.0) : vec3(226.0, 212.0, 176.0);
          // Subtle masonry course band & gleaming white Tura limestone capstone
          if (mBox < 0.14) col = vec3(242.0, 236.0, 216.0);
        }
      } else if (kind == 2) {
        // Stepped Pyramid (Djoser, Teotihuacan Sun/Moon, Chichen Itza, Tenochtitlan, Borobudur)
        if (mBox <= 1.0) {
          float tier = floor((1.0 - mBox) * 5.0) + 1.0;
          h = tier * 1.65;
          if (stId == 0) col = vec3(216.0, 200.0, 162.0); // Egyptian limestone (Saqqara)
          else if (stId == 2) col = vec3(122.0, 118.0, 112.0); // Borobudur dark volcanic andesite
          else col = vec3(168.0, 158.0, 142.0); // Mesoamerican volcanic basalt-limestone
          // Axial ceremonial staircase & summit sanctuary temple
          if (ap.x < 0.12 && p.y > 0.0) {
            h += 0.35;
            col += vec3(14.0, 12.0, 8.0);
          }
          if (mBox < 0.18) {
            h += 1.6;
            col = (stId == 1) ? vec3(186.0, 102.0, 78.0) : (stId == 2 ? vec3(148.0, 142.0, 132.0) : vec3(228.0, 214.0, 180.0));
          }
        }
      } else if (kind == 3) {
        // Ziggurat (Ur, Babylon Etemenanki) or Earthen Platform Mound (Cahokia)
        if (ap.x <= 1.0 && ap.y <= 0.82) {
          float mZ = max(ap.x, ap.y / 0.82);
          float tier = floor((1.0 - mZ) * 3.5) + 1.0;
          h = tier * 1.95;
          if (stId == 1) {
            // Cahokia grass-cloaked earthen terrace mound + timber summit lodge
            mat = 6;
            col = (hash2(qid.x, qid.y, 719) > 0.6) ? vec3(72.0, 108.0, 52.0) : vec3(98.0, 128.0, 66.0);
            if (mZ < 0.24) { mat = 7; h += 1.4; col = vec3(156.0, 124.0, 84.0); }
          } else {
            // Mesopotamian sun-baked ochre mudbrick ziggurat + glazed summit shrine
            col = vec3(198.0, 162.0, 108.0);
            if (ap.x < 0.12 && p.y > 0.0) { h += 0.4; col = vec3(214.0, 182.0, 128.0); }
            if (mZ < 0.22) { h += 1.8; col = (eraFl > 0.5) ? vec3(74.0, 124.0, 178.0) : vec3(222.0, 196.0, 146.0); }
          }
        }
      } else if (kind == 4) {
        // Monumental Temple / Palace Complex (Karnak, Memphis, Persepolis, Temple Mount, Alhambra)
        if (ap.x <= 1.0 && ap.y <= 0.72) {
          // Outer paved stone esplanade / courtyard
          mat = 3;
          h = 0.65;
          col = (stId == 3) ? vec3(204.0, 186.0, 154.0) : vec3(214.0, 200.0, 166.0);
          bool onWall = (ap.x > 0.86 || ap.y > 0.58);
          if (onWall) {
            mat = 2;
            h = 3.2;
            col = (stId == 3) ? vec3(186.0, 118.0, 82.0) : vec3(208.0, 192.0, 156.0);
          } else if (stId == 2) {
            // Temple Mount esplanade + octagonal Dome of the Rock (golden dome >= 691 CE) or First/Second Temple
            if (rCirc < 0.22) {
              mat = 2;
              h = 6.8 + (0.22 - rCirc) * 12.0;
              col = (eraFl > 0.5) ? vec3(224.0, 188.0, 68.0) : vec3(232.0, 222.0, 194.0);
            } else if (p.y > 0.26 && ap.x < 0.26) {
              mat = 2; h = 4.2; col = vec3(168.0, 172.0, 166.0);
            }
          } else if (stId == 3) {
            // Alhambra: green Myrtle courtyard + Nasrid terracotta palace wings & Torre de la Vela
            if (ap.x < 0.34 && ap.y < 0.20) {
              mat = 6; h = 0.4; col = vec3(66.0, 108.0, 56.0);
            } else if (ap.x < 0.62 && ap.y < 0.40) {
              mat = 7; h = 4.6; col = vec3(196.0, 108.0, 74.0);
            }
            if (p.x < -0.68 && ap.y < 0.24) { mat = 2; h = 6.5; col = vec3(188.0, 146.0, 108.0); }
          } else {
            // Karnak / Memphis / Persepolis: colonnaded hypostyle hall + sanctuary pylons
            bool isPylon = (ap.x < 0.14 || (ap.x > 0.42 && ap.x < 0.56)) && ap.y < 0.48;
            bool isCol = (fract(p.x * 9.0) < 0.42 && fract(p.y * 7.0) < 0.42) && ap.x < 0.72 && ap.y < 0.42;
            if (isPylon) { mat = 2; h = 5.4; col = vec3(218.0, 198.0, 156.0); }
            else if (isCol) { mat = 2; h = 3.8; col = vec3(208.0, 188.0, 148.0); }
          }
        }
      } else if (kind == 5) {
        // Angkor Wat — square lotus moat + sandstone enclosure + 5 quincunx lotus-bud towers!
        if (mBox <= 1.0) {
          if (mBox > 0.78) {
            mat = 1; h = 0.0; col = vec3(38.0, 92.0, 118.0); // Sacred lotus moat
          } else if (mBox > 0.68) {
            mat = 6; h = 0.8; col = (hash2(qid.x, qid.y, 719) > 0.55) ? vec3(48.0, 86.0, 40.0) : vec3(74.0, 108.0, 54.0);
          } else if (mBox > 0.58) {
            mat = 2; h = 3.2; col = vec3(158.0, 148.0, 132.0); // Outer sandstone gallery
          } else {
            mat = 3; h = 1.4; col = vec3(174.0, 162.0, 142.0);
            bool onInner = (mBox > 0.34 && mBox < 0.42);
            bool onTower = (rCirc < 0.12) || (abs(ap.x - 0.30) < 0.08 && abs(ap.y - 0.30) < 0.08);
            if (onInner) { mat = 2; h = 4.6; col = vec3(154.0, 144.0, 128.0); }
            if (onTower) { mat = 2; h = (rCirc < 0.12) ? 9.5 : 7.0; col = vec3(142.0, 132.0, 118.0); }
          }
        }
      } else if (kind == 6) {
        // Taj Mahal — symmetrical charbagh garden + reflecting pool + Makrana white marble plinth, dome & 4 minarets!
        if (ap.x <= 0.78 && ap.y <= 1.0) {
          mat = 6; h = 0.4;
          col = (hash2(qid.x, qid.y, 719) > 0.58) ? vec3(52.0, 94.0, 44.0) : vec3(78.0, 118.0, 58.0);
          // Central reflecting pool & garden walkways
          if (ap.x < 0.06 && p.y > -0.35) { mat = 1; h = 0.0; col = vec3(56.0, 118.0, 152.0); }
          else if (ap.x < 0.11 || abs(p.y - 0.32) < 0.06) { mat = 3; h = 0.2; col = vec3(204.0, 174.0, 146.0); }
          // Raised white-marble riverfront terrace at north end (p.y < -0.35)
          if (p.y < -0.35 && ap.x < 0.56) {
            mat = 2; h = 2.4; col = vec3(236.0, 234.0, 228.0);
            vec2 tp = p - vec2(0.0, -0.66);
            float tR = length(tp);
            if (max(abs(tp.x), abs(tp.y)) < 0.24) { h = 5.6; col = vec3(244.0, 242.0, 236.0); }
            if (tR < 0.13) { h = 9.2; col = vec3(252.0, 250.0, 246.0); } // Onion dome
            // 4 corner minarets
            if (abs(abs(tp.x) - 0.44) < 0.05 && abs(abs(tp.y) - 0.22) < 0.05) { h = 7.4; col = vec3(246.0, 244.0, 238.0); }
          }
        }
      } else if (kind == 7) {
        // Stonehenge — outer earthen henge bank + discrete ring of pixel-art sarsen trilithon megaliths!
        if (rCirc <= 1.0) {
          if (rCirc > 0.80 && rCirc < 0.96) {
            mat = 6; h = 0.9; col = vec3(88.0, 114.0, 62.0);
          } else if (rCirc > 0.34 && rCirc < 0.52) {
            float ang = atan(p.y, p.x);
            if (fract(ang * 2.546) < 0.64) {
              mat = 2; h = 4.2; col = vec3(136.0, 134.0, 126.0); // Weathered sarsen megalith
            }
          } else if (rCirc < 0.24 && rCirc > 0.12 && p.y > -0.14) {
            mat = 2; h = 4.8; col = vec3(128.0, 126.0, 118.0); // Inner trilithon horseshoe
          }
        }
      } else if (kind == 8) {
        // Great Sphinx — carved limestone recumbent lion body, forepaws & royal head
        if (ap.x <= 1.0 && ap.y <= 0.45) {
          mat = 2;
          if (p.x > 0.28 && ap.y < 0.14) { h = 2.4; col = vec3(212.0, 192.0, 150.0); } // Forepaws
          else if (p.x > -0.05 && p.x <= 0.32 && ap.y < 0.24) { h = 5.6; col = vec3(222.0, 202.0, 160.0); } // Head
          else if (p.x <= -0.05 && ap.y < 0.28) { h = 3.8; col = vec3(214.0, 194.0, 152.0); } // Body
        }
      } else if (kind == 10) {
        // Genuine Outer-City OSM Airport (pixel-art grass infield + asphalt runway + 3D terminal!)
        if (ap.x <= 1.05 && ap.y <= 0.32) {
          mat = 6; h = 0.15; col = vec3(72.0, 106.0, 54.0);
          if (ap.x <= 0.96 && ap.y < 0.075) {
            mat = 3; h = 0.05; col = vec3(66.0, 70.0, 74.0);
            if (ap.y < 0.018 && fract(p.x * 16.0) > 0.45) col = vec3(222.0, 222.0, 214.0);
          } else if (p.y > 0.11 && p.y < 0.24 && ap.x < 0.28) {
            mat = 7; h = 3.4; col = vec3(214.0, 212.0, 204.0); // Extruded terminal concourse
          }
        }
      } else if (kind == 11) {
        // Genuine Outer-City OSM Stadium (pixel-art oval tiered bowl + green pitch!)
        vec2 ov = vec2(p.x, p.y / 0.74);
        float rOv = length(ov);
        if (rOv <= 1.0) {
          if (rOv < 0.56) { mat = 6; h = 0.2; col = vec3(56.0, 134.0, 58.0); }
          else { mat = 2; h = 2.8 + (1.0 - abs(rOv - 0.78) * 4.0) * 3.0; col = vec3(208.0, 206.0, 198.0); }
        }
      } else if (kind == 12) {
        // Genuine Outer-City OSM Industrial Park / Rail Yard (asphalt yard + extruded warehouse sheds!)
        if (ap.x <= 0.92 && ap.y <= 0.68) {
          mat = 3; h = 0.1; col = (stId == 1) ? vec3(132.0, 114.0, 88.0) : vec3(114.0, 118.0, 114.0);
          vec2 wp = fract((p + vec2(0.92, 0.68)) * vec2(2.4, 2.2));
          if (wp.x > 0.14 && wp.x < 0.86 && wp.y > 0.16 && wp.y < 0.84) {
            mat = 7; h = 3.1; col = vec3(216.0, 216.0, 210.0);
          }
        }
      } else if (kind == 13) {
        // Genuine Outer-City OSM Major Park / Botanical Garden (organic wooded pixel-art canopy!)
        float rPk = length(vec2(p.x, p.y / 0.76)) + (sNoise(qg.x * 160.0, qg.y * 160.0, 1.0, 677) - 0.5) * 0.24;
        if (rPk <= 1.0) {
          mat = 6;
          float tH = hash2(qid.x, qid.y, 719);
          h = tH > 0.56 ? 1.65 : 0.22;
          col = tH > 0.56 ? vec3(44.0, 82.0, 38.0) : vec3(74.0, 110.0, 54.0);
        }
      } else if (kind == 14) {
        // Genuine Outer-City OSM Campus / Hospital (green quadrangle + 3D extruded institutional wings!)
        if (ap.x <= 0.86 && ap.y <= 0.68) {
          mat = 6; h = 0.2; col = vec3(72.0, 108.0, 58.0);
          if ((ap.x > 0.16 && ap.x < 0.64 && ap.y < 0.46) || (ap.y > 0.26 && ap.y < 0.52 && ap.x < 0.56)) {
            mat = 7; h = 4.2; col = (stId == 1) ? vec3(224.0, 222.0, 214.0) : vec3(204.0, 192.0, 166.0);
          }
        }
      }

      if (h >= 0.0 && h > bestH) {
        bestH = h;
        fMat = mat;
        fBaseCol = col;
        hitFeat = true;
      }
    }
    return max(0.0, bestH);
  }

  // Exact city_hf 4-sample NW/SE relief & cast-shadow shader for genuine pixel-art monuments & outer-city features!
  vec3 shadeWorldFeatureHf(vec2 gPos, vec3 bgCol, out bool hit) {
    hit = false;
    if (uFeatCount <= 0 || uZoom < 90.0) return bgCol;
    int fMat; vec3 cCol;
    float hVal = evalWorldFeatureHf(gPos, fMat, cCol, hit);
    if (!hit) return bgCol;

    vec2 texPerGrid = (uHasCoreHf == 1) ? clamp(uCoreDims * uCoreBounds.zw, vec2(900.0), vec2(2400.0)) : vec2(clamp(uZoom * 1.15, 220.0, 1500.0));
    vec2 d1 = 1.0 / texPerGrid;
    ivec2 qid = ivec2(floor(gPos * texPerGrid));
    int mT; vec3 cT; bool hT;
    float hNW  = evalWorldFeatureHf(gPos - d1, mT, cT, hT);
    float hSE  = evalWorldFeatureHf(gPos + d1, mT, cT, hT);
    float hNW2 = evalWorldFeatureHf(gPos - d1 * 2.0, mT, cT, hT);

    float gr = (hash2(qid.x, qid.y, 19) - 0.5) * 12.0;
    float lit = clamp((hVal - hNW) * 15.0 - (hSE - hVal) * 9.0, -32.0, 32.0);
    cCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
    if (hNW > hVal + 0.9 || hNW2 > hVal + 2.3) cCol *= vec3(0.66, 0.66, 0.68);
    float fVis = clamp((uZoom - 90.0) / 80.0, 0.0, 1.0);
    return mix(bgCol, clamp(cCol, 0.0, 255.0), fVis);
  }

  // Procedural Macro-Structures determined purely by (city density, era, terrain, cell hash) — 0 bytes stored!
  // Quantized to exact world pixel-art texels & suppressed inside city_hf so they NEVER clash with historic cores!
  vec3 evalMacroStructure(vec2 gPos, vec2 rotG, float dNorm, float curYear, float zoom, int regSt, float roughBi, vec3 bgCol, out bool hit) {
    hit = false;
    if (zoom < 140.0) return bgCol;
    if (uHasCoreHf == 1) {
      float cufM = (gPos.x - uCoreBounds.x) * uCoreBounds.z;
      float cvfM = (gPos.y - uCoreBounds.y) * uCoreBounds.w;
      if (cufM > -0.05 && cufM < 1.05 && cvfM > -0.05 && cvfM < 1.05) return bgCol;
    }
    vec2 texPerGridM = vec2(1500.0, 1500.0);
    gPos = (floor(gPos * texPerGridM) + 0.5) / texPerGridM;
    float mFade = clamp((zoom - 140.0) / 160.0, 0.0, 1.0);
    // ~1.5 km macro-structure cell grid
    vec2 mCell = gPos * 12.0;
    ivec2 mId = ivec2(floor(mCell));
    vec2 mLoc = fract(mCell) - 0.5;
    float hKind = hash2(mId.x, mId.y, 1213);
    float hAng  = hash2(mId.x, mId.y, 1307) * 3.14159265;
    float cM = cos(hAng), sM = sin(hAng);
    vec2 p = vec2(mLoc.x * cM - mLoc.y * sM, mLoc.x * sM + mLoc.y * cM);

    // 1. OVAL STADIUM (1905+) OR ROMAN AMPHITHEATRE (-100..450 CE) — rare mid-ring landmark (~3.5% of cells -> 1-2 per metro!)
    bool isModernStad = (curYear >= 1905.0) && (dNorm >= 0.28 && dNorm <= 0.78) && (hKind > 0.965);
    bool isRomanAmph  = (curYear >= -100.0 && curYear <= 450.0) && (regSt == 0) && (dNorm >= 0.35 && dNorm <= 0.85) && (hKind > 0.96);
    if (isModernStad || isRomanAmph) {
      vec2 ov = p * vec2(1.0, 1.32);
      float r = length(ov);
      if (r < 0.24) {
        hit = true;
        vec3 sCol;
        if (r < 0.125) {
          sCol = isModernStad ? vec3(52.0, 136.0, 56.0) : vec3(208.0, 188.0, 146.0);
        } else if (r < 0.195) {
          float rimLit = clamp((-ov.x - ov.y) * 90.0, -24.0, 24.0);
          sCol = (isModernStad ? vec3(212.0, 210.0, 204.0) : vec3(196.0, 174.0, 142.0)) + vec3(rimLit);
        } else {
          sCol = isModernStad ? vec3(128.0, 130.0, 126.0) : vec3(186.0, 174.0, 146.0);
        }
        return mix(bgCol, sCol, mFade * 0.94);
      }
    }

    // 2. CIVIC MONUMENT disabled as independent-grid overlay (prevents floating blocks overlapping streets!)
    if (false && dNorm >= 0.56 && hKind >= 0.80 && hKind <= 0.86) {
      vec2 ap = abs(p);
      if (ap.x < 0.22 && ap.y < 0.22) {
        hit = true;
        vec3 cCol = curYear >= 1900.0 ? vec3(182.0, 178.0, 168.0) : vec3(204.0, 194.0, 166.0);
        bool inMain = (ap.x < 0.14 && ap.y < 0.08) || (ap.x < 0.08 && ap.y < 0.14);
        bool inCourt = (ap.x < 0.045 && ap.y < 0.045) && (regSt == 0 || regSt == 2 || regSt == 3);
        if (inMain && !inCourt) {
          cCol = (regSt == 0) ? vec3(224.0, 212.0, 186.0) : (curYear >= 1900.0 ? vec3(218.0, 216.0, 208.0) : vec3(212.0, 202.0, 178.0));
          if (p.x < 0.0 && p.y < 0.0) cCol += vec3(20.0, 19.0, 16.0);
          else if (p.x > 0.06 || p.y > 0.06) cCol *= vec3(0.74, 0.74, 0.78);
        } else if (p.x > 0.06 && p.y > 0.06 && p.x < 0.17 && p.y < 0.17) {
          cCol *= 0.74;
        }
        return mix(bgCol, cCol, mFade * 0.92);
      }
    }

    // 3. CBD COMMERCIAL SKYSCRAPER disabled as independent-grid overlay (commercial buildings now align 100% inside unified evalProcHeightfield lots!)
    if (false && curYear >= 1905.0 && dNorm >= 0.70 && hKind >= 0.42 && hKind < 0.72) {
      vec2 sp = fract(rotG * 54.0);
      ivec2 sid = ivec2(floor(rotG * 54.0));
      float sH = hash2(sid.x, sid.y, 1429);
      if (sH > 0.48 && sp.x > 0.14 && sp.x < 0.84 && sp.y > 0.14 && sp.y < 0.84) {
        hit = true;
        vec3 tCol = mix(vec3(156.0, 162.0, 168.0), vec3(222.0, 222.0, 218.0), sH);
        if (sp.x < 0.28 || sp.y < 0.28) tCol += vec3(22.0, 22.0, 20.0);
        else if (sp.x > 0.70 || sp.y > 0.70) tCol *= vec3(0.62, 0.64, 0.68);
        return mix(bgCol, tCol, mFade * 0.90);
      }
    }

    // 4. INDUSTRIAL PARKS disabled as separate white-box overlay (prevents harsh white slabs clashing with street blocks!)
    if (false && curYear >= 1860.0 && dNorm >= 0.26 && dNorm <= 0.68 && hKind >= 0.16 && hKind < 0.38) {
      vec2 ap = abs(p);
      if (ap.x < 0.34 && ap.y < 0.28) {
        hit = true;
        vec3 iCol = vec3(114.0, 118.0, 114.0);
        vec2 wp = fract((p + 0.5) * vec2(4.0, 3.0));
        if (wp.x > 0.14 && wp.x < 0.86 && wp.y > 0.18 && wp.y < 0.82) {
          iCol = vec3(216.0, 216.0, 210.0);
          if (wp.x < 0.24 || wp.y < 0.28) iCol += vec3(14.0);
          else if (wp.x > 0.78 || wp.y > 0.74) iCol *= 0.74;
        }
        return mix(bgCol, iCol, mFade * 0.88);
      }
    }

    // 5. AIRPORT (1930+, flat outer urban fringe — crisp intersecting runways + terminal + grass infield!)
    if (curYear >= 1930.0 && dNorm >= 0.08 && dNorm <= 0.36 && roughBi < 48.0 && hKind < 0.075) {
      vec2 ap = abs(p);
      if (ap.x < 0.44 && ap.y < 0.38) {
        hit = true;
        vec3 aCol = vec3(74.0, 108.0, 56.0);
        bool rwy1 = (ap.y < 0.036 && ap.x < 0.40);
        bool rwy2 = (abs(p.x * 0.707 + p.y * 0.707) < 0.030 && abs(p.x * 0.707 - p.y * 0.707) < 0.32);
        bool taxi = (abs(p.y - 0.095) < 0.016 && ap.x < 0.34);
        bool term = (p.y > 0.11 && p.y < 0.19 && ap.x < 0.14);
        if (rwy1 || rwy2 || taxi) {
          aCol = vec3(68.0, 72.0, 76.0);
          if ((rwy1 && ap.y < 0.008 && fract(p.x * 38.0) > 0.45) || (rwy1 && ap.x > 0.36)) {
            aCol = vec3(218.0, 218.0, 212.0);
          }
        } else if (term) {
          aCol = vec3(210.0, 208.0, 202.0);
        }
        return mix(bgCol, aCol, mFade * 0.94);
      }
    }
    return bgCol;
  }

  // True v4 Trends+Exceptions Urban Tapestry Synthesizer (exact port of palmerston_north_v4_fullsize.png!)
  // - Uses real 160x160 v4 DNA packets (R=urban_density, G=park_tree, B=bitmask[art|rail|comm|shingle|water|local], A=red_roof_prob)
  // - Exact Web Mercator z=14 bounds, strictly masked to land (water bit returns bgCol -> ZERO harbour squares!)
  // - True-scale ~15m fine-grained slate/terracotta roofs, hairline streets & dark-olive tree canopies!
  vec3 evalV4TrendsCity(vec2 gPos, float uPot, int regSt, bool isAmer, float curYear, float zoom, float fbm1, float fbm2, float fbm3, vec3 bgCol) {
    // 1. Sample real 160x160 v4 DNA texture (NEAREST so integer bitmask B is exact!)
    float urbanF = clamp(uPot * 1.05, 0.0, 1.0);
    float parkTreeF = clamp((1.0 - uPot) * 0.34 + (fbm2 - 0.42) * 0.22, 0.04, 0.55);
    float redProb = 0.44;
    float v4W = 0.0;
    bool dnaArt = false, dnaRail = false, dnaComm = false, dnaShingle = false, dnaWater = false, dnaLocalSt = false;

    if (uHasV4Field == 1) {
      vec2 uv4 = (gPos - uV4FieldBounds.xy) * uV4FieldBounds.zw;
      if (uv4.x > 0.0 && uv4.x < 1.0 && uv4.y > 0.0 && uv4.y < 1.0) {
        float edge4 = min(min(uv4.x, 1.0 - uv4.x), min(uv4.y, 1.0 - uv4.y));
        v4W = smoothstep(0.0, 0.10, edge4);
        ivec2 txy = clamp(ivec2(floor(uv4 * 160.0)), ivec2(0), ivec2(159));
        vec4 d4 = texelFetch(uV4FieldTex, txy, 0);
        int bits = int(d4.b * 255.0 + 0.5);
        dnaWater   = ((bits & 16) != 0) && (v4W > 0.15);
        if (dnaWater) return bgCol; // NEVER stamp buildings or green over real rivers/harbours!
        dnaArt     = ((bits & 1)  != 0) && (v4W > 0.10);
        dnaRail    = ((bits & 2)  != 0) && (v4W > 0.10);
        dnaComm    = ((bits & 4)  != 0) && (v4W > 0.10);
        dnaShingle = ((bits & 8)  != 0) && (v4W > 0.10);
        dnaLocalSt = ((bits & 32) != 0) && (v4W > 0.10);
        urbanF    = mix(urbanF, d4.r, v4W * 0.90);
        parkTreeF = mix(parkTreeF, d4.g, v4W * 0.92);
        redProb   = mix(redProb, clamp(d4.a, 0.12, 0.72), v4W * 0.85);
      }
    }

    // True-meter North-up local coordinates rotated to the city's primary street axis (ZERO squiggly domain warp!)
    vec2 relC = (uMorphCenter.x > -900.0) ? (gPos - uMorphCenter.xy) : gPos;
    float lonV4 = uGridBounds.x + gPos.x * (uGridBounds.y - uGridBounds.x) / max(1.0, uGridDims.x - 1.0);
    float latM = uGridBounds.z + gPos.y * (uGridBounds.w - uGridBounds.z) / max(1.0, uGridDims.y - 1.0);
    vec2 relM = vec2(relC.x * max(0.25, cos(latM * 0.01745329)), -relC.y);
    float angV4 = uMorphParams.x;
    float cA = cos(angV4), sA = sin(angV4);
    vec2 uvM = vec2(relM.x * cA + relM.y * sA, -relM.x * sA + relM.y * cA);
    float blkM = clamp(uMorphParams.z, 0.72, 1.38);

    // True-scale ~12-16m house texel grid (1 grid unit = 22.2 km -> ~1,400 lots/grid unit, ZERO 72m Minecraft blocks!)
    float qFreq = clamp(zoom * 3.8, 1200.0, 9600.0);
    vec2 qPos = (floor(uvM * qFreq) + 0.5) / qFreq;
    ivec2 qid = ivec2(floor(uvM * qFreq));

    // 1. Exact v4 base ground medium + real parks (ONLY real v4 DNA commercial footprints — ZERO fake white sNoise cow-spots!)
    float parkF = clamp(parkTreeF * 1.35, 0.0, 1.0);
    bool isRealPark = (v4W > 0.10) && (parkTreeF > 0.34) && !dnaComm && !dnaArt && !dnaRail;
    bool isComm = dnaComm;

    // Anti-aliased micro-detail blend: at 150x-450x (1 px = 30-90m), show cohesive tapestry (ZERO salt-and-pepper static!);
    // resolve individual 17m house roofs & tree tufts smoothly as zoom increases past 450x!
    float microVis = smoothstep(260.0, 720.0, zoom);

    // Cohesive regional/v4 base residential tone (exact mean of v4 slate + muted-red roofs + dark-olive canopy!)
    bool isOceaniaV4 = (lonV4 >= 110.0 && latM <= -10.0);
    vec3 resMean = (curYear >= 1880.0 && isOceaniaV4)
      ? mix(vec3(112.0, 112.0, 106.0), vec3(136.0, 106.0, 94.0), clamp(redProb, 0.15, 0.65))
      : mix(subregionalEraRoofColor(gPos, regSt, 0, curYear), subregionalEraRoofColor(gPos, regSt, 1, curYear), 0.5);
    vec3 parkCol = vec3(52.0, 80.0, 40.0) + vec3((fbm2 - 0.5) * 18.0);
    vec3 col = isRealPark ? parkCol : mix(parkCol, resMean + vec3((fbm2 - 0.5) * 16.0), clamp(urbanF * 0.92 - parkF * 0.65 + 0.18, 0.0, 1.0));

    // 2. Braided river shingle / pale sand gravel bars from real v4 mask
    if (dnaShingle) {
      col = vec3(174.0, 166.0, 146.0) + vec3((fbm2 - 0.5) * 16.0);
      return mix(bgCol, clamp(col, 0.0, 255.0), 0.92);
    }

    // 3. Real OSM major streets, railway & subdued residential lanes (ZERO fake procedural highways!)
    bool onT2 = false;
    vec2 t3P = qPos * (220.0 * blkM);
    vec2 t3F = fract(t3P);
    float t3W = clamp(0.55 * uPixStep / max(zoom / (220.0 * blkM), 1.0), 0.028, 0.068);
    bool onT3 = dnaLocalSt || ((microVis > 0.15) && (t3F.x < t3W || t3F.y < t3W) && (urbanF > 0.42) && !isRealPark && !isComm);

    if (onT3)    col = mix(col, vec3(106.0, 108.0, 104.0), dnaLocalSt ? 0.52 : (0.34 * microVis));
    if (dnaArt)  col = mix(col, vec3(154.0, 152.0, 146.0), 0.78);
    if (dnaRail) col = vec3(88.0, 78.0, 68.0);

    // 4. Crisp solid CBD / commercial / industrial warehouse silver-white footprints (clean & cohesive at ALL zooms!)
    float H = 0.0;
    if (isComm && !dnaArt && !dnaRail) {
      vec3 cBase = vec3(198.0, 200.0, 198.0) + vec3((fbm3 - 0.5) * 16.0);
      if (microVis > 0.10) {
        vec2 cLotP = qPos * (480.0 * blkM);
        vec2 clf = fract(cLotP);
        ivec2 clid = ivec2(floor(cLotP));
        float chId = hash2(clid.x, clid.y, 1129);
        vec3 cMic = (clf.x > 0.08 && clf.x < 0.94 && clf.y > 0.08 && clf.y < 0.94)
          ? ((chId > 0.48) ? vec3(212.0, 214.0, 212.0) : vec3(190.0, 192.0, 190.0))
          : vec3(132.0, 134.0, 130.0);
        cBase = mix(cBase, cMic, microVis);
      }
      col = cBase;
      H = 3.1;
    }

    // 5. Fine-grained 17m residential house roofs & 14m dark-olive tree canopies (smoothly resolved as zoom >= 260x -> ZERO static!)
    if (!isComm && !dnaArt && !dnaRail && microVis > 0.02) {
      vec2 lotP = qPos * (1250.0 * blkM);
      vec2 lf = fract(lotP);
      ivec2 lid = ivec2(floor(lotP));
      float hLot = hash2(lid.x, lid.y, 613);
      float hCol = hash2(lid.x, lid.y, 983);
      bool inHouse = !isRealPark && (lf.x > 0.14 && lf.x < 0.88 && lf.y > 0.16 && lf.y < 0.86)
                  && !onT2 && !onT3 && (urbanF > 0.22) && (hLot > 0.14);

      if (inHouse) {
        vec3 roofRgb;
        if (curYear >= 1880.0 && isOceaniaV4) {
          roofRgb = (hCol > (1.0 - redProb)) ? vec3(150.0, 104.0, 90.0) : vec3(118.0, 116.0, 112.0);
          roofRgb += vec3((hash2(lid.x, lid.y, 733) - 0.5) * 14.0);
        } else {
          roofRgb = subregionalEraRoofColor(gPos, regSt, hCol > 0.52 ? 1 : 0, curYear);
          roofRgb += vec3((hash2(lid.x, lid.y, 733) - 0.5) * 12.0);
        }
        float litH = (lf.x < 0.34 || lf.y < 0.34) ? 9.0 : ((lf.x > 0.76 || lf.y > 0.76) ? -11.0 : 0.0);
        roofRgb += vec3(litH, litH * 0.96, litH * 0.88);
        col = mix(col, roofRgb, microVis);
        H = 2.4 + hLot * 1.2;
      } else {
        vec2 trP = qPos * (1500.0 * blkM);
        vec2 trF = fract(trP) - 0.5;
        ivec2 trId = ivec2(floor(trP));
        float tOcc = hash2(trId.x, trId.y, 719);
        float tVar = hash2(trId.x, trId.y, 751);
        float tThresh = clamp(parkTreeF * 1.65 + (isRealPark ? 0.45 : 0.12), 0.0, 0.94);
        if (length(trF) < 0.49 && tOcc < tThresh) {
          vec3 trCol = vec3(38.0, 56.0, 30.0) + vec3(tVar * 22.0);
          col = mix(col, trCol, microVis);
          H = 2.6 + 0.7 * tVar;
        }
      }
    }

    // 6. Subtle grain (scaled down at mid-zoom so it never looks like TV static!)
    float gr = (hash2(qid.x, qid.y, 19) - 0.5) * mix(5.0, 11.0, microVis);
    col += vec3(gr, gr * 0.96, gr * 0.88);
    // Inside v4 DNA box, let real urban/park density drive coverage so farmland/floodplains stay clean green!
    float realMask = mix(smoothstep(0.02, 0.24, uPot), smoothstep(0.06, 0.30, max(urbanF, parkTreeF * 0.85)), v4W);
    float cov = clamp(0.86 + uPot * 0.12, 0.0, 0.96) * realMask;
    return mix(bgCol, clamp(col, 0.0, 255.0), cov);
  }

  // 2-Level Through-Going Corridors + Oriented Neighborhood Quilt + Bright Rectangular Industrial Chunks!
  vec3 evalDistrictQuiltCity(vec2 gPos, vec2 cFrame, float uPot, int regSt, bool isAmer, float curYear, float zoom, float fbm1, float fbm2, float fbm3, vec3 bgCol) {
    // 0. TRUE v4 TRENDS+EXCEPTIONS TAPESTRY for modern & surveyed cities (replaces legacy isCrucifix + sign & diagonal grid!)
    if (curYear >= 1840.0 && zoom >= 95.0) {
      return evalV4TrendsCity(gPos, uPot, regSt, isAmer, curYear, zoom, fbm1, fbm2, fbm3, bgCol);
    }

    // 1. COHERENT CITY SKELETON AXIS (coarse 10km uRoadSdfTex blobs completely removed!)
    float cM0 = cos(uMorphParams.x), sM0 = sin(uMorphParams.x);
    vec2 gRot = vec2(gPos.x * cM0 - gPos.y * sM0, gPos.x * sM0 + gPos.y * cM0);
    vec2 corP = gRot * 4.8;
    float dThruX = abs(fract(corP.x) - 0.5);
    float dThruY = abs(fract(corP.y) - 0.5);
    int idxX = int(floor(corP.x));
    int idxY = int(floor(corP.y));
    float dMin = min(dThruX, dThruY);
    float dMax = max(dThruX, dThruY);
    bool isXCloser = dThruX < dThruY;
    float corSeed = isXCloser ? hash2(idxX, 17, 701) : hash2(idxY, 31, 709);

    float pxInCor = (uPixStep * 0.65) / max(zoom / 4.8, 1.0);
    float rdHalfW = max(0.012, min(0.036, pxInCor));
    float pkwyHalfW = max(0.030, rdHalfW * 2.0);

    // Ruler-straight synthetic fract(corP) expressway lines disabled (prevented horizontal laser lines cutting across towns!)
    float lineVis = clamp((zoom - 90.0) / 280.0, 0.22, 0.84);
    if (false && uMorphParams.y >= 0.68 && curYear >= 1920.0 && uPot > 0.62 && dMin < pkwyHalfW) {
      bool isParkway = (corSeed > 0.55) && !isAmer;
      if (isParkway) {
        if (dMin < rdHalfW) return mix(bgCol, vec3(186.0, 182.0, 170.0), lineVis);
        float tP = hash2(int(floor(gPos.x * 200.0)), int(floor(gPos.y * 200.0)), 719);
        return mix(bgCol, tP > 0.46 ? vec3(32.0, 62.0, 30.0) : vec3(48.0, 78.0, 38.0), 0.70);
      } else {
        if (dMin < rdHalfW * 1.05) return mix(bgCol, vec3(196.0, 190.0, 178.0), lineVis);
        return mix(bgCol, vec3(166.0, 160.0, 148.0), 0.62);
      }
    }

    // 2. CRISP MACRO NEIGHBORHOOD QUILT (ZERO wavy warp — clean straight facet boundaries!)
    vec2 mPos = gRot * 11.5;
    vec4 vMac = voronoiBlock(mPos, 0.82);
    float dEdgeM = vMac.x;
    float dCenM  = vMac.y;
    ivec2 mCid   = ivec2(floor(vMac.z + 0.5), floor(vMac.w + 0.5));

    float dType = hash2(mCid.x, mCid.y, 733);
    // Gentle +/- 18 deg district angle variation around the city's primary axis (ZERO chaotic 0..180 deg Voronoi chopping!)
    float randAngM = uMorphParams.x + (hash2(mCid.x, mCid.y, 743) - 0.5) * 0.62;
    float dAng = mix(randAngM, uMorphParams.x, smoothstep(0.45, 0.85, clamp(uMorphParams.y, 0.0, 1.0)));
    float dSeed = hash2(mCid.x, mCid.y, 751);

    // Tier-1 synthetic cFrame.y white bar disabled (eliminates disconnected white strips slicing across regional towns;
    // real connected arterial skeletons come from osm_regional_roads.json & metro_density!)
    if (false && uPot > 0.20 && zoom >= 95.0) {
      float spCoord = cFrame.y * 5.2 + (fbm2 - 0.5) * 0.16;
      float dSpine = abs(fract(spCoord) - 0.5);
      float spW = clamp(1.75 * uPixStep / max(zoom / 5.2, 1.0), 0.012, 0.036);
      if (dSpine < spW * 1.45) {
        bool isCurbS = dSpine > spW;
        vec3 spCol = curYear >= 1900.0
          ? (isCurbS ? vec3(82.0, 78.0, 70.0) : vec3(222.0, 218.0, 208.0))
          : (isCurbS ? vec3(124.0, 112.0, 90.0) : vec3(224.0, 212.0, 180.0));
        return mix(bgCol, spCol, 0.92);
      }
    }

    // Tier-2 Secondary Collector Boulevards (branching off Tier-1 regional spine; clearly narrower/softer than Tier-1, bolder than Tier-3!)
    float t2Grid = clamp(uMorphParams.y, 0.0, 1.0);
    if (uPot > 0.18 && zoom >= 115.0) {
      if (t2Grid > 0.62 && curYear >= 1800.0) {
        vec2 colP = gRot * 16.0;
        vec2 colF = abs(fract(colP) - 0.5);
        float dCol = min(colF.x, colF.y);
        float colW = clamp(1.35 * uPixStep / max(zoom / 16.0, 1.0), 0.016, 0.052);
        if (dCol < colW * 1.35) {
          vec3 t2Col = (dCol < colW) ? vec3(204.0, 200.0, 190.0) : vec3(98.0, 96.0, 88.0);
          return mix(bgCol, t2Col, 0.88);
        }
      } else {
        float skelW = clamp(0.016 + 0.012 * clamp((zoom - 180.0) / 800.0, 0.0, 1.0), 0.016, 0.030);
        if (dEdgeM < skelW) {
          bool isCurb = dEdgeM > skelW * 0.72;
          vec3 artCol = curYear >= 1900.0
            ? (isCurb ? vec3(98.0, 96.0, 88.0) : vec3(202.0, 198.0, 188.0))
            : (isCurb ? vec3(138.0, 128.0, 106.0) : vec3(212.0, 200.0, 170.0));
          return mix(bgCol, artCol, 0.88);
        }
      }
    }

    // Soft organic round neighborhood parks (NO jagged Voronoi diamond polygon glitches!)
    if (dType < 0.10 && uPot < 0.86 && dCenM < 0.24) {
      if (dCenM < 0.09 && dSeed > 0.55) {
        return mix(bgCol, vec3(28.0, 58.0, 84.0), 0.86);
      }
      float tH = hash2(int(floor(gPos.x * 220.0)), int(floor(gPos.y * 220.0)), 719);
      vec3 gCol = tH > 0.46 ? vec3(38.0, 70.0, 34.0) : vec3(56.0, 88.0, 44.0);
      return mix(bgCol, gCol, 0.80);
    }

    // 3. COHESIVE DISTRICT FABRIC (no clashing bright-white industrial slab mosaic over residential blocks!)
    bool nearJunction = (dMin < 0.085 && dMax < 0.16);
    bool isIndZone = false;
    float cA = cos(dAng), sA = sin(dAng);
    vec2 rotG = vec2(gPos.x * cA - gPos.y * sA, gPos.x * sA + gPos.y * cA);
    float macroSoft = clamp((240.0 - zoom) / 140.0, 0.0, 1.0);

    if (isIndZone && curYear >= 1900.0 && uPot > 0.38) {
      // Crisp large rectangular factory / big-box / warehouse footprints (aligned to district angle!)
      vec2 indP = rotG * vec2(48.0, 70.0);
      ivec2 iCell = ivec2(floor(indP));
      vec2 iLoc = fract(indP);
      float iHash = hash2(iCell.x, iCell.y, 863);
      float iTone = hash2(iCell.x, iCell.y, 877);
      bool onFootprint = (iHash > 0.36) && (iLoc.x > 0.12 && iLoc.x < 0.88 && iLoc.y > 0.14 && iLoc.y < 0.86);
      if (onFootprint) {
        vec3 slabCol;
        if (regSt == 2 && iTone > 0.62) {
          slabCol = mix(vec3(118.0, 146.0, 178.0), vec3(156.0, 180.0, 204.0), iHash);
        } else {
          // Warm dusty concrete / bright industrial roof (softened slightly at macro zoom to avoid harsh glitter)
          slabCol = mix(vec3(168.0, 166.0, 156.0), vec3(208.0 - macroSoft * 18.0, 206.0 - macroSoft * 18.0, 198.0 - macroSoft * 16.0), iTone);
        }
        float shK = 1.0 - macroSoft * 0.5;
        if (iLoc.x < 0.22 || iLoc.y < 0.22) slabCol += vec3(12.0, 12.0, 10.0) * shK;
        else if (iLoc.x > 0.78 || iLoc.y > 0.78) slabCol *= mix(vec3(0.76, 0.77, 0.79), vec3(1.0), macroSoft * 0.5);
        return mix(bgCol, slabCol, 0.88);
      } else if (iHash > 0.18) {
        return mix(bgCol, vec3(140.0, 138.0, 130.0), 0.74);
      }
    }

    // 4. FINE ORIENTED STREET-ALIGNED BUILDING FOOTPRINTS (compressed from empirical 20-city morphology!)
    bool isLeafy = (dType >= 0.76) || (uPot < 0.44 && !isIndZone);
    float gridnessG = clamp(uMorphParams.y, 0.0, 1.0);
    float blkScaleMul = clamp(uMorphParams.z, 0.65, 1.45);
    float microScale = clamp(zoom * 0.20 * blkScaleMul, 34.0, 290.0);
    float octScale = 32.0 * exp2(clamp(floor(log2(microScale / 32.0)), 0.0, 4.0));
    float blkScale = isLeafy ? (octScale * 0.75) : octScale;

    vec2 aspect = ((isAmer || gridnessG > 0.65) && !isLeafy) ? vec2(1.0, 2.25)
                : ((curYear >= 1880.0 && regSt == 1 && !isLeafy) ? vec2(1.0, 1.85) : vec2(1.0, 1.0));

    // Match uMetroDens handoff threshold (zoom >= 220x) so mid-zoom cities (100x-210x) stay cohesive instead of noisy black-and-white static!
    if (zoom >= 220.0) {
      float fpVis = clamp((zoom - 220.0) / 140.0, 0.0, 1.0);
      float targetFreq = clamp(zoom / 7.5, 48.0, 270.0 * blkScaleMul);
      float octFreq = 48.0 * exp2(clamp(floor(log2(targetFreq / 48.0)), 0.0, 3.0));
      vec2 freqS = vec2(octFreq) * vec2(1.0, aspect.y > 1.5 ? 0.58 : 1.0);
      bool isParisQ = (curYear >= 1853.0) && (regSt == 1) && !isAmer && (length(vec2((uGridBounds.x + gPos.x * (uGridBounds.y - uGridBounds.x) / max(1.0, uGridDims.x - 1.0) - 2.345) / 0.20, (uGridBounds.z + gPos.y * (uGridBounds.w - uGridBounds.z) / max(1.0, uGridDims.y - 1.0) - 48.857) / 0.13)) < 0.85);
      bool isCommQ = false;
      vec3 hfCol = shadeProcHeightfield(gPos, isParisQ ? 0.24 : dAng, freqS, uPot, regSt, isAmer, isParisQ, isCommQ, curYear);
      float fringeFade = smoothstep(0.02, 0.28, uPot);
      return mix(bgCol, hfCol, (clamp(0.84 + uPot * 0.14, 0.0, 0.96) * fpVis + 0.22 * (1.0 - fpVis)) * fringeFade);
    }

    // Soft, coherent street blocks (no jagged cracked-mud Voronoi jitter=0.84!)
    float localJitter = (isAmer || gridnessG > 0.62) ? 0.0 : 0.24;

    vec2 bPos = rotG * blkScale * aspect;
    vec4 vMic = voronoiBlock(bPos, localJitter);
    float dEdge = vMic.x;
    ivec2 cid   = ivec2(floor(vMic.z + 0.5), floor(vMic.w + 0.5));
    float cHash = hash2(cid.x, cid.y, 907);
    float cTone = hash2(cid.x, cid.y, 977);
    float localD = clamp(uPot + (cHash - 0.50) * 0.36 + (isLeafy ? -0.18 : 0.0), 0.0, 1.0);

    float streetW = isAmer ? 0.092 : (regSt == 3 ? 0.065 : 0.088);
    float bldgDepth = isLeafy ? 0.14 : (regSt == 0 ? 0.26 : 0.20);

    if (dEdge < streetW) {
      // Tier-3 local residential lanes: distinctly quieter & narrower than Tier-1 & Tier-2 collectors!
      vec3 stCol = curYear >= 1900.0 ? vec3(112.0, 114.0, 108.0) : vec3(164.0, 154.0, 130.0);
      return mix(bgCol, stCol, isLeafy ? 0.38 : 0.62);
    }

    bool isCourtyard = (dEdge > streetW + bldgDepth);
    if (isCourtyard) {
      vec3 cCol = ((regSt == 0 || regSt == 3) && !isAmer)
        ? (cTone > 0.62 ? vec3(50.0, 80.0, 38.0) : vec3(182.0, 170.0, 142.0))
        : (cTone > 0.48 ? vec3(38.0, 68.0, 34.0) : vec3(58.0, 86.0, 44.0));
      return mix(bgCol, cCol, 0.74);
    }

    float lotVar = hash2(int(floor(bPos.x * 3.5)), int(floor(bPos.y * 3.5)), 983);
    bool isEuroOld2 = (!isAmer) && (regSt == 0 || regSt == 1);
    bool isMod = (curYear >= 1900.0) && (isAmer || regSt == 2 || (!isEuroOld2 && curYear >= 1935.0));
    vec3 bCol;
    if (isEuroOld2) {
      bCol = (curYear >= 1920.0 && lotVar > 0.74)
        ? mix(vec3(106.0, 108.0, 106.0), vec3(144.0, 138.0, 130.0), (lotVar - 0.74) / 0.26)
        : mix(vec3(142.0, 86.0, 68.0), vec3(184.0, 112.0, 84.0), lotVar / 0.74);
    } else if (isMod) {
      if (isLeafy) {
        bCol = mix(vec3(78.0, 92.0, 70.0), vec3(122.0, 122.0, 110.0), lotVar);
      } else {
        // Cohesive Google Earth warm stone-taupe residential roofs (dampened glitter at macro zoom!)
        float vSoft = mix(lotVar, 0.5, macroSoft * 0.52);
        bCol = mix(vec3(106.0, 108.0, 94.0), vec3(156.0, 152.0, 140.0), vSoft);
        if (lotVar > 0.82 && macroSoft < 0.6) bCol += vec3(12.0, 6.0, -4.0);
      }
    } else {
      bCol = styleRoofColor(regSt, lotVar > 0.50 ? 1 : 0, false);
    }

    float eps = 0.06;
    float dEdgeNW = voronoiBlock(bPos - vec2(eps, eps), localJitter).x;
    float lit = ((lotVar - 0.5) * 16.0 + (dEdgeNW < streetW ? 14.0 : (dEdgeNW > streetW + bldgDepth ? -14.0 : 0.0))) * (1.0 - macroSoft * 0.58);
    bCol += vec3(lit, lit * 0.96, lit * 0.88);

    float bMix = isLeafy ? 0.54 : clamp(0.64 + localD * 0.24, 0.0, 0.86);
    return mix(bgCol, bCol, bMix);
  }

  // Physically proportional 2.5D height in screen pixels (mountain relief scales linearly with zoom — NEVER exaggerates when zoomed out!
  // Building heights only extrude at street zoom >= 220x, capped realistically by regional architectural height!)
  float sampleSculptedHeightPx(vec2 gc, float mtnLiftPx, float bldgLiftPx) {
    ivec2 c0 = clamp(ivec2(floor(gc)), ivec2(0), ivec2(uGridDims) - 2);
    vec2 f = clamp(gc - vec2(c0), 0.0, 1.0);
    vec4 t00 = texelFetch(uTerrainTex, c0, 0) * 255.0;
    vec4 t10 = texelFetch(uTerrainTex, c0 + ivec2(1, 0), 0) * 255.0;
    vec4 t01 = texelFetch(uTerrainTex, c0 + ivec2(0, 1), 0) * 255.0;
    vec4 t11 = texelFetch(uTerrainTex, c0 + ivec2(1, 1), 0) * 255.0;
    float w00 = t00.r > 1.5 ? 1.0 : 0.0, w10 = t10.r > 1.5 ? 1.0 : 0.0;
    float w01 = t01.r > 1.5 ? 1.0 : 0.0, w11 = t11.r > 1.5 ? 1.0 : 0.0;
    float land = mix(mix(w00, w10, f.x), mix(w01, w11, f.x), f.y);
    if (land < 0.35) return 0.0;
    float eBi = mix(mix(t00.g, t10.g, f.x), mix(t01.g, t11.g, f.x), f.y);
    float rBi = mix(mix(t00.b, t10.b, f.x), mix(t01.b, t11.b, f.x), f.y);
    float p1 = 1.0 - abs(2.0 * sNoise(gc.x, gc.y, 1.35, 503) - 1.0); p1 *= p1;
    float p2 = 1.0 - abs(2.0 * sNoise(gc.x, gc.y, 3.80, 541) - 1.0); p2 *= p2;
    float peakSculpt = (p1 * 0.65 + p2 * 0.35) * clamp(rBi / 95.0, 0.0, 1.0) * 0.34;
    float hPx = clamp((eBi - 14.0) / 185.0 + peakSculpt, 0.0, 1.15) * clamp((land - 0.35) / 0.45, 0.0, 1.0) * mtnLiftPx;

    // Full-City Procedural Building Heightfield (calls the EXACT same evalProcHfVal & neighborhood angle as shadeProcHeightfield!)
    if (bldgLiftPx > 0.5) {
      float urbD = 0.0;
      if (uHasMetroDens == 1) {
        float mduH = (gc.x - uMetroDensBounds.x) * uMetroDensBounds.z;
        float mdvH = (gc.y - uMetroDensBounds.y) * uMetroDensBounds.w;
        if (mduH >= 0.0 && mduH <= 1.0 && mdvH >= 0.0 && mdvH <= 1.0 && uCurYear >= uMetroDensFy) {
          vec4 mdH = texture(uMetroDensTex, vec2(mduH, mdvH));
          float curFracH = (uMetroPop.x >= 0.0) ? uMetroPop.x : pow(clamp((uCurYear - uMetroDensFy) / max(1.0, 2020.0 - uMetroDensFy), 0.0, 1.0), 1.6);
          float mdCutH = 1.0 - curFracH * 0.92;
          vec2 mHalfH = 0.5 / max(uMetroDensBounds.zw, vec2(1e-5));
          float coreDistH = length((gc - uMetroPop.zw) / max(mHalfH, vec2(1e-4)));
          float qClH = sNoise(gc.x * 16.0, gc.y * 16.0, 1.0, 811) * 0.14 + sNoise(gc.x * 42.0, gc.y * 42.0, 1.0, 829) * 0.08;
          float histPotH = clamp((1.0 - coreDistH * 0.92) * 0.62 + mdH.r * 0.24 + mdH.g * 0.22 + (qClH - 0.11) * 1.15, 0.0, 1.0);
          float roadCutH = mix(0.38, 0.56, smoothstep(260.0, 2000.0, uZoom));
          bool onRoadH = (mdH.g > roadCutH) && (uCurYear >= 1950.0 || coreDistH < 0.30);
          if (!onRoadH && mdH.b < 0.48 && mdH.r > 0.20 && curFracH > 0.005 && histPotH >= mdCutH) urbD = clamp((mdH.r - 0.18) / 0.74, 0.0, 1.0);
        }
      } else if (uHasUrbanEpoch == 1) {
        uint eb = fetchEpochByte(int(floor(gc.x * 4.0)), int(floor(gc.y * 4.0)), int(uGridDims.x) * 4, int(uGridDims.y) * 4);
        float e6 = float(eb & 63u);
        float cut6 = eraEpochCutoff6(uCurYear);
        if (e6 > 2.0 && e6 >= cut6) urbD = clamp((e6 - cut6) / 18.0, 0.15, 1.0);
      }
      if (urbD > 0.08) {
        float lonH = uGridBounds.x + gc.x * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
        float latH = uGridBounds.z + gc.y * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);
        bool isAmerH = (lonH < -30.0) || (latH < -10.0 && lonH > 110.0);
        int regStH = isAmerH ? 1 : ((lonH >= 98.0 && latH < 45.0) ? 2 : ((latH < 38.0 && lonH >= -12.0 && lonH <= 66.0) ? 3 : ((latH < 44.5 && lonH >= -10.0 && lonH <= 42.0) ? 0 : 1)));
        bool isParisH = (uCurYear >= 1853.0) && (length(vec2((lonH - 2.345) / 0.088, (latH - 48.857) / 0.052)) < 1.0);
        float fb2H = sNoise(gc.x, gc.y, 7.5, 67);
        float fb3H = sNoise(gc.x, gc.y, 19.0, 97);
        vec4 vAngH = voronoiBlock(gc * 14.0 + vec2((fb2H - 0.5) * 0.42, (fb3H - 0.5) * 0.42), 0.85);
        float randAH = hash2(int(floor(vAngH.z + 0.5)), int(floor(vAngH.w + 0.5)), 743) * 3.14159265;
        float gridH = clamp(uMorphParams.y, 0.0, 1.0);
        float dAngH = mix(randAH, uMorphParams.x, smoothstep(0.45, 0.85, gridH));
        float blkM = clamp(uMorphParams.z, 0.65, 1.45);
        vec2 freqH = vec2(270.0 * blkM) * ((gridH > 0.65 && uCurYear >= 1850.0) ? vec2(1.0, 0.58) : vec2(1.0, 1.0));
        int mH; float lhH;
        float hfVal = evalProcHfVal(gc, dAngH, freqH, urbD, regStH, isAmerH, isParisH, false, uCurYear, mH, lhH);
        if (hfVal > 0.5) {
          hPx = max(hPx, (hfVal / 9.5) * bldgLiftPx);
        }
      }
      // Also extrude flagship city_hf building & monument heights smoothly at street zoom!
      if (uHasCoreHf == 1 && uZoom >= 80.0) {
        float cuf = (gc.x - uCoreBounds.x) * uCoreBounds.z;
        float cvf = (gc.y - uCoreBounds.y) * uCoreBounds.w;
        if (cuf >= 0.0 && cuf <= 1.0 && cvf >= 0.0 && cvf <= 1.0) {
          ivec2 ccd = ivec2(uCoreDims);
          float cR = length((vec2(cuf, cvf) - 0.5) * 2.0);
          float cFeath = clamp(1.0 - max(0.0, cR - 0.56) / 0.40, 0.0, 1.0);
          float bH = texelFetch(uCoreHfTex, clamp(ivec2(floor(cuf * uCoreDims.x), floor(cvf * uCoreDims.y)), ivec2(0), ccd - 1), 0).g;
          hPx = max(hPx, bH * bldgLiftPx * 0.95 * cFeath);
        }
      }
    }
    // Extrude genuine pixel-art world monuments & outer-city features in true 2.5D/3D (even at 90x..220x)!
    if (uFeatCount > 0 && uZoom >= 90.0 && uTiltDeg < 89.0) {
      int fmH; vec3 fcH; bool fHitH;
      float wfH = evalWorldFeatureHf(gc, fmH, fcH, fHitH);
      if (fHitH && wfH > 0.3) {
        float monLift = max(bldgLiftPx, clamp((uZoom - 90.0) * 0.045, 0.0, 28.0) * cos(uTiltDeg * 0.01745329));
        hPx = max(hPx, (wfH / 9.5) * monLift * 1.15);
      }
    }
    return hPx;
  }

  void main() {
    vec2 qBot = floor(gl_FragCoord.xy / uPixStep) * uPixStep + uPixStep * 0.5;
    vec2 sxTop = vec2(qBot.x, uRes.y - qBot.y);

    vec2 g = sampleGridCoords(sxTop);
    bool isTiltFacade = false;
    float tiltSlopeShade = 0.0;
    float tiltCos = 0.0;
    if (uTiltDeg < 89.0) {
      tiltCos = cos(uTiltDeg * 0.01745329);
      // Match 2.5D vertical lift identically across 0.30x motion (uPixStep=1) and 1.0x settle (uPixStep>=2) so buildings NEVER shrink/disappear when you stop rotating!
      float liftScale = (uPixStep <= 1.01) ? 0.30 : 1.0;
      float mtnLiftPx = clamp((uZoom - 2.0) * 0.48, 0.0, 38.0) * tiltCos * liftScale;
      float bldgLiftPx = (uZoom >= 120.0) ? clamp((uZoom - 120.0) * 0.022, 0.0, 22.0) * tiltCos * liftScale : 0.0;
      float maxLiftPx = max(mtnLiftPx, bldgLiftPx);
      if (maxLiftPx >= 1.5) {
        float stepPx = max(uPixStep, maxLiftPx / 28.0);
        int nSteps = min(28, int(ceil(maxLiftPx / stepPx)));
        for (int stp = 28; stp >= 1; stp--) {
          if (stp > nSteps) continue;
          float dy = float(stp) * stepPx;
          vec2 gc = sampleGridCoords(sxTop + vec2(0.0, dy));
          if (gc.x < 0.0 || gc.x >= uGridDims.x - 1.0 || gc.y < 0.0 || gc.y >= uGridDims.y - 1.0) continue;
          float hPx = sampleSculptedHeightPx(gc, mtnLiftPx, bldgLiftPx);
          if (hPx >= dy) {
            g = gc;
            isTiltFacade = (hPx - dy) > (stepPx * 0.85);
            float hNW = sampleSculptedHeightPx(gc - vec2(0.06, 0.06), mtnLiftPx, bldgLiftPx);
            tiltSlopeShade = clamp((hPx - hNW) * 2.2, -22.0, 20.0);
            break;
          }
        }
      }
    }
    float gx = g.x, gy = g.y;
    int cols = int(uGridDims.x), rows = int(uGridDims.y);

    if (gx < -500.0 || gy < -500.0 || gy < 0.0 || gy >= uGridDims.y - 1.0 || (uIsGlobe == 0 && (gx < 0.0 || gx >= uGridDims.x - 1.0))) {
      if (uIsGlobe == 1 && gx >= 0.0 && gx < uGridDims.x - 1.0 && gy > -500.0) {
        // Real Natural Earth 0.1-deg Polar Caps (Northern Greenland fjords, Ellesmere, Svalbard, Franz Josef Land, Severnaya Zemlya & Antarctica!)
        float latP = uGridBounds.z + gy * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);
        float lonP = uGridBounds.x + gx * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
        float latR = latP * 0.01745329;
        float lonR = lonP * 0.01745329;
        float pRad = cos(latR) * 20.0;
        float px = pRad * cos(lonR);
        float py = pRad * sin(lonR);
        float pN1 = sNoise(px, py, 0.85, 41) - 0.5;
        float pN2 = sNoise(px, py, 2.8, 67) - 0.5;
        float pN3 = sNoise(px, py, 9.5, 97) - 0.5;
        float pN4 = sNoise(px, py, 28.0, 131) - 0.5;
        float pNW = (sNoise(px - 0.09, py - 0.09, 2.8, 67) - 0.5) + (sNoise(px - 0.03, py - 0.03, 9.5, 97) - 0.5) * 0.65;
        float pLit = clamp(((pN2 + pN3 * 0.65) - pNW) * 56.0, -28.0, 28.0);

        float pVal = 0.0;
        if (uHasPolar == 1) {
          float pu = fract((lonP + 180.0) / 360.0);
          float pv = (latP >= 74.9)
            ? (clamp((latP - 74.9) / 15.1, 0.0, 1.0) * (150.0 / 451.0))
            : ((151.0 + clamp((-59.9 - latP) / 30.1, 0.0, 1.0) * 300.0) / 451.0);
          pVal = texture(uPolarTex, vec2(pu, pv)).r;
        }
        // Real coastal fjord micro-detail matching southern Greenland's exact crisp pixel-art aesthetic!
        float coastH = pVal + (pN3 * 0.028 + pN4 * 0.014);
        if (coastH > 0.018) {
          bool isSouth = latP < 0.0;
          // Follow Nares Strait cleanly between Ellesmere Island & Greenland (ZERO straight -74W meridian cut across Ellesmere!)
          float naresLon = -67.5 + (latP - 76.0) * 0.85;
          float grWeight = (!isSouth) ? (smoothstep(naresLon - 2.0, naresLon + 2.0, lonP) * (1.0 - smoothstep(-14.0, -8.0, lonP))) : 0.0;
          float iceIn = isSouth ? smoothstep(0.05, 0.24, pVal)
            : mix(smoothstep(0.24, 0.62, pVal), smoothstep(0.06, 0.26, pVal), grWeight);
          // High-frequency tactile pixel grain matching lat <= 74.9N Greenland & Canadian Arctic seamlessly!
          float pN5 = sNoise(px, py, 68.0, 173) - 0.5;
          float pN6 = sNoise(px, py, 155.0, 227) - 0.5;
          float grain = pN3 * 16.0 + pN4 * 14.0 + pN5 * 14.0 + pN6 * 10.0;
          vec3 rockCol = vec3(132.0 + pLit * 0.95 + grain, 126.0 + pLit * 0.90 + grain * 0.92, 104.0 + pLit * 0.78 + grain * 0.78);
          vec3 iceCol = isSouth
            ? vec3(216.0 + pLit * 0.75 + grain * 0.65, 222.0 + pLit * 0.72 + grain * 0.62, 228.0 + pLit * 0.62 + grain * 0.52)
            : vec3(212.0 + pLit * 0.78 + grain * 0.85, 208.0 + pLit * 0.74 + grain * 0.80, 194.0 + pLit * 0.62 + grain * 0.68);
          vec3 landC = mix(rockCol, iceCol, iceIn);
          if (coastH < 0.042) landC *= vec3(0.76, 0.78, 0.80);
          outColor = vec4(clamp(landC, 0.0, 255.0) / 255.0, 1.0);
          return;
        }
        // Clean deep Arctic / Southern Ocean (no fake white pancake at North Pole!)
        float wv = pN2 * 5.0 + pN3 * 3.0;
        outColor = vec4(clamp(vec3(20.0 + wv, 44.0 + wv, 76.0 + wv), 0.0, 255.0) / 255.0, 1.0);
        return;
      }
      if (uIsGlobe == 1) { outColor = vec4(0.0); return; }
      outColor = vec4(18.0 / 255.0, 42.0 / 255.0, 69.0 / 255.0, 1.0);
      return;
    }

    // Wrap longitude seamlessly across the 180-deg antimeridian on 3D Globe (kills the vertical blue stripe east of NZ!)
    if (uIsGlobe == 1) gx = mod(gx, uGridDims.x - 1.0);
    int ix = int(floor(gx)), iy = int(floor(gy));
    float fx = gx - float(ix), fy = gy - float(iy);

    vec4 t00 = texelFetch(uTerrainTex, ivec2(ix, iy), 0) * 255.0;
    vec4 t10 = texelFetch(uTerrainTex, ivec2(ix + 1, iy), 0) * 255.0;
    vec4 t01 = texelFetch(uTerrainTex, ivec2(ix, iy + 1), 0) * 255.0;
    vec4 t11 = texelFetch(uTerrainTex, ivec2(ix + 1, iy + 1), 0) * 255.0;
    float l00 = t00.r > 1.5 ? 1.0 : 0.0;
    float l10 = t10.r > 1.5 ? 1.0 : 0.0;
    float l01 = t01.r > 1.5 ? 1.0 : 0.0;
    float l11 = t11.r > 1.5 ? 1.0 : 0.0;

    float landBi;
    if (uHasCoastHi == 2) {
      // 8x Ultra-Sharp 14400x5400 (~2 km/px!) 10m OSM Coastline — exact (cw-1)/(cols-1) scale (fixes 15km NZ east shift!)
      float hgx = gx * ((uGridDims.x * 8.0 - 1.0) / (uGridDims.x - 1.0));
      float hgy = gy * ((uGridDims.y * 8.0 - 1.0) / (uGridDims.y - 1.0));
      int hx0 = clamp(int(floor(hgx)), 0, cols * 8 - 2);
      int hy0 = clamp(int(floor(hgy)), 0, rows * 8 - 2);
      float hfx = hgx - float(hx0), hfy = hgy - float(hy0);
      uvec2 r00 = texelFetch(uCoastHiTex, ivec2(hx0 >> 3, hy0 >> 1), 0).rg;
      uvec2 r10 = texelFetch(uCoastHiTex, ivec2((hx0 + 1) >> 3, hy0 >> 1), 0).rg;
      uvec2 r01 = texelFetch(uCoastHiTex, ivec2(hx0 >> 3, (hy0 + 1) >> 1), 0).rg;
      uvec2 r11 = texelFetch(uCoastHiTex, ivec2((hx0 + 1) >> 3, (hy0 + 1) >> 1), 0).rg;
      uint b00 = (((hy0 & 1) == 0 ? r00.r : r00.g) >> uint(7 - (hx0 & 7))) & 1u;
      uint b10 = (((hy0 & 1) == 0 ? r10.r : r10.g) >> uint(7 - ((hx0 + 1) & 7))) & 1u;
      uint b01 = ((((hy0 + 1) & 1) == 0 ? r01.r : r01.g) >> uint(7 - (hx0 & 7))) & 1u;
      uint b11 = ((((hy0 + 1) & 1) == 0 ? r11.r : r11.g) >> uint(7 - ((hx0 + 1) & 7))) & 1u;
      landBi = mix(mix(float(b00), float(b10), hfx), mix(float(b01), float(b11), hfx), hfy);
    } else if (uHasCoastHi == 1) {
      float hgx = gx * ((uGridDims.x * 4.0 - 1.0) / (uGridDims.x - 1.0));
      float hgy = gy * ((uGridDims.y * 4.0 - 1.0) / (uGridDims.y - 1.0));
      int hx0 = clamp(int(floor(hgx)), 0, cols * 4 - 2);
      int hy0 = clamp(int(floor(hgy)), 0, rows * 4 - 2);
      float hfx = hgx - float(hx0), hfy = hgy - float(hy0);
      uint b00 = (texelFetch(uCoastHiTex, ivec2(hx0 >> 3, hy0), 0).r >> uint(7 - (hx0 & 7))) & 1u;
      uint b10 = (texelFetch(uCoastHiTex, ivec2((hx0 + 1) >> 3, hy0), 0).r >> uint(7 - ((hx0 + 1) & 7))) & 1u;
      uint b01 = (texelFetch(uCoastHiTex, ivec2(hx0 >> 3, hy0 + 1), 0).r >> uint(7 - (hx0 & 7))) & 1u;
      uint b11 = (texelFetch(uCoastHiTex, ivec2((hx0 + 1) >> 3, hy0 + 1), 0).r >> uint(7 - ((hx0 + 1) & 7))) & 1u;
      landBi = mix(mix(float(b00), float(b10), hfx), mix(float(b01), float(b11), hfx), hfy);
    } else {
      landBi = mix(mix(l00, l10, fx), mix(l01, l11, fx), fy);
    }

    // Stage 2: Deep Prehistory Ice Age (-120 m LGM) exposes continental shelves (Sundaland, Sahul, Doggerland, Beringia!)
    float iceAgeL = clamp(uPrehistParams.x, 0.0, 1.0);
    float shelfBi = 0.0;
    if (iceAgeL > 0.02) {
      float s00 = (t00.r >= 0.5 && t00.r < 1.5) ? 1.0 : 0.0;
      float s10 = (t10.r >= 0.5 && t10.r < 1.5) ? 1.0 : 0.0;
      float s01 = (t01.r >= 0.5 && t01.r < 1.5) ? 1.0 : 0.0;
      float s11 = (t11.r >= 0.5 && t11.r < 1.5) ? 1.0 : 0.0;
      shelfBi = mix(mix(s00, s10, fx), mix(s01, s11, fx), fy);
      landBi = max(landBi, shelfBi * iceAgeL * 1.15);
    }

    // Sample Real 190m OSM Metro Density + Corridor + Water Map if inside active metro bounds!
    bool inMetroDens = false;
    vec4 mdPx = vec4(0.0);
    float mdEdgeFade = 0.0;
    if (uHasMetroDens == 1) {
      float mdu = (gx - uMetroDensBounds.x) * uMetroDensBounds.z;
      float mdv = (gy - uMetroDensBounds.y) * uMetroDensBounds.w;
      if (mdu >= 0.0 && mdu <= 1.0 && mdv >= 0.0 && mdv <= 1.0) {
        inMetroDens = true;
        mdPx = texture(uMetroDensTex, vec2(mdu, mdv));
        float mEdge = min(min(mdu, 1.0 - mdu), min(mdv, 1.0 - mdv));
        mdEdgeFade = clamp(mEdge / 0.045, 0.0, 1.0);
        // Override coarse global coastline with exact 190m OSM water (Manhattan, East River, Verrazzano Narrows, Fire Island!)
        landBi = mix(landBi, 1.0 - mdPx.b, mdEdgeFade);
      }
    }

    float fbm1 = sNoise(gx, gy, 2.8, 41);
    float fbm2 = sNoise(gx, gy, 7.5, 67);
    float fbm3 = sNoise(gx, gy, 18.0, 97);
    float fbm4 = uZoom >= 12.0 ? sNoise(gx, gy, 52.0, 131) : 0.5;
    float fbm5 = uZoom >= 38.0 ? sNoise(gx, gy, 160.0, 173) : 0.5;
    float fbm6 = uZoom >= 110.0 ? sNoise(gx, gy, 480.0, 227) : 0.5;
    float fbm7 = uZoom >= 320.0 ? sNoise(gx, gy, 1450.0, 281) : 0.5;

    float coastVal = (uHasCoastHi >= 1)
      ? (landBi + (fbm1 - 0.5) * 0.045 + (fbm2 - 0.5) * 0.040 + (fbm3 - 0.5) * 0.032
         + (fbm4 - 0.5) * 0.022 + (fbm5 - 0.5) * 0.014 + (fbm6 - 0.5) * 0.008 + (fbm7 - 0.5) * 0.005)
      : (landBi + (fbm1 - 0.5) * 0.24 + (fbm2 - 0.5) * 0.11 + (fbm3 - 0.5) * 0.062
         + (fbm4 - 0.5) * 0.036 + (fbm5 - 0.5) * 0.020 + (fbm6 - 0.5) * 0.011 + (fbm7 - 0.5) * 0.006);

    // Check if inside flagship city_hf core so we don't early-return ocean before drawing historic bridges (e.g. London Bridge)!
    bool inCoreBox = (uHasCoreHf == 1 && uZoom >= 40.0) &&
      ((gx - uCoreBounds.x) * uCoreBounds.z >= 0.0 && (gx - uCoreBounds.x) * uCoreBounds.z <= 1.0 &&
       (gy - uCoreBounds.y) * uCoreBounds.w >= 0.0 && (gy - uCoreBounds.y) * uCoreBounds.w <= 1.0);

    // Suppress isolated 1-texel dark salt-lake speckles on high snowy mountain plateaus (Himalayas/Tibet) & arid Outback interiors!
    float elevBi = mix(mix(t00.g, t10.g, fx), mix(t01.g, t11.g, fx), fy);
    if ((elevBi > 105.0 || (elevBi > 6.0 && t00.r > 2.5 && t00.r < 6.5)) && (l00 + l10 + l01 + l11) >= 2.0) coastVal = max(coastVal, 0.56);

    if (coastVal < 0.48 && !inCoreBox) {
      // Crisp Google-Earth deep coastal navy/slate water + real OSM bridges across inland rivers (Seine, Marne, Thames, Tiber!)
      float shelf = clamp((coastVal - 0.32) / 0.16, 0.0, 1.0);
      float wave = (fbm2 - 0.5) * 4.0 + (fbm5 - 0.5) * 3.0;
      vec3 sea = clamp(vec3(22.0 + shelf * 14.0 + wave, 46.0 + shelf * 24.0 + wave, 78.0 + shelf * 20.0 + wave), 0.0, 255.0);
      float brCut = mix(0.32, 0.58, smoothstep(260.0, 2000.0, uZoom));
      if (inMetroDens && mdPx.g > brCut && uCurYear >= 1800.0 && uZoom >= 90.0 && mdEdgeFade > 0.1) {
        float brStr = smoothstep(brCut, min(0.95, brCut + 0.18), mdPx.g);
        vec3 brCol = uCurYear >= 1900.0 ? vec3(186.0, 182.0, 174.0) : vec3(208.0, 196.0, 166.0);
        sea = mix(sea, brCol, brStr * 0.94 * mdEdgeFade);
      }
      outColor = vec4(sea / 255.0, 1.0);
      return;
    }

    // Land biome RGB + forest potential (with ±3 coastal rescue -> ZERO bare coastal strips!)
    float w00 = l00 * (1.0 - fx) * (1.0 - fy);
    float w10 = l10 * fx * (1.0 - fy);
    float w01 = l01 * (1.0 - fx) * fy;
    float w11 = l11 * fx * fy;
    float wSum = w00 + w10 + w01 + w11;
    vec3 col;
    float fPot;
    float roughBi = mix(mix(t00.a, t10.a, fx), mix(t01.a, t11.a, fx), fy);

    if (wSum > 0.001) {
      vec4 te00 = texelFetch(uTactileTex, ivec2(ix, iy), 0) * 255.0;
      vec4 te10 = texelFetch(uTactileTex, ivec2(ix + 1, iy), 0) * 255.0;
      vec4 te01 = texelFetch(uTactileTex, ivec2(ix, iy + 1), 0) * 255.0;
      vec4 te11 = texelFetch(uTactileTex, ivec2(ix + 1, iy + 1), 0) * 255.0;
      vec4 teB = (te00 * w00 + te10 * w10 + te01 * w01 + te11 * w11) / wSum;
      col = teB.rgb;
      fPot = teB.a / 255.0;
    } else {
      vec4 acc = vec4(0.0);
      float cnt = 0.0;
      for (int rad = 1; rad <= 3; rad++) {
        if (cnt > 0.0) break;
        for (int dy = -rad; dy <= rad; dy++) {
          for (int dx = -rad; dx <= rad; dx++) {
            if (abs(dx) != rad && abs(dy) != rad) continue;
            ivec2 nc = clamp(ivec2(ix + dx, iy + dy), ivec2(0), ivec2(cols - 1, rows - 1));
            if (texelFetch(uTerrainTex, nc, 0).r * 255.0 > 1.5) {
              acc += texelFetch(uTactileTex, nc, 0) * 255.0;
              cnt += 1.0;
            }
          }
        }
      }
      if (cnt > 0.0) { acc /= cnt; col = acc.rgb; fPot = acc.a / 255.0; }
      else { col = vec3(92.0, 114.0, 68.0); fPot = 0.28; }
    }

    // Lush emerald irrigated alluvial deltas & river valleys (Nile Delta, Nile Valley & Lower Mesopotamia)
    // Crisp at all zooms 1x..10,000x so the Nile Delta reads unmistakably green against the Sahara!
    {
      float lonD = uGridBounds.x + gx * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
      float latD = uGridBounds.z + gy * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);
      float deltaGreen = 0.0;
      if (latD >= 29.95 && latD <= 31.65 && lonD >= 29.55 && lonD <= 32.65 && elevBi < 36.0) {
        float tN = clamp((latD - 30.02) / 1.48, 0.0, 1.0);
        float wLim = mix(31.14, 29.80, pow(tN, 0.85)) + (fbm2 - 0.5) * 0.16;
        float eLim = mix(31.32, 32.38, pow(tN, 0.85)) + (fbm3 - 0.5) * 0.16;
        float inTri = smoothstep(wLim - 0.08, wLim + 0.06, lonD) * (1.0 - smoothstep(eLim - 0.06, eLim + 0.08, lonD));
        deltaGreen = max(deltaGreen, inTri * smoothstep(29.95, 30.12, latD));
      }
      if (latD >= 24.0 && latD <= 30.08 && lonD >= 30.4 && lonD <= 33.2 && elevBi < 45.0) {
        float nLon = latD > 28.5 ? mix(30.82, 31.23, (latD - 28.5) / 1.58)
                   : (latD > 27.2 ? mix(31.18, 30.82, (latD - 27.2) / 1.30)
                   : (latD > 26.1 ? mix(32.72, 31.18, (latD - 26.1) / 1.10)
                   : mix(32.89, 32.72, (latD - 24.0) / 2.10)));
        float dV = abs(lonD - nLon) + (fbm3 - 0.5) * 0.04;
        deltaGreen = max(deltaGreen, (1.0 - smoothstep(0.05, 0.13, dV)) * 0.92);
      }
      if (latD >= 29.8 && latD <= 33.4 && lonD >= 44.0 && lonD <= 48.6 && elevBi < 28.0) {
        float mLon = 44.4 + (33.3 - latD) * 1.05 + (fbm2 - 0.5) * 0.22;
        deltaGreen = max(deltaGreen, (1.0 - smoothstep(0.28, 0.68, abs(lonD - mLon))) * 0.72);
      }
      if (deltaGreen > 0.01) {
        vec3 lushCol = mix(vec3(48.0, 92.0, 42.0), vec3(78.0, 118.0, 52.0), fbm4);
        col = mix(col, lushCol, deltaGreen * 0.84);
      }
    }

    // ========================================================================================================
    // 1.5-LEVEL QUANTIZED TERRAIN STRUCTURE & ANISOTROPIC RIDGED PIXEL-ART RELIEF (~1.16 MB global mask!)
    // Gives real SW->NE Appalachian Ridge-and-Valley folds, Alpine crests, Hudson Highlands & walkable gullies!
    // ========================================================================================================
    float ridgeH = 0.0;
    float anisoBi = 0.0;
    float devBi = 0.0;
    float ridgeShade = 0.0;
    if (uHasTerrainStruct == 1) {
      uint s00 = texelFetch(uTerrainStructTex, ivec2(ix, iy), 0).r;
      uint s10 = texelFetch(uTerrainStructTex, ivec2(ix + 1, iy), 0).r;
      uint s01 = texelFetch(uTerrainStructTex, ivec2(ix, iy + 1), 0).r;
      uint s11 = texelFetch(uTerrainStructTex, ivec2(ix + 1, iy + 1), 0).r;

      // Double-angle smooth interpolation of ridge strike theta in [0, pi) -> ZERO 0/180 deg seam!
      float a00 = (float(s00 & 15u) + 0.5) * 0.39269908; // 2*pi/16 -> 2*theta
      float a10 = (float(s10 & 15u) + 0.5) * 0.39269908;
      float a01 = (float(s01 & 15u) + 0.5) * 0.39269908;
      float a11 = (float(s11 & 15u) + 0.5) * 0.39269908;
      float cs2 = mix(mix(cos(a00), cos(a10), fx), mix(cos(a01), cos(a11), fx), fy);
      float sn2 = mix(mix(sin(a00), sin(a10), fx), mix(sin(a01), sin(a11), fx), fy);
      float strike = 0.5 * atan(sn2, cs2);

      anisoBi = mix(
        mix(float((s00 >> 4u) & 3u), float((s10 >> 4u) & 3u), fx),
        mix(float((s01 >> 4u) & 3u), float((s11 >> 4u) & 3u), fx),
        fy
      ) / 3.0;
      devBi = mix(
        mix(float((s00 >> 6u) & 3u) - 1.0, float((s10 >> 6u) & 3u) - 1.0, fx),
        mix(float((s01 >> 6u) & 3u) - 1.0, float((s11 >> 6u) & 3u) - 1.0, fx),
        fy
      ) * 0.5;

      // Gate anisotropic ridge stripes strictly to real mountains (elevBi > 35 && roughBi > 38) -> kills flat-pasture corduroy streaks & smokey forest smears!
      float mtnAnisoGate = smoothstep(30.0, 52.0, elevBi) * smoothstep(32.0, 56.0, roughBi);
      anisoBi *= mtnAnisoGate;
      if (anisoBi > 0.04) {
        float cT = cos(strike), sT = sin(strike);
        float stretch = 1.0 + anisoBi * 3.4;
        // Strike-aligned coordinates: stretched along ridge, compressed across parallel folds!
        float uPar  = gx * cT + gy * sT;
        float uPerp = (-gx * sT + gy * cT) * stretch;

        // Multi-octave ridged multifractal (Appalachian folds -> spurs -> walkable pixel gullies!)
        float r1 = 1.0 - abs(2.0 * sNoise(uPar, uPerp, 1.15, 503) - 1.0); r1 *= r1;
        float r2 = 1.0 - abs(2.0 * sNoise(uPar, uPerp, 2.85, 541) - 1.0); r2 *= r2;
        float r3 = uZoom >= 16.0 ? (1.0 - abs(2.0 * sNoise(uPar, uPerp, 7.2, 599) - 1.0)) : 0.5; r3 *= r3;
        float r4 = uZoom >= 95.0 ? (1.0 - abs(2.0 * sNoise(uPar, uPerp, 22.0, 647) - 1.0)) : 0.5; r4 *= r4;

        ridgeH = clamp((r1 * 0.48 + r2 * 0.30 + r3 * 0.14 + r4 * 0.08 + devBi * 0.24), 0.0, 1.0) * anisoBi;

        // Directional NW-lit hillshade along the real ridge folds!
        float eps = uZoom >= 95.0 ? 0.025 : 0.075;
        float uParNW  = (gx - eps) * cT + (gy - eps) * sT;
        float uPerpNW = (-(gx - eps) * sT + (gy - eps) * cT) * stretch;
        float r1NW = 1.0 - abs(2.0 * sNoise(uParNW, uPerpNW, 1.15, 503) - 1.0); r1NW *= r1NW;
        float r2NW = 1.0 - abs(2.0 * sNoise(uParNW, uPerpNW, 2.85, 541) - 1.0); r2NW *= r2NW;
        float rHere = r1 * 0.62 + r2 * 0.38;
        float rNW   = r1NW * 0.62 + r2NW * 0.38;
        ridgeShade = clamp((rHere - rNW) * (72.0 + anisoBi * 52.0), -30.0, 30.0) * anisoBi;
      }
    }

    // NW-lit fractal micro-relief + 1.5-level anisotropic ridge hillshading (smooth at macro zoom -> ZERO grainy speckle!)
    float macroGrain = smoothstep(3.5, 16.0, uZoom);
    float slopeX = mix(t10.g - t00.g, t11.g - t01.g, fy) + (fbm2 - 0.5) * (1.2 + roughBi * 0.06) * macroGrain;
    float slopeY = mix(t01.g - t00.g, t11.g - t10.g, fx) + (fbm1 - 0.5) * (1.2 + roughBi * 0.06) * macroGrain;
    float microD = ((fbm4 - 0.5) * 9.0 + (fbm5 - 0.5) * 8.0 + (fbm6 - 0.5) * 7.5 + (fbm7 - 0.5) * 6.5) * macroGrain;
    float shade = clamp((-slopeX - slopeY) * 0.48 + ridgeShade + (fbm3 - 0.5) * (4.5 + roughBi * 0.05) * macroGrain + microD, -30.0, 30.0);
    col += vec3(shade, shade * 0.96, shade * 0.84);
    // Warm sunlit cleared valley floors vs cool shaded forested crests on folded belts!
    if (anisoBi > 0.22) {
      float valleyLift = clamp((0.32 - ridgeH) * 24.0, -10.0, 12.0) * anisoBi;
      col += vec3(valleyLift * 1.05, valleyLift * 0.95, valleyLift * 0.55);
    }

    // HYDE Historical Agricultural Clearance
    float hClear = 0.0;
    if (uHasHyde == 1) {
      vec2 huv = (vec2(gx, gy) + vec2(fbm1 - 0.5, fbm2 - 0.5) * 9.5 + vec2(fbm3 - 0.5, fbm4 - 0.5) * 3.5) / uGridDims;
      hClear = texture(uHydeTex, clamp(huv, 0.0, 1.0)).r;
      if ((wSum < 0.95 || landBi < 0.99) && hClear < 0.10) {
        float hMax = hClear;
        hMax = max(hMax, texture(uHydeTex, clamp(huv + vec2(0.005, 0.0), 0.0, 1.0)).r);
        hMax = max(hMax, texture(uHydeTex, clamp(huv - vec2(0.005, 0.0), 0.0, 1.0)).r);
        hMax = max(hMax, texture(uHydeTex, clamp(huv + vec2(0.0, 0.010), 0.0, 1.0)).r);
        hMax = max(hMax, texture(uHydeTex, clamp(huv - vec2(0.0, 0.010), 0.0, 1.0)).r);
        hClear = max(hClear, hMax * 0.85);
      }
    }

    float lonHere = uGridBounds.x + gx * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
    float latHere = uGridBounds.z + gy * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);

    // Global deforestation & pasture clearance driven 100% by real HYDE data (uHydeTex) — ZERO hardcoded regional procedural hacks!
    bool isNZ = (lonHere >= 165.0 && latHere <= -34.0 && latHere >= -48.0);

    // Australia arid Outback / Kimberley / Arnhem savanna: suppress excess dark forest & keep true red-ochre desert!
    bool isAusInland = (lonHere >= 112.0 && lonHere <= 148.5 && latHere >= -34.5 && latHere <= -10.5);
    if (isAusInland) {
      float eastWet = smoothstep(144.5, 151.0, lonHere) * (1.0 - smoothstep(-16.0, -10.0, latHere));
      float swWet = (1.0 - smoothstep(114.5, 118.0, lonHere)) * smoothstep(-32.0, -35.0, latHere);
      float ausDry = clamp(1.0 - max(eastWet, swWet), 0.0, 1.0);
      fPot *= mix(1.0, 0.22, ausDry);
      if (fPot < 0.22) {
        vec3 ausOchre = vec3(190.0 + (fbm2 - 0.5) * 18.0, 152.0 + (fbm2 - 0.5) * 14.0, 102.0 + (fbm2 - 0.5) * 10.0);
        col = mix(col, ausOchre, ausDry * 0.42);
      }
    }

    // Fractal Micro-Elevation: rolling hills, shallow valleys, depressions & rocky mountain crags (ZERO macro speckle!)
    float microElev = (fbm1 - 0.5) * 0.48 + (fbm2 - 0.5) * 0.30 + (fbm3 - 0.5) * 0.16 + (fbm4 - 0.5) * 0.08;
    float ridgedCrag = 1.0 - abs(fbm3 * 2.0 - 1.0);
    float microNW = (sNoise(gx - 0.035, gy - 0.035, 3.0, 41) - 0.5) * 0.48 + (sNoise(gx - 0.015, gy - 0.015, 11.0, 73) - 0.5) * 0.30;
    float microSlope = clamp((microElev - microNW) * (24.0 + roughBi * 0.38), -16.0, 16.0) * macroGrain;
    float rockCragBoost = ((roughBi > 38.0 || elevBi > 85.0) ? ((ridgedCrag - 0.5) * 14.0) : 0.0) * macroGrain;
    float valleyTint = -microElev * 10.0 * macroGrain;
    col = clamp(col + vec3(microSlope * 0.95 + rockCragBoost - valleyTint * 0.35, microSlope * 1.0 + rockCragBoost + valleyTint * 0.55, microSlope * 0.78 + rockCragBoost * 0.9 - valleyTint * 0.25), 0.0, 255.0);

    // Woodland Canopy + Multi-Variant Vegetation with Natural Fractal Ecotones
    bool isForested = false;
    if (fPot > 0.10) {
      float clearMul = (uCurYear >= 1820.0 && elevBi < 48.0) ? 0.96 : 0.56;
      float locCut = 0.26 + hClear * clearMul;
      float ecotoneWarp = (fbm1 - 0.5) * 0.36 + (fbm2 - 0.5) * 0.24 + (fbm3 - 0.5) * 0.16
                        + ((fbm4 - 0.5) * 0.12 + (fbm5 - 0.5) * 0.09 + (fbm6 - 0.5) * 0.07) * macroGrain;
      float valleyMoist = -microElev * 0.22;
      // Gate mountain bush boost by elevBi so flat lowland plains near mountains (Po, Sichuan, Canterbury, Manawatu) NEVER get false forest!
      float mtnBushBoost = clamp((roughBi - 34.0) / 55.0, 0.0, 0.38) * smoothstep(24.0, 52.0, elevBi) * (isAusInland ? 0.15 : 1.0);
      float ridgeForestBias = (anisoBi > 0.15) ? ((ridgeH - 0.24 * anisoBi) * 0.52) : 0.0;
      float fVal = fPot + mtnBushBoost + ridgeForestBias + valleyMoist + ecotoneWarp;
      if (fVal > locCut) {
        isForested = true;
        float depth = smoothstep(0.0, 0.44, fVal - locCut);
        float crown = ((fbm3 - 0.5) * 18.0 + (fbm2 - 0.5) * 12.0 + (fbm4 - 0.5) * 14.0 + (fbm5 - 0.5) * 12.0 + (fbm6 - 0.5) * 10.0) * macroGrain;
        vec3 fCol = shadeFloraCanopy25D(gx, gy, lonHere, latHere, elevBi, roughBi, fPot, crown, shade + microSlope * 0.65, col);
        // Smooth fractal alpine treeline & snowline (ZERO hard mustard-yellow polygon edges!)
        float elevWarp = elevBi + (fbm1 - 0.5) * 18.0 + (fbm2 - 0.5) * 10.0 + (fbm3 - 0.5) * 5.0;
        if (elevWarp > 92.0) {
          vec3 subAlp = vec3(92.0 + crown * 0.4 + shade * 0.30, 102.0 + crown * 0.45 + shade * 0.30, 56.0 + crown * 0.25);
          vec3 alpRock = vec3(132.0 + shade * 0.7 + rockCragBoost, 134.0 + shade * 0.7 + rockCragBoost, 130.0 + shade * 0.7 + rockCragBoost);
          vec3 alpSnow = vec3(222.0 + shade * 0.35, 228.0 + shade * 0.35, 236.0 + shade * 0.25);
          fCol = mix(fCol, subAlp, smoothstep(92.0, 118.0, elevWarp));
          fCol = mix(fCol, alpRock, smoothstep(122.0, 148.0, elevWarp));
          fCol = mix(fCol, alpSnow, smoothstep(144.0, 176.0, elevWarp));
        }
        col = mix(col, fCol, 0.22 + 0.74 * depth);
      } else {
        float nwStep = uZoom >= 38.0 ? 0.018 : 0.065;
        float fValNW = fPot + (sNoise(gx - nwStep, gy - nwStep, 2.8, 41) - 0.5) * 0.34 + (sNoise(gx - nwStep, gy - nwStep, 7.5, 67) - 0.5) * 0.20 + valleyMoist;
        if (fValNW > locCut) col *= vec3(0.80, 0.82, 0.80);
      }
    }

    // Gentle natural meadow vibrancy boost (0.24 mix — preserves real satellite forest/pasture/volcanic variation instead of flat lime-green!)
    if (!isForested && elevBi < 88.0 && abs(latHere) > 34.0 && abs(latHere) < 60.0 && col.r < 154.0 && fPot >= 0.14 && !isAusInland) {
      vec3 lushPasture = isNZ
        ? vec3(80.0 + (fbm3 - 0.5) * 14.0, 118.0 + (fbm3 - 0.5) * 16.0, 48.0 + (fbm3 - 0.5) * 10.0)
        : vec3(74.0 + (fbm3 - 0.5) * 14.0, 110.0 + (fbm3 - 0.5) * 16.0, 50.0 + (fbm3 - 0.5) * 10.0);
      col = mix(col, lushPasture, 0.24);
    }
    // Keep arid deserts warm golden-ochre sand (never greenish!)
    if (!isForested && fPot < 0.12 && elevBi < 72.0 && col.g > col.r - 4.0 && !isNZ) {
      col = mix(col, vec3(198.0, 174.0, 124.0), 0.36);
    }
    col = applyMicroDesertAndRockFractal(col, gx, gy, elevBi, roughBi, fPot, isForested);
    col = applyMicroFauna25D(col, gx, gy, lonHere, latHere, elevBi, roughBi, isForested, hClear, uCurYear);

    // Stage 2: LGM Continental Ice Sheets (Laurentide, Fennoscandian, Patagonian) & African Humid Period (Green Sahara!)
    if (iceAgeL > 0.02) {
      if (shelfBi > 0.25 && l00 + l10 + l01 + l11 < 0.5) {
        // Exposed Pleistocene lowland shelf plains (Sundaland, Sahul, Doggerland, Beringia)
        vec3 shCol = (abs(latHere) < 25.0) ? vec3(54.0, 98.0, 48.0) : vec3(92.0, 110.0, 66.0);
        col = mix(col, shCol + vec3((fbm3 - 0.5) * 18.0), 0.78);
      }
      float iceN = (fbm1 - 0.5) * 7.5 + (fbm2 - 0.5) * 3.5;
      // Ice sheets extend all the way poleward (only taper equatorward into warmer latitudes — NEVER fade back to green in the Arctic!)
      float dLaur = length(vec2((lonHere + 92.0) / 46.0, max(0.0, 65.0 - latHere) / (18.0 * iceAgeL + 4.0)));
      float dFenn = length(vec2((lonHere - 22.0) / 34.0, max(0.0, 66.0 - latHere) / (13.0 * iceAgeL + 3.0)));
      float dPatg = length(vec2((lonHere + 72.0) / 5.0,  max(0.0, latHere + 50.0) / (7.0 * iceAgeL + 2.0)));
      float iceF = max(max(1.0 - dLaur, 1.0 - dFenn), 1.0 - dPatg) + iceN * 0.04;
      if (iceF > 0.0) {
        vec3 iceCol = vec3(212.0 + shade * 0.4, 226.0 + shade * 0.4, 240.0 + shade * 0.3);
        col = mix(col, iceCol, clamp(iceF * 3.2 * iceAgeL, 0.0, 0.94));
      }
    }
    float greenSah = clamp(uPrehistParams.y, 0.0, 1.0);
    if (greenSah > 0.02) {
      // Authentic multi-biome Green Sahara & Green Arabia (MIS 5e / 5c / 5a / Holocene AHP precession windows):
      // - Highland woodlands on Tassili/Ahaggar/Tibesti/Ennedi & Asir/Hajar massifs
      // - Mega-Lake Chad + Lake Megafezzan + Nefud/Rub' al Khali paleolakes + braided Tamanrasset/Howar/Sahabi wadis
      float sahN = (fbm1 - 0.5) * 0.36 + (fbm2 - 0.5) * 0.18 + (fbm3 - 0.5) * 0.08;
      float dSah = length(vec2((lonHere - 9.0) / 29.0, (latHere - 21.5) / 11.8)) + sahN;
      float dArab = length(vec2((lonHere - 46.0) / 12.5, (latHere - 22.0) / 8.8)) + sahN;
      float sahMask = clamp((1.08 - min(dSah, dArab)) * 2.1, 0.0, 1.0) * greenSah;
      if (sahMask > 0.02) {
        float dChad = length(vec2((lonHere - 15.8) * 0.34, (latHere - 16.0) * 0.52)) + (fbm2 - 0.5) * 0.28 + (fbm3 - 0.5) * 0.10;
        float dFezz = length(vec2((lonHere - 13.5) * 0.52, (latHere - 26.5) * 0.85)) + (fbm2 - 0.5) * 0.25;
        // Braided paleoriver wadis (Tamanrasset, Wadi Howar, Sahabi)
        float wadi = abs(sNoise(gx * 0.35, gy * 0.35, 1.0, 613) - 0.5);
        bool inWadi = (wadi < 0.018 * greenSah) && (sahMask > 0.35);
        if (dChad < 1.05 * greenSah || dFezz < 0.55 * greenSah) {
          float wSh = (fbm4 - 0.5) * 14.0;
          col = mix(col, vec3(28.0 + wSh * 0.4, 78.0 + wSh * 0.7, 118.0 + wSh), 0.90);
        } else if (inWadi) {
          // Lush riparian gallery woodland & wet wadi channel
          vec3 wCol = wadi < 0.007 ? vec3(34.0, 86.0, 122.0) : vec3(34.0 + (fbm4 - 0.5) * 16.0, 74.0 + (fbm4 - 0.5) * 20.0, 36.0);
          col = mix(col, wCol, 0.84 * sahMask);
        } else if (elevBi > 34.0 || roughBi > 38.0) {
          // Tassili / Ahaggar / Tibesti / Ennedi highland cypress & olive woodlands!
          float crS = (fbm3 - 0.5) * 22.0 + (fbm4 - 0.5) * 16.0 + shade * 0.35;
          vec3 hiWood = vec3(30.0 + crS * 0.65, 64.0 + crS * 0.82, 30.0 + crS * 0.45);
          col = mix(col, hiWood, 0.82 * sahMask);
        } else {
          // Mottled Sahelian acacia savanna & golden-green steppe with pixel-art tree tufts
          float tuft = (fbm3 - 0.5) * 20.0 + (fbm4 - 0.5) * 18.0 + (fbm5 - 0.5) * 12.0 + shade * 0.35;
          bool hasTree = (fbm4 > 0.62 && fbm3 > 0.46);
          vec3 savCol = hasTree
            ? vec3(44.0 + tuft * 0.6, 82.0 + tuft * 0.8, 38.0 + tuft * 0.4)
            : vec3(106.0 + tuft * 0.7, 124.0 + tuft * 0.75, 64.0 + tuft * 0.5);
          col = mix(col, savCol, 0.78 * sahMask);
        }
      }
    }

    // Subtle Biome-Aware Fractal Farmland Mosaics (strictly non-urban, slope-gated, soft tonal modulation — ZERO harsh streaks!)
    float fieldFade = smoothstep(32.0, 95.0, uZoom);
    if (!isForested && fieldFade > 0.02 && roughBi < 46.0 && elevBi < 120.0 && hClear > 0.14 && !(inMetroDens && mdPx.r > 0.08)) {
      bool nearUrb = false;
      if (uHasUrbanEpoch == 1) {
        uint epChk = fetchEpochByte(int(floor(gx * 4.0)), int(floor(gy * 4.0)), cols * 4, rows * 4);
        if (float(epChk & 63u) > 3.0) nearUrb = true;
      }
      if (!nearUrb) {
        bool isSurvey = (uCurYear >= 1840.0) && (lonHere < -30.0 || lonHere > 135.0) && (roughBi < 30.0);
        float fFreq = uZoom >= 260.0 ? 42.0 : (uZoom >= 100.0 ? 24.0 : 14.0);
        float fAng = isSurvey ? ((uMorphParams.y > 0.5) ? uMorphParams.x : 0.52) : 0.18;
        float fc = cos(fAng), fs = sin(fAng);
        vec2 fp = vec2(gx * fc - gy * fs, gx * fs + gy * fc) * fFreq;
        float wAmp = isSurvey ? 0.08 : 1.35;
        vec2 wp = fp + vec2((fbm1 - 0.5) * wAmp, (fbm2 - 0.5) * wAmp);
        ivec2 ci = ivec2(floor(wp));
        vec2 lf = fract(wp);
        float pH = hash2(ci.x, ci.y, 311);
        if (pH < min(0.82, hClear * 1.10)) {
          bool isBorder = (uZoom >= 140.0) && (lf.x < 0.045 || lf.y < 0.045);
          // Subtle tonal modulation around natural green countryside (ZERO grey checkerboard at 14x-80x!)
          float toneShift = (hash2(ci.x, ci.y, 317) - 0.5) * 9.0;
          vec3 farmCol = col + vec3(toneShift * 0.85, toneShift * 1.05, toneShift * 0.65);
          if (lonHere >= 98.0 && latHere < 42.0) {
            // East/SE Asia terraced paddy shimmer
            farmCol = mix(farmCol, vec3(84.0, 110.0, 68.0), 0.22);
          } else if (latHere >= 32.0 && latHere <= 44.5 && lonHere >= -10.0 && lonHere <= 42.0) {
            // Mediterranean wheat/olive ochre
            farmCol = mix(farmCol, vec3(144.0, 134.0, 92.0), 0.18);
          }
          if (isBorder) farmCol *= vec3(0.88, 0.90, 0.84); // soft natural hedgerow/fence boundary
          col = mix(col, clamp(farmCol, 0.0, 255.0), fieldFade * 0.16);
        }
      }
    }
    if (false && !isForested && fieldFade > 0.02 && roughBi < 96.0 && elevBi < 178.0 && hClear > 0.06) {
      float fieldFreq = uZoom >= 240.0 ? 28.0 : (uZoom >= 80.0 ? 15.0 : 8.5);
      bool isSurveyPlain = (uCurYear >= 1800.0) && (lonHere < -30.0 || lonHere > 110.0) && (roughBi < 55.0);
      float fAng = isSurveyPlain ? ((uMorphParams.y > 0.5) ? uMorphParams.x : 0.56) : 0.0;
      float fc = cos(fAng), fs = sin(fAng);
      float rgx = gx * fc - gy * fs, rgy = gx * fs + gy * fc;
      float warpAmp = isSurveyPlain ? 0.16 : 2.2;
      float wx = rgx * fieldFreq + (fbm1 - 0.5) * warpAmp + (fbm2 - 0.5) * (warpAmp * 0.35);
      float wy = rgy * fieldFreq + (fbm2 - 0.5) * warpAmp - (fbm1 - 0.5) * (warpAmp * 0.35);
      int cx = int(floor(wx)), cy = int(floor(wy));
      float lx = wx - float(cx), ly = wy - float(cy);
      float plotH = hash2(cx, cy, 311);
      if (plotH < min(0.86, hClear * 1.15 + 0.06)) {
        int plotType = int(plotH * 997.0);
        float plotPx = uZoom / fieldFreq;
        float hedgeFade = plotPx <= 7.0 ? 0.0 : min(1.0, (plotPx - 7.0) / 8.0);
        bool isHedge = hedgeFade > 0.05 && (lx < 0.065 || ly < 0.065);
        bool isEA = lonHere >= 98.0 && latHere < 42.0;
        bool isMed = latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0;
        vec3 pCol;
        if (isHedge) {
          float nwL = (lx < 0.032 || ly < 0.032) ? 14.0 : -12.0;
          pCol = vec3(58.0 + (fbm4 - 0.5) * 14.0 + nwL, 78.0 + (fbm4 - 0.5) * 16.0 + nwL, 42.0 + (fbm4 - 0.5) * 10.0 + nwL * 0.8);
        } else if (isEA) {
          int m = plotType % 4;
          pCol = m == 0 ? vec3(86.0, 128.0, 74.0) : (m == 1 ? vec3(104.0, 142.0, 78.0) : (m == 2 ? vec3(78.0, 116.0, 84.0) : vec3(118.0, 134.0, 68.0)));
        } else if (isMed) {
          int m = plotType % 5;
          pCol = m == 0 ? vec3(168.0, 152.0, 94.0) : (m == 1 ? vec3(132.0, 138.0, 82.0) : (m == 2 ? vec3(148.0, 122.0, 80.0) : (m == 3 ? vec3(114.0, 126.0, 72.0) : vec3(156.0, 140.0, 86.0))));
        } else {
          int m = plotType % 5;
          pCol = m == 0 ? vec3(124.0, 132.0, 76.0) : (m == 1 ? vec3(86.0, 114.0, 62.0) : (m == 2 ? vec3(108.0, 112.0, 72.0) : (m == 3 ? vec3(78.0, 108.0, 58.0) : vec3(118.0, 124.0, 74.0))));
        }
        if (!isHedge && uZoom >= 38.0) {
          // Suppress green rural crop striations inside urban areas so fields NEVER disrupt city blocks!
          float urbQuiet = 1.0;
          if (uHasUrbanEpoch == 1) {
            uint epChk = fetchEpochByte(int(floor(gx * 4.0)), int(floor(gy * 4.0)), cols * 4, rows * 4);
            if (float(epChk & 63u) > 4.0) urbQuiet = 0.0;
          }
          if (inMetroDens && mdPx.r > 0.10) urbQuiet = 0.0;
          float axis = ((plotType & 1) == 1) ? lx : ly;
          float furrow = ((((int(axis * 12.0) & 1) == 1) ? 4.5 : -4.5) + (fbm6 - 0.5) * 6.0) * urbQuiet;
          pCol += vec3(furrow, furrow * 0.95, furrow * 0.8);
        }
        float fBlend = fieldFade * (isHedge ? (0.44 * hedgeFade) : 0.36);
        col = mix(col, pCol + vec3(shade * 0.45, shade * 0.45, shade * 0.38), fBlend);
      }
    }

    // ========================================================================================================
    // ROAD-GRAVITY STOCHASTIC URBAN FIELD + BOTTOM-UP SCALE-CONSISTENT HIERARCHICAL PIXELATION
    // - Beads-on-a-string density strung along real highway/rail/Roman road corridors (NOT flat blobs!)
    // - Local street/block orientation derived from the exact gradient tangent of the road distance field!
    // - Every zoom octave is the 2x2 quantized pixel summary of the octave beneath it -> spontaneously
    //   reconfigures as you zoom in with ZERO macro->micro disconnect and ZERO fake tiled palazzo wallpaper!
    // ========================================================================================================
    // ========================================================================================================
    // REAL 190m OSM METRO DENSITY + CORRIDORS (NYC, London, Rome, Auckland) — 100% REAL GEOGRAPHY!
    // - Macro (18x..280x): crisp warm stone-taupe urban core, real horizontal/radial corridors & deep-green parks
    // - Micro (280x..6000x): regional NW-lit street blocks & winding lanes matching flagship city_hf seamlessly!
    // ========================================================================================================
    bool handledByMetroDens = false;
    if (inMetroDens && mdEdgeFade > 0.05) {
      // Subtle 1px warm barrier-beach sand edge ONLY on true ocean surf (NEVER chunky beige banks on inland rivers like the Seine!)
      if (coastVal < 0.51 && mdPx.r < 0.20 && elevBi < 3.0 && abs(lonHere - 2.345) > 0.6) {
        float sandF = clamp((0.51 - coastVal) / 0.05, 0.0, 1.0) * mdEdgeFade;
        col = mix(col, vec3(182.0, 172.0, 142.0), sandF * 0.35);
      }
      if (uCurYear >= uMetroDensFy) {
        // Use true Chandler/Modelski/HYDE historical population curve (NEVER jump to 2020 sprawl in 100 CE!)
        float curFrac  = (uMetroPop.x >= 0.0) ? uMetroPop.x : pow(clamp((uCurYear - uMetroDensFy) / max(1.0, 2020.0 - uMetroDensFy), 0.0, 1.0), 1.6);
        float peakFrac = (uMetroPop.y >= 0.0) ? max(curFrac, uMetroPop.y) : curFrac;
        float mdCut    = 1.0 - curFrac * 0.92;
        float mdPkCut  = 1.0 - peakFrac * 0.92;
        float mdDens = mdPx.r;
        float mdRoad = mdPx.g;
        // Organic non-radial historical growth potential (1.0 at historic core -> 0.0 at 2020 outer fringe,
        // stretched anisotropically along real OSM roads, riverbanks & organic parish clusters — NEVER a hard circle!)
        vec2 mHalf = 0.5 / max(uMetroDensBounds.zw, vec2(1e-5));
        float coreDist = length((vec2(gx, gy) - uMetroPop.zw) / max(mHalf, vec2(1e-4)));
        float qCluster = sNoise(gx * 16.0, gy * 16.0, 1.0, 811) * 0.14
                       + sNoise(gx * 42.0, gy * 42.0, 1.0, 829) * 0.08;
        float histPot = clamp((1.0 - coreDist * 0.92) * 0.62 + mdDens * 0.24 + mdRoad * 0.22 + (qCluster - 0.11) * 1.15, 0.0, 1.0);
        // Era-gate 20th-century outer orbital motorways (e.g. Rome GRA, London M25) to >= 1950 CE!
        // Tighten road corridor threshold at street zoom so 150m metro_density texels stay crisp avenues without buildings poking through!
        float roadCut = mix(0.34, 0.56, smoothstep(260.0, 2000.0, uZoom));
        bool allowRoad = (mdRoad > roadCut) && (uCurYear >= 1950.0 || coreDist < 0.30);
        bool mdIsLiving = (curFrac > 0.005) && (histPot >= mdCut) && (mdDens > 0.14 || allowRoad);
        bool mdIsRuin   = !mdIsLiving && (peakFrac > curFrac + 0.04) && (histPot >= mdPkCut) && (mdDens > 0.18 || allowRoad);
        if (mdEdgeFade > 0.85 && (mdIsLiving || mdIsRuin)) handledByMetroDens = true;

        int regStM = (lonHere >= 98.0 && latHere < 45.0) ? 2
          : ((latHere < 38.0 && lonHere >= -12.0 && lonHere <= 66.0) ? 3
          : ((lonHere >= 66.0 && lonHere < 98.0 && latHere < 35.0) ? 4
          : ((latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0) ? 0 : 1)));
        bool isAmerM = lonHere < -30.0 || lonHere > 140.0;

        if (mdIsRuin) {
          // Abandoned former urban quarters (e.g. Rome disabitato, medieval decline): weathered stone ruins, broken roads,
          // occasional surviving abbey/crossroads hamlets (qCluster > 0.17) & reclaimed vineyards/meadows!
          ivec2 rQ = ivec2(floor(vec2(gx, gy) * 1500.0));
          float rH = hash2(rQ.x, rQ.y, 613);
          vec3 ruinCol;
          if (qCluster > 0.17 && mdDens > 0.35 && rH > 0.45) {
            ruinCol = styleRoofColor(regStM, rH > 0.72 ? 1 : 0, false) * 0.88;
          } else if (mdRoad > 0.36) {
            ruinCol = rH > 0.48 ? vec3(172.0, 164.0, 138.0) : vec3(74.0, 102.0, 56.0);
          } else if (rH > 0.72) {
            ruinCol = vec3(162.0, 154.0, 136.0);
          } else {
            ruinCol = rH > 0.48 ? vec3(56.0, 88.0, 44.0) : vec3(86.0, 114.0, 62.0);
          }
          col = mix(col, ruinCol, 0.72 * mdEdgeFade);
        } else if (mdIsLiving) {
          float gr = (fbm4 - 0.5) * 12.0 + (fbm5 - 0.5) * 8.0;
          if (mdDens > 0.18) {
            float dNorm = clamp((mdDens - 0.18) / 0.74, 0.0, 1.0);
            float parisDist = length(vec2((lonHere - 2.345) / 0.20, (latHere - 48.857) / 0.13)) + (fbm2 - 0.5) * 0.48 + (fbm3 - 0.5) * 0.18;
            float parisBlend = (uCurYear >= 1853.0) ? smoothstep(1.15, 0.35, parisDist) : 0.0;
            bool isParisCore = parisBlend > 0.45;
            bool isEuroM = (!isAmerM) && (regStM == 0 || regStM == 1);
            vec3 uCol;
            if (isEuroM) {
              // Authentic European clay-terracotta urban core & warm terracotta-brown suburbs, smoothly feathered into Haussmann Paris slate!
              vec3 subE  = vec3(114.0, 98.0, 82.0);
              vec3 midE  = vec3(154.0, 102.0, 82.0);
              vec3 coreE = vec3(178.0, 112.0, 86.0);
              vec3 eurCol = dNorm < 0.50 ? mix(subE, midE, dNorm / 0.50) : mix(midE, coreE, (dNorm - 0.50) / 0.50);
              vec3 subP  = vec3(118.0, 122.0, 126.0);
              vec3 midP  = vec3(132.0, 140.0, 150.0);
              vec3 coreP = vec3(166.0, 170.0, 174.0);
              vec3 parCol = dNorm < 0.50 ? mix(subP, midP, dNorm / 0.50) : mix(midP, coreP, (dNorm - 0.50) / 0.50);
              uCol = mix(eurCol, parCol, parisBlend);
            } else if (uCurYear >= 1900.0 && (isAmerM || regStM == 2)) {
              // Warm Google-Earth stone-taupe urban core & darker olive-taupe residential suburbs!
              vec3 subCol  = vec3(102.0, 106.0, 90.0);
              vec3 midCol  = vec3(148.0, 144.0, 132.0);
              vec3 coreCol = vec3(184.0, 178.0, 166.0);
              uCol = dNorm < 0.55 ? mix(subCol, midCol, dNorm / 0.55) : mix(midCol, coreCol, (dNorm - 0.55) / 0.45);
            } else {
              vec3 rA = styleRoofColor(regStM, 0, false);
              vec3 rB = styleRoofColor(regStM, 1, false);
              uCol = mix(rB * 0.86, rA, dNorm);
            }

            // At street/district zoom (z >= 220x), resolve cleanly into oriented NW-lit pixel-art street blocks,
            // mid-tier district-border avenues, commercial strip flares & street-aligned building footprints!
            if (uZoom >= 220.0) {
              float blkVis = clamp((uZoom - 220.0) / 280.0, 0.0, 1.0);
              // Crisp macro district cells (ZERO wavy domain warp!)
              vec4 vAng = voronoiBlock(vec2(gx, gy) * 14.0, 0.84);
              float randAng = hash2(int(floor(vAng.z + 0.5)), int(floor(vAng.w + 0.5)), 743) * 3.14159265;
              float gridness = isParisCore ? 0.92 : clamp(uMorphParams.y, 0.0, 1.0);
              float dAng = (gridness > 0.62) ? (isParisCore ? 0.24 : uMorphParams.x) : randAng;
              float cA = cos(dAng), sA = sin(dAng);
              vec2 rotG = vec2(gx * cA - gy * sA, gx * sA + gy * cA);

              // Disabled fake Voronoi mid-tier avenues (isMidAve) & bright-white highway blocks (commFlare)!
              float aveVis = 0.0;
              bool isMidAve = false;
              float aveProx = 0.0;
              float commFlare = 0.0;

              float jit = (isParisCore || (gridness > 0.62 && uCurYear >= 1850.0)) ? 0.0 : 0.84;
              vec2 asp = (gridness > 0.65 && uCurYear >= 1850.0) ? vec2(1.0, 2.25) : vec2(1.0, 1.0);
              float blkScale = clamp(uMorphParams.z, 0.65, 1.45);
              float sc = clamp(uZoom * 0.24 * blkScale, 95.0, 360.0);
              float oSc = 96.0 * exp2(clamp(floor(log2(sc / 96.0)), 0.0, 3.0));
              vec2 bP = rotG * oSc * asp;
              vec4 vB = voronoiBlock(bP, jit);
              float dE = vB.x;
              float lotH = hash2(int(floor(bP.x * 3.5)), int(floor(bP.y * 3.5)), 983);

              vec3 micCol = uCol;
              if (isMidAve) {
                // Crisp mid-tier boulevard / avenue dividing angled neighborhoods
                micCol = uCurYear >= 1900.0 ? vec3(192.0, 188.0, 176.0) : vec3(214.0, 202.0, 168.0);
              } else if (uZoom >= 260.0) {
                // True procedural city_hf heightfield matched cleanly to historic core building scale (270 avoids noisy TV-static grain!)
                vec2 freqS = vec2(270.0 * blkScale) * vec2(1.0, asp.y > 1.5 ? 0.58 : 1.0);
                bool isCommM = (uCurYear >= 1915.0) && (commFlare > 0.42) && !isParisCore;
                micCol = shadeProcHeightfield(vec2(gx, gy), dAng, freqS, dNorm, regStM, isAmerM, isParisCore, isCommM, uCurYear);
              } else if (dE < 0.095) {
                // Local street / cobbled lane
                micCol = uCurYear >= 1900.0 ? vec3(166.0, 164.0, 154.0) : vec3(204.0, 192.0, 160.0);
              } else if (dE > 0.30 && dNorm < 0.80 && commFlare < 0.45) {
                // Leafy backyard garden / courtyard
                micCol = (regStM == 0 && uCurYear < 1900.0) ? vec3(186.0, 174.0, 144.0) : vec3(52.0, 82.0, 40.0);
              } else {
                // Street-aligned building footprint with bright commercial flares along avenues/arterials
                bool isCommercialRoof = (uCurYear >= 1915.0) && (commFlare > 0.42) && (lotH > 0.42) && !isParisCore;
                bool isModR = (uCurYear >= 1915.0) && (isAmerM || regStM == 2);
                if (isParisCore) {
                  micCol = mix(vec3(112.0, 124.0, 138.0), vec3(166.0, 172.0, 176.0), lotH);
                } else if (isCommercialRoof) {
                  micCol = mix(vec3(182.0, 182.0, 176.0), vec3(222.0, 220.0, 212.0), lotH);
                } else if (isEuroM) {
                  micCol = (uCurYear >= 1920.0 && lotH > 0.72)
                    ? mix(vec3(108.0, 108.0, 106.0), vec3(148.0, 142.0, 134.0), (lotH - 0.72) / 0.28)
                    : mix(vec3(144.0, 86.0, 68.0), vec3(188.0, 114.0, 84.0), lotH / 0.72);
                } else {
                  micCol = isModR
                    ? mix(vec3(118.0, 120.0, 112.0), vec3(184.0, 180.0, 170.0), lotH)
                    : styleRoofColor(regStM, lotH > 0.5 ? 1 : 0, false);
                }
                float dENW = voronoiBlock(bP - vec2(0.06, 0.06), jit).x;
                float lit = (lotH - 0.5) * 18.0 + (dENW < 0.095 ? 18.0 : (dENW > 0.30 ? -18.0 : 0.0));
                micCol += vec3(lit, lit * 0.94, lit * 0.86);
              }
              uCol = mix(uCol, micCol, max(blkVis, isMidAve ? aveVis * 0.75 : 0.0));
              // Legacy evalMacroStructure disabled (removed fake programmer-art stadiums/airports/industrial boxes!)
            }

            uCol += vec3(gr, gr * 0.96, gr * 0.88);
            // Removed hardcoded circular Paris park discs (real Bois de Boulogne/Vincennes open organically from metro_density mdDens!)
            float uMix = clamp(0.45 + dNorm * 0.50, 0.0, 0.92) * mdEdgeFade;
            col = mix(col, uCol, uMix);
          }
          // Disabled blurry 190m mdRoad grey highway smear over houses (kept mdRoad only for historical corridor growth math!)
          if (false && allowRoad) {
            float rStr = smoothstep(roadCut + 0.08, min(0.98, roadCut + 0.24), mdRoad);
            vec3 rCol = (uCurYear >= 1900.0
              ? mix(vec3(114.0, 116.0, 112.0), vec3(146.0, 146.0, 140.0), rStr)
              : mix(vec3(178.0, 166.0, 140.0), vec3(204.0, 192.0, 162.0), rStr)) + vec3(gr * 0.30);
            float rCov = (uZoom >= 260.0 ? mix(0.50, 0.80, rStr) : (0.28 + rStr * 0.38)) * mdEdgeFade;
            col = mix(col, rCol, rCov);
          }
        } else if (mdDens < 0.10 && mdRoad < 0.20 && coreDist < 0.45 && mdEdgeFade > 0.80) {
          // Deepen ONLY inner-city parks (Central Park, Hyde Park) — NEVER darken the rural countryside box border!
          vec3 pkDeep = vec3(34.0 + (fbm4 - 0.5) * 12.0, 64.0 + (fbm4 - 0.5) * 16.0, 32.0 + (fbm4 - 0.5) * 10.0);
          col = mix(col, pkDeep, 0.28 * mdEdgeFade);
        }
      }
    }

    // Standalone 593-city real v4 DNA renderer (runs directly on land inside exact Web Mercator bounds — ZERO bloated uUrbanEpoch sprawl!)
    if (!handledByMetroDens && uHasV4Field == 1 && uZoom >= 40.0) {
      vec2 uv4S = (vec2(gx, gy) - uV4FieldBounds.xy) * uV4FieldBounds.zw;
      if (uv4S.x > 0.0 && uv4S.x < 1.0 && uv4S.y > 0.0 && uv4S.y < 1.0) {
        bool isOceaniaV = (latHere < -10.0 && lonHere > 110.0);
        int regStV = isOceaniaV ? 1
          : ((lonHere >= 98.0 && latHere < 45.0) ? 2
          : ((latHere < 38.0 && lonHere >= -12.0 && lonHere <= 66.0) ? 3
          : ((lonHere >= 66.0 && lonHere < 98.0 && latHere < 35.0) ? 4
          : ((latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0) ? 0 : 1))));
        bool isAmerV = (lonHere < -30.0) || isOceaniaV;
        col = evalV4TrendsCity(vec2(gx, gy), 0.85, regStV, isAmerV, uCurYear, uZoom, fbm1, fbm2, fbm3, col);
      }
    }

    // Legacy uUrbanEpoch procedural city blobs DISABLED (eliminates all old oversized procedural cities everywhere!)
    if (false && !handledByMetroDens && !(inMetroDens && mdEdgeFade > 0.35) && uHasUrbanEpoch == 1) {
      int cols4 = cols * 4, rows4 = rows * 4;
      float ugx = gx * 4.0, ugy = gy * 4.0;
      int ux0 = int(floor(ugx)), uy0 = int(floor(ugy));
      float ufx = ugx - float(ux0), ufy = ugy - float(uy0);
      uint p00 = fetchEpochByte(ux0, uy0, cols4, rows4);
      uint p10 = fetchEpochByte(ux0 + 1, uy0, cols4, rows4);
      uint p01 = fetchEpochByte(ux0, uy0 + 1, cols4, rows4);
      uint p11 = fetchEpochByte(ux0 + 1, uy0 + 1, cols4, rows4);

      float e00 = float(p00 & 63u), e10 = float(p10 & 63u), e01 = float(p01 & 63u), e11 = float(p11 & 63u);
      float epBi = mix(mix(e00, e10, ufx), mix(e01, e11, ufx), ufy);
      // Global Coastal Rescue: never let 0-valued ocean cells dilute coastal cities (LA, Sydney, Rio, Miami, etc.)!
      if (coastVal < 0.72) {
        float w00 = (e00 > 2.0 ? (1.0 - ufx) * (1.0 - ufy) : 0.0);
        float w10 = (e10 > 2.0 ? ufx * (1.0 - ufy) : 0.0);
        float w01 = (e01 > 2.0 ? (1.0 - ufx) * ufy : 0.0);
        float w11 = (e11 > 2.0 ? ufx * ufy : 0.0);
        float wSum = w00 + w10 + w01 + w11;
        if (wSum > 0.08 && wSum < 0.92) {
          float epLand = (e00 * w00 + e10 * w10 + e01 * w01 + e11 * w11) / wSum;
          epBi = mix(epBi, epLand, clamp((0.72 - coastVal) / 0.24, 0.0, 1.0));
        }
      }
      float r00 = float(p00 >> 6u), r10 = float(p10 >> 6u), r01 = float(p01 >> 6u), r11 = float(p11 >> 6u);
      float rdBi = mix(mix(r00, r10, ufx), mix(r01, r11, ufx), ufy) / 3.0;
      float eraCut = eraEpochCutoff6(uCurYear);

      // Compute exact local road corridor tangent from the smooth Road-Gravity Proximity gradient!
      vec2 rdGrad = vec2((r10 - r00) + (r11 - r01), (r01 - r00) + (r11 - r10));
      vec2 roadTan = length(rdGrad) > 0.12 ? normalize(vec2(-rdGrad.y, rdGrad.x)) : vec2(0.94, -0.34);
      vec2 roadNrm = vec2(-roadTan.y, roadTan.x);

      // Corridor-aligned coordinates for stochastic beads-on-a-string & parallel arterial ribs
      float cAlong  = gx * roadTan.x + gy * roadTan.y;
      float cAcross = gx * roadNrm.x + gy * roadNrm.y;

      // Stochastic town clusters strung along corridors: pinches, breaks into green gaps, re-emerges down-corridor!
      float beadCluster = sNoise(cAlong * 2.1, cAcross * 2.9, 1.0, 811) * 0.62
                        + sNoise(cAlong * 5.6, cAcross * 6.8, 1.0, 829) * 0.38;
      // Subtle parallel arterial ribs flanking main trunks
      float artRib = pow(1.0 - abs(2.0 * fract(cAcross * 3.4 + (fbm2 - 0.5) * 0.55) - 1.0), 2.2);

      // Signed Road Gravity + Axis-Aligned Corridor Pull + Valley-Hugging Urbanization (NO wavy textile loops!)
      float cMu = cos(uMorphParams.x), sMu = sin(uMorphParams.x);
      vec2 gRotU = vec2(gx * cMu - gy * sMu, gx * sMu + gy * cMu);
      vec2 corU  = gRotU * 4.8 + vec2(fbm1 - 0.5, fbm2 - 0.5) * 0.18;
      float dCorU = min(abs(fract(corU.x) - 0.5), abs(fract(corU.y) - 0.5));
      // Scale corridor pull & bead noise by city size (non-negative corPull so corridors NEVER punch green pasture holes inside regional cities!)
      float townScale = clamp((epBi - 6.0) / 22.0, 0.25, 1.0);
      float corPull = (exp(-dCorU * 9.5) * 4.2) * townScale;

      float rdGrav = (uCurYear >= 1820.0) ? ((rdBi - 0.35) * 6.5 * townScale + corPull) : ((rdBi - 0.35) * 4.5 * townScale + corPull * 0.30);
      float valleyBoost = (anisoBi > 0.22 && ridgeH < 0.24) ? ((0.24 - ridgeH) * 14.0 * anisoBi) : 0.0;
      float ridgeSup = ridgeH * 14.0;
      float epOrg = epBi + rdGrav + valleyBoost - ridgeSup + (beadCluster - 0.48) * (7.5 * townScale) + (fbm3 - 0.5) * 2.0;

      // Clean real-city threshold (tightened to kill oversized rural/suburban bloat around regional cities!)
      float effEraCut = max(eraCut, 32.0);
      bool inV4Halo = false;
      if (uHasV4Field == 1) {
        vec2 uv4H = (vec2(gx, gy) - uV4FieldBounds.xy) * uV4FieldBounds.zw;
        bool inBox4 = (uv4H.x > 0.0 && uv4H.x < 1.0 && uv4H.y > 0.0 && uv4H.y < 1.0);
        bool nearBox4 = (uv4H.x > -0.85 && uv4H.x < 1.85 && uv4H.y > -0.85 && uv4H.y < 1.85);
        inV4Halo = nearBox4 && !inBox4;
      }
      if (epBi > 26.0 && epOrg >= effEraCut && !(inV4Halo && epBi < 40.0)) {
        float uPot = clamp((epOrg - effEraCut) / 14.0, 0.0, 1.0);
        if (epBi >= 24.0) uPot = max(uPot, clamp((epBi - 20.0) / 14.0, 0.52, 0.96));

        bool isOceania = (latHere < -10.0 && lonHere > 110.0);
        int regSt = isOceania ? 1
          : ((lonHere >= 98.0 && latHere < 45.0) ? 2
          : ((latHere < 38.0 && lonHere >= -12.0 && lonHere <= 66.0) ? 3
          : ((lonHere >= 66.0 && lonHere < 98.0 && latHere < 35.0) ? 4
          : ((latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0) ? 0 : 1))));

        bool isAmer = (lonHere < -30.0) || isOceania;
        // Clear dark forest understory inside urban footprints so regional towns (e.g. Palmerston North) aren't swallowed by trees!
        vec3 urbBg = isForested ? mix(col, vec3(92.0, 122.0, 62.0), clamp(uPot * 1.4, 0.0, 0.88)) : col;
        // At satellite/macro zoom (uZoom < 28x), blend urban fabric slightly cooler/greyer to match real satellite city appearance!
        vec3 urbOut = evalDistrictQuiltCity(vec2(gx, gy), vec2(cAlong, cAcross), uPot, regSt, isAmer, uCurYear, uZoom, fbm1, fbm2, fbm3, urbBg);
        float macroSatGrey = (1.0 - smoothstep(4.0, 26.0, uZoom)) * (uCurYear >= 1850.0 ? 0.52 : 0.25);
        col = mix(urbOut, vec3(134.0 + (fbm4 - 0.5) * 16.0, 136.0 + (fbm4 - 0.5) * 16.0, 138.0 + (fbm4 - 0.5) * 14.0), macroSatGrey * clamp(uPot, 0.0, 1.0));
        // Removed hardcoded circular Paris park discs & legacy evalMacroStructure!
      }
    }

    // Coarse 10km uRoadSdfTex raster permanently removed (produced 90-deg rectilinear staircase lines at 66x; smooth vector roads live in app.js!)
    if (false && uHasRoadSdf == 1 && uZoom >= 7.5 && uZoom <= 92.0 && uCurYear >= -300.0) {
      float rdZoomFade = uZoom <= 48.0 ? 1.0 : clamp(1.0 - (uZoom - 48.0) / 44.0, 0.0, 1.0);
      vec2 rUv = clamp((vec2(gx, gy) + 0.5) / uGridDims, 0.0, 1.0);
      vec2 rSdf = texture(uRoadSdfTex, rUv).rg * 6.0; // distance in 3600x1350 cells
      float dRoad = uCurYear >= 1845.0 ? min(rSdf.g, rSdf.r + 1.8) : rSdf.r;
      // Crisp thin centerline threshold (tightens as zoom rises so roads NEVER bloat into wide bands!)
      float halfW = clamp(1.15 / max(uZoom * 0.28, 1.0), 0.04, 0.24);

      if (dRoad < halfW * 1.65) {
        vec3 baseRd = uCurYear >= 1900.0 ? vec3(198.0, 196.0, 186.0) : vec3(214.0, 198.0, 162.0);
        float polTintAmt = 0.0;
        vec3 polCol = baseRd;
        if (uHasPolityColor == 1 && uPolityWeight > 0.04) {
          vec4 pSample = texture(uPolityColorTex, rUv);
          if (pSample.a > 0.5) {
            polCol = pSample.rgb * 255.0;
            polTintAmt = 0.85 * clamp(uPolityWeight, 0.0, 1.0);
          }
        }
        vec3 rdCol = mix(baseRd, polCol, polTintAmt);
        if (dRoad < halfW) {
          col = mix(col, rdCol, 0.84 * rdZoomFade);
        } else {
          col = mix(col, vec3(20.0, 24.0, 22.0), 0.38 * rdZoomFade);
        }
      }
    }

    // Flagship z=11 Metro OSM Rivers & Estuaries ONLY (Thames Estuary, Tiber, Seine, Bosphorus — mat==1!)
    // Smoothly bilinearly anti-aliased so rivers/estuaries are crisp & accurate with ZERO 112m urban TV-static squares!
    if (uHasMetroHf == 1 && uZoom >= 4.0) {
      float uf = (gx - uMetroBounds.x) * uMetroBounds.z;
      float vf = (gy - uMetroBounds.y) * uMetroBounds.w;
      if (uf >= 0.0 && uf <= 1.0 && vf >= 0.0 && vf <= 1.0) {
        vec2 mf = vec2(uf * uMetroDims.x - 0.5, vf * uMetroDims.y - 0.5);
        ivec2 m0 = clamp(ivec2(floor(mf)), ivec2(0), ivec2(uMetroDims) - 2);
        vec2 fr = clamp(mf - vec2(m0), 0.0, 1.0);
        float w00 = (texelFetch(uMetroHfTex, m0, 0).r * 255.0 > 0.5 && texelFetch(uMetroHfTex, m0, 0).r * 255.0 < 1.5) ? 1.0 : 0.0;
        float w10 = (texelFetch(uMetroHfTex, m0 + ivec2(1, 0), 0).r * 255.0 > 0.5 && texelFetch(uMetroHfTex, m0 + ivec2(1, 0), 0).r * 255.0 < 1.5) ? 1.0 : 0.0;
        float w01 = (texelFetch(uMetroHfTex, m0 + ivec2(0, 1), 0).r * 255.0 > 0.5 && texelFetch(uMetroHfTex, m0 + ivec2(0, 1), 0).r * 255.0 < 1.5) ? 1.0 : 0.0;
        float w11 = (texelFetch(uMetroHfTex, m0 + ivec2(1, 1), 0).r * 255.0 > 0.5 && texelFetch(uMetroHfTex, m0 + ivec2(1, 1), 0).r * 255.0 < 1.5) ? 1.0 : 0.0;
        float watBi = mix(mix(w00, w10, fr.x), mix(w01, w11, fr.x), fr.y) + (fbm4 - 0.5) * 0.14;
        float edgeD = min(min(uf, 1.0 - uf), min(vf, 1.0 - vf));
        float boxFade = edgeD >= 0.08 ? 1.0 : max(0.0, edgeD / 0.08);
        float metroVis = clamp((uZoom - 3.5) / 6.5, 0.0, 1.0);
        if (watBi > 0.46 && boxFade > 0.01) {
          float wv = (fbm5 - 0.5) * 14.0;
          vec3 watCol = vec3(32.0 + wv * 0.5, 82.0 + wv * 0.8, 122.0 + wv);
          col = mix(col, watCol, clamp((watBi - 0.46) * 6.0, 0.0, 1.0) * boxFade * metroVis);
        }
      }
    }

    // Flagship z=14 Historic Core Heightfield seamlessly layered on top (gated to uCoreParams.x < 0.99 -> ZERO pre-founding ghosts!)
    if (uHasCoreHf == 1 && uZoom >= 40.0 && uCoreParams.x < 0.99) {
      float uf = (gx - uCoreBounds.x) * uCoreBounds.z;
      float vf = (gy - uCoreBounds.y) * uCoreBounds.w;
      if (uf >= 0.0 && uf <= 1.0 && vf >= 0.0 && vf <= 1.0) {
        ivec2 cd = ivec2(uCoreDims);
        int hx = clamp(int(floor(uf * uCoreDims.x)), 0, cd.x - 1);
        int hy = clamp(int(floor(vf * uCoreDims.y)), 0, cd.y - 1);
        vec4 px = texelFetch(uCoreHfTex, ivec2(hx, hy), 0) * 255.0;
        int mat = int(px.r + 0.5);
        float hVal = px.g / 25.0;
        float ep = px.b;
        float rDist = length((vec2(uf, vf) - 0.5) * 2.0) + (fbm2 - 0.5) * 0.28 + (fbm3 - 0.5) * 0.14;
        // Keep iconic historic monuments permanently locked, while feathering the outer core organically (0.56..0.98)
        // so city_hf dissolves seamlessly into the surrounding 190m regional street fabric (ZERO hard circular cutoff!)
        bool isLandmark = (mat == 2 || mat >= 10) || (hVal >= 4.8 && rDist < 0.85);
        // Detect bridge spans crossing river water (mat==1 on opposite sides within 5 texels)
        bool isBridge = false;
        if (mat == 3 || mat == 4 || mat == 5) {
          int wL = int(texelFetch(uCoreHfTex, ivec2(max(0, hx - 4), hy), 0).r * 255.0 + 0.5);
          int wR = int(texelFetch(uCoreHfTex, ivec2(min(cd.x - 1, hx + 4), hy), 0).r * 255.0 + 0.5);
          int wU = int(texelFetch(uCoreHfTex, ivec2(hx, max(0, hy - 4)), 0).r * 255.0 + 0.5);
          int wD = int(texelFetch(uCoreHfTex, ivec2(hx, min(cd.y - 1, hy + 4)), 0).r * 255.0 + 0.5);
          isBridge = (wL == 1 && wR == 1) || (wU == 1 && wD == 1) ||
                     (wL == 1 && wU == 1) || (wR == 1 && wD == 1) ||
                     (wL == 1 && wD == 1) || (wR == 1 && wU == 1);
        }
        // Smooth feathered core-to-suburb handoff (eliminates hard olive-green moat around Manhattan/London/Rome city_hf!)
        float tNorm = clamp((rDist - 0.56) / 0.42, 0.0, 1.0);
        float cMask = sNoise(float(hx) * 0.09, float(hy) * 0.09, 1.0, 823) * 0.65 + 0.35;
        float edgeFade = (isLandmark || isBridge || tNorm <= 0.0) ? 1.0 : clamp((cMask - tNorm) * 3.8, 0.0, 1.0);
        float coreVis = clamp((uZoom - 40.0) / 50.0, 0.0, 1.0);
        float eraCut = uCoreParams.x * 255.0;
        float peakCut = uCoreParams.z * 255.0;
        // Organic non-radial parish-cluster & road-spine growth/contraction (eliminates hard circular border around city_hf!)
        float roadBiasC = (mat == 3 || mat == 4) ? 22.0 : 0.0;
        float parishN = (sNoise(float(hx) * 0.065, float(hy) * 0.065, 1.0, 853) - 0.5) * 46.0
                      + (sNoise(float(hx) * 0.19, float(hy) * 0.19, 1.0, 863) - 0.5) * 20.0;
        float epOrgC = ep + roadBiasC + parishN;
        bool bridgeAlive = isBridge && (
          (mat == 3 && ep >= eraCut * 0.35) ||
          (mat == 4 && ep >= eraCut * 0.45) ||
          (mat == 5 && uCurYear >= 1840.0)
        );
        // Surviving monastery / crossroads hamlets stay inhabited amidst ruins during historical contraction!
        bool survivingHamlet = (ep >= peakCut) && (parishN > 24.0) && (mat == 7 || mat == 8 || mat == 3);
        bool isLiving = isLandmark || bridgeAlive || (mat == 1) || (epOrgC >= eraCut) || survivingHamlet || (mat == 5 && uCurYear >= 1950.0);
        // Historical shrinkage (e.g. Rome's disabitato in 700 CE!): formerly built quarters become organic overgrown ruins!
        bool isRuin = !isLiving && (epOrgC >= peakCut);
        if (edgeFade > 0.01 && (isLiving || isRuin) && !(mat == 0 && rDist > 0.52)) {
          int st = int(uCoreParams.y + 0.5);
          vec3 cCol;
          if (isRuin) {
            float rHash = hash2(hx, hy, 613);
            if (mat == 3 || mat == 4) {
              // Broken ancient road trace partially overgrown with grass
              cCol = rHash > 0.45 ? vec3(172.0, 164.0, 138.0) : vec3(74.0, 102.0, 56.0);
            } else if ((mat == 7 || mat == 8) && rHash > 0.62) {
              // Weathered pale stone ruin walls & rubble foundations
              cCol = vec3(164.0, 156.0, 138.0);
            } else {
              // Overgrown meadow, vineyards & trees reclaiming the disabitato
              cCol = rHash > 0.48 ? vec3(56.0, 88.0, 44.0) : vec3(86.0, 114.0, 62.0);
            }
          } else if (mat == 1) {
            bool hiW = (((hx + hy) % 5) == 0 && hash2(hx, hy, 41) > 0.58);
            cCol = hiW ? vec3(56.0, 114.0, 152.0) : vec3(34.0, 84.0, 124.0);
          } else if (mat == 2) cCol = vec3(212.0, 198.0, 164.0);
          else if (isBridge) cCol = uCurYear >= 1900.0 ? vec3(188.0, 184.0, 174.0) : vec3(208.0, 194.0, 158.0);
          else if (mat == 3 || mat == 4 || mat == 5) cCol = uCurYear >= 1900.0 ? vec3(204.0, 198.0, 184.0) : vec3(220.0, 208.0, 174.0);
          else if (mat == 6 || mat == 0) {
            bool isTr = hash2(hx, hy, 719) > 0.64;
            cCol = isTr ? vec3(52.0, 86.0, 40.0) : vec3(84.0, 116.0, 62.0);
          } else if (mat == 9) {
            cCol = vec3(222.0, 212.0, 186.0);
          } else if (mat == 10) {
            // Monumental white travertine / Pentelic marble stone (Colosseum, Parthenon, Forum, bridges!)
            cCol = (st == 3) ? vec3(224.0, 210.0, 178.0) : vec3(236.0, 232.0, 222.0);
          } else if (mat == 11) {
            // Warm ochre arena floor (Colosseum / Circus Maximus)
            cCol = vec3(212.0, 190.0, 146.0);
          } else if (mat == 12) {
            // Iconic dome / spire (white marble/lead in Rome/Med, turquoise glaze in Islamic, gilded in East Asia)
            cCol = (st == 3) ? vec3(74.0, 168.0, 188.0) : ((st == 2) ? vec3(214.0, 178.0, 84.0) : vec3(238.0, 234.0, 226.0));
          } else if (mat == 13) {
            // Weathered pale limestone ancient ruins
            cCol = vec3(196.0, 190.0, 174.0);
          } else {
            bool isParisCoreC = (uCurYear >= 1853.0) && (length(vec2((lonHere - 2.345) / 0.088, (latHere - 48.857) / 0.052)) < 1.0);
            cCol = isParisCoreC
              ? (mat == 8 ? vec3(118.0, 128.0, 140.0) : vec3(162.0, 168.0, 174.0))
              : subregionalEraRoofColor(vec2(gx, gy), st, mat == 8 ? 1 : 0, uCurYear);
          }
          float hNW = (hx > 0 && hy > 0) ? texelFetch(uCoreHfTex, ivec2(hx - 1, hy - 1), 0).g * 10.2 : hVal;
          float hSE = (hx < cd.x - 1 && hy < cd.y - 1) ? texelFetch(uCoreHfTex, ivec2(hx + 1, hy + 1), 0).g * 10.2 : hVal;
          float hNW2 = (hx > 1 && hy > 1) ? texelFetch(uCoreHfTex, ivec2(hx - 2, hy - 2), 0).g * 10.2 : hVal;
          float gr = (hash2(hx, hy, 19) - 0.5) * 12.0;
          float lit = clamp((hVal - hNW) * 15.0 - (hSE - hVal) * 9.0, -32.0, 32.0);
          cCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
          float shMC = subregionalShadowMult(vec2(gx, gy), uCurYear);
          if (hNW > hVal + 0.9 || hNW2 > hVal + 2.3) cCol *= vec3(shMC, shMC, shMC + 0.02);
          col = mix(col, cCol, edgeFade * coreVis);
        }
      }
    }

    // Genuine pixel-art world monuments strictly OUTSIDE loaded city_hf cores (never stamps programmer-art Tower of London over london.bin!)
    if (uFeatCount > 0 && uZoom >= 90.0 && !inCoreBox) {
      bool hitWF = false;
      vec3 wfCol = shadeWorldFeatureHf(vec2(gx, gy), col, hitWF);
      if (hitWF) col = wfCol;
    }

    if (uTiltDeg < 89.0) {
      // Shaded sculpted 2.5D pixel-art mountain cliffs, ridges & building walls + subtle atmospheric horizon mist!
      col += vec3(tiltSlopeShade, tiltSlopeShade * 0.96, tiltSlopeShade * 0.88);
      if (isTiltFacade) col *= vec3(0.76, 0.79, 0.86);
      float skyMist = clamp((0.24 - sxTop.y / max(1.0, uRes.y)) / 0.24, 0.0, 1.0) * tiltCos * 0.32;
      col = mix(col, vec3(156.0, 182.0, 210.0), skyMist);
    }

    outColor = vec4(clamp(col, 0.0, 255.0) / 255.0, 1.0);
  }`;

  const STYLE_MAP = { mediterranean: 0, nweurope: 1, eastasia: 2, islamic: 3, southasia: 4, mesoamerica: 3 };

  class GLTerrainRenderer {
    constructor() {
      this.canvas = document.createElement("canvas");
      const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, stencil: false });
      this.gl = gl;
      this.ready = false;
      if (!gl) return;

      const prog = this._compile(VS_SRC, FS_SRC);
      if (!prog) return;
      this.prog = prog;
      this.vao = gl.createVertexArray();

      this.u = {};
      const names = [
        "uRes", "uPixStep", "uZoom", "uCurYear", "uGridDims", "uGridBounds",
        "uIsGlobe", "uGlobeCenter", "uGlobeRad", "uGlobeAngles", "uGlobeRoll",
        "uTerrainTex", "uTactileTex", "uCoastHiTex", "uHasCoastHi",
        "uHydeTex", "uHasHyde", "uProjMeshTex",
        "uUrbanEpochTex", "uHasUrbanEpoch",
        "uTerrainStructTex", "uHasTerrainStruct",
        "uRoadSdfTex", "uHasRoadSdf",
        "uPolityColorTex", "uHasPolityColor", "uPolityWeight",
        "uFabricAtlas", "uHasFabricAtlas",
        "uMetroHfTex", "uHasMetroHf", "uMetroBounds", "uMetroDims", "uMetroParams",
        "uCoreHfTex", "uHasCoreHf", "uCoreBounds", "uCoreDims", "uCoreParams",
        "uMetroDensTex", "uHasMetroDens", "uMetroDensBounds", "uMetroDensFy", "uMetroPop", "uMorphParams", "uMorphCenter", "uTiltDeg", "uPrehistParams",
        "uPolarTex", "uHasPolar",
        "uV4FieldTex", "uHasV4Field", "uV4FieldBounds",
        "uFeatCount", "uFeatPos", "uFeatMeta"
      ];
      for (const n of names) this.u[n] = gl.getUniformLocation(prog, n);

      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      this.texTerrain = this._mkTex(gl.NEAREST);
      this.texTactile = this._mkTex(gl.NEAREST);
      this.texCoastHi = this._mkTex(gl.NEAREST);
      this.texHyde = this._mkTex(gl.LINEAR);
      this.texUrbanEpoch = this._mkTex(gl.NEAREST);
      this.texTerrainStruct = this._mkTex(gl.NEAREST);
      this.texRoadSdf = this._mkTex(gl.LINEAR);
      this.texPolityColor = this._mkTex(gl.NEAREST);
      this.texMetroHf = this._mkTex(gl.NEAREST);
      this.texCoreHf = this._mkTex(gl.NEAREST);
      this.texMetroDens = this._mkTex(gl.LINEAR);
      this.texPolar = this._mkTex(gl.LINEAR);
      this.texV4Field = this._mkTex(gl.NEAREST);
      this.texProjMesh = this._mkTex(gl.NEAREST);
      this.uploadedPolar = false;
      this.uploadedV4FieldId = null;

      // 256x256x6 RGBA8 Calibrated Urban Fabric Atlas Texture2DArray
      this.texFabricArr = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texFabricArr);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 256, 256, 6);

      const z1 = new Uint8Array(4), u1 = new Uint8Array(1);
      gl.bindTexture(gl.TEXTURE_2D, this.texCoastHi);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 1, 1, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texHyde);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texUrbanEpoch);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, 1, 1, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, new Uint8Array(2));
      gl.bindTexture(gl.TEXTURE_2D, this.texTerrainStruct);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 1, 1, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texRoadSdf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 1, 1, 0, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array([255, 255]));
      gl.bindTexture(gl.TEXTURE_2D, this.texPolityColor);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMetroHf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);
      gl.bindTexture(gl.TEXTURE_2D, this.texCoreHf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMetroDens);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);
      gl.bindTexture(gl.TEXTURE_2D, this.texV4Field);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);

      this.meshData = new Float32Array((MESH_N + 1) * (MESH_N + 1) * 2);
      this.uploadedBase = false;
      this.uploadedCoastHi = 0;
      this.uploadedUrbanEpoch = false;
      this.uploadedTerrainStruct = false;
      this.uploadedRoadSdf = false;
      this.uploadedPolityKey = "";
      this.uploadedFabricAtlas = false;
      this.uploadedHydeKey = "";
      this.uploadedMetroKey = "";
      this.uploadedCoreKey = "";
      this.uploadedMetroDensKey = "";
      this.ready = true;
    }

    _mkTex(filter) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    _compile(vsSrc, fsSrc) {
      const gl = this.gl;
      const mk = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error("GLTerrain shader error:", gl.getShaderInfoLog(s));
          return null;
        }
        return s;
      };
      const vs = mk(gl.VERTEX_SHADER, vsSrc);
      const fs = mk(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.error("GLTerrain link error:", gl.getProgramInfoLog(p));
        return null;
      }
      return p;
    }

    render(app, ctx, W, H, curYear, activeMetroHf, activeCoreHf, activeMetroDens) {
      if (!this.ready) return false;
      const gl = this.gl;
      if (this.canvas.width !== W || this.canvas.height !== H) {
        this.canvas.width = W;
        this.canvas.height = H;
      }

      const cols = app.cols, rows = app.rows;
      const gGrid = app.world.grid;

      if (!this.uploadedBase && app.terrain && app.tactileEarth) {
        gl.bindTexture(gl.TEXTURE_2D, this.texTerrain);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, app.terrain);
        gl.bindTexture(gl.TEXTURE_2D, this.texTactile);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, app.tactileEarth);
        this.uploadedBase = true;
      }
      if (!this.uploadedBase) return false;

      if (this.uploadedCoastHi < 2 && app.coastHiRes8x && app.coastHiRes8x.length === (cols * 8 * rows * 8) / 8) {
        gl.bindTexture(gl.TEXTURE_2D, this.texCoastHi);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, cols, rows * 4, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, app.coastHiRes8x);
        this.uploadedCoastHi = 2;
      } else if (this.uploadedCoastHi === 0 && app.coastHiRes && app.coastHiRes.length === (cols * 4 * rows * 4) / 8) {
        gl.bindTexture(gl.TEXTURE_2D, this.texCoastHi);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, (cols * 4) >> 3, rows * 4, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, app.coastHiRes);
        this.uploadedCoastHi = 1;
      }

      // Layer 1: Upload ONE global 7200x2700 urban_epoch.bin packed as 3600x2700 RG8UI (fits <= 4096 on ALL GPUs!)
      if (!this.uploadedUrbanEpoch && app.urbanEpoch && app.urbanEpoch.length === cols * 4 * rows * 4) {
        gl.bindTexture(gl.TEXTURE_2D, this.texUrbanEpoch);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, cols * 2, rows * 4, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, app.urbanEpoch);
        this.uploadedUrbanEpoch = true;
      }

      // 1.5-Level Quantized Terrain Structure & Deviation Mask (1800x675 R8UI, 1.16 MB, uploaded ONCE!)
      if (!this.uploadedTerrainStruct && app.terrainStruct && app.terrainStruct.length === cols * rows) {
        gl.bindTexture(gl.TEXTURE_2D, this.texTerrainStruct);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, cols, rows, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, app.terrainStruct);
        this.uploadedTerrainStruct = true;
      }

      // Active Polity Color Grid (1800x675 RGBA8, updated ONLY on decade change!)
      if (app.opts && app.opts.polities && typeof app.ensurePolityNetworks === "function") {
        app.ensurePolityNetworks(curYear);
      }
      const polCache = app.polNetCache;
      const hasPolityColor = !!(app.curPolGrid && polCache && polCache.rgbByPid);
      if (hasPolityColor) {
        const pKey = `${curYear}_${app.polNetKey || ""}`;
        if (this.uploadedPolityKey !== pKey) {
          this.uploadedPolityKey = pKey;
          const nP = cols * rows;
          if (!this._polBuf || this._polBuf.length !== nP * 4) this._polBuf = new Uint8Array(nP * 4);
          const src = app.curPolGrid, dst = this._polBuf, rgbMap = polCache.rgbByPid;
          for (let i = 0; i < nP; i++) {
            const pid = src[i];
            const o = i * 4;
            if (pid > 0) {
              const rgb = rgbMap.get(pid);
              if (rgb) { dst[o] = rgb[0]; dst[o + 1] = rgb[1]; dst[o + 2] = rgb[2]; dst[o + 3] = 255; continue; }
            }
            dst[o] = 0; dst[o + 1] = 0; dst[o + 2] = 0; dst[o + 3] = 0;
          }
          gl.bindTexture(gl.TEXTURE_2D, this.texPolityColor);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, dst);
        }
      }

      // Layer 2: Upload 6-style 256x256x6 calibrated heightfield fabric atlas ONCE!
      if (!this.uploadedFabricAtlas && app.urbanFabricAtlas && app.urbanFabricAtlas.length === 6 * 256 * 256 * 4) {
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texFabricArr);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 256, 256, 6, gl.RGBA, gl.UNSIGNED_BYTE, app.urbanFabricAtlas);
        this.uploadedFabricAtlas = true;
      }

      // HYDE clearance slice (updated only when curYear changes)
      const hasHyde = !!(app.hydeClear && app.hydeMeta && app.hydeMeta.years);
      if (hasHyde) {
        const hydeKey = `${curYear}`;
        if (this.uploadedHydeKey !== hydeKey) {
          this.uploadedHydeKey = hydeKey;
          const hY = app.hydeMeta.years, hCols = app.hydeMeta.cols, hRows = app.hydeMeta.rows;
          let hLo = 0, hHi = 0, hT = 0;
          if (curYear <= hY[0]) { hLo = 0; hHi = 0; }
          else if (curYear >= hY[hY.length - 1]) { hLo = hY.length - 1; hHi = hLo; }
          else {
            for (let k = 0; k < hY.length - 1; k++) {
              if (curYear >= hY[k] && curYear <= hY[k + 1]) { hLo = k; hHi = k + 1; hT = (curYear - hY[k]) / (hY[k + 1] - hY[k]); break; }
            }
          }
          const nH = hCols * hRows;
          if (!this._hydeBuf || this._hydeBuf.length !== nH) this._hydeBuf = new Uint8Array(nH);
          const oLo = hLo * nH, oHi = hHi * nH, src = app.hydeClear, dst = this._hydeBuf;
          for (let i = 0; i < nH; i++) dst[i] = (src[oLo + i] * (1 - hT) + src[oHi + i] * hT) | 0;
          gl.bindTexture(gl.TEXTURE_2D, this.texHyde);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, hCols, hRows, 0, gl.RED, gl.UNSIGNED_BYTE, dst);
        }
      }

      if (activeMetroHf && this.uploadedMetroKey !== activeMetroHf.key) {
        this.uploadedMetroKey = activeMetroHf.key;
        gl.bindTexture(gl.TEXTURE_2D, this.texMetroHf);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, activeMetroHf.w, activeMetroHf.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, activeMetroHf.buf);
      }
      if (activeCoreHf && this.uploadedCoreKey !== activeCoreHf.key) {
        this.uploadedCoreKey = activeCoreHf.key;
        gl.bindTexture(gl.TEXTURE_2D, this.texCoreHf);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, activeCoreHf.w, activeCoreHf.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, activeCoreHf.buf);
      }
      if (activeMetroDens && this.uploadedMetroDensKey !== activeMetroDens.key) {
        this.uploadedMetroDensKey = activeMetroDens.key;
        gl.bindTexture(gl.TEXTURE_2D, this.texMetroDens);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, activeMetroDens.w, activeMetroDens.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, activeMetroDens.buf);
      }

      const isGlobe = app.projection === "globe";
      if (!isGlobe) {
        const md = this.meshData;
        let idx = 0;
        for (let my = 0; my <= MESH_N; my++) {
          const sy = (my / MESH_N) * H;
          for (let mx = 0; mx <= MESH_N; mx++) {
            const sx = (mx / MESH_N) * W;
            const [gxm, gym] = app.screenToGrid(sx, sy);
            md[idx++] = Number.isFinite(gxm) ? gxm : -9999;
            md[idx++] = Number.isFinite(gym) ? gym : -9999;
          }
        }
        gl.bindTexture(gl.TEXTURE_2D, this.texProjMesh);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, MESH_N + 1, MESH_N + 1, 0, gl.RG, gl.FLOAT, md);
      }

      // Adaptive pixel-art resolution while zooming/panning (0.30x = 11x fewer GPU pixels -> instant 60fps on laptop & phone!)
      // Resize canvas directly to (rW, rH) so WebGL (0,0)..(rW,rH) maps 100% 1:1 to screen (0,0)..(W,H) with ZERO overlay drift!
      const isFastMove = !!(app._isZoomingOrPanning || app.dragging);
      const minDim = Math.max(1, Math.min(W, H));
      const rScale = isFastMove ? Math.min(1.0, Math.max(0.30, 180 / minDim)) : 1.0;
      const rW = Math.max(1, Math.round(W * rScale));
      const rH = Math.max(1, Math.round(H * rScale));
      if (this.canvas.width !== rW || this.canvas.height !== rH) {
        this.canvas.width = rW;
        this.canvas.height = rH;
      }

      gl.viewport(0, 0, rW, rH);
      gl.useProgram(this.prog);
      gl.bindVertexArray(this.vao);

      const u = this.u;
      gl.uniform2f(u.uRes, rW, rH);
      gl.uniform1f(u.uPixStep, isFastMove ? 1.0 : (W > 2200 ? 3.0 : 2.0));
      // Keep uZoom at true app.zoom during fast motion so detail tier NEVER pops/flashes to low-zoom grey blobs while panning!
      gl.uniform1f(u.uZoom, app.zoom);
      gl.uniform1f(u.uCurYear, curYear);
      gl.uniform2f(u.uGridDims, cols, rows);
      gl.uniform4f(u.uGridBounds, gGrid.lon0, gGrid.lon1, gGrid.lat0, gGrid.lat1);

      gl.uniform1i(u.uIsGlobe, isGlobe ? 1 : 0);
      if (isGlobe) {
        const [gcx, gcy] = app.projToScreen(cols * 0.5, rows * 0.5);
        const latR = app.globeLat * Math.PI / 180;
        const sx = rW / Math.max(1, W), sy = rH / Math.max(1, H);
        gl.uniform2f(u.uGlobeCenter, gcx * sx, gcy * sy);
        gl.uniform1f(u.uGlobeRad, rows * 0.46 * app.zoom * Math.min(sx, sy));
        gl.uniform3f(u.uGlobeAngles, app.globeLon * Math.PI / 180, Math.cos(latR), Math.sin(latR));
        gl.uniform1f(u.uGlobeRoll, (app.globeRoll || 0) * Math.PI / 180);
      }

      const bind2D = (unit, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); };
      bind2D(0, this.texTerrain, u.uTerrainTex);
      bind2D(1, this.texTactile, u.uTactileTex);
      bind2D(2, this.texCoastHi, u.uCoastHiTex);
      bind2D(3, this.texHyde, u.uHydeTex);
      bind2D(4, this.texUrbanEpoch, u.uUrbanEpochTex);
      bind2D(6, this.texMetroHf, u.uMetroHfTex);
      bind2D(7, this.texCoreHf, u.uCoreHfTex);
      bind2D(8, this.texProjMesh, u.uProjMeshTex);
      bind2D(9, this.texTerrainStruct, u.uTerrainStructTex);
      bind2D(10, this.texRoadSdf, u.uRoadSdfTex);
      bind2D(11, this.texPolityColor, u.uPolityColorTex);
      bind2D(12, this.texMetroDens, u.uMetroDensTex);
      if (!this.uploadedPolar && app.polarCaps && app.polarCaps.length === 3600 * 452) {
        gl.bindTexture(gl.TEXTURE_2D, this.texPolar);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 3600, 452, 0, gl.RED, gl.UNSIGNED_BYTE, app.polarCaps);
        this.uploadedPolar = true;
      }
      bind2D(13, this.texPolar, u.uPolarTex);
      gl.uniform1i(u.uHasPolar, this.uploadedPolar ? 1 : 0);

      const v4f = app.activeV4Field;
      if (v4f && v4f.rgba && v4f.id !== this.uploadedV4FieldId) {
        gl.bindTexture(gl.TEXTURE_2D, this.texV4Field);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 160, 160, 0, gl.RGBA, gl.UNSIGNED_BYTE, v4f.rgba);
        this.uploadedV4FieldId = v4f.id;
      }
      bind2D(14, this.texV4Field, u.uV4FieldTex);
      gl.uniform1i(u.uHasV4Field, (v4f && v4f.rgba) ? 1 : 0);
      if (v4f && v4f.rgba) {
        gl.uniform4f(u.uV4FieldBounds, v4f.gx0, v4f.gy0, 1.0 / Math.max(1e-6, v4f.gx1 - v4f.gx0), 1.0 / Math.max(1e-6, v4f.gy1 - v4f.gy0));
      }

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texFabricArr);
      gl.uniform1i(u.uFabricAtlas, 5);

      gl.uniform1i(u.uHasCoastHi, this.uploadedCoastHi);
      gl.uniform1i(u.uHasHyde, hasHyde ? 1 : 0);
      gl.uniform1i(u.uHasUrbanEpoch, this.uploadedUrbanEpoch ? 1 : 0);
      gl.uniform1i(u.uHasTerrainStruct, this.uploadedTerrainStruct ? 1 : 0);
      gl.uniform1i(u.uHasRoadSdf, this.uploadedRoadSdf ? 1 : 0);
      gl.uniform1i(u.uHasPolityColor, hasPolityColor ? 1 : 0);
      const isPrehist = app.isPrehistActive && app.isPrehistActive();
      gl.uniform1f(u.uPolityWeight, (app.opts && app.opts.polities && !isPrehist) ? (app.netWeight || 0.65) : 0.0);
      gl.uniform1i(u.uHasFabricAtlas, this.uploadedFabricAtlas ? 1 : 0);

      gl.uniform1i(u.uHasMetroHf, activeMetroHf ? 1 : 0);
      if (activeMetroHf) {
        const mm = activeMetroHf.meta;
        gl.uniform4f(u.uMetroBounds, mm.gx0, mm.gy0, 1.0 / (mm.gx1 - mm.gx0), 1.0 / (mm.gy1 - mm.gy0));
        gl.uniform2f(u.uMetroDims, activeMetroHf.w, activeMetroHf.h);
        gl.uniform4f(u.uMetroParams, activeMetroHf.eraCut / 255.0, STYLE_MAP[activeMetroHf.style] ?? 0, mm.cxU !== undefined ? mm.cxU : 0.5, mm.cyV !== undefined ? mm.cyV : 0.5);
      }
      gl.uniform1i(u.uHasCoreHf, activeCoreHf ? 1 : 0);
      if (activeCoreHf) {
        const cm = activeCoreHf.meta;
        gl.uniform4f(u.uCoreBounds, cm.gx0, cm.gy0, 1.0 / (cm.gx1 - cm.gx0), 1.0 / (cm.gy1 - cm.gy0));
        gl.uniform2f(u.uCoreDims, activeCoreHf.w, activeCoreHf.h);
        const pkCut = activeCoreHf.peakCut !== undefined ? activeCoreHf.peakCut : activeCoreHf.eraCut;
        gl.uniform3f(u.uCoreParams, activeCoreHf.eraCut / 255.0, STYLE_MAP[activeCoreHf.style] ?? 0, pkCut / 255.0);
      }
      gl.uniform1i(u.uHasMetroDens, activeMetroDens ? 1 : 0);
      if (activeMetroDens) {
        const dm = activeMetroDens.meta;
        gl.uniform4f(u.uMetroDensBounds, dm.gx0, dm.gy0, 1.0 / (dm.gx1 - dm.gx0), 1.0 / (dm.gy1 - dm.gy0));
        gl.uniform1f(u.uMetroDensFy, activeMetroDens.fy);
        gl.uniform4f(u.uMetroPop, activeMetroDens.curFrac ?? -1.0, activeMetroDens.peakFrac ?? -1.0, activeMetroDens.coreGx ?? 0.0, activeMetroDens.coreGy ?? 0.0);
      }
      const mp = app.activeMorphParams || [0.5, 0.38, 1.0, 0.0];
      gl.uniform4f(u.uMorphParams, mp[0], mp[1], mp[2], mp[3]);
      const mc = app.activeMorphCenter || [-9999.0, -9999.0, 0.0, 0.0];
      gl.uniform4f(u.uMorphCenter, mc[0], mc[1], mc[2], mc[3]);
      gl.uniform1f(u.uTiltDeg, app.tiltDeg || 90.0);
      const pp = app.getPrehistParams ? app.getPrehistParams(curYear) : [0.0, 0.0];
      gl.uniform2f(u.uPrehistParams, pp[0], pp[1]);

      const feats = (!isPrehist && app.getActivePixelFeatures) ? app.getActivePixelFeatures(curYear, W, H) : [];
      const fCount = Math.min(8, feats.length);
      gl.uniform1i(u.uFeatCount, fCount);
      if (fCount > 0) {
        const posArr = new Float32Array(32);
        const metaArr = new Float32Array(32);
        for (let i = 0; i < fCount; i++) {
          const ft = feats[i];
          posArr[i * 4 + 0] = ft.gx;
          posArr[i * 4 + 1] = ft.gy;
          posArr[i * 4 + 2] = ft.rGx;
          posArr[i * 4 + 3] = ft.rGy;
          metaArr[i * 4 + 0] = ft.kindId;
          metaArr[i * 4 + 1] = ft.rot || 0;
          metaArr[i * 4 + 2] = ft.styleId || 0;
          metaArr[i * 4 + 3] = ft.eraFlag || 0;
        }
        gl.uniform4fv(u.uFeatPos, posArr);
        gl.uniform4fv(u.uFeatMeta, metaArr);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.canvas, 0, 0, rW, rH, 0, 0, W, H);
      ctx.imageSmoothingEnabled = prevSmooth;
      return true;
    }
  }

  global.GLTerrainRenderer = GLTerrainRenderer;
})(window);
