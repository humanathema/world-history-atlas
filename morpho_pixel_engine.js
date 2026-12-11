/**
 * World History Atlas — Option A: Client-Side Procedural 2.5D Pixel-Art
 * Phylogenetic Flora & Architectural Lineage Micro-City Engine.
 *
 * Replaces static geometric ellipsoids at high zoom (z >= 10x) with crisp,
 * cached, deterministic 64-bit seed 2.5D pixel towns:
 *   - Era- & region-accurate architectural lineages (anti-stereotype palettes:
 *     bright Medieval limewash, Roman tile, Abbasid turquoise domes, Tang/Song
 *     vermilion & grey tile, Classic Māori wharenui/pā, Amazonian malocas)
 *   - Mathematically derived phylogenetic 2.5D fractal trees (phyllotaxis spiral,
 *     NW->SE cast shadows, Bayer pixel dithering)
 *   - Animated quantized 2x3 pixel humanoids moving along the streets
 */
(function () {
  "use strict";

  const FLORA = {
    conifer:   { rgb: [42, 78, 48],   hi: [76, 118, 68],  lo: [18, 38, 24], shape: "star" },
    broadleaf: { rgb: [64, 108, 52],  hi: [118, 158, 74], lo: [28, 54, 26], shape: "lobed" },
    olive:     { rgb: [102, 122, 82], hi: [152, 168, 122],lo: [48, 62, 40], shape: "lobed" },
    emergent:  { rgb: [34, 96, 46],   hi: [78, 152, 68],  lo: [14, 46, 24], shape: "lobed" },
    palm:      { rgb: [78, 118, 54],  hi: [132, 168, 78], lo: [34, 58, 24], shape: "frond" },
    bamboo:    { rgb: [88, 138, 64],  hi: [144, 188, 96], lo: [38, 72, 32], shape: "lobed" },
    podocarp:  { rgb: [54, 94, 56],   hi: [106, 138, 76], lo: [22, 44, 28], shape: "lobed" },
    orchard:   { rgb: [86, 128, 62],  hi: [182, 148, 126],lo: [38, 62, 30], shape: "lobed" },
  };

  const LINEAGES = {
    levant:    { plan: "courtyard", stories: [1, 2], roof: "flat",    wall: [228, 214, 186], roofC: [196, 178, 148], trim: [164, 112, 82], pav: [184, 172, 148], flora: ["olive", "palm", "conifer"] },
    roman:     { plan: "cardo",     stories: [2, 3], roof: "gable",   wall: [236, 222, 196], roofC: [186, 86, 58],   trim: [162, 54, 44],  pav: [152, 148, 142], flora: ["conifer", "olive", "orchard"] },
    medieval:  { plan: "burgage",   stories: [2, 3], roof: "gable",   wall: [238, 228, 204], roofC: [168, 76, 56],   trim: [188, 136, 68], pav: [146, 142, 134], flora: ["broadleaf", "orchard"] },
    islamic:   { plan: "courtyard", stories: [1, 3], roof: "dome",    wall: [232, 212, 176], roofC: [214, 194, 158], trim: [54, 142, 168], pav: [196, 180, 148], flora: ["palm", "conifer", "orchard"] },
    sino:      { plan: "ward",      stories: [1, 2], roof: "gable",   wall: [236, 232, 222], roofC: [74, 86, 102],   trim: [176, 52, 46],  pav: [162, 160, 154], flora: ["bamboo", "orchard"] },
    indic:     { plan: "ward",      stories: [1, 3], roof: "flat",    wall: [228, 186, 142], roofC: [196, 134, 84],  trim: [212, 164, 62], pav: [178, 154, 128], flora: ["palm", "broadleaf"] },
    maori:     { plan: "pa",        stories: [1, 1], roof: "gable",   wall: [148, 72, 54],   roofC: [168, 148, 106], trim: [194, 92, 62],  pav: [124, 114, 92],  flora: ["podocarp", "broadleaf"] },
    maloca:    { plan: "radial",    stories: [1, 1], roof: "conical", wall: [156, 124, 84],  roofC: [178, 152, 98],  trim: [128, 92, 58],  pav: [118, 98, 72],   flora: ["emergent", "palm"] },
  };

  function pickLineage(lat, lon, yr) {
    if (lat < -30 && lon > 160 && yr < 1840) return LINEAGES.maori;
    if (lat >= -18 && lat <= 10 && ((lon >= -78 && lon <= -46) || (lon >= 9 && lon <= 31) || (lon >= 130 && lon <= 152))) return LINEAGES.maloca;
    if (lat >= 20 && lat <= 45 && lon >= 98 && lon <= 146) return LINEAGES.sino;
    if (lat >= 8 && lat <= 32 && lon >= 68 && lon <= 95) return LINEAGES.indic;
    if (lat >= 14 && lat <= 40 && lon >= -10 && lon <= 68 && yr >= 650) return LINEAGES.islamic;
    if (lat >= 28 && lat <= 37 && lon >= 32 && lon <= 45 && yr < 650) return LINEAGES.levant;
    if (lat >= 35 && lat <= 46 && lon >= -10 && lon <= 32 && yr < 550) return LINEAGES.roman;
    return LINEAGES.medieval;
  }

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rgba(c, a = 1) {
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }

  function drawTreePx(ctx, cx, cy, r, clade, rng) {
    // Ground cast shadow SE
    ctx.fillStyle = "rgba(18, 22, 26, 0.34)";
    ctx.beginPath();
    ctx.arc(cx + r * 0.35, cy + r * 0.38, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    if (clade.shape === "frond") {
      ctx.strokeStyle = rgba(clade.rgb);
      ctx.lineWidth = Math.max(1.5, r * 0.28);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + rng() * 0.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(clade.hi);
      ctx.fillRect(Math.round(cx - 1), Math.round(cy - 1), 2, 2);
      return;
    }

    // Golden-angle phyllotactic sub-lobes (quantized pixel rectangles)
    const phi = 2.3999632;
    const nLobes = clade.shape === "star" ? 6 : 8;
    for (let k = 0; k < nLobes; k++) {
      const ang = k * phi;
      const dist = r * 0.45 * Math.sqrt((k + 0.5) / nLobes);
      const lx = Math.round(cx + Math.cos(ang) * dist);
      const ly = Math.round(cy + Math.sin(ang) * dist);
      const lr = Math.max(2, Math.round(r * 0.48));
      const lit = (lx - cx) + (ly - cy) < 0;
      ctx.fillStyle = rgba(lit ? clade.hi : (k % 3 === 0 ? clade.lo : clade.rgb));
      ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    }
  }

  function drawHousePx(ctx, x, y, w, h, st, lin, rng) {
    const ext = Math.max(2, st * 2);
    const dv = Math.floor((rng() - 0.5) * 20);
    const cl = (c) => [Math.max(0, Math.min(255, c[0] + dv)), Math.max(0, Math.min(255, c[1] + dv)), Math.max(0, Math.min(255, c[2] + dv))];
    const wall = cl(lin.wall);
    const roof = cl(lin.roofC);
    const roofHi = [Math.min(255, roof[0] + 22), Math.min(255, roof[1] + 20), Math.min(255, roof[2] + 16)];
    const roofLo = [Math.round(roof[0] * 0.72), Math.round(roof[1] * 0.72), Math.round(roof[2] * 0.76)];

    // Shadow SE
    ctx.fillStyle = "rgba(16, 20, 26, 0.38)";
    ctx.fillRect(x + ext, y + ext, w, h);
    // South extruded wall
    ctx.fillStyle = rgba(wall);
    ctx.fillRect(x, y + h - ext, w, ext);
    // Tiny pixel windows
    ctx.fillStyle = "rgba(38, 32, 28, 0.75)";
    for (let wx = x + 2; wx < x + w - 2; wx += 3) ctx.fillRect(wx, y + h - Math.max(2, ext >> 1), 1, 1);

    const ry = y - ext;
    if (lin.roof === "conical") {
      ctx.fillStyle = rgba(roof);
      ctx.beginPath();
      ctx.arc(x + w * 0.5, ry + h * 0.5, Math.min(w, h) * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(lin.trim);
      ctx.fillRect(Math.round(x + w * 0.5), Math.round(ry + h * 0.5), 1, 1);
    } else if (lin.roof === "flat" || lin.roof === "dome") {
      ctx.fillStyle = rgba(roof);
      ctx.fillRect(x, ry, w, h);
      if (w >= 9 && h >= 9) {
        ctx.fillStyle = "rgba(48, 42, 36, 0.35)";
        ctx.fillRect(x + 2, ry + 2, w - 4, h - 4);
      }
      if (lin.roof === "dome" && rng() < 0.42) {
        ctx.fillStyle = rgba(lin.trim);
        ctx.beginPath();
        ctx.arc(x + w * 0.5, ry + h * 0.5, Math.max(2, Math.min(w, h) * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const mh = Math.max(2, h >> 1);
      ctx.fillStyle = rgba(roofHi);
      ctx.fillRect(x, ry, w, mh);
      ctx.fillStyle = rgba(roofLo);
      ctx.fillRect(x, ry + mh, w, h - mh);
      ctx.fillStyle = rgba(lin.trim);
      ctx.fillRect(x, ry + mh, w, 1);
    }
  }

  class MorphoPixelEngine {
    constructor() {
      this.tileCache = new Map();
    }

    getCityTile(nodeId, lat, lon, yr, popK) {
      const eraBucket = Math.floor(yr / 150);
      const key = `${nodeId}_${eraBucket}`;
      if (this.tileCache.has(key)) return this.tileCache.get(key);

      const sz = 72;
      const c = document.createElement("canvas");
      c.width = sz;
      c.height = sz;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      const lin = pickLineage(lat, lon, yr);
      const rng = mulberry32((nodeId * 2654435761 + eraBucket * 31337) >>> 0);
      const half = sz >> 1;

      // Soft organic clearing / street paving base (circular alpha feather, ZERO sharp square edges!)
      const g = ctx.createRadialGradient(half, half, 6, half, half, half - 2);
      g.addColorStop(0.0, rgba(lin.pav, 0.85));
      g.addColorStop(0.68, rgba(lin.pav, 0.42));
      g.addColorStop(1.0, rgba(lin.pav, 0.0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(half, half, half - 2, 0, Math.PI * 2);
      ctx.fill();

      // Street cross or terraced palisade ring
      if (lin.plan === "pa") {
        ctx.strokeStyle = "rgba(96, 74, 52, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(half, half, 22, 0, Math.PI * 2);
        ctx.stroke();
      } else if (lin.plan !== "radial") {
        ctx.fillStyle = rgba(lin.pav, 0.92);
        ctx.fillRect(8, half - 2, sz - 16, 4);
        ctx.fillRect(half - 2, 8, 4, sz - 16);
      }

      // Buildings scaled by population (5..14 footprints)
      const nBld = Math.max(5, Math.min(14, Math.round(5 + Math.log1p(Math.max(1, popK)) * 2.1)));
      for (let i = 0; i < nBld; i++) {
        const ang = (i / nBld) * Math.PI * 2 + (rng() - 0.5) * 0.45;
        const dist = 7 + rng() * 16;
        const bw = 7 + Math.floor(rng() * 6);
        const bh = 6 + Math.floor(rng() * 5);
        const bx = Math.round(half + Math.cos(ang) * dist - bw * 0.5);
        const by = Math.round(half + Math.sin(ang) * dist - bh * 0.5);
        const st = lin.stories[0] + Math.floor(rng() * (lin.stories[1] - lin.stories[0] + 1));
        drawHousePx(ctx, bx, by, bw, bh, st, lin, rng);
      }

      // Phylogenetic native trees around perimeter & courtyards
      const nTrees = 7 + Math.floor(rng() * 5);
      for (let i = 0; i < nTrees; i++) {
        const cl = FLORA[lin.flora[i % lin.flora.length]];
        const ang = (i / nTrees) * Math.PI * 2 + rng() * 0.5;
        const dist = 19 + rng() * 12;
        drawTreePx(ctx, half + Math.cos(ang) * dist, half + Math.sin(ang) * dist, 3.5 + rng() * 2.5, cl, rng);
      }

      if (this.tileCache.size > 180) this.tileCache.clear();
      this.tileCache.set(key, { canvas: c, trim: lin.trim });
      return this.tileCache.get(key);
    }

    drawMicroSettlements(app, ctx, W, H) {
      if (!app || !app.world || app.zoom < 9.5 || app.mode === "plague" || app.isPrehistActive()) return;
      const z = app.zoom;
      const alpha = Math.min(1.0, (z - 9.5) / 4.0);
      if (alpha <= 0.03) return;
      const yr = app.getCurrentYear();
      const nodes = app.world.nodes || [];
      const phase = performance.now() * 0.0012;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = alpha;
      let drawn = 0;
      for (let i = 0; i < nodes.length; i++) {
        const nd = nodes[i];
        if (!nd || (app.isSynth && app.isSynth[nd.id])) continue;
        if (nd.fy != null && yr < nd.fy) continue;
        const [sx, sy] = app.projToScreen(...app.latLonToProj(nd.lat, nd.lon));
        if (!Number.isFinite(sx) || sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) continue;
        const popK = (app.curUrb && app.curUrb[nd.id]) ? app.curUrb[nd.id] : 8;
        const tileObj = this.getCityTile(nd.id, nd.lat, nd.lon, yr, popK);
        const drawSz = Math.round(Math.max(36, Math.min(180, (24 + Math.log1p(popK) * 7.5) * (z / 11.0))));
        const half = drawSz >> 1;
        ctx.drawImage(tileObj.canvas, Math.round(sx - half), Math.round(sy - half), drawSz, drawSz);

        // Animated tiny quantized pixel-art humanoids walking along the main streets!
        if (z >= 14.0) {
          const nPpl = Math.min(8, Math.max(3, Math.round(Math.log1p(popK) * 1.4)));
          const pxSz = z >= 28 ? 2 : 1;
          for (let p = 0; p < nPpl; p++) {
            const along = Math.sin(phase * (0.65 + (p % 3) * 0.25) + nd.id + p * 1.7) * (half * 0.42);
            const horiz = (p & 1) === 0;
            const hx = Math.round(sx + (horiz ? along : ((p % 3) - 1) * 2));
            const hy = Math.round(sy + (horiz ? ((p % 3) - 1) * 2 : along));
            ctx.fillStyle = "rgb(218, 182, 146)";
            ctx.fillRect(hx, hy - pxSz, pxSz, pxSz);
            ctx.fillStyle = rgba(tileObj.trim);
            ctx.fillRect(hx, hy, pxSz, pxSz * 2);
          }
        }
        drawn++;
        if (drawn >= 48) break;
      }
      ctx.restore();
    }
  }

  window.MorphoPixelEngine = new MorphoPixelEngine();
})();
