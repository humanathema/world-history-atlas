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
  uniform vec2 uCoreParams;                 // (eraCut/255, styleId)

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
      float nx = (sxTop.x - uGlobeCenter.x) / uGlobeRad;
      float ny = -(sxTop.y - uGlobeCenter.y) / uGlobeRad;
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

  float eraEpochCutoff6(float yr) {
    if (yr <= 500.0)  return 54.0;
    if (yr <= 1500.0) return mix(54.0, 38.0, (yr - 500.0) / 1000.0);
    if (yr <= 1800.0) return mix(38.0, 29.0, (yr - 1500.0) / 300.0);
    if (yr <= 1920.0) return mix(29.0, 14.0, (yr - 1800.0) / 120.0);
    return mix(14.0, 4.0, clamp((yr - 1920.0) / 100.0, 0.0, 1.0));
  }

  uint fetchEpochByte(int hx, int hy, int cols4, int rows4) {
    int cx = clamp(hx, 0, cols4 - 1);
    int cy = clamp(hy, 0, rows4 - 1);
    uvec2 rg = texelFetch(uUrbanEpochTex, ivec2(cx >> 1, cy), 0).rg;
    return ((cx & 1) == 0) ? rg.r : rg.g;
  }

  void main() {
    vec2 qBot = floor(gl_FragCoord.xy / uPixStep) * uPixStep + uPixStep * 0.5;
    vec2 sxTop = vec2(qBot.x, uRes.y - qBot.y);

    vec2 g = sampleGridCoords(sxTop);
    float gx = g.x, gy = g.y;
    int cols = int(uGridDims.x), rows = int(uGridDims.y);

    if (gx < -500.0 || gy < -500.0 || gx < 0.0 || gx >= uGridDims.x - 1.0 || gy < 0.0 || gy >= uGridDims.y - 1.0) {
      if (uIsGlobe == 1 && gx >= 0.0 && gx < uGridDims.x - 1.0 && gy > -500.0) {
        float latP = uGridBounds.z + gy * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);
        float lonP = uGridBounds.x + gx * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
        float pN = sNoise(gx, gy, 0.08, 41) - 0.5;
        float pN2 = sNoise(gx, gy, 0.24, 67) - 0.5;
        bool isGreenland = latP > 74.5 && latP < 83.4 && lonP > -58.0 && lonP < -14.0 && (pN * 6.0 + latP < 83.0);
        bool isArcticIce = latP > 82.0 + pN * 5.0 || isGreenland;
        bool isAntarctica = latP < -68.5 + pN * 7.0 + sin(lonP * 0.052) * 3.2;
        if (isArcticIce || isAntarctica) {
          float sh = pN2 * 22.0 + (isAntarctica ? 8.0 : 0.0);
          outColor = vec4(clamp(vec3(218.0 + sh, 228.0 + sh, 238.0 + sh * 0.6), 0.0, 255.0) / 255.0, 1.0);
          return;
        }
        float wv = pN2 * 8.0;
        outColor = vec4(clamp(vec3(18.0 + wv, 44.0 + wv, 74.0 + wv), 0.0, 255.0) / 255.0, 1.0);
        return;
      }
      if (uIsGlobe == 1) { outColor = vec4(0.0); return; }
      outColor = vec4(18.0 / 255.0, 42.0 / 255.0, 69.0 / 255.0, 1.0);
      return;
    }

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
    if (uHasCoastHi == 1) {
      float hgx = gx * 4.0, hgy = gy * 4.0;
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

    float fbm1 = sNoise(gx, gy, 2.8, 41);
    float fbm2 = sNoise(gx, gy, 7.5, 67);
    float fbm3 = sNoise(gx, gy, 18.0, 97);
    float fbm4 = uZoom >= 12.0 ? sNoise(gx, gy, 52.0, 131) : 0.5;
    float fbm5 = uZoom >= 38.0 ? sNoise(gx, gy, 160.0, 173) : 0.5;
    float fbm6 = uZoom >= 110.0 ? sNoise(gx, gy, 480.0, 227) : 0.5;
    float fbm7 = uZoom >= 320.0 ? sNoise(gx, gy, 1450.0, 281) : 0.5;

    float coastVal = (uHasCoastHi == 1)
      ? (landBi + (fbm1 - 0.5) * 0.065 + (fbm2 - 0.5) * 0.055 + (fbm3 - 0.5) * 0.038
         + (fbm4 - 0.5) * 0.024 + (fbm5 - 0.5) * 0.015 + (fbm6 - 0.5) * 0.009 + (fbm7 - 0.5) * 0.005)
      : (landBi + (fbm1 - 0.5) * 0.24 + (fbm2 - 0.5) * 0.11 + (fbm3 - 0.5) * 0.062
         + (fbm4 - 0.5) * 0.036 + (fbm5 - 0.5) * 0.020 + (fbm6 - 0.5) * 0.011 + (fbm7 - 0.5) * 0.006);

    if (coastVal < 0.48) {
      float shelf = clamp((coastVal - 0.05) / 0.43, 0.0, 1.0);
      float shelfStep = shelf > 0.72 ? 1.0 : (shelf > 0.36 ? 0.52 : 0.14);
      float mixS = shelf * 0.65 + shelfStep * 0.35;
      float wave = (fbm2 - 0.5) * 5.0 + (fbm5 - 0.5) * 4.0;
      vec3 sea = clamp(vec3(18.0 + mixS * 28.0 + wave, 44.0 + mixS * 54.0 + wave, 74.0 + mixS * 52.0 + wave), 0.0, 255.0);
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
    float elevBi = mix(mix(t00.g, t10.g, fx), mix(t01.g, t11.g, fx), fy);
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

    // NW-lit fractal micro-relief
    float slopeX = mix(t10.g - t00.g, t11.g - t01.g, fy) + (fbm2 - 0.5) * (1.8 + roughBi * 0.09);
    float slopeY = mix(t01.g - t00.g, t11.g - t10.g, fx) + (fbm1 - 0.5) * (1.8 + roughBi * 0.09);
    float microD = (fbm4 - 0.5) * 10.0 + (fbm5 - 0.5) * 9.0 + (fbm6 - 0.5) * 8.5 + (fbm7 - 0.5) * 7.5;
    float shade = clamp((-slopeX - slopeY) * 0.52 + (fbm3 - 0.5) * (6.0 + roughBi * 0.08) + microD, -28.0, 28.0);
    col += vec3(shade, shade * 0.96, shade * 0.84);

    // HYDE Historical Agricultural Clearance
    float hClear = 0.0;
    if (uHasHyde == 1) {
      vec2 huv = (vec2(gx, gy) + vec2(fbm1 - 0.5, fbm2 - 0.5) * 3.2) / uGridDims;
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

    // Woodland Canopy + Pixel Tree Crowns + NW Shadows
    bool isForested = false;
    if (fPot > 0.10) {
      float locCut = 0.24 + hClear * 0.56;
      float canopyEdge = (fbm4 - 0.5) * 0.09 + (fbm5 - 0.5) * 0.06 + (fbm6 - 0.5) * 0.04;
      float fVal = fPot + (fbm1 - 0.5) * 0.28 + (fbm2 - 0.5) * 0.14 + canopyEdge;
      if (fVal > locCut) {
        isForested = true;
        float depth = min(1.0, (fVal - locCut) / 0.22);
        float crown = (fbm3 - 0.5) * 20.0 + (fbm2 - 0.5) * 14.0 + (fbm4 - 0.5) * 16.0 + (fbm5 - 0.5) * 14.0 + (fbm6 - 0.5) * 12.0;
        if (uZoom >= 45.0) {
          float tFreq = uZoom >= 600.0 ? 480.0 : (uZoom >= 180.0 ? 220.0 : 95.0);
          int tx = int(floor(gx * tFreq)), ty = int(floor(gy * tFreq));
          float tC = hash2(tx, ty, 719);
          float tNW = hash2(tx - 1, ty - 1, 719);
          if (tC > 0.64) crown += 15.0;
          else if (tNW > 0.64) crown -= 18.0;
        }
        vec3 fCol = vec3(44.0 + crown * 0.75 + shade * 0.35, 76.0 + crown * 0.95 + shade * 0.45, 38.0 + crown * 0.55 + shade * 0.28);
        col = mix(col, fCol, 0.58 + 0.36 * depth);
      } else {
        float nwStep = uZoom >= 38.0 ? 0.018 : 0.065;
        float fValNW = fPot + (sNoise(gx - nwStep, gy - nwStep, 2.8, 41) - 0.5) * 0.28 + (sNoise(gx - nwStep, gy - nwStep, 7.5, 67) - 0.5) * 0.14 + canopyEdge;
        if (fValNW > locCut) col *= vec3(0.76, 0.78, 0.76);
      }
    }

    float lonHere = uGridBounds.x + gx * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
    float latHere = uGridBounds.z + gy * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);

    // Organic Agricultural Field Patchwork
    float fieldFade = clamp((uZoom - 12.0) / 26.0, 0.0, 1.0);
    if (!isForested && fieldFade > 0.02 && roughBi < 96.0 && elevBi < 178.0 && hClear > 0.06) {
      float fieldFreq = uZoom >= 240.0 ? 28.0 : (uZoom >= 80.0 ? 15.0 : 8.5);
      float wx = gx * fieldFreq + (fbm1 - 0.5) * 2.6 + (fbm2 - 0.5) * 0.9;
      float wy = gy * fieldFreq + (fbm2 - 0.5) * 2.6 - (fbm1 - 0.5) * 0.9;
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
          float axis = ((plotType & 1) == 1) ? lx : ly;
          float furrow = (((int(axis * 12.0) & 1) == 1) ? 6.0 : -6.0) + (fbm6 - 0.5) * 8.0;
          pCol += vec3(furrow, furrow * 0.95, furrow * 0.8);
        }
        float fBlend = fieldFade * (isHedge ? (0.44 * hedgeFade) : 0.36);
        col = mix(col, pCol + vec3(shade * 0.45, shade * 0.45, shade * 0.38), fBlend);
      }
    }

    // ========================================================================================================
    // UNIFIED LAYER 1 + LAYER 2: 7200x2700 EVOLVING URBAN EPOCH + REAL OSM HIGHWAY/RING-ROAD SKELETON + FABRIC ATLAS
    // Fine-grained non-uniform conurbations laced with real white/stone motorways, M25/Peripherique rings & trunks!
    // ========================================================================================================
    if (uHasUrbanEpoch == 1) {
      int cols4 = cols * 4, rows4 = rows * 4;
      float ugx = gx * 4.0, ugy = gy * 4.0;
      int ux0 = int(floor(ugx)), uy0 = int(floor(ugy));
      float ufx = ugx - float(ux0), ufy = ugy - float(uy0);
      uint p00 = fetchEpochByte(ux0, uy0, cols4, rows4);
      uint p10 = fetchEpochByte(ux0 + 1, uy0, cols4, rows4);
      uint p01 = fetchEpochByte(ux0, uy0 + 1, cols4, rows4);
      uint p11 = fetchEpochByte(ux0 + 1, uy0 + 1, cols4, rows4);

      float epBi = mix(
        mix(float(p00 & 63u), float(p10 & 63u), ufx),
        mix(float(p01 & 63u), float(p11 & 63u), ufx),
        ufy
      );
      uint rdHere = (ufx < 0.5 ? (ufy < 0.5 ? p00 : p01) : (ufy < 0.5 ? p10 : p11)) >> 6u;
      // Road-driven urban influence from real OSM motorway/trunk/primary bits (bits 6..7 of urban_epoch.bin!)
      float rdBi = mix(
        mix(float(p00 >> 6u), float(p10 >> 6u), ufx),
        mix(float(p01 >> 6u), float(p11 >> 6u), ufx),
        ufy
      ) / 3.0;
      float eraCut = eraEpochCutoff6(uCurYear);
      // Real road corridors pull urbanisation outward into crisp linear tendrils; non-road wedges stay lush green!
      float rdBoost = (uCurYear >= 1820.0 && epBi > 0.4) ? (rdBi * 12.0) : 0.0;
      float epOrg = epBi + rdBoost + (fbm2 - 0.5) * 4.5 + (fbm3 - 0.5) * 3.0 + (fbm4 - 0.5) * 2.0;

      if (epBi > 0.4 && epOrg >= eraCut) {
        float density = clamp((epOrg - eraCut) / 18.0, 0.0, 1.0);
        int regSt = (lonHere >= 98.0 && latHere < 45.0) ? 2
          : ((latHere < 38.0 && lonHere >= -12.0 && lonHere <= 66.0) ? 3
          : ((lonHere >= 66.0 && lonHere < 98.0 && latHere < 35.0) ? 4
          : ((latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0) ? 0 : 1)));

        if (uHasFabricAtlas == 1 && uZoom >= 420.0) {
          // Only ramp in 1140-texel/unit heightfield fabric once uZoom >= 420x (eliminates Nyquist TV-static aliasing at 100x-400x!)
          float fabVis = clamp((uZoom - 420.0) / 140.0, 0.0, 1.0);
          int fabSlot = (uCurYear >= 1935.0 && density < 0.48) ? 5 : regSt;
          vec2 fuvRaw = vec2(gx, gy) * 4.45;
          ivec2 dCell = ivec2(floor(fuvRaw * 2.0));
          int rotId = int(hash2(dCell.x, dCell.y, 821) * 4.0) & 3;
          vec2 offJ = vec2(hash2(dCell.x, dCell.y, 823), hash2(dCell.x, dCell.y, 827));
          vec2 lf = fract(fuvRaw * 2.0);
          vec2 rlf = rotId == 0 ? lf : (rotId == 1 ? vec2(lf.y, 1.0 - lf.x) : (rotId == 2 ? vec2(1.0 - lf.x, 1.0 - lf.y) : vec2(1.0 - lf.y, lf.x)));
          ivec2 tc = ivec2(mod(floor((rlf * 0.5 + offJ) * 256.0), 256.0));
          vec4 fp = texelFetch(uFabricAtlas, ivec3(tc, fabSlot), 0) * 255.0;
          int fMat = int(fp.r + 0.5);
          float hVal = fp.g / 25.0;
          float blkDens = fp.b / 255.0;
          float blkVar = fp.a / 255.0;

          bool built = (density > 0.52) ? true : ((fMat == 3 || fMat == 4 || fMat == 2) ? (density > 0.20) : (blkDens >= (1.0 - density) * 0.92));
          if (built) {
            vec3 fCol;
            if (fMat == 2) {
              fCol = vec3(212.0, 198.0, 164.0);
            } else if (fMat == 3 || fMat == 4 || fMat == 5) {
              fCol = uCurYear >= 1900.0 ? vec3(204.0, 198.0, 184.0) : vec3(220.0, 208.0, 174.0);
            } else if (fMat == 6 || fMat == 0) {
              bool isTr = hash2(tc.x, tc.y, 719) > 0.64;
              fCol = isTr ? vec3(52.0, 86.0, 40.0) : vec3(84.0, 116.0, 62.0);
            } else {
              bool isModR = (fabSlot == 5) || (uCurYear >= 1940.0 && density < 0.55 && blkVar > 0.55);
              fCol = styleRoofColor(regSt, fMat == 8 ? 1 : 0, isModR);
            }
            ivec2 tcNW = (tc + 255) & 255;
            ivec2 tcSE = (tc + 1) & 255;
            ivec2 tcNW2 = (tc + 254) & 255;
            float hNW = texelFetch(uFabricAtlas, ivec3(tcNW, fabSlot), 0).g * 10.2;
            float hSE = texelFetch(uFabricAtlas, ivec3(tcSE, fabSlot), 0).g * 10.2;
            float hNW2 = texelFetch(uFabricAtlas, ivec3(tcNW2, fabSlot), 0).g * 10.2;
            float gr = (hash2(tc.x, tc.y, 19) - 0.5) * 12.0;
            float lit = clamp((hVal - hNW) * 15.0 - (hSE - hVal) * 9.0, -32.0, 32.0);
            fCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
            if (hNW > hVal + 0.9 || hNW2 > hVal + 2.3) fCol *= vec3(0.66, 0.66, 0.68);
            float fMix = clamp(density * 1.55, 0.0, 1.0) * fabVis;
            if (fabVis < 0.99) {
              vec3 satCol = styleRoofColor(regSt, 0, uCurYear >= 1940.0 && density < 0.55);
              float sLit = (hash2(int(floor(gx * 72.0)), int(floor(gy * 72.0)), 521) - 0.5) * 20.0;
              col = mix(col, satCol + vec3(sLit, sLit * 0.92, sLit * 0.85), clamp(density * 0.82, 0.0, 0.82) * (1.0 - fabVis));
            }
            col = mix(col, fCol, fMix);
          }
        } else {
          // Multi-Scale Quantized Pixel-Art Fractal Urbanism (ZERO blurry grey blobs, ZERO static!)
          // Mirrors Google Earth's exact interplay of deep green canopy/parks and crisp silver-grey road-implied urban fabric!
          // 1. Scale-locked structural pixel grid (~2-4 screen px per structural cell at every zoom!)
          float sFreq = uZoom < 30.0 ? 28.0 : (uZoom < 75.0 ? 64.0 : (uZoom < 170.0 ? 140.0 : 280.0));
          int sxU = int(floor(gx * sFreq)), syU = int(floor(gy * sFreq));
          float sH = hash2(sxU, syU, 577);
          float sNW = hash2(sxU - 1, syU - 1, 577);

          // 2. Implied branching arterial/street skeleton (fractal ridge lines + real OSM road influence)
          float ridgeA = 1.0 - abs(fbm4 * 2.0 - 1.0);
          float ridgeB = 1.0 - abs(fbm5 * 2.0 - 1.0);
          float artWeb = max(pow(ridgeA, 4.0), pow(ridgeB, 4.0) * 0.85);
          bool onArtery = (artWeb > 0.68 && density > 0.16) || (rdBi > 0.62 && artWeb > 0.42);

          // 3. Crisp fractal threshold + internal green park/woodland pockets punching cleanly through!
          float parkPocket = fbm3 * 0.52 + fbm4 * 0.48;
          float fracEdge = density + (fbm3 - 0.5) * 0.52 + (fbm4 - 0.5) * 0.36 + (fbm5 - 0.5) * 0.24 + artWeb * 0.28 + rdBi * 0.22;
          bool inGreenGap = (!onArtery) && (parkPocket > 0.48 + density * 0.34);

          if (fracEdge > 0.44 && !inGreenGap) {
            // Crisp quantized pixel-art urban block / arterial!
            vec3 uCol;
            if (uCurYear >= 1900.0 && (regSt == 1 || regSt == 2)) {
              // Cool Google-Earth silver-grey concrete (brighter along implied arteries & dense downtown cores)
              uCol = onArtery ? vec3(186.0, 186.0, 180.0)
                : mix(vec3(128.0, 134.0, 124.0), vec3(168.0, 170.0, 166.0), clamp(density * 1.15, 0.0, 1.0));
            } else if (regSt == 0) {
              uCol = onArtery ? vec3(198.0, 186.0, 158.0) : mix(vec3(148.0, 124.0, 98.0), vec3(182.0, 118.0, 86.0), density);
            } else if (regSt == 3) {
              uCol = onArtery ? vec3(204.0, 190.0, 156.0) : mix(vec3(166.0, 148.0, 118.0), vec3(194.0, 168.0, 130.0), density);
            } else {
              uCol = onArtery ? vec3(188.0, 182.0, 166.0) : mix(vec3(134.0, 130.0, 118.0), vec3(164.0, 154.0, 140.0), density);
            }
            // Crisp NW-lit pixel-art micro-heightfield contrast hinting at underlying street blocks!
            float mLit = (sH - sNW) * 28.0;
            uCol += vec3(mLit, mLit * 0.96, mLit * 0.90);
            if (sNW > sH + 0.38) uCol *= vec3(0.76, 0.76, 0.78);
            float uBlend = onArtery ? 0.82 : clamp(0.58 + density * 0.30, 0.0, 0.86);
            col = mix(col, uCol, uBlend);
          } else if (fracEdge > 0.34 && inGreenGap) {
            // Subtle darker wooded park/tree-canopy interplay inside urban gaps (deepens green-vs-grey contrast!)
            col *= vec3(0.86, 0.92, 0.84);
          }
        }
      }
    }

    // Flagship z=11 45km Metro Conurbation Heightfield (Rome+Tiber, London+Thames, Paris+Seine, Constantinople+Bosphorus!)
    if (uHasMetroHf == 1 && uZoom >= 4.0) {
      float uf = (gx - uMetroBounds.x) * uMetroBounds.z;
      float vf = (gy - uMetroBounds.y) * uMetroBounds.w;
      if (uf >= 0.0 && uf <= 1.0 && vf >= 0.0 && vf <= 1.0) {
        ivec2 md = ivec2(uMetroDims);
        int hx = clamp(int(floor(uf * uMetroDims.x)), 0, md.x - 1);
        int hy = clamp(int(floor(vf * uMetroDims.y)), 0, md.y - 1);
        vec4 px = texelFetch(uMetroHfTex, ivec2(hx, hy), 0) * 255.0;
        int mat = int(px.r + 0.5);
        float hVal = px.g / 25.0;
        float ep = px.b;
        float rdEra = px.a;
        float eraCut = uMetroParams.x * 255.0;
        bool ok = (mat > 0);
        if (mat == 5 && uCurYear < 1950.0) ok = false;
        if (mat == 4 && (ep < eraCut - 8.0 || uCurYear < 1650.0)) ok = false;
        if (mat == 3) {
          if (rdEra > 0.5 && rdEra < 1.5 && (ep < eraCut - 16.0 || uCurYear < 1200.0)) ok = false;
          if (rdEra < 0.5 && (ep < eraCut - 42.0 || uCurYear < -300.0)) ok = false;
        }
        if ((mat == 7 || mat == 8 || mat == 2) && ep < eraCut) ok = false;
        if (mat == 6 && ep < eraCut - 22.0) ok = false;

        if (ok) {
          float edgeD = min(min(uf, 1.0 - uf), min(vf, 1.0 - vf)) + (fbm2 - 0.5) * 0.08;
          float boxFade = edgeD >= 0.14 ? 1.0 : max(0.0, edgeD / 0.14);
          float edgeFade = boxFade;
          if (mat != 1 && !(mat == 3 && rdEra < 0.5)) {
            float rNorm = length(vec2((uf - uMetroParams.z) / 0.50, (vf - uMetroParams.w) / 0.46)) + (fbm2 - 0.5) * 0.24 + (fbm3 - 0.5) * 0.09;
            float radFade = rNorm <= 0.56 ? 1.0 : max(0.0, 1.0 - (rNorm - 0.56) / 0.44);
            edgeFade = min(radFade, boxFade);
          }
          float metroVis = clamp((uZoom - 3.5) / 6.5, 0.0, 1.0);
          if (edgeFade > 0.01) {
            int st = int(uMetroParams.y + 0.5);
            vec3 mCol;
            if (mat == 1) {
              bool hiW = (((hx + hy) % 5) == 0 && hash2(hx, hy, 41) > 0.58);
              mCol = hiW ? vec3(56.0, 114.0, 152.0) : vec3(34.0, 84.0, 124.0);
            } else if (mat == 2) mCol = vec3(198.0, 186.0, 152.0);
            else if (mat == 5) mCol = vec3(210.0, 216.0, 224.0);
            else if (mat == 3) mCol = uCurYear >= 1900.0 ? vec3(210.0, 204.0, 188.0) : vec3(220.0, 208.0, 174.0);
            else if (mat == 4) mCol = uCurYear >= 1900.0 ? vec3(190.0, 186.0, 176.0) : vec3(204.0, 192.0, 164.0);
            else if (mat == 6) {
              float tF = uZoom >= 600.0 ? 480.0 : 180.0;
              bool isTr = hash2(int(floor(gx * tF)), int(floor(gy * tF)), 719) > 0.62;
              mCol = isTr ? vec3(52.0, 86.0, 40.0) : vec3(84.0, 116.0, 62.0);
            } else {
              // Rationally extend city_hf's exact 18m pixel-art heightfield architecture DIRECTLY inside metro_hf's real OSM blocks,
              // aligned to radial/diagonal street bearings (atan(vf-cyV, uf-cxU)) so outer palazzos & townhouses follow diagonal streets naturally!
              if (uZoom >= 140.0) {
                float radAng = atan(vf - uMetroParams.w, uf - uMetroParams.z) + (hash2(hx >> 3, hy >> 3, 911) - 0.5) * 0.45;
                float cA = cos(radAng), sA = sin(radAng);
                vec2 rotG = vec2(gx * cA - gy * sA, gx * sA + gy * cA);
                ivec2 pC = ivec2(floor(rotG * 1140.0));
                // Group into organic 3x3 / 4x3 building footprints with 1-texel warm stone/grey alley underlay between blocks!
                ivec2 bCell = pC >> 2;
                ivec2 bLoc = pC & 3;
                float bHash = hash2(bCell.x, bCell.y, 577);
                bool mergeX = hash2(bCell.x >> 1, bCell.y, 619) > 0.52 && (bCell.x & 1) == 1;
                bool mergeY = hash2(bCell.x, bCell.y >> 1, 631) > 0.52 && (bCell.y & 1) == 1;
                bool isAlley = ((!mergeX && bLoc.x == 0) || (!mergeY && bLoc.y == 0));
                bool isGarden = !isAlley && bHash < (ep < 140.0 ? 0.24 : 0.10);
                // Compute true 3D heightfield value (0.3 on stone alley, 0.8 on garden, 2.5..5.6 on roofs) + NW/SE neighbors!
                float hHere = isAlley ? 0.3 : (isGarden ? 0.8 : (2.4 + bHash * 3.2 + (bLoc.x == 2 && bLoc.y == 2 ? 0.7 : 0.0)));
                ivec2 pNW = pC - ivec2(1, 1);
                ivec2 bNW = pNW >> 2, lNW = pNW & 3;
                float bhNW = hash2(bNW.x, bNW.y, 577);
                bool mXNW = hash2(bNW.x >> 1, bNW.y, 619) > 0.52 && (bNW.x & 1) == 1;
                bool mYNW = hash2(bNW.x, bNW.y >> 1, 631) > 0.52 && (bNW.y & 1) == 1;
                bool aNW = ((!mXNW && lNW.x == 0) || (!mYNW && lNW.y == 0));
                float fhNW = aNW ? 0.3 : (bhNW < (ep < 140.0 ? 0.24 : 0.10) ? 0.8 : (2.4 + bhNW * 3.2 + (lNW.x == 2 && lNW.y == 2 ? 0.7 : 0.0)));
                ivec2 pSE = pC + ivec2(1, 1);
                ivec2 bSE = pSE >> 2, lSE = pSE & 3;
                float bhSE = hash2(bSE.x, bSE.y, 577);
                bool mXSE = hash2(bSE.x >> 1, bSE.y, 619) > 0.52 && (bSE.x & 1) == 1;
                bool mYSE = hash2(bSE.x, bSE.y >> 1, 631) > 0.52 && (bSE.y & 1) == 1;
                bool aSE = ((!mXSE && lSE.x == 0) || (!mYSE && lSE.y == 0));
                float fhSE = aSE ? 0.3 : (bhSE < (ep < 140.0 ? 0.24 : 0.10) ? 0.8 : (2.4 + bhSE * 3.2 + (lSE.x == 2 && lSE.y == 2 ? 0.7 : 0.0)));

                if (isAlley) {
                  mCol = uCurYear >= 1900.0 ? vec3(204.0, 198.0, 184.0) : vec3(216.0, 204.0, 172.0);
                } else if (isGarden) {
                  bool isTr = hash2(pC.x, pC.y, 719) > 0.58;
                  mCol = isTr ? vec3(52.0, 86.0, 40.0) : vec3(84.0, 116.0, 62.0);
                } else {
                  bool isOutMod = uCurYear >= 1925.0 && ep < 135.0 && hash2(bCell.x, bCell.y, 521) > 0.46;
                  mCol = styleRoofColor(st, (mat == 8 || bHash > 0.55) ? 1 : 0, isOutMod);
                }
                float gr = (hash2(pC.x, pC.y, 19) - 0.5) * 12.0;
                float fLit = clamp((hHere - fhNW) * 14.0 - (fhSE - hHere) * 8.0, -30.0, 30.0);
                mCol += vec3(gr + fLit, gr + fLit * 0.92, gr * 0.8 + fLit * 0.80);
                if (fhNW > hHere + 0.9) mCol *= vec3(0.66, 0.66, 0.68);
              } else {
                bool isOutMod = uCurYear >= 1915.0 && ep < 135.0 && hash2(hx >> 1, hy >> 1, 521) > 0.48;
                mCol = styleRoofColor(st, mat == 8 ? 1 : 0, isOutMod);
                float hNW = (hx > 0 && hy > 0) ? texelFetch(uMetroHfTex, ivec2(hx - 1, hy - 1), 0).g * 10.2 : hVal;
                float hSE = (hx < md.x - 1 && hy < md.y - 1) ? texelFetch(uMetroHfTex, ivec2(hx + 1, hy + 1), 0).g * 10.2 : hVal;
                float gr = (hash2(hx, hy, 29) - 0.5) * 10.0;
                float lit = clamp((hVal - hNW) * 14.0 - (hSE - hVal) * 8.0, -28.0, 28.0);
                mCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
                if (hNW > hVal + 0.9) mCol *= vec3(0.68, 0.68, 0.70);
              }
            }
            col = mix(col, mCol, edgeFade * metroVis);
          }
        }
      }
    }

    // Flagship z=14 Historic Core Heightfield seamlessly layered on top (Rome, London, Paris, Constantinople, etc.)
    if (uHasCoreHf == 1 && uZoom >= 40.0) {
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
        float rDist = length((vec2(uf, vf) - 0.5) * 2.0) + (fbm2 - 0.5) * 0.18;
        // Keep iconic historic monuments (Colosseum, Forum, Circus Maximus, Pantheon, Hagia Sophia, etc. -> mat==2)
        // and the inner historic core permanently locked (rDist <= 0.74 -> edgeFade = 1.0) so they NEVER disappear or get swallowed by generic fabric!
        bool isLandmark = (mat == 2) || (hVal >= 4.8 && rDist < 0.85);
        float edgeFade = isLandmark ? 1.0 : (rDist <= 0.72 ? 1.0 : max(0.0, 1.0 - (rDist - 0.72) / 0.28));
        float coreVis = clamp((uZoom - 40.0) / 50.0, 0.0, 1.0);
        float eraCut = uCoreParams.x * 255.0;
        bool activeCore = isLandmark || (mat == 1) || (ep >= eraCut) || (mat == 5 && uCurYear >= 1950.0);
        if (edgeFade > 0.01 && activeCore && !(mat == 0 && rDist > 0.52)) {
          int st = int(uCoreParams.y + 0.5);
          vec3 cCol;
          if (mat == 1) {
            bool hiW = (((hx + hy) % 5) == 0 && hash2(hx, hy, 41) > 0.58);
            cCol = hiW ? vec3(56.0, 114.0, 152.0) : vec3(34.0, 84.0, 124.0);
          } else if (mat == 2) cCol = vec3(212.0, 198.0, 164.0);
          else if (mat == 3 || mat == 4 || mat == 5) cCol = uCurYear >= 1900.0 ? vec3(204.0, 198.0, 184.0) : vec3(220.0, 208.0, 174.0);
          else if (mat == 6 || mat == 0) {
            bool isTr = hash2(hx, hy, 719) > 0.64;
            cCol = isTr ? vec3(52.0, 86.0, 40.0) : vec3(84.0, 116.0, 62.0);
          } else {
            cCol = styleRoofColor(st, mat == 8 ? 1 : 0, false);
          }
          float hNW = (hx > 0 && hy > 0) ? texelFetch(uCoreHfTex, ivec2(hx - 1, hy - 1), 0).g * 10.2 : hVal;
          float hSE = (hx < cd.x - 1 && hy < cd.y - 1) ? texelFetch(uCoreHfTex, ivec2(hx + 1, hy + 1), 0).g * 10.2 : hVal;
          float hNW2 = (hx > 1 && hy > 1) ? texelFetch(uCoreHfTex, ivec2(hx - 2, hy - 2), 0).g * 10.2 : hVal;
          float gr = (hash2(hx, hy, 19) - 0.5) * 12.0;
          float lit = clamp((hVal - hNW) * 15.0 - (hSE - hVal) * 9.0, -32.0, 32.0);
          cCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
          if (hNW > hVal + 0.9 || hNW2 > hVal + 2.3) cCol *= vec3(0.66, 0.66, 0.68);
          col = mix(col, cCol, edgeFade * coreVis);
        }
      }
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
        "uIsGlobe", "uGlobeCenter", "uGlobeRad", "uGlobeAngles",
        "uTerrainTex", "uTactileTex", "uCoastHiTex", "uHasCoastHi",
        "uHydeTex", "uHasHyde", "uProjMeshTex",
        "uUrbanEpochTex", "uHasUrbanEpoch",
        "uFabricAtlas", "uHasFabricAtlas",
        "uMetroHfTex", "uHasMetroHf", "uMetroBounds", "uMetroDims", "uMetroParams",
        "uCoreHfTex", "uHasCoreHf", "uCoreBounds", "uCoreDims", "uCoreParams"
      ];
      for (const n of names) this.u[n] = gl.getUniformLocation(prog, n);

      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      this.texTerrain = this._mkTex(gl.NEAREST);
      this.texTactile = this._mkTex(gl.NEAREST);
      this.texCoastHi = this._mkTex(gl.NEAREST);
      this.texHyde = this._mkTex(gl.LINEAR);
      this.texUrbanEpoch = this._mkTex(gl.NEAREST);
      this.texMetroHf = this._mkTex(gl.NEAREST);
      this.texCoreHf = this._mkTex(gl.NEAREST);
      this.texProjMesh = this._mkTex(gl.NEAREST);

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
      gl.bindTexture(gl.TEXTURE_2D, this.texMetroHf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);
      gl.bindTexture(gl.TEXTURE_2D, this.texCoreHf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);

      this.meshData = new Float32Array((MESH_N + 1) * (MESH_N + 1) * 2);
      this.uploadedBase = false;
      this.uploadedCoastHi = false;
      this.uploadedUrbanEpoch = false;
      this.uploadedFabricAtlas = false;
      this.uploadedHydeKey = "";
      this.uploadedMetroKey = "";
      this.uploadedCoreKey = "";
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

    render(app, ctx, W, H, curYear, activeMetroHf, activeCoreHf) {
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

      if (!this.uploadedCoastHi && app.coastHiRes && app.coastHiRes.length === (cols * 4 * rows * 4) / 8) {
        gl.bindTexture(gl.TEXTURE_2D, this.texCoastHi);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, (cols * 4) >> 3, rows * 4, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, app.coastHiRes);
        this.uploadedCoastHi = true;
      }

      // Layer 1: Upload ONE global 7200x2700 urban_epoch.bin packed as 3600x2700 RG8UI (fits <= 4096 on ALL GPUs!)
      if (!this.uploadedUrbanEpoch && app.urbanEpoch && app.urbanEpoch.length === cols * 4 * rows * 4) {
        gl.bindTexture(gl.TEXTURE_2D, this.texUrbanEpoch);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, cols * 2, rows * 4, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, app.urbanEpoch);
        this.uploadedUrbanEpoch = true;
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

      gl.viewport(0, 0, W, H);
      gl.useProgram(this.prog);
      gl.bindVertexArray(this.vao);

      const u = this.u;
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uPixStep, W > 2200 ? 3.0 : 2.0);
      gl.uniform1f(u.uZoom, app.zoom);
      gl.uniform1f(u.uCurYear, curYear);
      gl.uniform2f(u.uGridDims, cols, rows);
      gl.uniform4f(u.uGridBounds, gGrid.lon0, gGrid.lon1, gGrid.lat0, gGrid.lat1);

      gl.uniform1i(u.uIsGlobe, isGlobe ? 1 : 0);
      if (isGlobe) {
        const [gcx, gcy] = app.projToScreen(cols * 0.5, rows * 0.5);
        const latR = app.globeLat * Math.PI / 180;
        gl.uniform2f(u.uGlobeCenter, gcx, gcy);
        gl.uniform1f(u.uGlobeRad, rows * 0.46 * app.zoom);
        gl.uniform3f(u.uGlobeAngles, app.globeLon * Math.PI / 180, Math.cos(latR), Math.sin(latR));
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

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texFabricArr);
      gl.uniform1i(u.uFabricAtlas, 5);

      gl.uniform1i(u.uHasCoastHi, this.uploadedCoastHi ? 1 : 0);
      gl.uniform1i(u.uHasHyde, hasHyde ? 1 : 0);
      gl.uniform1i(u.uHasUrbanEpoch, this.uploadedUrbanEpoch ? 1 : 0);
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
        gl.uniform2f(u.uCoreParams, activeCoreHf.eraCut / 255.0, STYLE_MAP[activeCoreHf.style] ?? 0);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(this.canvas, 0, 0);
      return true;
    }
  }

  global.GLTerrainRenderer = GLTerrainRenderer;
})(window);
