// WebGL2 GPU Fractal Earth + 10m Coastline + HYDE + Contiguous 2-Tier OSM Heightfield Renderer
// Runs the entire per-pixel terrain, forest, field, harbour & heightfield pipeline on the GPU (< 2ms/frame = 60-120fps!)
// Blits directly into AtlasApp's staticFrameCanvas so 100% of Canvas 2D overlays (rivers, polities, labels) work unchanged!
(function (global) {
  "use strict";

  const MESH_N = 32;
  const MAX_LIVE_TILES = 8;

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

  // Core data textures
  uniform sampler2D uTerrainTex;    // 1800x675 RGBA8 (land, elev, biome, rough)
  uniform sampler2D uTactileTex;    // 1800x675 RGBA8 (r, g, b, fPot)
  uniform usampler2D uCoastHiTex;   // 900x2700 R8UI packed 1-bit 7200x2700 mask
  uniform int uHasCoastHi;
  uniform sampler2D uHydeTex;       // 360x135 R8 (LINEAR)
  uniform int uHasHyde;
  uniform sampler2D uCityGravTex;   // 1800x675 R8 (LINEAR)
  uniform sampler2D uProjMeshTex;   // 33x33 RG32F (NEAREST)

  // Tier 1: Active Regional OSM mask (sharp unblurred urban + harbour)
  uniform usampler2D uRegionTex;    // WxH R8UI
  uniform int uHasRegion;
  uniform vec4 uRegionBounds;       // (gx0, gy0, invGx, invGy)
  uniform vec2 uRegionDims;         // (w, h)
  uniform int uRegionStyle;         // 0=med, 1=nweurope, 2=eastasia, 3=islamic, 4=southasia

  // Tier 2: Up to 8 Contiguous Web-Worker Live z=12 OSM Heightfield Tiles
  uniform highp sampler2DArray uLiveOsmTex; // 256x256x8 RG8 (R=mat/255, G=hgt/255)
  uniform int uLiveCount;
  uniform vec4 uLiveBounds[8];      // (gx0, gy0, invGx, invGy)
  uniform vec2 uLiveLonLat[8];      // (lonMid, latMid)

  // Flagship z=11 45km Metro Conurbation Heightfield (Rome+Tiber, London+Thames, Paris+Seine, etc.)
  uniform sampler2D uMetroHfTex;    // 400x260 RGBA8
  uniform int uHasMetroHf;
  uniform vec4 uMetroBounds;        // (gx0, gy0, invGx, invGy)
  uniform vec2 uMetroDims;          // (w, h)
  uniform vec4 uMetroParams;        // (eraCut/255, styleId, cxU, cyV)

  // Flagship z=14 Historic Core Heightfield (1 active core on top)
  uniform sampler2D uCoreHfTex;     // 320x220 RGBA8
  uniform int uHasCoreHf;
  uniform vec4 uCoreBounds;         // (gx0, gy0, invGx, invGy)
  uniform vec2 uCoreDims;           // (w, h)
  uniform vec2 uCoreParams;         // (eraCut/255, styleId)

  // Fast deterministic integer hash matching JS hash2()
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
    float a = hash2(ix, iy, seed);
    float b = hash2(ix + 1, iy, seed);
    float c = hash2(ix, iy + 1, seed);
    float d = hash2(ix + 1, iy + 1, seed);
    return mix(mix(a, b, ux), mix(c, d, ux), uy);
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

  void main() {
    // Quantized pixel-art screen coordinate (top-left origin matching Canvas 2D)
    vec2 qBot = floor(gl_FragCoord.xy / uPixStep) * uPixStep + uPixStep * 0.5;
    vec2 sxTop = vec2(qBot.x, uRes.y - qBot.y);

    vec2 g = sampleGridCoords(sxTop);
    float gx = g.x, gy = g.y;
    int cols = int(uGridDims.x), rows = int(uGridDims.y);

    // Outside projection or polar regions on 3D Globe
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
          vec3 ice = clamp(vec3(218.0 + sh, 228.0 + sh, 238.0 + sh * 0.6), 0.0, 255.0);
          outColor = vec4(ice / 255.0, 1.0);
          return;
        }
        float wv = pN2 * 8.0;
        outColor = vec4(clamp(vec3(18.0 + wv, 44.0 + wv, 74.0 + wv), 0.0, 255.0) / 255.0, 1.0);
        return;
      }
      if (uIsGlobe == 1) {
        outColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
      }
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

    // Tier 1 Regional OSM Harbour Carving + Sharp Urban Sample
    float regUrbBi = 0.0;
    if (uHasRegion == 1) {
      float ruf = (gx - uRegionBounds.x) * uRegionBounds.z;
      float rvf = (gy - uRegionBounds.y) * uRegionBounds.w;
      if (ruf >= 0.0 && ruf <= 1.0 && rvf >= 0.0 && rvf <= 1.0) {
        vec2 rf = clamp(vec2(ruf, rvf) * (uRegionDims - 1.0), vec2(0.0), uRegionDims - 1.001);
        ivec2 r0 = ivec2(floor(rf));
        vec2 tf = rf - vec2(r0);
        uint v00 = texelFetch(uRegionTex, r0, 0).r;
        uint v10 = texelFetch(uRegionTex, r0 + ivec2(1, 0), 0).r;
        uint v01 = texelFetch(uRegionTex, r0 + ivec2(0, 1), 0).r;
        uint v11 = texelFetch(uRegionTex, r0 + ivec2(1, 1), 0).r;
        float ocBi = mix(
          mix((v00 & 3u) == 2u ? 1.0 : 0.0, (v10 & 3u) == 2u ? 1.0 : 0.0, tf.x),
          mix((v01 & 3u) == 2u ? 1.0 : 0.0, (v11 & 3u) == 2u ? 1.0 : 0.0, tf.x),
          tf.y
        );
        float ocWob = ocBi + (fbm2 - 0.5) * 0.14 + (fbm3 - 0.5) * 0.08 + (fbm4 - 0.5) * 0.05;
        // ONLY carve narrow continental harbours/rias (Sydney Harbour, SF Bay, Tokyo Bay) embedded inside mainland (>= 3 coarse land neighbors),
        // NEVER erasing real 10m open-sea islands (Aegean Cyclades, Ionian, Caribbean, etc.)!
        if (ocWob > 0.58 && (l00 + l10 + l01 + l11) >= 2.5) coastVal = min(coastVal, 0.48 - (ocWob - 0.58) * 0.65);

        float u00 = float((v00 >> 2u) & 7u), u10 = float((v10 >> 2u) & 7u);
        float u01 = float((v01 >> 2u) & 7u), u11 = float((v11 >> 2u) & 7u);
        regUrbBi = mix(mix(u00, u10, tf.x), mix(u01, u11, tf.x), tf.y) / 7.0;
      }
    }

    // Ocean bathymetry
    if (coastVal < 0.48) {
      float shelf = clamp((coastVal - 0.05) / 0.43, 0.0, 1.0);
      float shelfStep = shelf > 0.72 ? 1.0 : (shelf > 0.36 ? 0.52 : 0.14);
      float mixS = shelf * 0.65 + shelfStep * 0.35;
      float wave = (fbm2 - 0.5) * 5.0 + (fbm5 - 0.5) * 4.0;
      vec3 sea = clamp(vec3(18.0 + mixS * 28.0 + wave, 44.0 + mixS * 54.0 + wave, 74.0 + mixS * 52.0 + wave), 0.0, 255.0);
      outColor = vec4(sea / 255.0, 1.0);
      return;
    }

    // Land biome RGB + forest potential strictly across land neighbors (with ±2 coastal rescue -> ZERO bare coastal strips!)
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
      if (cnt > 0.0) {
        acc /= cnt;
        col = acc.rgb;
        fPot = acc.a / 255.0;
      } else {
        col = vec3(92.0, 114.0, 68.0);
        fPot = 0.28;
      }
    }

    // NW-lit fractal micro-relief
    float slopeX = mix(t10.g - t00.g, t11.g - t01.g, fy) + (fbm2 - 0.5) * (1.8 + roughBi * 0.09);
    float slopeY = mix(t01.g - t00.g, t11.g - t10.g, fx) + (fbm1 - 0.5) * (1.8 + roughBi * 0.09);
    float microD = (fbm4 - 0.5) * 10.0 + (fbm5 - 0.5) * 9.0 + (fbm6 - 0.5) * 8.5 + (fbm7 - 0.5) * 7.5;
    float shade = clamp((-slopeX - slopeY) * 0.52 + (fbm3 - 0.5) * (6.0 + roughBi * 0.08) + microD, -28.0, 28.0);
    col += vec3(shade, shade * 0.96, shade * 0.84);

    // HYDE Historical Agricultural Clearance (with coastal non-zero rescue)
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

    // HYDE Woodland Canopy + Pixel Tree Crowns + NW Shadows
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

    // Organic Agricultural Field Patchwork (zoom >= 14x)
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

    // Historical city population gravity (strictly dated from world.nodes!)
    float histCityGrav = texture(uCityGravTex, vec2(gx, gy) / uGridDims).r;

    // TIER 1: Sharp, Unblurred, Historically-Gated Regional OSM Urban Substrate (NEVER disappears at high zoom!)
    if (regUrbBi > 0.05) {
      float eraAllow = 0.0;
      if (uCurYear < 1750.0) {
        eraAllow = histCityGrav > 0.06 ? min(1.0, (histCityGrav - 0.06) * 3.8) : 0.0;
      } else {
        float modProg = clamp((uCurYear - 1750.0) / 235.0, 0.0, 1.0);
        float eraThresh = 0.74 - modProg * 0.62;
        float orgU = regUrbBi + (fbm2 - 0.5) * 0.14 + (fbm3 - 0.5) * 0.07;
        if (orgU > eraThresh) eraAllow = min(1.0, (orgU - eraThresh) / 0.22);
        else if (histCityGrav > 0.06) eraAllow = min(1.0, (histCityGrav - 0.06) * 3.8);
      }
      float uBlend = min(0.88, eraAllow * (0.45 + regUrbBi * 0.45));
      if (uBlend > 0.03) {
        float mFreq = uZoom >= 350.0 ? 280.0 : (uZoom >= 120.0 ? 120.0 : 68.0);
        int txU = int(floor(gx * mFreq)), tyU = int(floor(gy * mFreq));
        float mH = hash2(txU, tyU, 577);
        float mNW = hash2(txU - 1, tyU - 1, 577);
        bool isMod = uCurYear >= 1935.0 && regUrbBi < 0.65 && hash2(txU >> 1, tyU >> 1, 521) > 0.52;
        vec3 uCol = styleRoofColor(uRegionStyle, mH > 0.52 ? 1 : 0, isMod);
        float mLit = (mH - mNW) * (uZoom >= 140.0 ? 28.0 : 18.0);
        uCol += vec3(mLit, mLit * 0.90, mLit * 0.78);
        col = mix(col, uCol, uBlend);
      }
    }

    // TIER 2: Contiguous Web-Worker Live z=12 OSM Heightfield Tiles (ZERO circular fade moats, subtle NW-lit heightfield!)
    if (uLiveCount > 0 && uZoom >= 160.0) {
      float liveVis = clamp((uZoom - 160.0) / 80.0, 0.0, 1.0);
      for (int li = 0; li < ${MAX_LIVE_TILES}; li++) {
        if (li >= uLiveCount) break;
        vec4 b = uLiveBounds[li];
        float uf = (gx - b.x) * b.z;
        float vf = (gy - b.y) * b.w;
        if (uf < 0.0 || uf >= 1.0 || vf < 0.0 || vf >= 1.0) continue;
        int lx = clamp(int(floor(uf * 256.0)), 0, 255);
        int ly = clamp(int(floor(vf * 256.0)), 0, 255);
        vec2 rg = texelFetch(uLiveOsmTex, ivec3(lx, ly, li), 0).rg * 255.0;
        int tMat = int(rg.r + 0.5);
        if (tMat > 0) {
          bool allowUrb = uCurYear >= 1945.0 ? true : (uCurYear >= 1820.0 ? (hClear > 0.08 || histCityGrav > 0.04) : (histCityGrav > 0.06));
          bool allowMot = uCurYear >= 1945.0;
          if (tMat == 1) {
            bool hiW = (((lx + ly) % 5) == 0 && hash2(lx, ly, 41) > 0.58);
            col = mix(col, hiW ? vec3(56.0, 114.0, 152.0) : vec3(34.0, 84.0, 124.0), liveVis);
          } else if (tMat == 2 && allowUrb) {
            bool isTr = hash2(lx, ly, 719) > 0.62;
            col = mix(col, isTr ? vec3(52.0, 86.0, 40.0) : vec3(84.0, 116.0, 62.0), liveVis * 0.85);
          } else if ((tMat == 3 && allowUrb) || (tMat == 4 && allowMot)) {
            float hNW = (lx > 0 && ly > 0) ? texelFetch(uLiveOsmTex, ivec3(lx - 1, ly - 1, li), 0).g * 10.2 : 0.0;
            float shS = hNW > 1.2 ? 0.72 : 1.0;
            vec3 sCol = uCurYear >= 1910.0 ? (tMat == 4 ? vec3(204.0, 202.0, 196.0) : vec3(194.0, 188.0, 178.0)) : vec3(216.0, 202.0, 170.0);
            col = mix(col, sCol * shS, liveVis);
          } else if ((tMat == 5 || tMat == 6) && allowUrb) {
            vec2 ll = uLiveLonLat[li];
            int st = (ll.x >= 98.0 && ll.y < 45.0) ? 2 : ((ll.y < 38.0 && ll.x >= -12.0 && ll.x <= 66.0) ? 3 : ((ll.x >= 66.0 && ll.x < 98.0 && ll.y < 35.0) ? 4 : ((ll.y < 44.5 && ll.x >= -10.0 && ll.x <= 42.0) ? 0 : 1)));
            bool isMod = uCurYear >= 1935.0 && hash2(lx >> 1, ly >> 1, 521) > 0.54;
            float hVal = rg.g / 25.0;
            float hNW = (lx > 0 && ly > 0) ? texelFetch(uLiveOsmTex, ivec3(lx - 1, ly - 1, li), 0).g * 10.2 : hVal;
            float hSE = (lx < 255 && ly < 255) ? texelFetch(uLiveOsmTex, ivec3(lx + 1, ly + 1, li), 0).g * 10.2 : hVal;
            vec3 cCol = styleRoofColor(st, (lx ^ ly) & 1, isMod);
            float mG = (hash2(int(floor(gx * 240.0)), int(floor(gy * 240.0)), 19) - 0.5) * 14.0;
            float lit = clamp((hVal - hNW) * 14.0 - (hSE - hVal) * 8.0, -28.0, 28.0);
            cCol += vec3(mG + lit, mG + lit * 0.92, mG * 0.8 + lit * 0.80);
            if (hNW > hVal + 0.9) cCol *= vec3(0.68, 0.68, 0.70);
            col = mix(col, cCol, liveVis);
          }
        }
        break;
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
              float microF = uZoom >= 350.0 ? 280.0 : 120.0;
              int mx = int(floor(gx * microF)), my = int(floor(gy * microF));
              float mH = hash2(mx, my, 577);
              float mNW = hash2(mx - 1, my - 1, 577);
              bool isOutMod = uCurYear >= 1915.0 && ep < 135.0 && hash2(hx >> 1, hy >> 1, 521) > 0.48;
              if (uZoom >= 350.0 && mH < 0.13) {
                mCol = uCurYear >= 1910.0 ? vec3(186.0, 180.0, 168.0) : vec3(206.0, 194.0, 164.0);
              } else {
                mCol = styleRoofColor(st, (mat == 8 || mH > 0.56) ? 1 : 0, isOutMod);
              }
              if (uZoom >= 250.0) {
                float mLit = (mH - mNW) * 26.0;
                mCol += vec3(mLit, mLit * 0.90, mLit * 0.78);
              }
            }
            float hNW = (hx > 0 && hy > 0) ? texelFetch(uMetroHfTex, ivec2(hx - 1, hy - 1), 0).g * 10.2 : hVal;
            float hSE = (hx < md.x - 1 && hy < md.y - 1) ? texelFetch(uMetroHfTex, ivec2(hx + 1, hy + 1), 0).g * 10.2 : hVal;
            float gr = (hash2(hx, hy, 29) - 0.5) * 10.0;
            float lit = clamp((hVal - hNW) * 14.0 - (hSE - hVal) * 8.0, -28.0, 28.0);
            mCol += vec3(gr + lit, gr + lit * 0.92, gr * 0.8 + lit * 0.80);
            if (hNW > hVal + 0.9) mCol *= vec3(0.68, 0.68, 0.70);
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
        float rDist = length((vec2(uf, vf) - 0.5) * 2.0) + (fbm2 - 0.5) * 0.24;
        float edgeFade = rDist <= 0.55 ? 1.0 : max(0.0, 1.0 - (rDist - 0.55) / 0.45);
        float coreVis = clamp((uZoom - 40.0) / 50.0, 0.0, 1.0);
        float eraCut = uCoreParams.x * 255.0;
        bool activeCore = (mat == 1) || (ep >= eraCut) || (mat == 5 && uCurYear >= 1950.0);
        if (edgeFade > 0.01 && activeCore && !(mat == 0 && rDist > 0.45)) {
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
        "uHydeTex", "uHasHyde", "uCityGravTex", "uProjMeshTex",
        "uRegionTex", "uHasRegion", "uRegionBounds", "uRegionDims", "uRegionStyle",
        "uLiveOsmTex", "uLiveCount", "uLiveBounds", "uLiveLonLat",
        "uMetroHfTex", "uHasMetroHf", "uMetroBounds", "uMetroDims", "uMetroParams",
        "uCoreHfTex", "uHasCoreHf", "uCoreBounds", "uCoreDims", "uCoreParams"
      ];
      for (const n of names) this.u[n] = gl.getUniformLocation(prog, n);

      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      this.texTerrain = this._mkTex(gl.NEAREST);
      this.texTactile = this._mkTex(gl.NEAREST);
      this.texCoastHi = this._mkTex(gl.NEAREST);
      this.texHyde = this._mkTex(gl.LINEAR);
      this.texCityGrav = this._mkTex(gl.LINEAR);
      this.texRegion = this._mkTex(gl.NEAREST);
      this.texMetroHf = this._mkTex(gl.NEAREST);
      this.texCoreHf = this._mkTex(gl.NEAREST);
      this.texProjMesh = this._mkTex(gl.NEAREST);

      // Live OSM 256x256x8 RG8 Texture2DArray
      this.texLiveArr = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texLiveArr);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RG8, 256, 256, MAX_LIVE_TILES);

      // Initialize dummy 1x1 textures so samplers are always complete
      const z1 = new Uint8Array(4);
      const u1 = new Uint8Array(1);
      gl.bindTexture(gl.TEXTURE_2D, this.texCoastHi);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 1, 1, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texRegion);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 1, 1, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texHyde);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texCityGrav);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, u1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMetroHf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);
      gl.bindTexture(gl.TEXTURE_2D, this.texCoreHf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, z1);

      this.meshData = new Float32Array((MESH_N + 1) * (MESH_N + 1) * 2);
      this.liveBoundsArr = new Float32Array(MAX_LIVE_TILES * 4);
      this.liveLonLatArr = new Float32Array(MAX_LIVE_TILES * 2);
      this.liveSlotVer = new Int32Array(MAX_LIVE_TILES);
      this.uploadedBase = false;
      this.uploadedCoastHi = false;
      this.uploadedHydeKey = "";
      this.uploadedGravKey = "";
      this.uploadedRegionId = "";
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

    render(app, ctx, W, H, curYear, activeRegions, activeLiveTiles, activeMetroHf, activeCoreHf, urbBoost) {
      if (!this.ready) return false;
      const gl = this.gl;
      if (this.canvas.width !== W || this.canvas.height !== H) {
        this.canvas.width = W;
        this.canvas.height = H;
      }

      const cols = app.cols, rows = app.rows;
      const gGrid = app.world.grid;

      // 1. One-time base terrain + tactileEarth upload
      if (!this.uploadedBase && app.terrain && app.tactileEarth) {
        gl.bindTexture(gl.TEXTURE_2D, this.texTerrain);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, app.terrain);
        gl.bindTexture(gl.TEXTURE_2D, this.texTactile);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, app.tactileEarth);
        this.uploadedBase = true;
      }
      if (!this.uploadedBase) return false;

      // 2. One-time 10m Natural Earth coastline upload (packed 900x2700 R8UI = 2.4 MB)
      if (!this.uploadedCoastHi && app.coastHiRes && app.coastHiRes.length === (cols * 4 * rows * 4) / 8) {
        gl.bindTexture(gl.TEXTURE_2D, this.texCoastHi);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, (cols * 4) >> 3, rows * 4, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, app.coastHiRes);
        this.uploadedCoastHi = true;
      }

      // 3. Interpolated HYDE clearance slice (updated only when curYear changes!)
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

      // 4. Historical city population gravity texture — splatted strictly at each dated city's true historical radius
      //    (NOT across 120km Voronoi cells, so 100 CE never lights up modern 2026 suburbs 40km outside Rome!)
      const gravKey = `${curYear}`;
      if (this.uploadedGravKey !== gravKey && app.world && app.world.nodes) {
        this.uploadedGravKey = gravKey;
        const nG = cols * rows;
        if (!this._gravBuf || this._gravBuf.length !== nG) this._gravBuf = new Uint8Array(nG);
        const dst = this._gravBuf;
        dst.fill(0);
        const nodes = app.world.nodes;
        for (let ni = 0; ni < nodes.length; ni++) {
          const nd = nodes[ni];
          if (app.isSynth && app.isSynth[nd.id]) continue;
          if (nd.fy != null && curYear < nd.fy) continue;
          if (nd.ty != null && curYear > nd.ty) continue;
          const popK = app.getCityUrbanK(nd.id, curYear);
          if (popK < 4) continue;
          // True historical urban footprint radius in 22km grid cells (e.g. 950k Rome -> ~0.75 cell = 16km, 45k Londinium -> ~0.26 cell = 5.5km)
          const rad = Math.max(0.18, Math.min(0.85, Math.pow(popK, 0.30) * 0.095));
          const rI = Math.ceil(rad + 1.0);
          const cx = nd.gx, cy = nd.gy;
          const y0 = Math.max(0, Math.floor(cy - rI)), y1 = Math.min(rows - 1, Math.ceil(cy + rI));
          const x0 = Math.max(0, Math.floor(cx - rI)), x1 = Math.min(cols - 1, Math.ceil(cx + rI));
          for (let yy = y0; yy <= y1; yy++) {
            const dy = yy - cy;
            const rowOff = yy * cols;
            for (let xx = x0; xx <= x1; xx++) {
              const d = Math.hypot(xx - cx, dy);
              if (d >= rad + 0.5) continue;
              const val = Math.round(Math.max(0, Math.min(1, 1.0 - d / (rad + 0.5))) * 255);
              if (val > dst[rowOff + xx]) dst[rowOff + xx] = val;
            }
          }
        }
        gl.bindTexture(gl.TEXTURE_2D, this.texCityGrav);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, dst);
      }

      // 5. Tier 1 Active Region OSM mask (uploaded lazily only when region changes)
      const reg = activeRegions.length ? activeRegions[0] : null;
      if (reg && this.uploadedRegionId !== reg.id) {
        this.uploadedRegionId = reg.id;
        gl.bindTexture(gl.TEXTURE_2D, this.texRegion);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, reg.w, reg.h, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, reg.buf);
      }

      // 6. Tier 2 Contiguous Live z=12 OSM Heightfield Tiles (uploaded lazily per slot)
      const liveCnt = Math.min(MAX_LIVE_TILES, activeLiveTiles.length);
      if (liveCnt > 0) {
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texLiveArr);
        for (let i = 0; i < liveCnt; i++) {
          const lt = activeLiveTiles[i];
          this.liveBoundsArr[i * 4] = lt.gx0;
          this.liveBoundsArr[i * 4 + 1] = lt.gy0;
          this.liveBoundsArr[i * 4 + 2] = lt.invGx;
          this.liveBoundsArr[i * 4 + 3] = lt.invGy;
          this.liveLonLatArr[i * 2] = lt.lonMid;
          this.liveLonLatArr[i * 2 + 1] = lt.latMid;
          if (this.liveSlotVer[i] !== lt.version) {
            this.liveSlotVer[i] = lt.version;
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RG, gl.UNSIGNED_BYTE, lt.rg);
          }
        }
      }

      // 7. Flagship z=11 45km Metro + z=14 Historic Core Heightfields (uploaded lazily only when key changes)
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

      // 8. Per-frame 33x33 projection mesh upload (skipped on 3D Globe which computes exact sphere inverse on GPU!)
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

      // Draw full-screen quantized fractal pixel-art quad!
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
      bind2D(4, this.texCityGrav, u.uCityGravTex);
      bind2D(5, this.texRegion, u.uRegionTex);
      bind2D(7, this.texCoreHf, u.uCoreHfTex);
      bind2D(8, this.texProjMesh, u.uProjMeshTex);
      bind2D(9, this.texMetroHf, u.uMetroHfTex);

      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texLiveArr);
      gl.uniform1i(u.uLiveOsmTex, 6);

      gl.uniform1i(u.uHasCoastHi, this.uploadedCoastHi ? 1 : 0);
      gl.uniform1i(u.uHasHyde, hasHyde ? 1 : 0);
      gl.uniform1i(u.uHasRegion, reg ? 1 : 0);
      if (reg) {
        const rm = reg.meta;
        gl.uniform4f(u.uRegionBounds, rm.gx0, rm.gy0, 1.0 / (rm.gx1 - rm.gx0), 1.0 / (rm.gy1 - rm.gy0));
        gl.uniform2f(u.uRegionDims, reg.w, reg.h);
        gl.uniform1i(u.uRegionStyle, STYLE_MAP[reg.style] ?? 1);
      }
      gl.uniform1i(u.uLiveCount, liveCnt);
      if (liveCnt > 0) {
        gl.uniform4fv(u.uLiveBounds, this.liveBoundsArr);
        gl.uniform2fv(u.uLiveLonLat, this.liveLonLatArr);
      }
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
