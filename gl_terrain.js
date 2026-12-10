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
  uniform vec4 uMorphParams;                // (axisRad, gridness, blkScale, isPort) from 64-city empirical study
  uniform vec4 uMorphCenter;                // (centerGx, centerGy, planType, cbdRadiusG) — 4-byte city plan DNA!
  uniform float uTiltDeg;                   // Discrete 2.5D tilt angle: 90 (top-down), 60, 45, 30 (oblique)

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
      float dx = (sxTop.x - uGlobeCenter.x) / uGlobeRad;
      float dy = -(sxTop.y - uGlobeCenter.y) / uGlobeRad;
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

  // Procedural Macro-Structures determined purely by (city density, era, terrain, cell hash) — 0 bytes stored!
  // Synthesizes: Oval Stadiums / Roman Amphitheatres, Civic Monuments/Palaces, CBD Commercial Towers,
  // Industrial Parks/Warehouses, and Suburban/Fringe Airports at realistic ~1.5 km spacing!
  vec3 evalMacroStructure(vec2 gPos, vec2 rotG, float dNorm, float curYear, float zoom, int regSt, float roughBi, vec3 bgCol, out bool hit) {
    hit = false;
    if (zoom < 140.0) return bgCol;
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

    // 2. CIVIC MONUMENT / CATHEDRAL / PALACE / PUBLIC BUILDING — selective dense core landmark (~6% of core cells)
    if (dNorm >= 0.56 && hKind >= 0.80 && hKind <= 0.86) {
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

    // 3. CBD COMMERCIAL SKYSCRAPER / LARGE OFFICE COMPLEXES (1905+, dense downtown core)
    if (curYear >= 1905.0 && dNorm >= 0.70 && hKind >= 0.42 && hKind < 0.72) {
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

    // 4. INDUSTRIAL PARKS & LOGISTICS WAREHOUSES (1860+, mid-ring, huge white/grey flat roofs + asphalt yards)
    if (curYear >= 1860.0 && dNorm >= 0.26 && dNorm <= 0.68 && hKind >= 0.16 && hKind < 0.38) {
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

  // 2-Level Through-Going Corridors + Oriented Neighborhood Quilt + Bright Rectangular Industrial Chunks!
  // - ZERO cracked-mud Voronoi cell outlines: macro Voronoi assigns neighborhood street angle & coherent land-use ONLY!
  // - Long, continuous, gently-curved through-going parkways (wooded green ribbons + expressway) & commercial boulevards!
  // - Punctuated by large crisp bright-white / blue-steel rectangular industrial & commercial complexes near junctions!
  vec3 evalDistrictQuiltCity(vec2 gPos, vec2 cFrame, float uPot, int regSt, bool isAmer, float curYear, float zoom, float fbm1, float fbm2, float fbm3, vec3 bgCol) {
    // 0. HIGH-GRIDNESS SURVEYED COLONIAL / ORTHOGONAL GRID CITIES (Palmerston North, Christchurch, Chicago, Toronto, Kyoto, Xi'an!)
    //    Draws razor-sharp, straight orthogonal avenues (~400m) + cross-streets (~110m) + street-aligned individual footprints
    //    locked to the city's exact measured axis uMorphParams.x (ZERO wiggly parkways, ZERO blue-steel blob carpets!)
    float gridness0 = clamp(uMorphParams.y, 0.0, 1.0);
    if (gridness0 >= 0.68 && curYear >= 1840.0 && zoom >= 160.0) {
      float cG = cos(uMorphParams.x), sG = sin(uMorphParams.x);
      vec2 relC = (uMorphCenter.x > -900.0) ? (gPos - uMorphCenter.xy) : gPos;
      vec2 gGrid = vec2(relC.x * cG - relC.y * sG, relC.x * sG + relC.y * cG);
      float blkM = clamp(uMorphParams.z, 0.65, 1.45);

      // 0a. CRUCIFIX CENTRAL SQUARE, TIGHT CBD CLUSTER & PARALLEL RAILWAY INDUSTRIAL ESTATE (Basic-Principles Town Genome!)
      bool isCrucifix = (uMorphCenter.z > 0.5 && uMorphCenter.z < 1.5 && uMorphCenter.x > -900.0);
      float distC = length(gGrid);
      // Tight central CBD cluster (~1.0 km around The Square) + tapering commercial arms along the 4 crucifix avenues!
      float cruxArmW = mix(0.018, 0.005, clamp(distC / 0.16, 0.0, 1.0));
      bool inCbdCore = isCrucifix && (distC < 0.036 || (min(abs(gGrid.x), abs(gGrid.y)) < cruxArmW && distC < 0.14));
      // Parallel Railway Corridor & Industrial Estate (~2.1 km NW of The Square along the grid axis, e.g. Tremaine Ave / NIMT!)
      float railDist = abs(gGrid.y + 0.088);
      bool onRailTrack = isCrucifix && (curYear >= 1875.0) && (railDist < 0.0045) && (abs(gGrid.x) < 0.28);
      bool inRailInd   = isCrucifix && (curYear >= 1910.0) && (railDist >= 0.0045 && railDist < 0.032) && (abs(gGrid.x) < 0.22);

      if (isCrucifix) {
        // Iconic tree-lined Central Square (e.g. Palmerston North's The Square / Christchurch Cathedral Square!)
        if (abs(gGrid.x) < 0.013 && abs(gGrid.y) < 0.013) {
          float sqBorder = max(abs(gGrid.x), abs(gGrid.y));
          if (sqBorder > 0.010) return mix(bgCol, vec3(208.0, 204.0, 194.0), 0.94);
          float trH = hash2(int(floor(gGrid.x * 900.0)), int(floor(gGrid.y * 900.0)), 719);
          if (length(gGrid) < 0.0038) return mix(bgCol, vec3(232.0, 226.0, 212.0), 0.96);
          return mix(bgCol, trH > 0.45 ? vec3(42.0, 96.0, 44.0) : vec3(74.0, 124.0, 58.0), 0.94);
        }
        // Railway corridor & marshalling yard (warm brown-tan gravel ballast + steel rail lines!)
        if (onRailTrack) {
          float tie = fract(gGrid.x * 480.0);
          vec3 rCol = (railDist < 0.0016) ? vec3(92.0, 86.0, 80.0) : (tie > 0.5 ? vec3(156.0, 132.0, 102.0) : vec3(138.0, 118.0, 92.0));
          return mix(bgCol, rCol, 0.92);
        }
        // The 4 Crucifix Grand Avenues radiating from The Square
        float cruxW = clamp(2.0 * uPixStep / max(zoom, 1.0), 0.0026, 0.007);
        if ((abs(gGrid.x) < cruxW || abs(gGrid.y) < cruxW) && distC < 0.28) {
          return mix(bgCol, vec3(206.0, 202.0, 192.0), 0.92);
        }
      }

      // Industrial Estate flanking the railway corridor: huge bright-white flat-roofed warehouse sheds + dark asphalt yards!
      if (inRailInd) {
        vec2 whP = gGrid * vec2(78.0, 115.0);
        vec2 wf = fract(whP);
        ivec2 wid = ivec2(floor(whP));
        float wH = hash2(wid.x, wid.y, 1129);
        if (wH > 0.34 && wf.x > 0.14 && wf.x < 0.86 && wf.y > 0.16 && wf.y < 0.84) {
          vec3 wCol = mix(vec3(206.0, 206.0, 200.0), vec3(238.0, 236.0, 230.0), wH);
          if (wf.x < 0.26 || wf.y < 0.28) wCol += vec3(12.0);
          else if (wf.x > 0.78 || wf.y > 0.76) wCol *= 0.74;
          return mix(bgCol, wCol, 0.92);
        }
        return mix(bgCol, vec3(126.0, 128.0, 122.0), 0.84);
      }

      // Major arterial avenues (~500 m spacing) & secondary cross-streets (~110 m spacing)
      vec2 aveP = gGrid * 20.0;
      vec2 aveF = fract(aveP);
      float aveW = clamp(1.4 * uPixStep / max(zoom / 20.0, 1.0), 0.032, 0.11);
      bool onAve = (aveF.x < aveW || aveF.y < aveW);
      if (onAve) {
        vec3 aveCol = inCbdCore ? vec3(198.0, 194.0, 184.0) : vec3(166.0, 166.0, 158.0);
        return mix(bgCol, aveCol, 0.84);
      }
      // Secondary street grid (~110 m blocks) with screen-space minimum street width (>= 1.2 px)
      float stFreq = 92.0 * blkM;
      vec2 stP = gGrid * stFreq;
      vec2 stF = fract(stP);
      ivec2 stId = ivec2(floor(stP));
      float blkH = hash2(stId.x, stId.y, 907);
      float stW = clamp(1.25 * uPixStep / max(zoom / stFreq, 1.0), 0.11, 0.22);
      bool onSt = (stF.x < stW || stF.y < stW);
      if (onSt) {
        vec3 stCol = inCbdCore ? vec3(168.0, 168.0, 162.0) : vec3(132.0, 136.0, 128.0);
        return mix(bgCol, stCol, 0.78);
      }
      // Block interior: occasional green sports park / school oval (~11%)!
      if (blkH < 0.11 && !inCbdCore) {
        vec3 pkCol = blkH < 0.05 ? vec3(166.0, 134.0, 74.0) : vec3(52.0, 96.0, 46.0); // Sports turf / dry summer park
        return mix(bgCol, pkCol, 0.82);
      }
      // 80%+ Fine-Grain Leafy Residential vs Tight Bright Commercial CBD Cluster!
      bool isCbd = inCbdCore || (!isCrucifix && uPot > 0.82);
      bool isCourt = (!isCbd) && (stF.x > 0.36 && stF.x < 0.78 && stF.y > 0.36 && stF.y < 0.78);
      if (isCourt) {
        // Lush leafy backyard gardens & trees inside residential blocks!
        float gH = hash2(stId.x * 3, stId.y * 3, 719);
        return mix(bgCol, gH > 0.45 ? vec3(44.0, 78.0, 38.0) : vec3(66.0, 94.0, 48.0), 0.84);
      }
      // Individual street-facing building footprints (4x3 residential house lots vs 2x2 large commercial buildings!)
      vec2 lotP = stP * (isCbd ? vec2(2.0, 2.0) : vec2(4.0, 3.0));
      vec2 lf = fract(lotP);
      ivec2 lid = ivec2(floor(lotP));
      float lH = hash2(lid.x, lid.y, 983);
      if (lf.x < 0.18 || lf.y < 0.18) {
        // Green side yards & driveway gaps between residential houses!
        return mix(bgCol, isCbd ? vec3(114.0, 116.0, 112.0) : vec3(54.0, 82.0, 44.0), 0.78);
      }
      vec3 rCol = isCbd
        ? mix(vec3(188.0, 190.0, 184.0), vec3(234.0, 232.0, 226.0), lH)
        : (lH > 0.74 ? mix(vec3(148.0, 92.0, 72.0), vec3(174.0, 112.0, 84.0), (lH - 0.74) / 0.26)
                     : (lH < 0.35 ? mix(vec3(84.0, 92.0, 86.0), vec3(114.0, 118.0, 112.0), lH / 0.35)
                                  : mix(vec3(122.0, 124.0, 116.0), vec3(156.0, 152.0, 144.0), (lH - 0.35) / 0.39)));
      if (lf.x < 0.32 || lf.y < 0.32) rCol += vec3(16.0, 15.0, 12.0);
      else if (lf.x > 0.80 || lf.y > 0.80) rCol *= vec3(0.72, 0.73, 0.76);
      return mix(bgCol, rCol, clamp(0.80 + uPot * 0.14, 0.0, 0.94));
    }

    // 1. LONG, CONTINUOUS THROUGH-GOING CORRIDORS (100% smooth C-infinity world space -> ZERO horizontal tile seams!)
    vec2 gRot = vec2(gPos.x * 0.94 - gPos.y * 0.34, gPos.x * 0.34 + gPos.y * 0.94);
    // Use 4.8 spacing so major corridors sit ~4-6 km apart (matching LIE / Sunrise Hwy / Southern State Pkwy!)
    vec2 corP = gRot * 4.8 + vec2(fbm1 - 0.5, fbm2 - 0.5) * 1.15 + vec2(fbm2 - 0.5, fbm3 - 0.5) * 0.35;
    float dThruX = abs(fract(corP.x) - 0.5);
    float dThruY = abs(fract(corP.y) - 0.5);
    int idxX = int(floor(corP.x));
    int idxY = int(floor(corP.y));
    float dMin = min(dThruX, dThruY);
    float dMax = max(dThruX, dThruY);
    bool isXCloser = dThruX < dThruY;
    float corSeed = isXCloser ? hash2(idxX, 17, 701) : hash2(idxY, 31, 709);

    // Screen-space aware road half-width: ALWAYS >= 1.25 pixel-art steps wide so corridors are 100% continuous at 134x!
    float pxInCor = (uPixStep * 0.65) / max(zoom / 4.8, 1.0);
    float rdHalfW = max(0.014, min(0.048, pxInCor));
    float pkwyHalfW = max(0.042, rdHalfW * 2.4);

    // Sweeping through-going Wooded Parkways (dark-green ribbons) & Commercial Boulevards
    // At macro zoom (134x), keep explicit road lines subtle so corridors are IMPLIED by the clustering of urban elements!
    float lineVis = clamp((zoom - 90.0) / 280.0, 0.25, 0.88);
    if (uPot > 0.24 && dMin < pkwyHalfW) {
      // Only large megacities (uPot > 0.58) get wide NYC-style wooded parkway ribbons; small/mid towns stay compact!
      bool isParkway = (uPot > 0.58) && (corSeed > 0.52) && (curYear >= 1900.0 || !isAmer);
      if (isParkway) {
        if (dMin < rdHalfW) {
          vec3 hwCol = curYear >= 1900.0 ? vec3(186.0, 182.0, 170.0) : vec3(200.0, 188.0, 158.0);
          return mix(bgCol, hwCol, lineVis);
        }
        // Long sinuous dark-green wooded parkway ribbon (like Southern State / Belt / Meadowbrook Pkwy!)
        float tP = hash2(int(floor(gPos.x * 200.0)), int(floor(gPos.y * 200.0)), 719);
        vec3 pkCol = tP > 0.46 ? vec3(32.0, 62.0, 30.0) : vec3(48.0, 78.0, 38.0);
        return mix(bgCol, pkCol, 0.72);
      } else {
        if (dMin < rdHalfW * 1.05) {
          vec3 bvCol = curYear >= 1900.0 ? vec3(196.0, 190.0, 178.0) : vec3(208.0, 196.0, 164.0);
          return mix(bgCol, bvCol, lineVis);
        }
        // Warm stone-taupe commercial strip & dense blocks clustering along the corridor (implies the corridor at 134x!)
        vec3 stripCol = curYear >= 1900.0 ? vec3(166.0, 160.0, 148.0) : vec3(182.0, 170.0, 142.0);
        return mix(bgCol, stripCol, 0.68);
      }
    }

    // 2. SMOOTH MACRO NEIGHBORHOOD QUILT (aligned to smooth corridor frame -> ZERO tile discontinuities!)
    vec2 mPos = gRot * 11.5 + vec2(fbm2 - 0.5, fbm3 - 0.5) * 0.55;
    vec4 vMac = voronoiBlock(mPos, 0.78);
    float dEdgeM = vMac.x;
    float dCenM  = vMac.y;
    ivec2 mCid   = ivec2(floor(vMac.z + 0.5), floor(vMac.w + 0.5));

    float dType = hash2(mCid.x, mCid.y, 733);
    float randAngM = hash2(mCid.x, mCid.y, 743) * 3.14159265;
    float dAng = mix(randAngM, uMorphParams.x, smoothstep(0.45, 0.85, clamp(uMorphParams.y, 0.0, 1.0)));
    float dSeed = hash2(mCid.x, mCid.y, 751);

    // Subtle road-aligned Voronoi arterial avenues (ONLY on ~42% of neighborhood seams — organic without stained-glass!)
    if (uPot > 0.34 && dEdgeM < 0.022 && dSeed > 0.58) {
      vec3 artCol = curYear >= 1900.0 ? vec3(178.0, 174.0, 162.0) : vec3(198.0, 186.0, 156.0);
      return mix(bgCol, artCol, 0.66);
    }

    // Coherent Macro Parks, Stream-Valley Greenbelts & Lakes (~12% of districts!)
    if (dType < 0.12 && uPot < 0.88 && dMin > 0.045) {
      if (dCenM < 0.18 && dSeed > 0.48) {
        return mix(bgCol, vec3(24.0, 52.0, 78.0), 0.84);
      }
      float tH = hash2(int(floor(gPos.x * 220.0)), int(floor(gPos.y * 220.0)), 719);
      vec3 gCol = tH > 0.46 ? vec3(34.0, 64.0, 32.0) : vec3(52.0, 82.0, 42.0);
      return mix(bgCol, gCol, 0.78);
    }

    // 3. LARGE BRIGHT RECTANGULAR COMMERCIAL / INDUSTRIAL / FACTORY CHUNKS
    //    Punctuate the urban fabric near major corridor intersections & inside industrial/commercial hubs!
    bool nearJunction = (dMin < 0.085 && dMax < 0.16);
    bool isIndZone = (dType >= 0.12 && dType < 0.25) || nearJunction || (uPot > 0.84 && dSeed > 0.48);
    float cA = cos(dAng), sA = sin(dAng);
    vec2 rotG = vec2(gPos.x * cA - gPos.y * sA, gPos.x * sA + gPos.y * cA);
    // Soften 1px micro-glitter at macro zooms (100x-240x) so suburbs read as cohesive warm Google-Earth taupe!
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

    // At street-footprint zoom (z >= 320x), render crisp individual rectangular street-aligned building footprints!
    if (zoom >= 320.0 && (gridnessG > 0.42 || isAmer || curYear >= 1880.0)) {
      float fpVis = clamp((zoom - 320.0) / 280.0, 0.0, 1.0);
      float fpFreq = 185.0 * blkScaleMul;
      vec2 bp = rotG * fpFreq * vec2(1.0, aspect.y > 1.5 ? 0.55 : 1.0);
      vec2 bf = fract(bp);
      ivec2 bid = ivec2(floor(bp));
      float bHash = hash2(bid.x, bid.y, 907);
      bool isStreet = (bf.x < 0.14 || bf.y < 0.14);
      bool isCourt = (!isStreet) && (bf.x > 0.36 && bf.x < 0.78 && bf.y > 0.36 && bf.y < 0.78) && (uPot < 0.84);
      if (isStreet) {
        vec3 stCol = curYear >= 1900.0 ? vec3(132.0, 136.0, 128.0) : vec3(198.0, 186.0, 156.0);
        return mix(bgCol, stCol, 0.80 * fpVis + 0.20);
      }
      if (isCourt) {
        vec3 cCol = (regSt == 0 || regSt == 3) ? vec3(176.0, 166.0, 138.0) : vec3(44.0, 76.0, 38.0);
        return mix(bgCol, cCol, 0.76);
      }
      // Subdivide block frontage into individual rectangular building footprints (3x2 parcels per block)
      vec2 lotP = bp * vec2(3.0, 2.0);
      vec2 lf = fract(lotP);
      ivec2 lid = ivec2(floor(lotP));
      float lHash = hash2(lid.x, lid.y, 983);
      float lKeep = hash2(lid.x, lid.y, 617);
      if (lf.x < 0.12 || lf.y < 0.12 || (isLeafy && lKeep < 0.36)) {
        // Side yard / alley gap between neighboring buildings
        vec3 gapCol = isLeafy ? vec3(48.0, 78.0, 42.0) : vec3(92.0, 96.0, 88.0);
        return mix(bgCol, gapCol, 0.72);
      }
      bool isEuroOld = (!isAmer) && (regSt == 0 || regSt == 1);
      bool isMod = (curYear >= 1900.0) && (isAmer || regSt == 2 || (!isEuroOld && curYear >= 1935.0));
      vec3 rCol;
      if (isEuroOld) {
        // Authentic European terracotta / clay-red tile roofs (Prague, Brussels, Berlin, Vienna, Rome, Czech towns!)
        // Even in 2020 CE, ~72% of European roofs remain warm terracotta/clay tile with ~28% slate-grey/brown infill!
        rCol = (curYear >= 1920.0 && lHash > 0.72)
          ? mix(vec3(108.0, 108.0, 106.0), vec3(148.0, 142.0, 134.0), (lHash - 0.72) / 0.28)
          : mix(vec3(144.0, 86.0, 68.0), vec3(188.0, 114.0, 84.0), lHash / 0.72);
      } else if (isMod) {
        rCol = mix(vec3(114.0, 116.0, 108.0), vec3(194.0, 190.0, 180.0), lHash);
      } else {
        rCol = styleRoofColor(regSt, lHash > 0.5 ? 1 : 0, false);
      }
      // NW sunlit roof bevel & SE drop shadow on each individual building footprint!
      if (lf.x < 0.26 || lf.y < 0.26) rCol += vec3(18.0, 17.0, 14.0);
      else if (lf.x > 0.82 || lf.y > 0.82) rCol *= vec3(0.72, 0.73, 0.76);
      return mix(bgCol, rCol, clamp(0.78 + uPot * 0.16, 0.0, 0.94));
    }

    float localJitter = isAmer ? (isLeafy ? 0.68 : 0.14)
      : (regSt == 2 ? 0.26 : (regSt == 3 ? 0.90 : (regSt == 0 ? 0.76 : 0.80)));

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
      vec3 stCol = curYear >= 1900.0 ? vec3(128.0, 134.0, 124.0) : vec3(196.0, 184.0, 154.0);
      return mix(bgCol, stCol, isLeafy ? 0.45 : 0.74);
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

  void main() {
    vec2 qBot = floor(gl_FragCoord.xy / uPixStep) * uPixStep + uPixStep * 0.5;
    vec2 sxTop = vec2(qBot.x, uRes.y - qBot.y);

    vec2 g = sampleGridCoords(sxTop);
    bool isTiltFacade = false;
    float tiltCos = 0.0;
    if (uTiltDeg < 89.0) {
      tiltCos = cos(uTiltDeg * 0.01745329);
      float maxLiftPx = min(76.0, (16.0 + log2(max(1.0, uZoom)) * 8.5) * tiltCos);
      float stepPx = maxLiftPx / 14.0;
      for (int stp = 14; stp >= 1; stp--) {
        float dy = float(stp) * stepPx;
        vec2 gc = sampleGridCoords(sxTop + vec2(0.0, dy));
        if (gc.x < 0.0 || gc.x >= uGridDims.x - 1.0 || gc.y < 0.0 || gc.y >= uGridDims.y - 1.0) continue;
        vec4 tc = texelFetch(uTerrainTex, ivec2(floor(gc)), 0) * 255.0;
        float hNorm = (tc.r > 1.5) ? clamp((tc.g - 10.0) / 185.0, 0.0, 1.0) : 0.0;
        // Also extrude flagship city_hf building & monument heights at street zoom!
        if (uHasCoreHf == 1 && uZoom >= 80.0) {
          float cuf = (gc.x - uCoreBounds.x) * uCoreBounds.z;
          float cvf = (gc.y - uCoreBounds.y) * uCoreBounds.w;
          if (cuf >= 0.0 && cuf <= 1.0 && cvf >= 0.0 && cvf <= 1.0) {
            ivec2 ccd = ivec2(uCoreDims);
            float cR = length((vec2(cuf, cvf) - 0.5) * 2.0);
            float cFeath = clamp(1.0 - max(0.0, cR - 0.56) / 0.40, 0.0, 1.0);
            float bH = texelFetch(uCoreHfTex, clamp(ivec2(floor(cuf * uCoreDims.x), floor(cvf * uCoreDims.y)), ivec2(0), ccd - 1), 0).g;
            hNorm = max(hNorm, bH * 0.85 * cFeath);
          }
        }
        float hPx = hNorm * maxLiftPx;
        if (hPx >= dy) {
          g = gc;
          isTiltFacade = (hPx - dy) > (stepPx * 0.65);
          break;
        }
      }
    }
    float gx = g.x, gy = g.y;
    int cols = int(uGridDims.x), rows = int(uGridDims.y);

    if (gx < -500.0 || gy < -500.0 || gx < 0.0 || gx >= uGridDims.x - 1.0 || gy < 0.0 || gy >= uGridDims.y - 1.0) {
      if (uIsGlobe == 1 && gx >= 0.0 && gx < uGridDims.x - 1.0 && gy > -500.0) {
        // Seamless 3D-sphere-projected polar cap (ZERO radial starburst spikes, ZERO rectangular Greenland wedge!)
        float latP = uGridBounds.z + gy * (uGridBounds.w - uGridBounds.z) / (uGridDims.y - 1.0);
        float lonP = uGridBounds.x + gx * (uGridBounds.y - uGridBounds.x) / (uGridDims.x - 1.0);
        float latR = latP * 0.01745329;
        float lonR = lonP * 0.01745329;
        // Polar stereographic / tangent plane coordinates (x, y) around the pole -> completely isotropic!
        float pRad = cos(latR) * 18.0;
        float px = pRad * cos(lonR);
        float py = pRad * sin(lonR);
        float pN1 = sNoise(px, py, 0.55, 41) - 0.5;
        float pN2 = sNoise(px, py, 1.85, 67) - 0.5;
        float pN3 = sNoise(px, py, 5.2, 97) - 0.5;
        // Smooth organic Greenland north-tip ellipsoid (centered ~78N, -40W) + natural Arctic pack ice & Antarctica
        float dGr = length(vec2((lonP + 38.0) * 0.055, (latP - 76.5) * 0.145));
        bool isGreenland = (latP > 74.5 && (dGr + pN1 * 0.35 + pN2 * 0.14) < 0.92);
        bool isArcticIce = isGreenland || (latP > 84.5 + pN1 * 3.8 + pN2 * 1.4);
        bool isAntarctica = latP < -67.5 + pN1 * 5.2 + pN2 * 2.0 + sin(lonR * 3.0) * 2.4;
        if (isArcticIce || isAntarctica) {
          float sh = pN2 * 18.0 + pN3 * 9.0 + (isAntarctica ? 8.0 : 0.0);
          outColor = vec4(clamp(vec3(216.0 + sh, 226.0 + sh, 238.0 + sh * 0.6), 0.0, 255.0) / 255.0, 1.0);
          return;
        }
        float wv = pN2 * 6.0 + pN3 * 3.0;
        outColor = vec4(clamp(vec3(20.0 + wv, 44.0 + wv, 76.0 + wv), 0.0, 255.0) / 255.0, 1.0);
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

    if (coastVal < 0.48 && !inCoreBox) {
      // Crisp Google-Earth deep coastal navy/slate water (tightened 1-2px dark-teal littoral edge, ZERO glowing cyan aura!)
      float shelf = clamp((coastVal - 0.32) / 0.16, 0.0, 1.0);
      float wave = (fbm2 - 0.5) * 4.0 + (fbm5 - 0.5) * 3.0;
      vec3 sea = clamp(vec3(22.0 + shelf * 14.0 + wave, 46.0 + shelf * 24.0 + wave, 78.0 + shelf * 20.0 + wave), 0.0, 255.0);

      // Scale-Aware, Clustered Maritime Ports, Container Terminals, Industrial Docks & Finger Piers (0 bytes stored!)
      if (inMetroDens && uZoom >= 140.0 && uMorphParams.w > 0.5 && uCurYear >= 1650.0) {
        float pmdu = (gx - uMetroDensBounds.x) * uMetroDensBounds.z;
        float pmdv = (gy - uMetroDensBounds.y) * uMetroDensBounds.w;
        vec2 duv = vec2(2.4 / 1024.0, 2.4 / 512.0);
        float wE = texture(uMetroDensTex, vec2(pmdu + duv.x, pmdv)).b;
        float wW = texture(uMetroDensTex, vec2(pmdu - duv.x, pmdv)).b;
        float wS = texture(uMetroDensTex, vec2(pmdu, pmdv + duv.y)).b;
        float wN = texture(uMetroDensTex, vec2(pmdu, pmdv - duv.y)).b;
        float wAvg = 0.25 * (wE + wW + wS + wN);
        vec2 wGrad = vec2(wE - wW, wS - wN);
        float gLen = length(wGrad);
        if (gLen > 0.08 && wAvg < 0.92 && wAvg > 0.14) {
          vec2 nrm = wGrad / gLen;
          // Channel-width guard: verify open water further out so narrow creeks/rivers NEVER get choked with piers!
          float wOpen = texture(uMetroDensTex, vec2(pmdu, pmdv) + nrm * duv * 2.2).b;
          float inlandDens = texture(uMetroDensTex, vec2(pmdu, pmdv) - nrm * duv * 1.15).r;
          // Coherent port-zone clustering: ~32% of urban waterfront forms discrete maritime/industrial port districts!
          float portCluster = sNoise(gx * 2.4, gy * 2.4, 1.0, 509);
          if (wOpen > 0.74 && inlandDens > 0.26 && portCluster > 0.56) {
            float pAng = floor(atan(nrm.y, nrm.x) / 0.785398 + 0.5) * 0.785398;
            vec2 qTng = vec2(-sin(pAng), cos(pAng));
            vec2 qNrm = vec2(cos(pAng), sin(pAng));
            float pFade = clamp((uZoom - 140.0) / 140.0, 0.0, 1.0) * mdEdgeFade;

            if (uCurYear >= 1965.0 && portCluster > 0.72 && wAvg < 0.74) {
              // 1. MODERN CONTAINER TERMINAL: broad reclaimed concrete quay apron + colorful stacked container rows!
              vec3 qCol = vec3(144.0, 146.0, 142.0);
              float cRow = fract(dot(vec2(gx, gy), qTng) * 260.0);
              float cCol = fract(dot(vec2(gx, gy), qNrm) * 260.0);
              float cId  = hash2(int(floor(dot(vec2(gx, gy), qTng) * 260.0)), int(floor(dot(vec2(gx, gy), qNrm) * 130.0)), 641);
              if (wAvg < 0.64 && cRow > 0.22 && cRow < 0.78 && cCol > 0.16 && cCol < 0.84) {
                qCol = cId < 0.30 ? vec3(178.0, 82.0, 68.0) : (cId < 0.58 ? vec3(68.0, 114.0, 154.0) : (cId < 0.80 ? vec3(196.0, 162.0, 92.0) : vec3(206.0, 206.0, 200.0)));
              } else if (wAvg > 0.66 && fract(dot(vec2(gx, gy), qTng) * 65.0) < 0.14) {
                qCol = vec3(224.0, 186.0, 96.0);
              }
              sea = mix(sea, qCol, pFade * 0.94);
            } else if (uCurYear >= 1840.0 && portCluster > 0.63 && wAvg < 0.72) {
              // 2. INDUSTRIAL BULK / WET-DOCK BASIN: wide stone/concrete piers + huge warehouse sheds!
              float along = dot(vec2(gx, gy), qTng) * 95.0;
              float ph = fract(along);
              if (ph > 0.22 && ph < 0.72) {
                vec3 dCol = vec3(150.0, 148.0, 142.0);
                if (ph > 0.32 && ph < 0.62 && wAvg < 0.62) dCol = vec3(208.0, 206.0, 198.0);
                else if (ph > 0.66) dCol *= 0.72;
                sea = mix(sea, dCol, pFade * 0.94);
              }
            } else {
              // 3. HISTORIC FINGER PIERS (1650+): properly spaced timber/concrete wharves with transit sheds
              float along = dot(vec2(gx, gy), qTng) * 165.0;
              float pierPhase = fract(along);
              float pierId = floor(along);
              float pierKeep = hash2(int(pierId), 509, 733);
              float pierLen = 0.58 + hash2(int(pierId), 733, 509) * 0.22;
              if (pierKeep > 0.38 && wAvg < pierLen && pierPhase > 0.28 && pierPhase < 0.54) {
                vec3 pierCol = uCurYear >= 1920.0 ? vec3(162.0, 160.0, 152.0) : vec3(144.0, 122.0, 94.0);
                if (pierPhase > 0.34 && pierPhase < 0.48 && wAvg < pierLen - 0.08) {
                  pierCol = uCurYear >= 1960.0 ? vec3(214.0, 208.0, 196.0) : vec3(168.0, 142.0, 112.0);
                } else if (pierPhase > 0.49) {
                  pierCol *= 0.70;
                }
                sea = mix(sea, pierCol, pFade * 0.94);
              }
            }
          }
        }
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

    // NW-lit fractal micro-relief + 1.5-level anisotropic ridge hillshading
    float slopeX = mix(t10.g - t00.g, t11.g - t01.g, fy) + (fbm2 - 0.5) * (1.8 + roughBi * 0.09);
    float slopeY = mix(t01.g - t00.g, t11.g - t10.g, fx) + (fbm1 - 0.5) * (1.8 + roughBi * 0.09);
    float microD = (fbm4 - 0.5) * 10.0 + (fbm5 - 0.5) * 9.0 + (fbm6 - 0.5) * 8.5 + (fbm7 - 0.5) * 7.5;
    float shade = clamp((-slopeX - slopeY) * 0.52 + ridgeShade + (fbm3 - 0.5) * (6.0 + roughBi * 0.08) + microD, -34.0, 34.0);
    col += vec3(shade, shade * 0.96, shade * 0.84);
    // Warm sunlit cleared valley floors vs cool shaded forested crests on folded belts!
    if (anisoBi > 0.22) {
      float valleyLift = clamp((0.32 - ridgeH) * 24.0, -10.0, 12.0) * anisoBi;
      col += vec3(valleyLift * 1.05, valleyLift * 0.95, valleyLift * 0.55);
    }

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

    // Woodland Canopy + Multi-Variant Vegetation (Native Montane Podocarp/Conifer Bush, Broadleaf, Subalpine Tussock & Alpine Rock!)
    bool isForested = false;
    if (fPot > 0.10) {
      // Cleared modern lowland plains open into pastures/fields while mountain ranges (Tararua, Southern Alps, Alps) stay densely bushed!
      float clearMul = (uCurYear >= 1820.0 && roughBi < 55.0) ? 0.94 : 0.56;
      float locCut = 0.24 + hClear * clearMul;
      float canopyEdge = (fbm4 - 0.5) * 0.09 + (fbm5 - 0.5) * 0.06 + (fbm6 - 0.5) * 0.04;
      // Mountain ranges & ridge crests get dense native bush canopy; valleys & plains clear to pasture!
      float mtnBushBoost = clamp((roughBi - 32.0) / 55.0, 0.0, 0.42);
      float ridgeForestBias = (anisoBi > 0.15) ? ((ridgeH - 0.24 * anisoBi) * 0.58) : 0.0;
      float fVal = fPot + mtnBushBoost + ridgeForestBias + (fbm1 - 0.5) * 0.26 + (fbm2 - 0.5) * 0.14 + canopyEdge;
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
        vec3 fCol = vec3(38.0 + crown * 0.70 + shade * 0.32, 68.0 + crown * 0.88 + shade * 0.42, 34.0 + crown * 0.50 + shade * 0.25);
        // Distinct elevation & slope-driven vegetation variants:
        // - Deep dark blue-green native podocarp/conifer bush on steep mountain ranges (Tararua, Ruahine, Southern Alps, Alps)
        // - Subalpine golden-olive tussock & scrub above treeline (Central Plateau / alpine meadows)
        // - Grey alpine rock & snowcaps on highest peaks
        if (elevBi > 135.0) {
          vec3 alpRock = vec3(132.0 + shade * 0.8, 134.0 + shade * 0.8, 130.0 + shade * 0.8);
          vec3 alpSnow = vec3(222.0 + shade * 0.4, 228.0 + shade * 0.4, 236.0 + shade * 0.3);
          fCol = mix(alpRock, alpSnow, clamp((elevBi - 145.0) / 38.0, 0.0, 1.0));
        } else if (elevBi > 98.0) {
          fCol = vec3(114.0 + crown * 0.45 + shade * 0.3, 108.0 + crown * 0.45 + shade * 0.3, 58.0 + crown * 0.3);
        } else if (roughBi > 44.0 || elevBi > 46.0) {
          fCol = vec3(18.0 + crown * 0.48 + shade * 0.28, 48.0 + crown * 0.68 + shade * 0.36, 26.0 + crown * 0.40 + shade * 0.22);
        }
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
          float axis = ((plotType & 1) == 1) ? lx : ly;
          float furrow = (((int(axis * 12.0) & 1) == 1) ? 6.0 : -6.0) + (fbm6 - 0.5) * 8.0;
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
      handledByMetroDens = true;
      // Subtle 1px warm barrier-beach sand edge along outer Atlantic/Pacific surf (e.g. Fire Island, Sandy Hook!)
      if (coastVal < 0.54 && mdPx.r < 0.25) {
        float sandF = clamp((0.54 - coastVal) / 0.06, 0.0, 1.0) * mdEdgeFade;
        col = mix(col, vec3(182.0, 172.0, 142.0), sandF * 0.42);
      }
      if (uCurYear >= uMetroDensFy) {
        float eraProg = clamp((uCurYear - uMetroDensFy) / max(1.0, 2020.0 - uMetroDensFy), 0.0, 1.0);
        float mdCut = (1.0 - pow(eraProg, 0.55)) * 0.92;
        float mdDens = mdPx.r;
        float mdRoad = mdPx.g;
        float mdEp   = mdPx.a;

        int regStM = (lonHere >= 98.0 && latHere < 45.0) ? 2
          : ((latHere < 38.0 && lonHere >= -12.0 && lonHere <= 66.0) ? 3
          : ((lonHere >= 66.0 && lonHere < 98.0 && latHere < 35.0) ? 4
          : ((latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0) ? 0 : 1)));
        bool isAmerM = lonHere < -30.0 || lonHere > 140.0;

        if (mdEp >= mdCut && (mdDens > 0.14 || mdRoad > 0.34)) {
          float gr = (fbm4 - 0.5) * 12.0 + (fbm5 - 0.5) * 8.0;
          if (mdDens > 0.18) {
            float dNorm = clamp((mdDens - 0.18) / 0.74, 0.0, 1.0);
            bool isParisCore = (uCurYear >= 1853.0) && (length(vec2((lonHere - 2.345) / 0.088, (latHere - 48.857) / 0.052)) < 1.0);
            bool isEuroM = (!isAmerM) && (regStM == 0 || regStM == 1);
            vec3 uCol;
            if (isParisCore) {
              // Iconic Haussmann Paris: cool zinc-blue Mansard slate roofs + warm creamy limestone facades!
              vec3 subP  = vec3(118.0, 122.0, 126.0);
              vec3 midP  = vec3(132.0, 140.0, 150.0);
              vec3 coreP = vec3(166.0, 170.0, 174.0);
              uCol = dNorm < 0.50 ? mix(subP, midP, dNorm / 0.50) : mix(midP, coreP, (dNorm - 0.50) / 0.50);
            } else if (isEuroM) {
              // Authentic European clay-terracotta urban core & warm terracotta-brown suburbs (Prague, Rome, London, Paris banlieue)
              vec3 subE  = vec3(114.0, 98.0, 82.0);
              vec3 midE  = vec3(154.0, 102.0, 82.0);
              vec3 coreE = vec3(178.0, 112.0, 86.0);
              uCol = dNorm < 0.50 ? mix(subE, midE, dNorm / 0.50) : mix(midE, coreE, (dNorm - 0.50) / 0.50);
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
              // Macro district cells (organically domain-warped so neighborhood boundaries curve naturally, NEVER polygonal!)
              vec2 warpD = vec2((fbm2 - 0.5) * 0.42, (fbm3 - 0.5) * 0.42);
              vec4 vAng = voronoiBlock(vec2(gx, gy) * 14.0 + warpD, 0.85);
              float randAng = hash2(int(floor(vAng.z + 0.5)), int(floor(vAng.w + 0.5)), 743) * 3.14159265;
              float gridness = clamp(uMorphParams.y, 0.0, 1.0);
              float dAng = mix(randAng, uMorphParams.x, smoothstep(0.45, 0.85, gridness));
              float cA = cos(dAng), sA = sin(dAng);
              vec2 rotG = vec2(gx * cA - gy * sA, gx * sA + gy * cA);

              // Subtle curving mid-tier avenues separating angled districts + commercial flares along arterials
              float aveVis = clamp((uZoom - 220.0) / 360.0, 0.0, 1.0);
              bool isMidAve = (vAng.x < 0.018) && (dNorm > 0.28) && (fbm4 > 0.32);
              float aveProx = clamp(1.0 - vAng.x / 0.12, 0.0, 1.0);
              float roadProx = clamp((mdRoad - 0.16) / 0.55, 0.0, 1.0);
              float commFlare = max(roadProx, aveProx * 0.72) * clamp(dNorm * 1.25, 0.0, 1.0);

              float jit = mix(0.80, 0.16, smoothstep(0.35, 0.82, gridness));
              if (uCurYear < 1850.0) jit = max(jit, 0.72);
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
              } else if (uZoom >= 320.0 && (gridness > 0.42 || isAmerM || uCurYear >= 1880.0)) {
                // Crisp street-aligned individual rectangular building footprints (matching 76%-95% empirical alignment!)
                float fpFreq = 185.0 * blkScale;
                vec2 bp = rotG * fpFreq * vec2(1.0, asp.y > 1.5 ? 0.55 : 1.0);
                vec2 bf = fract(bp);
                bool isSt = (bf.x < 0.14 || bf.y < 0.14);
                bool isCt = (!isSt) && (bf.x > 0.36 && bf.x < 0.78 && bf.y > 0.36 && bf.y < 0.78) && (dNorm < 0.82 && commFlare < 0.45);
                if (isSt) {
                  micCol = uCurYear >= 1900.0 ? vec3(156.0, 156.0, 148.0) : vec3(204.0, 192.0, 160.0);
                } else if (isCt) {
                  micCol = (regStM == 0 && uCurYear < 1900.0) ? vec3(186.0, 174.0, 144.0) : vec3(50.0, 80.0, 40.0);
                } else {
                  vec2 lotP = bp * vec2(3.0, 2.0);
                  vec2 lf = fract(lotP);
                  ivec2 lid = ivec2(floor(lotP));
                  float lH = hash2(lid.x, lid.y, 983);
                  if (lf.x < 0.12 || lf.y < 0.12) {
                    micCol = vec3(92.0, 96.0, 88.0);
                  } else {
                    bool isCommR = (uCurYear >= 1915.0) && (commFlare > 0.40) && (lH > 0.38) && !isParisCore;
                    bool isModR = (uCurYear >= 1915.0) && (isAmerM || regStM == 2);
                    if (isParisCore) {
                      // Paris Haussmann zinc-blue Mansard roofs + warm limestone ridge/courtyard trim!
                      micCol = lH > 0.72
                        ? mix(vec3(198.0, 192.0, 176.0), vec3(218.0, 212.0, 196.0), (lH - 0.72) / 0.28)
                        : mix(vec3(110.0, 122.0, 136.0), vec3(158.0, 166.0, 174.0), lH / 0.72);
                    } else if (isCommR) {
                      micCol = mix(vec3(186.0, 186.0, 180.0), vec3(228.0, 226.0, 218.0), lH);
                    } else if (isEuroM) {
                      micCol = (uCurYear >= 1920.0 && lH > 0.72)
                        ? mix(vec3(108.0, 108.0, 106.0), vec3(148.0, 142.0, 134.0), (lH - 0.72) / 0.28)
                        : mix(vec3(144.0, 86.0, 68.0), vec3(188.0, 114.0, 84.0), lH / 0.72);
                    } else {
                      micCol = isModR ? mix(vec3(114.0, 118.0, 110.0), vec3(188.0, 184.0, 174.0), lH)
                                      : styleRoofColor(regStM, lH > 0.5 ? 1 : 0, false);
                    }
                    if (lf.x < 0.26 || lf.y < 0.26) micCol += vec3(18.0, 17.0, 14.0);
                    else if (lf.x > 0.82 || lf.y > 0.82) micCol *= vec3(0.72, 0.73, 0.76);
                  }
                }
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
              // Layer procedural macro-structures (Stadiums, Civic Monuments, CBD Towers, Industrial Parks, Airports)
              bool hitMacro = false;
              vec3 macCol = evalMacroStructure(vec2(gx, gy), rotG, dNorm, uCurYear, uZoom, regStM, roughBi, uCol, hitMacro);
              if (hitMacro) uCol = macCol;
            }

            uCol += vec3(gr, gr * 0.96, gr * 0.88);
            float uMix = clamp(0.45 + dNorm * 0.50, 0.0, 0.92) * mdEdgeFade;
            col = mix(col, uCol, uMix);
          }
          // Real 190m OSM Horizontal & Radial Corridors (LIE, Sunrise Hwy, London radials, Via Appia!)
          if (mdRoad > 0.34) {
            float rStr = clamp((mdRoad - 0.34) / 0.62, 0.0, 1.0);
            vec3 rCol = (uCurYear >= 1900.0
              ? mix(vec3(162.0, 158.0, 146.0), vec3(198.0, 192.0, 178.0), rStr)
              : mix(vec3(184.0, 172.0, 144.0), vec3(212.0, 200.0, 166.0), rStr)) + vec3(gr * 0.4);
            col = mix(col, rCol, (0.34 + rStr * 0.44) * mdEdgeFade);
          }
        } else if (mdDens < 0.10 && mdRoad < 0.20) {
          // Deepen carved urban parks, Central Park, Watchung Mountains & Pine Barrens for rich Google-Earth contrast!
          vec3 pkDeep = vec3(34.0 + (fbm4 - 0.5) * 12.0, 64.0 + (fbm4 - 0.5) * 16.0, 32.0 + (fbm4 - 0.5) * 10.0);
          col = mix(col, pkDeep, 0.36 * mdEdgeFade);
        }
      }
    }

    if (!handledByMetroDens && uHasUrbanEpoch == 1) {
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

      // Signed Road Gravity + Through-Going Corridor Density Pull + Valley-Hugging Urbanization!
      vec2 gRotU = vec2(gx * 0.94 - gy * 0.34, gx * 0.34 + gy * 0.94);
      vec2 corU  = gRotU * 4.8 + vec2(fbm1 - 0.5, fbm2 - 0.5) * 1.15 + vec2(fbm2 - 0.5, fbm3 - 0.5) * 0.35;
      float dCorU = min(abs(fract(corU.x) - 0.5), abs(fract(corU.y) - 0.5));
      // Scale corridor pull & bead noise by city size so small/mid towns (e.g. Palmerston North) stay compact & accurate!
      float townScale = clamp((epBi - 6.0) / 22.0, 0.25, 1.0);
      float corPull = (exp(-dCorU * 9.5) * 10.5 - 2.2) * townScale;

      float rdGrav = (uCurYear >= 1820.0) ? ((rdBi - 0.45) * 9.5 * townScale + corPull) : ((rdBi - 0.35) * 4.5 * townScale + corPull * 0.45);
      float valleyBoost = (anisoBi > 0.22 && ridgeH < 0.24) ? ((0.24 - ridgeH) * 18.0 * anisoBi) : 0.0;
      float ridgeSup = ridgeH * 18.0;
      float epOrg = epBi + rdGrav + valleyBoost - ridgeSup + (beadCluster - 0.52) * (11.5 * townScale) + (fbm3 - 0.5) * 2.4;

      if (epBi > 2.0 && epOrg >= eraCut) {
        float uPot = clamp((epOrg - eraCut) / 16.0, 0.0, 1.0);
        // Core lock so dense downtowns (Manhattan/London/Paris/Rome/Nanchang) stay solid & unmistakable
        if (epBi >= 28.0) uPot = max(uPot, clamp((epBi - 22.0) / 14.0, 0.58, 0.96));

        bool isOceania = (latHere < -10.0 && lonHere > 110.0);
        int regSt = isOceania ? 1
          : ((lonHere >= 98.0 && latHere < 45.0) ? 2
          : ((latHere < 38.0 && lonHere >= -12.0 && lonHere <= 66.0) ? 3
          : ((lonHere >= 66.0 && lonHere < 98.0 && latHere < 35.0) ? 4
          : ((latHere < 44.5 && lonHere >= -10.0 && lonHere <= 42.0) ? 0 : 1))));

        bool isAmer = (lonHere < -30.0) || isOceania;
        col = evalDistrictQuiltCity(vec2(gx, gy), vec2(cAlong, cAcross), uPot, regSt, isAmer, uCurYear, uZoom, fbm1, fbm2, fbm3, col);
        bool hitMacroG = false;
        vec2 rotMG = vec2(gx * cos(uMorphParams.x) - gy * sin(uMorphParams.x), gx * sin(uMorphParams.x) + gy * cos(uMorphParams.x));
        vec3 macColG = evalMacroStructure(vec2(gx, gy), rotMG, uPot, uCurYear, uZoom, regSt, roughBi, col, hitMacroG);
        if (hitMacroG) col = macColG;
      } else if (uZoom >= 55.0 && uCurYear >= -500.0 && hClear > 0.22 && !isForested && roughBi < 120.0) {
        // Subtle through-going rural country roads continuing seamlessly from city boulevards into cleared valleys!
        float pxInR = (uPixStep * 0.55) / max(uZoom / 4.8, 1.0);
        float laneW = max(0.010, min(0.032, pxInR));
        if (dCorU < laneW) {
          float rFade = clamp((uZoom - 55.0) / 55.0, 0.0, 1.0) * clamp((hClear - 0.22) / 0.35, 0.0, 1.0);
          vec3 laneCol = uCurYear >= 1910.0 ? vec3(172.0, 168.0, 156.0) : vec3(174.0, 160.0, 128.0);
          col = mix(col, laneCol, 0.52 * rFade);
        }
      }
    }

    // Coarse 10km road_sdf raster overlay disabled (real curved pixel-snapped polylines in app.js render 100% continuous roads!)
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
        float rDist = length((vec2(uf, vf) - 0.5) * 2.0) + (fbm2 - 0.5) * 0.28 + (fbm3 - 0.5) * 0.14;
        // Keep iconic historic monuments permanently locked, while feathering the outer core organically (0.56..0.98)
        // so city_hf dissolves seamlessly into the surrounding 190m regional street fabric (ZERO hard circular cutoff!)
        bool isLandmark = (mat == 2) || (hVal >= 4.8 && rDist < 0.85);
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
        float edgeFade = (isLandmark || isBridge) ? 1.0 : (rDist <= 0.56 ? 1.0 : max(0.0, 1.0 - (rDist - 0.56) / 0.42));
        float coreVis = clamp((uZoom - 40.0) / 50.0, 0.0, 1.0);
        float eraCut = uCoreParams.x * 255.0;
        float peakCut = uCoreParams.z * 255.0;
        bool bridgeAlive = isBridge && (
          (mat == 3 && ep >= eraCut * 0.35) ||
          (mat == 4 && ep >= eraCut * 0.45) ||
          (mat == 5 && uCurYear >= 1840.0)
        );
        bool isLiving = isLandmark || bridgeAlive || (mat == 1) || (ep >= eraCut) || (mat == 5 && uCurYear >= 1950.0);
        // Historical shrinkage (e.g. Rome's disabitato in 700 CE!): formerly built areas don't disappear —
        // they become overgrown ruins (weathered stone foundations, broken roads, intact monuments & green vines)!
        bool isRuin = !isLiving && (ep >= peakCut);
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

    if (uTiltDeg < 89.0) {
      // Shaded south-facing 2.5D extruded mountain cliffs & building walls + subtle atmospheric horizon mist!
      if (isTiltFacade) col *= vec3(0.76, 0.78, 0.85);
      float skyMist = clamp((0.24 - sxTop.y / max(1.0, uRes.y)) / 0.24, 0.0, 1.0) * tiltCos * 0.34;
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
        "uMetroDensTex", "uHasMetroDens", "uMetroDensBounds", "uMetroDensFy", "uMorphParams", "uMorphCenter", "uTiltDeg"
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

      // Era-Aware Real Road Distance Field (3600x1350 RG8, GL_LINEAR, uploaded ONCE!)
      if (!this.uploadedRoadSdf && app.roadSdf && app.roadSdf.length === cols * 2 * rows * 2 * 2) {
        gl.bindTexture(gl.TEXTURE_2D, this.texRoadSdf);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, cols * 2, rows * 2, 0, gl.RG, gl.UNSIGNED_BYTE, app.roadSdf);
        this.uploadedRoadSdf = true;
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

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texFabricArr);
      gl.uniform1i(u.uFabricAtlas, 5);

      gl.uniform1i(u.uHasCoastHi, this.uploadedCoastHi);
      gl.uniform1i(u.uHasHyde, hasHyde ? 1 : 0);
      gl.uniform1i(u.uHasUrbanEpoch, this.uploadedUrbanEpoch ? 1 : 0);
      gl.uniform1i(u.uHasTerrainStruct, this.uploadedTerrainStruct ? 1 : 0);
      gl.uniform1i(u.uHasRoadSdf, this.uploadedRoadSdf ? 1 : 0);
      gl.uniform1i(u.uHasPolityColor, hasPolityColor ? 1 : 0);
      gl.uniform1f(u.uPolityWeight, (app.opts && app.opts.polities) ? (app.netWeight || 0.65) : 0.0);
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
      }
      const mp = app.activeMorphParams || [0.5, 0.38, 1.0, 0.0];
      gl.uniform4f(u.uMorphParams, mp[0], mp[1], mp[2], mp[3]);
      const mc = app.activeMorphCenter || [-9999.0, -9999.0, 0.0, 0.0];
      gl.uniform4f(u.uMorphCenter, mc[0], mc[1], mc[2], mc[3]);
      gl.uniform1f(u.uTiltDeg, app.tiltDeg || 90.0);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(this.canvas, 0, 0);
      return true;
    }
  }

  global.GLTerrainRenderer = GLTerrainRenderer;
})(window);
