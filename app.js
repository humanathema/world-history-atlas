// World History PF — Zoomable Pixel-Art Dynamic Atlas
// Multi-scale procedural pixel renderer driven by raster_10min, landscape_5min,
// Cliopatria polities, calibrated Central Asia in-painting (RawHop), and plague 1y filter.

const BIOME_NAMES = [
  "Deep Sea", "Coastal Sea", "Major River", "Desert", "Arid Steppe",
  "Grassland / Plains", "Mediterranean Woodland", "Temperate Broadleaf",
  "Boreal / Montane Conifer", "Tropical / Subtropical Jungle",
  "Highland Rock", "Alpine Snow Peaks"
];

// Rich retro-cartographic pixel-art RGB palette per biome
const BIOME_RGB = [
  [21, 50, 82],     // 0 deep sea
  [36, 86, 122],    // 1 coastal sea
  [65, 146, 196],   // 2 major river
  [214, 184, 124],  // 3 desert
  [183, 173, 114],  // 4 steppe
  [124, 161, 94],   // 5 grassland
  [104, 138, 80],   // 6 mediterranean woodland
  [73, 124, 68],    // 7 temperate broadleaf
  [48, 89, 68],     // 8 boreal/montane conifer
  [40, 112, 62],    // 9 tropical jungle
  [136, 126, 112],  // 10 highland
  [226, 232, 238],  // 11 alpine snow
];

// Curated real-world vector rivers ([lon, lat] polylines) so key historic rivers (Thames, Seine, Tiber, Rhine, Nile, etc.)
// always render crisply in every projection and at every satellite zoom!
const MAJOR_RIVERS = [
  // Britain & Western Europe
  { w: 1.0, pts: [[-2.0, 51.7], [-1.25, 51.75], [-0.97, 51.46], [-0.45, 51.45], [-0.12, 51.51], [0.25, 51.48], [0.75, 51.50]] }, // Thames (Oxford -> London -> Estuary)
  { w: 0.9, pts: [[-3.3, 52.5], [-2.7, 52.7], [-2.2, 52.1], [-2.5, 51.6], [-2.9, 51.4]] }, // Severn
  { w: 1.1, pts: [[4.7, 47.5], [3.8, 48.4], [2.7, 48.55], [2.35, 48.86], [1.6, 49.05], [1.1, 49.44], [0.15, 49.48]] }, // Seine (Paris -> Le Havre)
  { w: 1.1, pts: [[4.2, 44.8], [3.5, 46.5], [2.8, 47.6], [1.9, 47.9], [0.7, 47.4], [-0.6, 47.4], [-1.55, 47.22], [-2.2, 47.25]] }, // Loire
  { w: 1.2, pts: [[8.2, 46.55], [6.15, 46.2], [4.84, 45.76], [4.8, 44.9], [4.8, 43.95], [4.7, 43.4]] }, // Rhone (Lyon -> Med)
  { w: 1.4, pts: [[8.7, 46.6], [9.5, 47.5], [7.6, 47.56], [7.75, 48.58], [8.45, 49.5], [8.27, 50.0], [7.6, 50.36], [6.96, 50.94], [6.1, 51.85], [4.2, 51.98]] }, // Rhine
  { w: 1.2, pts: [[15.5, 50.7], [14.4, 50.1], [13.7, 51.05], [11.6, 52.1], [10.0, 53.55], [8.7, 53.9]] }, // Elbe
  { w: 1.6, pts: [[8.5, 48.0], [10.0, 48.4], [12.1, 49.0], [13.5, 48.55], [16.37, 48.21], [19.04, 47.5], [19.0, 45.5], [20.45, 44.82], [23.0, 43.8], [27.5, 44.2], [28.0, 45.4], [29.6, 45.2]] }, // Danube
  { w: 1.1, pts: [[7.1, 44.7], [7.7, 45.07], [9.2, 45.12], [10.8, 45.0], [12.4, 44.95]] }, // Po
  { w: 0.9, pts: [[12.1, 43.8], [12.4, 43.1], [12.5, 42.3], [12.48, 41.9], [12.25, 41.73]] }, // Tiber (Rome -> Ostia)
  { w: 1.0, pts: [[-1.7, 40.3], [-3.7, 40.0], [-4.02, 39.86], [-6.8, 39.6], [-9.14, 38.71]] }, // Tagus (Toledo -> Lisbon)
  { w: 1.0, pts: [[-4.2, 43.0], [-2.4, 42.45], [-0.88, 41.65], [0.85, 40.72]] }, // Ebro
  { w: 1.3, pts: [[19.0, 49.6], [19.94, 50.06], [21.0, 52.23], [18.6, 53.0], [18.95, 54.35]] }, // Vistula
  { w: 1.5, pts: [[33.7, 55.8], [32.0, 54.8], [30.52, 50.45], [35.0, 48.45], [32.6, 46.6]] }, // Dnieper
  { w: 1.8, pts: [[32.5, 57.2], [37.5, 57.0], [44.0, 56.3], [49.1, 55.8], [49.0, 53.2], [44.5, 48.7], [48.0, 46.3]] }, // Volga
  // Middle East, Africa & Central Asia
  { w: 2.0, pts: [[32.5, 15.6], [33.9, 18.0], [30.6, 19.2], [32.9, 24.1], [32.6, 25.7], [31.2, 27.2], [31.24, 30.05], [31.0, 31.5]] }, // Nile
  { w: 1.5, pts: [[39.5, 38.4], [40.2, 37.9], [43.1, 36.34], [44.4, 33.3], [46.5, 31.8], [47.8, 30.5], [48.5, 29.95]] }, // Tigris
  { w: 1.5, pts: [[38.8, 38.7], [38.0, 36.8], [40.1, 35.3], [43.8, 33.4], [44.4, 32.5], [46.2, 31.0], [47.8, 30.5]] }, // Euphrates
  { w: 1.4, pts: [[71.5, 37.0], [68.8, 37.2], [65.2, 38.0], [63.5, 39.1], [60.6, 41.5], [59.5, 43.2]] }, // Amu Darya (Oxus)
  { w: 1.3, pts: [[72.0, 40.9], [69.6, 40.3], [68.5, 41.2], [66.5, 43.5], [63.0, 45.2], [61.0, 46.1]] }, // Syr Darya (Jaxartes)
  { w: 1.6, pts: [[-10.5, 9.5], [-8.0, 12.6], [-4.5, 14.0], [-3.0, 16.75], [0.0, 16.2], [2.1, 13.5], [4.6, 9.5], [6.7, 6.2], [6.3, 4.4]] }, // Niger
  { w: 1.7, pts: [[26.5, -10.5], [25.2, 0.5], [21.5, 2.1], [17.5, -1.0], [15.3, -4.3], [12.4, -6.0]] }, // Congo
  { w: 1.4, pts: [[24.0, -11.5], [23.2, -16.0], [25.8, -17.9], [28.8, -16.5], [33.5, -16.2], [36.3, -18.8]] }, // Zambezi
  // South, East & Southeast Asia
  { w: 1.7, pts: [[79.0, 32.0], [74.5, 35.8], [72.2, 33.9], [71.0, 30.2], [68.8, 27.7], [67.8, 24.2]] }, // Indus
  { w: 1.8, pts: [[78.2, 30.1], [78.5, 28.0], [80.3, 26.45], [83.0, 25.3], [85.1, 25.6], [88.0, 24.8], [90.4, 23.2], [90.7, 22.2]] }, // Ganges
  { w: 1.9, pts: [[96.5, 35.0], [103.8, 36.1], [106.5, 39.0], [108.5, 40.7], [111.0, 39.5], [110.3, 34.6], [113.7, 34.9], [117.0, 36.7], [119.2, 37.8]] }, // Yellow River
  { w: 2.0, pts: [[99.0, 28.0], [103.0, 27.0], [106.55, 29.55], [111.3, 30.7], [114.3, 30.6], [118.78, 32.06], [121.8, 31.4]] }, // Yangtze
  { w: 1.6, pts: [[99.5, 25.0], [100.5, 20.3], [102.6, 17.95], [105.8, 15.1], [104.9, 11.55], [106.4, 9.8]] }, // Mekong
  { w: 1.4, pts: [[97.4, 25.4], [96.1, 21.95], [94.86, 21.17], [95.2, 18.8], [95.0, 16.0]] }, // Irrawaddy
  // Oceania & Americas
  { w: 1.2, pts: [[148.2, -36.5], [146.9, -36.1], [144.7, -36.1], [142.1, -34.2], [139.6, -34.2], [138.9, -35.55]] }, // Murray-Darling
  { w: 0.8, pts: [[176.0, -38.7], [175.6, -38.2], [175.28, -37.79], [174.72, -37.38]] }, // Waikato (NZ)
  { w: 1.9, pts: [[-93.3, 45.0], [-90.2, 38.63], [-89.1, 37.0], [-90.1, 35.15], [-91.2, 30.45], [-89.2, 29.1]] }, // Mississippi
  { w: 2.1, pts: [[-73.2, -3.75], [-69.9, -4.2], [-65.0, -3.5], [-60.0, -3.1], [-55.0, -2.2], [-49.5, -0.2]] }, // Amazon
];

// Deterministic fast hash for procedural micro-tiles & trees
function hash2(x, y, s = 0) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function formatYear(y) {
  return y < 0 ? `${Math.abs(y)} BCE` : (y === 0 ? "1 CE" : `${y} CE`);
}

class AtlasApp {
  constructor() {
    this.canvas = document.getElementById("mapCanvas");
    this.ctx = this.canvas.getContext("2d", { alpha: false });
    this.mode = "polities"; // 'polities' | 'sim' | 'plague'
    this.timeIdx = 0;       // Start cleanly at 70,000 BCE (beginning of unified timeline!)
    this.playing = false;
    this.speed = 1;
    this.logTime = true; // Logarithmic playback pacing: faster in Bronze Age, slower in Industrial/Modern era!
    this.lastTick = 0;

    // Camera in projected-canvas coordinates (px in [0..cols], py in [0..rows])
    this.projection = "globe";       // 'globe' (default!) | 'cahill_1909' | 'equal_earth' | 'waterman_pacific' | 'equirect'
    this.globeLon = 28.0;            // 3D rotatable globe center longitude (deg)
    this.globeLat = 26.0;            // 3D rotatable globe center latitude (deg)
    this.globeRoll = 0.0;            // Shift+drag heading rotation (deg)
    this.mapRoll = 0.0;              // Shift+drag heading rotation on flat/2.5D map (deg)
    this.tiltDeg = 90;               // Stage 1: 2.5D tilt angle (90 top-down .. 30 oblique, works on Globe too!)
    // Gentler, finely graded 99-tick logarithmic prehistory keyframes prepended to the main Atlas slider (300,000 BCE -> 3,100 BCE, then 3,000 BCE -> 2,020 CE!)
    this.prehistYears = [
      -300000,-270000,-240000,-210000,-185000,-165000,-150000,-135000,-120000,-110000,-100000,-90000,-82000,-76000,
      -70000,-68000,-66000,-64000,-62000,-60000,-58000,-56000,-54000,-52000,-50000,
      -48500,-47000,-45500,-44000,-42500,-41000,-39500,-38000,-36500,-35000,-33500,-32000,-30500,-29000,-27500,-26000,-25000,
      -24250,-23500,-22750,-22000,-21250,-20500,-19750,-19000,-18250,-17500,-16750,-16000,-15250,-14500,
      -14000,-13500,-13000,-12500,-12000,-11500,-11000,-10500,-10000,
      -9750,-9500,-9250,-9000,-8750,-8500,-8250,-8000,-7750,-7500,-7250,-7000,
      -6800,-6600,-6400,-6200,-6000,-5800,-5600,-5400,-5200,-5000,
      -4850,-4700,-4550,-4400,-4250,-4100,-3950,-3800,-3650,-3500,-3300,-3100
    ];
    this.prehistCount = this.prehistYears.length;
    this.camX = 600;
    this.camY = 225;
    this.zoom = 1.1;        // screen pixels per projected cell

    // Layer flags
    this.visualStyle = "centers"; // 'centers' (shared-lineage shifting centers) | 'network' (individual polity veins) | 'ribbons' (inner-glow polity borders)
    this.netWeight = 1.0;         // 100% default — dominance & proximity to center drive dendritic thickness & vividness
    this.hoverPolity = 0;         // Hover-to-illuminate polity id (from map or Active Polities legend)
    this.playFrac = 0.0;          // Continuous [0..1] interpolation between decade t and t+1 for organic growth!
    this._lastLegKey = "";
    this.opts = {
      polities: true,
      organism: false,
      fuzzy: true,
      hydraulic: false,
      indoSinic: false,
      caInpaint: true,
      bayesMig: true,
      globalInpaint: false,
      darkBattles: false,
      ancientCivs: false,
      pfResid: false,
      proxies: true,
      overlap: false,
      uncertainty: true,
      routes: true,
      trees: true,
      labels: true,
      caView: "integrated",
    };
    this.animPhase = 0;

    this.dragging = false;
    this.dragMoved = false;
    this.hoverCell = null;
    this.pinnedNode = null;
    this.overlayDirty = true;

    // Live in-browser counterfactual / future simulation state
    this.sim = {
      active: false,
      startYear: 100,
      year: 100,
      own: null,       // Int32Array(nNodes) polity id
      substrate: null, // Int32Array(nNodes) original local substrate polity id
      cap: new Map(),  // pid -> capital node_id
      pop: null,       // Float32Array(nNodes)
      nextPid: 5000,
      names: new Map(),
      colors: new Map(),
      agg: 1.0,
      reach: 120.0,
      frag: 1.0,
    };

    this.init();
  }

  async fetchRetry(url, retries = 3) {
    for (let i = 0; i <= retries; i++) {
      try {
        const res = await fetch(url, { headers: { "ngrok-skip-browser-warning": "true" } });
        if (res.ok) return res;
        if (res.status === 429 && i < retries) {
          await new Promise(r => setTimeout(r, 350 * (i + 1)));
          continue;
        }
        return res;
      } catch (e) {
        if (i === retries) return null;
        await new Promise(r => setTimeout(r, 300 * (i + 1)));
      }
    }
    return null;
  }

  renderInstantSphere() {
    // Frame 0 (0ms, zero network wait): sleek atmospheric 3D globe sphere + subtle graticule -> NEVER a black or pixelated loading screen!
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(320, Math.floor(window.innerWidth));
    const ch = Math.max(240, Math.floor(window.innerHeight));
    this.canvas.width = Math.floor(cw * dpr);
    this.canvas.height = Math.floor(ch * dpr);
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#08121e";
    ctx.fillRect(0, 0, cw, ch);

    const cx = cw * 0.5, cy = ch * 0.50;
    const R = Math.min(cw, ch) * 0.41;
    // Soft atmospheric rim glow
    const atm = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.15);
    atm.addColorStop(0, "rgba(74, 152, 224, 0.28)");
    atm.addColorStop(1, "rgba(8, 18, 30, 0)");
    ctx.fillStyle = atm;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Smooth 3D ocean sphere shading
    const sph = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.08, cx, cy, R);
    sph.addColorStop(0, "#1d4a73");
    sph.addColorStop(0.65, "#112f4e");
    sph.addColorStop(1, "#09192b");
    ctx.fillStyle = sph;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp lat/lon graticule outlines on the sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(130, 182, 226, 0.14)";
    ctx.lineWidth = 1;
    for (let deg = -60; deg <= 60; deg += 30) {
      const y = cy - Math.sin(deg * Math.PI / 180) * R;
      const rx = Math.cos(deg * Math.PI / 180) * R;
      ctx.beginPath();
      ctx.ellipse(cx, y, rx, rx * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let m = -60; m <= 60; m += 30) {
      const rx = Math.abs(Math.sin(m * Math.PI / 180)) * R;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), R, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  decodeEarthFractalT1(rawBuf) {
    // Decodes 473 KB earth_fractal_t1.bin.gz -> full-res terrain (675x1800x4) + tactileEarth (675x1800x4) in <20ms!
    const hdr = new Uint16Array(rawBuf, 0, 8);
    if (hdr[0] !== 0x4546 || hdr[1] !== 0x3031) return null;
    const rows = hdr[2], cols = hdr[3], br = hdr[4], bc = hdr[5], qStep = hdr[6];
    const N = rows * cols;
    const bytes = new Uint8Array(rawBuf);
    let off = 16;
    const landBytesLen = (N + 7) >> 3;
    const landBits = bytes.subarray(off, off + landBytesLen);
    off += landBytesLen;
    const nibLen = (N + 1) >> 1;
    const biomeNib = bytes.subarray(off, off + nibLen);
    off += nibLen;
    const planeLen = br * bc;
    const pElev  = bytes.subarray(off, off + planeLen); off += planeLen;
    const pRough = bytes.subarray(off, off + planeLen); off += planeLen;
    const pR     = bytes.subarray(off, off + planeLen); off += planeLen;
    const pG     = bytes.subarray(off, off + planeLen); off += planeLen;
    const pB     = bytes.subarray(off, off + planeLen); off += planeLen;
    const pFpotRaw = bytes.subarray(off, off + planeLen);
    // 2-pass 3x3 box blur on coarse fPot plane (<1ms!) -> eliminates all rectangular biome/forest seams in Africa, Siberia & Australia!
    let pFpot = new Float32Array(planeLen);
    for (let i = 0; i < planeLen; i++) pFpot[i] = pFpotRaw[i];
    const pTmp = new Float32Array(planeLen);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < br; y++) {
        const y0 = y > 0 ? y - 1 : 0, y2 = y < br - 1 ? y + 1 : br - 1;
        for (let x = 0; x < bc; x++) {
          const x0 = x > 0 ? x - 1 : 0, x2 = x < bc - 1 ? x + 1 : bc - 1;
          pTmp[y * bc + x] = (
            pFpot[y0 * bc + x0] + pFpot[y0 * bc + x] + pFpot[y0 * bc + x2] +
            pFpot[y  * bc + x0] + pFpot[y  * bc + x] + pFpot[y  * bc + x2] +
            pFpot[y2 * bc + x0] + pFpot[y2 * bc + x] + pFpot[y2 * bc + x2]
          ) / 9.0;
        }
      }
      pFpot.set(pTmp);
    }

    const terrain = new Uint8Array(N * 4);
    const tactile = new Uint8Array(N * 4);
    const syScale = (br - 1) / Math.max(1, rows - 1);
    const sxScale = (bc - 1) / Math.max(1, cols - 1);

    for (let y = 0; y < rows; y++) {
      const fy = y * syScale;
      const y0 = fy | 0;
      const y1 = y0 < br - 1 ? y0 + 1 : y0;
      const wy = fy - y0;
      const wy0 = 1.0 - wy;
      const rowOff = y * cols;
      const r0 = y0 * bc, r1 = y1 * bc;
      for (let x = 0; x < cols; x++) {
        const idx = rowOff + x;
        const bByte = biomeNib[idx >> 1];
        const biome = (idx & 1) === 0 ? (bByte >> 4) : (bByte & 0x0F);
        const isLand = (landBits[idx >> 3] & (128 >> (idx & 7))) ? 1 : 0;

        const fx = x * sxScale;
        const x0 = fx | 0;
        const x1 = x0 < bc - 1 ? x0 + 1 : x0;
        const wx = fx - x0;
        const wx0 = 1.0 - wx;
        const i00 = r0 + x0, i10 = r0 + x1, i01 = r1 + x0, i11 = r1 + x1;
        const w00 = wx0 * wy0, w10 = wx * wy0, w01 = wx0 * wy, w11 = wx * wy;

        const elev  = (pElev[i00]*w00  + pElev[i10]*w10  + pElev[i01]*w01  + pElev[i11]*w11)  * qStep;
        const rough = (pRough[i00]*w00 + pRough[i10]*w10 + pRough[i01]*w01 + pRough[i11]*w11) * qStep;
        const r     = (pR[i00]*w00     + pR[i10]*w10     + pR[i01]*w01     + pR[i11]*w11)     * qStep;
        const g     = (pG[i00]*w00     + pG[i10]*w10     + pG[i01]*w01     + pG[i11]*w11)     * qStep;
        const b     = (pB[i00]*w00     + pB[i10]*w10     + pB[i01]*w01     + pB[i11]*w11)     * qStep;
        const fpot  = (pFpot[i00]*w00  + pFpot[i10]*w10  + pFpot[i01]*w01  + pFpot[i11]*w11)  * qStep;

        // Deterministic coordinate-seeded micro-fractal injection proportional to local roughness!
        const frac = (hash2(x, y, 53) - 0.5) * 2.0;
        const eVal = isLand ? Math.max(0, Math.min(255, (elev + frac * rough * 0.06) | 0)) : 0;
        const cJitter = frac * (1.8 + rough * 0.03);

        const o4 = idx * 4;
        terrain[o4]     = biome;
        terrain[o4 + 1] = eVal;
        terrain[o4 + 2] = 0;
        terrain[o4 + 3] = Math.max(0, Math.min(255, rough | 0));

        tactile[o4]     = Math.max(0, Math.min(255, (r + cJitter) | 0));
        tactile[o4 + 1] = Math.max(0, Math.min(255, (g + cJitter) | 0));
        tactile[o4 + 2] = Math.max(0, Math.min(255, (b + cJitter) | 0));
        tactile[o4 + 3] = Math.max(0, Math.min(255, fpot | 0));
      }
    }
    return { terrain, tactile };
  }

  async init() {
    // Stage 1: preloaded in <head> at byte 0 -> fetch ONLY world.json + 473 KB Tier-1 Fractal Earth so the REAL interactive globe boots immediately with ZERO loading screen!
    const canGunzip = typeof DecompressionStream !== "undefined";
    const [worldRes, efRes] = await Promise.all([
      this.fetchRetry("data/world.json?v=3"),
      canGunzip ? this.fetchRetry("data/earth_fractal_t1.bin.gz?v=1") : this.fetchRetry("data/terrain.bin?v=4"),
    ]);
    this.world = await worldRes.json();
    // Fix Qin/Han CHGIS county seats (ending in 'Xian'/'Houguo') that had placeholder fy=-2500,
    // and attach authentic era-updating name timelines for major Chinese cities (Beijing, Nanjing, Shanghai, etc.)!
    const CN_MAJOR_NT = {
      286: { fy: -1045, nt: [[-1045, "Ji (Jicheng)"], [618, "Youzhou"], [1153, "Zhongdu"], [1272, "Dadu"], [1403, "Beijing"]] },
      91:  { fy: -472,  nt: [[-472, "Jinling"], [229, "Jianye"], [313, "Jiankang"], [1368, "Nanjing"]] },
      93:  { fy: -214,  nt: [[-214, "Panyu"], [226, "Guangzhou"]] },
      254: { fy: -221,  nt: [[-221, "Qiantang"], [589, "Hangzhou"], [1129, "Lin'an"], [1276, "Hangzhou"]] },
      237: { fy: -364,  nt: [[-364, "Daliang"], [907, "Bianjing"], [1368, "Kaifeng"]] },
      261: { fy: 223,   nt: [[223, "Xiakou"], [589, "Ezhou"], [1281, "Wuchang"], [1927, "Wuhan"]] },
      266: { fy: 751,   nt: [[751, "Huating"], [1291, "Shanghai"]] },
      90:  { fy: -1046, nt: [[-1046, "Chengzhou"], [-202, "Luoyang"]] },
      92:  { fy: -311,  nt: [[-311, "Chengdu"]] },
    };
    for (const nd of (this.world.nodes || [])) {
      const fix = CN_MAJOR_NT[nd.id];
      if (fix) {
        nd.fy = fix.fy;
        nd.nt = fix.nt;
        nd.name = fix.nt[fix.nt.length - 1][1];
      } else if (/\s+(Xian|Houguo)$/i.test(nd.name)) {
        // Organic Turchin steppe-frontier & Yellow-River -> Yangtze -> Lingnan diffusion (never pop all 74 counties at -221 BCE!)
        if (nd.fy == null || nd.fy < -1600) {
          const dCore = Math.hypot((nd.lon - 112.5) * 0.8, nd.lat - 35.0); // Central Plain / Wei-Yellow River hearth
          if (nd.lat >= 33.0 && nd.lon >= 106.0 && nd.lon <= 119.0) nd.fy = Math.round(-1450 + dCore * 95);
          else if (nd.lat >= 29.5) nd.fy = Math.round(-780 + Math.max(0, 34.0 - nd.lat) * 85 + Math.abs(nd.lon - 114.0) * 18);
          else nd.fy = Math.round(-360 + Math.max(0, 29.5 - nd.lat) * 32);
        }
        nd.name = nd.name.replace(/\s+(Xian|Houguo)$/i, "");
      }
    }
    let usedFractalEarth = false;
    if (canGunzip && efRes && efRes.ok && efRes.body) {
      try {
        const ds = new DecompressionStream("gzip");
        const rawBuf = await new Response(efRes.body.pipeThrough(ds)).arrayBuffer();
        const dec = this.decodeEarthFractalT1(rawBuf);
        if (dec) {
          this.terrain = dec.terrain;
          this.tactileEarth = dec.tactile;
          usedFractalEarth = true;
        }
      } catch (e) { /* fallback below */ }
    }
    if (!usedFractalEarth) {
      const tBuf = (efRes && efRes.ok && !canGunzip) ? await efRes.arrayBuffer() : await (await this.fetchRetry("data/terrain.bin?v=4")).arrayBuffer();
      this.terrain = new Uint8Array(tBuf);
      const Nboot = this.terrain.length / 4;
      this.tactileEarth = new Uint8Array(Nboot * 4);
      for (let i = 0; i < Nboot; i++) {
        const b = this.terrain[i * 4];
        const elev = this.terrain[i * 4 + 1];
        const rgb = BIOME_RGB[b] || BIOME_RGB[5];
        const sh = b <= 1 ? 0 : (elev - 45) * 0.11;
        this.tactileEarth[i * 4]     = Math.max(0, Math.min(255, rgb[0] + sh));
        this.tactileEarth[i * 4 + 1] = Math.max(0, Math.min(255, rgb[1] + sh));
        this.tactileEarth[i * 4 + 2] = Math.max(0, Math.min(255, rgb[2] + sh));
        this.tactileEarth[i * 4 + 3] = (b === 3) ? 160 : 0;
      }
    }
    this.nodeMap = new Uint16Array(this.terrain.length / 4);
    this.polityRle = null;
    this.rivers = [];
    this.estuaries = [];
    this.substrate = null;
    this.hydeClear = null;
    this.hydeMeta = null;
    this.histRoads = { roads: [] };
    this.corrWeights = {};
    this.modernTransport = {};
    this.adnaOverlay = null;
    this.globalH6CityPack = null;

    // Stage 2 (non-blocking): stream polities, nodeMap, rivers, roads, HYDE & substrate right onto the live full-res Earth!
    const loadPhase2 = async () => {
      const [nmapRes, rleRes, tactRes, rivRes, subRes, hydeBinRes, hydeMetaRes, histRoadsRes, corrWRes, modTrRes, estRes] = await Promise.all([
        this.fetchRetry("data/node_map.bin"),
        this.fetchRetry("data/polity_rle.bin"),
        usedFractalEarth ? Promise.resolve(null) : this.fetchRetry("data/tactile_earth.bin?v=3"),
        this.fetchRetry("data/rivers.json?v=4"),
        this.fetchRetry("data/substrate.json?v=2"),
        this.fetchRetry("data/hyde_clear.bin"),
        this.fetchRetry("data/hyde_clear.json"),
        this.fetchRetry("data/hist_roads.json?v=3"),
        this.fetchRetry("data/corridor_weights.json"),
        this.fetchRetry("data/modern_transport.json?v=2"),
        this.fetchRetry("data/estuary_mouths.json?v=1"),
      ]);
      if (nmapRes && nmapRes.ok) this.nodeMap = new Uint16Array(await nmapRes.arrayBuffer());
      if (rleRes && rleRes.ok) {
        this.polityRle = new Uint16Array(await rleRes.arrayBuffer());
        this.decodedPolIdx = -999;
      }
      if (tactRes && tactRes.ok) {
        this.tactileEarth = new Uint8Array(await tactRes.arrayBuffer());
        if (this.glTerrain) this.glTerrain.uploadedBase = false; // force GPU re-upload of real tactile_earth.bin!
      }
      if (rivRes && rivRes.ok) this.rivers = await rivRes.json();
      if (subRes && subRes.ok) this.substrate = await subRes.json();
      if (hydeBinRes && hydeBinRes.ok) this.hydeClear = new Uint8Array(await hydeBinRes.arrayBuffer());
      if (hydeMetaRes && hydeMetaRes.ok) this.hydeMeta = await hydeMetaRes.json();
      if (histRoadsRes && histRoadsRes.ok) this.histRoads = await histRoadsRes.json();
      if (corrWRes && corrWRes.ok) { const cd = await corrWRes.json(); this.corrWeights = cd.edge_weights || {}; }
      if (modTrRes && modTrRes.ok) this.modernTransport = await modTrRes.json();
      if (estRes && estRes.ok) { const e = await estRes.json(); if (Array.isArray(e)) this.estuaries = e; }
      this.overlayDirty = true;
      this._satTerrainKey = null;
      this.staticFrameKey = null;
      this.rebuildMacroOverlay();
      this.render();
    };
    setTimeout(loadPhase2, 40);
    this.pfRun = null;
    this.pfPosteriors = null;
    this.housesOverlay = null;
    this.historicalLayers = null;
    this.hingeBattles = null;
    this.livePosterior = null;
    this.settlementProfiles = {};
    this.terrainRoads = null;
    this.cityGraphs = new Map();
    this._cityRuntimeCache = new Map();
    this.textualPriors = null;
    this.prosopography = null;
    this.osmOldTowns = null;
    this.osmLoading = false;
    this.cityHfIndex = null;
    this.cityHfData = new Map();
    this.cityHfLoading = new Set();
    this.metroHfIndex = null;
    this.metroHfData = new Map();
    this.metroHfLoading = new Set();
    this.cityMiniHfIndex = null;
    this.cityMiniHfData = new Map();
    this.cityMiniHfLoading = new Set();
    this.regionHfIndex = null;
    this.regionHfData = new Map();
    this.regionHfLoading = new Set();
    this.metroDensIndex = null;
    this.metroDensData = new Map();
    this.metroDensLoading = new Set();
    this.liveOsm = (typeof window !== "undefined" && window.LiveOsmTileEngine)
      ? new window.LiveOsmTileEngine(() => {
          clearTimeout(this._hfRedrawTmr);
          this._hfRedrawTmr = setTimeout(() => { this._satTerrainKey = null; this.staticFrameKey = null; this.render(); }, 35);
        })
      : null;
    this.glTerrain = (typeof window !== "undefined" && window.GLTerrainRenderer) ? new window.GLTerrainRenderer() : null;
    this.coastHiRes = null;
    this.urbanEpoch = null;
    this.urbanFabricAtlas = null;
    this.pfLoading = false;
    this._satTerrainKey = null;
    this.urbanHinterland = null;
    this.mesoByNode = new Map();
    const indexMeso = () => {
      this.mesoByNode.clear();
      if (this.livePosterior && this.livePosterior.best_world && this.livePosterior.best_world.node_states) {
        for (const ns of this.livePosterior.best_world.node_states) {
          this.mesoByNode.set(ns.node.toLowerCase(), ns);
        }
      }
    };
    // Lazy-load optional overlays in tiny sequential pairs AFTER core map is ready (lean startup: skip heavy PF & OSM until needed!)
    const loadExtras = async () => {
      const optJson = async (u) => { const r = await this.fetchRetry(u, 2); return (r && r.ok) ? r.json().catch(() => null) : null; };
      const [ho, hb, hl] = await Promise.all([
        optJson("data/houses_overlay.json?v=2"),
        optJson("data/hinge_battles.json?v=2"),
        optJson("data/historical_layers.json?v=1"),
      ]);
      if (ho) this.housesOverlay = ho;
      if (hb) this.hingeBattles = hb.hinges;
      if (hl) this.historicalLayers = hl;
      const [lp, sp] = await Promise.all([optJson("data/live_posterior.json?v=" + Date.now()), optJson("data/settlement_profiles.json?v=1")]);
      if (lp) { this.livePosterior = lp; indexMeso(); }
      if (sp) this.settlementProfiles = sp.profiles || {};
      const [tr, cg, tp, pr, hfi, mhi, cmhi, rhi, mdi, wcm, cft, phn, bme, gsi, dwb, pts, dga, aci, pms, gmd, ten] = await Promise.all([
        optJson("data/terrain_roads.json?v=1"),
        optJson("data/city_graphs.json?v=1"),
        optJson("data/textual_milieu_priors.json?v=1"),
        optJson("data/prosopography.json?v=1"),
        optJson("data/city_hf/index.json?v=3"),
        optJson("data/metro_hf/index.json?v=3"),
        optJson("data/city_mini_hf/index.json?v=2"),
        optJson("data/region_hf/index.json?v=1"),
        optJson("data/metro_density/index.json?v=4"),
        optJson("data/world_city_morphology.json?v=1"),
        optJson("data/city_features.json?v=1"),
        optJson("data/prehistory_network.json?v=1"),
        optJson("data/bayesian_migrations_ensemble.json?v=7"),
        optJson("data/global_settlement_inpainting.json?v=1"),
        optJson("data/dark_window_battles.json?v=1"),
        optJson("data/prosopography_timeline_scenarios.json?v=1"),
        optJson("data/deep_genealogy_abc_posterior.json?v=1"),
        optJson("data/ancient_civilizations_inference.json?v=1"),
        optJson("data/persistent_migration_substrates.json?v=2"),
        optJson("data/global_settlement_morphology_dna.json?v=2"),
        optJson("data/transport_economy_network.json?v=1"),
      ]);
      if (tr) this.terrainRoads = tr;
      if (cg) { for (const c of (cg.cities || [])) for (const al of c.aliases) this.cityGraphs.set(al.toLowerCase(), c); }
      if (tp) this.textualPriors = tp;
      if (pr) this.prosopography = pr;
      if (hfi) this.cityHfIndex = hfi;
      if (mhi) this.metroHfIndex = mhi;
      if (cmhi) { this.cityMiniHfIndex = cmhi; this._miniHfList = cmhi.cities ? Object.values(cmhi.cities) : []; }
      if (rhi) this.regionHfIndex = rhi;
      if (mdi) this.metroDensIndex = mdi;
      if (wcm && Array.isArray(wcm)) this.worldCityMorph = wcm;
      if (cft) this.cityFeatures = cft;
      if (phn) this.prehistNet = phn;
      if (bme) this.bayesMig = bme;
      if (gsi) {
        this.globalInpaint = gsi;
        this.caInpaintById = new Map((gsi.central_asia_inpaint || []).map(c => [c.node_id, c]));
      }
      if (dwb) this.darkBattles = dwb;
      if (pts) this.prosoScenarios = pts;
      if (dga) this.deepGenealogyABC = dga;
      if (aci) this.ancientCivs = aci;
      if (pms) this.persistSubs = pms;
      if (gmd) {
        this.morphDNA = gmd;
        this.morphByUid = new Map((gmd.settlements || []).map(s => [s.uid, s]));
      }
      if (ten) this.transportEcon = ten;
      this.osmRegBboxes = [];
      this.osmTileCatalog = [
        { id: "w_europe", url: "data/osm_tiles/w_europe.json?v=1", bbox: [-10.2, 35.8, 21.5, 55.2], loaded: false, loading: false },
      ];
      optJson("data/osm_regional_roads.json?v=5").then((orr) => {
        if (orr && orr.roads && orr.roads.length) {
          this.osmRegRoads = orr;
          if (orr.bbox) this.osmRegBboxes.push(orr.bbox);
          this.staticFrameKey = null;
          this.render();
        }
      }).catch(() => {});
      Promise.all([
        optJson("data/migration_polities_meta.json?v=2"),
        this.fetchRetry("data/migration_polities_rle.bin?v=2", 2).then((r) => r && r.ok ? r.arrayBuffer() : null),
      ]).then(([mpm, mpb]) => {
        if (!mpm || !mpb) return;
        this.migPolMeta = mpm;
        this.migPolRle = new Uint16Array(mpb);
        for (const [id, info] of Object.entries(mpm.palette || {})) {
          const numId = Number(id);
          this.world.polities[id] = { name: info.name, color: info.color, preUrban: true, subsistence: info.subsistence };
          const rgb = hexToRgb(info.color);
          this.polRgb.set(numId, rgb);
          if (numId >= 0 && numId < this.polR.length) {
            this.polR[numId] = rgb[0]; this.polG[numId] = rgb[1]; this.polB[numId] = rgb[2]; this.polHas[numId] = 1;
          }
        }
        this.decodedPolIdx = -999;
        this.overlayDirty = true;
        this.staticFrameKey = null;
        this.render();
      }).catch(() => {});
      this.fetchRetry("data/coast_hires.bin?v=2", 2)
        .then((res) => res && res.ok ? res.arrayBuffer() : null)
        .then((ab) => {
          if (ab) {
            this.coastHiRes = new Uint8Array(ab);
            this._satTerrainKey = null;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      this.fetchRetry("data/coast_hires_8x.bin?v=3", 2)
        .then((res) => res && res.ok ? res.arrayBuffer() : null)
        .then((ab) => {
          if (ab) {
            this.coastHiRes8x = new Uint8Array(ab);
            this._satTerrainKey = null;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      this.fetchRetry("data/urban_epoch.bin?v=7", 2)
        .then((res) => res && res.ok ? res.arrayBuffer() : null)
        .then((ab) => {
          if (ab) {
            this.urbanEpoch = new Uint8Array(ab);
            this._satTerrainKey = null;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      this.fetchRetry("data/terrain_struct.bin?v=1", 2)
        .then((res) => res && res.ok ? res.arrayBuffer() : null)
        .then((ab) => {
          if (ab) {
            this.terrainStruct = new Uint8Array(ab);
            this._satTerrainKey = null;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      this.fetchRetry("data/road_sdf.bin?v=2", 2)
        .then((res) => res && res.ok ? res.arrayBuffer() : null)
        .then((ab) => {
          if (ab) {
            this.roadSdf = new Uint8Array(ab);
            this._satTerrainKey = null;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      this.fetchRetry("data/urban_fabric_atlas.bin?v=2", 2)
        .then((res) => res && res.ok ? res.arrayBuffer() : null)
        .then((ab) => {
          if (ab) {
            this.urbanFabricAtlas = new Uint8Array(ab);
            this._satTerrainKey = null;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      // Load aDNA Split-Time Constraints & Postulated Unrecorded Settlements overlay
      optJson("data/adna_constraints_overlay.json?v=1").then((adna) => {
        if (adna) {
          this.adnaOverlay = adna;
          this.staticFrameKey = null;
          this.render();
        }
      }).catch(() => {});
      // Load 12-Guild 72,020-Year Fauna & Livestock overlay (3.0 KB gz)
      optJson("data/fauna_guilds_overlay.json?v=1").then((fau) => {
        if (fau) {
          this.faunaOverlay = fau;
          this.staticFrameKey = null;
          this.render();
        }
      }).catch(() => {});
      // Load Global H6 Compressed City Pack (108-600 cities in <1.6 MB gz, native DecompressionStream)
      this.fetchRetry("data/global_h6_city_pack.json.gz?v=1", 1)
        .then(async (res) => {
          if (!res || !res.ok) return null;
          if (typeof DecompressionStream !== "undefined" && res.body) {
            const ds = new DecompressionStream("gzip");
            const txt = await new Response(res.body.pipeThrough(ds)).text();
            return JSON.parse(txt);
          }
          return null;
        })
        .then((pack) => {
          if (pack && pack.cities) {
            this.globalH6CityPack = pack;
            this.staticFrameKey = null;
            this.render();
          }
        }).catch(() => {});
      this.staticFrameKey = null;
      this.render();
    };
    setTimeout(loadExtras, 250);
    // Removed unused 30s live_posterior.json setInterval polling (caused idle 404s & background redraws on GitHub Pages)
    this.netCacheKey = null;
    this.netCacheData = null;
    this.rows = this.world.grid.rows;
    this.cols = this.world.grid.cols;
    this.curPolGrid = new Uint16Array(this.rows * this.cols);
    this.nextPolGrid = new Uint16Array(this.rows * this.cols);
    this.decodedPolIdx = -1;
    this.orgCacheIdx = -1;
    this.orgNodePol = new Int32Array(this.world.nodes.length);
    this.orgNextPol = new Int32Array(this.world.nodes.length);
    this.orgCore = new Map(); // pid -> {gx, gy, cnt}

    // Precompute lookup tables
    this.nodeById = new Map();
    for (const nd of this.world.nodes) this.nodeById.set(nd.id, nd);

    this.caPosById = new Map();
    this.caPosArr = new Int16Array(Math.max(1024, this.world.nodes.length + 1)).fill(-1);
    this.world.ca.node_ids.forEach((id, i) => {
      this.caPosById.set(id, i);
      if (id < this.caPosArr.length) this.caPosArr[id] = i;
    });

    this.plaguePosById = new Map();
    this.plaguePosArr = new Int16Array(Math.max(1024, this.world.nodes.length + 1)).fill(-1);
    this.world.plague.node_ids.forEach((id, i) => {
      this.plaguePosById.set(id, i);
      if (id < this.plaguePosArr.length) this.plaguePosArr[id] = i;
    });

    this.polRgb = new Map();
    this.polR = new Uint8Array(10000);
    this.polG = new Uint8Array(10000);
    this.polB = new Uint8Array(10000);
    this.polHas = new Uint8Array(10000);
    for (const [id, info] of Object.entries(this.world.polities)) {
      const numId = Number(id);
      const rgb = hexToRgb(info.color);
      this.polRgb.set(numId, rgb);
      if (numId >= 0 && numId < 10000) {
        this.polR[numId] = rgb[0];
        this.polG[numId] = rgb[1];
        this.polB[numId] = rgb[2];
        this.polHas[numId] = 1;
      }
    }

    // Build adjacency list for live simulation & clean historical trunk-corridor network (no Delaunay spiderweb!)
    const nNodes = this.world.nodes.length;
    const isSynthNode = (nd) => /^(desert|steppe|forest|farmland)\s+[-0-9]/i.test(nd.name);
    this.isSynth = new Uint8Array(nNodes);
    for (let i = 0; i < nNodes; i++) this.isSynth[i] = isSynthNode(this.world.nodes[i]) ? 1 : 0;

    this.adj = Array.from({ length: nNodes }, () => []);
    for (const e of this.world.edges) {
      const u = e[0], v = e[1], days = e[2], isSea = e[3];
      const cost = isSea ? days * 4.0 : days; // TerrainArmy-style sea friction
      this.adj[u].push([v, cost]);
      this.adj[v].push([u, cost]);
    }

    // Extract clean trunk corridors: real historical roads + MST backbone of real cities + top sea lanes (no triangulated mesh!)
    const parent = Int32Array.from({ length: nNodes }, (_, i) => i);
    const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra === rb) return false; parent[ra] = rb; return true; };

    const kept = new Uint8Array(this.world.edges.length);
    const landDeg = new Uint16Array(nNodes);
    const seaDeg = new Uint16Array(nNodes);

    // 1. Always keep real historical paved/trunk roads between real cities
    const sortedIdx = Array.from({ length: this.world.edges.length }, (_, i) => i)
      .sort((a, b) => this.world.edges[a][2] - this.world.edges[b][2]);

    for (const i of sortedIdx) {
      const e = this.world.edges[i];
      const u = e[0], v = e[1], isSea = e[3], isRoad = e[4];
      if (isRoad && !isSea && !this.isSynth[u] && !this.isSynth[v]) {
        kept[i] = 1;
        union(u, v);
        landDeg[u]++; landDeg[v]++;
      }
    }
    // 2. Kruskal MST across remaining real-city land edges so every city joins a clean tree/corridor backbone
    for (const i of sortedIdx) {
      if (kept[i]) continue;
      const e = this.world.edges[i];
      const u = e[0], v = e[1], days = e[2], isSea = e[3];
      if (!isSea && !this.isSynth[u] && !this.isSynth[v] && days <= 22) {
        if (union(u, v)) {
          kept[i] = 1;
          landDeg[u]++; landDeg[v]++;
        }
      }
    }
    // 3. Add a few key regional land connectors (degree < 2, short) and major port-to-port sea lanes (max 2 per port)
    for (const i of sortedIdx) {
      if (kept[i]) continue;
      const e = this.world.edges[i];
      const u = e[0], v = e[1], days = e[2], isSea = e[3];
      if (this.isSynth[u] || this.isSynth[v]) continue;
      if (!isSea && days <= 8 && (landDeg[u] < 2 || landDeg[v] < 2)) {
        kept[i] = 1;
        landDeg[u]++; landDeg[v]++;
      } else if (isSea && days <= 18 && seaDeg[u] < 2 && seaDeg[v] < 2) {
        kept[i] = 1;
        seaDeg[u]++; seaDeg[v]++;
      }
    }
    this.trunkEdges = [];
    for (let i = 0; i < this.world.edges.length; i++) {
      if (kept[i]) this.trunkEdges.push(this.world.edges[i]);
    }

    // Precompute incoming trunk-road bearing vectors per city for realistic ribbon-corridor urban growth
    this.cityAngles = Array.from({ length: nNodes }, () => []);
    for (const e of this.trunkEdges) {
      if (e[3]) continue; // land corridors drive overland ribbon sprawl
      const u = e[0], v = e[1];
      const nu = this.world.nodes[u], nv = this.world.nodes[v];
      if (!nu || !nv) continue;
      const dx = nv.gx - nu.gx, dy = nv.gy - nu.gy;
      const d = Math.hypot(dx, dy);
      if (d > 1e-3) {
        this.cityAngles[u].push([dx / d, dy / d]);
        this.cityAngles[v].push([-dx / d, -dy / d]);
      }
    }
    this.cityLotCache = new Map();
    this.citySporeCache = new Map();

    // Offscreen macro canvas (cols x rows) for ultra-fast base + overlay rendering
    this.baseCanvas = document.createElement("canvas");
    this.baseCanvas.width = this.cols;
    this.baseCanvas.height = this.rows;
    this.baseCtx = this.baseCanvas.getContext("2d");
    this.baseImg = this.baseCtx.createImageData(this.cols, this.rows);
    this.flatRgba = new Uint8ClampedArray(this.rows * this.cols * 4);

    this._bootDone = true;
    this.initProjectionGeometry();
    this.buildProjLut();
    this.buildBaseTerrainRgb();
    this.bindUI();
    this.resize();
    this.jumpTo("world");
    this.updateLegend();
    this.rebuildMacroOverlay();
    requestAnimationFrame((t) => this.loop(t));
  }

  buildBaseTerrainRgb() {
    const N = this.rows * this.cols;
    this.baseRgb = new Uint8ClampedArray(N * 3);
    for (let i = 0; i < N; i++) {
      const b = this.terrain[i * 4];
      const elev = this.terrain[i * 4 + 1];
      const rough = this.terrain[i * 4 + 3];
      const gx = i % this.cols;
      const gy = (i - gx) / this.cols;
      let [r, g, bl] = BIOME_RGB[b] || BIOME_RGB[5];
      // Subtle pixel-art relief shading & dither from elevation/roughness
      const dither = (hash2(gx, gy, 1) - 0.5) * 10;
      const shade = b <= 1 ? 0 : ((elev - 45) * 0.11 - rough * 0.05);
      this.baseRgb[i * 3] = Math.max(0, Math.min(255, r + shade + dither));
      this.baseRgb[i * 3 + 1] = Math.max(0, Math.min(255, g + shade + dither));
      this.baseRgb[i * 3 + 2] = Math.max(0, Math.min(255, bl + shade + dither));
    }
  }

  getPfPosterior(yr) {
    const eras = this.pfPosteriors;
    if (!eras || !eras.length) {
      return { p_att: 0.14, q: 1.8, h: 85.0, gamma: 1.0, s0: 0.0035, c0: 0.0003, nu: 0.015, w_s: 0.9 };
    }
    if (yr <= eras[0].year) return eras[0];
    if (yr >= eras[eras.length - 1].year) return eras[eras.length - 1];
    let lo = 0;
    while (lo + 1 < eras.length && eras[lo + 1].year <= yr) lo++;
    const a = eras[lo], b = eras[lo + 1];
    const t = (yr - a.year) / Math.max(1, b.year - a.year);
    const out = {};
    for (const k of ["p_att", "q", "h", "gamma", "s0", "c0", "nu", "w_s"]) {
      out[k] = (a[k] ?? 0) * (1 - t) + (b[k] ?? 0) * t;
    }
    return out;
  }

  initSimFromCurrentDecade() {
    const tIdx = Math.min(this.timeIdx, this.world.decades.length - 1);
    this.decodePolityFrame(tIdx);
    const yr0 = this.world.decades[tIdx];
    const nNodes = this.world.nodes.length;
    const own = new Int32Array(nNodes);
    const sub = new Int32Array(nNodes);
    const pop = new Float32Array(nNodes);
    const cap = new Map();
    const polNodes = new Map();

    for (const nd of this.world.nodes) {
      const gx = Math.min(this.cols - 1, Math.max(0, Math.round(nd.gx)));
      const gy = Math.min(this.rows - 1, Math.max(0, Math.round(nd.gy)));
      const pid = this.curPolGrid[gy * this.cols + gx] || 0;
      own[nd.id] = pid;
      sub[nd.id] = pid;
      // Ground node demographic weight in real HYDE urban pop + lowland/port productivity
      const urbK = this.getCityUrbanK(nd.id, yr0);
      pop[nd.id] = (1.0 + Math.log1p(urbK) * 0.65) * (nd.port ? 1.35 : 1.0) * Math.max(0.30, 1.25 - nd.elev / 3500);
      if (pid > 0) {
        if (!polNodes.has(pid)) polNodes.set(pid, []);
        polNodes.get(pid).push(nd.id);
      }
    }
    const dyn = new Map();
    for (const [pid, list] of polNodes.entries()) {
      let best = list[0];
      for (const id of list) if (pop[id] > pop[best]) best = id;
      cap.set(pid, best);
      // Initialize live Dynastic Extended Mind agent per polity
      const mInit = yr0 >= 1450 ? 0.95 : (yr0 >= 1000 ? 0.65 : 0.45);
      const cInit = (Math.random() - 0.35) * 1.4;
      dyn.set(pid, { C: cInit, M: mInit, age: Math.random() * 20, strat: cInit > 0.65 ? "Expansionist" : "Consolidation" });
    }
    this.sim.active = true;
    this.sim.startYear = this.world.decades[tIdx];
    this.sim.year = this.sim.startYear;
    this.sim.own = own;
    this.sim.substrate = sub;
    this.sim.pop = pop;
    this.sim.cap = cap;
    this.sim.dyn = dyn;
    this.sim.nextPid = 5000;
    this.sim.names = new Map();
    this.sim.colors = new Map();
    this.mode = "sim";
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === "sim"));
    document.getElementById("simControls").style.display = "flex";
    if (typeof this.updateChronicle === "function") this.updateChronicle();
    document.getElementById("yearDisplay").textContent = `${formatYear(this.sim.year)}*`;
    this.updateLegend();
    this.overlayDirty = true;
    this.render();
  }

  stepSimulation() {
    if (!this.sim.active) this.initSimFromCurrentDecade();
    const s = this.sim;
    const nNodes = this.world.nodes.length;
    const own = s.own;
    const pop = s.pop;

    // Advance per-polity Dynastic Extended Mind, Best-of-N Selective Mentoring & Grand Strategy!
    if (s.dyn) {
      for (const [pid, d] of s.dyn.entries()) {
        d.age += 10;
        const mCap = s.year >= 1450 ? 1.6 : 1.25;
        if (d.age >= 24 && Math.random() < 0.45) {
          // Generational succession (Best-of-3 mentoring post-1400, N=2 earlier)
          const N = s.year >= 1400 ? 3 : 2;
          let bestC = -9;
          for (let k = 0; k < N; k++) {
            const cand = 0.67 * d.C + 0.74 * ((Math.random() + Math.random() + Math.random() - 1.5) * 1.15) + 0.25 * d.M;
            if (cand > bestC) bestC = cand;
          }
          const splitSelf = bestC < -0.60 && d.M > 0.55;
          d.C = Math.max(-2.2, Math.min(2.6, bestC));
          d.M = splitSelf ? Math.max(0.15, d.M * 0.68) : Math.min(mCap, d.M * 0.92 + 0.14 + 0.05 * Math.max(0, d.C));
          d.age = 0;
          d.strat = splitSelf ? "Split-Self Crisis" : (d.C > 0.65 ? "Expansionist" : "Consolidation");
        } else {
          d.M = Math.min(mCap, Math.max(0.15, d.M + (d.strat === "Split-Self Crisis" ? -0.05 : 0.03)));
          if (d.strat === "Split-Self Crisis" && d.age > 15 && Math.random() < 0.35) d.strat = "Consolidation";
        }
      }
    }

    // 3 substeps per decade — driven by real era-interpolated Python PF posterior parameters!
    const pf = this.getPfPosterior(s.year);
    const reachScale = Math.max(12.0, (pf.h * 0.72) * (s.reach / 45.0));
    const qExp = Math.max(0.6, Math.min(3.0, pf.q || 1.8));
    const pAtt = Math.max(0.03, Math.min(0.45, (pf.p_att || 0.14) * s.agg));
    const pSecBase = Math.max(0.0005, (pf.s0 || 0.0035) * (10.0 / 6.0) * s.frag);
    const gammaDef = Math.max(0.1, pf.gamma || 1.0);
    const nuForm = Math.max(0.002, pf.nu || 0.015);
    for (let sub = 0; sub < 3; sub++) {
      // Compute polity power (sum of member pop) and node count
      const polPop = new Map();
      const polCnt = new Map();
      for (let i = 0; i < nNodes; i++) {
        const p = own[i];
        if (p > 0) {
          polPop.set(p, (polPop.get(p) || 0) + pop[i]);
          polCnt.set(p, (polCnt.get(p) || 0) + 1);
        }
      }

      const nextOwn = new Int32Array(own);
      // 1. Conquest along edges (real PF power-decay-with-distance & terrain roughness)
      for (let i = 0; i < nNodes; i++) {
        const nbs = this.adj[i];
        if (!nbs || !nbs.length) continue;
        const [attNode, edgeCost] = nbs[(Math.random() * nbs.length) | 0];
        const A = own[attNode];
        const D = own[i];
        if (A > 0 && A !== D && Math.random() < pAtt) {
          const nd = this.world.nodes[i];
          const capA = s.cap.get(A) ?? attNode;
          const nCapA = this.world.nodes[capA];
          const dA = Math.hypot(nd.gx - nCapA.gx, nd.gy - nCapA.gy) * 0.8 + edgeCost * 0.35;
          const dynA = s.dyn ? s.dyn.get(A) : null;
          const dynBoostA = dynA ? (dynA.strat === "Expansionist" ? 1.28 : (dynA.strat === "Split-Self Crisis" ? 0.68 : 1.0)) * Math.exp(0.18 * dynA.C) : 1.0;
          const pA = (polPop.get(A) || 1) * dynBoostA * Math.exp(-dA / reachScale);
          let pD = pop[i] * (pf.w_s || 0.9);
          if (D > 0) {
            const capD = s.cap.get(D) ?? i;
            const nCapD = this.world.nodes[capD];
            const dD = Math.hypot(nd.gx - nCapD.gx, nd.gy - nCapD.gy) * 0.8;
            const dynD = s.dyn ? s.dyn.get(D) : null;
            const dynBoostD = dynD ? (dynD.strat === "Split-Self Crisis" ? 0.65 : 1.0) * Math.exp(0.16 * dynD.C + 0.14 * dynD.M) : 1.0;
            pD = (polPop.get(D) || 1) * dynBoostD * Math.exp(-dD / reachScale);
          }
          const defBonus = 1.0 + gammaDef * Math.min(1.0, Math.max(0, nd.elev / 1600));
          const pAq = Math.pow(Math.max(pA, 1e-6), qExp);
          const pDq = Math.pow(Math.max(pD * defBonus, 1e-6), qExp);
          const pWin = pAq / (pAq + pDq + 1e-9);
          if (Math.random() < pWin) {
            nextOwn[i] = A;
          }
        }
      }

      // 2. Secession of distant provinces & state formation (real PF era-calibrated s0 & nu)
      for (let i = 0; i < nNodes; i++) {
        const p = nextOwn[i];
        const nd = this.world.nodes[i];
        if (p > 0) {
          const c = s.cap.get(p);
          if (c !== undefined && c !== i) {
            const nC = this.world.nodes[c];
            const dist = Math.hypot(nd.gx - nC.gx, nd.gy - nC.gy) * 0.8;
            const pSec = pSecBase * (1.0 - Math.exp(-dist / reachScale));
            if (Math.random() < pSec) {
              const np = s.nextPid++;
              nextOwn[i] = np;
              s.cap.set(np, i);
              s.names.set(np, `${nd.name} Realm`);
              const col = [80 + ((np * 73) % 160), 80 + ((np * 139) % 160), 80 + ((np * 197) % 160)];
              s.colors.set(np, col);
              this.polRgb.set(np, col);
              if (np < 8192) { this.polR[np] = col[0]; this.polG[np] = col[1]; this.polB[np] = col[2]; this.polHas[np] = 1; }
            }
          }
        } else if (Math.random() < nuForm * Math.min(1.0, pop[i] / 5.0)) {
          const np = s.nextPid++;
          nextOwn[i] = np;
          s.cap.set(np, i);
          s.names.set(np, `${nd.name} State`);
          const col = [90 + ((np * 53) % 150), 90 + ((np * 107) % 150), 90 + ((np * 173) % 150)];
          s.colors.set(np, col);
          this.polRgb.set(np, col);
          if (np < 8192) { this.polR[np] = col[0]; this.polG[np] = col[1]; this.polB[np] = col[2]; this.polHas[np] = 1; }
        }
      }

      // 3. Over-extension collapse for huge empires
      for (const [p, cnt] of polCnt.entries()) {
        if (cnt > 18 && Math.random() < 0.004 * s.frag * (cnt / 25)) {
          // Fragment periphery into local realms while core survives
          const c = s.cap.get(p);
          const nC = c !== undefined ? this.world.nodes[c] : null;
          for (let i = 0; i < nNodes; i++) {
            if (nextOwn[i] === p && i !== c && nC) {
              const nd = this.world.nodes[i];
              if (Math.hypot(nd.gx - nC.gx, nd.gy - nC.gy) > 25 && Math.random() < 0.45) {
                nextOwn[i] = 0;
              }
            }
          }
        }
      }

      // Update capitals if lost & slowly assimilate substrate
      for (let i = 0; i < nNodes; i++) {
        own[i] = nextOwn[i];
        if (own[i] > 0 && s.substrate[i] !== own[i] && Math.random() < 0.04) {
          s.substrate[i] = own[i]; // gradual cultural assimilation over ~75-100 yrs
        }
      }
      for (const [p, c] of Array.from(s.cap.entries())) {
        if (own[c] !== p) {
          let best = -1;
          for (let i = 0; i < nNodes; i++) {
            if (own[i] === p && (best < 0 || pop[i] > pop[best])) best = i;
          }
          if (best >= 0) s.cap.set(p, best);
          else s.cap.delete(p);
        }
      }
    }

    s.year += 10;
    document.getElementById("yearDisplay").textContent = `${formatYear(s.year)}*`;
    this.overlayDirty = true;
    this.staticFrameKey = null;
    this.updateChronicle();
    this.render();
  }

  getPolityName(pid) {
    if (pid <= 0) return "Unmapped / Stateless";
    if (this.sim.names.has(pid)) return this.sim.names.get(pid);
    return this.world.polities[String(pid)]?.name || `Polity ${pid}`;
  }

  decodeRleInto(tIdx, targetArr) {
    const [off, len] = this.world.rle_offsets[Math.min(tIdx, this.world.rle_offsets.length - 1)];
    const rle = this.polityRle;
    if (!rle) { targetArr.fill(0); return; }
    let p = 0;
    for (let k = off, end = off + len; k < end; k += 2) {
      const val = rle[k], cnt = rle[k + 1];
      targetArr.fill(val, p, p + cnt);
      p += cnt;
    }
  }

  getAtlasYears() {
    if (this._atlasYears) return this._atlasYears;
    const decs = (this.world && this.world.decades) ? this.world.decades : [];
    const yrs = [...this.prehistYears];
    for (const d of decs) {
      if (d < 1900) yrs.push(d);
    }
    for (let y = 1900; y <= 2020; y++) yrs.push(y);
    this._atlasYears = yrs;
    return yrs;
  }

  yearToDecadeIdx(yr) {
    const decs = (this.world && this.world.decades) ? this.world.decades : [];
    if (!decs.length) return 0;
    let bestI = 0, bestD = 1e9;
    for (let i = 0; i < decs.length; i++) {
      const d = Math.abs(decs[i] - yr);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    return bestI;
  }

  getCurrentYear() {
    if (this.mode === "sim") return this.sim.year;
    if (this.mode === "plague") return this.world.plague.years[Math.min(this.timeIdx, this.world.plague.years.length - 1)];
    const yrs = this.getAtlasYears();
    return yrs[Math.max(0, Math.min(yrs.length - 1, this.timeIdx))];
  }

  isPrehistActive() {
    return this.mode === "polities" && this.timeIdx < this.prehistCount;
  }

  overlayMigPolInto(yr, targetArr, overwriteAll) {
    if (!this.migPolMeta || !this.migPolRle || !this.opts.bayesMig) return;
    const kfs = this.migPolMeta.keyframes;
    if (yr < kfs[0] - 2000 || yr > kfs[kfs.length - 1] + 100) return;
    let bestI = 0, bestD = 1e12;
    for (let i = 0; i < kfs.length; i++) {
      const d = Math.abs(kfs[i] - yr);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    const [off, len] = this.migPolMeta.rle_offsets[bestI];
    const rle = this.migPolRle;
    const sr = this.migPolMeta.rows, sc = this.migPolMeta.cols, scale = this.migPolMeta.scale || 5;
    const cols = this.cols;
    let p = 0;
    for (let k = off, end = off + len; k < end; k += 2) {
      const val = rle[k], cnt = rle[k + 1];
      if (val > 0) {
        for (let m = 0; m < cnt; m++) {
          const idx5 = p + m;
          const r5 = (idx5 / sc) | 0, c5 = idx5 - r5 * sc;
          const rBase = r5 * scale, cBase = c5 * scale;
          for (let dr = 0; dr < scale; dr++) {
            const rowOff = (rBase + dr) * cols + cBase;
            for (let dc = 0; dc < scale; dc++) {
              const gi = rowOff + dc;
              if (overwriteAll || targetArr[gi] === 0) targetArr[gi] = val;
            }
          }
        }
      }
      p += cnt;
    }
  }

  decodePolityFrame(tIdx) {
    const isPre = tIdx < this.prehistCount;
    const yr = isPre ? this.prehistYears[tIdx] : this.getAtlasYears()[Math.min(this.getAtlasYears().length - 1, tIdx)];
    const cacheKey = isPre ? (-1000 - tIdx) : this.yearToDecadeIdx(yr);
    if (this.decodedPolIdx === cacheKey) return;
    if (isPre) {
      this.curPolGrid.fill(0);
      this.nextPolGrid.fill(0);
      this.overlayMigPolInto(yr, this.curPolGrid, true);
      const nextYr = tIdx + 1 < this.prehistCount ? this.prehistYears[tIdx + 1] : this.world.decades[0];
      this.overlayMigPolInto(nextYr, this.nextPolGrid, true);
    } else {
      this.decodeRleInto(cacheKey, this.curPolGrid);
      const nextIdx = Math.min(cacheKey + 1, this.world.rle_offsets.length - 1);
      this.decodeRleInto(nextIdx, this.nextPolGrid);
      // Fill ONLY stateless/pre-urban (pid===0) cells so formal polities cleanly subsume earlier populations!
      this.overlayMigPolInto(yr, this.curPolGrid, false);
      this.overlayMigPolInto(this.world.decades[nextIdx], this.nextPolGrid, false);
    }
    this.decodedPolIdx = cacheKey;
    this.orgCacheIdx = -1;
  }

  // Snap coastal ports / shoreline cities to nearest non-zero polity pixel within 2 cells (~40 km)
  // so Tripoli, Benghazi, Carthage, Algiers, Tyre, Palermo, etc. never land on an ocean pid=0 cell!
  samplePolitySnap(grid, gx, gy) {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.round(gx)));
    const cy = Math.min(this.rows - 1, Math.max(0, Math.round(gy)));
    const p0 = grid[cy * this.cols + cx];
    if (p0 > 0) return p0;
    for (let rad = 1; rad <= 2; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= this.rows) continue;
        for (let dx = -rad; dx <= rad; dx++) {
          if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
          const nx = cx + dx;
          if (nx < 0 || nx >= this.cols) continue;
          const pv = grid[ny * this.cols + nx];
          if (pv > 0) return pv;
        }
      }
    }
    return 0;
  }

  updateOrganismState() {
    const key = this.mode === "sim" ? `sim_${this.sim.year}` : `pol_${this.timeIdx}`;
    if (this.orgCacheIdx === key) return;
    this.orgCacheIdx = key;
    const yr = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
    const polNodes = new Map();
    for (const nd of this.world.nodes) {
      let p = 0, pNext = 0;
      if (this.mode === "sim" && this.sim.active) {
        p = this.sim.own[nd.id];
        pNext = p;
      } else {
        p = this.samplePolitySnap(this.curPolGrid, nd.gx, nd.gy);
        pNext = this.samplePolitySnap(this.nextPolGrid, nd.gx, nd.gy);
      }
      this.orgNodePol[nd.id] = p;
      this.orgNextPol[nd.id] = pNext;
      if (p > 0) {
        if (!polNodes.has(p)) polNodes.set(p, []);
        polNodes.get(p).push(nd);
      }
    }
    this.orgCore.clear();
    for (const [pid, list] of polNodes.entries()) {
      let best = list[0], bestU = -1;
      for (const nd of list) {
        const u = this.getCityUrbanK(nd.id, yr) + (nd.port ? 5 : 0);
        if (u > bestU) { bestU = u; best = nd; }
      }
      this.orgCore.set(pid, { gx: best.gx, gy: best.gy, id: best.id, cnt: list.length });
    }
  }

  // Dated satellite towns: at 0% Network Weight, render as polity-coloured settlement constellations
  // across all regional/macro zooms; otherwise subtle hamlets at close street zoom (>= 18x).
  drawFortificationsAndWalls(ctx, W, H, curYr) {
    const z = this.zoom;
    if (z < 6 || this.mode === "plague") return;
    const step = z >= 120 ? 3 : 2;
    const snap = (v) => Math.round(v / step) * step;

    // 1. REAL HISTORICAL GREAT FRONTIER WALLS (NW-lit stone ramparts + periodic watchtowers + SE cast shadow!)
    const WALLS = [
      { y0: 122, y1: 410, pts: [[54.95, -3.21], [54.99, -2.72], [55.02, -2.32], [55.01, -1.96], [54.99, -1.53]] }, // Hadrian's Wall
      { y0: 142, y1: 165, pts: [[55.93, -4.48], [55.96, -4.12], [56.00, -3.76], [56.01, -3.55]] }, // Antonine Wall
      { y0: 85,  y1: 260, pts: [[50.52, 7.31], [50.32, 7.82], [50.38, 8.55], [50.10, 9.02], [49.42, 9.48], [48.98, 9.92], [49.02, 10.65], [48.91, 11.75]] }, // Limes Germanicus & Raetian Limes
      { y0: -215, y1: 1900, pts: [[40.00, 119.76], [40.43, 116.56], [40.36, 115.99], [40.12, 113.30], [39.65, 111.45], [38.30, 109.72], [37.55, 105.18], [39.77, 98.29]] }, // Great Wall of China
      { y0: 785, y1: 1100, pts: [[53.30, -3.38], [52.85, -3.10], [52.34, -3.05], [51.64, -2.67]] }, // Offa's Dyke
      { y0: 737, y1: 1250, pts: [[54.48, 9.35], [54.50, 9.52], [54.52, 9.65]] }, // Danevirke
      { y0: 420, y1: 750,  pts: [[37.13, 54.03], [37.24, 54.82], [37.42, 55.65]] }, // Great Wall of Gorgan
      { y0: 507, y1: 700,  pts: [[41.07, 28.25], [41.28, 28.34], [41.48, 28.36]] }, // Anastasian Wall
    ];
    for (let wi = 0; wi < WALLS.length; wi++) {
      const w = WALLS[wi];
      if (curYr < w.y0 || curYr > w.y1) continue;
      const sPts = w.pts.map(([la, lo]) => this.projToScreen(...this.latLonToProj(la, lo)));
      let inView = false;
      for (const p of sPts) if (p[0] >= -40 && p[0] <= W + 40 && p[1] >= -40 && p[1] <= H + 40) { inView = true; break; }
      if (!inView) continue;

      ctx.save();
      ctx.lineCap = "square";
      ctx.lineJoin = "miter";
      const lw = Math.max(step, Math.min(step * 2.2, 1.4 + Math.log1p(z) * 0.55));
      ctx.beginPath();
      ctx.moveTo(snap(sPts[0][0]) + step, snap(sPts[0][1]) + step);
      for (let k = 1; k < sPts.length; k++) ctx.lineTo(snap(sPts[k][0]) + step, snap(sPts[k][1]) + step);
      ctx.lineWidth = lw;
      ctx.strokeStyle = "rgba(26, 24, 20, 0.62)";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(snap(sPts[0][0]), snap(sPts[0][1]));
      for (let k = 1; k < sPts.length; k++) ctx.lineTo(snap(sPts[k][0]), snap(sPts[k][1]));
      ctx.lineWidth = lw;
      ctx.strokeStyle = "#d8ccb0";
      ctx.stroke();

      const tw = Math.max(step * 1.5, lw * 1.45);
      for (let k = 0; k < sPts.length - 1; k++) {
        const [x0, y0] = sPts[k], [x1, y1] = sPts[k + 1];
        const segLen = Math.hypot(x1 - x0, y1 - y0);
        const nTow = Math.max(1, Math.min(18, Math.floor(segLen / Math.max(14, step * 7))));
        for (let t = 0; t <= nTow; t++) {
          const tx = snap(x0 + (x1 - x0) * (t / nTow));
          const ty = snap(y0 + (y1 - y0) * (t / nTow));
          if (tx < -10 || tx > W + 10 || ty < -10 || ty > H + 10) continue;
          ctx.fillStyle = "rgba(26, 24, 20, 0.65)";
          ctx.fillRect(tx - tw * 0.5 + step * 0.7, ty - tw * 0.5 + step * 0.7, tw, tw);
          ctx.fillStyle = "#e6dcc0";
          ctx.fillRect(tx - tw * 0.5, ty - tw * 0.5, tw, tw);
          ctx.fillStyle = "#9e9278";
          ctx.fillRect(tx - tw * 0.25, ty - tw * 0.25, tw * 0.5, tw * 0.5);
        }
      }
      ctx.restore();
    }

    // 2. Keep real Great Frontier Walls above; skip generic zoomed-out fort marker blocks next to cities!
    return;
    const polPix = this.curPolGrid;
    const u = step;
    const stampFort = (sx, sy, kind, rgb) => {
      const qx = snap(sx), qy = snap(sy);
      if (qx < -20 || qx > W + 20 || qy < -20 || qy > H + 20) return;
      const bCol = rgb ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : "#c94a3a";
      ctx.fillStyle = "rgba(20, 22, 18, 0.58)";
      ctx.fillRect(qx - u * 1.5 + u, qy - u * 1.5 + u, u * 4, u * 4);
      if (kind === "castrum") {
        ctx.fillStyle = "#d8ccb0";
        ctx.fillRect(qx - u * 2, qy - u * 2, u * 4, u * 4);
        ctx.fillStyle = "#a89878";
        ctx.fillRect(qx - u, qy - u, u * 2, u * 2);
        ctx.fillStyle = "#c85e3e";
        ctx.fillRect(qx - u * 0.5, qy - u * 0.5, u, u);
        ctx.fillStyle = "#efe6cc";
        ctx.fillRect(qx - u * 2, qy - u * 2, u, u);
        ctx.fillRect(qx + u, qy - u * 2, u, u);
        ctx.fillRect(qx - u * 2, qy + u, u, u);
        ctx.fillRect(qx + u, qy + u, u, u);
      } else if (kind === "starfort") {
        ctx.fillStyle = "#c8bda0";
        ctx.fillRect(qx - u * 2, qy - u, u * 4, u * 2);
        ctx.fillRect(qx - u, qy - u * 2, u * 2, u * 4);
        ctx.fillStyle = "#e4d9be";
        ctx.fillRect(qx - u, qy - u, u * 2, u * 2);
        ctx.fillStyle = "#8a7e66";
        ctx.fillRect(qx - u * 0.5, qy - u * 0.5, u, u);
      } else {
        ctx.fillStyle = "#cfc5ae";
        ctx.fillRect(qx - u * 2, qy - u * 1.5, u * 4, u * 3);
        ctx.fillStyle = "#7a8268";
        ctx.fillRect(qx - u, qy - u * 0.5, u * 2, u);
        ctx.fillStyle = "#e8e0cc";
        ctx.fillRect(qx - u * 1.5, qy - u * 1.5, u * 2, u * 2);
        ctx.fillStyle = "#9c9482";
        ctx.fillRect(qx - u * 0.5, qy - u * 0.5, u, u);
      }
      ctx.fillStyle = bCol;
      ctx.fillRect(qx, qy - u * 2, u, u);
    };

    const fortKind = curYr < 500 ? "castrum" : (curYr >= 1540 ? "starfort" : "castle");
    const [vgx0, vgy0] = this.screenToGrid(-30, -30);
    const [vgx1, vgy1] = this.screenToGrid(W + 30, H + 30);
    const minGx = Math.min(vgx0, vgx1) - 1, maxGx = Math.max(vgx0, vgx1) + 1;
    const minGy = Math.min(vgy0, vgy1) - 1, maxGy = Math.max(vgy0, vgy1) + 1;
    let drawn = 0;

    for (let ni = 0; ni < this.world.nodes.length && drawn < 120; ni++) {
      const nd = this.world.nodes[ni];
      if (this.isSynth[nd.id] === 1) continue;
      if (nd.gx < minGx || nd.gx > maxGx || nd.gy < minGy || nd.gy > maxGy) continue;
      const gix = Math.max(0, Math.min(this.cols - 1, Math.round(nd.gx)));
      const giy = Math.max(0, Math.min(this.rows - 1, Math.round(nd.gy)));
      const pid = polPix ? polPix[giy * this.cols + gix] : 0;
      if (!pid) continue;
      const rgb = this.polRgb.get(pid);

      const sp = this.settlementProfiles && this.settlementProfiles[String(nd.id)];
      const hasWikidataCastle = sp && sp.castle_count > 0 && curYr >= (sp.earliest_castle_yr || 950);
      let isFrontier = false;
      if (polPix) {
        for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
          const nx = gix + dx, ny = giy + dy;
          if (nx >= 0 && nx < this.cols && ny >= 0 && ny < this.rows) {
            const np = polPix[ny * this.cols + nx];
            if (np !== pid && this.terrain[(ny * this.cols + nx) * 4] > 1) { isFrontier = true; break; }
          }
        }
      }
      if (!hasWikidataCastle && !isFrontier) continue;

      const nForts = (hasWikidataCastle && isFrontier && z >= 35) ? 2 : 1;
      for (let fi = 0; fi < nForts; fi++) {
        const ang = hash2(nd.id, fi + 17, 503) * Math.PI * 2;
        const offG = 0.08 + hash2(nd.id, fi + 31, 503) * 0.14;
        const fx = nd.gx + Math.cos(ang) * offG;
        const fy = nd.gy + Math.sin(ang) * offG;
        const fc = Math.round(fx), fr = Math.round(fy);
        if (fc < 0 || fc >= this.cols || fr < 0 || fr >= this.rows || this.terrain[(fr * this.cols + fc) * 4] <= 1) continue;
        const [sx, sy] = this.gridToScreen(fx, fy);
        stampFort(sx, sy, fortKind, rgb);
        drawn++;
      }
    }
  }

  drawSatellitesAndConurbations(ctx, W, H, curYear) {
    if (this.mode === "plague") return;
    const isZeroNet = this.opts.polities && this.netWeight <= 0.05;
    if (!isZeroNet && this.zoom < 18.0) return;
    if (isZeroNet && this.zoom < 1.8) return;
    const yr = this.mode === "sim" ? this.sim.year : curYear;
    const sats = this.world.satellites;
    if (!sats) return;
    const polPix = this.curPolGrid;
    const rgbMap = this.polNetCache ? this.polNetCache.rgbByPid : null;

    if (isZeroNet) {
      const r = Math.max(1.2, Math.min(2.6, 0.95 + this.zoom * 0.14));
      for (let i = 0; i < sats.length; i++) {
        const [gx, gy, fy, ty] = sats[i];
        if (yr < fy || yr > ty) continue;
        const [sx, sy] = this.gridToScreen(gx, gy);
        if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
        const cIdx = Math.min(this.rows - 1, Math.max(0, Math.round(gy))) * this.cols + Math.min(this.cols - 1, Math.max(0, Math.round(gx)));
        const pid = polPix ? polPix[cIdx] : 0;
        const rgb = (pid > 0 && rgbMap) ? rgbMap.get(pid) : null;
        if (!rgb) continue;
        if (this.hoverPolity > 0 && pid !== this.hoverPolity) {
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`;
        } else {
          ctx.fillStyle = "rgba(6, 10, 16, 0.55)";
          ctx.beginPath(); ctx.arc(sx, sy, r + 0.7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.88)`;
        }
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    const isMod = yr >= 1850;
    const r = Math.max(1.5, Math.min(3.5, this.zoom * 0.05));
    ctx.fillStyle = isMod ? "rgba(216, 224, 232, 0.72)" : "rgba(218, 186, 146, 0.72)";
    ctx.beginPath();
    for (let i = 0; i < sats.length; i++) {
      const [gx, gy, fy, ty] = sats[i];
      if (yr < fy || yr > ty) continue;
      const [sx, sy] = this.gridToScreen(gx, gy);
      if (sx < -12 || sx > W + 12 || sy < -12 || sy > H + 12) continue;
      ctx.moveTo(sx + r, sy);
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // Compact non-dominant abbreviation for zoomed-out map labels (full names live in the HUD legend!)
  abbreviatePolity(name, compact = true) {
    const clean = (name || "").replace(/\s*\([^)]*\)/g, "").trim();
    if (!clean) return "";
    const low = clean.toLowerCase();
    if (low.includes("soviet")) return "USSR";
    if (low.includes("federal republic of germany")) return "W.GER";
    if (low.includes("german democratic")) return "E.GER";
    if (low.includes("united states")) return "USA";
    if (low.includes("united kingdom")) return "UK";
    if (low.includes("people's republic of china")) return "PRC";
    if (low.includes("united arab republic")) return "UAR";
    if (low.includes("french fifth") || low.includes("french fourth") || low.includes("french third")) return "FRANCE";
    if (low.includes("francoist spain")) return "SPAIN";
    if (low.includes("estado novo")) return "PORT";
    const stripped = clean
      .replace(/^(principality|kingdom|sultanate|empire|grand duchy|duchy|republic|federal republic|people's republic|emirate|khanate|caliphate|state|federation|confederacy|union)\s+of\s+/i, "")
      .replace(/\s+(empire|kingdom|sultanate|caliphate|dynasty|khanate|principality|emirate|republic|people's republic|confederacy|shogunate|confederation)$/i, "")
      .trim() || clean;
    if (!compact) return stripped.length > 16 ? stripped.slice(0, 15) + "…" : stripped;
    const words = stripped.split(/[\s-]+/).filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 5).toUpperCase();
    if (words.length === 2 && (words[0].length + words[1].length) <= 7) return (words[0] + " " + words[1]).toUpperCase();
    return words.map((w) => w.slice(0, Math.max(2, Math.floor(6 / words.length)))).join("").slice(0, 6).toUpperCase();
  }

  updatePolityLegend(networks) {
    const el = document.getElementById("polityLegend");
    if (!el) return;
    // Unwrap Cliopatria outer parentheses like "(Merovingian Empire)", "(Carolingian Empire)", "(Kingdom of France)"!
    const cleanPolName = (raw) => {
      let s = (raw || "").trim();
      if (s.startsWith("(") && s.endsWith(")")) s = s.slice(1, -1).trim();
      return s.replace(/\s*\([^)]*\)/g, "").trim() || (raw || "").replace(/[()]/g, "").trim();
    };
    const named = (networks || []).filter((n) => cleanPolName(n.name).length > 0);
    if (!named.length || this.mode === "plague") {
      if (this._lastLegKey !== "none") {
        this._lastLegKey = "none";
        el.innerHTML = `<div style="color:#7c8ea3;font-size:10.5px;">No active polities in view</div>`;
      }
      return;
    }
    const top = named.slice(0, 22);
    const key = top.map((n) => n.pid).join(",") + ":" + (this.pinnedPolity || 0);
    if (key === this._lastLegKey) return;
    this._lastLegKey = key;
    let html = "";
    for (let i = 0; i < top.length; i++) {
      const n = top[i];
      const capL = n.cap || (n.cities && n.cities[0]);
      const [r, g, b] = (this.visualStyle === "centers")
        ? this.getLineageColor(n.pid, n.name || "", capL ? capL.lon : 15, capL ? capL.lat : 42)
        : n.rgb;
      const full = cleanPolName(n.name);
      const abbr = this.abbreviatePolity(full, true);
      const isPin = this.pinnedPolity === n.pid;
      html += `<div class="pol-leg-row" data-pid="${n.pid}" style="cursor:pointer;${isPin ? "background:rgba(251,191,36,0.18);border-radius:4px;" : ""}"><span class="pol-leg-swatch" style="background:rgb(${r},${g},${b})"></span><span class="pol-leg-abbr">${abbr}</span><span class="pol-leg-name" title="${full}">${full}</span></div>`;
    }
    el.innerHTML = html;
    el.querySelectorAll(".pol-leg-row").forEach((row) => {
      row.addEventListener("mouseenter", () => {
        this.hoverPolity = Number(row.dataset.pid) || 0;
        this.render();
      });
      row.addEventListener("mouseleave", () => {
        this.hoverPolity = this.pinnedPolity || 0;
        this.render();
      });
      row.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const pid = Number(row.dataset.pid) || 0;
        this.pinnedPolity = (this.pinnedPolity === pid) ? 0 : pid;
        this.hoverPolity = this.pinnedPolity;
        this._lastLegKey = null;
        this.render();
      });
    });
  }

  // Build ONCE at startup: Persistent Historically-Grounded Substrate Graph!
  // Zero fictional decorative branches, zero decade-to-decade wiggling:
  // Every single link is either (a) a real historical terrain-following corridor from world.edges,
  // or (b) a real historically dated satellite town (Hanson/CHGIS/al-Thurayya) permanently linked
  // to its nearest urban hub. Over time, polities light up & thicken these exact physical routes!
  ensurePersistentSubstrate() {
    if (this.substrateBuilt) return;
    this.substrateBuilt = true;
    const nodes = this.world.nodes;
    const sats = this.world.satellites || [];
    // Permanently bind each dated historical satellite town to its nearest non-synth city (<= 14 cells)
    // and secondary nearest city (<= 10 cells) if on a corridor — deterministic & unchanging across time!
    this.satLinks = []; // [satIdx, cityNodeId, dist]
    for (let si = 0; si < sats.length; si++) {
      const sx = sats[si][0], sy = sats[si][1];
      let bestId = -1, bestD = 14.5;
      for (let ni = 0; ni < nodes.length; ni++) {
        const nd = nodes[ni];
        if (this.isSynth[nd.id]) continue;
        const d = Math.hypot(sx - nd.gx, sy - nd.gy);
        if (d < bestD && d > 0.6) { bestD = d; bestId = nd.id; }
      }
      if (bestId >= 0) this.satLinks.push([si, bestId, bestD]);
    }
  }

  // Build ONCE per world load (~12ms):
  // 1) ONE IMMUTABLE `canonicalBackbone` (Prim MST + 1.55-Spanner regional loops + short coastal/strait sea hops)
  //    over ALL non-synth cities — NEVER rebuilt when new cities are founded, so edges can NEVER be replaced or disappear!
  // 2) Chronological monotonic activation (`edgeOnYr`, `edgeGrowRev`, `edgeHop`, `edgeInitPol`):
  //    Whenever a new polity/city appears at decade `yr`, it articulates via the shortest path in `canonicalBackbone`
  //    from the nearest already-activated node (within regional reach <= 55 days), activating every connecting overland
  //    and coastal edge sequentially (hop 1 -> hop 2 -> hop 3 -> ...). Once activated, an edge PERSISTS FOREVER!
  ensurePersistentEdgeHistory() {
    if (this.canonicalBackbone) return;
    // Enrich South Asia / India with historically attested classical & medieval hubs + Uttarapatha/Dakshinapatha trunk roads
    // so India has a dense, non-Eurocentric internal city & highway network on par with Europe and China!
    if (!this._indiaEnriched && this.world && this.world.nodes && this.world.edges && this.world.grid) {
      this._indiaEnriched = true;
      const gI = this.world.grid;
      const indHubs = [
        ["Indraprastha (Delhi)", 28.61, 77.21, -1000],
        ["Kannauj",              27.05, 79.92,  -600],
        ["Nalanda",              25.13, 85.44,  -500],
        ["Gaur (Bengal)",        24.87, 88.14,  -400],
        ["Kalinga (Tosali)",     20.25, 85.84,  -600],
        ["Pratishthana",         19.48, 75.38,  -500],
        ["Vatapi (Badami)",      15.92, 75.68,  -200],
        ["Manyakheta",           17.19, 77.16,   100],
        ["Vijayanagara",         15.33, 76.46,   200],
        ["Thanjavur",            10.79, 79.13,  -300],
        ["Valabhi",              21.88, 72.19,  -300],
        ["Multan",               30.20, 71.47,  -800],
        ["Lahore",               31.55, 74.35,  -400],
        ["Kozhikode",            11.25, 75.78,  -200],
      ];
      const baseId = this.world.nodes.length;
      const newIds = [];
      for (let k = 0; k < indHubs.length; k++) {
        const [nm, la, lo, fy] = indHubs[k];
        const id = baseId + k;
        const gx = (lo - gI.lon0) / (gI.lon1 - gI.lon0) * (this.cols - 1);
        const gy = (la - gI.lat0) / (gI.lat1 - gI.lat0) * (this.rows - 1);
        this.world.nodes.push({ id, name: nm, lat: la, lon: lo, gx, gy, fy });
        newIds.push(id);
      }
      const oldSynth = this.isSynth;
      const nextSynth = new Uint8Array(this.world.nodes.length);
      if (oldSynth) nextSynth.set(oldSynth);
      this.isSynth = nextSynth;
      if (this.orgNodePol && this.orgNodePol.length < this.world.nodes.length) {
        const np = new Int32Array(this.world.nodes.length);
        np.set(this.orgNodePol);
        this.orgNodePol = np;
      }
      const realInd = this.world.nodes.filter((n) => n && !this.isSynth[n.id] && n.lon >= 66.5 && n.lon <= 91.5 && n.lat >= 7.5 && n.lat <= 35.5);
      const seenPair = new Set();
      for (let i = 0; i < this.world.edges.length; i++) {
        const e = this.world.edges[i];
        const a = Math.min(e[0], e[1]), b = Math.max(e[0], e[1]);
        seenPair.add(a * 65536 + b);
      }
      for (let k = 0; k < newIds.length; k++) {
        const u = this.world.nodes[newIds[k]];
        const candsI = [];
        for (let m = 0; m < realInd.length; m++) {
          const v = realInd[m];
          if (v.id === u.id) continue;
          const dDeg = Math.hypot((v.lon - u.lon) * 0.9, v.lat - u.lat);
          if (dDeg < 7.8) candsI.push([dDeg, v]);
        }
        candsI.sort((a, b) => a[0] - b[0]);
        for (let c = 0; c < Math.min(3, candsI.length); c++) {
          const [dDeg, v] = candsI[c];
          const a = Math.min(u.id, v.id), b = Math.max(u.id, v.id);
          const pk = a * 65536 + b;
          if (seenPair.has(pk)) continue;
          seenPair.add(pk);
          const days = Math.max(3, Math.round(dDeg * 2.2));
          this.world.edges.push([u.id, v.id, days, 0, 1]);
          if (this.adj) {
            while (this.adj.length <= Math.max(u.id, v.id)) this.adj.push([]);
            this.adj[u.id].push([v.id, days]);
            this.adj[v.id].push([u.id, days]);
          }
        }
      }
      // Also enrich Japan (Heian/Nara/Tatara/Kamakura/Ryukyu), Korea/Balhae (Gyeongju/Cheonghaejin/Gaeseong),
      // and pre-colonial Aotearoa/Maori iwi & Rekohu/Moriori settlements!
      const extraRegions = [
        { hubs: [
            ["Heian-kyo (Kyoto)", 35.01, 135.76,  300],
            ["Nara (Heijo-kyo)",  34.68, 135.80,  200],
            ["Dazaifu / Hakata",  33.51, 130.52,  200],
            ["Naniwa (Osaka)",    34.69, 135.50,  250],
            ["Mt. Koya",          34.21, 135.58,  750],
            ["Izumo (Tatara)",    35.37, 132.75,  300],
            ["Kamakura",          35.32, 139.55,  600],
            ["Taga-jo / Hiraizumi", 38.99, 141.11, 700],
            ["Kanazawa",          36.56, 136.66,  750],
            ["Satsuma",           31.60, 130.56,  500],
            ["Shuri (Ryukyu)",    26.22, 127.72,  800],
          ], maxDeg: 6.5, seaOk: true },
        { hubs: [
            ["Gyeongju (Silla)",     35.85, 129.22, -100],
            ["Cheonghaejin (Wando)", 34.31, 126.75,  400],
            ["Gaeseong (Goryeo)",    37.97, 126.55,  400],
            ["Pyongyang",            39.04, 125.76, -200],
            ["Gimhae (Iron)",        35.23, 128.88, -100],
            ["Tamna (Jeju)",         33.50, 126.53,  200],
            ["Hanseong (Seoul)",     37.57, 126.98,  100],
            ["Sanggyeong (Balhae)",  44.10, 129.10,  680],
          ], maxDeg: 6.2, seaOk: true },
        { hubs: [
            ["Houhora / Te Tai Tokerau", -34.82, 173.13, 1260],
            ["Tamaki / Waikato (Tainui)", -37.25, 175.05, 1280],
            ["Maketu (Te Arawa)",        -37.76, 176.45, 1280],
            ["Taranaki (Aotea)",         -39.28, 174.08, 1290],
            ["Turanganui (Ngati Porou)", -38.66, 178.02, 1290],
            ["Te Whanganui-a-Tara",      -41.29, 174.78, 1300],
            ["Wairau Bar (Te Tauihu)",   -41.51, 174.05, 1280],
            ["Kaiapoi (Ngai Tahu)",      -43.38, 172.66, 1320],
            ["Murihiku (Shag River)",    -45.48, 170.82, 1310],
            ["Rekohu (Moriori)",         -43.95,-176.55, 1360],
            ["Rangitahua (Kermadecs)",   -29.27,-177.92, 1260],
          ], maxDeg: 7.2, seaOk: true },
      ];
      for (let ri = 0; ri < extraRegions.length; ri++) {
        const reg = extraRegions[ri];
        const added = [];
        for (let k = 0; k < reg.hubs.length; k++) {
          const [nm, la, lo, fy] = reg.hubs[k];
          const id = this.world.nodes.length;
          const gx = (lo - gI.lon0) / (gI.lon1 - gI.lon0) * (this.cols - 1);
          const gy = (la - gI.lat0) / (gI.lat1 - gI.lat0) * (this.rows - 1);
          this.world.nodes.push({ id, name: nm, lat: la, lon: lo, gx, gy, fy });
          added.push(this.world.nodes[id]);
        }
        const ns = new Uint8Array(this.world.nodes.length);
        ns.set(this.isSynth);
        this.isSynth = ns;
        if (this.orgNodePol && this.orgNodePol.length < this.world.nodes.length) {
          const np = new Int32Array(this.world.nodes.length);
          np.set(this.orgNodePol);
          this.orgNodePol = np;
        }
        for (let k = 0; k < added.length; k++) {
          const u = added[k];
          const candsR = [];
          for (let m = 0; m < added.length; m++) {
            if (m === k) continue;
            const v = added[m];
            let dLon = v.lon - u.lon;
            if (dLon > 180) dLon -= 360; else if (dLon < -180) dLon += 360;
            const dDeg = Math.hypot(dLon * 0.85, v.lat - u.lat);
            if (dDeg < reg.maxDeg) candsR.push([dDeg, v]);
          }
          candsR.sort((a, b) => a[0] - b[0]);
          for (let c = 0; c < Math.min(3, candsR.length); c++) {
            const [dDeg, v] = candsR[c];
            const a = Math.min(u.id, v.id), b = Math.max(u.id, v.id);
            const pk = a * 65536 + b;
            if (seenPair.has(pk)) continue;
            seenPair.add(pk);
            const days = Math.max(2, Math.round(dDeg * 2.0));
            const isS = (u.name.includes("Rekohu") || v.name.includes("Rekohu") || u.name.includes("Rangitahua") || v.name.includes("Rangitahua") || u.name.includes("Shuri") || v.name.includes("Shuri") || u.name.includes("Tamna") || v.name.includes("Tamna")) ? 1 : 0;
            this.world.edges.push([u.id, v.id, days, isS, isS ? 0 : 1]);
            if (this.adj) {
              while (this.adj.length <= Math.max(u.id, v.id)) this.adj.push([]);
              this.adj[u.id].push([v.id, days]);
              this.adj[v.id].push([u.id, days]);
            }
          }
        }
      }
    }
    const nodes = this.world.nodes || [];
    const allEdges = this.world.edges || this.trunkEdges || [];
    const N = nodes.length;
    const E = allEdges.length;
    for (let i = 0; i < E; i++) allEdges[i]._idx = i;

    // Step 1: Build ONE immutable canonicalBackbone over all non-synth nodes:
    //   Pass 1A: OVERLAND-ONLY Prim MST first -> guarantees 100% unbroken overland road spines on every landmass
    //            (Southern Greece <-> Northern Greece, full Italian peninsula, Anatolia <-> Levant <-> Egypt)!
    //   Pass 1B: Sea-Bridge Prim MST -> connects islands (Cyprus, Crete, Sicily, Sardinia) & key straits (Otranto, Aegean)!
    //   Pass 2:  Overland 1.55-Spanner -> adds natural regional overland loops (plus Enkomi->Knossos Bronze Age bridge).
    const landAdj = new Map();
    const seaAdj = new Map();
    const edgeKey = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
    for (let i = 0; i < E; i++) {
      const e = allEdges[i];
      const u = e[0], v = e[1], days = e[2], isSea = e[3];
      if (!nodes[u] || !nodes[v] || this.isSynth[u] || this.isSynth[v]) continue;
      const inMed0 = nodes[u].lon >= -10 && nodes[u].lon <= 42 && nodes[u].lat >= 30 && nodes[u].lat <= 46
                  && nodes[v].lon >= -10 && nodes[v].lon <= 42 && nodes[v].lat >= 30 && nodes[v].lat <= 46;
      if (isSea && days > (inMed0 ? 48 : 18)) continue;
      if (!isSea && days > 48) continue;
      const empW = this.corrWeights ? (this.corrWeights[String(i)] ?? 0.5) : 0.5;
      // Include narrow strategic strait crossings (Bosphorus: Constantinople<->Maronea 3.2d, Dardanelles, Messina, Gibraltar)
      // in Pass 1A/UF as continuous imperial highway bridges so Asia<->Europe is NEVER severed!
      const isNarrowStrait = isSea && days <= 3.5;
      if (!isSea || isNarrowStrait) {
        const bCost = isNarrowStrait ? days * 1.15 : days * (1.0 - 0.35 * empW);
        if (!landAdj.has(u)) landAdj.set(u, []);
        if (!landAdj.has(v)) landAdj.set(v, []);
        landAdj.get(u).push([v, bCost, e, empW]);
        landAdj.get(v).push([u, bCost, e, empW]);
      } else {
        const bCost = inMed0 ? Math.min(days, 18.0) * 1.15 : days * 1.50;
        if (!seaAdj.has(u)) seaAdj.set(u, []);
        if (!seaAdj.has(v)) seaAdj.set(v, []);
        seaAdj.get(u).push([v, bCost, e, empW]);
        seaAdj.get(v).push([u, bCost, e, empW]);
      }
    }

    const backbone = []; // [e, cost, empW]
    const gAdj = Array.from({ length: N }, () => []); // [nbr, cost, bi]
    const inG = new Set();
    const ufInit = new Int32Array(N);
    for (let i = 0; i < N; i++) ufInit[i] = i;
    const findInit = (x) => {
      let r = x;
      while (ufInit[r] !== r) r = ufInit[r];
      while (ufInit[x] !== r) { const nx = ufInit[x]; ufInit[x] = r; x = nx; }
      return r;
    };

    // Pass 1A: Overland-Only Prim MST (ensures every landmass has a 100% continuous road network!)
    const landVis = new Uint8Array(N);
    for (let startId = 0; startId < N; startId++) {
      if (this.isSynth[startId] || landVis[startId] || !landAdj.has(startId)) continue;
      landVis[startId] = 1;
      const fr = [];
      const pushL = (u) => {
        const ls = landAdj.get(u);
        if (!ls) return;
        for (let k = 0; k < ls.length; k++) {
          if (!landVis[ls[k][0]]) fr.push([ls[k][1], u, ls[k][0], ls[k][2], ls[k][3]]);
        }
      };
      pushL(startId);
      while (fr.length) {
        let bi = 0;
        for (let k = 1; k < fr.length; k++) if (fr[k][0] < fr[bi][0]) bi = k;
        const [cost, u, v, e, empW] = fr.splice(bi, 1)[0];
        if (landVis[v]) continue;
        landVis[v] = 1;
        const ek = edgeKey(e[0], e[1]);
        inG.add(ek);
        const idxB = backbone.length;
        backbone.push([e, cost, empW]);
        gAdj[e[0]].push([e[1], cost, idxB]);
        gAdj[e[1]].push([e[0], cost, idxB]);
        const ru = findInit(e[0]), rv = findInit(e[1]);
        if (ru !== rv) ufInit[ru] = rv;
        pushL(v);
      }
    }

    // Pass 1B: Sea-Bridge Kruskal MST connecting islands & overseas landmasses (zero redundant chords!)
    const seaCands = [];
    for (const [u, ls] of seaAdj.entries()) {
      for (let k = 0; k < ls.length; k++) {
        const [v, cost, e, empW] = ls[k];
        if (u < v) seaCands.push([cost, u, v, e, empW]);
      }
    }
    seaCands.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < seaCands.length; i++) {
      const [cost, u, v, e, empW] = seaCands[i];
      const ru = findInit(u), rv = findInit(v);
      if (ru === rv) continue;
      ufInit[ru] = rv;
      const ek = edgeKey(u, v);
      if (inG.has(ek)) continue;
      inG.add(ek);
      const idxB = backbone.length;
      backbone.push([e, cost, empW]);
      gAdj[u].push([v, cost, idxB]);
      gAdj[v].push([u, cost, idxB]);
    }

    // Pass 2: Greedy 1.85-Spanner OVERLAND Regional Loop Shortcuts ONLY (zero sea-chord spiderweb!
    // Keeps ONLY the single historical Enkomi(Cyprus)->Knossos Bronze Age sea bridge beyond Pass 1B MST!)
    const cands = [];
    for (let i = 0; i < E; i++) {
      const e = allEdges[i];
      const u = e[0], v = e[1], days = e[2], isSea = e[3], isRoad = e[4];
      if (!nodes[u] || !nodes[v] || this.isSynth[u] || this.isSynth[v]) continue;
      // Key Bronze/Classical Aegean & Magna Graecia bridges:
      // - Enkomi(929)<->Knossos(926), Troy(928)<->Mycenae(927)
      // - Athenae(112)<->Ephesus(110) / Delos(162) (Aegean co-evolution!)
      // - Phoenice(210)<->Tarentum(138) (Strait of Otranto -> Magna Graecia -> Rome!)
      const isAegeanBridge = isSea && (
        ((u === 929 && v === 926) || (u === 926 && v === 929)) ||
        ((u === 928 && v === 927) || (u === 927 && v === 928)) ||
        ((u === 112 && v === 110) || (u === 110 && v === 112)) ||
        ((u === 112 && v === 162) || (u === 162 && v === 112)) ||
        ((u === 162 && v === 110) || (u === 110 && v === 162)) ||
        ((u === 210 && v === 138) || (u === 138 && v === 210))
      );
      if (isSea && !isAegeanBridge) continue;
      if (!isSea && days > (isRoad ? 44 : 24)) continue;
      const ek = edgeKey(u, v);
      if (inG.has(ek)) continue;
      const empW = this.corrWeights ? (this.corrWeights[String(i)] ?? 0.5) : 0.5;
      const cost = isSea ? Math.min(days, 18.0) * 1.15 : days * (1.0 - 0.35 * empW);
      cands.push([cost, u, v, e, empW, ek]);
    }
    cands.sort((a, b) => (a[0] - b[0]) || (a[5] - b[5]));
    const STRETCH = 1.85;
    const dArr = new Float64Array(N);
    const sArr = new Int32Array(N);
    let stamp = 0;
    const pqN = [];
    for (let ci = 0; ci < cands.length; ci++) {
      const [cost, u, v, e, empW, ek] = cands[ci];
      if (inG.has(ek)) continue;
      const limit = cost * STRETCH;
      stamp++;
      sArr[u] = stamp;
      dArr[u] = 0;
      pqN.length = 0;
      pqN.push([0, u]);
      let reachable = false;
      while (pqN.length) {
        let bi = 0;
        for (let k = 1; k < pqN.length; k++) if (pqN[k][0] < pqN[bi][0]) bi = k;
        const [du, cur] = pqN.splice(bi, 1)[0];
        if (du > dArr[cur] + 1e-9) continue;
        if (cur === v) { reachable = true; break; }
        if (du >= limit) break;
        const nbrs = gAdj[cur];
        for (let k = 0; k < nbrs.length; k++) {
          const nxt = nbrs[k][0], nd = du + nbrs[k][1];
          if (nd > limit) continue;
          if (sArr[nxt] !== stamp || nd < dArr[nxt]) {
            sArr[nxt] = stamp;
            dArr[nxt] = nd;
            pqN.push([nd, nxt]);
          }
        }
      }
      // Force-include Athenae(112)<->Sparta(107) and Athenae(112)<->Demetrias(115) internal Greek core arteries
      const isGreekCore = !e[3] && ((u === 112 && v === 107) || (u === 107 && v === 112) || (u === 112 && v === 115) || (u === 115 && v === 112));
      if (!reachable || isGreekCore) {
        inG.add(ek);
        const idxB = backbone.length;
        backbone.push([e, cost, empW]);
        gAdj[u].push([v, cost, idxB]);
        gAdj[v].push([u, cost, idxB]);
      }
    }

    const B = backbone.length;
    const nodeFirstYr = new Int32Array(N).fill(99999);
    const edgeOnYr = new Int32Array(B).fill(99999);
    const edgeGrowRev = new Uint8Array(B);
    const edgeHop = new Uint8Array(B);
    const edgeInitPol = new Int32Array(B);

    // Step 2: Chronological Monotonic Articulating Activation across all decades (radius-2 samplePolitySnap probes)
    const decades = this.world.decades || [];
    const offsets = this.world.rle_offsets || [];
    const rle = this.polityRle;
    if (decades.length && offsets.length && rle && N > 0) {
      const cols = this.cols, rows = this.rows;
      const probes = [];
      for (let i = 0; i < N; i++) {
        const nd = nodes[i];
        if (!nd || this.isSynth[nd.id]) continue;
        const gx0 = Math.min(cols - 1, Math.max(0, Math.round(nd.gx)));
        const gy0 = Math.min(rows - 1, Math.max(0, Math.round(nd.gy)));
        const fy = nd.fy != null ? nd.fy : -99999;
        for (let dy = -2; dy <= 2; dy++) {
          const gy = gy0 + dy;
          if (gy < 0 || gy >= rows) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const gx = gx0 + dx;
            if (gx < 0 || gx >= cols) continue;
            const rad = Math.max(Math.abs(dx), Math.abs(dy));
            const prio = rad * 2 + ((dx !== 0 && dy !== 0) ? 1 : 0);
            probes.push([gy * cols + gx, nd.id, fy, prio]);
          }
        }
      }
      probes.sort((a, b) => a[0] - b[0]);
      const nPr = probes.length;
      const prCells = new Int32Array(nPr);
      const prIds = new Int32Array(nPr);
      const prFy = new Int32Array(nPr);
      const prPrio = new Uint8Array(nPr);
      for (let i = 0; i < nPr; i++) {
        prCells[i] = probes[i][0];
        prIds[i] = probes[i][1];
        prFy[i] = probes[i][2];
        prPrio[i] = probes[i][3];
      }

      const polAtDec = new Int32Array(N);
      const prioAtDec = new Uint8Array(N);
      const actNode = new Uint8Array(N);
      const actOrder = new Int32Array(N).fill(999999);
      let actCount = 0;
      const parNode = new Int32Array(N);
      const parEdge = new Int32Array(N);
      const nDec = Math.min(decades.length, offsets.length);
      const MAX_ARTIC_COST = 115.0; // Allows Fertile Crescent -> Anatolia -> Troy & Levant -> Cyprus -> Knossos -> Mycenae -> Carthage!

      for (let ti = 0; ti < nDec; ti++) {
        const yr = decades[ti];
        const [off, len] = offsets[ti];
        polAtDec.fill(0);
        prioAtDec.fill(99);
        let p = 0, oi = 0;
        for (let k = off, end = off + len; k < end && oi < nPr; k += 2) {
          const val = rle[k], cnt = rle[k + 1];
          const pEnd = p + cnt;
          while (oi < nPr && prCells[oi] < pEnd) {
            if (val > 0 && yr >= prFy[oi]) {
              const id = prIds[oi], pr = prPrio[oi];
              if (pr < prioAtDec[id]) {
                prioAtDec[id] = pr;
                polAtDec[id] = val;
                if (nodeFirstYr[id] === 99999) nodeFirstYr[id] = yr;
              }
            }
            oi++;
          }
          p = pEnd;
        }

        // Collect newly polity-owned OR newly-founded major urban nodes (e.g. Knossos 2600 BCE!) not yet in the cumulative network
        const newTargets = [];
        for (let i = 0; i < N; i++) {
          if (actNode[i] || this.isSynth[i]) continue;
          const nd = nodes[i];
          const isMajorFounded = nd && nd.fy != null && yr >= nd.fy;
          if (polAtDec[i] > 0 || isMajorFounded) newTargets.push(i);
        }
        // Sort newTargets by distance to nearest already-activated node (closest first so chains grow outward cleanly!)
        for (let t = 0; t < newTargets.length; t++) {
          const tgt = newTargets[t];
          if (actNode[tgt]) continue;
          const tPol = polAtDec[tgt];
          if (actCount === 0) {
            actNode[tgt] = 1;
            actOrder[tgt] = actCount++;
            continue;
          }
          // Dijkstra from tgt to nearest already-activated node in canonicalBackbone within MAX_ARTIC_COST
          stamp++;
          sArr[tgt] = stamp;
          dArr[tgt] = 0;
          parNode[tgt] = -1;
          parEdge[tgt] = -1;
          pqN.length = 0;
          pqN.push([0, tgt]);
          let hit = -1;
          while (pqN.length) {
            let bi = 0;
            for (let k = 1; k < pqN.length; k++) if (pqN[k][0] < pqN[bi][0]) bi = k;
            const [du, cur] = pqN.splice(bi, 1)[0];
            if (du > dArr[cur] + 1e-9) continue;
            if (cur !== tgt && actNode[cur]) { hit = cur; break; }
            if (du >= MAX_ARTIC_COST) break;
            const nbrs = gAdj[cur];
            for (let k = 0; k < nbrs.length; k++) {
              const nxt = nbrs[k][0];
              // Prefer routing through already-founded hubs over un-founded future cities, and prefer connecting to core cradles
              const nxtFy = nodes[nxt] && nodes[nxt].fy != null ? nodes[nxt].fy : -99999;
              const futurePen = (nxt !== tgt && !actNode[nxt] && nxtFy > yr) ? Math.min(30.0, (nxtFy - yr) * 0.025) : 0.0;
              const nd = du + nbrs[k][1] + futurePen;
              if (nd > MAX_ARTIC_COST) continue;
              if (sArr[nxt] !== stamp || nd < dArr[nxt]) {
                sArr[nxt] = stamp;
                dArr[nxt] = nd;
                parNode[nxt] = cur;
                parEdge[nxt] = nbrs[k][2];
                pqN.push([nd, nxt]);
              }
            }
          }
          if (hit >= 0) {
            // Walk from `hit` (already activated) -> ... -> `tgt`, activating every connecting edge sequentially!
            let cur = hit, hop = 1;
            while (cur !== tgt && parNode[cur] >= 0) {
              const nxt = parNode[cur];
              const bi = parEdge[cur];
              if (edgeOnYr[bi] === 99999) {
                const e = backbone[bi][0];
                edgeOnYr[bi] = yr;
                edgeGrowRev[bi] = (e[0] === cur) ? 0 : 1; // grows from cur -> nxt!
                edgeHop[bi] = Math.min(8, hop);
                edgeInitPol[bi] = tPol;
              }
              if (!actNode[nxt]) { actNode[nxt] = 1; actOrder[nxt] = actCount++; }
              cur = nxt;
              hop++;
            }
          } else {
            // Independent cradle (e.g. Yellow River, Indus, Mesoamerica, Andes): seed as new cradle root!
            actNode[tgt] = 1;
            actOrder[tgt] = actCount++;
          }
        }

        // Also activate any canonicalBackbone regional loop edge whose BOTH endpoints are now active & polity-owned
        // Always orient growth strictly OUTWARD (from earlier-activated inner node -> later-activated outer node!)
        for (let bi = 0; bi < B; bi++) {
          if (edgeOnYr[bi] !== 99999) continue;
          const e = backbone[bi][0];
          const u = e[0], v = e[1];
          if (!actNode[u] || !actNode[v]) continue;
          const pu = polAtDec[u], pv = polAtDec[v];
          if (pu > 0 && pv > 0 && (pu === pv || !e[3])) {
            edgeOnYr[bi] = yr;
            edgeGrowRev[bi] = (actOrder[u] <= actOrder[v]) ? 0 : 1;
            edgeHop[bi] = 1;
            edgeInitPol[bi] = (actOrder[u] <= actOrder[v]) ? pu : pv;
          }
        }
      }
    }

    this.canonicalBackbone = backbone;
    this.nodeFirstPolYr = nodeFirstYr;
    this.edgeOnYr = edgeOnYr;
    this.edgeGrowRev = edgeGrowRev;
    this.edgeHop = edgeHop;
    this.edgeInitPol = edgeInitPol;
  }

  // Build & cache Persistent Historically-Grounded Polity Network for the current decade:
  // Uses the ONE IMMUTABLE `canonicalBackbone` + monotonic `edgeOnYr`:
  // - ZERO disappearing edges (once established, routes persist forever, thinning & softening if polity fades)
  // - ZERO pop-in (every edge activating in nextDecadeYr is animated sequentially along its articulating chain!)
  buildPolityNetworkCache() {
    const key = `${this.mode}:${this.mode === "sim" ? this.sim.year : this.timeIdx}:${this.opts.houses ? 1 : 0}`;
    if (this.polNetKey === key && this.polNetCache) return this.polNetCache;
    this.ensurePersistentSubstrate();
    this.ensurePersistentEdgeHistory();
    this.updateOrganismState();

    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const polPix = this.curPolGrid;
    const cols = this.cols, rows = this.rows;
    const byPol = new Map();
    const activeNode = new Uint8Array(this.world.nodes.length);
    const existedNode = new Uint8Array(this.world.nodes.length);

    for (let i = 0; i < this.world.nodes.length; i++) {
      const nd = this.world.nodes[i];
      if (this.isSynth[nd.id]) continue;
      if (this.mode === "polities" && nd.fy !== undefined && nd.fy !== null && yr < nd.fy) continue;
      existedNode[nd.id] = 1;
      const pid = this.orgNodePol[nd.id];
      if (pid <= 0) continue;
      activeNode[nd.id] = 1;
      if (!byPol.has(pid)) byPol.set(pid, []);
      byPol.get(pid).push({ nd, urb: this.getCityUrbanK(nd.id, yr) });
    }

    const adjByPol = new Map();
    const seaByPol = new Map();
    const crossBorder = []; // [edge, pu, pv, localGrav]
    const persistentBase = [];
    const persistentEstablished = [];
    const drawnEdgeSet = new Set();

    const globalBackbone = this.canonicalBackbone || [];
    const edgeOnYr = this.edgeOnYr;
    // Fast Union-Find over currently established OVERLAND edges (<0.2ms):
    // Any sea-route whose endpoints are now connected overland demotes from a solid primary link
    // to a subtle dashed maritime route that fades out as you zoom in (zero clutter once roads close the ring!)
    const Nuf = this.world.nodes.length;
    const ufPar = new Int32Array(Nuf);
    for (let i = 0; i < Nuf; i++) ufPar[i] = i;
    const ufFind = (x) => {
      let r = x;
      while (ufPar[r] !== r) r = ufPar[r];
      while (ufPar[x] !== r) { const nx = ufPar[x]; ufPar[x] = r; x = nx; }
      return r;
    };
    for (let bi = 0; bi < globalBackbone.length; bi++) {
      const onYr = edgeOnYr ? edgeOnYr[bi] : 99999;
      if (onYr > yr) continue;
      const e = globalBackbone[bi][0];
      if (!e[3] || e[2] <= 3.5) { // Overland + narrow highway straits (Bosphorus, Dardanelles, Messina)
        const ru = ufFind(e[0]), rv = ufFind(e[1]);
        if (ru !== rv) ufPar[ru] = rv;
      }
    }
    const seaOverlandRedundant = new Set();
    for (let bi = 0; bi < globalBackbone.length; bi++) {
      const onYr = edgeOnYr ? edgeOnYr[bi] : 99999;
      if (onYr > yr) continue;
      const e = globalBackbone[bi][0];
      if (!e[3] || e[2] <= 3.5) continue; // Narrow highway straits (Constantinople<->Maronea) ALWAYS stay solid!
      const uN = this.world.nodes[e[0]], vN = this.world.nodes[e[1]];
      const inMedE = uN && vN && uN.lon >= -10 && uN.lon <= 42 && uN.lat >= 30 && uN.lat <= 46 && vN.lon >= -10 && vN.lon <= 42 && vN.lat >= 30 && vN.lat <= 46;
      const isCyprusCrete = (e[0] === 929 && e[1] === 926) || (e[0] === 926 && e[1] === 929);
      const isTroyMyc = (e[0] === 928 && e[1] === 927) || (e[0] === 927 && e[1] === 928);
      // Maintain Troy<->Mycenae until a solid overland+strait connection bridges them (ufFind ===)!
      // Drop Cyprus->Knossos once Aegean is established, and hide other consolidated Med sea-routes at macro zoom (<6x)!
      if (isTroyMyc) {
        if (ufFind(e[0]) === ufFind(e[1])) seaOverlandRedundant.add(e._idx);
      } else if (ufFind(e[0]) === ufFind(e[1]) || (inMedE && yr >= -100) || (isCyprusCrete && yr >= -1200)) {
        seaOverlandRedundant.add(e._idx);
      }
    }
    this._seaOverlandRedundant = seaOverlandRedundant;

    for (let bi = 0; bi < globalBackbone.length; bi++) {
      const [e, , empW] = globalBackbone[bi];
      const u = e[0], v = e[1], days = e[2], isSea = e[3];
      const onYr = edgeOnYr ? edgeOnYr[bi] : 99999;
      if (onYr > yr) continue; // Monotonic gate: edge is NOT visible until its activation year (animated into place first!)
      const pu = this.orgNodePol[u], pv = this.orgNodePol[v];
      if (pu <= 0 && pv <= 0) {
        // Both endpoints currently stateless (e.g. Akkad collapse 2100 BCE or Greece Dark Ages) ->
        // persist with establishing lineage pid so it renders visibly thinner & softer in its OWN lineage color!
        const initPid = (this.edgeInitPol && this.edgeInitPol[bi]) || 0;
        persistentEstablished.push([e, initPid]);
        continue;
      }
      if (pu <= 0 || pv <= 0) {
        // Active polity extending along an established coastal/inland articulating link -> draw at FULL polity weight & color!
        const actPid = pu > 0 ? pu : pv;
        if (!byPol.has(actPid)) {
          const initPid = (this.edgeInitPol && this.edgeInitPol[bi]) || actPid;
          persistentEstablished.push([e, initPid]);
          continue;
        }
        if (isSea) {
          if (!seaByPol.has(actPid)) seaByPol.set(actPid, []);
          seaByPol.get(actPid).push(e);
        } else {
          if (!adjByPol.has(actPid)) adjByPol.set(actPid, new Map());
          const adj = adjByPol.get(actPid);
          if (!adj.has(u)) adj.set(u, []);
          if (!adj.has(v)) adj.set(v, []);
          adj.get(u).push([v, days, e, empW]);
          adj.get(v).push([u, days, e, empW]);
        }
        continue;
      }
      if (pu === pv && !byPol.has(pu)) {
        const initPid = (this.edgeInitPol && this.edgeInitPol[bi]) || pu;
        persistentEstablished.push([e, initPid]);
        continue;
      }
      if (pu !== pv) {
        const pU = this.getCityUrbanK(u, yr), pV = this.getCityUrbanK(v, yr);
        const localGrav = (Math.sqrt((1 + pU) * (1 + pV)) * 0.45) / Math.max(2.0, days * 0.35);
        crossBorder.push([e, pu, pv, localGrav]);
      } else if (isSea) {
        if (!seaByPol.has(pu)) seaByPol.set(pu, []);
        seaByPol.get(pu).push(e);
      } else {
        if (!adjByPol.has(pu)) adjByPol.set(pu, new Map());
        const adj = adjByPol.get(pu);
        if (!adj.has(u)) adj.set(u, []);
        if (!adj.has(v)) adj.set(v, []);
        adj.get(u).push([v, days, e, empW]);
        adj.get(v).push([u, days, e, empW]);
      }
    }
    // Mark trunkEdges belonging to polities so optional Route Network never double-draws them
    for (let i = 0; i < this.trunkEdges.length; i++) {
      const e = this.trunkEdges[i];
      const pu = this.orgNodePol[e[0]], pv = this.orgNodePol[e[1]];
      if (pu > 0 && pu === pv && activeNode[e[0]] && activeNode[e[1]]) drawnEdgeSet.add(i);
    }

    // Active dated historical satellite towns per polity (using permanent satLinks — ZERO jumping!)
    const sats = this.world.satellites || [];
    const satSpursByPol = new Map();
    const satCountByNode = new Uint16Array(this.world.nodes.length);
    if (polPix && this.satLinks) {
      for (let i = 0; i < this.satLinks.length; i++) {
        const [si, cityId] = this.satLinks[i];
        const s = sats[si];
        if (yr < s[2] || yr > s[3]) continue;
        if (!activeNode[cityId]) continue;
        const gx = Math.min(cols - 1, Math.max(0, Math.round(s[0])));
        const gy = Math.min(rows - 1, Math.max(0, Math.round(s[1])));
        const pid = polPix[gy * cols + gx];
        if (pid <= 0 || pid !== this.orgNodePol[cityId]) continue;
        satCountByNode[cityId]++;
        if (!satSpursByPol.has(pid)) satSpursByPol.set(pid, []);
        const cNd = this.nodeById.get(cityId);
        if (cNd) satSpursByPol.get(pid).push([cNd.gx, cNd.gy, s[0], s[1], si]);
      }
    }

    // Attach permanent terrain-routed organic subsidiary valley branches (from substrate.json!):
    // Always keep existing-city valley branches in `persistentSubs` so clusters around Kyiv/Eastern Europe
    // NEVER flash in and out of existence when medieval polities shift or rename!
    const subByPol = new Map();
    const persistentSubs = [];
    if (this.substrate && polPix) {
      for (let i = 0; i < this.substrate.length; i++) {
        const [cid, wHub, wTip, pts] = this.substrate[i];
        if (!existedNode[cid]) continue;
        persistentSubs.push([wHub, pts]);
        const pid = this.orgNodePol[cid];
        if (pid <= 0) continue;
        if (!subByPol.has(pid)) subByPol.set(pid, []);
        subByPol.get(pid).push([wHub, wTip, pts]);
      }
    }

    const networks = [];
    for (const [pid, items] of byPol.entries()) {
      const pInfo = this.world.polities[String(pid)];
      if (!pInfo) continue;
      const pNameLow = pInfo.name.toLowerCase();
      // Curated High-Contrast Jewel-Tone Palette (zero camouflaged tan/olive/beige/muddy-yellow on earthy terrain!)
      const JEWEL_PALETTE = [
        [239, 68, 68],   // Crimson
        [249, 115, 22],  // Vermilion Orange
        [236, 72, 153],  // Vivid Rose-Magenta
        [168, 85, 247],  // Royal Violet
        [56, 189, 248],  // Luminous Sky Azure
        [45, 212, 191],  // Bright Cyan-Teal
        [244, 63, 94],   // Hot Raspberry
        [245, 158, 11],  // Deep Marigold-Amber (pops with dark casing!)
        [99, 102, 241],  // Electric Indigo
        [217, 70, 239],  // Bright Orchid
        [52, 211, 153],  // Luminous Mint-Jade
        [251, 146, 60],  // Warm Tangerine
      ];
      let rgb;
      if (pNameLow.includes("roman") || pNameLow.includes("byzantine")) {
        rgb = [239, 68, 68];
      } else if (pNameLow.includes("indo-sasan")) {
        rgb = [56, 189, 248];
      } else if (pNameLow.includes("han") || pNameLow.includes("tang") || pNameLow.includes("ming") || pNameLow.includes("song") || pNameLow.includes("qing") || pNameLow.includes("jin")) {
        rgb = [245, 168, 24];
      } else if (pNameLow.includes("parth") || pNameLow.includes("sasan") || pNameLow.includes("achaemen") || pNameLow.includes("persia") || pNameLow.includes("iran")) {
        rgb = [45, 212, 191];
      } else if (pNameLow.includes("umayyad") || pNameLow.includes("abbasid") || pNameLow.includes("caliph") || pNameLow.includes("ottoman") || pNameLow.includes("turkey")) {
        rgb = [52, 211, 153];
      } else if (pNameLow.includes("france") || pNameLow.includes("french") || pNameLow.includes("frank")) {
        rgb = [96, 165, 250];
      } else if (pNameLow.includes("britain") || pNameLow.includes("england") || pNameLow.includes("united kingdom")) {
        rgb = [244, 63, 94];
      } else if (pNameLow.includes("spain") || pNameLow.includes("castile") || pNameLow.includes("aragon")) {
        rgb = [249, 115, 22];
      } else if (pNameLow.includes("germany") || pNameLow.includes("prussia") || pNameLow.includes("holy roman")) {
        rgb = [192, 132, 252];
      } else if (pNameLow.includes("russia") || pNameLow.includes("soviet") || pNameLow.includes("muscov")) {
        rgb = [239, 68, 68];
      } else {
        // Deterministic hash into high-contrast jewel palette (guarantees strong contrast on green/ochre terrain!)
        rgb = JEWEL_PALETTE[(pid * 2654435761 >>> 0) % JEWEL_PALETTE.length];
      }
      // When Dynasties & Royal Houses mode is active, tint polities by their ruling Royal House heraldic color!
      if (this.opts.houses && this.housesOverlay && this.housesOverlay.houses) {
        for (let hi = 0; hi < this.housesOverlay.houses.length; hi++) {
          const hh = this.housesOverlay.houses[hi];
          if (!hh.polity_match || !hh.color) continue;
          if (yr < hh.y0 - 20 || yr > hh.y1 + 20) continue;
          if (new RegExp(hh.polity_match, "i").test(pInfo.name)) {
            const hx = hh.color.replace("#", "");
            if (hx.length === 6) {
              rgb = [parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16)];
            }
            break;
          }
        }
      }

      // Deterministic sort: urban pop descending, tie-break by node id (never flips between decades!)
      items.sort((a, b) => (b.urb - a.urb) || (a.nd.id - b.nd.id));
      const n = items.length;
      const adj = adjByPol.get(pid) || new Map();
      const seaEdges = seaByPol.get(pid) || [];
      const satSpurs = satSpursByPol.get(pid) || [];

      // Deterministic Shortest-Path Spanning Forest (Dijkstra from capital / provincial root)
      // over REAL historical roads: routes stay 100% geographically stable across centuries!
      const visited = new Set();
      const treeEdges = []; // { e, flow }
      const treeEdgeKeys = new Set();
      const childMap = new Map();
      const urbById = new Map();
      for (let i = 0; i < n; i++) urbById.set(items[i].nd.id, items[i].urb);

      for (let i = 0; i < n; i++) {
        const rootId = items[i].nd.id;
        if (visited.has(rootId)) continue;
        // Dijkstra shortest-path tree from rootId along real roads (favors Roman/imperial paved roads)
        const dist = new Map();
        const parEdge = new Map();
        dist.set(rootId, 0);
        const pq = [[0, rootId]];

        while (pq.length) {
          let bi = 0;
          for (let k = 1; k < pq.length; k++) {
            if (pq[k][0] < pq[bi][0] || (pq[k][0] === pq[bi][0] && pq[k][1] < pq[bi][1])) bi = k;
          }
          const [du, u] = pq.splice(bi, 1)[0];
          if (visited.has(u)) continue;
          visited.add(u);
          const pe = parEdge.get(u);
          if (pe) {
            if (!childMap.has(pe[0])) childMap.set(pe[0], []);
            childMap.get(pe[0]).push({ v: u, e: pe[1], ew: pe[2] });
          }
          const list = adj.get(u);
          if (!list) continue;
          for (let k = 0; k < list.length; k++) {
            const [v, days, e, empW] = list[k];
            if (visited.has(v)) continue;
            // Region-calibrated empirical road persistence discount + deterministic micro-tie-break
            const empDisc = 1.0 - 0.36 * (empW || 0.5);
            const ndist = du + days * empDisc + (Math.min(u, v) * 1e-6);
            if (!dist.has(v) || ndist < dist.get(v)) {
              dist.set(v, ndist);
              parEdge.set(v, [u, e, empW || 0.5]);
              pq.push([ndist, v]);
            }
          }
        }

        // Hierarchical Murray's-Law Spanning Forest modulated by region-calibrated empirical corridor persistence!
        const dfsFlow = (u) => {
          let fl = 1.6 + Math.log1p(urbById.get(u) || 1) * 1.3 + satCountByNode[u] * 1.5;
          const ch = childMap.get(u);
          if (ch) {
            for (let k = 0; k < ch.length; k++) {
              const v = ch[k].v, e = ch[k].e, ew = ch[k].ew || 0.5;
              const cf = dfsFlow(v);
              const pU = urbById.get(u) || 1, pV = urbById.get(v) || 1;
              const normGrav = Math.log1p((Math.sqrt((1 + pU) * (1 + pV)) * 0.45) / Math.max(2.0, e[2] * 0.35)) * 4.5;
              const blended = (cf * 0.65 + normGrav * 0.35) * (0.55 + 0.85 * ew);
              treeEdges.push({ e, flow: blended });
              treeEdgeKeys.add(e[0] < e[1] ? e[0] * 65536 + e[1] : e[1] * 65536 + e[0]);
              fl += cf;
            }
          }
          return fl;
        };
        dfsFlow(rootId);
      }

      // Also emit all non-tree G_global regional loop edges within this polity so 100% of G_global
      // is always rendered (restoring regional loops like Grand Canal/Yangtze with zero disappearing links!)
      for (const [u, list] of adj.entries()) {
        for (let k = 0; k < list.length; k++) {
          const [v, days, e, ew] = list[k];
          if (u >= v) continue;
          const ek = u * 65536 + v;
          if (treeEdgeKeys.has(ek)) continue;
          treeEdgeKeys.add(ek);
          const pU = urbById.get(u) || 1, pV = urbById.get(v) || 1;
          const normGrav = Math.log1p((Math.sqrt((1 + pU) * (1 + pV)) * 0.45) / Math.max(2.0, days * 0.35)) * 4.5;
          treeEdges.push({ e, flow: Math.max(1.8, normGrav * (0.55 + 0.85 * (ew || 0.5))) });
        }
      }

      // Weighted centroid for clean floating empire label
      let sumX = 0, sumY = 0, sumW = 0;
      for (let j = 0; j < n; j++) {
        const w = 1 + Math.log1p(items[j].urb);
        sumX += items[j].nd.gx * w;
        sumY += items[j].nd.gy * w;
        sumW += w;
      }
      // Temporally stable label anchor: lock near primary capital/core & damp gently so labels NEVER jump!
      if (!this.polLabelPos) this.polLabelPos = new Map();
      const cap = items[0];
      const tgtX = cap.nd.gx * 0.68 + (sumW > 0 ? (sumX / sumW) * 0.32 : cap.nd.gx * 0.32);
      const tgtY = cap.nd.gy * 0.68 + (sumW > 0 ? (sumY / sumW) * 0.32 : cap.nd.gy * 0.32);
      let anc = this.polLabelPos.get(pid);
      if (!anc || Math.hypot(tgtX - anc.gx, tgtY - anc.gy) > 28) {
        anc = { gx: tgtX, gy: tgtY };
        this.polLabelPos.set(pid, anc);
      } else {
        anc.gx = anc.gx * 0.92 + tgtX * 0.08;
        anc.gy = anc.gy * 0.92 + tgtY * 0.08;
      }
      const isSteppePol = /xiongnu|xianbei|hephthal|kimek|saka|wusun|yuezhi|kushan|khitan|liao|jurchen|tuyuhun|tiele|rouran|gokturk|turkic|uyghur|khazar|pecheneg|kipchak|cuman|mongol|golden horde|chagatai|ilkhan|timurid|kazakh|dzungar|magyar|hunnic|huns|avar|bulgar|karakhan|seljuk|scyt|sarmat|nomad|horde|khanate/i.test(pInfo.name);
      networks.push({
        pid,
        name: pInfo.name,
        rgb,
        isSteppe: isSteppePol,
        cap: cap.nd,
        capUrb: cap.urb,
        nCities: n,
        cities: items.map((it) => it.nd),
        cx: anc.gx,
        cy: anc.gy,
        treeEdges,
        seaEdges,
        satSpurs,
        subBranches: subByPol.get(pid) || [],
      });
    }

    // Active conquest / organic growth corridors (100% ZERO pop-in!):
    // Uses the ACTUAL next decade year (100yr steps in BCE, 10yr steps in CE!) and animates:
    //  (A) EVERY canonicalBackbone edge activating between yr and nextYr along its exact articulating chain & hop order!
    //  (B) Any already-established canonicalBackbone edge newly conquered by nextPu at nextYr!
    const conquests = []; // [e, pid, reverseFlag, hop]
    const decIdx = Math.max(0, this.timeIdx - this.prehistCount);
    const nextDecIdx = Math.min((this.world.decades ? this.world.decades.length - 1 : 0), decIdx + 1);
    const nextYr = this.mode === "sim" ? (yr + 10) : (this.world.decades ? this.world.decades[nextDecIdx] : yr + 10);
    const emittedEdge = new Set();

    // (A) Newly activating canonicalBackbone edges (guaranteed sequential articulating chain, zero pop-in!)
    for (let bi = 0; bi < globalBackbone.length; bi++) {
      const onYr = edgeOnYr ? edgeOnYr[bi] : 99999;
      if (onYr > yr && onYr <= nextYr) {
        const e = globalBackbone[bi][0];
        const pid = (this.edgeInitPol && this.edgeInitPol[bi]) || this.orgNextPol[e[0]] || this.orgNextPol[e[1]] || 0;
        const rev = this.edgeGrowRev ? Boolean(this.edgeGrowRev[bi]) : false;
        const hop = (this.edgeHop && this.edgeHop[bi]) ? this.edgeHop[bi] : 1;
        conquests.push([e, pid, rev, hop]);
        emittedEdge.add(bi);
      }
    }

    // (B) Already-established edges transitioning under a newly expanding polity's control
    const pendingEdges = [];
    const hopByNode = new Map();
    for (let bi = 0; bi < globalBackbone.length; bi++) {
      if (emittedEdge.has(bi)) continue;
      const onYr = edgeOnYr ? edgeOnYr[bi] : 99999;
      if (onYr > yr) continue;
      const [e, cost] = globalBackbone[bi];
      const u = e[0], v = e[1];
      const pu = this.orgNodePol[u], pv = this.orgNodePol[v];
      if (pu >= 9000 || pv >= 9000) continue;
      const nextPu = this.orgNextPol[u], nextPv = this.orgNextPol[v];
      if (pu > 0 && pu === pv) continue;
      if (nextPu > 0 && nextPu < 9000 && nextPu === nextPv) {
        if (pu === nextPu) hopByNode.set(u, 0);
        if (pv === nextPu) hopByNode.set(v, 0);
        pendingEdges.push([cost, e, nextPu]);
      }
    }
    pendingEdges.sort((a, b) => a[0] - b[0]);
    const claimedTarget = new Set();
    for (let pass = 1; pass <= 6; pass++) {
      for (let i = 0; i < pendingEdges.length; i++) {
        const [, e, pid] = pendingEdges[i];
        const u = e[0], v = e[1];
        const hu = hopByNode.get(u), hv = hopByNode.get(v);
        if (hu === pass - 1 && hv === undefined && !claimedTarget.has(v)) {
          claimedTarget.add(v);
          hopByNode.set(v, pass);
          conquests.push([e, pid, false, pass]);
        } else if (hv === pass - 1 && hu === undefined && !claimedTarget.has(u)) {
          claimedTarget.add(u);
          hopByNode.set(u, pass);
          conquests.push([e, pid, true, pass]);
        }
      }
    }

    const rgbByPid = new Map();
    for (let i = 0; i < networks.length; i++) rgbByPid.set(networks[i].pid, networks[i].rgb);

    networks.sort((a, b) => (b.nCities * 20 + b.capUrb) - (a.nCities * 20 + a.capUrb));
    this.polNetKey = key;
    this.polNetCache = { networks, conquests, crossBorder, persistentBase, persistentEstablished, persistentSubs, rgbByPid, drawnEdgeSet };
    return this.polNetCache;
  }

  drawPolityNetwork(ctx, W, H) {
    if (!this.opts.polities || this.mode === "plague") return;
    if (this.isPrehistActive()) {
      const legEl = document.getElementById("polityLegend");
      if (legEl && this._lastLegKey !== "prehist") { legEl.innerHTML = ""; this._lastLegKey = "prehist"; }
      return;
    }
    const cache = this.buildPolityNetworkCache();
    const isNet = this.visualStyle === "network" || this.visualStyle === "centers";
    const isCenters = this.visualStyle === "centers";
    // Keep unified Shifting Centers lineage colors consistent at ALL zooms (never revert to legacy Cliopatria rainbow above 10.5x!)
    const lineageBlend = isCenters ? 1.0 : 0.0;
    const getStyleRgb = (pid, origRgb, lon = 15, lat = 42) => {
      if (!origRgb) return null;
      if (lineageBlend <= 0.02 || !pid || pid >= 9000) return origRgb;
      const pName = (this.world && this.world.polities && this.world.polities[pid] ? this.world.polities[pid].name : "") || "";
      const lin = this.getLineageColor(pid, pName, lon, lat);
      return [
        Math.round(origRgb[0] * (1 - lineageBlend) + lin[0] * lineageBlend),
        Math.round(origRgb[1] * (1 - lineageBlend) + lin[1] * lineageBlend),
        Math.round(origRgb[2] * (1 - lineageBlend) + lin[2] * lineageBlend),
      ];
    };
    const maxJump = 125 * this.zoom;
    // Arbitrary-precision pixel-art road renderer at regional/city zoom (z >= 14x):
    // Recursively subdivides graph edges with natural terrain jitter and snaps to the exact terrain pixel grid!
    const isMovingNet = this.dragging || this.playing || ((performance.now() - (this._lastSatMoveTs || 0)) < 135);
    const usePixNet = this.zoom >= 14;
    const pixStep = this.zoom >= 120 ? 3 : 2;
    const pixSubDepth = (usePixNet && !isMovingNet && this.zoom >= 28) ? Math.min(4, Math.max(1, Math.floor(Math.log2(this.zoom / 14)))) : 0;
    const snapP = (v) => Math.round(v / pixStep) * pixStep;
    const tracePixSeg = (x0, y0, x1, y1, seed, depth, jitter) => {
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      if (depth <= 0 || len <= pixStep * 5 || len > maxJump) {
        ctx.lineTo(snapP(x1), snapP(y1));
        return;
      }
      const h = (hash2(seed, depth, 419) - 0.5) * jitter;
      const mx = (x0 + x1) * 0.5 - dy * h;
      const my = (y0 + y1) * 0.5 + dx * h;
      tracePixSeg(x0, y0, mx, my, seed * 2 + 1, depth - 1, jitter);
      tracePixSeg(mx, my, x1, y1, seed * 2 + 2, depth - 1, jitter);
    };
    // Precompute screen-space circles of loaded flagship city cores ONCE per frame (ZERO screenToGrid / Object.entries per road vertex!)
    const coreCircles = [];
    if (this.zoom >= 75 && this.cityHfIndex && this.cityHfIndex.cities && this.cityHfData.size > 0) {
      for (const [ck, cm] of Object.entries(this.cityHfIndex.cities)) {
        if (!this.cityHfData.has(ck)) continue;
        const [cx, cy] = this.gridToScreen((cm.gx0 + cm.gx1) * 0.5, (cm.gy0 + cm.gy1) * 0.5);
        const [ex, ey] = this.gridToScreen(cm.gx1, (cm.gy0 + cm.gy1) * 0.5);
        const rad = Math.hypot(ex - cx, ey - cy) * 0.55;
        if (cx + rad >= -40 && cx - rad <= W + 40 && cy + rad >= -40 && cy - rad <= H + 40) {
          coreCircles.push(cx, cy, rad * rad);
        }
      }
    }
    const inLoadedCore = (sx, sy) => {
      for (let i = 0; i < coreCircles.length; i += 3) {
        const dx = sx - coreCircles[i], dy = sy - coreCircles[i + 1];
        if (dx * dx + dy * dy < coreCircles[i + 2]) return true;
      }
      return false;
    };

    // Trace smooth quadratic-spline curves at global/macro zoom, OR arbitrary-precision pixel-art roads at regional/city zoom!
    const traceSmoothEdges = (list) => {
      let any = false;
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const nu = this.world.nodes[e[0]], nv = this.world.nodes[e[1]];
        if (!nu || !nv) continue;
        const [ux, uy] = this.gridToScreen(nu.gx, nu.gy);
        const [vx, vy] = this.gridToScreen(nv.gx, nv.gy);
        if ((ux < -90 && vx < -90) || (ux > W + 90 && vx > W + 90) || (uy < -90 && vy < -90) || (uy > H + 90 && vy > H + 90)) continue;
        const eSeed = ((Math.min(e[0], e[1]) * 131 + Math.max(e[0], e[1]) * 37) & 65535);
        const poly = e[5];
        if (poly && poly.length >= 3) {
          const pts = [];
          for (let k = 0; k < poly.length; k++) pts.push(this.gridToScreen(poly[k][0], poly[k][1]));
          if (usePixNet) {
            // Smooth 8-way 22km grid corners with Chaikin midpoint subdivision so regional roads curve organically instead of 45°/90° zigzags!
            const smoothPts = [pts[0]];
            for (let k = 1; k < pts.length - 1; k++) {
              const p0 = pts[k - 1], p1 = pts[k], p2 = pts[k + 1];
              if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > maxJump || Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > maxJump) {
                smoothPts.push(p1);
              } else {
                smoothPts.push([p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]);
                smoothPts.push([p1[0] * 0.75 + p2[0] * 0.25, p1[1] * 0.75 + p2[1] * 0.25]);
              }
            }
            smoothPts.push(pts[pts.length - 1]);
            ctx.moveTo(snapP(smoothPts[0][0]), snapP(smoothPts[0][1]));
            for (let k = 1; k < smoothPts.length; k++) {
              const p0 = smoothPts[k - 1], p1 = smoothPts[k];
              if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > maxJump || inLoadedCore((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5)) {
                ctx.moveTo(snapP(p1[0]), snapP(p1[1]));
              } else {
                tracePixSeg(p0[0], p0[1], p1[0], p1[1], (eSeed + k * 17) & 65535, Math.max(1, pixSubDepth), 0.20);
                any = true;
              }
            }
          } else {
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let k = 1; k < pts.length - 1; k++) {
              const p0 = pts[k - 1], p1 = pts[k], p2 = pts[k + 1];
              if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > maxJump || Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > maxJump) {
                ctx.moveTo(p2[0], p2[1]);
                continue;
              }
              ctx.quadraticCurveTo(p1[0], p1[1], (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5);
              any = true;
            }
            const last = pts[pts.length - 1], prev = pts[pts.length - 2];
            if (Math.hypot(last[0] - prev[0], last[1] - prev[1]) <= maxJump) {
              ctx.lineTo(last[0], last[1]);
              any = true;
            }
          }
        } else {
          const dx = vx - ux, dy = vy - uy, len = Math.hypot(dx, dy);
          if (len > maxJump || len < 0.8) continue;
          if (usePixNet) {
            if (!inLoadedCore((ux + vx) * 0.5, (uy + vy) * 0.5)) {
              ctx.moveTo(snapP(ux), snapP(uy));
              tracePixSeg(ux, uy, vx, vy, eSeed, pixSubDepth, 0.18);
              any = true;
            }
          } else {
            const nx = -dy / len, ny = dx / len;
            const bow = Math.sin((Math.min(e[0], e[1]) * 31 + Math.max(e[0], e[1])) * 12.9898) * Math.min(len * 0.14, 9.0);
            ctx.moveTo(ux, uy);
            ctx.quadraticCurveTo((ux + vx) * 0.5 + nx * bow, (uy + vy) * 0.5 + ny * bow, vx, vy);
            any = true;
          }
        }
      }
      return any;
    };

    if (isNet && (this.netWeight > 0.01 || this.hoverPolity > 0)) {
      ctx.lineCap = usePixNet ? "square" : "round";
      ctx.lineJoin = usePixNet ? "miter" : "round";
      const z = this.zoom;
      const baseWScale = 0.50 + this.netWeight * 0.65;
      const baseAlpha = Math.min(1.0, 0.12 + this.netWeight * 0.88);
      const baseCaseA = Math.max(0.0, (this.netWeight - 0.15) * 0.92);
      const zScale = Math.min(1.85, 0.65 + z * 0.09) * baseWScale;

      // 0a. UNIFIED 5-TIER DENDRITIC REAL ARCHAEOLOGICAL ROAD NETWORK + SPACE-FILLING LANDSCAPE FOLIAGE!
      //     Articulated strictly along the 5,820 full-res DARMC Roman + 2,031 al-Thurayya Islamic roads:
      //     - Uses true saturated polity RGB (never desaturated grey!)
      //     - 4 tapering tiers driven by BOTH segment span AND local HYDE rural/urban embedding density
      //       (hydeClear) so regions deeply embedded in a civilization bloom with rich space-filling
      //       polity foliage hugging the real roads, while sparse frontiers stay delicate & thin!
      // 0a. Real Archaeological Roads (DARMC Roman + al-Thurayya Islamic) — pre-1845 macro/regional zoom ONLY (z < 48x)
      //     so coarse 1:10m polylines NEVER draw jagged sticks over modern 2020 cities or 190m metro_density packs (Rome/London/Paris)!
      const curYrH0 = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
      this._activeRoadGrowth = []; // 60fps growing real-road segments (DARMC, Al-Thurayya, modernTransport, OSM) animated in drawConquestTendrils!
      if (this.histRoads && curYrH0 < 1885 && z >= 6.0 && z < 350.0 && this.netWeight > 0.05) {
        const curYrH = curYrH0;
        const polPixH = this.curPolGrid;
        const gGrid = this.world.grid;
        const hMeta = this.hydeMeta;
        let hydeOff = -1;
        if (this.hydeClear && hMeta && hMeta.years) {
          let hIdx = 0;
          for (let k = 0; k < hMeta.years.length; k++) if (hMeta.years[k] <= curYrH) hIdx = k;
          hydeOff = hIdx * this.rows * this.cols;
        }
        const getRoadProj = (key, list) => {
          if (this.projection === "globe") return null;
          if (!this._roadProjCache || this._roadProjKey !== this.projection) {
            this._roadProjKey = this.projection;
            this._roadProjCache = new Map();
          }
          let arr = this._roadProjCache.get(key);
          if (!arr) {
            arr = list.map((pts) => {
              const out = new Float32Array(pts.length * 2);
              for (let k = 0; k < pts.length; k++) {
                const [px, py] = this.latLonToProj(pts[k][1], pts[k][0]);
                out[k * 2] = px; out[k * 2 + 1] = py;
              }
              return out;
            });
            this._roadProjCache.set(key, arr);
          }
          return arr;
        };
        // Chronological road-formation model: each DARMC & al-Thurayya segment has a historically calibrated construction year
        // radiating from Italy/Greece (Via Appia 312 BCE -> Gaul 50 BCE -> Britain/Limes 50-110 CE) and Levant/Iraq (640 -> 800 CE)!
        const getRoadBuiltYear = (cacheKey, lon, lat, tier) => {
          const tierLag = tier * 22;
          if (cacheKey === "darmc") {
            const dRome = Math.hypot((lon - 12.5) * 0.75, lat - 41.9);
            // Levant & Nile Delta (Via Maris, King's Highway — Bronze/Iron Age trunks)
            if (lon >= 29.0 && lon <= 39.5 && lat >= 28.0 && lat <= 37.5) return -750 + tier * 60;
            // Archaic/Classical Greece, Aegean, Ionia & Persian Royal Road (620 BCE -> 330 BCE tiered dendritic growth!)
            if (lon >= 19.0 && lon <= 36.5 && lat >= 34.5 && lat <= 42.2) return -620 + tier * 95;
            // Odrysian Thrace, Philippopolis & Black Sea Greek Coast (Philip II & Lysimachus: 420 BCE -> 150 BCE)
            if (lon >= 19.0 && lon <= 31.0 && lat > 42.2 && lat <= 45.0) return -420 + tier * 85;
            // Etruscan, Magna Graecia & Early Roman Italy (520 BCE -> Via Appia 312 BCE -> 200 BCE)
            if (lon >= 8.5 && lon <= 18.5 && lat >= 36.8 && lat <= 45.2) return -520 + dRome * 18 + tier * 75;
            // Hispania & Narbonensis (Southern Gaul: Via Domitia 118 BCE)
            if ((lon < 5.5 && lat < 44.2) || (lon >= -10.0 && lon <= 3.5 && lat < 43.8)) return -145 + tierLag;
            // North Africa (Carthage / Numidia)
            if (lat < 37.2 && lon >= -8.0 && lon <= 25.0) return -320 + tier * 65;
            // Interior Gaul & Alpine passes (Caesar / Agrippa 50 BCE - 20 CE)
            if (lon >= -5.5 && lon <= 7.8 && lat >= 44.2 && lat <= 51.0) return -35 + (lat - 44.2) * 8 + tierLag;
            // Britannia (Claudian/Flavian 45 - 85 CE)
            if (lon >= -7.0 && lon <= 2.2 && lat > 50.0) return 45 + (lat - 50.0) * 9 + tierLag;
            // Germania, Raetia, Noricum, Pannonia & Danube Limes (15 - 115 CE)
            if (lon > 7.8 && lat >= 45.0) return 20 + Math.max(0, lon - 7.8) * 5.5 + tierLag;
            return -60 + dRome * 9 + tierLag;
          }
          // al-Thurayya Islamic Barid & Caravan Road Network (640 -> 820 CE)
          const dDam = Math.hypot((lon - 38.0) * 0.85, lat - 33.5);
          if (lon >= 34.0 && lon <= 48.0 && lat >= 21.0 && lat <= 37.5) return 635 + dDam * 5 + tierLag;
          if (lon >= 25.0 && lon < 34.0 && lat >= 24.0 && lat <= 33.0) return 655 + tierLag; // Egypt
          if (lon > 48.0 && lon <= 65.0) return 680 + (lon - 48.0) * 5 + tierLag; // Iran / Khorasan
          if (lon > 65.0) return 730 + (lon - 65.0) * 6 + tierLag; // Transoxiana / Sind
          return 705 + Math.max(0, 25.0 - lon) * 3.2 + tierLag; // Maghreb & Al-Andalus
        };
        const drawDendriticRoads = (list, cacheKey) => {
          if (!list || !list.length || !polPixH) return;
          const projArr = getRoadProj(cacheKey, list);
          const byPid = new Map();
          for (let i = 0; i < list.length; i++) {
            const pts = list[i];
            if (!pts || pts.length < 2) continue;
            const rp = projArr ? projArr[i] : null;
            const [x0, y0] = rp ? this.projToScreen(rp[0], rp[1]) : this.projToScreen(...this.latLonToProj(pts[0][1], pts[0][0]));
            const lastIdx = (pts.length - 1) * 2;
            const [xL, yL] = rp ? this.projToScreen(rp[lastIdx], rp[lastIdx + 1]) : this.projToScreen(...this.latLonToProj(pts[pts.length - 1][1], pts[pts.length - 1][0]));
            if ((x0 < -80 && xL < -80) || (x0 > W + 80 && xL > W + 80) || (y0 < -80 && yL < -80) || (y0 > H + 80 && yL > H + 80)) continue;
            const mid = pts[pts.length >> 1];
            const gx = Math.round(((mid[0] - gGrid.lon0) / (gGrid.lon1 - gGrid.lon0)) * (this.cols - 1));
            const gy = Math.round(((mid[1] - gGrid.lat0) / (gGrid.lat1 - gGrid.lat0)) * (this.rows - 1));
            if (gx < 0 || gx >= this.cols || gy < 0 || gy >= this.rows) continue;
            const pixIdx = gy * this.cols + gx;
            const pid = polPixH[pixIdx];
            // Pre-urban / tribal migration substrates (pid >= 9000, e.g. Celts in 190 BCE) NEVER light up imperial paved Roman roads!
            if (pid <= 0 || pid >= 9000) continue;
            if (this.hoverPolity && pid !== this.hoverPolity) continue;
            const dens = hydeOff >= 0 ? (this.hydeClear[hydeOff + pixIdx] / 255.0) : 0.45;
            const span = Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]);
            const score = span * 1.4 + dens * 0.48;
            const tier = score >= 0.48 ? 0 : (score >= 0.24 ? 1 : (score >= 0.10 ? 2 : 3));
            if (tier === 2 && z < 0.4) continue;
            if (tier === 3 && z < 1.2) continue;
            const yBuilt = getRoadBuiltYear(cacheKey, mid[0], mid[1], tier);
            if (curYrH < yBuilt) {
              // Only animate roads that genuinely lock into the persistent network on the next decade tick (at matching weight!)
              if (this.playing && curYrH + 10 >= yBuilt && this._activeRoadGrowth.length < 240) {
                const rawR = this.polRgb.get(pid);
                if (rawR) {
                  const spW = tier === 0 ? Math.max(2.0, 2.4 * zScale) : (tier === 1 ? Math.max(1.0, 1.2 * zScale) : Math.max(0.65, 0.78 * zScale));
                  this._activeRoadGrowth.push([pts, getStyleRgb(pid, rawR, mid[0], mid[1]) || rawR, spW]);
                }
              }
              continue;
            }
            let rec = byPid.get(pid);
            if (!rec) { rec = [[], [], [], []]; byPid.set(pid, rec); }
            rec[tier].push(i);
          }
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          // True 4-tier hierarchical weighting & highlighted dendritic roading (clear lineage color up to 42x!)
          const tierSpecs = [
            { lw: Math.max(2.6, Math.min(5.0, 2.95 * zScale)), op: 0.96, foliageW: 13.0 * Math.min(2.0, zScale), foliageOp: 0.16, casing: true  },
            { lw: Math.max(1.5, Math.min(3.0, 1.65 * zScale)), op: 0.88, foliageW:  7.5 * Math.min(1.6, zScale), foliageOp: 0.11, casing: true  },
            { lw: Math.max(0.95, Math.min(1.9, 1.05 * zScale)), op: 0.76, foliageW: 0.0, foliageOp: 0.0, casing: true  },
            { lw: Math.max(0.60, Math.min(1.2, 0.68 * zScale)), op: 0.58, foliageW: 0.0, foliageOp: 0.0, casing: false },
          ];
          const landBlend = z <= 42 ? 0.0 : Math.min(1.0, (z - 42) / 90.0);
          const roadScaleZ = z <= 36 ? 1.0 : Math.min(2.65, 1.0 + Math.log2(z / 36.0) * 0.48);
          const isModEra = curYrH >= 1900;
          const stoneR = isModEra ? 222 : 222, stoneG = isModEra ? 218 : 210, stoneB = isModEra ? 208 : 178;
          for (const [pid, tiers] of byPid.entries()) {
            const rawRgb = this.polRgb.get(pid);
            if (!rawRgb) continue;
            const rgb = getStyleRgb(pid, rawRgb, 15, 42);
            const pr = Math.min(255, Math.round(rgb[0] * 1.08));
            const pg = Math.min(255, Math.round(rgb[1] * 1.02));
            const pb = Math.min(255, Math.round(rgb[2] * 1.02));
            const r = Math.round(pr * (1 - landBlend) + stoneR * landBlend);
            const g = Math.round(pg * (1 - landBlend) + stoneG * landBlend);
            const b = Math.round(pb * (1 - landBlend) + stoneB * landBlend);
            for (let t = 3; t >= 0; t--) {
              const segIdxs = tiers[t];
              if (!segIdxs.length) continue;
              const sp = tierSpecs[t];
              ctx.beginPath();
              let anyH = false;
              for (let s = 0; s < segIdxs.length; s++) {
                const idx = segIdxs[s];
                const pts = list[idx];
                const rp = projArr ? projArr[idx] : null;
                const osmBs = this.osmRegBboxes && this.osmRegBboxes.length ? this.osmRegBboxes : (this.osmRegRoads && this.osmRegRoads.bbox ? [this.osmRegRoads.bbox] : []);
                const inOB = (lo, la) => osmBs.some((b) => lo >= b[0] + 0.04 && lo <= b[2] - 0.04 && la >= b[1] + 0.04 && la <= b[3] - 0.04);
                const [x0, y0] = rp ? this.projToScreen(rp[0], rp[1]) : this.projToScreen(...this.latLonToProj(pts[0][1], pts[0][0]));
                let prevInO = z >= 16.0 && inOB(pts[0][0], pts[0][1]);
                let hasPenH = Number.isFinite(x0) && Number.isFinite(y0);
                if (hasPenH) ctx.moveTo(x0, y0);
                let px = x0, py = y0;
                for (let k = 1; k < pts.length; k++) {
                  const [xk, yk] = rp ? this.projToScreen(rp[k * 2], rp[k * 2 + 1]) : this.projToScreen(...this.latLonToProj(pts[k][1], pts[k][0]));
                  const curInO = z >= 16.0 && inOB(pts[k][0], pts[k][1]);
                  if (!Number.isFinite(xk) || !Number.isFinite(yk)) {
                    hasPenH = false;
                  } else if (!hasPenH || Math.hypot(xk - px, yk - py) > maxJump || curInO || prevInO) {
                    ctx.moveTo(xk, yk);
                    hasPenH = true;
                  } else if (k + 1 < pts.length) {
                    ctx.quadraticCurveTo(px, py, (px + xk) * 0.5, (py + yk) * 0.5);
                    anyH = true;
                  } else {
                    ctx.lineTo(xk, yk);
                    anyH = true;
                  }
                  px = xk; py = yk;
                  prevInO = curInO;
                }
              }
              if (anyH) {
                const roadW = sp.lw * (1 + landBlend * 0.28) * roadScaleZ;
                if (sp.foliageW > 0 && landBlend < 0.85) {
                  ctx.lineWidth = sp.foliageW;
                  ctx.strokeStyle = `rgba(${pr},${pg},${pb},${(sp.foliageOp * baseAlpha * (1 - landBlend)).toFixed(2)})`;
                  ctx.stroke();
                }
                // Built-up roadside ribbon development (hamlets, verges & street-fronting houses clinging along regional roads at street zoom!)
                if (z >= 65 && t <= 2) {
                  const ribFade = Math.min(1.0, (z - 65) / 140.0);
                  ctx.save();
                  ctx.lineCap = "butt";
                  // Outer soft village/suburb ribbon clusters flanking the highway
                  ctx.setLineDash([roadW * 3.6, roadW * 2.4, roadW * 1.9, roadW * 3.2]);
                  ctx.lineWidth = roadW * 3.8;
                  ctx.strokeStyle = isModEra
                    ? `rgba(148, 114, 92, ${(0.28 * ribFade).toFixed(2)})`
                    : `rgba(162, 134, 102, ${(0.26 * ribFade).toFixed(2)})`;
                  ctx.stroke();
                  // Tighter roadside building-frontage pips along both shoulders
                  ctx.setLineDash([roadW * 1.15, roadW * 0.85, roadW * 0.75, roadW * 1.45]);
                  ctx.lineWidth = roadW * 2.3;
                  ctx.strokeStyle = isModEra
                    ? `rgba(174, 126, 98, ${(0.44 * ribFade).toFixed(2)})`
                    : `rgba(184, 148, 112, ${(0.40 * ribFade).toFixed(2)})`;
                  ctx.stroke();
                  ctx.restore();
                }
                if (sp.casing || landBlend > 0.25) {
                  ctx.lineWidth = roadW + (landBlend > 0.35 ? 2.0 : 1.1);
                  ctx.strokeStyle = landBlend > 0.35
                    ? `rgba(52, 48, 40, ${(0.58 * Math.max(baseAlpha, landBlend * 0.92)).toFixed(2)})`
                    : `rgba(10, 14, 20, ${(0.38 * baseAlpha).toFixed(2)})`;
                  ctx.stroke();
                }
                ctx.lineWidth = roadW;
                ctx.strokeStyle = `rgba(${r},${g},${b},${(sp.op * Math.max(baseAlpha, landBlend * 0.95)).toFixed(2)})`;
                ctx.stroke();
                // Parallel banded dual-influence strand in Shifting Centers mode (solid parallel band, thickness = dominance!)
                if (isCenters && landBlend < 0.45 && t <= 1) {
                  const pNm = (this.world && this.world.polities && this.world.polities[pid] ? this.world.polities[pid].name : "") || "";
                  const repPts = list[segIdxs[segIdxs.length >> 1]];
                  const repMid = repPts ? repPts[repPts.length >> 1] : [10, 42];
                  const braid = this.getBraidSubstrate(pNm, curYrH, repMid[0], repMid[1]);
                  if (braid) {
                    const str = braid[3] ?? 0.65;
                    const secW = Math.max(0.85, roadW * (0.28 + 0.34 * str));
                    const off = (roadW + secW) * 0.44;
                    ctx.save();
                    ctx.translate(off, off);
                    ctx.setLineDash([]);
                    ctx.lineWidth = secW;
                    ctx.strokeStyle = `rgba(${braid[0]},${braid[1]},${braid[2]},${(0.82 * (1 - landBlend) * baseAlpha).toFixed(2)})`;
                    ctx.stroke();
                    ctx.restore();
                  }
                }
              }
            }
          }
        };
        if (curYrH >= -750) drawDendriticRoads(this.histRoads.darmc, "darmc");
        if (curYrH >= 600) drawDendriticRoads(this.histRoads.althurayya, "althurayya");
      }

      // 0a-1. Real World-Locked Forward-Grown OSM/Overture Road & City Skeletons (ALL eras >= -400 CE!):
      //       Lazy-loads regional quantized tiles (e.g. w_europe) on demand when zoomed into their bbox!
      if (z >= 8.5 && this.osmTileCatalog) {
        const cLonV = this.projection === "globe" ? this.globeLon : (this.world.grid.lon0 + (this.cx / (this.cols - 1)) * (this.world.grid.lon1 - this.world.grid.lon0));
        const cLatV = this.projection === "globe" ? this.globeLat : (this.world.grid.lat0 + (this.cy / (this.rows - 1)) * (this.world.grid.lat1 - this.world.grid.lat0));
        for (const tile of this.osmTileCatalog) {
          if (tile.loaded || tile.loading) continue;
          const b = tile.bbox;
          if (cLonV >= b[0] - 4 && cLonV <= b[2] + 4 && cLatV >= b[1] - 4 && cLatV <= b[3] + 4) {
            tile.loading = true;
            fetch(tile.url).then((r) => (r.ok ? r.json() : null)).then((data) => {
              tile.loading = false;
              if (!data || !data.roads || !data.roads.length) return;
              tile.loaded = true;
              if (!this.osmRegRoads) this.osmRegRoads = { roads: [], bbox: data.bbox };
              this.osmRegRoads.roads.push(...data.roads);
              if (data.bbox) this.osmRegBboxes.push(data.bbox);
              this._osmRegProj = null;
              this.staticFrameKey = null;
              this.render();
            }).catch(() => { tile.loading = false; });
          }
        }
      }
      const osmBboxes = this.osmRegBboxes && this.osmRegBboxes.length ? this.osmRegBboxes : (this.osmRegRoads && this.osmRegRoads.bbox ? [this.osmRegRoads.bbox] : []);
      const inOsmBbox = (lon, lat) => osmBboxes.some((b) => lon >= b[0] + 0.04 && lon <= b[2] - 0.04 && lat >= b[1] + 0.04 && lat <= b[3] - 0.04);
      if (this.osmRegRoads && curYrH0 >= -400 && z >= 16.0 && this.netWeight > 0.05) {
        const isGlobeO = this.projection === "globe";
        const gG = this.world.grid;
        const rawList = this.osmRegRoads.roads;
        const getFlat = (item) => item.length >= 5 ? item[4] : item[1];
        if (!isGlobeO && (!this._osmRegProj || this._osmRegProjKey !== this.projection)) {
          this._osmRegProjKey = this.projection;
          this._osmRegProj = rawList.map((item) => {
            const tier = item[0];
            const flat = getFlat(item);
            const n = flat.length >> 1;
            const out = new Float32Array(flat.length);
            let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
            for (let k = 0; k < n; k++) {
              const [px, py] = this.latLonToProj(flat[k * 2 + 1], flat[k * 2]);
              out[k * 2] = px; out[k * 2 + 1] = py;
              if (px < minX) minX = px; if (px > maxX) maxX = px;
              if (py < minY) minY = py; if (py > maxY) maxY = py;
            }
            const mid = (n >> 1) * 2;
            const gx = Math.min(this.cols - 1, Math.max(0, Math.round((flat[mid] - gG.lon0) / (gG.lon1 - gG.lon0) * (this.cols - 1))));
            const gy = Math.min(this.rows - 1, Math.max(0, Math.round((flat[mid + 1] - gG.lat0) / (gG.lat1 - gG.lat0) * (this.rows - 1))));
            return { tier, pts: out, minX, maxX, minY, maxY, cellIdx: gy * this.cols + gx };
          });
        }
        const polPixO = this.curPolGrid;
        // 4-Tier Unified Hierarchy:
        //   0 = National Expressways / Inter-City Spines (>= 9.5x)
        //   1 = Regional Trunks & Market Highways (>= 22x)
        //   2 = Primary Regional Roads (>= 40x)
        //   3 = Secondary Urban Collectors (>= 68x)
        const roadBlendByTier = [
          z <= 36 ? 0.0 : Math.min(0.92, (z - 36) / 69.0),
          z <= 28 ? 0.0 : Math.min(0.96, (z - 28) / 56.0),
          z <= 24 ? 0.15 : Math.min(1.0, 0.15 + (z - 24) / 36.0),
          1.0,
        ];
        const wScaleO = z <= 36 ? Math.max(0.46, zScale * 0.48) : Math.min(1.75, 0.60 + Math.log2(z / 36.0) * 0.32);
        const tierW = [Math.max(1.0, 1.32 * wScaleO), Math.max(0.72, 0.90 * wScaleO), Math.max(0.50, 0.64 * wScaleO), Math.max(0.36, 0.44 * wScaleO)];
        const tierOp = [0.94, 0.84, 0.74, 0.64];
        // Group by (pid, tier, decayFlag) + track actively growing chains for smooth mile-by-mile road construction!
        const byGroup = new Map();
        const growingChains = []; // [pts, growF, tier, pid]
        const subStreetSeeds = [];
        const effYrO = curYrH0 + (this.playing ? this.playFrac * 10 : 0);
        for (let i = 0; i < rawList.length; i++) {
          const item = rawList[i];
          const tier = Math.min(3, item[0]);
          const yBorn = item.length >= 5 ? item[1] : 1845;
          const yReborn = item.length >= 5 ? item[2] : 0;
          const eraCode = item.length >= 5 ? item[3] : 4;
          if (effYrO < yBorn) continue;
          const isDecayed = yReborn > 0 && curYrH0 >= 450 && curYrH0 < yReborn;
          if (isDecayed && z < 28.0) continue;
          // Clean 4-tier zoom gating so regional England stays crisp at 16x-28x and unfolds hierarchically!
          if (tier === 1 && z < 26.0) continue;
          if (tier === 2 && z < 44.0) continue;
          if (tier === 3 && z < 72.0) continue;
          const flat = getFlat(item);
          // Skip tiny motorway/trunk slip-road ramps at regional zoom (< 28x)
          if (z < 28.0 && flat.length < 8) continue;
          const buildSpan = eraCode <= 2 ? 28.0 : (eraCode <= 4 ? 18.0 : 12.0);
          const growF = Math.min(1.0, (effYrO - yBorn) / buildSpan);
          if (isGlobeO) {
            const n = flat.length >> 1;
            // Check start, mid, and end (or all vertices on high zoom) so curved roads bowing into a 950x viewport NEVER get culled!
            let minSX = 1e9, maxSX = -1e9, minSY = 1e9, maxSY = -1e9, anyFin = false;
            const vStep = z >= 120 ? 1 : Math.max(1, (n - 1) >> 1);
            for (let k = 0; k < n; k += vStep) {
              const [sxk, syk] = this.projToScreen(...this.latLonToProj(flat[k * 2 + 1], flat[k * 2]));
              if (Number.isFinite(sxk)) {
                anyFin = true;
                if (sxk < minSX) minSX = sxk; if (sxk > maxSX) maxSX = sxk;
                if (syk < minSY) minSY = syk; if (syk > maxSY) maxSY = syk;
              }
            }
            if (!anyFin || maxSX < -80 || minSX > W + 80 || maxSY < -80 || minSY > H + 80) continue;
            const mid = (n >> 1) * 2;
            const gx = Math.min(this.cols - 1, Math.max(0, Math.round((flat[mid] - gG.lon0) / (gG.lon1 - gG.lon0) * (this.cols - 1))));
            const gy = Math.min(this.rows - 1, Math.max(0, Math.round((flat[mid + 1] - gG.lat0) / (gG.lat1 - gG.lat0) * (this.rows - 1))));
            const pid = polPixO ? polPixO[gy * this.cols + gx] : 0;
            const key = pid * 16 + tier * 4 + (isDecayed ? 2 : 0) + (eraCode === 0 ? 1 : 0);
            if (growF < 0.99) {
              growingChains.push([flat, growF, tier, pid]);
            } else {
              let arr = byGroup.get(key);
              if (!arr) { arr = []; byGroup.set(key, arr); }
              arr.push(flat);
            }
            if (z >= 52.0 && !isDecayed && growF >= 0.99 && (tier >= 1 || z >= 140.0) && subStreetSeeds.length < 1800 && (i % (z >= 100 ? 1 : 2) === 0)) {
              subStreetSeeds.push(flat);
            }
          } else {
            const r = this._osmRegProj[i];
            const [sx0, sy0] = this.projToScreen(r.minX, r.minY);
            const [sx1, sy1] = this.projToScreen(r.maxX, r.maxY);
            if (Math.max(sx0, sx1) < -60 || Math.min(sx0, sx1) > W + 60 || Math.max(sy0, sy1) < -60 || Math.min(sy0, sy1) > H + 60) continue;
            const pid = polPixO ? polPixO[r.cellIdx] : 0;
            const key = pid * 16 + tier * 4 + (isDecayed ? 2 : 0) + (eraCode === 0 ? 1 : 0);
            if (growF < 0.99) {
              growingChains.push([r.pts, growF, tier, pid]);
            } else {
              let arr = byGroup.get(key);
              if (!arr) { arr = []; byGroup.set(key, arr); }
              arr.push(r.pts);
            }
            if (z >= 52.0 && !isDecayed && growF >= 0.99 && tier >= 1 && subStreetSeeds.length < 420 && (i % (z >= 100 ? 1 : 2) === 0)) {
              subStreetSeeds.push(r.pts);
            }
          }
        }

        // Era-aware physical road stone color (beaten earth in Pre-Roman/Dark Ages -> Roman limestone -> Medieval stone -> Modern asphalt/stone)
        const eraRoadRgb = curYrH0 < 43 ? [178, 152, 114]
          : (curYrH0 < 450 ? [214, 206, 184]
          : (curYrH0 < 1050 ? [184, 162, 128]
          : (curYrH0 < 1840 ? [216, 208, 192] : [226, 222, 214])));

        // First: render 2-level PLANAR (zero-overlap!) hierarchical subsidiary urban streets anchored to OSM arterials (z >= 52x)!
        // Every tier-3 avenue and tier-4 cross-lane is ray-clipped against all visible OSM arterials and existing subsidiary streets
        // so streets terminate cleanly at true T-junctions instead of crossing like pick-up sticks!
        if (z >= 52.0 && subStreetSeeds.length > 0) {
          const subFade = Math.min(1.0, (z - 52.0) / 38.0);
          const subLenPx = Math.min(72, Math.max(12, 12 + Math.log2(z / 52.0) * 16.5));
          // Collect all visible OSM arterial segments as planar boundary walls: [x0, y0, x1, y1, minX, maxX, minY, maxY]
          const walls = [];
          const pushWall = (x0, y0, x1, y1) => {
            walls.push([x0, y0, x1, y1, x0 < x1 ? x0 : x1, x0 > x1 ? x0 : x1, y0 < y1 ? y0 : y1, y0 > y1 ? y0 : y1]);
          };
          for (const list of byGroup.values()) {
            for (let i = 0; i < list.length; i++) {
              const p = list[i];
              let [px, py] = isGlobeO ? this.projToScreen(...this.latLonToProj(p[1], p[0])) : this.projToScreen(p[0], p[1]);
              for (let k = 2; k < p.length; k += 2) {
                const [xk, yk] = isGlobeO ? this.projToScreen(...this.latLonToProj(p[k + 1], p[k])) : this.projToScreen(p[k], p[k + 1]);
                if (Number.isFinite(px) && Number.isFinite(xk) && Math.hypot(xk - px, yk - py) <= maxJump) {
                  if (!(px < -60 && xk < -60) && !(px > W + 60 && xk > W + 60) && !(py < -60 && yk < -60) && !(py > H + 60 && yk > H + 60)) {
                    pushWall(px, py, xk, yk);
                  }
                }
                px = xk; py = yk;
              }
            }
          }
          // Clip ray (ox, oy) -> (ox + dx, oy + dy) against all planar walls; returns best t in [0, 1]
          const clipRay = (ox, oy, dx, dy) => {
            let bestT = 1.0;
            const rMinX = dx >= 0 ? ox : ox + dx, rMaxX = dx >= 0 ? ox + dx : ox;
            const rMinY = dy >= 0 ? oy : oy + dy, rMaxY = dy >= 0 ? oy + dy : oy;
            for (let i = 0; i < walls.length; i++) {
              const w = walls[i];
              if (w[5] < rMinX || w[4] > rMaxX || w[7] < rMinY || w[6] > rMaxY) continue;
              const sx = w[2] - w[0], sy = w[3] - w[1];
              const denom = dx * sy - dy * sx;
              if (Math.abs(denom) < 1e-6) continue;
              const qx = w[0] - ox, qy = w[1] - oy;
              const t = (qx * sy - qy * sx) / denom;
              if (t <= 0.04 || t >= bestT) continue;
              const u = (qx * dy - qy * dx) / denom;
              if (u >= -0.02 && u <= 1.02) bestT = t;
            }
            return bestT;
          };

          const tier3Paths = [];
          const tier4Paths = [];
          const rootGrid = new Set(); // Enforce clean minimum spacing (~26px) between branch roots!
          const rootCell = Math.max(22, Math.min(34, subLenPx * 0.45));
          for (let si = 0; si < subStreetSeeds.length; si++) {
            const p = subStreetSeeds[si];
            const nPts = p.length >> 1;
            const step = Math.max(1, Math.floor(nPts / (z >= 180 ? 6 : 3)));
            for (let k = 0; k < nPts - 1; k += step) {
              const [x0, y0] = isGlobeO ? this.projToScreen(...this.latLonToProj(p[k * 2 + 1], p[k * 2])) : this.projToScreen(p[k * 2], p[k * 2 + 1]);
              const [x1, y1] = isGlobeO ? this.projToScreen(...this.latLonToProj(p[(k + 1) * 2 + 1], p[(k + 1) * 2])) : this.projToScreen(p[(k + 1) * 2], p[(k + 1) * 2 + 1]);
              if (!Number.isFinite(x0) || !Number.isFinite(x1) || x0 < -40 || x0 > W + 40 || y0 < -40 || y0 > H + 40) continue;
              const segL = Math.hypot(x1 - x0, y1 - y0);
              if (segL < 14 || segL > maxJump) continue;
              const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
              const rk = `${Math.round(mx / rootCell)},${Math.round(my / rootCell)}`;
              if (rootGrid.has(rk)) continue;
              rootGrid.add(rk);
              const nx = -(y1 - y0) / segL, ny = (x1 - x0) / segL;
              const tx = (x1 - x0) / segL, ty = (y1 - y0) / segL;
              const h1 = hash2(si, k, 701);
              const sides = z >= 180 ? [-1, 1] : [h1 > 0.5 ? 1 : -1];
              for (const side of sides) {
                const L = subLenPx * (0.62 + hash2(si, k + side * 3, 733) * 0.58);
                const dx = nx * side * L, dy = ny * side * L;
                const tHit = clipRay(mx, my, dx, dy);
                const effL = L * tHit;
                if (effL < 9) continue;
                const ex = mx + dx * tHit, ey = my + dy * tHit;
                tier3Paths.push([mx, my, ex, ey]);
                pushWall(mx, my, ex, ey);
                // Tier-4 planar cross-lanes branching left & right off the tier-3 avenue (z >= 95x)
                if (z >= 95.0 && effL >= 18) {
                  const nCross = (z >= 240.0 && effL >= 42) ? 2 : 1;
                  for (let ci = 1; ci <= nCross; ci++) {
                    const f = ci / (nCross + 0.55);
                    const cx = mx + dx * tHit * f, cy = my + dy * tHit * f;
                    const cL = Math.min(effL * 0.65, L * 0.52);
                    for (const cSide of [-1, 1]) {
                      const cdx = tx * cSide * cL, cdy = ty * cSide * cL;
                      const ct = clipRay(cx, cy, cdx, cdy);
                      if (cL * ct >= 7) {
                        const cex = cx + cdx * ct, cey = cy + cdy * ct;
                        tier4Paths.push([cx, cy, cex, cey]);
                        pushWall(cx, cy, cex, cey);
                      }
                    }
                  }
                }
              }
            }
          }

          ctx.save();
          ctx.lineCap = "round";
          // 1) Street-Partitioned Urban Parcel Base & Street-Aligned Building Blocks (z >= 135x)!
          //    Quiets the unrelated diagonal WebGL wallpaper along every OSM & subsidiary street corridor and stamps
          //    pitched roof blocks aligned strictly PARALLEL to the real OSM + planar subsidiary street graph!
          // Disabled legacy 2D canvas street-aligned building blocks & subsidiary highway street sprouting over Western Europe/London!
          if (false && z >= 135.0) {
            const blkFade = Math.min(1.0, (z - 135.0) / 140.0);
            const parcelW = Math.min(34, Math.max(10, 10 + Math.log2(z / 135.0) * 11.0));
            // 1a) Soft courtyard/parcel base along OSM walls + tier-3 avenues so buildings sit inside real street-bounded blocks
            ctx.lineWidth = parcelW * 2.1;
            ctx.strokeStyle = `rgba(116, 114, 96, ${(0.56 * blkFade).toFixed(2)})`;
            ctx.beginPath();
            for (let i = 0; i < walls.length; i++) {
              ctx.moveTo(walls[i][0], walls[i][1]); ctx.lineTo(walls[i][2], walls[i][3]);
            }
            ctx.stroke();
            // 1b) Oriented street-frontage building footprints (slate, terracotta, brick, limestone) parallel to every street!
            const roofPal = [
              `rgba(148, 102, 84, ${(0.88 * blkFade).toFixed(2)})`, // terracotta/brick
              `rgba(118, 124, 134, ${(0.88 * blkFade).toFixed(2)})`, // slate
              `rgba(166, 146, 122, ${(0.86 * blkFade).toFixed(2)})`, // limestone/sandstone
              `rgba(134, 110, 96, ${(0.86 * blkFade).toFixed(2)})`,  // warm tile
            ];
            const bDepth = Math.min(11, Math.max(4.5, parcelW * 0.34));
            const bLen = bDepth * 1.45;
            const gap = bDepth * 0.52;
            const maxWalls = Math.min(walls.length, 650);
            for (let i = 0; i < maxWalls; i++) {
              const w = walls[i];
              const dx = w[2] - w[0], dy = w[3] - w[1];
              const segL = Math.hypot(dx, dy);
              if (segL < bLen * 1.1) continue;
              const ang = Math.atan2(dy, dx);
              const nB = Math.min(10, Math.floor(segL / (bLen + 2.5)));
              const ux = dx / segL, uy = dy / segL;
              const nx = -uy, ny = ux;
              for (let bi = 0; bi < nB; bi++) {
                const tf = (bi + 0.5) / nB;
                const bx = w[0] + dx * tf, by = w[1] + dy * tf;
                if (bx < -20 || bx > W + 20 || by < -20 || by > H + 20) continue;
                for (const bSide of [-1, 1]) {
                  const hb = hash2(i, bi * 3 + (bSide > 0 ? 1 : 2), 823);
                  if (hb < 0.14) continue; // courtyard/garden gap
                  const ox = bx + nx * bSide * (gap + bDepth * 0.5);
                  const oy = by + ny * bSide * (gap + bDepth * 0.5);
                  const bw = bLen * (0.72 + (hb * 0.42));
                  const bh = bDepth * (0.75 + ((hb * 13) % 1) * 0.45);
                  ctx.save();
                  ctx.translate(ox, oy);
                  ctx.rotate(ang);
                  ctx.fillStyle = `rgba(30, 28, 26, ${(0.45 * blkFade).toFixed(2)})`;
                  ctx.fillRect(-bw * 0.5 + 1.5, -bh * 0.5 + 1.5, bw, bh);
                  ctx.fillStyle = roofPal[(i + bi + (bSide > 0 ? 1 : 0)) & 3];
                  ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
                  ctx.restore();
                }
              }
            }
          } else if (false && tier3Paths.length) {
            ctx.lineWidth = Math.max(2.6, Math.min(9.5, subLenPx * 0.16));
            ctx.strokeStyle = `rgba(154, 116, 92, ${(0.24 * subFade).toFixed(2)})`;
            ctx.beginPath();
            for (let i = 0; i < tier3Paths.length; i++) {
              ctx.moveTo(tier3Paths[i][0], tier3Paths[i][1]); ctx.lineTo(tier3Paths[i][2], tier3Paths[i][3]);
            }
            ctx.stroke();
          }
          // 2) Tier-4 fine planar residential cross-lanes (disabled)
          if (false && tier4Paths.length) {
            ctx.lineWidth = Math.max(0.65, 0.40 * wScaleO) + 0.7;
            ctx.strokeStyle = `rgba(48, 44, 38, ${(0.34 * subFade).toFixed(2)})`;
            ctx.beginPath();
            for (let i = 0; i < tier4Paths.length; i++) {
              ctx.moveTo(tier4Paths[i][0], tier4Paths[i][1]); ctx.lineTo(tier4Paths[i][2], tier4Paths[i][3]);
            }
            ctx.stroke();
            ctx.lineWidth = Math.max(0.55, 0.40 * wScaleO);
            ctx.strokeStyle = `rgba(${eraRoadRgb[0]},${eraRoadRgb[1]},${eraRoadRgb[2]},${(0.58 * subFade).toFixed(2)})`;
            ctx.stroke();
          }
          // 3) Tier-3 planar collector avenues (disabled)
          if (false && tier3Paths.length) {
            ctx.lineWidth = Math.max(1.2, 0.60 * wScaleO) + 1.0;
            ctx.strokeStyle = `rgba(46, 42, 36, ${(0.48 * subFade).toFixed(2)})`;
            ctx.beginPath();
            for (let i = 0; i < tier3Paths.length; i++) {
              ctx.moveTo(tier3Paths[i][0], tier3Paths[i][1]); ctx.lineTo(tier3Paths[i][2], tier3Paths[i][3]);
            }
            ctx.stroke();
            ctx.lineWidth = Math.max(0.85, 0.56 * wScaleO);
            ctx.strokeStyle = `rgba(${eraRoadRgb[0]},${eraRoadRgb[1]},${eraRoadRgb[2]},${(0.78 * subFade).toFixed(2)})`;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Second: draw the 3-tier OSM arterial skeleton (secondary -> primary -> trunk/motorway so hierarchy is crystal clear!)
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        const sortedGroups = Array.from(byGroup.entries()).sort((a, b) => ((b[0] >> 2) & 3) - ((a[0] >> 2) & 3));
        for (const [key, list] of sortedGroups) {
          const isDecayed = Boolean(key & 2);
          const isTrack = Boolean(key & 1);
          const tier = (key >> 2) & 3;
          const pid = key >> 4;
          const rawRgbO = (pid > 0 && cache.rgbByPid) ? cache.rgbByPid.get(pid) : null;
          const rgb = getStyleRgb(pid, rawRgbO, -1.2, 51.4) || rawRgbO;
          ctx.beginPath();
          for (let i = 0; i < list.length; i++) {
            const p = list[i];
            const [x0, y0] = isGlobeO ? this.projToScreen(...this.latLonToProj(p[1], p[0])) : this.projToScreen(p[0], p[1]);
            let hasPenO = Number.isFinite(x0) && Number.isFinite(y0);
            if (hasPenO) ctx.moveTo(x0, y0);
            let px = x0, py = y0;
            for (let k = 2; k < p.length; k += 2) {
              const [xk, yk] = isGlobeO ? this.projToScreen(...this.latLonToProj(p[k + 1], p[k])) : this.projToScreen(p[k], p[k + 1]);
              if (!Number.isFinite(xk) || !Number.isFinite(yk)) { hasPenO = false; }
              else if (!hasPenO || Math.hypot(xk - px, yk - py) > maxJump) { ctx.moveTo(xk, yk); hasPenO = true; }
              else ctx.lineTo(xk, yk);
              px = xk; py = yk;
            }
          }
          const roadBlendT = roadBlendByTier[tier] ?? 0.85;
          const lw = tierW[tier] * (isDecayed ? 0.65 : 1.0);
          const op = tierOp[tier] * Math.max(baseAlpha, roadBlendT * 0.94) * (isDecayed ? 0.34 : 1.0);
          if (z >= 62 && tier <= 1 && !isDecayed) {
            const ribF = Math.min(1.0, (z - 62) / 130.0);
            ctx.save();
            ctx.lineCap = "butt";
            ctx.setLineDash([lw * 3.6, lw * 2.4, lw * 1.9, lw * 3.2]);
            ctx.lineWidth = lw * 3.6;
            ctx.strokeStyle = `rgba(148, 114, 92, ${(0.28 * ribF).toFixed(2)})`;
            ctx.stroke();
            ctx.setLineDash([lw * 1.15, lw * 0.85, lw * 0.75, lw * 1.45]);
            ctx.lineWidth = lw * 2.2;
            ctx.strokeStyle = `rgba(174, 126, 98, ${(0.44 * ribF).toFixed(2)})`;
            ctx.stroke();
            ctx.restore();
          }
          const osmTech = this.getEraTechProfile((pid > 0 && this.world.polities[pid]) ? this.world.polities[pid].name : "", -1.2, 51.4, curYrH0, false);
          if ((roadBlendT > 0.15 || tier === 0) && !isDecayed) {
            if (tier === 0 && osmTech.isIndustrial) {
              ctx.save();
              ctx.translate(0, 1.2);
              ctx.lineWidth = lw + 2.6;
              ctx.strokeStyle = `rgba(10, 12, 16, ${(0.82 * op).toFixed(2)})`; // Industrial black underside
              ctx.stroke();
              ctx.translate(0, -2.2);
              ctx.lineWidth = lw + 1.8;
              ctx.strokeStyle = `rgba(174, 190, 206, ${(0.78 * op).toFixed(2)})`; // Steel-silver upper rim
              ctx.stroke();
              ctx.restore();
            } else {
              ctx.lineWidth = lw + (tier === 0 ? 2.6 : (roadBlendT > 0.2 ? 1.8 : 1.1));
              ctx.strokeStyle = tier === 0
                ? `rgba(${osmTech.outR}, ${osmTech.outG}, ${osmTech.outB}, ${(0.78 * op).toFixed(2)})`
                : `rgba(34, 34, 34, ${(0.58 * op).toFixed(2)})`;
              ctx.stroke();
            }
          }
          const cr = rgb ? Math.round(rgb[0] * (1 - roadBlendT) + eraRoadRgb[0] * roadBlendT) : eraRoadRgb[0];
          const cg = rgb ? Math.round(rgb[1] * (1 - roadBlendT) + eraRoadRgb[1] * roadBlendT) : eraRoadRgb[1];
          const cb = rgb ? Math.round(rgb[2] * (1 - roadBlendT) + eraRoadRgb[2] * roadBlendT) : eraRoadRgb[2];
          if (isDecayed || isTrack) ctx.setLineDash([4, 4]);
          ctx.lineWidth = lw;
          ctx.strokeStyle = `rgba(${cr},${cg},${cb},${op.toFixed(2)})`;
          ctx.stroke();
          if (isDecayed || isTrack) ctx.setLineDash([]);
          // Electrification subtle cyan-white pulse along tier-0 arteries (1910+)
          if (tier === 0 && osmTech.isElectric && !isDecayed && z < 160) {
            const elecO = (performance.now() * 0.0022) % 1.0;
            ctx.save();
            ctx.setLineDash([4, 22]);
            ctx.lineDashOffset = -elecO * 26;
            ctx.lineWidth = Math.max(0.75, lw * 0.34);
            ctx.strokeStyle = `rgba(186, 242, 255, ${(0.72 * op).toFixed(2)})`;
            ctx.stroke();
            ctx.restore();
          }
        }
        // Third: queue actively constructing OSM roads into 60fps _activeRoadGrowth so they extend smoothly at 60fps during playback!
        for (let gi = 0; gi < growingChains.length && this._activeRoadGrowth.length < 480; gi++) {
          const [p, , tier, pid] = growingChains[gi];
          const nPts = p.length >> 1;
          if (nPts < 2) continue;
          const rawRgbG = (pid > 0 && cache.rgbByPid) ? cache.rgbByPid.get(pid) : null;
          const rgbG = getStyleRgb(pid, rawRgbG, -1.2, 51.4) || rawRgbG || eraRoadRgb;
          const ptsPair = [];
          for (let k = 0; k < nPts; k++) ptsPair.push([p[k * 2], p[k * 2 + 1]]);
          this._activeRoadGrowth.push([ptsPair, rgbG, tierW[tier]]);
        }
      }

      // 0a-2. Stitched Connected Natural Earth 10m Railroads/Highways: SINGLE UNIFIED network from macro (1.0x) -> regional (180x),
      //       so zooming 2x -> 6x -> 10x -> 40x is a continuous topological refinement with ZERO disappearing 8-way overlay!
      // Fade out coarse straight-line macro rail/highway spokes before city-street zoom (z < 65x -> never slash across Paris/London!)
      if (this.modernTransport && z >= 0.4 && z < 65.0 && this.netWeight > 0.05) {
        const curYrM = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
        if (curYrM >= 1845) {
          const polPixM = this.curPolGrid;
          const gGrid = this.world.grid;
          // Chronological modern rail & highway diffusion (radiates historically from Britain/W. Europe/US East -> Global!)
          const getModBuiltYear = (cacheKey, lon, lat) => {
            if (cacheKey === "road_major") {
              // Modern paved highway / motorway boom
              if ((lon >= -10 && lon <= 20 && lat >= 38 && lat <= 59) || (lon >= -125 && lon <= -65 && lat >= 25 && lat <= 49)) return 1925;
              if ((lon >= 125 && lon <= 148 && lat >= 30 && lat <= 45) || (lon >= 110 && lon <= 179 && lat <= -10)) return 1940;
              if (lon >= 20 && lon <= 65 && lat >= 40 && lat <= 62) return 1938;
              return 1955;
            }
            const subLag = cacheKey === "rail_reg" ? 20 : 0;
            // Railways: Britain & NW Europe (1835-1855) -> Central/S. Europe & US East (1850-1865) -> US West/India/Russia (1865-1895) -> Trans-Siberian/China/Africa (1895-1925)
            if (lon >= -8 && lon <= 12 && lat >= 45 && lat <= 58) return 1840 + subLag;
            if (lon >= -85 && lon <= -66 && lat >= 36 && lat <= 46) return 1845 + subLag;
            if (lon >= -10 && lon <= 26 && lat >= 36 && lat <= 60) return 1855 + subLag;
            if (lon >= -125 && lon < -85 && lat >= 25 && lat <= 52) return 1868 + subLag;
            if (lon > 26 && lon <= 52 && lat >= 45 && lat <= 62) return 1865 + subLag; // European Russia
            if (lon >= 68 && lon <= 90 && lat >= 8 && lat <= 32) return 1862 + subLag; // British India
            if (lon >= 128 && lon <= 146 && lat >= 30 && lat <= 44) return 1875 + subLag; // Meiji Japan
            if (lon > 52 && lat >= 45) return 1895 + Math.min(20, (lon - 52) * 0.25) + subLag; // Trans-Siberian
            return 1892 + subLag;
          };
          const drawModLayer = (list, cacheKey, lw, op, withGlow = false, withCasing = false) => {
            if (!list || !list.length) return;
            let projArr = null;
            if (this.projection !== "globe") {
              if (!this._roadProjCache || this._roadProjKey !== this.projection) {
                this._roadProjKey = this.projection;
                this._roadProjCache = new Map();
              }
              projArr = this._roadProjCache.get(cacheKey);
              if (!projArr) {
                projArr = list.map((pts) => {
                  const out = new Float32Array(pts.length * 2);
                  for (let k = 0; k < pts.length; k++) {
                    const [px, py] = this.latLonToProj(pts[k][1], pts[k][0]);
                    out[k * 2] = px; out[k * 2 + 1] = py;
                  }
                  return out;
                });
                this._roadProjCache.set(cacheKey, projArr);
              }
            }
            const byPid = new Map();
            for (let i = 0; i < list.length; i++) {
              const pts = list[i];
              if (!pts || pts.length < 2) continue;
              const mid = pts[pts.length >> 1];
              const yModBuilt = getModBuiltYear(cacheKey, mid[0], mid[1]);
              if (curYrM < yModBuilt) {
                if (curYrM + 10 >= yModBuilt && this._activeRoadGrowth && this._activeRoadGrowth.length < 480) {
                  const gxM = Math.min(this.cols - 1, Math.max(0, Math.round((mid[0] - gGrid.lon0) / (gGrid.lon1 - gGrid.lon0) * (this.cols - 1))));
                  const gyM = Math.min(this.rows - 1, Math.max(0, Math.round((mid[1] - gGrid.lat0) / (gGrid.lat1 - gGrid.lat0) * (this.rows - 1))));
                  const pM = polPixM ? polPixM[gyM * this.cols + gxM] : 0;
                  const rawRM = (pM > 0 && cache.rgbByPid) ? cache.rgbByPid.get(pM) : [218, 214, 204];
                  this._activeRoadGrowth.push([pts, getStyleRgb(pM, rawRM, mid[0], mid[1]) || rawRM, Math.max(1.0, lw)]);
                }
                continue;
              }
              const rp = projArr ? projArr[i] : null;
              const lastIdx = (pts.length - 1) * 2;
              const [x0, y0] = rp ? this.projToScreen(rp[0], rp[1]) : this.projToScreen(...this.latLonToProj(pts[0][1], pts[0][0]));
              const [xL, yL] = rp ? this.projToScreen(rp[lastIdx], rp[lastIdx + 1]) : this.projToScreen(...this.latLonToProj(pts[pts.length - 1][1], pts[pts.length - 1][0]));
              if ((x0 < -40 && xL < -40) || (x0 > W + 40 && xL > W + 40) || (y0 < -40 && yL < -40) || (y0 > H + 40 && yL > H + 40)) continue;
              const gx = Math.min(this.cols - 1, Math.max(0, Math.round((mid[0] - gGrid.lon0) / (gGrid.lon1 - gGrid.lon0) * (this.cols - 1))));
              const gy = Math.min(this.rows - 1, Math.max(0, Math.round((mid[1] - gGrid.lat0) / (gGrid.lat1 - gGrid.lat0) * (this.rows - 1))));
              const pid = polPixM ? polPixM[gy * this.cols + gx] : 0;
              if (pid >= 9000) continue;
              if (!byPid.has(pid)) byPid.set(pid, []);
              byPid.get(pid).push(i);
            }
            const roadBlendM = z <= 28 ? 0.0 : Math.min(0.94, (z - 28) / 68.0);
            const physWScale = z <= 32 ? 1.0 : Math.min(1.85, 1.0 + Math.log2(z / 32.0) * 0.28);
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            for (const [pid, idxs] of byPid.entries()) {
              const rawRgb = (pid > 0 && cache.rgbByPid) ? cache.rgbByPid.get(pid) : null;
              const rgb = getStyleRgb(pid, rawRgb, 15, 48);
              const isHov = this.hoverPolity > 0 && pid === this.hoverPolity;
              const a = isHov ? 0.92 : (this.hoverPolity > 0 ? 0.14 : op * baseAlpha);
              if (a <= 0.02) continue;
              ctx.beginPath();
              for (let s = 0; s < idxs.length; s++) {
                const idx = idxs[s];
                const pts = list[idx];
                const rp = projArr ? projArr[idx] : null;
                let [px, py] = rp ? this.projToScreen(rp[0], rp[1]) : this.projToScreen(...this.latLonToProj(pts[0][1], pts[0][0]));
                let prevInOsm = z >= 16.0 && inOsmBbox(pts[0][0], pts[0][1]);
                let hasPenM = Number.isFinite(px) && Number.isFinite(py);
                if (hasPenM) ctx.moveTo(px, py);
                for (let k = 1; k < pts.length; k++) {
                  const [xk, yk] = rp ? this.projToScreen(rp[k * 2], rp[k * 2 + 1]) : this.projToScreen(...this.latLonToProj(pts[k][1], pts[k][0]));
                  const curInOsm = z >= 16.0 && inOsmBbox(pts[k][0], pts[k][1]);
                  if (!Number.isFinite(xk) || !Number.isFinite(yk)) {
                    hasPenM = false;
                  } else if (!hasPenM || Math.hypot(xk - px, yk - py) > maxJump || curInOsm || prevInOsm) {
                    // Hand off seamlessly to real OSM roads inside OSM coverage bbox (ZERO crude straight-line clash!)
                    ctx.moveTo(xk, yk);
                    hasPenM = true;
                  } else if (k + 1 < pts.length) {
                    // Smooth midpoint quadratic curve (100% continuous across junctions & rivers, zero jagged kinks!)
                    ctx.quadraticCurveTo(px, py, (px + xk) * 0.5, (py + yk) * 0.5);
                  } else {
                    ctx.lineTo(xk, yk);
                  }
                  px = xk; py = yk;
                  prevInOsm = curInOsm;
                }
              }
              const effLw = lw * physWScale;
              const mr = rgb ? Math.round(rgb[0] * (1 - roadBlendM) + 218 * roadBlendM) : 218;
              const mg = rgb ? Math.round(rgb[1] * (1 - roadBlendM) + 214 * roadBlendM) : 214;
              const mb = rgb ? Math.round(rgb[2] * (1 - roadBlendM) + 204 * roadBlendM) : 204;
              const modTech = this.getEraTechProfile((pid > 0 && this.world.polities[pid]) ? this.world.polities[pid].name : "", 15, 48, curYrM, false);
              if (withGlow && roadBlendM < 0.65) {
                ctx.lineWidth = effLw * 3.0;
                ctx.strokeStyle = `rgba(${mr}, ${mg}, ${mb}, ${(0.11 * a * (1 - roadBlendM)).toFixed(2)})`;
                ctx.stroke();
              }
              if (withCasing || roadBlendM > 0.05) {
                if (withGlow && modTech.isIndustrial) {
                  ctx.save();
                  ctx.translate(0, 1.2);
                  ctx.lineWidth = effLw + 2.6;
                  ctx.strokeStyle = `rgba(10, 12, 16, ${(0.82 * a).toFixed(2)})`; // Industrial black coal-smoke underside
                  ctx.stroke();
                  ctx.translate(0, -2.2);
                  ctx.lineWidth = effLw + 1.8;
                  ctx.strokeStyle = `rgba(176, 192, 208, ${(0.78 * a).toFixed(2)})`; // Steel-silver upper rim
                  ctx.stroke();
                  ctx.restore();
                } else {
                  ctx.lineWidth = effLw + (withGlow ? 2.0 : 1.0);
                  ctx.strokeStyle = `rgba(14, 18, 22, ${(0.48 * a).toFixed(2)})`;
                  ctx.stroke();
                }
              }
              ctx.lineWidth = effLw;
              ctx.strokeStyle = `rgba(${mr}, ${mg}, ${mb}, ${a.toFixed(2)})`;
              ctx.stroke();
              if (withGlow && modTech.isElectric) {
                const elecM = (performance.now() * 0.0022) % 1.0;
                ctx.save();
                ctx.setLineDash([4, 20]);
                ctx.lineDashOffset = -elecM * 24;
                ctx.lineWidth = Math.max(0.7, effLw * 0.34);
                ctx.strokeStyle = `rgba(186, 242, 255, ${(0.76 * a).toFixed(2)})`;
                ctx.stroke();
                ctx.restore();
              }
            }
          };
          // Connected 3-tier sleek dendritic hierarchy (single unified graph from 1.0x -> 180x!):
          // Tier 2: Tertiary Local Branches
          if (curYrM >= 1885 && z >= 8.5) {
            const regProg = Math.min(1.0, (curYrM - 1880) / 45.0) * Math.min(1.0, (z - 8.5) / 4.0);
            drawModLayer(this.modernTransport.rail_reg, "rail_reg", Math.max(0.38, Math.min(0.70, 0.40 * zScale)), 0.48 * regProg, false, true);
          }
          // Tier 1: Secondary Regional Arteries (visible from 2.5x so lateral branches NEVER vanish on zoom!)
          if (curYrM >= 1920 && z >= 2.5) {
            const hwyProg = Math.min(1.0, (curYrM - 1915) / 35.0) * Math.min(1.0, (z - 2.5) / 2.5);
            drawModLayer(this.modernTransport.road_major, "road_major", Math.max(0.55, Math.min(1.02, 0.62 * zScale)), 0.62 * hwyProg, false, true);
          }
          // Tier 0: Primary Continental Trunk Corridors (smooth ramp from 1845 -> 1880 with zero 1850 blank-out!)
          const railProg = Math.min(1.0, 0.45 + Math.max(0, curYrM - 1845) / 55.0);
          drawModLayer(this.modernTransport.rail_major, "rail_major", Math.max(1.05, Math.min(1.95, 1.18 * zScale)), 0.84 * railProg, true, true);
        }
      }

      // 0b. Persistent Previously-Established Historical Routes (NEVER disappear when a polity collapses like Akkad 2100 BCE!)
      // Rendered with crisp dark casing + softened establishing lineage color (~0.60x active trunk weight) so they remain
      // unmistakably visible over BOTH desert sand and forest, and re-light at full intensity when a successor polity expands!
      const hasRealPhysNet0 = (curYrH0 >= 1885 && !!this.modernTransport) || (curYrH0 >= -250 && curYrH0 < 1885 && z >= 6.0 && !!this.histRoads);
      const seaRedSet = this._seaOverlandRedundant;
      // Consolidated/mature sea-routes are DROPPED when zoomed out (z < 6x) for a super-clean circum-Mediterranean ring,
      // and appear as faint dashed polity connections when zoomed in (z >= 6x)!
      const seaRedFade = z < 6.0 ? 0.0 : Math.min(1.0, (z - 6.0) / 3.0);
      if (cache.persistentEstablished && cache.persistentEstablished.length && this.netWeight > 0.05 && !(curYrH0 >= 1885 && !!this.modernTransport)) {
        const estByCol = new Map();
        const estSeaRedByCol = new Map();
        for (let i = 0; i < cache.persistentEstablished.length; i++) {
          const item = cache.persistentEstablished[i];
          const e = Array.isArray(item[0]) ? item[0] : item;
          const initPid = Array.isArray(item[0]) ? item[1] : 0;
          const isRedSea = Boolean(e[3] && seaRedSet && seaRedSet.has(e._idx));
          if (isRedSea && seaRedFade <= 0.02) continue;
          const nu = this.world.nodes[e[0]];
          const pNameE = (initPid > 0 && this.world.polities[initPid]) ? this.world.polities[initPid].name : "";
          const baseRgb = (initPid > 0 && isCenters)
            ? this.getLineageColor(initPid, pNameE, nu ? nu.lon : 40, nu ? nu.lat : 34)
            : [212, 184, 128];
          // Soften gently (~20% toward warm slate) while keeping bold solid continuity across land & primary bridges!
          const sr = Math.round(baseRgb[0] * 0.80 + 38);
          const sg = Math.round(baseRgb[1] * 0.80 + 36);
          const sb = Math.round(baseRgb[2] * 0.80 + 34);
          const cKey = `${sr},${sg},${sb}`;
          const targetMap = isRedSea ? estSeaRedByCol : estByCol;
          if (!targetMap.has(cKey)) targetMap.set(cKey, []);
          targetMap.get(cKey).push(e);
        }
        const estFade = hasRealPhysNet0 ? Math.max(0.48, 0.88 - Math.max(0, (z - 6.0) / 8.0) * 0.35) : 0.94;
        const macroW = z <= 1.6 ? 0.56 : (z <= 3.2 ? 0.76 : 0.92);
        const lwE = Math.max(0.95, Math.min(1.85, 1.35 * zScale * macroW));
        for (const [cKey, list] of estByCol.entries()) {
          if (!traceSmoothEdges(list)) continue;
          if (baseCaseA * estFade > 0.08) {
            ctx.lineWidth = lwE + 2.4;
            ctx.strokeStyle = `rgba(6, 10, 16, ${(0.78 * baseCaseA * estFade).toFixed(2)})`;
            ctx.stroke();
          }
          ctx.lineWidth = lwE;
          ctx.strokeStyle = `rgba(${cKey}, ${(0.82 * baseAlpha * estFade).toFixed(2)})`;
          ctx.stroke();
        }
        if (seaRedFade > 0.02) {
          ctx.setLineDash([4, 5]);
          const lwRS = Math.max(0.75, Math.min(1.25, 0.85 * zScale));
          for (const [cKey, list] of estSeaRedByCol.entries()) {
            if (!traceSmoothEdges(list)) continue;
            ctx.lineWidth = lwRS;
            ctx.strokeStyle = `rgba(${cKey}, ${(0.34 * baseAlpha * estFade * seaRedFade).toFixed(2)})`;
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
      }
      if (!hasRealPhysNet0 && z <= 6.0 && cache.persistentBase && cache.persistentBase.length && this.netWeight > 0.05 && traceSmoothEdges(cache.persistentBase)) {
        const pbFade = z <= 4.5 ? 1.0 : Math.max(0.0, 1.0 - (z - 4.5) / 3.5);
        const lwP = Math.max(0.75, Math.min(1.35, 0.85 * zScale));
        if (baseCaseA * pbFade > 0.08) {
          ctx.lineWidth = lwP + 1.2;
          ctx.strokeStyle = `rgba(6, 10, 16, ${(0.42 * baseCaseA * pbFade).toFixed(2)})`;
          ctx.stroke();
        }
        ctx.lineWidth = lwP;
        ctx.strokeStyle = `rgba(232, 218, 188, ${(0.52 * baseAlpha * pbFade).toFixed(2)})`;
        ctx.stroke();
      }

      const curYrNet = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
      const hasRealPhysNet = (curYrNet >= 1845 && !!this.modernTransport) || (curYrNet >= -250 && curYrNet < 1845 && z >= 6.0 && !!this.histRoads);
      for (let ni = 0; ni < cache.networks.length; ni++) {
        const net = cache.networks[ni];
        const isHov = this.hoverPolity > 0 && net.pid === this.hoverPolity;
        const dimOther = this.hoverPolity > 0 && !isHov;
        // Suppress 8-way macro spokes ONLY where real roads are actually active at this zoom & era!
        const capN0 = net.cap || net.capNode || (net.cities && net.cities[0]);
        const capLon = capN0 ? capN0.lon : 15, capLat = capN0 ? capN0.lat : 42;
        const inDarmcBox = z >= 6.0 && curYrNet >= -250 && curYrNet < 1845 && capLon >= -11 && capLon <= 41 && capLat >= 29 && capLat <= 56;
        const inAlThBox = z >= 6.0 && curYrNet >= 640 && curYrNet < 1845 && capLon >= -11 && capLon <= 74 && capLat >= 15 && capLat <= 45;
        const netInRoadBox = (curYrNet >= 1845) || inDarmcBox || inAlThBox;
        // Smooth 1845 -> 1885 cross-fade into modernTransport (fixes the 1850 CE blank-out gap!)
        const modFadeOut = (curYrNet >= 1845 && !!this.modernTransport)
          ? Math.max(0.0, 1.0 - (curYrNet - 1845) / 40.0)
          : 1.0;
        const spokeFade = modFadeOut <= 0.01
          ? 0.0
          : ((hasRealPhysNet && netInRoadBox)
            ? Math.max(0.48, 0.88 - Math.max(0, (z - 2.0) / 7.0) * 0.40) * modFadeOut
            : (z <= 12.0 ? 0.88 : 0.76) * modFadeOut);
        const macroFade = spokeFade;
        if (macroFade <= 0.02) continue;
        const alphaMul = (isHov ? 1.0 : (dimOther ? Math.min(0.24, baseAlpha * 0.35) : baseAlpha)) * macroFade;
        const caseMul = (isHov ? 0.88 : (dimOther ? 0.15 : baseCaseA)) * macroFade;
        const wBoost = isHov ? 1.28 : 1.0;
        if (alphaMul <= 0.02) continue;

        const [r0, g0, b0] = getStyleRgb(net.pid, net.rgb, capLon, capLat) || net.rgb;
        const braidRgb = isCenters ? this.getBraidSubstrate(net.name || "", curYrNet, capLon, capLat) : null;
        const roadMix = usePixNet ? Math.min(0.68, (z - 14) / 85.0) : 0.0;
        const r = Math.round(r0 * (1 - roadMix) + 212 * roadMix);
        const g = Math.round(g0 * (1 - roadMix) + 198 * roadMix);
        const b = Math.round(b0 * (1 - roadMix) + 168 * roadMix);
        const hiR = Math.min(255, Math.round(r * 0.68 + 82));
        const hiG = Math.min(255, Math.round(g * 0.68 + 82));
        const hiB = Math.min(255, Math.round(b * 0.68 + 82));

        // Organic, tiered dendritic valley sub-branches (visible up to 24x regional scale for rich internal Greek/Italian/Ionian networks!)
        if (net.subBranches && net.subBranches.length && z >= 2.2 && z < 24.0) {
          const finePaths = [], medPaths = [];
          for (let i = 0; i < net.subBranches.length; i++) {
            const [wHub, , pts] = net.subBranches[i];
            if (z < 3.0 && wHub < 1.15) continue;
            const p0 = this.gridToScreen(pts[0][0], pts[0][1]);
            const pL = this.gridToScreen(pts[pts.length - 1][0], pts[pts.length - 1][1]);
            if ((p0[0] < -50 && pL[0] < -50) || (p0[0] > W + 50 && pL[0] > W + 50) || (p0[1] < -50 && pL[1] < -50) || (p0[1] > H + 50 && pL[1] > H + 50)) continue;
            if (wHub >= 1.15) medPaths.push(pts);
            else finePaths.push(pts);
          }
          const drawSubBatch = (list, lw, op) => {
            if (!list.length) return;
            ctx.beginPath();
            for (let i = 0; i < list.length; i++) {
              const pts = list[i];
              const s0 = this.gridToScreen(pts[0][0], pts[0][1]);
              let hasPenV = Number.isFinite(s0[0]) && Number.isFinite(s0[1]);
              if (hasPenV) ctx.moveTo(s0[0], s0[1]);
              let prev = s0;
              for (let k = 1; k < pts.length; k++) {
                const sk = this.gridToScreen(pts[k][0], pts[k][1]);
                if (!Number.isFinite(sk[0]) || !Number.isFinite(sk[1])) { hasPenV = false; }
                else if (!hasPenV || Math.hypot(sk[0] - prev[0], sk[1] - prev[1]) > maxJump) { ctx.moveTo(sk[0], sk[1]); hasPenV = true; }
                else if (k < pts.length - 1) {
                  const sn = this.gridToScreen(pts[k + 1][0], pts[k + 1][1]);
                  if (Number.isFinite(sn[0]) && Number.isFinite(sn[1]) && Math.hypot(sn[0] - sk[0], sn[1] - sk[1]) <= maxJump) {
                    ctx.quadraticCurveTo(sk[0], sk[1], (sk[0] + sn[0]) * 0.5, (sk[1] + sn[1]) * 0.5);
                  } else ctx.lineTo(sk[0], sk[1]);
                } else ctx.lineTo(sk[0], sk[1]);
                prev = sk;
              }
            }
            ctx.lineWidth = lw;
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(op * alphaMul * 0.78).toFixed(2)})`;
            ctx.stroke();
          };
          drawSubBatch(finePaths, Math.max(0.55, Math.min(1.15, 0.62 * zScale * wBoost)), 0.56);
          drawSubBatch(medPaths, Math.max(0.85, Math.min(1.75, 0.95 * zScale * wBoost)), 0.72);
        }

        // 1. Real Dated Historical Satellite Town Dots ONLY (removed straight radial hub-and-spoke lines!)
        if (net.satSpurs.length && z >= 3.2) {
          const tipR = Math.max(1.0, Math.min(2.2, (0.9 + z * 0.05) * wBoost));
          ctx.fillStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.78 * alphaMul).toFixed(2)})`;
          ctx.beginPath();
          for (let i = 0; i < net.satSpurs.length; i++) {
            const sp = net.satSpurs[i];
            const [x1, y1] = this.gridToScreen(sp[2], sp[3]);
            if (x1 < -20 || x1 > W + 20 || y1 < -20 || y1 > H + 20) continue;
            ctx.moveTo(x1 + tipR, y1);
            ctx.arc(x1, y1, tipR, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        // 2. Established Maritime Polity Links:
        //    - Primary island/overseas bridges (no overland path): SOLID, STRONG polity trunks!
        //    - Redundant sea-routes (once overland roads connect the same endpoints): subtle dashed lines that fade out by z=8x!
        if (net.seaEdges.length) {
          const seaPrimary = [], seaRedundant = [];
          for (let i = 0; i < net.seaEdges.length; i++) {
            const se = net.seaEdges[i];
            if (seaRedSet && seaRedSet.has(se._idx)) seaRedundant.push(se);
            else seaPrimary.push(se);
          }
          if (seaPrimary.length && traceSmoothEdges(seaPrimary)) {
            const mW = z <= 1.6 ? 0.56 : (z <= 3.2 ? 0.76 : 0.92);
            const lwSea = Math.max(1.15, Math.min(2.60, 1.85 * zScale * wBoost * mW));
            if (caseMul > 0.08) {
              ctx.lineWidth = lwSea + 2.8;
              ctx.strokeStyle = `rgba(6, 10, 16, ${(0.88 * caseMul).toFixed(2)})`;
              ctx.stroke();
            }
            ctx.lineWidth = lwSea;
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.95 * alphaMul).toFixed(2)})`;
            ctx.stroke();
            if (braidRgb && roadMix < 0.45) {
              const strS = braidRgb[3] ?? 0.65;
              const secWS = Math.max(1.15, lwSea * (0.34 + 0.30 * strS));
              const offS = (lwSea + secWS) * 0.44;
              ctx.save();
              ctx.translate(offS, offS);
              ctx.lineWidth = secWS;
              ctx.strokeStyle = `rgba(${braidRgb[0]}, ${braidRgb[1]}, ${braidRgb[2]}, ${(0.90 * alphaMul).toFixed(2)})`;
              ctx.stroke();
              ctx.restore();
            }
          }
          if (seaRedundant.length && seaRedFade > 0.02 && traceSmoothEdges(seaRedundant)) {
            ctx.setLineDash([4, 5]);
            ctx.lineWidth = Math.max(0.85, Math.min(1.35, 0.92 * zScale * wBoost));
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.40 * alphaMul * seaRedFade).toFixed(2)})`;
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        // 3. Center-Weighted Dendritic Trade-Gravity Network (thickest & most vivid near center, tapering & softening distally!)
        if (net.treeEdges.length) {
          const minorList = [], branchList = [], trunkList = [];
          const isSmallState = net.nCities <= 8;
          for (let i = 0; i < net.treeEdges.length; i++) {
            const te = net.treeEdges[i];
            const nu = this.world.nodes[te.e[0]], nv = this.world.nodes[te.e[1]];
            let proxBoost = 1.0;
            if (capN0 && nu && nv) {
              const mx = (nu.lon + nv.lon) * 0.5, my = (nu.lat + nv.lat) * 0.5;
              const dCore = Math.hypot((mx - capLon) * 0.75, my - capLat);
              proxBoost = Math.exp(-dCore / 26.0); // Smooth gradual empire-wide taper (no abrupt Rome-blob vs hair-thin dropoff!)
            }
            const effFlow = te.flow * (0.62 + 0.78 * proxBoost);
            // Floor established major historic cores (Athens, Sparta, Ephesus, Pergamon, Rome, Alexandria, Antioch, Carthage, Babylon)
            // at branchList so they dim gracefully when imperial gravity shifts elsewhere rather than turning hair-thin!
            const isHistCore = (nu && /^(athenae|sparta|ephesus|pergamum|rome|alexandria|antioch|carthage|babylon|corinth|syracusae|byzantion|constantinople)$/i.test(nu.name || ""))
                            || (nv && /^(athenae|sparta|ephesus|pergamum|rome|alexandria|antioch|carthage|babylon|corinth|syracusae|byzantion|constantinople)$/i.test(nv.name || ""));
            if (effFlow >= 20 || (isSmallState && effFlow >= 5.5) || proxBoost > 0.78) trunkList.push(te.e);
            else if (effFlow >= 7.5 || proxBoost > 0.42 || isSmallState || isHistCore) branchList.push(te.e);
            else minorList.push(te.e);
          }
          const domScale = Math.max(0.78, Math.min(1.38, 0.78 + Math.log1p(net.nCities) * 0.14));
          // Multi-dimensional civilizational encoding:
          // - Thickness: population/wealth (Western Europe deliberately thinner 500-1350 CE while Islamic Golden Age & Byzantium shine!)
          // - Brightness/core glow: literacy & scientific potency
          // - Outline/drop-shadow color: military & industrial technology (Bronze -> Iron -> Steppe Stirrup -> Gunpowder -> Industrial Steel/Smoke -> Electrification!)
          const techProf = this.getEraTechProfile(net.name || "", capLon, capLat, curYrNet, net.isSteppe);
          const effDom = domScale * techProf.wealthMul;
          const drawTier = (list, lw, op, hasCore) => {
            if (!list.length || !traceSmoothEdges(list)) return;
            if (roadMix > 0.12) {
              ctx.lineWidth = lw + (hasCore ? 3.8 : 2.6);
              ctx.strokeStyle = `rgba(154, 146, 112, ${(0.20 * roadMix * alphaMul).toFixed(2)})`;
              ctx.stroke();
            }
            if (caseMul > 0.08) {
              // Consistent Military & Industrial tech outline visible at BOTH macro & zoomed-in scales!
              if (techProf.isIndustrial && hasCore) {
                ctx.save();
                ctx.translate(0, 1.4);
                ctx.lineWidth = lw + 3.0;
                ctx.strokeStyle = `rgba(10, 12, 16, ${(0.90 * caseMul).toFixed(2)})`; // Black coal-smoke underside
                ctx.stroke();
                ctx.translate(0, -2.6);
                ctx.lineWidth = lw + 2.0;
                ctx.strokeStyle = `rgba(176, 192, 210, ${(0.84 * caseMul).toFixed(2)})`; // Steel-silver upper rim
                ctx.stroke();
                ctx.restore();
              } else {
                ctx.lineWidth = lw + (hasCore ? 3.0 : 1.7);
                ctx.strokeStyle = `rgba(${techProf.outR}, ${techProf.outG}, ${techProf.outB}, ${((hasCore ? 0.90 : 0.68) * caseMul).toFixed(2)})`;
                ctx.stroke();
              }
            }
            const litR = Math.min(255, Math.round(r * techProf.brightMul));
            const litG = Math.min(255, Math.round(g * techProf.brightMul));
            const litB = Math.min(255, Math.round(b * techProf.brightMul));
            ctx.lineWidth = lw;
            ctx.strokeStyle = `rgba(${litR}, ${litG}, ${litB}, ${(op * alphaMul * techProf.opMul).toFixed(2)})`;
            ctx.stroke();
            // Parallel banded dual-influence strand (solid parallel band alongside dominant trunk; thickness = relative influence!)
            if (braidRgb && roadMix < 0.45 && op >= 0.70) {
              const str = braidRgb[3] ?? 0.65;
              const secW = Math.max(0.85, lw * (0.28 + 0.34 * str));
              const off = (lw + secW) * 0.44;
              ctx.save();
              ctx.translate(off, off);
              ctx.setLineDash([]);
              ctx.lineWidth = secW;
              ctx.strokeStyle = `rgba(${braidRgb[0]}, ${braidRgb[1]}, ${braidRgb[2]}, ${(op * 0.84 * alphaMul * (1 - roadMix)).toFixed(2)})`;
              ctx.stroke();
              ctx.restore();
            } else if (hasCore && alphaMul > 0.45 && roadMix < 0.45) {
              // Literacy & Science inner luminance core (+ subtle electric cyan flicker in Electrification era 1905+!)
              if (techProf.isElectric) {
                const elecP = (performance.now() * 0.0022) % 1.0;
                ctx.save();
                ctx.setLineDash([5, 19]);
                ctx.lineDashOffset = -elecP * 24;
                ctx.lineWidth = Math.max(0.85, lw * 0.32);
                ctx.strokeStyle = `rgba(186, 242, 255, ${(0.82 * alphaMul * (1 - roadMix)).toFixed(2)})`;
                ctx.stroke();
                ctx.restore();
              } else if (techProf.sciGlow > 0.35) {
                ctx.lineWidth = Math.max(0.8, lw * 0.30);
                ctx.strokeStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(techProf.sciGlow * alphaMul * (1 - roadMix)).toFixed(2)})`;
                ctx.stroke();
              }
            }
          };
          // Balanced, continuous dendritic hierarchy: sleek primary trunks -> clear regional branches -> crisp feeders!
          const mW = z <= 1.6 ? 0.56 : (z <= 3.2 ? 0.78 : 0.92);
          drawTier(minorList, Math.max(0.60, Math.min(1.25, 0.78 * zScale * wBoost * mW)), 0.66, false);
          drawTier(branchList, Math.max(0.95, Math.min(1.90, 1.24 * zScale * wBoost * mW * Math.min(1.06, effDom))), 0.84, false);
          drawTier(trunkList, Math.max(1.30, Math.min(2.60, 1.72 * zScale * wBoost * mW * Math.min(1.20, effDom))), 0.95, true);

          // Disabled legacy 2D canvas roadside market-town & ribbon-urbanisation fillRect blocks along highways!
          if (false && z >= 26 && !isMovingNet && !net.isSteppe && (trunkList.length || branchList.length)) {
            const tStep = z >= 120 ? 3 : 2;
            const eraDens = curYrNet >= 1900 ? 0.72 : (curYrNet >= 1700 ? 0.56 : (curYrNet >= 1000 ? 0.42 : 0.34));
            const rShad = [], rRoofA = [], rRoofB = [];
            const stampCorridorTowns = (eList, isTrunk) => {
              for (let i = 0; i < eList.length; i++) {
                const e = eList[i];
                const nu = this.world.nodes[e[0]], nv = this.world.nodes[e[1]];
                if (!nu || !nv) continue;
                const [ux, uy] = this.gridToScreen(nu.gx, nu.gy);
                const [vx, vy] = this.gridToScreen(nv.gx, nv.gy);
                if ((ux < -60 && vx < -60) || (ux > W + 60 && vx > W + 60) || (uy < -60 && vy < -60) || (uy > H + 60 && vy > H + 60)) continue;
                const eSeed = ((Math.min(e[0], e[1]) * 131 + Math.max(e[0], e[1]) * 37) & 65535);
                const poly = e[5];
                const pts = (poly && poly.length >= 2)
                  ? poly.map((p) => this.gridToScreen(p[0], p[1]))
                  : [[ux, uy], [vx, vy]];
                for (let k = 1; k < pts.length; k++) {
                  const p0 = pts[k - 1], p1 = pts[k];
                  const segL = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
                  if (segL < 12 || segL > maxJump) continue;
                  const nx = -(p1[1] - p0[1]) / segL, ny = (p1[0] - p0[0]) / segL;
                  const tx = (p1[0] - p0[0]) / segL, ty = (p1[1] - p0[1]) / segL;
                  const nStops = Math.min(7, Math.max(1, Math.floor(segL / (isTrunk ? 20 : 28))));
                  for (let st = 0; st < nStops; st++) {
                    const hC = hash2(eSeed + k * 19, st * 31, 613);
                    if (hC > eraDens) continue;
                    const tf = (st + 0.25 + hC * 0.5) / nStops;
                    const bx = p0[0] + (p1[0] - p0[0]) * tf;
                    const by = p0[1] + (p1[1] - p0[1]) * tf;
                    if (bx < -12 || bx > W + 12 || by < -12 || by > H + 12 || inLoadedCore(bx, by)) continue;
                    const isTown = isTrunk && hC < eraDens * 0.26;
                    const nB = isTown ? (4 + ((hC * 41) | 0) % 5) : (1 + ((hC * 17) | 0) % 3);
                    const spread = isTown ? (tStep * 3.8) : (tStep * 2.0);
                    for (let bi = 0; bi < nB; bi++) {
                      const h1 = hash2(eSeed + bi * 17, k * 23 + st * 7, 389);
                      const h2 = hash2(eSeed + st * 29, bi * 37 + k, 751);
                      const side = h1 > 0.5 ? 1 : -1;
                      const offN = side * (tStep * 1.15 + h2 * spread);
                      const offT = (h1 - 0.5) * spread * 1.7;
                      const rx = Math.round((bx + nx * offN + tx * offT) / tStep) * tStep;
                      const ry = Math.round((by + ny * offN + ty * offT) / tStep) * tStep;
                      rShad.push(rx + tStep, ry + tStep);
                      if (h2 > 0.50) rRoofA.push(rx, ry);
                      else rRoofB.push(rx, ry);
                    }
                  }
                }
              }
            };
            stampCorridorTowns(trunkList, true);
            stampCorridorTowns(branchList, false);
            if (rShad.length) {
              // Authentic regional roof palette derived from polity capital location
              const capN = net.cap || net.capNode || (net.cities && net.cities[0]);
              const cLat = capN ? capN.lat : 45, cLon = capN ? capN.lon : 10;
              let colA = "rgba(164, 112, 88, 0.88)", colB = "rgba(186, 166, 138, 0.88)";
              if (cLon >= 98 && cLat < 45) { colA = "rgba(108, 114, 126, 0.88)"; colB = "rgba(134, 138, 146, 0.86)"; }
              else if (cLat < 38 && cLon >= -12 && cLon <= 68) { colA = "rgba(196, 166, 122, 0.88)"; colB = "rgba(178, 144, 102, 0.86)"; }
              else if (cLat < 44.5 && cLon >= -10 && cLon <= 42) { colA = "rgba(188, 96, 66, 0.88)"; colB = "rgba(204, 152, 108, 0.86)"; }
              else if (curYrNet >= 1910) { colA = "rgba(154, 148, 142, 0.88)"; colB = "rgba(176, 154, 138, 0.86)"; }
              ctx.fillStyle = "rgba(28, 34, 24, 0.44)";
              for (let i = 0; i < rShad.length; i += 2) ctx.fillRect(rShad[i], rShad[i + 1], tStep, tStep);
              ctx.fillStyle = colA;
              for (let i = 0; i < rRoofA.length; i += 2) ctx.fillRect(rRoofA[i], rRoofA[i + 1], tStep, tStep);
              ctx.fillStyle = colB;
              for (let i = 0; i < rRoofB.length; i += 2) ctx.fillRect(rRoofB[i], rRoofB[i + 1], tStep, tStep);
            }
          }

          // Legacy loud yellow dashed Steppe Coalition loops disabled (cluttered the steppe over existing polities!)
          if (false && net.isSteppe && z >= 0.7 && z < 12.0) {
            const pRad = Math.max(5.5, Math.min(20, 4.8 + z * 2.8));
            const hubs = (net.cities || []).slice(0, 10);
            // Sweeping dark-cased curved transhumance arcs linking mobile pasture basins
            if (hubs.length >= 2) {
              ctx.beginPath();
              for (let hi = 0; hi < hubs.length - 1; hi++) {
                const [x0, y0] = this.gridToScreen(hubs[hi].gx, hubs[hi].gy);
                const [x1, y1] = this.gridToScreen(hubs[hi + 1].gx, hubs[hi + 1].gy);
                const d = Math.hypot(x1 - x0, y1 - y0);
                if (d > maxJump * 2.2 || d < 4) continue;
                const mx = (x0 + x1) * 0.5 - (y1 - y0) * 0.20;
                const my = (y0 + y1) * 0.5 + (x1 - x0) * 0.20;
                ctx.moveTo(x0, y0);
                ctx.quadraticCurveTo(mx, my, x1, y1);
              }
              ctx.setLineDash([10, 5]);
              ctx.lineWidth = Math.max(2.6, 2.8 * zScale);
              ctx.strokeStyle = `rgba(8, 12, 20, ${(0.72 * alphaMul).toFixed(2)})`;
              ctx.stroke();
              ctx.lineWidth = Math.max(1.3, 1.55 * zScale);
              ctx.strokeStyle = `rgba(254, 240, 138, ${(0.92 * alphaMul).toFixed(2)})`;
              ctx.stroke();
            }
            // Crisp dark-rimmed open yurt-camp rings + ivory/gold diamond ordo markers (no muddy copper discs!)
            ctx.setLineDash([]);
            for (let hi = 0; hi < Math.min(7, hubs.length); hi++) {
              const hc = hubs[hi];
              const [hx, hy] = this.gridToScreen(hc.gx, hc.gy);
              if (hx < -35 || hx > W + 35 || hy < -35 || hy > H + 35) continue;
              // Outer dark-cased dashed seasonal pasture ring
              ctx.setLineDash([4, 4]);
              ctx.lineWidth = Math.max(2.2, 2.3 * zScale);
              ctx.strokeStyle = `rgba(8, 12, 20, ${(0.65 * alphaMul).toFixed(2)})`;
              ctx.beginPath(); ctx.arc(hx, hy, pRad, 0, Math.PI * 2); ctx.stroke();
              ctx.lineWidth = Math.max(1.1, 1.25 * zScale);
              ctx.strokeStyle = `rgba(254, 240, 138, ${(0.88 * alphaMul).toFixed(2)})`;
              ctx.stroke();
              // Center open ordo tent diamond (dark navy interior + bright gold-ivory rim)
              ctx.setLineDash([]);
              const dr = Math.max(3.2, Math.min(5.5, 2.8 + z * 0.35));
              ctx.fillStyle = "rgba(10, 16, 28, 0.90)";
              ctx.beginPath(); ctx.moveTo(hx, hy - dr); ctx.lineTo(hx + dr, hy); ctx.lineTo(hx, hy + dr); ctx.lineTo(hx - dr, hy); ctx.closePath(); ctx.fill();
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = "#fef08a";
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }
        }

        // Subtle capital jewel marker (compact so it never obscures the network veins!)
        if (z >= 2.2 && z < 7.5 && (net.nCities >= 3 || net.capUrb >= 50)) {
          const [cx, cy] = this.gridToScreen(net.cap.gx, net.cap.gy);
          if (cx >= -20 && cx <= W + 20 && cy >= -20 && cy <= H + 20) {
            const cr = Math.max(2.0, Math.min(3.8, 1.8 + Math.log1p(net.nCities) * 0.42));
            ctx.fillStyle = "rgba(6, 10, 16, 0.78)";
            ctx.beginPath(); ctx.arc(cx, cy, cr + 1.0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fff9eb";
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.9, cr * 0.40), 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // 4. Data-driven Cross-Border Historical Corridors — smoothly fade out by z=8x as real DARMC roads & sweeping maritime arcs take over!
      if (!(curYrNet >= 1885 && !!this.modernTransport) && z < 8.0 && cache.crossBorder && cache.crossBorder.length) {
        const cbZoomFade = z <= 5.5 ? 1.0 : Math.max(0.0, 1.0 - (z - 5.5) / 2.5);
        for (let i = 0; i < cache.crossBorder.length; i++) {
          const [e, pu, pv, grav] = cache.crossBorder[i];
          const nu = this.world.nodes[e[0]], nv = this.world.nodes[e[1]];
          if (!nu || !nv) continue;
          const [ux, uy] = this.gridToScreen(nu.gx, nu.gy);
          const [vx, vy] = this.gridToScreen(nv.gx, nv.gy);
          if (!Number.isFinite(ux) || !Number.isFinite(uy) || !Number.isFinite(vx) || !Number.isFinite(vy)) continue;
          if ((ux < -90 && vx < -90) || (ux > W + 90 && vx > W + 90) || (uy < -90 && vy < -90) || (uy > H + 90 && vy > H + 90)) continue;
          if (Math.hypot(vx - ux, vy - uy) > maxJump || Math.hypot(vx - ux, vy - uy) < 1.0) continue;
          const isHovEdge = this.hoverPolity > 0 && (pu === this.hoverPolity || pv === this.hoverPolity);
          const aMul = (isHovEdge ? 1.0 : (this.hoverPolity > 0 ? Math.min(0.22, baseAlpha * 0.32) : baseAlpha)) * cbZoomFade;
          if (aMul <= 0.02) continue;
          const rawA = cache.rgbByPid.get(pu) || [220, 180, 120];
          const rawB = cache.rgbByPid.get(pv) || [220, 180, 120];
          const rgbA = getStyleRgb(pu, rawA, nu.lon, nu.lat) || rawA;
          const rgbB = getStyleRgb(pv, rawB, nv.lon, nv.lat) || rawB;
          const isRedCb = Boolean(e[3] && seaRedSet && seaRedSet.has(e._idx));
          if (isRedCb && seaRedFade <= 0.02) continue;
          const mWC = z <= 1.6 ? 0.56 : (z <= 3.2 ? 0.76 : 0.92);
          const lwC = isRedCb
            ? Math.max(0.70, Math.min(1.15, 0.80 * zScale * mWC))
            : Math.max(1.05, Math.min(2.55, (1.40 + Math.min(1.1, Math.pow(Math.max(1, grav), 0.30) * 0.40)) * zScale * mWC));
          if (traceSmoothEdges([e])) {
            if (isRedCb) {
              ctx.setLineDash([4, 5]);
              const grad = ctx.createLinearGradient(ux, uy, vx, vy);
              grad.addColorStop(0.0, `rgba(${rgbA[0]}, ${rgbA[1]}, ${rgbA[2]}, ${(0.40 * aMul * seaRedFade).toFixed(2)})`);
              grad.addColorStop(1.0, `rgba(${rgbB[0]}, ${rgbB[1]}, ${rgbB[2]}, ${(0.40 * aMul * seaRedFade).toFixed(2)})`);
              ctx.lineWidth = lwC;
              ctx.strokeStyle = grad;
              ctx.stroke();
              ctx.setLineDash([]);
            } else {
              if (baseCaseA > 0.08) {
                ctx.lineWidth = lwC + 2.4;
                ctx.strokeStyle = `rgba(6, 10, 16, ${(0.80 * baseCaseA).toFixed(2)})`;
                ctx.stroke();
              }
              const grad = ctx.createLinearGradient(ux, uy, vx, vy);
              grad.addColorStop(0.0, `rgba(${rgbA[0]}, ${rgbA[1]}, ${rgbA[2]}, ${(0.94 * aMul).toFixed(2)})`);
              grad.addColorStop(1.0, `rgba(${rgbB[0]}, ${rgbB[1]}, ${rgbB[2]}, ${(0.94 * aMul).toFixed(2)})`);
              ctx.lineWidth = lwC;
              ctx.strokeStyle = grad;
              ctx.stroke();
            }
          }
        }
      }

      // 4b. Aegean Island Polis & Sweeping Maritime Corridors (visible from regional z >= 4.5x so 1x-4x macro stays ultra-clean!)
      if (z >= 4.5 && curYrNet >= -800 && this.netWeight > 0.05) {
        const nodeFade = Math.min(1.0, (z - 4.5) / 2.0) * Math.max(0.0, Math.min(1.0, this.netWeight * 1.2));
        const linkFade = z < 5.0 ? 0.0 : Math.min(1.0, (z - 5.0) / 3.0) * nodeFade;
        if (nodeFade > 0.04) {
          const aegIsles = [
            [38.46, 23.60, "Chalcis", -800],   // 0 Euboea
            [37.75, 23.43, "Aegina", -750],    // 1 Saronic Gulf
            [37.40, 25.27, "Delos", -750],     // 2 Cyclades hub
            [37.10, 25.38, "Naxos", -750],     // 3 Cyclades
            [37.08, 25.15, "Paros", -750],     // 4 Cyclades
            [36.40, 25.43, "Thera", -750],     // 5 S. Cyclades
            [39.10, 26.55, "Mytilene", -750],  // 6 Lesbos
            [38.37, 26.13, "Chios", -750],     // 7 Chios
            [37.69, 26.94, "Samos", -750],     // 8 Samos
            [36.89, 27.29, "Kos", -700],       // 9 Dodecanese
            [36.44, 28.22, "Rhodes", -750],    // 10 Rhodes
          ];
          // Sweeping curved primary & secondary maritime corridors: [lat0, lon0, lat1, lon1, bend, tier(0=primary,1=sec), fy]
          const sweepArcs = [
            [39.90, 20.10, 40.47, 17.23, -0.18, 0, -700], // Phoenice (Epirus) -> Tarentum (Strait of Otranto -> Magna Graecia!)
            [38.25, 21.73, 38.20, 16.25,  0.16, 0, -730], // Achaea (Patras/Corinth) -> Locri / Croton (Ionian Sea Magna Graecia arc!)
            [38.20, 16.25, 37.07, 15.29,  0.08, 0, -730], // Locri -> Syracuse (Sicily Greek spine!)
            [41.32, 19.45, 41.35, 16.05, -0.14, 1, -620], // Epidamnos -> Apulia/Salapia (Adriatic Greek arc)
            [39.36, 22.95, 39.96, 26.24,  0.14, 0, -750], // Demetrias -> Troy (Northern Aegean)
            [39.36, 22.95, 39.10, 26.55,  0.12, 1, -750], // Demetrias -> Mytilene (Lesbos)
            [38.46, 23.60, 38.37, 26.13,  0.10, 0, -750], // Chalcis (Euboea) -> Chios
            [37.98, 23.72, 37.40, 25.27,  0.08, 0, -750], // Athens -> Delos (Delian League Core)
            [37.40, 25.27, 37.69, 26.94, -0.06, 0, -750], // Delos -> Samos -> Ephesus
            [37.69, 26.94, 37.94, 27.34,  0.04, 0, -750], // Samos -> Ephesus
            [39.10, 26.55, 38.37, 26.13, -0.08, 0, -750], // Lesbos -> Chios (Ionian coastal spine)
            [38.37, 26.13, 37.69, 26.94, -0.08, 0, -750], // Chios -> Samos
            [37.69, 26.94, 36.89, 27.29, -0.06, 0, -700], // Samos -> Kos
            [36.89, 27.29, 36.44, 28.22, -0.06, 0, -700], // Kos -> Rhodes
            [37.40, 25.27, 37.10, 25.38,  0.05, 1, -750], // Delos -> Naxos
            [37.10, 25.38, 36.40, 25.43,  0.06, 1, -750], // Naxos -> Thera
            [36.40, 25.43, 36.44, 28.22,  0.10, 1, -750], // Thera -> Rhodes (Southern Cycladic arc)
            [37.07, 22.43, 36.40, 25.43,  0.12, 1, -750], // Sparta -> Thera
          ];
          // Dynamically sample the ruling Aegean polity's lineage color (Classical Greek -> Roman -> Byzantine -> Ottoman -> Modern Greece!)
          const gAeg = this.world.grid;
          let ar = 148, ag = 170, ab = 184;
          if (curYrNet > -146 && this.curPolGrid && gAeg) {
            const gxA = Math.min(this.cols - 1, Math.max(0, Math.round((23.72 - gAeg.lon0) / (gAeg.lon1 - gAeg.lon0) * (this.cols - 1))));
            const gyA = Math.min(this.rows - 1, Math.max(0, Math.round((37.98 - gAeg.lat0) / (gAeg.lat1 - gAeg.lat0) * (this.rows - 1))));
            const pidA = this.samplePolitySnap(this.curPolGrid, gxA, gyA);
            if (pidA > 0) {
              const pNameA = this.world.polities[pidA]?.name || "";
              const linA = isCenters ? this.getLineageColor(pidA, pNameA, 23.72, 37.98) : (this.polRgb.get(pidA) || [96, 158, 218]);
              ar = linA[0]; ag = linA[1]; ab = linA[2];
            } else {
              ar = 96; ag = 158; ab = 218;
            }
          }
          const ptsS = aegIsles.map(([la, lo, nm, fy]) => {
            const [sx, sy] = this.projToScreen(...this.latLonToProj(la, lo));
            return [sx, sy, nm, fy];
          });
          ctx.save();
          // Subtle contiguous Aegean Heartland aura during the Classical Greek era (750-330 BCE)
          if (curYrNet >= -750 && curYrNet <= -330 && z <= 9.0) {
            const [ax, ay] = this.projToScreen(...this.latLonToProj(37.9, 25.0));
            const [bx, by] = this.projToScreen(...this.latLonToProj(37.9, 28.2));
            if (Number.isFinite(ax) && Number.isFinite(ay) && Number.isFinite(bx) && Number.isFinite(by)) {
              const aRad = Math.max(24, Math.min(180, Math.hypot(bx - ax, by - ay) * 1.15));
              const aGrad = ctx.createRadialGradient(ax, ay, aRad * 0.1, ax, ay, aRad);
              aGrad.addColorStop(0.0, `rgba(${ar}, ${ag}, ${ab}, ${(0.20 * nodeFade).toFixed(3)})`);
              aGrad.addColorStop(0.6, `rgba(${ar}, ${ag}, ${ab}, ${(0.09 * nodeFade).toFixed(3)})`);
              aGrad.addColorStop(1.0, `rgba(${ar}, ${ag}, ${ab}, 0.0)`);
              ctx.fillStyle = aGrad;
              ctx.beginPath(); ctx.arc(ax, ay, aRad, 0, Math.PI * 2); ctx.fill();
            }
          }
          // Briefly eclipse extraneous dashed sea-arcs at macro/regional zoom during peak transduction pulses (non-overlapping!)
          let _rEcl = 0.0;
          if (isCenters && z <= 7.5 && curYrNet >= -920 && curYrNet <= 10) {
            const _re = (yr, r0, p0, p1, f1) => yr <= r0 || yr >= f1 ? 0 : (yr < p0 ? 0.5 - 0.5 * Math.cos(Math.PI * (yr - r0) / (p0 - r0)) : (yr <= p1 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (yr - p1) / (f1 - p1))));
            _rEcl = Math.max(_re(curYrNet, -920, -780, -620, -520), _re(curYrNet, -320, -180, -65, 10));
          }
          const linkFadeEcl = linkFade * (1.0 - 0.88 * _rEcl);
          if (linkFadeEcl > 0.03) {
            ctx.lineCap = "round";
            for (let pass = 0; pass < 2; pass++) {
              const isPrim = pass === 0;
              ctx.beginPath();
              let anyA = false;
              for (let i = 0; i < sweepArcs.length; i++) {
                const [la0, lo0, la1, lo1, bend, tier, fy] = sweepArcs[i];
                if (curYrNet < fy || (isPrim ? tier !== 0 : tier === 0)) continue;
                const [x0, y0] = this.projToScreen(...this.latLonToProj(la0, lo0));
                const [x1, y1] = this.projToScreen(...this.latLonToProj(la1, lo1));
                if ((x0 < -80 && x1 < -80) || (x0 > W + 80 && x1 > W + 80) || (y0 < -80 && y1 < -80) || (y0 > H + 80 && y1 > H + 80)) continue;
                const dx = x1 - x0, dy = y1 - y0;
                const mx = (x0 + x1) * 0.5 - dy * bend;
                const my = (y0 + y1) * 0.5 + dx * bend;
                ctx.moveTo(x0, y0);
                ctx.quadraticCurveTo(mx, my, x1, y1);
                anyA = true;
              }
              if (!anyA) continue;
              const lwA = isPrim ? Math.max(1.8, Math.min(2.8, 1.45 * zScale)) : Math.max(1.1, Math.min(1.8, 0.95 * zScale));
              ctx.setLineDash(isPrim ? [11, 8] : [7, 7]);
              ctx.lineWidth = lwA + 1.8;
              ctx.strokeStyle = `rgba(6, 12, 22, ${(0.52 * linkFadeEcl).toFixed(2)})`;
              ctx.stroke();
              ctx.lineWidth = lwA;
              ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${((isPrim ? 0.78 : 0.56) * linkFadeEcl).toFixed(2)})`;
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }
          const dotR = Math.max(1.7, Math.min(3.8, 1.45 + Math.log1p(z) * 0.65));
          for (let i = 0; i < ptsS.length; i++) {
            const [sx, sy, nm, fy] = ptsS[i];
            if (curYrNet < fy || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
            ctx.fillStyle = `rgba(8, 12, 18, ${(0.76 * nodeFade).toFixed(2)})`;
            ctx.beginPath(); ctx.arc(sx, sy, dotR + 1.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(0.92 * nodeFade).toFixed(2)})`;
            ctx.beginPath(); ctx.arc(sx, sy, dotR, 0, Math.PI * 2); ctx.fill();
            if (z >= 14.0 && this.opts.labels && nm !== "Delos" && nm !== "Rhodes") {
              ctx.font = "600 10px Inter, system-ui, sans-serif";
              ctx.textAlign = "left";
              ctx.lineWidth = 2.6;
              ctx.strokeStyle = `rgba(6, 10, 16, ${(0.86 * linkFade).toFixed(2)})`;
              ctx.strokeText(nm, sx + dotR + 4, sy + 3);
              ctx.fillStyle = `rgba(226, 236, 248, ${(0.90 * linkFade).toFixed(2)})`;
              ctx.fillText(nm, sx + dotR + 4, sy + 3);
            }
          }
          ctx.restore();
        }
      }

      // 4c. Global Hegemonic & Civilisational Force Fields are now animated at 60fps in drawLiveForcePulses() on top of staticFrameCanvas!

      // 5. Conquest tendrils are now drawn in drawConquestTendrils() on top of staticFrameCanvas for 60fps zero-CPU playback!
      ctx.lineCap = "butt";
      ctx.lineJoin = "miter";
    }

    // Viewport-Filtered Active Polities Legend (throttled during rapid Play to prevent DOM reflow stalls!)
    const nowLeg = performance.now();
    if (!this.playing || !this._lastLegendMs || nowLeg - this._lastLegendMs >= 260) {
      this._lastLegendMs = nowLeg;
      const visiblePols = [];
      for (let ni = 0; ni < cache.networks.length; ni++) {
        const net = cache.networks[ni];
        let visCnt = 0;
        const cs = net.cities || [net.cap];
        for (let k = 0; k < cs.length; k++) {
          const [sx, sy] = this.gridToScreen(cs[k].gx, cs[k].gy);
          if (sx >= 0 && sx <= W && sy >= 0 && sy <= H) visCnt++;
        }
        if (visCnt > 0) visiblePols.push({ net, score: visCnt * 25 + net.capUrb });
      }
      visiblePols.sort((a, b) => b.score - a.score);
      this.updatePolityLegend(visiblePols.map((v) => v.net));
    }

    // Compact Civilisation Emblems (macro z < 4.8x) & Sleek Small Labels (z >= 4.8x or hovered) so text NEVER covers the causal chain!
    if (this.zoom < 28.0) {
      const placed = [];
      const isUltraWide = this.zoom < 2.0;
      const isCentersMacro = isCenters && this.zoom < 6.5;
      const useEmblemMode = isCenters && this.zoom < 4.8;
      const curYrLbl = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
      const fadeOut = this.zoom <= 18.0 ? 1.0 : Math.max(0.0, 1.0 - (this.zoom - 18.0) / 10.0);
      const isSteppeRe = /(xiongnu|scyth|sarmat|hun\b|hunnic|gokturk|turkic|seljuk|mongol|avar|khazar|cuman|kipchak|rouran|yuezhi|hephthal|cimmer|nomad|horde|khanate|steppe|saka|massagetae|alan)/i;
      const getCivGlyph = (nmRaw) => {
        const nm = (nmRaw || "").toLowerCase();
        if (/(eastern roman|byzant|kievan rus|muscov|russia|ussr|soviet)/.test(nm)) return "☦";
        if (/(^roman |western roman)/.test(nm)) return "AQUILA";
        if (/(greek|aegean|athen|sparta|macedon|achaean|aetolian|pergamon|seleuc|antigon|pontus|epirus|rhodes|mycenae)/.test(nm)) return "Ψ";
        if (/(egypt|ptolem|pharaoh|kush|nubia)/.test(nm)) return "☥";
        if (/(phoenic|carthag|punic|numid)/.test(nm)) return "♁";
        if (/(sumer|akkad|babylon|assyr|elam|hittit|mitanni|urartu)/.test(nm)) return "✴";
        if (/(persia|achaemen|parth|sasan|iran|median|safav|qajar)/.test(nm)) return "☀";
        if (/(caliph|umayyad|abbasid|fatimid|ayyubid|mamluk|ottoman|turkey|arab|cordoba|almohad|almoravid|mali|songhai|mughal|delhi)/.test(nm)) return "☪";
        if (/(china|qin|han|tang|song|ming|qing|zhou|shang|jin|sui|yuan|prc)/.test(nm)) return "中";
        if (/(maurya|gupta|chola|india|satavahana|vijayanag|maratha|khmer)/.test(nm)) return "☸";
        if (/(japan|tokugawa|meiji|yamato)/.test(nm)) return "☉";
        if (/(frank|meroving|caroling|france|french)/.test(nm)) return "⚜";
        if (isSteppeRe.test(nm)) return "➳";
        return "◈";
      };
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let ni = 0; ni < cache.networks.length; ni++) {
        const net = cache.networks[ni];
        if (isCentersMacro && net.nCities < 4 && net.capUrb < 180) continue;
        if (net.nCities < (isUltraWide ? 3 : 1) && net.capUrb < 40) continue;
        const isGreekCatchAll = /greek city-states/i.test(net.name || "");
        // Suppress Cliopatria's catch-all "Greek City-States" label after 330 BCE (named Hellenistic leagues/kingdoms take over!)
        if (isGreekCatchAll && curYrLbl > -330) continue;
        let [lx, ly] = this.gridToScreen(net.cx, net.cy);
        if (isGreekCatchAll && curYrLbl >= -750 && curYrLbl <= -330) {
          [lx, ly] = this.projToScreen(...this.latLonToProj(38.1, 24.8));
        }
        if (lx < 28 || lx > W - 28 || ly < 20 || ly > H - 20) continue;
        const cleanFull = (isGreekCatchAll && curYrLbl >= -750 && curYrLbl <= -330)
          ? "Aegean / Greek World"
          : this.cleanPolityName(net.name || "");
        const isSteppe = curYrLbl < 1750 && isSteppeRe.test(net.name || "");
        const isHovLbl = this.hoverPolity > 0 && net.pid === this.hoverPolity;
        const glyph = getCivGlyph(net.name || "");
        const [r, g, b] = getStyleRgb(net.pid, net.rgb) || net.rgb;
        const hiR = Math.min(255, Math.round(r * 0.42 + 160));
        const hiG = Math.min(255, Math.round(g * 0.42 + 160));
        const hiB = Math.min(255, Math.round(b * 0.42 + 160));

        if (useEmblemMode && !isHovLbl) {
          // Ultra-compact Civilisation Emblem Medallion + tiny micro-tag (zero obstruction of the causal chain!)
          const bw = 28, bh = 28;
          let hit = false;
          for (let k = 0; k < placed.length; k++) {
            const p = placed[k];
            if (Math.abs(lx - p[0]) < (bw + p[2]) * 0.5 && Math.abs(ly - p[1]) < (bh + p[3]) * 0.5) { hit = true; break; }
          }
          if (hit) continue;
          placed.push([lx, ly, bw, bh]);
          const rad = 8.5;
          ctx.fillStyle = `rgba(8, 13, 22, ${(0.82 * fadeOut).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(lx, ly - 10, rad + 1.2, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.90 * fadeOut).toFixed(3)})`;
          ctx.stroke();
          if (glyph === "AQUILA") {
            // Crisp mini vector Roman Aquila wings
            ctx.strokeStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.96 * fadeOut).toFixed(3)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(lx - 5.2, ly - 12.2); ctx.lineTo(lx - 2.0, ly - 8.5); ctx.lineTo(lx, ly - 11.2);
            ctx.lineTo(lx + 2.0, ly - 8.5); ctx.lineTo(lx + 5.2, ly - 12.2);
            ctx.moveTo(lx, ly - 12.8); ctx.lineTo(lx, ly - 6.8);
            ctx.stroke();
          } else {
            ctx.font = `700 10.5px Inter, system-ui, -apple-system, sans-serif`;
            ctx.fillStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.96 * fadeOut).toFixed(3)})`;
            ctx.fillText(glyph, lx, ly - 9.5);
          }
          const shortTag = this.abbreviatePolity(cleanFull, true).toUpperCase();
          ctx.font = `700 7.5px Inter, system-ui, -apple-system, sans-serif`;
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = `rgba(6, 10, 16, ${(0.88 * fadeOut).toFixed(3)})`;
          ctx.strokeText(shortTag, lx, ly + 4.5);
          ctx.fillStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.90 * fadeOut).toFixed(3)})`;
          ctx.fillText(shortTag, lx, ly + 4.5);
          continue;
        }

        const label = isUltraWide ? this.abbreviatePolity(cleanFull, true).toUpperCase() : cleanFull;
        const zoomBoost = Math.min(3.0, Math.log2(Math.max(1.0, this.zoom)) * 0.85);
        const fSz = Math.round(Math.max(8.5, Math.min(12.5, 8.8 + Math.log1p(net.nCities) * 0.35 + zoomBoost)));
        ctx.font = `${isSteppe ? "italic " : ""}700 ${fSz}px Inter, system-ui, -apple-system, sans-serif`;
        const tw = ctx.measureText(label).width + 20;
        const th = fSz + 12;
        let hit = false;
        for (let k = 0; k < placed.length; k++) {
          const p = placed[k];
          if (Math.abs(lx - p[0]) < (tw + p[2]) * 0.5 && Math.abs(ly - p[1]) < (th + p[3]) * 0.5) { hit = true; break; }
        }
        if (hit && !isHovLbl) continue;
        placed.push([lx, ly, tw, th]);
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = `rgba(6, 10, 16, ${(0.88 * fadeOut).toFixed(3)})`;
        ctx.strokeText(label, lx, ly - 8);
        ctx.fillStyle = `rgba(${hiR}, ${hiG}, ${hiB}, ${(0.95 * fadeOut).toFixed(3)})`;
        ctx.fillText(label, lx, ly - 8);
      }
      ctx.textAlign = "left";
    }

    // Dated Austronesian -> Lapita (Austronesian + Melanesian admixture) -> Polynesian Voyaging Canoes (waka hourua!)
    this.drawMigrationVoyages(ctx, W, H);
  }

  drawMigrationVoyages(ctx, W, H) {
    if (this.mode !== "polities" || this.zoom > 24.0) return;
    const yr = this.getCurrentYear();
    if (yr < -3000 || yr > 1880) return;
    const g = this.world.grid;
    const ll2s = (lat, lon) => this.gridToScreen(
      (lon - g.lon0) / (g.lon1 - g.lon0) * (this.cols - 1),
      (lat - g.lat0) / (g.lat1 - g.lat0) * (this.rows - 1)
    );

    // 1. DATED MIGRATION & ADMIXTURE VOYAGES (including Borneo -> Madagascar & Polynesia -> South America!)
    // [y0, y1, lat0, lon0, lat1, lon1, label, kind: 'mig'|'admix'|'est']
    const legs = [
      [-3000, -1800,  29.8,  121.4,  23.5,  121.0, "Yangtze/Hemudu → Taiwan", "mig"],
      [-2200, -1200,  23.5,  121.0,  14.5,  121.5, "Austronesian Expansion", "mig"],
      [-1800,  -800,  14.5,  121.5,  -2.5,  114.5, "Island SE Asia Austronesians", "mig"],
      [-1600,  -900,   6.0,  125.0,  -4.2,  152.0, "Lapita (Austronesian + Melanesian)", "admix"],
      [-1100,  -500,  -4.2,  152.0, -18.0,  178.0, "Lapita → Fiji & Tonga", "mig"],
      [ -900,   200, -18.0,  178.0, -14.0, -172.0, "Polynesian Genesis (Samoa/Tonga)", "mig"],
      [  200,   700,  -3.3,  114.6, -18.9,   47.5, "Borneo → Madagascar (Malagasy + Bantu Admix)", "admix"],
      [  200,   750, -14.0, -172.0,  -9.0, -140.0, "Eastern Polynesia (Marquesas)", "mig"],
      [  700,  1100,  -9.0, -140.0,  20.5, -156.5, "Voyage to Hawai'i", "mig"],
      [  800,  1200,  -9.0, -140.0, -27.1, -109.3, "Voyage to Rapa Nui", "mig"],
      [ 1150,  1320,  -9.0, -140.0,  -1.5,  -80.8, "Polynesia ↔ South America (Kūmara Contact, Est.)", "est"],
      [ 1100,  1380, -17.5, -149.5, -37.0,  175.0, "Voyage to Aotearoa (NZ)", "mig"],
    ];

    // 2. PERSISTENT PRE-COLONIAL AUSTRONESIAN & POLYNESIAN ISLAND POLITIES
    // [name, lat, lon, y0, y1, rgb, desc]
    const islandPolities = [
      // Island SE Asia Austronesian Thalassocracies
      ["Srivijaya",           -2.99,  104.76,  650, 1290, [245, 158,  11], "Maritime Empire"],
      ["Majapahit / Mataram", -7.55,  112.38,  730, 1527, [234,  88,  12], "Javanese Thalassocracy"],
      ["Tondo / Butuan",      14.60,  120.98,  900, 1571, [ 56, 189, 248], "Philippine Rajahnates"],
      ["Brunei / Sulu",        4.90,  114.94, 1368, 1850, [250, 204,  21], "Maritime Sultanate"],
      // Madagascar (Austronesian–Bantu Synthesis)
      ["Malagasy Kingdoms",  -18.91,   47.54,  800, 1880, [168,  85, 247], "Merina / Sakalava"],
      // Central & Eastern Polynesia + Aotearoa
      ["Tu'i Tonga Empire",  -21.14, -175.20,  950, 1845, [ 34, 211, 238], "Oceanic Thalassocracy"],
      ["Samoa (Tui Manu'a)", -13.83, -171.76,  600, 1850, [ 52, 211, 153], "Fa'a Sāmoa"],
      ["Fiji (Bau / Lau)",   -18.14,  178.44,  800, 1874, [ 96, 165, 250], "Melanesian–Polynesian Hub"],
      ["Taputapuātea (Tahiti)", -16.84, -151.36, 1000, 1840, [251, 191,  36], "Sacred Voyaging Council"],
      ["Hawaiian Kingdoms",   20.80, -156.33, 1100, 1880, [244, 114, 182], "Ali'i Chiefdoms"],
      ["Rapa Nui",           -27.11, -109.35,  900, 1860, [251, 146,  60], "Moai Chiefdoms"],
      ["Aotearoa Iwi",       -38.10,  176.25, 1280, 1840, [ 45, 212, 191], "Māori Confederations"],
    ];

    // 3. INTERCONNECTED MARITIME TRADE, DIPLOMACY & RIVALRY NETWORKS (pre-colonial estimates + documented!)
    // [idxA, idxB, y0, y1, mode: 'trade'|'war'|'est']
    const links = [
      [0, 1,  750, 1290, "war"],   // Srivijaya <-> Mataram/Java maritime rivalry
      [0, 2,  950, 1290, "trade"], // Srivijaya <-> Philippines
      [1, 2, 1290, 1520, "trade"], // Majapahit <-> Tondo/Butuan
      [1, 3, 1370, 1520, "trade"], // Majapahit <-> Brunei/Sulu
      [0, 4,  650, 1200, "est"],   // Island SE Asia <-> Madagascar Indian Ocean trade
      [5, 6,  950, 1800, "war"],   // Tu'i Tonga <-> Samoa tribute, marriage & wars of liberation
      [5, 7, 1000, 1840, "trade"], // Tu'i Tonga <-> Fiji (drua canoes, sandalwood, kava, warfare)
      [6, 7, 1000, 1840, "trade"], // Samoa <-> Fiji
      [5, 8, 1050, 1600, "est"],   // Tonga <-> Taputapuātea (Ra'iātea / Society Is.)
      [8, 9, 1100, 1450, "est"],   // Society Islands <-> Hawai'i two-way voyaging era
      [8, 11, 1280, 1480, "est"],  // Society Islands <-> Aotearoa voyaging link
      [8, 10, 1050, 1450, "est"],  // Eastern Polynesia <-> Rapa Nui
    ];

    ctx.save();
    // Draw persistent island maritime network links first
    for (const [ia, ib, y0, y1, mode] of links) {
      if (yr < y0 || yr > y1) continue;
      const a = islandPolities[ia], b = islandPolities[ib];
      const [x0, yS0] = ll2s(a[1], a[2]);
      const [x1, yS1] = ll2s(b[1], b[2]);
      if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
      if (Math.hypot(x1 - x0, yS1 - yS0) > W * 0.52) continue;
      const mx = (x0 + x1) * 0.5, my = (yS0 + yS1) * 0.5 - 14;
      ctx.lineWidth = mode === "war" ? 1.8 : 1.35;
      ctx.strokeStyle = mode === "war"
        ? "rgba(248, 113, 113, 0.72)"
        : (mode === "est" ? "rgba(148, 210, 235, 0.45)" : "rgba(251, 191, 36, 0.65)");
      ctx.setLineDash(mode === "est" ? [3, 5] : (mode === "war" ? [6, 3] : []));
      ctx.beginPath(); ctx.moveTo(x0, yS0); ctx.quadraticCurveTo(mx, my, x1, yS1); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw persistent Austronesian & Polynesian island polity markers & readable labels
    for (const [name, lat, lon, y0, y1, rgb, desc] of islandPolities) {
      if (yr < y0 || yr > y1) continue;
      const [sx, sy] = ll2s(lat, lon);
      if (!Number.isFinite(sx) || sx < 20 || sx > W - 20 || sy < 20 || sy > H - 20) continue;
      const [r, gC, b] = rgb;
      // Subtle maritime halo ring around island polity
      ctx.strokeStyle = `rgba(${r}, ${gC}, ${b}, 0.65)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(sx, sy, Math.min(14, 5 + this.zoom * 0.6), 0, Math.PI * 2); ctx.stroke();
      if (this.opts.labels) {
        const fSz = Math.round(Math.max(9.5, Math.min(13.5, 9.5 + Math.log2(Math.max(1, this.zoom)) * 1.1)));
        ctx.font = `700 ${fSz}px Inter, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.lineWidth = 3.0;
        ctx.strokeStyle = "rgba(6, 10, 16, 0.88)";
        ctx.strokeText(name, sx, sy - 11);
        ctx.fillStyle = `rgb(${Math.min(255, r + 40)}, ${Math.min(255, gC + 40)}, ${Math.min(255, b + 40)})`;
        ctx.fillText(name, sx, sy - 11);
        if (this.zoom >= 3.2) {
          ctx.font = `600 ${Math.max(8, fSz - 2)}px Inter, system-ui, sans-serif`;
          ctx.lineWidth = 2.4;
          ctx.strokeText(desc, sx, sy + 12);
          ctx.fillStyle = "rgba(226, 232, 240, 0.82)";
          ctx.fillText(desc, sx, sy + 12);
        }
      }
    }

    // Draw dated migration & admixture voyaging arcs + animated waka hourua canoes!
    for (const [y0, y1, la0, lo0, la1, lo1, lbl, kind] of legs) {
      if (yr < y0 - 100 || yr > y1 + 250) continue;
      const [x0, yS0] = ll2s(la0, lo0);
      const [x1, yS1] = ll2s(la1, lo1);
      if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
      if (Math.hypot(x1 - x0, yS1 - yS0) > W * 0.58) continue;
      const active = yr >= y0 && yr <= y1;
      const prog = Math.max(0, Math.min(1, (yr - y0) / Math.max(1, y1 - y0)));
      const mx = (x0 + x1) * 0.5, my = (yS0 + yS1) * 0.5 - 18;
      ctx.strokeStyle = kind === "admix"
        ? (active ? "rgba(251, 191, 36, 0.88)" : "rgba(251, 191, 36, 0.34)")
        : (kind === "est"
            ? (active ? "rgba(196, 181, 253, 0.82)" : "rgba(196, 181, 253, 0.30)")
            : (active ? "rgba(103, 232, 249, 0.84)" : "rgba(103, 232, 249, 0.30)"));
      ctx.lineWidth = active ? 2.1 : 1.2;
      ctx.setLineDash(kind === "est" ? [2, 5] : [4, 4]);
      ctx.beginPath(); ctx.moveTo(x0, yS0); ctx.quadraticCurveTo(mx, my, x1, yS1); ctx.stroke();
      ctx.setLineDash([]);

      if (active) {
        const t = prog;
        const cx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
        const cy = (1 - t) * (1 - t) * yS0 + 2 * (1 - t) * t * my + t * t * yS1;
        const dir = x1 >= x0 ? 1 : -1;
        ctx.save();
        ctx.translate(Math.round(cx), Math.round(cy));
        ctx.scale(dir, 1);
        ctx.fillStyle = "rgba(186, 230, 253, 0.55)";
        ctx.fillRect(-13, 3, 10, 2);
        ctx.fillStyle = "#7c4a26";
        ctx.fillRect(-9, 1, 18, 3);
        ctx.fillStyle = "#a16236";
        ctx.fillRect(-7, -1, 14, 2);
        ctx.fillStyle = "#fef3c7";
        ctx.beginPath(); ctx.moveTo(-1, -1); ctx.lineTo(-1, -14); ctx.lineTo(10, -4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#92400e"; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
        if (this.opts.labels) {
          ctx.font = "600 9.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = "rgba(6, 12, 20, 0.88)";
          ctx.strokeText(lbl, cx, cy - 19);
          ctx.fillStyle = kind === "admix" ? "#fde68a" : (kind === "est" ? "#ddd6fe" : "#a5f3fc");
          ctx.fillText(lbl, cx, cy - 19);
        }
      }
    }
    ctx.restore();
  }

  drawOrganismFlows(ctx, W, H) {
    if (!this.opts.organism || this.mode === "plague") return;
    this.updateOrganismState();
    const phase = this.animPhase;
    const maxJump = 120 * this.zoom;

    // Helper: trace an organic slime-mold / Physarum tendril along screen points with smooth curvature
    const traceVein = (pts, seed, wobble) => {
      if (pts.length < 2) return;
      ctx.moveTo(pts[0][0], pts[0][1]);
      if (pts.length === 2) {
        const [x0, y0] = pts[0], [x1, y1] = pts[1];
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        if (len > maxJump || len < 1) return;
        const nx = -dy / len, ny = dx / len;
        const bow = (Math.sin(seed * 12.9898) * 0.55 + Math.cos(seed * 78.233) * 0.45) * Math.min(len * 0.28, wobble);
        ctx.quadraticCurveTo((x0 + x1) * 0.5 + nx * bow, (y0 + y1) * 0.5 + ny * bow, x1, y1);
        return;
      }
      for (let k = 1; k < pts.length; k++) {
        const [px0, py0] = pts[k - 1], [px1, py1] = pts[k];
        if (!Number.isFinite(px1) || !Number.isFinite(py1)) continue;
        if (!Number.isFinite(px0) || !Number.isFinite(py0)) { ctx.moveTo(px1, py1); continue; }
        const dx = px1 - px0, dy = py1 - py0;
        const len = Math.hypot(dx, dy);
        if (len > maxJump) { ctx.moveTo(px1, py1); continue; }
        if (len < 0.5) continue;
        const nx = -dy / len, ny = dx / len;
        const bow = Math.sin(seed * 7.1 + k * 2.1) * Math.min(len * 0.22, wobble * 0.65);
        ctx.quadraticCurveTo((px0 + px1) * 0.5 + nx * bow, (py0 + py1) * 0.5 + ny * bow, px1, py1);
      }
    };

    // Group internal slime-mold veins & outward conquest pseudopods by polity so they fuse with each polity's color!
    const veinsByPol = new Map();
    const conqByPol = new Map();
    const conqTips = [];

    for (const e of this.trunkEdges) {
      const u = e[0], v = e[1], poly = e[5];
      const pu = this.orgNodePol[u], pv = this.orgNodePol[v];
      if (pu <= 0 && pv <= 0) continue;
      const nu = this.world.nodes[u], nv = this.world.nodes[v];
      if (!nu || !nv) continue;
      const [ux, uy] = this.gridToScreen(nu.gx, nu.gy);
      const [vx, vy] = this.gridToScreen(nv.gx, nv.gy);
      if ((ux < -80 && vx < -80) || (ux > W + 80 && vx > W + 80) || (uy < -80 && vy < -80) || (uy > H + 80 && vy > H + 80)) continue;
      if (Math.hypot(vx - ux, vy - uy) > maxJump) continue;

      // Build screen-space polyline
      const pts = [];
      if (poly && poly.length >= 2) {
        const step = this.zoom < 2.2 ? Math.max(1, Math.floor(poly.length / 5)) : 1;
        for (let k = 0; k < poly.length; k += step) pts.push(this.gridToScreen(poly[k][0], poly[k][1]));
        const lastP = poly[poly.length - 1];
        pts.push(this.gridToScreen(lastP[0], lastP[1]));
      } else {
        pts.push([ux, uy], [vx, vy]);
      }

      if (pu > 0 && pu === pv) {
        // Orient vein from outer periphery -> inward toward polity metabolic core so waves flow INWARD!
        const core = this.orgCore.get(pu);
        if (core) {
          const du = Math.hypot(nu.gx - core.gx, nu.gy - core.gy);
          const dv = Math.hypot(nv.gx - core.gx, nv.gy - core.gy);
          if (du < dv) pts.reverse();
        }
        if (!veinsByPol.has(pu)) veinsByPol.set(pu, []);
        veinsByPol.get(pu).push([pts, u * 31 + v]);
      } else {
        const uConqV = pu > 0 && this.orgNextPol[v] === pu;
        const vConqU = pv > 0 && this.orgNextPol[u] === pv;
        if (uConqV || vConqU) {
          const conqueror = uConqV ? pu : pv;
          if (vConqU) pts.reverse(); // Orient outward from conqueror -> target!
          if (!conqByPol.has(conqueror)) conqByPol.set(conqueror, []);
          conqByPol.get(conqueror).push([pts, u * 47 + v]);
          const tip = pts[pts.length - 1];
          conqTips.push([tip[0], tip[1], conqueror]);
        }
      }
    }

    const baseLw = Math.max(1.1, Math.min(2.8, this.zoom * 0.32));
    const wobble = Math.max(4, Math.min(18, this.zoom * 3.2));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Internal slime-mold vascular network (polity-colored halo + filament + smooth travelling inward waves!)
    for (const [pid, list] of veinsByPol.entries()) {
      const rgb = this.polRgb.get(pid) || [244, 162, 97];
      const lr = Math.min(255, Math.round(rgb[0] * 0.55 + 125));
      const lg = Math.min(255, Math.round(rgb[1] * 0.55 + 120));
      const lb = Math.min(255, Math.round(rgb[2] * 0.55 + 100));

      ctx.beginPath();
      for (let i = 0; i < list.length; i++) traceVein(list[i][0], list[i][1], wobble);

      // Soft cytoplasmic halo fusing tendrils into polity territory
      ctx.setLineDash([]);
      ctx.lineWidth = baseLw * 2.8;
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.24)`;
      ctx.stroke();

      // Inner vascular filament
      ctx.lineWidth = baseLw * 1.05;
      ctx.strokeStyle = `rgba(${lr},${lg},${lb},0.52)`;
      ctx.stroke();

      // Travelling bioluminescent resource waves pulsing smoothly inward (no dots!)
      const waveLen = Math.max(8, Math.min(18, baseLw * 6.5));
      const gapLen = waveLen * 2.4;
      ctx.setLineDash([waveLen, gapLen]);
      ctx.lineDashOffset = -phase * (waveLen + gapLen);
      ctx.lineWidth = baseLw * 1.35;
      ctx.strokeStyle = `rgba(${Math.min(255, lr + 35)},${Math.min(255, lg + 35)},${Math.min(255, lb + 25)},0.82)`;
      ctx.stroke();
    }

    // 2. Outward conquest pseudopods (in conquering polity's color with glowing outward travelling waves!)
    for (const [pid, list] of conqByPol.entries()) {
      const rgb = this.polRgb.get(pid) || [255, 110, 72];
      const wr = Math.min(255, Math.round(rgb[0] * 0.5 + 150));
      const wg = Math.min(255, Math.round(rgb[1] * 0.45 + 110));
      const wb = Math.min(255, Math.round(rgb[2] * 0.35 + 65));

      ctx.beginPath();
      for (let i = 0; i < list.length; i++) traceVein(list[i][0], list[i][1], wobble * 1.35);

      ctx.setLineDash([]);
      ctx.lineWidth = baseLw * 3.4;
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.36)`;
      ctx.stroke();

      ctx.lineWidth = baseLw * 1.4;
      ctx.strokeStyle = `rgba(${wr},${wg},${wb},0.78)`;
      ctx.stroke();

      // Outward advancing wave crest along the pseudopod
      const wLen = Math.max(7, Math.min(16, baseLw * 5.5));
      const gLen = wLen * 1.8;
      ctx.setLineDash([wLen, gLen]);
      ctx.lineDashOffset = -phase * (wLen + gLen) * 1.4;
      ctx.lineWidth = baseLw * 1.7;
      ctx.strokeStyle = "rgba(255, 240, 175, 0.90)";
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // Soft spreading contact splash where conquest pseudopods touch target cities
    if (conqTips.length) {
      const ringR = Math.max(2.5, 4.5 + 2.5 * Math.sin(phase * Math.PI * 2));
      for (let i = 0; i < conqTips.length; i++) {
        const [tx, ty, pid] = conqTips[i];
        const rgb = this.polRgb.get(pid) || [255, 110, 72];
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.30)`;
        ctx.beginPath();
        ctx.arc(tx, ty, ringR * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(${Math.min(255, rgb[0] + 70)},${Math.min(255, rgb[1] + 70)},${Math.min(255, rgb[2] + 50)},0.85)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tx, ty, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. Soft breathing metabolic core hearts for major polities (>= 4 nodes)
    for (const [pid, core] of this.orgCore.entries()) {
      if (core.cnt < 4) continue;
      const [cx, cy] = this.gridToScreen(core.gx, core.gy);
      if (cx < -40 || cx > W + 40 || cy < -40 || cy > H + 40) continue;
      const rgb = this.polRgb.get(pid) || [244, 162, 97];
      const rad = Math.min(20, (3.8 + Math.sqrt(core.cnt) * 1.25) * Math.min(1.45, this.zoom * 0.35));
      const pulseR = Math.max(1.8, rad + Math.min(2.2, rad * 0.28) * Math.sin(phase * Math.PI * 2));
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.18)`;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${Math.min(255, rgb[0] + 55)},${Math.min(255, rgb[1] + 55)},${Math.min(255, rgb[2] + 45)},0.78)`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    ctx.lineJoin = "miter";
  }

  rebuildMacroOverlay() {
    const flat = this.flatRgba;
    const N = this.rows * this.cols;
    if (this.mode === "polities") this.decodePolityFrame(this.timeIdx);
    const polPix = this.curPolGrid;
    const curYear = this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx];
    const ca = this.world.ca;
    const caActive = this.mode === "polities" && curYear >= -200 && curYear <= (ca.max_year ?? 790);
    const caT = Math.max(0, Math.min(ca.st_mu.length - 1, Math.round((curYear + 200) / 10)));
    const ov = this.world.overlap;
    const ovIdx = ov ? Math.max(0, Math.min(ov.centuries.length - 1, Math.floor(curYear / 100))) : 0;
    const ovRow = (ov && curYear >= 0 && curYear <= 1900) ? ov.mode[ovIdx] : null;
    const pl = this.world.plague;
    const plT = Math.min(this.timeIdx, pl.obs.length - 1);

    // Precompute dynamic forest clearing threshold by era (primeval forests clear over time, slight regrowth in Late Antiquity & Black Death!)
    const fCut = curYear < -500 ? 94
      : (curYear < 250 ? 110
      : (curYear < 650 ? 102
      : (curYear < 1340 ? 124
      : (curYear < 1460 ? 114
      : (curYear < 1800 ? 136
      : (curYear < 1950 ? 156 : 172))))));
    const drawRibbons = this.opts.polities && this.visualStyle === "ribbons";
    const tact = this.tactileEarth;

    for (let i = 0; i < N; i++) {
      let r = tact[i * 4];
      let g = tact[i * 4 + 1];
      let b = tact[i * 4 + 2];
      const fPot = tact[i * 4 + 3];
      const nid = this.nodeMap[i];
      const biome = this.terrain[i * 4];

      if (biome > 1) {
        const gx = i % this.cols;
        const gy = (i - gx) / this.cols;

        // Real HYDE Historical Population-Density Forest Clearing (Siberia/Amazon/Canada stay forested;
        // populated agricultural basins in Europe, China, India, Japan & US clear at real historical centuries!)
        if (fPot > 0) {
          let hClear = 0.0;
          if (this.hydeClear && this.hydeMeta) {
            const hm = this.hydeMeta;
            const hr = Math.min(hm.rows - 1, Math.max(0, (gy / 5) | 0));
            const hc = Math.min(hm.cols - 1, Math.max(0, (gx / 5) | 0));
            const hCell = hr * hm.cols + hc;
            const yrs = hm.years;
            let lo = 0;
            while (lo + 1 < yrs.length && yrs[lo + 1] <= curYear) lo++;
            const hi = Math.min(yrs.length - 1, lo + 1);
            const t = hi > lo ? Math.max(0, Math.min(1, (curYear - yrs[lo]) / (yrs[hi] - yrs[lo]))) : 0;
            const stride = hm.rows * hm.cols;
            hClear = (this.hydeClear[lo * stride + hCell] * (1 - t) + this.hydeClear[hi * stride + hCell] * t) / 255.0;
          }
          const locCut = 78 + hClear * 124;
          if (fPot >= locCut) {
            const dF = Math.min(1.0, (fPot - locCut) / 40.0);
            r = r * (1 - 0.72 * dF) + 46 * (0.72 * dF);
            g = g * (1 - 0.72 * dF) + 74 * (0.72 * dF);
            b = b * (1 - 0.72 * dF) + 48 * (0.72 * dF);
          } else if (gx > 0 && gy > 0 && tact[((gy - 1) * this.cols + (gx - 1)) * 4 + 3] >= locCut) {
            r *= 0.84; g *= 0.84; b *= 0.84;
          }
        }

        if (this.mode === "polities") {
          const pid = polPix[i];
          const caIdx = (caActive && nid < this.caPosArr.length) ? this.caPosArr[nid] : -1;
          const isCA = caIdx >= 0;

          if (isCA && this.opts.caInpaint && this.opts.caView !== "integrated") {
            const mu = ca.st_mu[caT][caIdx];
            const sd = ca.st_sd[caT][caIdx];
            const obs = ca.st_obs[caT][caIdx];
            if (this.opts.caView === "statehood") {
              const cr = 30 + mu * 220, cg = 75 + mu * 115, cb = 120 - mu * 85;
              r = r * 0.3 + cr * 0.7; g = g * 0.3 + cg * 0.7; b = b * 0.3 + cb * 0.7;
            } else if (this.opts.caView === "uncertainty") {
              const u = Math.max(0, Math.min(1, (sd - 0.25) / 0.20));
              r = r * 0.28 + (60 + u * 190) * 0.72;
              g = g * 0.28 + (160 - u * 100) * 0.72;
              b = b * 0.28 + (210 - u * 60) * 0.72;
            } else if (this.opts.caView === "gap") {
              if (obs >= 0.5) {
                r = r * 0.45 + 72 * 0.55; g = g * 0.45 + 190 * 0.55; b = b * 0.45 + 130 * 0.55;
              } else {
                const a = 0.25 + 0.65 * mu;
                r = r * (1 - a) + 244 * a; g = g * (1 - a) + 162 * a; b = b * (1 - a) + 97 * a;
              }
            }
          } else {
            // Clean 2-mode switch: 'ribbons' draws crisp borders + smooth inward glow;
            // 'network' draws ZERO borders/land paint (indicates polities purely via network & settlement colours!).
            if (drawRibbons && pid > 0 && pid < 8192 && this.polHas[pid]) {
              const pr = this.polR[pid], pg = this.polG[pid], pb = this.polB[pid];
              const b1 = (gx > 0 && polPix[i - 1] !== pid) || (gx + 1 < this.cols && polPix[i + 1] !== pid)
                || (gy > 0 && polPix[i - this.cols] !== pid) || (gy + 1 < this.rows && polPix[i + this.cols] !== pid);
              if (b1) {
                const br = Math.min(255, pr * 1.24 + 34), bg = Math.min(255, pg * 1.24 + 34), bb = Math.min(255, pb * 1.24 + 34);
                r = r * 0.16 + br * 0.84; g = g * 0.16 + bg * 0.84; b = b * 0.16 + bb * 0.84;
              } else {
                const b3 = (gx >= 3 && polPix[i - 3] !== pid) || (gx + 3 < this.cols && polPix[i + 3] !== pid)
                  || (gy >= 3 && polPix[i - 3 * this.cols] !== pid) || (gy + 3 < this.rows && polPix[i + 3 * this.cols] !== pid);
                const b6 = b3 || (gx >= 6 && polPix[i - 6] !== pid) || (gx + 6 < this.cols && polPix[i + 6] !== pid)
                  || (gy >= 6 && polPix[i - 6 * this.cols] !== pid) || (gy + 6 < this.rows && polPix[i + 6 * this.cols] !== pid);
                const a = b3 ? 0.44 : (b6 ? 0.24 : 0.08);
                r = r * (1 - a) + pr * a; g = g * (1 - a) + pg * a; b = b * (1 - a) + pb * a;
              }
            } else if (isCA && this.opts.caInpaint && pid === 0 && drawRibbons) {
              const mu = ca.st_mu[caT][caIdx];
              const a = 0.14 + 0.36 * mu;
              r = r * (1 - a) + 244 * a; g = g * (1 - a) + 162 * a; b = b * (1 - a) + 97 * a;
            }
          }

          // Hydraulic Cradles (arid river floodplains + monsoon barays)
          if (this.opts.hydraulic && nid !== 65535 && this.world.hydraulic_pct) {
            const hp = this.world.hydraulic_pct[nid] / 100.0;
            if (hp > 0.42) {
              const a = Math.min(0.70, (hp - 0.35) * 1.1);
              r = r * (1 - a) + 36 * a; g = g * (1 - a) + 215 * a; b = b * (1 - a) + 200 * a;
            }
          }

          // Indo-Sinic Cultural Diffusion (Indian maritime saffron vs Chinese crimson)
          if (this.opts.indoSinic && nid !== 65535 && this.world.indo_sinic) {
            const ind = this.world.indo_sinic.ind[nid] / 100.0;
            const chi = this.world.indo_sinic.chi[nid] / 100.0;
            const tot = ind + chi;
            if (tot > 0.22) {
              const a = Math.min(0.68, tot * 0.65);
              const wI = ind / tot;
              const cr = 245 * wI + 215 * (1 - wI);
              const cg = 165 * wI + 45 * (1 - wI);
              const cb = 35 * wI + 75 * (1 - wI);
              r = r * (1 - a) + cr * a; g = g * (1 - a) + cg * a; b = b * (1 - a) + cb * a;
            }
          }

          // Cultural overlap & layered empire highlight
          if (this.opts.overlap && ovRow && nid !== 65535) {
            const m = ovRow[nid];
            if (m > 0 && ((gx + gy) % 3 === 0)) {
              // 1=layered empire (cyan), 2=peaceful frontier (emerald), 3=cross-cult conquest (magenta), 4=steppe conquest (amber)
              const cols_ov = [null, [72, 202, 228], [82, 210, 145], [230, 80, 185], [250, 180, 50]];
              const c = cols_ov[m];
              r = r * 0.35 + c[0] * 0.65; g = g * 0.35 + c[1] * 0.65; b = b * 0.35 + c[2] * 0.65;
            }
          }

          if (isCA && this.opts.caInpaint && this.opts.uncertainty) {
            const hop = ca.hops[caIdx];
            const stride = hop >= 2 ? 4 : 7;
            if (((gx + gy) % stride) === 0) {
              r = r * 0.62 + 255 * 0.38; g = g * 0.62 + 230 * 0.38; b = b * 0.62 + 170 * 0.38;
            }
          }
        } else if (this.mode === "sim" && this.sim.active && nid !== 65535) {
          const pid = this.sim.own[nid];
          if (pid > 0) {
            const rgb = this.polRgb.get(pid);
            if (rgb) {
              let border = false;
              const nL = gx > 0 ? this.nodeMap[i - 1] : 65535;
              const nR = gx + 1 < this.cols ? this.nodeMap[i + 1] : 65535;
              const nU = gy > 0 ? this.nodeMap[i - this.cols] : 65535;
              const nD = gy + 1 < this.rows ? this.nodeMap[i + this.cols] : 65535;
              if ((nL !== 65535 && this.sim.own[nL] !== pid) || (nR !== 65535 && this.sim.own[nR] !== pid) ||
                  (nU !== 65535 && this.sim.own[nU] !== pid) || (nD !== 65535 && this.sim.own[nD] !== pid)) border = true;
              const a = border ? 0.82 : 0.44;
              r = r * (1 - a) + rgb[0] * a; g = g * (1 - a) + rgb[1] * a; b = b * (1 - a) + rgb[2] * a;
              // Hatch where ruling elite differs from local substrate culture!
              if (this.sim.substrate[nid] !== pid && this.sim.substrate[nid] > 0 && ((gx + gy) % 5 === 0)) {
                r = r * 0.6 + 255 * 0.4; g = g * 0.6 + 240 * 0.4; b = b * 0.6 + 180 * 0.4;
              }
            }
          }
        } else if (nid !== 65535) {
          const pIdx = this.plaguePosById.get(nid);
          if (pIdx !== undefined) {
            const pct = pl.pred_pct[plT][pIdx] / 100.0;
            const obs = pl.obs[plT][pIdx];
            if (obs) {
              r = r * 0.25 + 235 * 0.75; g = g * 0.25 + 48 * 0.75; b = b * 0.25 + 58 * 0.75;
            } else if (pct > 0.04) {
              const a = Math.min(0.72, pct * 1.15);
              r = r * (1 - a) + 245 * a; g = g * (1 - a) + (155 - pct * 100) * a; b = b * (1 - a) + 55 * a;
            }
          }
        }
      }

      flat[i * 4] = r;
      flat[i * 4 + 1] = g;
      flat[i * 4 + 2] = b;
      flat[i * 4 + 3] = 255;
    }

    if (this.projection === "equirect") {
      this.baseImg.data.set(flat);
    } else {
      const dst32 = new Uint32Array(this.baseImg.data.buffer);
      const src32 = new Uint32Array(flat.buffer);
      const lut = this.projLut;
      // Seamless deep ocean backdrop for Cahill 1909 Butterfly (#153252 -> ABGR 0xff523215) so there are zero cut-out borders!
      const BG = this.projection === "cahill_1909" ? 0xff523215 : 0xff22150b;
      for (let i = 0; i < N; i++) {
        const si = lut[i];
        dst32[i] = si >= 0 ? src32[si] : BG;
      }
    }
    this.baseCtx.putImageData(this.baseImg, 0, 0);
    this.overlayDirty = false;
  }

  // ---------- Map Projections: Cahill Octahedral Butterfly, Equal Earth, Flat (Plate Carrée)
  initProjectionGeometry() {
    // 8 equilateral triangles (unit side L=1) in classic Cahill Butterfly layout:
    // North Pole NP=(0,0); 4 equatorial vertices P0..P4 at angles -120°,-60°,0°,+60°,+120° from +y (south).
    // Octant boundaries at -110°W, -20°W, +70°E, +160°E keep Europe+Africa, Asia+Australia, Americas intact!
    const s3 = Math.sqrt(3) * 0.5; // 0.8660254
    const NP = [0, 0];
    const P = [
      [-s3, -0.5], // -110°W
      [-s3,  0.5], // -20°W
      [  0,  1.0], // +70°E
      [ s3,  0.5], // +160°E
      [ s3, -0.5], // +250°E (= -110°W)
    ];
    this.cahillTris = [];
    for (let k = 0; k < 4; k++) {
      const A = P[k], B = P[k + 1];
      // Northern octant (pole = NP)
      this.cahillTris.push({ k, south: false, A, B, C: NP });
      // Southern octant hinged across equatorial edge A-B (pole = A + B - NP)
      const S = [A[0] + B[0], A[1] + B[1]];
      this.cahillTris.push({ k, south: true, A, B, C: S });
    }
    // Uniform scale fitting [-sqrt(3)..+sqrt(3)] x [-0.5..+1.5] inside (cols x rows)
    this.cahillScale = Math.min((this.cols - 24) / (2 * Math.sqrt(3)), (this.rows - 16) / 2.0);
    this.cahillCx = this.cols * 0.5;
    this.cahillCy = this.rows * 0.5 - 0.5 * this.cahillScale;

    // Equal Earth (+15°E centered so Aus & NZ sit comfortably inward!)
    this.eeScale = Math.min((this.cols - 24) / 5.42, (this.rows - 16) / 2.64);
    this.eeCx = this.cols * 0.5;
    this.eeCy = this.rows * 0.5;

    // Seamless 60° Equilateral Cahill 1909 Butterfly (flush edges at -110°W, -20°W, +70°E -> ZERO cut in Eurasia!)
    // + Dedicated zero-shear New Zealand Tasman lobe (+160°E..+185°E, loC=+174°E)
    const angP = [-90.0, -30.0, 30.0, 90.0];
    const P60 = angP.map((a) => [Math.sin(a * Math.PI / 180.0), Math.cos(a * Math.PI / 180.0)]);
    const PfarL = [Math.sin(-150.0 * Math.PI / 180.0), Math.cos(-150.0 * Math.PI / 180.0)];
    const NP60 = [0.0, 0.0];
    this.c09Tris = [
      { lo0: -170.0, lo1: -110.0, south: false, A: PfarL,  B: P60[0], C: NP60 },
      { lo0: -110.0, lo1:  -20.0, south: false, A: P60[0], B: P60[1], C: NP60 },
      { lo0: -110.0, lo1:  -20.0, south: true,  A: P60[0], B: P60[1], C: [P60[0][0] + P60[1][0], P60[0][1] + P60[1][1]] },
      { lo0:  -20.0, lo1:   70.0, south: false, A: P60[1], B: P60[2], C: NP60 },
      { lo0:  -20.0, lo1:   70.0, south: true,  A: P60[1], B: P60[2], C: [P60[1][0] + P60[2][0], P60[1][1] + P60[2][1]] },
      { lo0:   70.0, lo1:  160.0, south: false, A: P60[2], B: P60[3], C: NP60 },
      { lo0:   70.0, lo1:  160.0, south: true,  A: P60[2], B: P60[3], C: [P60[2][0] + P60[3][0], P60[2][1] + P60[3][1]] },
    ];
    this.c09Sc = Math.min(this.cols * 0.205, this.rows * 0.395);
    this.c09Cx = this.cols * 0.50;
    this.c09Cy = this.rows * 0.27;
    const c37 = Math.cos(37.0 * Math.PI / 180.0), s37 = Math.sin(37.0 * Math.PI / 180.0);
    const vj = c37 / (c37 + s37), wj = s37 / (c37 + s37);
    const S2 = this.c09Tris[6].C;
    const jx = this.c09Cx + (vj * P60[3][0] + wj * S2[0]) * this.c09Sc;
    const jy = this.c09Cy + (vj * P60[3][1] + wj * S2[1]) * this.c09Sc;
    this.c09NzRot = 52.0 * Math.PI / 180.0;
    this.c09NzSc = this.c09Sc * 0.78;
    const t3j = (160.0 - 174.0) * c37 * Math.PI / 180.0;
    this.c09NzCx = jx - (t3j * Math.cos(this.c09NzRot)) * this.c09NzSc;
    this.c09NzCy = jy - (-t3j * Math.sin(this.c09NzRot)) * this.c09NzSc;
  }

  latLonToProj(latDeg, lonDeg) {
    const g = this.world.grid;
    if (this.projection === "globe") {
      const phi = latDeg * Math.PI / 180.0;
      const lam = lonDeg * Math.PI / 180.0;
      const phi0 = this.globeLat * Math.PI / 180.0;
      const lam0 = this.globeLon * Math.PI / 180.0;
      const dLam = lam - lam0;
      const cosC = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(dLam);
      if (cosC < 0.02) return [-99999, -99999]; // Far hemisphere culled cleanly!
      const x0 = Math.cos(phi) * Math.sin(dLam);
      const y0 = Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(dLam);
      const rRad = (this.globeRoll || 0) * Math.PI / 180.0;
      const cR = Math.cos(rRad), sR = Math.sin(rRad);
      const x = x0 * cR + y0 * sR;
      const y = -x0 * sR + y0 * cR;
      const R = this.rows * 0.46;
      return [this.cols * 0.5 + x * R, this.rows * 0.5 - y * R];
    }
    if (this.projection === "equirect") {
      return [
        ((lonDeg - g.lon0) / (g.lon1 - g.lon0)) * (this.cols - 1),
        ((latDeg - g.lat0) / (g.lat1 - g.lat0)) * (this.rows - 1),
      ];
    }
    if (this.projection === "cahill_1909") {
      const lonU = lonDeg < -170.0 ? lonDeg + 360.0 : lonDeg;
      if (lonU > 160.0 && latDeg < -10.0) {
        const s = (-37.0 - latDeg) * Math.PI / 180.0;
        const t = (lonU - 174.0) * Math.cos(latDeg * Math.PI / 180.0) * Math.PI / 180.0;
        const ct = Math.cos(this.c09NzRot), st = Math.sin(this.c09NzRot);
        return [this.c09NzCx + (s * st + t * ct) * this.c09NzSc, this.c09NzCy + (s * ct - t * st) * this.c09NzSc];
      }
      const south = latDeg < 0;
      let tri = this.c09Tris[3];
      for (let i = 0; i < this.c09Tris.length; i++) {
        const tr = this.c09Tris[i];
        if (tr.south === south && lonU >= tr.lo0 && lonU <= tr.lo1) { tri = tr; break; }
      }
      const span = tri.lo1 - tri.lo0;
      const dLam = ((lonU - tri.lo0) / span) * 90.0 * Math.PI / 180.0;
      const absPhi = Math.abs(latDeg) * Math.PI / 180.0;
      const cx = Math.cos(absPhi) * Math.cos(dLam);
      const cy = Math.cos(absPhi) * Math.sin(dLam);
      const cz = Math.sin(absPhi);
      const s = cx + cy + cz + 1e-12;
      const u = cx / s, v = cy / s, w = cz / s;
      const px = u * tri.A[0] + v * tri.B[0] + w * tri.C[0];
      const py = u * tri.A[1] + v * tri.B[1] + w * tri.C[1];
      return [this.c09Cx + px * this.c09Sc, this.c09Cy + py * this.c09Sc];
    }
    if (this.projection === "equal_earth") {
      const phi = latDeg * Math.PI / 180;
      let dlDeg = ((lonDeg - 15.0 + 540.0) % 360.0) - 180.0;
      const lam = dlDeg * Math.PI / 180;
      const th = Math.asin(Math.max(-1, Math.min(1, 0.86602540378 * Math.sin(phi))));
      const th2 = th * th, th6 = th2 * th2 * th2;
      const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796;
      const denom = 3 * (A1 + 3 * A2 * th2 + th6 * (7 * A3 + 9 * A4 * th2));
      const x = (2 * Math.sqrt(3) * lam * Math.cos(th)) / denom;
      const y = -th * (A1 + A2 * th2 + th6 * (A3 + A4 * th2));
      return [this.eeCx + x * this.eeScale, this.eeCy + y * this.eeScale];
    }
    // Octahedral Butterfly: 'waterman_pacific' (lon0=-10°W, unbroken Eurasia+Africa+Australia+Americas!)
    // or 'cahill' (lon0=-110°W, Atlantic butterfly)
    const lonStart = this.projection === "waterman_pacific" ? -10 : -110;
    let lonShift = ((lonDeg - lonStart) % 360 + 360) % 360; // [0..360)
    const k = Math.min(3, Math.floor(lonShift / 90));
    const dLam = (lonShift - k * 90) * Math.PI / 180;
    const south = latDeg < 0;
    const absPhi = Math.abs(latDeg) * Math.PI / 180;
    const cx = Math.cos(absPhi) * Math.cos(dLam);
    const cy = Math.cos(absPhi) * Math.sin(dLam);
    const cz = Math.sin(absPhi);
    const s = cx + cy + cz + 1e-12;
    const u = cx / s, v = cy / s, w = cz / s; // u->A, v->B, w->C (pole)
    const tri = this.cahillTris[k * 2 + (south ? 1 : 0)];
    const px = u * tri.A[0] + v * tri.B[0] + w * tri.C[0];
    const py = u * tri.A[1] + v * tri.B[1] + w * tri.C[1];
    return [this.cahillCx + px * this.cahillScale, this.cahillCy + py * this.cahillScale];
  }

  projToLatLon(px, py) {
    const g = this.world.grid;
    if (this.projection === "globe") {
      const R = this.rows * 0.46;
      const x = (px - this.cols * 0.5) / R;
      const y = -(py - this.rows * 0.5) / R;
      const rho = Math.hypot(x, y);
      if (rho > 1.0) return null; // Outside the 3D sphere -> space!
      const phi0 = this.globeLat * Math.PI / 180.0;
      const lam0 = this.globeLon * Math.PI / 180.0;
      if (rho < 1e-8) return [this.globeLat, this.globeLon];
      const c = Math.asin(Math.min(1.0, rho));
      const sinC = Math.sin(c), cosC = Math.cos(c);
      const phi = Math.asin(Math.max(-1, Math.min(1, cosC * Math.sin(phi0) + (y * sinC * Math.cos(phi0)) / rho)));
      const lam = lam0 + Math.atan2(x * sinC, rho * Math.cos(phi0) * cosC - y * Math.sin(phi0) * sinC);
      let lonDeg = (lam * 180.0 / Math.PI) % 360.0;
      if (lonDeg > 180.0) lonDeg -= 360.0;
      if (lonDeg < -180.0) lonDeg += 360.0;
      return [phi * 180.0 / Math.PI, lonDeg];
    }
    if (this.projection === "equirect") {
      if (px < 0 || px > this.cols - 1 || py < 0 || py > this.rows - 1) return null;
      return [
        g.lat0 + (py / (this.rows - 1)) * (g.lat1 - g.lat0),
        g.lon0 + (px / (this.cols - 1)) * (g.lon1 - g.lon0),
      ];
    }
    if (this.projection === "cahill_1909") {
      const x = (px - this.c09Cx) / this.c09Sc;
      const y = (py - this.c09Cy) / this.c09Sc;
      for (let ti = 0; ti < this.c09Tris.length; ti++) {
        const tri = this.c09Tris[ti];
        const ax = tri.A[0], ay = tri.A[1];
        const bx = tri.B[0], by = tri.B[1];
        const cx = tri.C[0], cy = tri.C[1];
        const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
        const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
        const w = 1 - u - v;
        if (u >= -1e-4 && v >= -1e-4 && w >= -1e-4) {
          const uu = Math.max(0, u), vv = Math.max(0, v), ww = Math.max(0, w);
          const norm = Math.hypot(uu, vv, ww) + 1e-12;
          const absLat = Math.asin(Math.min(1, ww / norm)) * 180.0 / Math.PI;
          const lat = tri.south ? -absLat : absLat;
          if (lat < -60.0 || lat > 82.0) continue;
          const dLam = Math.atan2(vv, uu) * 180.0 / Math.PI;
          const lon = tri.lo0 + dLam * ((tri.lo1 - tri.lo0) / 90.0);
          return [lat, lon];
        }
      }
      // Zero-shear New Zealand / Tasman lobe (+160°E..+185°E, loC=+174°E)
      const ndx = (px - this.c09NzCx) / this.c09NzSc;
      const ndy = (py - this.c09NzCy) / this.c09NzSc;
      const ct3 = Math.cos(this.c09NzRot), st3 = Math.sin(this.c09NzRot);
      const s3 = ndx * st3 + ndy * ct3;
      const t3 = ndx * ct3 - ndy * st3;
      const lat3 = -37.0 - s3 * 180.0 / Math.PI;
      if (lat3 >= -54.0 && lat3 <= -10.0) {
        const cphi3 = Math.max(0.15, Math.cos(lat3 * Math.PI / 180.0));
        const lonU3 = 174.0 + (t3 / cphi3) * 180.0 / Math.PI;
        if (lonU3 >= 160.0 && lonU3 <= 185.0) {
          return [lat3, lonU3 > 180.0 ? lonU3 - 360.0 : lonU3];
        }
      }
      return null;
    }
    if (this.projection === "equal_earth") {
      const x = (px - this.eeCx) / this.eeScale;
      const y = -(py - this.eeCy) / this.eeScale;
      const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796;
      let th = y / A1;
      for (let it = 0; it < 6; it++) {
        const t2 = th * th, t6 = t2 * t2 * t2;
        const fy = th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - y;
        const df = A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2);
        th -= fy / df;
      }
      if (Math.abs(th) > 1.05) return null;
      const sPhi = Math.sin(th) / 0.86602540378;
      if (Math.abs(sPhi) > 1.0) return null;
      const t2 = th * th, t6 = t2 * t2 * t2;
      const denom = 3 * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2));
      const lam = (x * denom) / (2 * Math.sqrt(3) * Math.cos(th));
      if (Math.abs(lam) > Math.PI) return null;
      const lon = ((lam * 180 / Math.PI + 15.0 + 540.0) % 360.0) - 180.0;
      return [Math.asin(sPhi) * 180 / Math.PI, lon];
    }
    // Cahill inverse: barycentric point-in-triangle across the 8 octants
    const x = (px - this.cahillCx) / this.cahillScale;
    const y = (py - this.cahillCy) / this.cahillScale;
    for (let ti = 0; ti < 8; ti++) {
      const tri = this.cahillTris[ti];
      const ax = tri.A[0], ay = tri.A[1];
      const bx = tri.B[0], by = tri.B[1];
      const cx = tri.C[0], cy = tri.C[1];
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
      const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
      const w = 1 - u - v;
      if (u >= -1e-4 && v >= -1e-4 && w >= -1e-4) {
        const uu = Math.max(0, u), vv = Math.max(0, v), ww = Math.max(0, w);
        const norm = Math.hypot(uu, vv, ww) + 1e-12;
        const absLat = Math.asin(Math.min(1, ww / norm)) * 180 / Math.PI;
        const lat = tri.south ? -absLat : absLat;
        const dLam = Math.atan2(vv, uu) * 180 / Math.PI;
        const lonStart = this.projection === "waterman_pacific" ? -10 : -110;
        let lon = lonStart + tri.k * 90 + dLam;
        if (lon > 180) lon -= 360;
        return [lat, lon];
      }
    }
    return null;
  }

  buildProjLut() {
    const N = this.rows * this.cols;
    this.projLut = new Int32Array(N).fill(-1);
    if (this.projection === "equirect") return;
    const g = this.world.grid;
    const invLon = (this.cols - 1) / (g.lon1 - g.lon0);
    const invLat = (this.rows - 1) / (g.lat1 - g.lat0);
    for (let py = 0; py < this.rows; py++) {
      const rowOff = py * this.cols;
      for (let px = 0; px < this.cols; px++) {
        const ll = this.projToLatLon(px, py);
        if (!ll) continue;
        const gx = Math.round((ll[1] - g.lon0) * invLon);
        const gy = Math.round((ll[0] - g.lat0) * invLat);
        if (gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows) {
          this.projLut[rowOff + px] = gy * this.cols + gx;
        }
      }
    }
  }

  projToScreen(px, py) {
    if (!Number.isFinite(px) || !Number.isFinite(py) || px < -50000 || py < -50000) return [NaN, NaN];
    const cx = this.canvas.width * 0.5, cy = this.canvas.height * 0.5;
    let sx = cx + (px - this.camX) * this.zoom;
    let sy = cy + (py - this.camY) * this.zoom;
    if (this.projection !== "globe" && this.mapRoll) {
      const rRad = this.mapRoll * Math.PI / 180;
      const dx = sx - cx, dy = sy - cy;
      sx = cx + dx * Math.cos(rRad) - dy * Math.sin(rRad);
      sy = cy + dx * Math.sin(rRad) + dy * Math.cos(rRad);
    }
    if (this.tiltDeg && this.tiltDeg < 89) {
      sy = cy + (sy - cy) * Math.sin(this.tiltDeg * Math.PI / 180);
    }
    return [sx, sy];
  }

  screenToProj(sx, sy) {
    const cx = this.canvas.width * 0.5, cy = this.canvas.height * 0.5;
    let sxAdj = sx, syAdj = sy;
    if (this.tiltDeg && this.tiltDeg < 89) {
      syAdj = cy + (syAdj - cy) / Math.sin(this.tiltDeg * Math.PI / 180);
    }
    if (this.projection !== "globe" && this.mapRoll) {
      const rRad = -(this.mapRoll * Math.PI / 180);
      const dx = sxAdj - cx, dy = syAdj - cy;
      sxAdj = cx + dx * Math.cos(rRad) - dy * Math.sin(rRad);
      syAdj = cy + dx * Math.sin(rRad) + dy * Math.cos(rRad);
    }
    return [this.camX + (sxAdj - cx) / this.zoom, this.camY + (syAdj - cy) / this.zoom];
  }

  gridToProj(gx, gy) {
    if (this.projection === "equirect") return [gx, gy];
    const g = this.world.grid;
    const lat = g.lat0 + (gy / (this.rows - 1)) * (g.lat1 - g.lat0);
    const lon = g.lon0 + (gx / (this.cols - 1)) * (g.lon1 - g.lon0);
    return this.latLonToProj(lat, lon);
  }

  // Convert screen <-> source lat/lon grid coordinates (inherits unified 2.5D tilt + roll from screenToProj / projToScreen!)
  screenToGrid(sx, sy) {
    const [px, py] = this.screenToProj(sx, sy);
    if (this.projection === "equirect") return [px, py];
    const ll = this.projToLatLon(px, py);
    if (!ll) return [-9999, -9999];
    const g = this.world.grid;
    return [
      ((ll[1] - g.lon0) / (g.lon1 - g.lon0)) * (this.cols - 1),
      ((ll[0] - g.lat0) / (g.lat1 - g.lat0)) * (this.rows - 1),
    ];
  }

  gridToScreen(gx, gy) {
    const [px, py] = this.gridToProj(gx, gy);
    return this.projToScreen(px, py);
  }

  getNodeName(nd, year) {
    if (!nd.nt || !nd.nt.length) return nd.name;
    let cur = nd.nt[0][1];
    for (const [sy, nm] of nd.nt) {
      if (year >= sy) cur = nm;
    }
    return cur;
  }

  getCityUrbanK(nid, year) {
    // Historically accurate, founding-gated Chandler/Morris/Hanson anchor curves (in thousands).
    // Returns 0 before founding and ramps realistically through Iron Age hill-forts / villages!
    const nd = this.world?.nodes?.[nid];
    if (nd) {
      const nm = nd.name.toLowerCase();
      const anchors = {
        rome: [[-950, 0], [-850, 2], [-750, 5], [-650, 12], [-500, 35], [-200, 180], [0, 650], [100, 950], [300, 700], [450, 220], [600, 35], [800, 28], [1100, 32], [1500, 58], [1700, 138], [1850, 175], [1900, 460], [1950, 1650], [2020, 2850]],
        constantinople: [[-660, 0], [-600, 3], [-400, 15], [330, 80], [500, 450], [750, 180], [1000, 350], [1300, 110], [1450, 50], [1600, 650], [1800, 570], [1900, 940], [1950, 1150], [2020, 15200]],
        athens: [[-1400, 0], [-1200, 3], [-800, 8], [-600, 22], [-500, 45], [-430, 155], [-200, 75], [100, 60], [500, 20], [1000, 15], [1500, 18], [1850, 32], [1920, 450], [2020, 3150]],
        paris: [[-250, 0], [-100, 3], [100, 12], [500, 25], [1000, 30], [1300, 210], [1500, 225], [1700, 510], [1850, 1310], [1900, 3330], [1950, 6280], [2020, 11000]],
        london: [[43, 0], [50, 4], [100, 35], [360, 42], [500, 3], [800, 10], [1000, 22], [1300, 75], [1500, 65], [1700, 575], [1800, 1050], [1850, 2320], [1900, 6480], [1950, 8360], [2020, 9300]],
        londinium: [[43, 0], [50, 4], [100, 35], [360, 42], [500, 3], [800, 10], [1000, 22], [1300, 75], [1500, 65], [1700, 575], [1800, 1050], [1850, 2320], [1900, 6480], [1950, 8360], [2020, 9300]],
        cairo: [[-3100, 0], [-2600, 25], [-1500, 45], [100, 60], [641, 80], [700, 120], [1000, 175], [1300, 400], [1500, 320], [1800, 260], [1900, 595], [1950, 2490], [2020, 20900]],
        damascus: [[-2500, 0], [-1500, 10], [-1000, 20], [100, 55], [700, 120], [1000, 95], [1300, 110], [1500, 65], [1800, 90], [1900, 155], [1950, 360], [2020, 2400]],
        "xi'an": [[-1100, 0], [-1000, 25], [-400, 90], [-200, 250], [100, 180], [700, 950], [900, 120], [1300, 95], [1500, 120], [1800, 220], [1950, 750], [2020, 8200]],
        "chang'an": [[-1100, 0], [-1000, 25], [-400, 90], [-200, 250], [100, 180], [700, 950], [900, 120], [1300, 95], [1500, 120], [1800, 220], [1950, 750], [2020, 8200]],
        baghdad: [[762, 0], [770, 80], [850, 950], [1000, 850], [1258, 90], [1500, 55], [1800, 95], [1950, 580], [2020, 7200]],
        beijing: [[-1050, 0], [-500, 15], [100, 25], [1000, 60], [1300, 420], [1500, 670], [1700, 750], [1850, 1650], [1950, 2100], [2020, 20500]],
        kyoto: [[794, 0], [810, 50], [1000, 175], [1400, 200], [1600, 350], [1850, 375], [1950, 1100], [2020, 1450]],
        tokyo: [[1457, 0], [1500, 5], [1590, 20], [1600, 80], [1720, 1050], [1850, 1150], [1900, 1500], [1950, 6300], [2020, 37000]],
        edo: [[1457, 0], [1500, 5], [1590, 20], [1600, 80], [1720, 1050], [1850, 1150], [1900, 1500], [1950, 6300], [2020, 37000]],
        delhi: [[-1000, 0], [-500, 12], [100, 20], [1100, 40], [1200, 80], [1350, 320], [1650, 500], [1800, 150], [1950, 1400], [2020, 30000]],
        alexandria: [[-331, 0], [-300, 120], [0, 420], [200, 380], [650, 120], [1200, 45], [1800, 15], [1950, 1040], [2020, 5300]],
        cordoba: [[-200, 0], [-100, 10], [100, 45], [800, 160], [1000, 450], [1300, 55], [1600, 45], [1950, 165], [2020, 325]],
        venice: [[450, 0], [600, 5], [800, 25], [1100, 65], [1300, 115], [1500, 120], [1700, 140], [1950, 315], [2020, 260]],
        samarkand: [[-700, 0], [-500, 12], [-300, 35], [700, 95], [1000, 160], [1400, 150], [1800, 45], [1950, 160], [2020, 550]],
        tenochtitlan: [[1325, 0], [1350, 18], [1500, 220], [1600, 75], [1800, 130], [1950, 3050], [2020, 21800]],
        angkor: [[880, 0], [900, 45], [1150, 750], [1350, 280], [1450, 15], [1950, 15], [2020, 140]],
      };
      const pts = anchors[nm];
      if (pts) {
        if (year <= pts[0][0]) return pts[0][1];
        if (year >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
        for (let i = 0; i < pts.length - 1; i++) {
          if (year >= pts[i][0] && year <= pts[i + 1][0]) {
            const t = (year - pts[i][0]) / Math.max(1, pts[i + 1][0] - pts[i][0]);
            return pts[i][1] * (1 - t) + pts[i + 1][1] * t;
          }
        }
      }
    }
    const cp = this.world.city_pop;
    if (!cp || !cp.years) return 10;
    const yrs = cp.years;
    const fy = (nd && nd.fy !== undefined) ? nd.fy : -3000;
    if (year < fy) return 0;
    if (year <= yrs[0]) {
      const p0 = cp.urb_k[0][nid] || 2;
      if (fy < yrs[0]) {
        const t = Math.max(0, Math.min(1, (year - fy) / Math.max(80, yrs[0] - fy)));
        return 1.5 + (p0 - 1.5) * Math.pow(t, 1.35);
      }
      return p0;
    }
    if (year >= yrs[yrs.length - 1]) {
      const last = cp.urb_k[yrs.length - 1][nid] || 5;
      return year > 2020 ? last * (1 + Math.min(0.6, (year - 2020) * 0.004)) : last;
    }
    let lo = 0;
    while (lo + 1 < yrs.length && yrs[lo + 1] < year) lo++;
    const t = (year - yrs[lo]) / Math.max(1, yrs[lo + 1] - yrs[lo]);
    return cp.urb_k[lo][nid] * (1 - t) + cp.urb_k[lo + 1][nid] * t;
  }

  // Regional architectural vernacular (7 distinct historical building traditions)
  getCityStyle(nd) {
    const m = nd.macro || "";
    if (/Central Asia|Tarim|Iran|Persia|Near East|Arabia|Levant|Egypt|Maghreb|Anatolia/i.test(m)) return "islamic";
    if (/China|East Asia|Japan|Korea/i.test(m)) return "eastasia";
    if (/India|South Asia/i.test(m)) return "southasia";
    if (/Southeast Asia/i.test(m)) return "seasia";
    if (/Africa/i.test(m)) return "african";
    if (/Italy|Greece|Iberia|Balkans|Mesoamerica|South America/i.test(m) || (nd.lat < 45 && nd.lon > -12 && nd.lon < 32)) return "mediterranean";
    return "nweurope";
  }

  // Smooth historical diffusion of industrial (brick/iron/rail) & modern (concrete/steel/glass) technology
  // instead of a sudden global 1850 flip!
  getCityTechLevel(nd, year) {
    const m = nd.macro || "";
    const lat = nd.lat ?? 35, lon = nd.lon ?? 20;
    let indStart = 1895, modStart = 1955, cbdStart = 1988;
    if (/Britain|France|Germany|Low Countries|North America|Oceania/i.test(m) || (lon >= -10 && lon <= 16 && lat >= 46 && lat <= 60)) {
      indStart = 1790; modStart = 1915; cbdStart = 1958;
    } else if (/Europe|Italy|Greece|Iberia|Balkans|Russia|Japan/i.test(m)) {
      indStart = 1840; modStart = 1930; cbdStart = 1972;
    } else if (/South America|Mesoamerica|Anatolia|Levant|Egypt/i.test(m)) {
      indStart = 1870; modStart = 1945; cbdStart = 1978;
    } else if (/China|Korea|India|Southeast Asia|Iran|Central Asia/i.test(m)) {
      indStart = 1885; modStart = 1952; cbdStart = 1982;
    } else if (/Africa/i.test(m)) {
      indStart = 1905; modStart = 1962; cbdStart = 1990;
    }
    // Coastal/maritime ports receive industrial & modernist diffusion ~25 years earlier than deep interior
    if (nd.port === 1) { indStart -= 24; modStart -= 16; cbdStart -= 10; }
    const smooth = (y, y0, span) => {
      const t = Math.max(0, Math.min(1, (y - y0) / span));
      return t * t * (3 - 2 * t);
    };
    return {
      ind: smooth(year, indStart, 65),
      mod: smooth(year, modStart, 65),
      cbd: smooth(year, cbdStart, 35),
    };
  }

  // Geographically-grounded, non-radial lot layout: expands along rivers, harbour crescents, valleys & real trunk roads!
  getCityLotPlan(nd) {
    if (this.cityLotCache.has(nd.id)) return this.cityLotCache.get(nd.id);
    const maxH = 10;
    const seed = nd.id * 97 + 13;
    const angles = this.cityAngles[nd.id] || [];
    const cGx = Math.min(this.cols - 1, Math.max(0, Math.round(nd.gx)));
    const cGy = Math.min(this.rows - 1, Math.max(0, Math.round(nd.gy)));
    const baseElev = this.terrain[(cGy * this.cols + cGx) * 4 + 1];

    const lots = [];
    for (let dy = -maxH; dy <= maxH; dy++) {
      for (let dx = -maxH; dx <= maxH; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dist > maxH + 0.5) continue;
        // Sample local terrain (scaled smoothly around city center)
        const cgx = Math.min(this.cols - 1, Math.max(0, Math.round(nd.gx + dx * 0.24)));
        const cgy = Math.min(this.rows - 1, Math.max(0, Math.round(nd.gy + dy * 0.24)));
        const ti = (cgy * this.cols + cgx) * 4;
        const b = this.terrain[ti];
        const elev = this.terrain[ti + 1];
        const riv = this.terrain[ti + 2];
        const rough = this.terrain[ti + 3];
        if (b <= 1) continue; // never build on open sea

        // Check immediate neighbours for shoreline / riverbank adjacency
        let nearSea = false, nearRiv = (b === 2 || riv > 125);
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ngx = Math.min(this.cols - 1, Math.max(0, cgx + ox));
          const ngy = Math.min(this.rows - 1, Math.max(0, cgy + oy));
          const nb = this.terrain[(ngy * this.cols + ngx) * 4];
          if (nb <= 1) nearSea = true;
          if (nb === 2) nearRiv = true;
        }

        // Steep cliff / mountain barrier resists urban sprawl
        const elevDelta = Math.max(0, elev - baseElev);
        if (dist > 2.2 && (rough > 205 || elevDelta > 42)) continue;

        // Alignment with real incoming trunk roads/rail corridors -> organic ribbon sprawl!
        let roadAlign = 0;
        if (dist > 0.5 && angles.length) {
          const ux = dx / dist, uy = dy / dist;
          for (let k = 0; k < angles.length; k++) {
            const dot = ux * angles[k][0] + uy * angles[k][1];
            if (dot > roadAlign) roadAlign = dot;
          }
        }
        const onRoad = roadAlign > 0.90 && dist > 0.8;

        // Effective geographic growth cost (lower = built earlier in history!)
        let cost = dist;
        if (nearRiv) cost -= 1.65;                         // Riverbank linear growth (Thames, Nile, Tigris, Seine)
        if (nd.port === 1 && nearSea) cost -= 1.45;        // Waterfront crescent growth
        cost -= 1.85 * (roadAlign * roadAlign);            // Ribbon sprawl along real highways & rail lines
        cost += (rough / 255.0) * 2.4 + (elevDelta / 50.0) * 2.2; // Avoid steep hills/ridges
        cost += (hash2(dx + seed, dy, 5) - 0.5) * 1.15;    // Organic irregular neighbourhood parcels

        lots.push({ dx, dy, dist, cost, nearRiv, nearSea, onRoad, isRiverTile: b === 2 });
      }
    }
    lots.sort((a, b) => a.cost - b.cost);
    this.cityLotCache.set(nd.id, lots);
    return lots;
  }

  // True top-down Google-Earth satellite orthographic pixel-art building (NW sun, SE cast shadow!)
  drawPixelBuilding(ctx, x, y, w, h, style, lotEra, seedVal, onMainAve) {
    const p = Math.max(1, Math.round(w / 6));

    if (lotEra === "cbd") {
      // High-rise tower from satellite: long crisp SE ground shadow + steel/glass roof deck + sunlit NW rim
      const sh = p * (2 + Math.floor(seedVal * 3));
      ctx.fillStyle = "rgba(8, 12, 20, 0.52)";
      ctx.fillRect(x + sh, y + sh, w, h);
      ctx.fillStyle = seedVal > 0.5 ? "#475569" : "#3b4859";
      ctx.fillRect(x, y, w, h);
      // Sunlit NW roof parapet & rooftop mechanical penthouse
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(x, y, w, p);
      ctx.fillRect(x, y, p, h);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(x + p * 2, y + p * 2, Math.max(2, w - p * 4), Math.max(2, h - p * 4));
      if (seedVal > 0.6) {
        ctx.fillStyle = "#bae6fd"; // glass skylight atrium
        ctx.fillRect(x + p * 2, y + p * 2, Math.max(1, Math.round(w * 0.3)), Math.max(1, Math.round(h * 0.3)));
      }
      return;
    }

    if (lotEra === "modern") {
      // Satellite modern residential/industrial block: crisp SE shadow, concrete/white roof + tiny green yard tree
      ctx.fillStyle = "rgba(10, 14, 22, 0.40)";
      ctx.fillRect(x + p, y + p, w, h);
      const isWarehouse = seedVal > 0.80;
      const roofCol = isWarehouse
        ? "#dce3ec"
        : ((style === "islamic" || style === "mediterranean" || style === "southasia")
          ? (seedVal > 0.5 ? "#c8b9a4" : "#b8a894")
          : (seedVal > 0.5 ? "#9aa5b4" : "#7e8a9a"));
      ctx.fillStyle = roofCol;
      ctx.fillRect(x, y, w, h);
      // Sunlit NW edge + shaded SE edge
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(x, y, w, p);
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      ctx.fillRect(x, y + h - p, w, p);
      // Suburban greenery pixel beside non-warehouse roofs
      if (!isWarehouse && seedVal < 0.45 && w >= 5) {
        ctx.fillStyle = "#3f7a44";
        ctx.fillRect(x + w - p * 2, y + h - p * 2, p * 2, p * 2);
      }
      return;
    }

    // Ground cast shadow (SE direction)
    ctx.fillStyle = "rgba(10, 14, 22, 0.38)";
    ctx.fillRect(x + p, y + p, w, h);

    if (lotEra === "industrial") {
      // Top-down 19th-century pitched slate/brick terrace roof (sunlit NW slope + dark SE slope + bright ridge)
      ctx.fillStyle = seedVal > 0.45 ? "#5a6370" : "#7d493c"; // sunlit NW slope
      ctx.fillRect(x, y, w, Math.ceil(h * 0.5));
      ctx.fillStyle = seedVal > 0.45 ? "#3c434d" : "#593229"; // shaded SE slope
      ctx.fillRect(x, y + Math.ceil(h * 0.5), w, Math.floor(h * 0.5));
      ctx.fillStyle = "#94a3b8"; // roof ridge line
      ctx.fillRect(x, y + Math.floor(h * 0.48), w, Math.max(1, p));
      return;
    }

    if (style === "islamic" || style === "african") {
      // Authentic satellite signature: hollow square mudbrick/sandstone courtyard compound!
      ctx.fillStyle = style === "african" ? (seedVal > 0.5 ? "#c47d56" : "#b06b48") : (seedVal > 0.5 ? "#dfc89d" : "#cfb080");
      ctx.fillRect(x, y, w, h);
      // Recessed shaded central courtyard
      if (w >= 5 && h >= 5) {
        ctx.fillStyle = style === "african" ? "#6e3e28" : "#7a5e40";
        ctx.fillRect(x + p, y + p, Math.max(2, w - p * 2), Math.max(2, h - p * 2));
        // Tiny courtyard shadow edge on NW inner wall
        ctx.fillStyle = "rgba(15, 10, 6, 0.45)";
        ctx.fillRect(x + p, y + p, Math.max(2, w - p * 2), Math.max(1, p));
      }
      if (onMainAve) {
        ctx.fillStyle = seedVal > 0.5 ? "#d96b43" : "#2a9d8f"; // bazaar canopy along street
        ctx.fillRect(x, y + h - p, w, p);
      }
    } else if (style === "eastasia") {
      // Authentic satellite siheyuan: grey curved-tile courtyard square with inner garden tree!
      ctx.fillStyle = "#525e70";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#7a8799"; // sunlit NW eaves
      ctx.fillRect(x, y, w, p);
      ctx.fillRect(x, y, p, h);
      if (w >= 5 && h >= 5) {
        ctx.fillStyle = "#3a4538"; // shaded inner courtyard
        ctx.fillRect(x + p, y + p, Math.max(2, w - p * 2), Math.max(2, h - p * 2));
        if (seedVal > 0.5) {
          ctx.fillStyle = "#4d7c4a"; // courtyard tree
          ctx.fillRect(x + Math.round(w * 0.4), y + Math.round(h * 0.4), Math.max(1, p), Math.max(1, p));
        }
      }
    } else {
      // Top-down pitched roof (Mediterranean terracotta, NW Europe slate/brown-tile, South/SE Asia ochre/timber)
      const [sunCol, shadCol, ridgeCol] = style === "nweurope"
        ? (seedVal > 0.45 ? ["#8c5040", "#5e3429", "#b37462"] : ["#635d56", "#423e39", "#857e75"])
        : (style === "southasia" || style === "seasia")
          ? ["#c97848", "#8f4e2a", "#e39b6b"]
          : (seedVal > 0.5 ? ["#cf6242", "#943e27", "#e88a68"] : ["#b85437", "#803420", "#d97859"]);
      ctx.fillStyle = sunCol;
      ctx.fillRect(x, y, w, Math.ceil(h * 0.52));
      ctx.fillStyle = shadCol;
      ctx.fillRect(x, y + Math.ceil(h * 0.52), w, Math.floor(h * 0.48));
      ctx.fillStyle = ridgeCol;
      ctx.fillRect(x, y + Math.floor(h * 0.48), w, Math.max(1, p));
    }
  }

  // Data-constrained historical centerpiece landmark sprite
  drawPixelLandmark(ctx, sx, sy, cSz, style, era, hist) {
    const p = Math.max(1, Math.round(cSz / 8));
    const cx = Math.round(sx - cSz / 2);
    const cy = Math.round(sy - cSz / 2);

    // Base plaza
    ctx.fillStyle = "#26303d";
    ctx.fillRect(cx - p, cy - p, cSz + p * 2, cSz + p * 2);

    if (era === "modern") {
      // Glass & steel civic skyscraper
      const th = Math.round(cSz * 1.45);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx + p, cy - Math.round(cSz * 0.45), cSz - p * 2, th);
      ctx.fillStyle = "#38bdf8";
      for (let wy = cy - Math.round(cSz * 0.3); wy < cy + cSz - p; wy += p * 2) {
        ctx.fillRect(cx + p * 2, wy, cSz - p * 4, p);
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(Math.round(sx - p * 0.5), cy - Math.round(cSz * 0.75), p, Math.round(cSz * 0.35));
    } else if (hist && hist.ha > 0 && era === "antiquity") {
      // Historical Roman Amphitheatre / Forum (Hanson 2016)
      ctx.fillStyle = "#d6ccc2";
      ctx.beginPath();
      ctx.ellipse(sx, sy, cSz * 0.62, cSz * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e9c46a"; // arena sand
      ctx.beginPath();
      ctx.ellipse(sx, sy, cSz * 0.36, cSz * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if ((hist && hist.m && era !== "antiquity") || (style === "islamic" && era !== "antiquity")) {
      // Grand Mosque / Madrasa: sandstone courtyard, turquoise dome, twin minarets
      ctx.fillStyle = "#e6ccb2";
      ctx.fillRect(cx, cy, cSz, cSz);
      // Turquoise dome
      ctx.fillStyle = "#2ec4b6";
      ctx.fillRect(cx + p * 2, cy + p, cSz - p * 4, cSz - p * 3);
      ctx.fillStyle = "#72efdd";
      ctx.fillRect(cx + p * 3, cy, cSz - p * 6, p * 2);
      // Twin minarets
      ctx.fillStyle = "#d4a373";
      ctx.fillRect(cx - p, cy - p * 3, p * 2, cSz + p * 2);
      ctx.fillRect(cx + cSz - p, cy - p * 3, p * 2, cSz + p * 2);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(cx - p, cy - p * 4, p * 2, p);
      ctx.fillRect(cx + cSz - p, cy - p * 4, p * 2, p);
    } else if ((hist && hist.t) || style === "eastasia") {
      // Imperial Palace / Pagoda (multi-tiered crimson + gold roof)
      ctx.fillStyle = "#d6ccc2";
      ctx.fillRect(cx, cy + p, cSz, cSz - p);
      ctx.fillStyle = "#9b2226";
      ctx.fillRect(cx + p, cy, cSz - p * 2, cSz - p * 2);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(cx - p, cy + p, cSz + p * 2, p * 2);
      ctx.fillRect(cx + p, cy - p * 2, cSz - p * 2, p * 2);
      ctx.fillRect(cx + p * 3, cy - p * 4, Math.max(p * 2, cSz - p * 6), p * 2);
    } else if ((hist && hist.c) || style === "europe") {
      // Cathedral / Diocese Church with stone bell tower
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(cx, cy + p, cSz, cSz - p);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx + p * 2, cy - p * 3, Math.max(p * 2, cSz - p * 4), cSz + p * 2);
      ctx.fillStyle = "#f4a261"; // rose window
      ctx.fillRect(Math.round(sx - p), cy + p * 2, p * 2, p * 2);
      ctx.fillStyle = "#fef08a"; // spire/cross tip
      ctx.fillRect(Math.round(sx - p * 0.5), cy - p * 5, p, p * 2);
    } else {
      // Ancient stone Citadel / Keep
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(cx, cy, cSz, cSz);
      ctx.fillStyle = "#e9c46a";
      ctx.fillRect(cx + p * 2, cy + p * 2, cSz - p * 4, cSz - p * 4);
    }
  }

  // Fine-grained Google-Earth satellite "spidery conurbation spore" sprite (cached 128x128 offscreen canvas!)
  // Produces high-frequency 1px roof/street/park grain, fractal corridor tendrils & satellite spores,
  // preserving city-specific historic Old Town roof palettes (Paris zinc/slate, Rome terracotta, Baghdad ochre, etc.)
  getCitySporeSprite(nd, urbK, curYear) {
    const eraBucket = Math.floor(curYear / 40);
    const urbBucket = Math.round(Math.log1p(Math.max(urbK, 1)) * 3);
    const key = `${nd.id}_${eraBucket}_${urbBucket}`;
    if (this.citySporeCache.has(key)) return this.citySporeCache.get(key);
    if (this.citySporeCache.size > 220) this.citySporeCache.clear();

    const S = 128;
    const half = S * 0.5;
    const cv = document.createElement("canvas");
    cv.width = S; cv.height = S;
    const cctx = cv.getContext("2d");
    const img = cctx.createImageData(S, S);
    const d = img.data;

    const style = this.getCityStyle(nd);
    const tech = this.getCityTechLevel(nd, curYear);
    const nm = (nd.name || "").toLowerCase();
    const seed = nd.id * 131 + 17;
    const angles = this.cityAngles[nd.id] || [];

    // Era-accurate architectural roof palettes (e.g. Roman terracotta -> Medieval timber/clay -> 1853+ Haussmann zinc for Paris!)
    let coreRgb1, coreRgb2;
    if (style === "mediterranean") {
      coreRgb1 = [212, 118, 82]; coreRgb2 = [188, 98, 66];
    } else if (style === "islamic" || style === "african") {
      coreRgb1 = [224, 200, 162]; coreRgb2 = [202, 178, 138];
    } else if (style === "eastasia") {
      coreRgb1 = [120, 128, 140]; coreRgb2 = [142, 148, 158];
    } else if (style === "southasia" || style === "seasia") {
      coreRgb1 = [208, 148, 106]; coreRgb2 = [184, 126, 88];
    } else if (curYear < 500) {
      // Roman Antiquity across Gaul, Britain, Rhineland: warm Roman terracotta tile & limestone!
      coreRgb1 = [196, 122, 86]; coreRgb2 = [180, 152, 122];
    } else if (curYear < 1620) {
      // Medieval Northern Europe (Paris, London, Chartres, Sens, Cologne): cohesive warm timber, clay tile & oak/limestone!
      coreRgb1 = [166, 124, 92]; coreRgb2 = [148, 132, 112];
    } else if (curYear < 1850) {
      // Early Modern: gradual slate & red clay-tile / brick mix across Northern France, Britain & Low Countries
      coreRgb1 = [156, 124, 106]; coreRgb2 = [136, 138, 144];
    } else if (/paris|lyon|bordeaux|brussels/.test(nm)) {
      // Post-1850 Haussmannian remodeling: iconic zinc-grey mansards & pale limestone boulevards!
      coreRgb1 = [136, 146, 160]; coreRgb2 = [156, 164, 174];
    } else if (/london|york|edinburgh|manchester|amsterdam/.test(nm)) {
      coreRgb1 = [152, 122, 114]; coreRgb2 = [128, 134, 142];
    } else {
      coreRgb1 = [174, 118, 94]; coreRgb2 = [142, 134, 128];
    }

    // Crisp cool mineral-grey / silver-concrete modern satellite conurbation palette
    const modRgb1 = (style === "islamic" || style === "mediterranean" || style === "southasia")
      ? [194, 186, 174] : [162, 168, 176];
    const modRgb2 = (style === "islamic" || style === "mediterranean" || style === "southasia")
      ? [170, 164, 154] : [132, 138, 148];

    // Fixed physical world-scale sprite (128x128 px = 1.65 grid cells ~ 36 km x 36 km):
    // The historic Old Town core stays FIXED in place (never ballooning like a scaled sprite!),
    // while 19th/20th-century industrial & suburban rings organically grow outward along real roads & topography!
    const preUrb = curYear > 1800 ? this.getCityUrbanK(nd.id, 1750) : urbK;
    const isHistoricEra = tech.mod < 0.25 && tech.ind < 0.25;
    const coreR = Math.max(4.5, Math.min(13.5, 3.8 + Math.pow(Math.max(preUrb, 1), 0.30) * 1.6));
    const maxR = isHistoricEra
      ? coreR * 1.08
      : Math.max(coreR + 1.5, Math.min(48, 4.2 + Math.pow(Math.max(urbK, 1), 0.34) * (1.8 + tech.ind * 1.1 + tech.mod * 1.6)));

    // Detached satellite-town spores ONLY emerge as industrial/modern conurbations expand (never muddy smudges in medieval!)
    const nSpores = isHistoricEra ? 0 : Math.min(14, Math.floor(3 + Math.log1p(urbK) * 1.4));
    const spores = [];
    for (let k = 0; k < nSpores; k++) {
      let ang;
      if (angles.length && k < angles.length * 2) {
        const a = angles[k % angles.length];
        ang = Math.atan2(a[1], a[0]) + (hash2(seed, k, 19) - 0.5) * 0.42;
      } else {
        ang = hash2(seed, k, 23) * Math.PI * 2;
      }
      const sr = maxR * (0.58 + 0.52 * hash2(seed, k, 29));
      const sRad = 2.2 + 4.8 * hash2(seed, k, 37) * Math.min(1.0, 0.35 + tech.mod * 0.75);
      spores.push([Math.cos(ang) * sr, Math.sin(ang) * sr, sRad]);
    }

    // Smooth value noise helper for organic fungal/spidery boundary (zero blocky squares!)
    const sNoise = (x, y, freq) => {
      const fx = x * freq, fy = y * freq;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy;
      const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty);
      const n00 = hash2(ix + seed, iy, 61), n10 = hash2(ix + 1 + seed, iy, 61);
      const n01 = hash2(ix + seed, iy + 1, 61), n11 = hash2(ix + 1 + seed, iy + 1, 61);
      return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
    };

    for (let py = 0; py < S; py++) {
      const dy = py - half;
      for (let px = 0; px < S; px++) {
        const dx = px - half;
        const dist = Math.hypot(dx, dy);
        if (dist > half - 2) continue;

        // Check real local sea & steep-mountain mask at exact physical scale (128 px = 1.65 grid cells)
        const cgx = Math.min(this.cols - 1, Math.max(0, Math.round(nd.gx + (dx * 1.65 / S))));
        const cgy = Math.min(this.rows - 1, Math.max(0, Math.round(nd.gy + (dy * 1.65 / S))));
        const bLocal = this.terrain[(cgy * this.cols + cgx) * 4];
        if (bLocal <= 1) continue;

        // Directional spider-arm boost along real incoming highways/rails + organic multi-octave noise
        let arm = 0;
        if (dist > 2 && angles.length) {
          const ux = dx / dist, uy = dy / dist;
          for (let k = 0; k < angles.length; k++) {
            const dot = ux * angles[k][0] + uy * angles[k][1];
            if (dot > 0.72) {
              const a = (dot - 0.72) / 0.28;
              if (a * a > arm) arm = a * a;
            }
          }
        }
        const nLow = sNoise(dx, dy, 0.085);
        const nMid = sNoise(dx + 31, dy - 17, 0.21);
        const effR = maxR * (0.58 + 0.56 * nLow + 0.24 * nMid + arm * (0.42 + 0.35 * tech.ind));

        // Distance to nearest detached satellite-town spore
        let sporeDens = 0;
        for (let k = 0; k < spores.length; k++) {
          const s = spores[k];
          const sd = Math.hypot(dx - s[0], dy - s[1]) / (s[2] * (0.75 + 0.55 * nMid));
          if (sd < 1.0) {
            const v = 1.0 - sd;
            if (v > sporeDens) sporeDens = v;
          }
        }

        const mainDens = Math.max(0, 1.0 - dist / Math.max(4, effR));
        const dens = Math.max(mainDens, sporeDens * 0.85);
        // Medieval/ancient cities have a CRISP walled edge (no muddy semi-transparent outer smudge!)
        if (isHistoricEra && dens < 0.24) continue;
        if (dens <= 0.08) continue;

        // High-frequency 1px satellite speckle (roofs, dark street veins, tiny green park/yard wedges!)
        const hGrain = hash2(px + seed, py, 73);
        const hSpec = hash2(px * 2 + seed, py * 2, 89);

        // Modern periphery breaks up into wispy speckled suburban spores; medieval stays crisp inside walls!
        if (!isHistoricEra && dens < 0.42 && hGrain > dens * 2.15) continue;

        // Determine if inside preserved historic Old Town core vs modern outer conurbation
        const inCore = isHistoricEra || (dist < coreR * (0.78 + 0.40 * nLow));
        const modernMix = inCore
          ? Math.max(0, (tech.mod - 0.55) * 0.55 * (hSpec > 0.65 ? 1 : 0))
          : Math.min(1.0, tech.ind * 0.5 + tech.mod * 0.75);

        let r, g, b;
        // Thin dark arterial street/avenue veins inside dense urban fabric
        const onStreetVein = (arm > 0.68 && dist < effR * 0.92 && nMid > 0.48) || (dens > 0.55 && ((px + py) % 6 === 0) && hGrain < 0.30);
        if (onStreetVein) {
          r = 72; g = 74; b = 78;
        } else if (!inCore && tech.mod > 0.45 && hSpec > 0.90 && dens > 0.28) {
          // Bright white satellite warehouse / industrial / commercial flat roof pocket!
          r = 224; g = 228; b = 234;
        } else if (!inCore && hGrain < 0.16 && dens < 0.68) {
          // Urban park / tree-lined boulevard green wedge
          r = 72; g = 104; b = 66;
        } else {
          const c1 = hSpec > 0.5 ? coreRgb1 : coreRgb2;
          const m1 = hSpec > 0.5 ? modRgb1 : modRgb2;
          r = c1[0] * (1 - modernMix) + m1[0] * modernMix;
          g = c1[1] * (1 - modernMix) + m1[1] * modernMix;
          b = c1[2] * (1 - modernMix) + m1[2] * modernMix;
          const jit = (hGrain - 0.5) * 32;
          r += jit; g += jit; b += jit * 0.9;
        }

        // Crisp pale stone medieval city wall perimeter (sharp clean edge separating town from green countryside!)
        if (tech.mod < 0.45 && Math.abs(dist - coreR * (0.78 + 0.30 * nLow)) < 1.25) {
          r = 208; g = 200; b = 184;
        }

        const a = isHistoricEra ? 245 : Math.min(242, Math.round(Math.min(1.0, dens * 2.8) * 240));
        const idx = (py * S + px) * 4;
        d[idx] = Math.max(0, Math.min(255, r | 0));
        d[idx + 1] = Math.max(0, Math.min(255, g | 0));
        d[idx + 2] = Math.max(0, Math.min(255, b | 0));
        d[idx + 3] = a;
      }
    }
    cctx.putImageData(img, 0, 0);
    this.citySporeCache.set(key, cv);
    return cv;
  }

  // Fixed physical world-scale urban window (1.65 grid cells ~ 36 km across):
  // NEVER stretches or enlarges the historic core — new industrial/suburban structure grows organically outward!
  drawProceduralCity(ctx, nd, sx, sy, urbK, curYear) {
    if (this.isSynth && this.isSynth[nd.id]) return;
    const sprite = this.getCitySporeSprite(nd, urbK, curYear);
    // Hide oversized macro city sprite once true-scale OSM city plan takes over (zero Minecraft-block clash!)
    if (this.zoom >= 240 && this.osmOldTowns && this.osmOldTowns[nd.name.toLowerCase()]) return;
    const dispSz = this.zoom * 1.65;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = this.zoom < 30;
    ctx.drawImage(sprite, Math.round(sx - dispSz * 0.5), Math.round(sy - dispSz * 0.5), Math.round(dispSz), Math.round(dispSz));
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  // Draw crisp pixel-art tree sprites by biome species
  drawPixelTree(ctx, sx, sy, px, biome) {
    const p = Math.max(1, Math.round(px));
    if (biome === 8) {
      // Boreal / Montane Conifer (pointed pine)
      ctx.fillStyle = "#3e2a1d";
      ctx.fillRect(sx, sy + p * 2, p, p);
      ctx.fillStyle = "#1d4732";
      ctx.fillRect(sx - p, sy + p, p * 3, p);
      ctx.fillStyle = "#295e43";
      ctx.fillRect(sx - p, sy, p * 3, p);
      ctx.fillStyle = "#3a7d58";
      ctx.fillRect(sx, sy - p, p, p);
    } else if (biome === 7) {
      // Temperate Broadleaf (rounded oak)
      ctx.fillStyle = "#4d3321";
      ctx.fillRect(sx, sy + p * 2, p, p);
      ctx.fillStyle = "#2d5c28";
      ctx.fillRect(sx - p, sy + p, p * 3, p);
      ctx.fillStyle = "#438237";
      ctx.fillRect(sx - p, sy, p * 3, p);
      ctx.fillStyle = "#5ea348";
      ctx.fillRect(sx, sy - p, p, p);
    } else if (biome === 6) {
      // Mediterranean Cypress + Olive
      ctx.fillStyle = "#4a3828";
      ctx.fillRect(sx, sy + p * 2, p, p);
      ctx.fillStyle = "#2b4d32";
      ctx.fillRect(sx, sy - p, p, p * 3);
      ctx.fillStyle = "#7a9464";
      ctx.fillRect(sx + p, sy + p, p, p);
    } else if (biome === 9) {
      // Tropical Palm / Jungle canopy
      ctx.fillStyle = "#5a3d28";
      ctx.fillRect(sx, sy + p, p, p * 2);
      ctx.fillStyle = "#1b6b36";
      ctx.fillRect(sx - p, sy, p * 3, p);
      ctx.fillStyle = "#2ea34e";
      ctx.fillRect(sx - p, sy - p, p, p);
      ctx.fillRect(sx + p, sy - p, p, p);
      ctx.fillRect(sx, sy - p, p, p);
    } else if (biome === 4) {
      // Steppe scrub tuft
      ctx.fillStyle = "#8a8547";
      ctx.fillRect(sx - p, sy + p, p, p);
      ctx.fillRect(sx + p, sy + p, p, p);
      ctx.fillStyle = "#a89f59";
      ctx.fillRect(sx, sy, p, p);
    } else if (biome === 3) {
      // Desert dune ridge
      ctx.fillStyle = "#c9a563";
      ctx.fillRect(sx - p, sy + p, p * 3, p);
      ctx.fillStyle = "#e4c88c";
      ctx.fillRect(sx, sy, p * 2, p);
    } else if (biome === 11) {
      // Alpine mountain peak with snow cap
      ctx.fillStyle = "#7c8591";
      ctx.fillRect(sx - p, sy + p, p * 3, p);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(sx - p, sy, p * 3, p);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx, sy - p, p, p);
    }
  }

  // Google-Earth-style satellite micro-terrain that rewinds agricultural deforestation & land use backward through time!
  renderProceduralMicro(ctx, x0, y0, x1, y1) {
    const sub = this.zoom >= 16 ? 8 : 4;
    const cellPx = this.zoom / sub;
    const polPix = this.curPolGrid;
    const ca = this.world.ca;
    const curYear = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1501);
    const caActive = this.mode === "polities" && curYear >= -200 && curYear <= (ca.max_year ?? 790);
    const caT = Math.max(0, Math.min(ca.st_mu.length - 1, Math.round((curYear + 200) / 10)));

    // Historical agricultural clearance factor: 2020 CE modern patchwork -> medieval forest clearings -> Bronze Age wilderness!
    const agEra = curYear >= 1900 ? 0.92
      : (curYear >= 1750 ? 0.68
      : (curYear >= 1400 ? 0.46
      : (curYear >= 500 ? 0.34
      : (curYear >= -500 ? 0.22 : 0.10))));
    const modernFields = curYear >= 1840;

    // Satellite crop-field palette (wheat gold, irrigated emerald, olive pasture, ploughed loam, hay)
    const fieldPal = [
      [154, 152, 92], [112, 146, 78], [136, 122, 86], [94, 134, 68], [168, 154, 98], [116, 108, 76],
    ];

    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const idx = gy * this.cols + gx;
        const biome = this.terrain[idx * 4];
        if (biome <= 1) continue;
        const elev = this.terrain[idx * 4 + 1];
        const river = this.terrain[idx * 4 + 2];
        const rough = this.terrain[idx * 4 + 3];
        const nid = this.nodeMap[idx];

        // NW-lit topographic slope shading (like Google Earth hillshade)
        const eNW = (gy > 0 && gx > 0) ? this.terrain[((gy - 1) * this.cols + (gx - 1)) * 4 + 1] : elev;
        const hillshade = Math.max(-24, Math.min(24, (elev - eNW) * 0.9));

        let ruledProb = 0.0;
        let polRgb = null;
        if (this.mode === "polities") {
          const pid = polPix[idx];
          if (pid > 0) {
            ruledProb = 0.85;
            polRgb = this.polRgb.get(pid);
          } else if (caActive && nid !== 65535 && this.opts.caInpaint && this.caPosById.has(nid)) {
            ruledProb = ca.st_mu[caT][this.caPosById.get(nid)];
            polRgb = [244, 162, 97];
          }
        }

        const [sx0, sy0] = this.gridToScreen(gx, gy);
        const [br, bg, bb] = BIOME_RGB[biome] || BIOME_RGB[5];
        const hasStream = river > 105 && biome !== 2;
        const isAlluvial = river > 120 || biome === 2;

        for (let my = 0; my < sub; my++) {
          for (let mx = 0; mx < sub; mx++) {
            const tx = gx * sub + mx;
            const ty = gy * sub + my;
            const h1 = hash2(tx, ty, 11);
            const h2 = hash2(tx, ty, 29);

            // Rewind deforestation: in medieval/ancient eras, lowland temperate/Med grasslands revert toward dark primeval forest!
            let r = br + hillshade + (h1 - 0.5) * 18;
            let g = bg + hillshade + (h1 - 0.5) * 18;
            let b = bb + hillshade * 0.8 + (h1 - 0.5) * 14;
            if (!modernFields && (biome === 5 || biome === 6 || biome === 7) && rough < 120 && h2 > agEra + 0.12) {
              // Reclaimed historic woodland canopy
              r = r * 0.55 + 46 * 0.45;
              g = g * 0.55 + 88 * 0.45;
              b = b * 0.55 + 48 * 0.45;
            }

            // Winding satellite river channel + emerald alluvial floodplain ribbon
            let onStream = false;
            if (hasStream) {
              const meander = Math.floor(sub * 0.5 + Math.sin(gy * 1.7 + mx * 0.7) * (sub * 0.25));
              if (my === meander) {
                r = 38; g = 104; b = 152;
                onStream = true;
              } else if (Math.abs(my - meander) === 1 && biome <= 7) {
                // Lush irrigated alluvial riverbank
                r = 86 + h1 * 18; g = 132 + h1 * 18; b = 64;
              }
            }

            // Satellite agricultural field mosaic (crisp geometric patchwork in modern era -> smaller organic clearings in medieval!)
            const farmSuit = (biome >= 5 && biome <= 7 && rough < 100) || (isAlluvial && biome >= 3 && biome <= 7);
            const farmThresh = (isAlluvial ? 0.55 : 0.0) + ruledProb * agEra * 0.78;
            const fieldBlockHash = modernFields
              ? hash2(tx >> 1, ty >> 1, 53) // 2x2 rectangular mechanized field blocks!
              : hash2(tx, ty, 53);           // small irregular medieval strips
            const isFarm = !onStream && farmSuit && fieldBlockHash < Math.min(0.88, farmThresh);

            if (isFarm) {
              const fp = fieldPal[Math.floor(fieldBlockHash * 97) % fieldPal.length];
              r = fp[0] + hillshade * 0.6 + (h1 - 0.5) * 12;
              g = fp[1] + hillshade * 0.6 + (h1 - 0.5) * 12;
              b = fp[2] + hillshade * 0.5 + (h1 - 0.5) * 10;
              // Crisp field-boundary hedgerow / farm track on modern rectangular plots
              if (modernFields && ((tx & 1) === 0 || (ty & 1) === 0) && h2 > 0.72) {
                r *= 0.84; g *= 0.88; b *= 0.84;
              }
            }

            // Subtle polity wash so territory stays visible even at satellite zoom
            if (polRgb && this.opts.polities) {
              r = r * 0.86 + polRgb[0] * 0.14;
              g = g * 0.86 + polRgb[1] * 0.14;
              b = b * 0.86 + polRgb[2] * 0.14;
            }

            const px = Math.floor(sx0 + mx * cellPx);
            const py = Math.floor(sy0 + my * cellPx);
            const pw = Math.ceil(cellPx) + 1;
            ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, r | 0))},${Math.max(0, Math.min(255, g | 0))},${Math.max(0, Math.min(255, b | 0))})`;
            ctx.fillRect(px, py, pw, pw);

            // Micro-scale satellite woodland canopy or tiny rural hamlet roofs
            if (this.opts.trees && !onStream) {
              if (isFarm && h1 > 0.90) {
                // Tiny top-down rural hamlet / farmstead cluster
                ctx.fillStyle = "rgba(10,14,22,0.35)";
                ctx.fillRect(px + 2, py + 2, Math.max(2, cellPx * 0.45), Math.max(2, cellPx * 0.45));
                ctx.fillStyle = modernFields ? "#cbd5e1" : "#b85d43";
                ctx.fillRect(px + 1, py + 1, Math.max(2, cellPx * 0.45), Math.max(2, cellPx * 0.45));
              } else if (!isFarm && biome >= 6 && biome <= 9 && h2 > (modernFields ? 0.52 : 0.34)) {
                this.drawPixelTree(ctx, px + cellPx * 0.4, py + cellPx * 0.4, Math.max(1.4, cellPx * 0.22), biome);
              }
            }
          }
        }
      }
    }
  }

    // High-res Tactile Fractal Earth zoom renderer (active at zoom >= 4.0 in ALL projections!)
    // Progressive coarse-to-fine quantized pixel-art rendering: instant 60fps during pan/wheel-zoom/play (step=6),
    // automatically converging to crisp 3px pixel-art detail 140ms after interaction stops!
    renderFractalSatelliteTerrain(ctx, W, H) {
      const isGlobe = this.projection === "globe";
      const curYear = this.getCurrentYear();
      const camSig = `${this.camX.toFixed(6)},${this.camY.toFixed(6)}|${this.zoom.toFixed(5)}|${this.globeLon.toFixed(4)},${this.globeLat.toFixed(4)}`;
      const nowTs = performance.now();
      if (this._lastSatCamSig !== camSig) {
        this._lastSatCamSig = camSig;
        this._lastSatMoveTs = nowTs;
        if (this._satRefineTimer) clearTimeout(this._satRefineTimer);
        this._satRefineTimer = setTimeout(() => {
          this._satRefineTimer = null;
          this._satTerrainKey = null;
          this.staticFrameKey = null;
          this.render();
        }, 145);
      }
      const isMoving = this.dragging || (!isGlobe && this.playing) || ((nowTs - (this._lastSatMoveTs || 0)) < 135);
      // Quantized coarse-to-fine pixel-art steps: fast step=6 while dragging/zooming, razor-crisp step=2 (3 on >2400px) at rest!
      const isHiDpi = W > 2400;
      const step = isGlobe ? (this.dragging ? 4 : 2) : (isMoving ? (isHiDpi ? 7 : 6) : (isHiDpi ? 3 : 2));
      const yrBucket = this.playing ? (this.zoom < 18 ? Math.floor(curYear / 100) : Math.floor(curYear / 20)) : curYear;
      const isRibbons = this.visualStyle === "ribbons" && this.opts.polities && this.mode !== "plague";
      const satKey = `${W}x${H}|${step}|${this.projection}|${camSig}|${yrBucket}|${isRibbons ? this.timeIdx : 0}`;
      if (this._satTerrainKey === satKey && this.satCanvas) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.satCanvas, 0, 0, W, H);
        return;
      }
      const sw = Math.ceil(W / step), sh = Math.ceil(H / step);
      if (!this.satCanvas || this.satCanvas.width !== sw || this.satCanvas.height !== sh) {
        this.satCanvas = document.createElement("canvas");
        this.satCanvas.width = sw;
        this.satCanvas.height = sh;
        this.satCtx = this.satCanvas.getContext("2d");
        this.satImg = this.satCtx.createImageData(sw, sh);
      }
      const d = this.satImg.data;
      const scheduleHfRedraw = () => {
        if (this._hfBatchTimer) return;
        this._hfBatchTimer = setTimeout(() => {
          this._hfBatchTimer = null;
          this._satTerrainKey = null;
          this.staticFrameKey = null;
          this.render();
        }, 120);
      };
      // Exact same historical deforestation curve as rebuildMacroOverlay()
      const clearFrac = curYear <= -2000 ? 0.04
        : curYear <= -500 ? 0.04 + 0.14 * ((curYear + 2000) / 1500)
        : curYear <= 200 ? 0.18 + 0.24 * ((curYear + 500) / 700)
        : curYear <= 650 ? 0.42 - 0.10 * ((curYear - 200) / 450)
        : curYear <= 1300 ? 0.32 + 0.28 * ((curYear - 650) / 650)
        : curYear <= 1450 ? 0.60 - 0.08 * ((curYear - 1300) / 150)
        : curYear <= 1850 ? 0.52 + 0.24 * ((curYear - 1450) / 400)
        : Math.min(0.88, 0.76 + 0.12 * ((curYear - 1850) / 170));
      const fCut = 0.24 + clearFrac * 0.50;
      const polPix = this.curPolGrid;
      const cols = this.cols, rows = this.rows;
      const terr = this.terrain;
      const te = this.tactileEarth;
      const coastHi = this.coastHiRes;
      const cwHi = cols * 4, chHi = rows * 4;
      const nmap = this.nodeMap;
      const nNodes = this.world.nodes.length;
      if (!this._zoomUrbBuf || this._zoomUrbBuf.length !== nNodes) this._zoomUrbBuf = new Float32Array(nNodes);
      for (let k = 0; k < nNodes; k++) this._zoomUrbBuf[k] = Math.min(0.24, Math.log1p(this.getCityUrbanK(k, curYear)) * 0.036);
      const urbBoost = this._zoomUrbBuf;

      const sNoise = (x, y, freq, seed) => {
        const fx = x * freq, fy = y * freq;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        const tx = fx - ix, ty = fy - iy;
        const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty);
        const n00 = hash2(ix, iy, seed), n10 = hash2(ix + 1, iy, seed);
        const n01 = hash2(ix, iy + 1, seed), n11 = hash2(ix + 1, iy + 1, seed);
        return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
      };

      // Precompute HYDE time interpolation once per frame (fast!)
      const hm = this.hydeMeta;
      const hasHyde = !!(this.hydeClear && hm && hm.years);
      let hLoOff = 0, hHiOff = 0, hT = 0, hRows = 135, hCols = 360;
      if (hasHyde) {
        hRows = hm.rows || 135;
        hCols = hm.cols || 360;
        const yrs = hm.years;
        let lo = 0;
        while (lo + 1 < yrs.length && yrs[lo + 1] <= curYear) lo++;
        const hi = Math.min(yrs.length - 1, lo + 1);
        hT = hi > lo ? Math.max(0, Math.min(1, (curYear - yrs[lo]) / (yrs[hi] - yrs[lo]))) : 0;
        const stride = hRows * hCols;
        hLoOff = lo * stride;
        hHiOff = hi * stride;
      }
      const zNow = this.zoom;
      const useF4 = zNow >= 16;
      const useF5 = zNow >= 55;
      const useF6 = zNow >= 180;
      const useF7 = zNow >= 600;
      const fieldFade = zNow <= 14 ? 0.0 : Math.min(1.0, (zNow - 14) / 24.0);
      // Historical field parcel scale: finer irregular medieval/ancient strips -> slightly larger modern parcels
      const fieldFreq = curYear >= 1900 ? 11.5 : (curYear >= 1500 ? 14.5 : 17.0);
      const gGrid = this.world.grid;
      const degPerColG = (gGrid.lon1 - gGrid.lon0) / (cols - 1);
      const degPerRowG = (gGrid.lat1 - gGrid.lat0) / (rows - 1);
      // Precomputed 4-orientation quarter rotation table (ZERO sin/cos per pixel!) for crisp NW-lit outlying palazzi!
      const QCOS = [1.0, 0.9239, 0.7071, 0.9239];
      const QSIN = [0.0, 0.3827, 0.7071, -0.3827];

      // Procedural Fallback City List — ONLY for the ~90 remote/ancient sites that do NOT have a real-OSM heightfield!
      // Skipping all 857 real-OSM cities prevents old procedural blobs from ever flashing in/out!
      const activeCities = [];
      if (zNow >= 10 && this.world && this.world.nodes) {
        const [vgx0, vgy0] = this.screenToGrid(0, 0);
        const [vgx1, vgy1] = this.screenToGrid(W, H);
        const minGx = Math.min(vgx0, vgx1) - 1.2, maxGx = Math.max(vgx0, vgx1) + 1.2;
        const minGy = Math.min(vgy0, vgy1) - 1.2, maxGy = Math.max(vgy0, vgy1) + 1.2;
        const nodes = this.world.nodes;
        for (let ni = 0; ni < nodes.length; ni++) {
          const nd = nodes[ni];
          if (this.isSynth && this.isSynth[nd.id]) continue;
          if (nd.fy != null && curYear < nd.fy) continue;
          if (nd.ty != null && curYear > nd.ty) continue;
          if (nd.gx < minGx || nd.gx > maxGx || nd.gy < minGy || nd.gy > maxGy) continue;
          const nmL = nd.name.toLowerCase();
          if (this.cityHfIndex && this.cityHfIndex.aliases && this.cityHfIndex.aliases[nmL]) continue;
          if (this.metroHfIndex && this.metroHfIndex.aliases && this.metroHfIndex.aliases[nmL]) continue;
          if (this.cityMiniHfIndex && this.cityMiniHfIndex.cities && this.cityMiniHfIndex.cities[String(nd.id)]) continue;
          const popK = this.getCityUrbanK(nd.id, curYear);
          if (popK < 8) continue;
          const radG = Math.max(0.032, Math.min(0.38, Math.pow(popK, 0.34) * 0.0115));
          const style = this.getCityStyle(nd);
          const isPlannedGrid = style === "eastasia" || (style === "mediterranean" && curYear < 450);
          activeCities.push({
            id: nd.id, cgx: nd.gx, cgy: nd.gy, radG,
            gx0: nd.gx - radG * 1.35, gx1: nd.gx + radG * 1.35,
            gy0: nd.gy - radG * 1.35, gy1: nd.gy + radG * 1.35,
            popK, style, isPlannedGrid, hasRealPlan: false,
          });
        }
        if (activeCities.length > 12) {
          activeCities.sort((a, b) => b.popK - a.popK);
          activeCities.length = 12;
        }
      }

      // Prepare 100% Real-OSM Regional Metro Conurbation Heightfields — pre-fetched & visible at true geographic scale (zNow >= 3.5x)!
      const activeMetros = [];
      const metroVis = zNow <= 3.5 ? 0.0 : Math.min(1.0, (zNow - 3.5) / 6.5);
      if (zNow >= 3.5 && this.metroHfIndex && this.metroHfIndex.cities) {
        const [vgx0, vgy0] = this.screenToGrid(0, 0);
        const [vgx1, vgy1] = this.screenToGrid(W, H);
        const minGx = Math.min(vgx0, vgx1) - 1.5, maxGx = Math.max(vgx0, vgx1) + 1.5;
        const minGy = Math.min(vgy0, vgy1) - 1.5, maxGy = Math.max(vgy0, vgy1) + 1.5;
        for (const [ckey, meta] of Object.entries(this.metroHfIndex.cities)) {
          if (meta.gx1 < minGx || meta.gx0 > maxGx || meta.gy1 < minGy || meta.gy0 > maxGy) continue;
          const buf = this.metroHfData.get(ckey);
          if (buf) {
            let popK = 50;
            for (let ni = 0; ni < this.world.nodes.length; ni++) {
              const nmL = this.world.nodes[ni].name.toLowerCase();
              if (nmL === ckey || (this.metroHfIndex.aliases && this.metroHfIndex.aliases[nmL] === ckey)) {
                popK = this.getCityUrbanK(this.world.nodes[ni].id, curYear);
                break;
              }
            }
            const eraCut = Math.max(28, Math.min(238, Math.round(282 - Math.log1p(Math.max(4, popK)) * 26.5)));
            activeMetros.push({ key: ckey, meta, buf, w: meta.w || 400, h: meta.h || 260, style: meta.style || "mediterranean", eraCut, popK });
          } else if (!this.metroHfLoading.has(ckey)) {
            this.metroHfLoading.add(ckey);
            this.fetchRetry(`data/metro_hf/${encodeURIComponent(ckey)}.bin?v=3`, 2)
              .then((res) => res && res.ok ? res.arrayBuffer() : null)
              .then((ab) => {
                this.metroHfLoading.delete(ckey);
                if (ab) { this.metroHfData.set(ckey, new Uint8Array(ab)); scheduleHfRedraw(); }
              }).catch(() => { this.metroHfLoading.delete(ckey); });
          }
        }
      }

      // In WebGL2 unified 2-layer mode, skip redundant region_hf / liveOsm / city_mini_hf CPU prep!
      const useGlFast = !!(this.glTerrain && this.glTerrain.ready);
      const activeRegions = [];
      if (!useGlFast && zNow >= 6.0 && this.regionHfIndex && this.regionHfIndex.regions) {
        const [vgx0, vgy0] = this.screenToGrid(0, 0);
        const [vgx1, vgy1] = this.screenToGrid(W, H);
        const minGx = Math.min(vgx0, vgx1) - 0.5, maxGx = Math.max(vgx0, vgx1) + 0.5;
        const minGy = Math.min(vgy0, vgy1) - 0.5, maxGy = Math.max(vgy0, vgy1) + 0.5;
        const rList = this.regionHfIndex.regions;
        for (let ri = 0; ri < rList.length; ri++) {
          const meta = rList[ri];
          if (meta.gx1 < minGx || meta.gx0 > maxGx || meta.gy1 < minGy || meta.gy0 > maxGy) continue;
          const buf = this.regionHfData.get(meta.id);
          if (buf) {
            activeRegions.push({ id: meta.id, meta, buf, w: meta.w, h: meta.h, style: meta.style || "nweurope" });
          } else if (!this.regionHfLoading.has(meta.id)) {
            this.regionHfLoading.add(meta.id);
            this.fetchRetry(`data/region_hf/${encodeURIComponent(meta.id)}.bin?v=2`, 2)
              .then((res) => res && res.ok ? res.arrayBuffer() : null)
              .then((ab) => {
                this.regionHfLoading.delete(meta.id);
                if (ab) { this.regionHfData.set(meta.id, new Uint8Array(ab)); scheduleHfRedraw(); }
              }).catch(() => { this.regionHfLoading.delete(meta.id); });
          }
        }
      }

      // Pre-fetch & pre-index visible live z=12 OpenFreeMap street-layout tiles ONCE per frame (ZERO trig/Map/String inside pixel loop, ZERO fetching while moving!)
      let activeLiveTiles = [];
      const liveVis = zNow <= 160 ? 0.0 : Math.min(1.0, (zNow - 160) / 80.0);
      if (!useGlFast && zNow >= 160 && !isGlobe && this.liveOsm) {
        const [vgx0, vgy0] = this.screenToGrid(0, 0);
        const [vgx1, vgy1] = this.screenToGrid(W, H);
        const lon0L = gGrid.lon0 + Math.min(vgx0, vgx1) * degPerColG;
        const lon1L = gGrid.lon0 + Math.max(vgx0, vgx1) * degPerColG;
        const lat0L = gGrid.lat0 + Math.min(vgy0, vgy1) * degPerRowG;
        const lat1L = gGrid.lat0 + Math.max(vgy0, vgy1) * degPerRowG;
        activeLiveTiles = this.liveOsm.getVisibleTiles(lon0L, lat0L, lon1L, lat1L, gGrid, cols, rows, !isMoving);
      }

      // Prepare 840 Low-Res Real-OSM World City Heightfields — only when cities are >= 6px wide on screen (zNow >= 10x) so regional zoom stays 60fps!
      const activeMiniHfs = [];
      const miniVis = zNow <= 10.0 ? 0.0 : Math.min(1.0, (zNow - 10.0) / 10.0);
      if (!useGlFast && zNow >= 10.0 && this._miniHfList && this._miniHfList.length) {
        const [vgx0, vgy0] = this.screenToGrid(0, 0);
        const [vgx1, vgy1] = this.screenToGrid(W, H);
        const minGx = Math.min(vgx0, vgx1) - 0.6, maxGx = Math.max(vgx0, vgx1) + 0.6;
        const minGy = Math.min(vgy0, vgy1) - 0.6, maxGy = Math.max(vgy0, vgy1) + 0.6;
        const mList = this._miniHfList;
        for (let mi = 0; mi < mList.length; mi++) {
          const meta = mList[mi];
          if (meta.gx1 < minGx || meta.gx0 > maxGx || meta.gy1 < minGy || meta.gy0 > maxGy) continue;
          const cid = String(meta.id);
          const buf = this.cityMiniHfData.get(cid);
          if (buf) {
            const popK = this.getCityUrbanK(meta.id, curYear);
            if (popK < 2) continue;
            const eraCut = Math.max(26, Math.min(224, Math.round(256 - Math.log1p(Math.max(3, popK)) * 25.0)));
            activeMiniHfs.push({ id: meta.id, meta, buf, w: meta.w || 64, h: meta.h || 64, style: meta.style || "mediterranean", eraCut, popK });
          } else if (!isMoving && !this.cityMiniHfLoading.has(cid) && this.cityMiniHfLoading.size < 16) {
            this.cityMiniHfLoading.add(cid);
            this.fetchRetry(`data/city_mini_hf/${encodeURIComponent(cid)}.bin?v=1`, 2)
              .then((res) => res && res.ok ? res.arrayBuffer() : null)
              .then((ab) => {
                this.cityMiniHfLoading.delete(cid);
                if (ab) { this.cityMiniHfData.set(cid, new Uint8Array(ab)); scheduleHfRedraw(); }
              }).catch(() => { this.cityMiniHfLoading.delete(cid); });
          }
        }
        if (activeMiniHfs.length > 24) {
          activeMiniHfs.sort((a, b) => b.popK - a.popK);
          activeMiniHfs.length = 24;
        }
      }

      // Prepare 100% Real-OSM 5km Historic Core Pixel-Heightfields — strictly gated by founding year (fy) + peakPopK for ruins!
      const activeHfs = [];
      const coreVis = zNow <= 40.0 ? 0.0 : Math.min(1.0, (zNow - 40.0) / 50.0);
      if (zNow >= 25 && this.cityHfIndex && this.cityHfIndex.cities) {
        const [vgx0, vgy0] = this.screenToGrid(0, 0);
        const [vgx1, vgy1] = this.screenToGrid(W, H);
        const minGx = Math.min(vgx0, vgx1) - 0.5, maxGx = Math.max(vgx0, vgx1) + 0.5;
        const minGy = Math.min(vgy0, vgy1) - 0.5, maxGy = Math.max(vgy0, vgy1) + 0.5;
        const cpYrs = (this.world.city_pop && this.world.city_pop.years) ? this.world.city_pop.years : [];
        const cpUrb = (this.world.city_pop && this.world.city_pop.urb_k) ? this.world.city_pop.urb_k : [];
        // Historical founding years for flagship cores (prevents London appearing in 3000 BCE!)
        const FLAGSHIP_FY = {
          london: 43, paris: -250, rome: -753, constantinople: -657, athens: -3000,
          cairo: 641, baghdad: 762, damascus: -3000, jerusalem: -3000, beijing: -1045,
          changan: -1046, nanjing: -495, kyoto: 794, tokyo: 1457, delhi: -1000,
          venice: 421, florence: -59, cordoba: -169, samarkand: -700, tenochtitlan: 1325
        };
        for (const [ckey, meta] of Object.entries(this.cityHfIndex.cities)) {
          if (meta.gx1 < minGx || meta.gx0 > maxGx || meta.gy1 < minGy || meta.gy0 > maxGy) continue;
          const buf = this.cityHfData.get(ckey);
          if (buf) {
            if (coreVis <= 0.01) continue;
            let popK = 0;
            let peakPopK = 0;
            let fyCity = FLAGSHIP_FY[ckey] !== undefined ? FLAGSHIP_FY[ckey] : -3000;
            for (let ni = 0; ni < this.world.nodes.length; ni++) {
              const nd = this.world.nodes[ni];
              const nmL = nd.name.toLowerCase();
              if (nmL === ckey || (this.cityHfIndex.aliases && this.cityHfIndex.aliases[nmL] === ckey)) {
                if (nd.fy !== undefined && nd.fy !== null) fyCity = Math.max(fyCity, nd.fy);
                popK = this.getCityUrbanK(nd.id, curYear);
                peakPopK = popK;
                for (let yi = 0; yi < cpYrs.length; yi++) {
                  if (cpYrs[yi] > curYear) break;
                  if (cpYrs[yi] >= fyCity && cpUrb[yi] && nd.id < cpUrb[yi].length) {
                    const v = cpUrb[yi][nd.id];
                    if (v > peakPopK) peakPopK = v;
                  }
                }
                break;
              }
            }
            // Strictly respect founding year: ZERO London in 3000 BCE!
            if (curYear < fyCity || peakPopK < 1.5) continue;
            const eraCut = curYear >= 1930 ? 28
              : Math.max(45, Math.min(220, Math.round(252 - Math.log1p(Math.max(2, popK)) * 18.2)));
            const peakCut = curYear >= 1930 ? 28
              : Math.max(45, Math.min(220, Math.round(252 - Math.log1p(Math.max(2, peakPopK)) * 18.2)));
            activeHfs.push({ key: ckey, meta, buf, w: meta.w || 320, h: meta.h || 220, style: meta.style || "mediterranean", eraCut, peakCut, popK, peakPopK });
          } else if (!this.cityHfLoading.has(ckey)) {
            this.cityHfLoading.add(ckey);
            this.fetchRetry(`data/city_hf/${encodeURIComponent(ckey)}.bin?v=3`, 2)
              .then((res) => res && res.ok ? res.arrayBuffer() : null)
              .then((ab) => {
                this.cityHfLoading.delete(ckey);
                if (ab) { this.cityHfData.set(ckey, new Uint8Array(ab)); scheduleHfRedraw(); }
              }).catch(() => { this.cityHfLoading.delete(ckey); });
          }
        }
      }

      // Prepare 190m Real OSM Metro Density + Corridor + Water Maps (NYC, Auckland, London, Rome, etc.)
      // Uses antimeridian-safe center-distance check (so Auckland near 180E never drops out when the dateline enters view!)
      let metroDensForGl = null;
      if (zNow >= 6 && this.metroDensIndex && this.metroDensIndex.metros) {
        const [cgx, cgy] = this.screenToGrid(W * 0.5, H * 0.5);
        const cLat = gGrid.lat0 + (cgy / (rows - 1)) * (gGrid.lat1 - gGrid.lat0);
        const cLon = gGrid.lon0 + (cgx / (cols - 1)) * (gGrid.lon1 - gGrid.lon0);
        const halfSpanDeg = Math.max(2.5, (Math.max(W, H) * 0.65) / Math.max(1.0, zNow) * (360.0 / cols));
        let bestDist = 1e9;
        for (const [mkey, meta] of Object.entries(this.metroDensIndex.metros)) {
          const mLat = (meta.lat_s + meta.lat_n) * 0.5;
          const mLon = (meta.lon_w + meta.lon_e) * 0.5;
          const dLat = Math.abs(cLat - mLat);
          let dLon = Math.abs(((cLon - mLon + 540) % 360) - 180);
          const padLat = (meta.lat_n - meta.lat_s) * 0.55 + halfSpanDeg;
          const padLon = (meta.lon_e - meta.lon_w) * 0.55 + halfSpanDeg / Math.max(0.25, Math.cos(mLat * Math.PI / 180));
          if (dLat > padLat || dLon > padLon) continue;
          const dist = Math.hypot(dLat, dLon);
          const buf = this.metroDensData.get(mkey);
          if (buf) {
            if (dist < bestDist) {
              bestDist = dist;
              // Compute true historical population ratio & historical peak ratio from Chandler/Modelski/HYDE data
              // so ancient cities NEVER jump to 2020 mega-sprawl immediately & shrink into ruins when declining!
              let curFrac = -1, peakFrac = -1, coreGx = (meta.gx0 + meta.gx1) * 0.5, coreGy = (meta.gy0 + meta.gy1) * 0.5;
              if (this.world && this.world.nodes) {
                let bestNd = null, bestNdD = 1.6;
                for (let ni = 0; ni < this.world.nodes.length; ni++) {
                  const nd = this.world.nodes[ni];
                  const dN = Math.hypot(nd.lat - mLat, (((nd.lon - mLon + 540) % 360) - 180) * Math.cos(mLat * Math.PI / 180));
                  if (dN < bestNdD) { bestNdD = dN; bestNd = nd; }
                }
                if (bestNd) {
                  coreGx = (bestNd.lon - gGrid.lon0) / (gGrid.lon1 - gGrid.lon0) * (cols - 1);
                  coreGy = (bestNd.lat - gGrid.lat0) / (gGrid.lat1 - gGrid.lat0) * (rows - 1);
                  const curK = this.getCityUrbanK(bestNd.id, curYear);
                  const modK = Math.max(80, this.getCityUrbanK(bestNd.id, 2020));
                  let pkK = curK;
                  const chkYrs = [-2500, -1500, -500, -100, 100, 300, 500, 800, 1000, 1200, 1400, 1500, 1650, 1800, 1850, 1900, 1950, 1990];
                  for (const cy of chkYrs) {
                    if (cy < curYear) {
                      const k = this.getCityUrbanK(bestNd.id, cy);
                      if (k > pkK) pkK = k;
                    }
                  }
                  curFrac  = curK < 1.5 ? 0.0 : Math.min(1.0, Math.pow(curK / modK, 0.56));
                  peakFrac = pkK  < 1.5 ? 0.0 : Math.min(1.0, Math.pow(pkK  / modK, 0.56));
                }
              }
              metroDensForGl = { key: mkey, meta, buf, w: meta.w, h: meta.h, fy: meta.fy ?? -3000, curFrac, peakFrac, coreGx, coreGy };
            }
          } else if (!this.metroDensLoading.has(mkey)) {
            this.metroDensLoading.add(mkey);
            this.fetchRetry(`data/metro_density/${encodeURIComponent(mkey)}.bin?v=3`, 2)
              .then((res) => res && res.ok ? res.arrayBuffer() : null)
              .then((ab) => {
                this.metroDensLoading.delete(mkey);
                if (ab) { this.metroDensData.set(mkey, new Uint8Array(ab)); scheduleHfRedraw(); }
              }).catch(() => { this.metroDensLoading.delete(mkey); });
          }
        }
      }

      // Fast Unified WebGL2 GPU Path:
      // - Passes metro_hf ONLY for its crisp real OSM rivers & estuaries (Thames, Tiber, Seine, Bosphorus — mat==1!),
      //   while keeping metro_hf's coarse 112m urban TV-static squares permanently retired!
      // - Passes metroDensForGl for 190m real OSM coastline, urban density & horizontal corridors (e.g. NYC/Long Island)!
      // - Keeps flagship city_hf historic cores (gated by founding year fy + ruins-on-shrink via peakCut)!
      // Lookup nearest compressed city morphology descriptor (36 B/city: axis, gridness, block spacing, port, plan_type, center)
      this.activeMorphParams = [0.5, 0.38, 1.0, 0.0];
      this.activeMorphCenter = [-9999.0, -9999.0, 0.0, 0.0];
      if (zNow >= 12 && this.worldCityMorph && this.worldCityMorph.length) {
        const [mgx, mgy] = this.screenToGrid(W * 0.5, H * 0.5);
        const mLat = gGrid.lat0 + (mgy / (rows - 1)) * (gGrid.lat1 - gGrid.lat0);
        const mLon = gGrid.lon0 + (mgx / (cols - 1)) * (gGrid.lon1 - gGrid.lon0);
        let bestM = null, bestMD = 2.8;
        for (const cm of this.worldCityMorph) {
          const dLa = Math.abs(mLat - cm.lat);
          const dLo = Math.abs(((mLon - cm.lon + 540) % 360) - 180);
          const dd = Math.hypot(dLa, dLo);
          if (dd < bestMD) { bestMD = dd; bestM = cm; }
        }
        if (bestM && bestMD < 0.55) {
          this.activeMorphParams = [
            (bestM.ax || 0) * Math.PI / 180.0,
            bestM.gr ?? 0.38,
            Math.max(0.65, Math.min(1.45, 78.0 / Math.max(45.0, bestM.blk || 78.0))),
            bestM.port ? 1.0 : 0.0,
          ];
          const cgx = (bestM.lon - gGrid.lon0) / (gGrid.lon1 - gGrid.lon0) * (cols - 1);
          const cgy = (bestM.lat - gGrid.lat0) / (gGrid.lat1 - gGrid.lat0) * (rows - 1);
          this.activeMorphCenter = [cgx, cgy, bestM.pt || 0.0, 0.14];
        } else if (this.morphDNA && this.morphDNA.settlements) {
          // Use the 3,370-settlement Morphology DNA for peripheral & regional towns!
          let bestS = null, bestSD = 1.6;
          for (const st of this.morphDNA.settlements) {
            const dLa = Math.abs(mLat - st.lat);
            if (dLa > bestSD) continue;
            const dLo = Math.abs(((mLon - st.lon + 540) % 360) - 180);
            const dd = Math.hypot(dLa, dLo);
            if (dd < bestSD) { bestSD = dd; bestS = st; }
          }
          if (bestS && bestS.morph) {
            this.activeMorphParams = [
              (bestS.morph.axis_deg || 0) * Math.PI / 180.0,
              bestS.morph.gridness ?? 0.38,
              Math.max(0.65, Math.min(1.45, 78.0 / Math.max(45.0, bestS.morph.block_m || 78.0))),
              0.0,
            ];
          }
        }
        // Refine with 593-city empirical historic-core street grammar (clade + 7-byte residual) from globalH6CityPack!
        if (this.globalH6CityPack && this.globalH6CityPack.cities && this.globalH6CityPack.street_clades) {
          let bestH6 = null, bestH6D = 0.45;
          for (const c of Object.values(this.globalH6CityPack.cities)) {
            const dLa = Math.abs(mLat - c.lat);
            if (dLa > bestH6D) continue;
            const dLo = Math.abs(((mLon - c.lon + 540) % 360) - 180);
            const dd = Math.hypot(dLa, dLo);
            if (dd < bestH6D) { bestH6D = dd; bestH6 = c; }
          }
          if (bestH6 && bestH6.street_q7) {
            const cl = this.globalH6CityPack.street_clades[String(bestH6.clade)] || { centroid: [0.9, 0.5, 0.3, 0.25, 0.7, 0.08, 0.75] };
            const orthoLock = Math.max(0.15, Math.min(0.95, cl.centroid[1] + bestH6.street_q7[1] / 127.0));
            const roadDens  = Math.max(0.02, Math.min(0.22, cl.centroid[5] + bestH6.street_q7[5] / 127.0));
            const blkScale  = Math.max(0.68, Math.min(1.42, 0.78 + roadDens * 4.2));
            this.activeMorphParams = [
              this.activeMorphParams[0],
              orthoLock,
              blkScale,
              bestH6.water_frac > 0.08 ? 1.0 : this.activeMorphParams[3],
            ];
          }
        }
      }
      if (this.glTerrain && this.glTerrain.ready) {
        const metroForGl = activeMetros.length ? activeMetros[0] : null;
        const coreForGl = activeHfs.length ? activeHfs[0] : null;
        if (this.glTerrain.render(this, ctx, W, H, curYear, metroForGl, coreForGl, metroDensForGl)) {
          return;
        }
      }

      // Fast 16x16 Bilinear Grid-Mesh Projection Cache for ALL zoom >= 4.0 (including regional 4x-12x!)
      // Per-quad seam guard ensures Cahill Butterfly octant seams fall back ONLY on the 1-2 seam quads, NOT the whole screen!
      const useMeshProj = zNow >= 4.0 && !isGlobe;
      const MESH_N = 16;
      let meshGx = null, meshGy = null, quadBad = null;
      if (useMeshProj) {
        meshGx = new Float32Array((MESH_N + 1) * (MESH_N + 1));
        meshGy = new Float32Array((MESH_N + 1) * (MESH_N + 1));
        quadBad = new Uint8Array(MESH_N * MESH_N);
        for (let my = 0; my <= MESH_N; my++) {
          const syM = (my / MESH_N) * H;
          for (let mx = 0; mx <= MESH_N; mx++) {
            const sxM = (mx / MESH_N) * W;
            const [gxm, gym] = this.screenToGrid(sxM, syM);
            const idxM = my * (MESH_N + 1) + mx;
            meshGx[idxM] = Number.isFinite(gxm) ? gxm : -9999;
            meshGy[idxM] = Number.isFinite(gym) ? gym : -9999;
          }
        }
        for (let qy = 0; qy < MESH_N; qy++) {
          for (let qx = 0; qx < MESH_N; qx++) {
            const m00 = qy * (MESH_N + 1) + qx, m10 = m00 + 1, m01 = m00 + (MESH_N + 1), m11 = m01 + 1;
            const x00 = meshGx[m00], x10 = meshGx[m10], x01 = meshGx[m01], x11 = meshGx[m11];
            const y00 = meshGy[m00], y10 = meshGy[m10], y01 = meshGy[m01], y11 = meshGy[m11];
            if (x00 < -100 || x10 < -100 || x01 < -100 || x11 < -100
              || Math.abs(x10 - x00) > 65 || Math.abs(x01 - x00) > 65 || Math.abs(x11 - x10) > 65 || Math.abs(x11 - x01) > 65
              || Math.abs(y10 - y00) > 65 || Math.abs(y01 - y00) > 65 || Math.abs(y11 - y10) > 65 || Math.abs(y11 - y01) > 65) {
              quadBad[qy * MESH_N + qx] = 1;
            }
          }
        }
      }

      for (let py = 0; py < sh; py++) {
        const sy = py * step + step * 0.5;
        let my0 = 0, myf = 0;
        if (meshGx) {
          const myF = Math.max(0, Math.min(MESH_N - 0.0001, (sy / H) * MESH_N));
          my0 = myF | 0;
          myf = myF - my0;
        }
        for (let px = 0; px < sw; px++) {
          const sx = px * step + step * 0.5;
          let gx, gy;
          if (meshGx) {
            const mxF = Math.max(0, Math.min(MESH_N - 0.0001, (sx / W) * MESH_N));
            const mx0 = mxF | 0;
            if (quadBad[my0 * MESH_N + mx0]) {
              [gx, gy] = this.screenToGrid(sx, sy);
            } else {
              const mxf = mxF - mx0;
              const m00 = my0 * (MESH_N + 1) + mx0;
              const m10 = m00 + 1;
              const m01 = m00 + (MESH_N + 1);
              const m11 = m01 + 1;
              gx = (meshGx[m00] * (1 - mxf) + meshGx[m10] * mxf) * (1 - myf) + (meshGx[m01] * (1 - mxf) + meshGx[m11] * mxf) * myf;
              gy = (meshGy[m00] * (1 - mxf) + meshGy[m10] * mxf) * (1 - myf) + (meshGy[m01] * (1 - mxf) + meshGy[m11] * mxf) * myf;
            }
          } else {
            [gx, gy] = this.screenToGrid(sx, sy);
          }
          const o = (py * sw + px) * 4;
          if (gx < -500 || gy < -500 || gx < 0 || gx >= cols - 1 || gy < 0 || gy >= rows - 1) {
            if (isGlobe && gx >= 0 && gx < cols - 1 && gy > -500) {
              // Real Arctic (> 74.9°N) & Antarctic (< -59.9°S) polar regions on the 3D Globe!
              const latP = gGrid.lat0 + gy * degPerRowG;
              const lonP = gGrid.lon0 + gx * degPerColG;
              const pN = sNoise(gx, gy, 0.08, 41) - 0.5;
              const pN2 = sNoise(gx, gy, 0.24, 67) - 0.5;
              const isGreenland = latP > 74.5 && latP < 83.4 && lonP > -58 && lonP < -14 && (pN * 6 + latP < 83.0);
              const isArcticIce = latP > 82.0 + pN * 5.0 || isGreenland;
              const isAntarctica = latP < -68.5 + pN * 7.0 + Math.sin(lonP * 0.052) * 3.2;
              if (isArcticIce || isAntarctica) {
                const iceSh = pN2 * 18;
                d[o] = Math.max(0, Math.min(255, (214 + iceSh) | 0));
                d[o + 1] = Math.max(0, Math.min(255, (226 + iceSh) | 0));
                d[o + 2] = Math.max(0, Math.min(255, (238 + iceSh * 0.8) | 0));
                d[o + 3] = 255;
              } else {
                // Deep sapphire polar ocean
                const wv = pN2 * 8;
                d[o] = Math.max(0, Math.min(255, (18 + wv) | 0));
                d[o + 1] = Math.max(0, Math.min(255, (44 + wv) | 0));
                d[o + 2] = Math.max(0, Math.min(255, (74 + wv) | 0));
                d[o + 3] = 255;
              }
            } else if (isGlobe) {
              d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 3] = 0; // Transparent space outside globe!
            } else {
              d[o] = 18; d[o + 1] = 42; d[o + 2] = 69; d[o + 3] = 255;
            }
            continue;
          }
          const ix = gx | 0, iy = gy | 0;
          const fx = gx - ix, fy = gy - iy;
          const i00 = (iy * cols + ix) * 4;
          const i10 = i00 + 4;
          const i01 = i00 + cols * 4;
          const i11 = i01 + 4;

          // Smooth bilinear land/sea field — uses 7200x2700 Natural Earth 10m bitmask when loaded (4x linear / 16x area sharper!)
          const l00 = terr[i00] > 1 ? 1 : 0, l10 = terr[i10] > 1 ? 1 : 0;
          const l01 = terr[i01] > 1 ? 1 : 0, l11 = terr[i11] > 1 ? 1 : 0;
          let landBi;
          if (coastHi) {
            const hgx = gx * 4.0, hgy = gy * 4.0;
            const hx0 = Math.max(0, Math.min(cwHi - 2, hgx | 0));
            const hy0 = Math.max(0, Math.min(chHi - 2, hgy | 0));
            const hfx = hgx - hx0, hfy = hgy - hy0;
            const b00 = hy0 * cwHi + hx0;
            const b10 = b00 + 1;
            const b01 = b00 + cwHi;
            const b11 = b01 + 1;
            const c00 = (coastHi[b00 >> 3] >> (7 - (b00 & 7))) & 1;
            const c10 = (coastHi[b10 >> 3] >> (7 - (b10 & 7))) & 1;
            const c01 = (coastHi[b01 >> 3] >> (7 - (b01 & 7))) & 1;
            const c11 = (coastHi[b11 >> 3] >> (7 - (b11 & 7))) & 1;
            landBi = (c00 * (1 - hfx) + c10 * hfx) * (1 - hfy) + (c01 * (1 - hfx) + c11 * hfx) * hfy;
          } else {
            landBi = (l00 * (1 - fx) + l10 * fx) * (1 - fy) + (l01 * (1 - fx) + l11 * fx) * fy;
          }
          const fbm1 = sNoise(gx, gy, 2.8, 41);
          const fbm2 = sNoise(gx, gy, 7.5, 67);
          const fbm3 = sNoise(gx, gy, 18.0, 97);
          const fbm4 = useF4 ? sNoise(gx, gy, 52.0, 131) : 0.5;
          const fbm5 = useF5 ? sNoise(gx, gy, 160.0, 173) : 0.5;
          const fbm6 = useF6 ? sNoise(gx, gy, 480.0, 227) : 0.5;
          const fbm7 = useF7 ? sNoise(gx, gy, 1450.0, 281) : 0.5;

          // Tighter low-freq wobble when 10m hi-res mask is active so real islands/estuaries stay 1:1 faithful!
          let coastVal = coastHi
            ? (landBi + (fbm1 - 0.5) * 0.065 + (fbm2 - 0.5) * 0.055 + (fbm3 - 0.5) * 0.038
               + (useF4 ? (fbm4 - 0.5) * 0.024 : 0) + (useF5 ? (fbm5 - 0.5) * 0.015 : 0)
               + (useF6 ? (fbm6 - 0.5) * 0.009 : 0) + (useF7 ? (fbm7 - 0.5) * 0.005 : 0))
            : (landBi + (fbm1 - 0.5) * 0.24 + (fbm2 - 0.5) * 0.11 + (fbm3 - 0.5) * 0.062
               + (useF4 ? (fbm4 - 0.5) * 0.036 : 0) + (useF5 ? (fbm5 - 0.5) * 0.020 : 0)
               + (useF6 ? (fbm6 - 0.5) * 0.011 : 0) + (useF7 ? (fbm7 - 0.5) * 0.006 : 0));

          // Real-OSM Regional Harbour & Estuary Carving (bilinearly smoothed so Sydney Harbour / SF Bay / Tokyo Bay open cleanly with ZERO blocky stairs!):
          let regUrbBi = 0, regHubBi = 0, regStyle = null;
          if (activeRegions.length) {
            for (let ri = 0; ri < activeRegions.length; ri++) {
              const rg = activeRegions[ri];
              const rm = rg.meta;
              if (gx < rm.gx0 || gx > rm.gx1 || gy < rm.gy0 || gy > rm.gy1) continue;
              const ruf = (gx - rm.gx0) / (rm.gx1 - rm.gx0);
              const rvf = (gy - rm.gy0) / (rm.gy1 - rm.gy0);
              const rfx = Math.max(0, Math.min(rg.w - 1.001, ruf * (rg.w - 1)));
              const rfy = Math.max(0, Math.min(rg.h - 1.001, rvf * (rg.h - 1)));
              const rx0 = rfx | 0, ry0 = rfy | 0;
              const txR = rfx - rx0, tyR = rfy - ry0;
              const rIdx = ry0 * rg.w + rx0;
              const v00 = rg.buf[rIdx], v10 = rg.buf[rIdx + 1];
              const v01 = rg.buf[rIdx + rg.w], v11 = rg.buf[rIdx + rg.w + 1];
              const o00 = (v00 & 3) === 2 ? 1 : 0, o10 = (v10 & 3) === 2 ? 1 : 0;
              const o01 = (v01 & 3) === 2 ? 1 : 0, o11 = (v11 & 3) === 2 ? 1 : 0;
              const ocBi = (o00 * (1 - txR) + o10 * txR) * (1 - tyR) + (o01 * (1 - txR) + o11 * txR) * tyR;
              const ocWobble = ocBi + (fbm2 - 0.5) * 0.14 + (fbm3 - 0.5) * 0.08 + (useF4 ? (fbm4 - 0.5) * 0.05 : 0);
              if (ocWobble > 0.52) {
                // Smoothly carve real OSM harbour/estuary straight into ocean bathymetry (ZERO square Lego steps!)
                coastVal = Math.min(coastVal, 0.48 - (ocWobble - 0.52) * 0.65);
              } else if (ocWobble < 0.25 && coastVal < 0.48 && landBi > 0.12) {
                coastVal = Math.max(coastVal, 0.52);
              }
              const u00 = (v00 >> 2) & 7, u10 = (v10 >> 2) & 7, u01 = (v01 >> 2) & 7, u11 = (v11 >> 2) & 7;
              regUrbBi = ((u00 * (1 - txR) + u10 * txR) * (1 - tyR) + (u01 * (1 - txR) + u11 * txR) * tyR) / 7.0;
              regHubBi = (((v00 >> 7) * (1 - txR) + (v10 >> 7) * txR) * (1 - tyR) + ((v01 >> 7) * (1 - txR) + (v11 >> 7) * txR) * tyR);
              regStyle = rg.style;
              break;
            }
          }

          // Seamless OSM-to-Terrain Coastline Morphing inside active flagship metros (Thames Estuary, Ostia/Tyrrhenian, Bosphorus, Attica):
          // Smoothly blends coarse 22km terrain.bin coastVal toward the real z=11 OSM land/sea mask so estuaries reach open sea
          // with ZERO rectangular cut-in step, ZERO green land-bridge, and identical bathymetric ocean shading!
          if (activeMetros.length && landBi > 0.01 && landBi < 0.99) {
            for (let mi = 0; mi < activeMetros.length; mi++) {
              const mh = activeMetros[mi];
              const m = mh.meta;
              if (gx < m.gx0 || gx > m.gx1 || gy < m.gy0 || gy > m.gy1) continue;
              const uf = (gx - m.gx0) / (m.gx1 - m.gx0);
              const vf = (gy - m.gy0) / (m.gy1 - m.gy0);
              const edgeD = Math.min(uf, 1 - uf, vf, 1 - vf) + (fbm2 - 0.5) * 0.07;
              const mCoastW = edgeD >= 0.18 ? 1.0 : Math.max(0.0, edgeD / 0.18);
              if (mCoastW > 0.01) {
                const hx = Math.max(0, Math.min(mh.w - 1, Math.floor(uf * mh.w)));
                const hy = Math.max(0, Math.min(mh.h - 1, Math.floor(vf * mh.h)));
                const mMat = mh.buf[(hy * mh.w + hx) * 4];
                if (mMat === 1 && landBi < 0.90) {
                  // Real OSM estuary/sea water -> pull smoothly into ocean bathymetry!
                  coastVal = coastVal * (1 - mCoastW) + 0.30 * mCoastW;
                } else if (mMat !== 1 && coastVal < 0.48) {
                  // Real OSM coastal land (Isle of Sheppey, Essex/Kent spits, Ostia beach) -> preserve land cleanly!
                  coastVal = coastVal * (1 - mCoastW) + 0.58 * mCoastW;
                }
              }
              break;
            }
          }

          if (coastVal < 0.48) {
            // Crisp bathymetric ocean shelf contours -> deep sapphire sea
            const shelf = Math.max(0, Math.min(1, (coastVal - 0.05) / 0.43));
            const shelfStep = shelf > 0.72 ? 1.0 : (shelf > 0.36 ? 0.52 : 0.14);
            const mixS = shelf * 0.65 + shelfStep * 0.35;
            const wave = (fbm2 - 0.5) * 5 + (useF5 ? (fbm5 - 0.5) * 4 : 0);
            d[o] = Math.max(0, Math.min(255, (18 + mixS * 28 + wave) | 0));
            d[o + 1] = Math.max(0, Math.min(255, (44 + mixS * 54 + wave) | 0));
            d[o + 2] = Math.max(0, Math.min(255, (74 + mixS * 52 + wave) | 0));
            d[o + 3] = 255;
            continue;
          }

          // Bilinearly blend Tactile Earth RGB + forest potential strictly across LAND neighbors (never bleeding ocean blue!)
          const w00 = l00 * (1 - fx) * (1 - fy);
          const w10 = l10 * fx * (1 - fy);
          const w01 = l01 * (1 - fx) * fy;
          const w11 = l11 * fx * fy;
          const wSum = w00 + w10 + w01 + w11;
          let r, g, b, fPot, nearElev = -1, nearRough = -1;
          if (te && wSum > 0.001) {
            const inv = 1.0 / wSum;
            r = (te[i00] * w00 + te[i10] * w10 + te[i01] * w01 + te[i11] * w11) * inv;
            g = (te[i00 + 1] * w00 + te[i10 + 1] * w10 + te[i01 + 1] * w01 + te[i11 + 1] * w11) * inv;
            b = (te[i00 + 2] * w00 + te[i10 + 2] * w10 + te[i01 + 2] * w01 + te[i11 + 2] * w11) * inv;
            fPot = (te[i00 + 3] * w00 + te[i10 + 3] * w10 + te[i01 + 3] * w01 + te[i11 + 3] * w11) * inv / 255.0;
          } else if (te) {
            // Coastal islands/peninsulas resolved by 10m hi-res mask outside coarse 22km land cells:
            // Inherit authentic regional biome RGB, forest potential & elevation from the nearest land cell (radius 1..3)!
            let sr = 0, sg = 0, sb = 0, sf = 0, se = 0, srg = 0, cnt = 0;
            for (let rad = 1; rad <= 3 && cnt === 0; rad++) {
              const yMin = Math.max(0, iy - rad), yMax = Math.min(rows - 1, iy + rad);
              const xMin = Math.max(0, ix - rad), xMax = Math.min(cols - 1, ix + rad);
              for (let yy = yMin; yy <= yMax; yy++) {
                const rowOff = yy * cols;
                for (let xx = xMin; xx <= xMax; xx++) {
                  if (Math.abs(xx - ix) !== rad && Math.abs(yy - iy) !== rad) continue;
                  const ni = (rowOff + xx) * 4;
                  if (terr[ni] > 1) {
                    sr += te[ni]; sg += te[ni + 1]; sb += te[ni + 2]; sf += te[ni + 3];
                    se += terr[ni + 1]; srg += terr[ni + 3];
                    cnt++;
                  }
                }
              }
            }
            if (cnt > 0) {
              const invC = 1.0 / cnt;
              r = sr * invC; g = sg * invC; b = sb * invC;
              fPot = (sf * invC) / 255.0;
              nearElev = se * invC * 0.65;
              nearRough = srg * invC * 0.65;
            } else {
              r = 92; g = 114; b = 68; fPot = 0.28;
            }
          } else {
            r = 92; g = 114; b = 68; fPot = 0.28;
          }

          // Smooth bilinear NW-lit fractal micro-relief (ZERO 22km grid-box seams in mountains!)
          const e00 = terr[i00 + 1], e10 = terr[i10 + 1], e01 = terr[i01 + 1], e11 = terr[i11 + 1];
          const elevBi = nearElev >= 0 ? nearElev : ((e00 * (1 - fx) + e10 * fx) * (1 - fy) + (e01 * (1 - fx) + e11 * fx) * fy);
          const roughBi = nearRough >= 0 ? nearRough : ((terr[i00 + 3] * (1 - fx) + terr[i10 + 3] * fx) * (1 - fy) + (terr[i01 + 3] * (1 - fx) + terr[i11 + 3] * fx) * fy);
          const slopeX = ((e10 - e00) * (1 - fy) + (e11 - e01) * fy) + (fbm2 - 0.5) * (1.8 + roughBi * 0.09);
          const slopeY = ((e01 - e00) * (1 - fx) + (e11 - e10) * fx) + (fbm1 - 0.5) * (1.8 + roughBi * 0.09);
          const microDetail = (useF4 ? (fbm4 - 0.5) * 10.0 : 0)
            + (useF5 ? (fbm5 - 0.5) * 9.0 : 0)
            + (useF6 ? (fbm6 - 0.5) * 8.5 : 0)
            + (useF7 ? (fbm7 - 0.5) * 7.5 : 0);
          const shade = Math.max(-28, Math.min(28, (-slopeX - slopeY) * 0.52 + (fbm3 - 0.5) * (6 + roughBi * 0.08) + microDetail));
          r += shade; g += shade * 0.96; b += shade * 0.84;

          // Real HYDE Historical Agricultural Clearance — smoothly BILINEARLY interpolated + fBm-warped (ZERO 1° grid lines!)
          let hClear = 0.0;
          if (hasHyde) {
            const hgx = gx * 0.2 - 0.5 + (fbm1 - 0.5) * 0.65;
            const hgy = gy * 0.2 - 0.5 + (fbm2 - 0.5) * 0.65;
            const hc0 = Math.max(0, Math.min(hCols - 2, Math.floor(hgx)));
            const hr0 = Math.max(0, Math.min(hRows - 2, Math.floor(hgy)));
            const hfx = Math.max(0, Math.min(1, hgx - hc0));
            const hfy = Math.max(0, Math.min(1, hgy - hr0));
            const c00 = hr0 * hCols + hc0;
            const c10 = c00 + 1;
            const c01 = c00 + hCols;
            const c11 = c01 + 1;
            const a00 = this.hydeClear[hLoOff + c00] * (1 - hT) + this.hydeClear[hHiOff + c00] * hT;
            const a10 = this.hydeClear[hLoOff + c10] * (1 - hT) + this.hydeClear[hHiOff + c10] * hT;
            const a01 = this.hydeClear[hLoOff + c01] * (1 - hT) + this.hydeClear[hHiOff + c01] * hT;
            const a11 = this.hydeClear[hLoOff + c11] * (1 - hT) + this.hydeClear[hHiOff + c11] * hT;
            if (wSum < 0.95 || landBi < 0.99) {
              // Coastal strip rescue: never let zero-valued ocean HYDE cells dilute coastal farmland & woodland to bare flat green!
              const hw00 = a00 > 1 ? (1 - hfx) * (1 - hfy) : 0;
              const hw10 = a10 > 1 ? hfx * (1 - hfy) : 0;
              const hw01 = a01 > 1 ? (1 - hfx) * hfy : 0;
              const hw11 = a11 > 1 ? hfx * hfy : 0;
              const hwSum = hw00 + hw10 + hw01 + hw11;
              if (hwSum > 0.001) {
                hClear = ((a00 * hw00 + a10 * hw10 + a01 * hw01 + a11 * hw11) / hwSum) / 255.0;
              } else {
                // All 4 nearest HYDE corners are ocean -> check ±1 neighbor ring so capes/islands inherit coastal agriculture
                let hBest = 0;
                for (let dhr = -1; dhr <= 1; dhr++) {
                  const rr = hr0 + dhr;
                  if (rr < 0 || rr >= hRows) continue;
                  for (let dhc = -1; dhc <= 1; dhc++) {
                    const cc = hc0 + dhc;
                    if (cc < 0 || cc >= hCols) continue;
                    const idxH = rr * hCols + cc;
                    const vH = this.hydeClear[hLoOff + idxH] * (1 - hT) + this.hydeClear[hHiOff + idxH] * hT;
                    if (vH > hBest) hBest = vH;
                  }
                }
                hClear = (hBest * 0.78) / 255.0;
              }
            } else {
              const vBi = (a00 * (1 - hfx) + a10 * hfx) * (1 - hfy) + (a01 * (1 - hfx) + a11 * hfx) * hfy;
              hClear = vBi / 255.0;
            }
          }

          // Real HYDE Historical Deforestation & Multi-Scale Pixel-Art Woodland Canopy
          let isForested = false;
          if (fPot > 0.10) {
            const locCut = 0.24 + hClear * 0.56;
            const canopyEdge = (useF4 ? (fbm4 - 0.5) * 0.09 : 0) + (useF5 ? (fbm5 - 0.5) * 0.06 : 0) + (useF6 ? (fbm6 - 0.5) * 0.04 : 0);
            const fVal = fPot + (fbm1 - 0.5) * 0.28 + (fbm2 - 0.5) * 0.14 + canopyEdge;
            if (fVal > locCut) {
              isForested = true;
              const depth = Math.min(1.0, (fVal - locCut) / 0.22);
              let crown = (fbm3 - 0.5) * 20 + (fbm2 - 0.5) * 14
                + (useF4 ? (fbm4 - 0.5) * 16 : 0)
                + (useF5 ? (fbm5 - 0.5) * 14 : 0)
                + (useF6 ? (fbm6 - 0.5) * 12 : 0);
              // Crisp pixel-art tree-crown stipple + SE canopy shadows at close zoom (>= 45x, matching our city park groves!)
              if (zNow >= 45) {
                const tFreq = zNow >= 600 ? 480.0 : (zNow >= 180 ? 220.0 : 95.0);
                const tx = Math.floor(gx * tFreq), ty = Math.floor(gy * tFreq);
                const tC = hash2(tx, ty, 719);
                const tNW = hash2(tx - 1, ty - 1, 719);
                if (tC > 0.64) crown += 15;
                else if (tNW > 0.64) crown -= 18;
              }
              const fr = 44 + crown * 0.75 + shade * 0.35;
              const fg = 76 + crown * 0.95 + shade * 0.45;
              const fb = 38 + crown * 0.55 + shade * 0.28;
              const blend = 0.58 + 0.36 * depth;
              r = r * (1 - blend) + fr * blend;
              g = g * (1 - blend) + fg * blend;
              b = b * (1 - blend) + fb * blend;
            } else {
              const nwStep = useF5 ? 0.018 : 0.065;
              const fValNW = fPot + (sNoise(gx - nwStep, gy - nwStep, 2.8, 41) - 0.5) * 0.28 + (sNoise(gx - nwStep, gy - nwStep, 7.5, 67) - 0.5) * 0.14 + canopyEdge;
              if (fValNW > locCut) {
                r *= 0.76; g *= 0.78; b *= 0.76;
              }
            }
          }

          // Organic Domain-Warped Pixel-Art Agricultural Field Patchwork (active zoom >= 14, ZERO square wallpaper, ZERO aliasing speckling!)
          if (!isForested && fieldFade > 0.02 && roughBi < 96 && elevBi < 178 && hClear > 0.06) {
            const wx = gx * fieldFreq + (fbm1 - 0.5) * 2.6 + (fbm2 - 0.5) * 0.9;
            const wy = gy * fieldFreq + (fbm2 - 0.5) * 2.6 - (fbm1 - 0.5) * 0.9;
            const cx = Math.floor(wx), cy = Math.floor(wy);
            const lx = wx - cx, ly = wy - cy;
            const plotH = hash2(cx, cy, 311);
            const agProb = Math.min(0.86, hClear * 1.15 + 0.06);
            if (plotH < agProb) {
              const plotType = (plotH * 997) | 0;
              // Screen-space anti-aliasing: ONLY draw dark hedgerows once a field plot is >= 8 px wide (eliminates 60x black speckling!)
              const plotPx = zNow / fieldFreq;
              const hedgeFade = plotPx <= 7.0 ? 0.0 : Math.min(1.0, (plotPx - 7.0) / 8.0);
              const isHedgerow = hedgeFade > 0.05 && (lx < 0.065 || ly < 0.065);
              const latHere = gGrid.lat0 + gy * degPerRowG;
              const lonHere = gGrid.lon0 + gx * degPerColG;
              const isEastAsia = lonHere >= 98 && latHere < 42;
              const isMed = latHere < 44.5 && lonHere >= -10 && lonHere <= 42;
              let pr, pg, pb;
              if (isHedgerow) {
                // Dark organic hedgerow / stone-wall / irrigation bund
                pr = 58 + (fbm4 - 0.5) * 14;
                pg = 78 + (fbm4 - 0.5) * 16;
                pb = 42 + (fbm4 - 0.5) * 10;
              } else if (isEastAsia) {
                // Irrigated terraced rice paddies (emerald / jade / water-glint)
                const m = plotType % 4;
                pr = m === 0 ? 86 : (m === 1 ? 104 : (m === 2 ? 78 : 118));
                pg = m === 0 ? 128 : (m === 1 ? 142 : (m === 2 ? 116 : 134));
                pb = m === 0 ? 74 : (m === 1 ? 78 : (m === 2 ? 84 : 68));
              } else if (isMed) {
                // Mediterranean wheat gold, olive groves, ploughed terracotta loam, vineyards
                const m = plotType % 5;
                pr = m === 0 ? 168 : (m === 1 ? 132 : (m === 2 ? 148 : (m === 3 ? 114 : 156)));
                pg = m === 0 ? 152 : (m === 1 ? 138 : (m === 2 ? 122 : (m === 3 ? 126 : 140)));
                pb = m === 0 ? 94  : (m === 1 ? 82  : (m === 2 ? 80  : (m === 3 ? 72  : 86)));
              } else {
                // Temperate European / Steppe / Global patchwork (rich calm deep-olive pasture + subtle warm arable patches, matching satellite Earth!)
                const m = plotType % 5;
                pr = m === 0 ? 124 : (m === 1 ? 86  : (m === 2 ? 108 : (m === 3 ? 78  : 118)));
                pg = m === 0 ? 132 : (m === 1 ? 114 : (m === 2 ? 112 : (m === 3 ? 108 : 124)));
                pb = m === 0 ? 76  : (m === 1 ? 62  : (m === 2 ? 72  : (m === 3 ? 58  : 74)));
              }
              // Crisp pixel-art plough furrows / olive-row stipple at high zoom (>= 55x)
              if (!isHedgerow && useF5) {
                const axis = (plotType & 1) ? lx : ly;
                const rowBand = ((axis * 12) | 0) & 1;
                const furrow = (rowBand ? 6 : -6) + (useF6 ? (fbm6 - 0.5) * 8 : 0);
                pr += furrow; pg += furrow * 0.95; pb += furrow * 0.8;
              }
              // Subtle NW-lit ridge relief on field hedgerows / terrace bunds
              if (isHedgerow) {
                const nwLight = (lx < 0.032 || ly < 0.032) ? 14 : -12;
                pr += nwLight; pg += nwLight; pb += nwLight * 0.8;
              }
              // Organic Pixel-Art Rural Hamlets & Market Villages at cleared farmland crossroads (zNow >= 32x, unified NW-lit style!)
              let isHamlet = false;
              if (zNow >= 32 && hClear > 0.14 && !isHedgerow && hash2(cx, cy, 941) < Math.min(0.28, hClear * 0.30)) {
                if (lx > 0.10 && lx < 0.36 && ly > 0.10 && ly < 0.36) {
                  const hxL = Math.floor((lx - 0.10) * 24), hyL = Math.floor((ly - 0.10) * 24);
                  const bh = hash2(cx * 17 + hxL, cy * 17 + hyL, 881);
                  if (bh > 0.56) {
                    isHamlet = true;
                    const litV = (bh > 0.78 ? 14 : -8);
                    if (isEastAsia) { pr = 98 + litV; pg = 106 + litV; pb = 118 + litV; }
                    else if (isMed) { pr = 192 + litV; pg = 96 + litV; pb = 62 + litV; }
                    else if (lonHere >= 66 && lonHere < 98 && latHere < 35) { pr = 192 + litV; pg = 152 + litV; pb = 108 + litV; }
                    else if (lonHere >= -12 && lonHere <= 66 && latHere >= 12 && latHere <= 37) { pr = 200 + litV; pg = 170 + litV; pb = 122 + litV; }
                    else { pr = 148 + litV; pg = 106 + litV; pb = 84 + litV; }
                  } else if (hash2(cx * 17 + hxL - 1, cy * 17 + hyL - 1, 881) > 0.56) {
                    // Crisp SE cast roof shadow
                    isHamlet = true;
                    pr = 64; pg = 68; pb = 54;
                  } else if (bh > 0.34) {
                    // Warm village lane / threshing yard
                    isHamlet = true;
                    pr = 204; pg = 192; pb = 158;
                  }
                }
              }
              const fBlend = isHamlet ? Math.min(0.92, fieldFade * 1.45) : (fieldFade * (isHedgerow ? (0.44 * hedgeFade) : 0.36));
              r = r * (1 - fBlend) + (pr + shade * (isHamlet ? 0.25 : 0.45)) * fBlend;
              g = g * (1 - fBlend) + (pg + shade * (isHamlet ? 0.25 : 0.45)) * fBlend;
              b = b * (1 - fBlend) + (pb + shade * (isHamlet ? 0.20 : 0.38)) * fBlend;
            }
          }

          // Continuous HYDE-Driven Settlement Hierarchy (mapped directly to real historical deforestation/clearance `hClear`!):
          // Starts as tiny rural hamlets (hClear 0.18-0.38) -> nucleated market villages (0.38-0.62) -> coalescing modern towns/conurbations (0.62+ & >=1800)
          if (!isForested && zNow >= 12 && roughBi < 72 && elevBi < 155 && hClear > 0.20) {
            const eraUrbBoost = curYear <= 1750 ? 0.0 : Math.min(0.32, ((curYear - 1750) / 250.0) * 0.32);
            const urbDensity = Math.min(1.0, Math.max(0.0, (hClear - 0.18) * 1.15) + eraUrbBoost * Math.max(0, hClear - 0.30));
            // Real-world geography: discrete town clusters around cities, valleys & coasts (~10-15% of modern lowlands, leaving 85% lush green countryside like Google Earth!)
            const nidHere = nmap ? nmap[iy * cols + ix] : -1;
            const cityGrav = nidHere >= 0 ? (urbBoost[nidHere] || 0) * 0.85 : 0;
            const coastGrav = (landBi > 0.48 && landBi < 0.85) ? 0.08 : 0;
            const valleyGrav = (elevBi < 42 && roughBi < 20) ? 0.06 : 0;
            const corridor = (1.0 - Math.abs(fbm1 * 2.0 - 1.0)) * 0.50 + (1.0 - Math.abs(fbm2 * 2.0 - 1.0)) * 0.50;
            const cluster = fbm2 * 0.55 + fbm3 * 0.45;
            const nucField = corridor * 0.42 + cluster * 0.58 + cityGrav + coastGrav + valleyGrav;
            const nucCut = 1.18 - urbDensity * 0.22;
            if (nucField > nucCut) {
              const sDepth = Math.min(1.0, (nucField - nucCut) / 0.10);
              const latU = gGrid.lat0 + gy * degPerRowG, lonU = gGrid.lon0 + gx * degPerColG;
              const isEA = lonU >= 98 && latU < 42, isMd = latU < 44.5 && lonU >= -10 && lonU <= 42;
              let ur, ug, ub, sLit = 0;
              if (zNow >= 150) {
                // Organic contour-warped, non-rectilinear town clusters with gardens & winding lanes (ZERO regular bathroom-tile grid!)
                const bx = gx * 95 + (fbm3 - 0.5) * 4.8 + (fbm4 - 0.5) * 1.6;
                const by = gy * 95 + (fbm4 - 0.5) * 4.8 - (fbm3 - 0.5) * 1.6;
                const bix = Math.floor(bx), biy = Math.floor(by);
                const blx = bx - bix, bly = by - biy;
                const ch = hash2(bix, biy, 641);
                // ~40% of cells stay open green gardens/trees/parks so towns feel organic & varied, never wall-to-wall grid!
                if (ch < 0.38) {
                  ur = 76; ug = 104; ub = 54; sLit = (fbm5 - 0.5) * 16;
                } else if (blx < 0.14 || bly < 0.14) {
                  // Winding country lane / town street
                  ur = curYear >= 1910 ? 186 : 204; ug = curYear >= 1910 ? 182 : 192; ub = curYear >= 1910 ? 172 : 162;
                  sLit = -6;
                } else if (blx < 0.24 || blx > 0.86 || bly < 0.24 || bly > 0.86) {
                  // Yard / garden border around each varied building
                  ur = 96; ug = 116; ub = 68; sLit = (blx > 0.86 || bly > 0.86) ? -18 : 4;
                } else {
                  if (curYear >= 1945 && ch > 0.72) {
                    ur = 148; ug = 152; ub = 156;
                  } else if (isEA) {
                    ur = ch > 0.58 ? 104 : 92; ug = ch > 0.58 ? 110 : 98; ub = ch > 0.58 ? 120 : 112;
                  } else if (isMd) {
                    ur = ch > 0.58 ? 190 : 174; ug = ch > 0.58 ? 96 : 84; ub = ch > 0.58 ? 62 : 54;
                  } else if (lonU >= 66 && lonU < 98 && latU < 35) {
                    ur = ch > 0.58 ? 190 : 176; ug = ch > 0.58 ? 150 : 120; ub = ch > 0.58 ? 106 : 88;
                  } else if (lonU >= -12 && lonU <= 66 && latU >= 12 && latU <= 37) {
                    ur = ch > 0.58 ? 198 : 182; ug = ch > 0.58 ? 168 : 150; ub = ch > 0.58 ? 122 : 106;
                  } else {
                    ur = ch > 0.58 ? 136 : 120; ug = ch > 0.58 ? 114 : 114; ub = ch > 0.58 ? 102 : 112;
                  }
                  sLit = (blx < 0.55 && bly < 0.55) ? 16 : -14;
                }
              } else {
                // Calm, non-static satellite town smudge at regional zoom (< 150x, zero 1px TV static!)
                if (isMd) { ur = 166; ug = 104; ub = 76; }
                else if (isEA) { ur = 112; ug = 118; ub = 124; }
                else { ur = 132; ug = 128; ub = 120; }
                sLit = (fbm4 - 0.5) * 14;
              }
              const sMix = Math.min(0.82, sDepth * (0.45 + urbDensity * 0.35));
              r = r * (1 - sMix) + (ur + sLit) * sMix;
              g = g * (1 - sMix) + (ug + sLit * 0.9) * sMix;
              b = b * (1 - sMix) + (ub + sLit * 0.8) * sMix;
            }
          }

          // 0) HISTORICALLY-GATED REGIONAL REAL-OSM URBANISATION (strictly macro/regional z < 180x, smooth bilinear — ZERO 100 CE modern sprawl, ZERO blocky z=8 rivers/roads!)
          const nidReg = nmap ? nmap[iy * cols + ix] : -1;
          const histCityGrav = nidReg >= 0 ? (urbBoost[nidReg] || 0) : 0;
          if (regUrbBi > 0.04 && zNow < 220) {
            // Historical evolution gating:
            // - Before 1750 CE: ONLY show urbanisation inside historically attested active cities (histCityGrav > 0.06)!
            //   (ZERO anachronistic Ruhr/Randstad/modern suburbs in 100 CE!)
            // - 1750 -> 2020 CE: smoothly bloom real OSM megaregions (China, BosWash, England, Europe, Sydney) in lockstep with industrial/modern growth!
            let eraAllow = 0.0;
            if (curYear < 1750) {
              eraAllow = histCityGrav > 0.06 ? Math.min(1.0, (histCityGrav - 0.06) * 3.5) : 0.0;
            } else {
              const modProg = Math.min(1.0, (curYear - 1750) / 235.0);
              const eraThresh = 0.72 - modProg * 0.64; // 0.72 in 1750 -> 0.08 in 1985-2020
              const organicU = regUrbBi + (fbm2 - 0.5) * 0.16 + (fbm3 - 0.5) * 0.08;
              if (organicU > eraThresh) {
                eraAllow = Math.min(1.0, (organicU - eraThresh) / 0.22);
              } else if (histCityGrav > 0.06) {
                eraAllow = Math.min(1.0, (histCityGrav - 0.06) * 3.5);
              }
            }
            // Fade out cleanly above z=130x as live z=13 real-OSM street tiles take over!
            const regZFade = zNow <= 130 ? 1.0 : Math.max(0.0, 1.0 - (zNow - 130) / 90.0);
            const uBlend = Math.min(0.84, eraAllow * regZFade * (0.40 + regUrbBi * 0.48));
            if (uBlend > 0.03) {
              const st = regStyle || "nweurope";
              const txU = Math.floor(gx * 72), tyU = Math.floor(gy * 72);
              const tLit = (hash2(txU, tyU, 521) - 0.5) * 22 + (hash2(txU - 1, tyU - 1, 521) > 0.72 ? -14 : 0);
              let ur, ug, ub;
              if (st === "eastasia") { ur = 114 + regUrbBi * 28; ug = 118 + regUrbBi * 24; ub = 126 + regUrbBi * 22; }
              else if (st === "islamic") { ur = 186 + regUrbBi * 18; ug = 158 + regUrbBi * 16; ub = 116 + regUrbBi * 14; }
              else if (st === "southasia") { ur = 176 + regUrbBi * 18; ug = 138 + regUrbBi * 16; ub = 104 + regUrbBi * 12; }
              else if (st === "nweurope") { ur = 142 + regUrbBi * 34; ug = 134 + regUrbBi * 30; ub = 126 + regUrbBi * 26; }
              else { ur = 176 + regUrbBi * 24; ug = 106 + regUrbBi * 20; ub = 78 + regUrbBi * 16; }
              r = r * (1 - uBlend) + (ur + tLit) * uBlend;
              g = g * (1 - uBlend) + (ug + tLit * 0.92) * uBlend;
              b = b * (1 - uBlend) + (ub + tLit * 0.85) * uBlend;
            }
          }

          // 0b) LIVE ON-DEMAND REAL-OSM z=12 STREET-LAYOUT + SUBTLE NW-LIT HEIGHTFIELD TILES (pre-indexed ONCE per frame -> 60fps, ZERO inner-loop trig/alloc!)
          if (activeLiveTiles.length) {
            for (let li = 0; li < activeLiveTiles.length; li++) {
              const lt = activeLiveTiles[li];
              if (gx < lt.gx0 || gx > lt.gx1 || gy < lt.gy0 || gy > lt.gy1) continue;
              const lxT = Math.max(0, Math.min(255, ((gx - lt.gx0) * lt.invGx * 256) | 0));
              const lyT = Math.max(0, Math.min(255, ((gy - lt.gy0) * lt.invGy * 256) | 0));
              const tIdx = lyT * 256 + lxT;
              const tMat = lt.mat[tIdx];
              if (tMat > 0) {
                const allowLiveUrb = curYear >= 1945
                  ? true
                  : (curYear >= 1820 ? (hClear > 0.08 || histCityGrav > 0.04) : (histCityGrav > 0.07));
                const allowLiveMot = curYear >= 1945;
                if (tMat === 1) {
                  const hiW = (((lxT + lyT) % 5) === 0 && hash2(lxT, lyT, 41) > 0.58);
                  r = r * (1 - liveVis) + (hiW ? 56 : 34) * liveVis;
                  g = g * (1 - liveVis) + (hiW ? 114 : 84) * liveVis;
                  b = b * (1 - liveVis) + (hiW ? 152 : 124) * liveVis;
                } else if (tMat === 2 && allowLiveUrb) {
                  const isTr = hash2(lxT, lyT, 719) > 0.62;
                  const pr = isTr ? 52 : 84, pg = isTr ? 86 : 116, pb = isTr ? 40 : 62;
                  r = r * (1 - liveVis * 0.85) + pr * liveVis * 0.85;
                  g = g * (1 - liveVis * 0.85) + pg * liveVis * 0.85;
                  b = b * (1 - liveVis * 0.85) + pb * liveVis * 0.85;
                } else if ((tMat === 3 && allowLiveUrb) || (tMat === 4 && allowLiveMot)) {
                  const hNW = (lxT > 0 && lyT > 0) ? lt.hgt[(lyT - 1) * 256 + (lxT - 1)] / 25.0 : 0;
                  const shS = hNW > 1.2 ? 0.72 : 1.0;
                  const sr = (curYear >= 1910 ? (tMat === 4 ? 204 : 194) : 216) * shS;
                  const sg = (curYear >= 1910 ? (tMat === 4 ? 202 : 188) : 202) * shS;
                  const sb = (curYear >= 1910 ? (tMat === 4 ? 196 : 178) : 170) * shS;
                  r = r * (1 - liveVis) + sr * liveVis;
                  g = g * (1 - liveVis) + sg * liveVis;
                  b = b * (1 - liveVis) + sb * liveVis;
                } else if ((tMat === 5 || tMat === 6) && allowLiveUrb) {
                  // Subtle NW-lit painterly heightfield roofs (matching city_hf!) with fine pixelated hinting at underlying structure
                  const lonL = lt.lonMid, latL = lt.latMid;
                  const isEA = lonL >= 98 && latL < 45;
                  const isIsl = latL < 38 && lonL >= -12 && lonL <= 66;
                  const isSA = lonL >= 66 && lonL < 98 && latL < 35;
                  const isMed = latL < 44.5 && lonL >= -10 && lonL <= 42;
                  const isModRoof = curYear >= 1935 && hash2(lxT >> 1, lyT >> 1, 521) > 0.54;
                  const hVal = lt.hgt[tIdx] / 25.0;
                  const hNW = (lxT > 0 && lyT > 0) ? lt.hgt[(lyT - 1) * 256 + (lxT - 1)] / 25.0 : hVal;
                  const hSE = (lxT < 255 && lyT < 255) ? lt.hgt[(lyT + 1) * 256 + (lxT + 1)] / 25.0 : hVal;
                  const subR = ((lxT ^ lyT) & 1);
                  let cr, cg, cb;
                  if (isModRoof) { cr = subR ? 148 : 164; cg = subR ? 152 : 158; cb = subR ? 158 : 152; }
                  else if (isEA) { cr = subR ? 104 : 90; cg = subR ? 110 : 98; cb = subR ? 122 : 112; }
                  else if (isIsl) { cr = subR ? 186 : 204; cg = subR ? 154 : 174; cb = subR ? 108 : 126; }
                  else if (isSA) { cr = subR ? 186 : 196; cg = subR ? 110 : 156; cb = subR ? 82 : 114; }
                  else if (isMed) { cr = subR ? 178 : 196; cg = subR ? 84 : 98; cb = subR ? 54 : 64; }
                  else { cr = subR ? 152 : 126; cg = subR ? 98 : 112; cb = subR ? 84 : 108; }
                  const microG = (hash2(Math.floor(gx * 240), Math.floor(gy * 240), 19) - 0.5) * 14;
                  const lit = Math.max(-28, Math.min(28, (hVal - hNW) * 14.0 - (hSE - hVal) * 8.0));
                  cr += microG + lit; cg += microG + lit * 0.92; cb += microG * 0.8 + lit * 0.80;
                  if (hNW > hVal + 0.9) { cr *= 0.68; cg *= 0.68; cb *= 0.70; }
                  r = r * (1 - liveVis) + cr * liveVis;
                  g = g * (1 - liveVis) + cg * liveVis;
                  b = b * (1 - liveVis) + cb * liveVis;
                }
              }
              break;
            }
          }

          // 1) 45km REAL-OSM REGIONAL METRO CONURBATION SHADER (drawn FIRST as the continuous regional base under city_hf!)
          //    Organic radial falloff from city center, continuous arterial roads, and realistic thin street widths at high zoom!
          let handledByHf = false;
          if (activeMetros.length) {
            for (let mi = 0; mi < activeMetros.length; mi++) {
              const mh = activeMetros[mi];
              const m = mh.meta;
              if (gx < m.gx0 || gx > m.gx1 || gy < m.gy0 || gy > m.gy1) continue;
              const wAmt = zNow >= 550 ? 0.0022 : 0.0;
              const uf = Math.max(0, Math.min(0.9999, (gx - m.gx0) / (m.gx1 - m.gx0) + (wAmt ? (fbm5 - 0.5) * wAmt : 0)));
              const vf = Math.max(0, Math.min(0.9999, (gy - m.gy0) / (m.gy1 - m.gy0) + (wAmt ? (fbm4 - 0.5) * wAmt : 0)));
              const fxT = uf * mh.w, fyT = vf * mh.h;
              const hx = Math.max(0, Math.min(mh.w - 1, Math.floor(fxT)));
              const hy = Math.max(0, Math.min(mh.h - 1, Math.floor(fyT)));
              const hIdx = (hy * mh.w + hx) * 4;
              const buf = mh.buf;
              let mat = buf[hIdx];
              if (mat === 0) continue; // Countryside transparent -> fractal fields & pixel trees show straight through!
              const hVal = buf[hIdx + 1] / 25.0;
              const ep = buf[hIdx + 2];
              const rdEra = buf[hIdx + 3];

              // Strict Era Gating so ancient cities stay compact with trunk highways, expanding organically into modern metros!
              if (mat === 5 && curYear < 1950) continue;
              if (mat === 4 && (ep < mh.eraCut - 8 || curYear < 1650)) continue;
              if (mat === 3) {
                if (rdEra === 1 && (ep < mh.eraCut - 16 || curYear < 1200)) continue;
                if (rdEra === 0 && (ep < mh.eraCut - 42 || curYear < -300)) continue;
              }
              if ((mat === 7 || mat === 8 || mat === 2) && ep < mh.eraCut) continue;
              if (mat === 6 && ep < mh.eraCut - 22) continue;

              // At close zoom (>= 450x), a 160m metro road texel would be 300m wide if filled solid beige!
              // Keep only a crisp thin arterial spine down the texel center and fill the rest with matching urban blocks!
              if (zNow >= 450 && (mat === 3 || mat === 4 || mat === 5) && ep >= mh.eraCut - 10) {
                const subX = Math.abs((fxT - hx) - 0.5);
                const subY = Math.abs((fyT - hy) - 0.5);
                const spineHalf = mat === 5 ? 0.16 : (mat === 3 ? 0.14 : 0.10);
                if (subX > spineHalf && subY > spineHalf) {
                  mat = ((hx + hy) & 1) ? 8 : 7;
                }
              }

              // Organic Radial Falloff from Historic City Center (ZERO rectangular box outline!)
              const cxU = m.cxU !== undefined ? m.cxU : 0.5;
              const cyV = m.cyV !== undefined ? m.cyV : 0.5;
              const edgeD = Math.min(uf, 1 - uf, vf, 1 - vf) + (fbm2 - 0.5) * 0.08;
              const boxFade = edgeD >= 0.14 ? 1.0 : Math.max(0.0, edgeD / 0.14);
              let edgeFade;
              if (mat === 1 || (mat === 3 && rdEra === 0)) {
                // Major rivers & trunk highways stay continuous all the way to the regional network handoff!
                edgeFade = boxFade;
              } else {
                const rNorm = Math.hypot((uf - cxU) / 0.50, (vf - cyV) / 0.46) + (fbm2 - 0.5) * 0.24 + (fbm3 - 0.5) * 0.09;
                const radFade = rNorm <= 0.56 ? 1.0 : Math.max(0.0, 1.0 - (rNorm - 0.56) / 0.44);
                edgeFade = Math.min(radFade, boxFade);
              }
              if (edgeFade <= 0.01) continue;
              edgeFade *= metroVis;
              handledByHf = true;

              const st = mh.style;
              let cr, cg, cb;
              if (mat === 1) {
                const hi = (((hx + hy) % 5) === 0 && hash2(hx, hy, 41) > 0.58);
                cr = hi ? 56 : 34; cg = hi ? 114 : 84; cb = hi ? 152 : 124;
              } else if (mat === 2) { cr = 198; cg = 186; cb = 152; }
              else if (mat === 5) { cr = 210; cg = 216; cb = 224; }
              else if (mat === 3) {
                cr = curYear >= 1900 ? 210 : 220;
                cg = curYear >= 1900 ? 204 : 208;
                cb = curYear >= 1900 ? 188 : 174;
              } else if (mat === 4) {
                cr = curYear >= 1900 ? 190 : 204;
                cg = curYear >= 1900 ? 186 : 192;
                cb = curYear >= 1900 ? 176 : 164;
              } else if (mat === 6) {
                const tFreq = zNow >= 600 ? 480.0 : 180.0;
                const isTree = zNow >= 45 ? (hash2(Math.floor(gx * tFreq), Math.floor(gy * tFreq), 719) > 0.62) : (hash2(hx, hy, 719) > 0.68);
                cr = isTree ? 52 : 84; cg = isTree ? 86 : 116; cb = isTree ? 40 : 62;
              } else {
                // Subtle painterly NW-lit heightfield roof shading (matches inner city_hf seamlessly — ZERO harsh geometric courtyard boxes!)
                const isOuterMod = curYear >= 1915 && ep < 135;
                const microF = zNow >= 350 ? 280.0 : 120.0;
                const mx = Math.floor(gx * microF), my = Math.floor(gy * microF);
                const mH = hash2(mx, my, 577);
                const mNW = hash2(mx - 1, my - 1, 577);
                const subRoof = (mat === 8 || mH > 0.56) ? 1 : 0;
                if (zNow >= 350 && mH < 0.13) {
                  // Subtle narrow pixel-art alley / lane hint between roof clusters
                  cr = curYear >= 1910 ? 186 : 206; cg = curYear >= 1910 ? 180 : 194; cb = curYear >= 1910 ? 168 : 164;
                } else if (isOuterMod && hash2(hx >> 1, hy >> 1, 521) > 0.48) {
                  cr = subRoof ? 142 : 160; cg = subRoof ? 146 : 154; cb = subRoof ? 152 : 148;
                } else if (st === "eastasia") {
                  cr = subRoof ? 104 : 90; cg = subRoof ? 110 : 98; cb = subRoof ? 122 : 112;
                } else if (st === "islamic") {
                  cr = subRoof ? 186 : 204; cg = subRoof ? 154 : 174; cb = subRoof ? 108 : 126;
                } else if (st === "southasia") {
                  cr = subRoof ? 186 : 196; cg = subRoof ? 110 : 156; cb = subRoof ? 82 : 114;
                } else if (st === "nweurope") {
                  cr = subRoof ? 154 : 126; cg = subRoof ? 98 : 112; cb = subRoof ? 82 : 108;
                } else {
                  cr = subRoof ? 178 : 196; cg = subRoof ? 86 : 100; cb = subRoof ? 56 : 68;
                }
                // Subtle pixelated micro-heightfield bevel hinting at underlying roof ridges & cast shadows!
                if (zNow >= 250) {
                  const mLit = (mH - mNW) * 26.0;
                  cr += mLit; cg += mLit * 0.90; cb += mLit * 0.78;
                }
              }

              const hNW = (hx > 0 && hy > 0) ? buf[((hy - 1) * mh.w + (hx - 1)) * 4 + 1] / 25.0 : hVal;
              const hSE = (hx < mh.w - 1 && hy < mh.h - 1) ? buf[((hy + 1) * mh.w + (hx + 1)) * 4 + 1] / 25.0 : hVal;
              const gr = (hash2(hx, hy, 29) - 0.5) * 10;
              const lit = Math.max(-28, Math.min(28, (hVal - hNW) * 14.0 - (hSE - hVal) * 8.0));
              cr += gr + lit; cg += gr + lit * 0.92; cb += gr * 0.8 + lit * 0.80;
              if (hNW > hVal + 0.9) { cr *= 0.68; cg *= 0.68; cb *= 0.70; }
              r = r * (1 - edgeFade) + cr * edgeFade;
              g = g * (1 - edgeFade) + cg * edgeFade;
              b = b * (1 - edgeFade) + cb * edgeFade;
              break;
            }
          }

          // 2) 100% REAL-OSM 5km HISTORIC CORE SHADER (blended ON TOP of activeMetros -> ZERO green ellipse, smooth gradual radial decrease in precision!)
          if (activeHfs.length) {
            for (let hi = 0; hi < activeHfs.length; hi++) {
              const hf = activeHfs[hi];
              const m = hf.meta;
              if (gx < m.gx0 || gx > m.gx1 || gy < m.gy0 || gy > m.gy1) continue;
              const uf = (gx - m.gx0) / (m.gx1 - m.gx0);
              const vf = (gy - m.gy0) / (m.gy1 - m.gy0);
              const hx = Math.max(0, Math.min(hf.w - 1, Math.floor(uf * hf.w)));
              const hy = Math.max(0, Math.min(hf.h - 1, Math.floor(vf * hf.h)));
              const hIdx = (hy * hf.w + hx) * 4;
              const buf = hf.buf;
              let mat = buf[hIdx];
              let hVal = buf[hIdx + 1] / 25.0;
              const ep = buf[hIdx + 2];
              const monTag = buf[hIdx + 3];

              // Wide, organic gradual radial cross-fade (0.52 -> 1.00) directly into metro_hf underneath — ZERO harsh ring or green moat!
              const rDist = Math.hypot((uf - 0.5) / 0.48, (vf - 0.5) / 0.48) + (fbm3 - 0.5) * 0.16;
              const edgeFade = rDist <= 0.52 ? 1.0 : Math.max(0.0, 1.0 - (rDist - 0.52) / 0.48);
              if (edgeFade <= 0.01) continue;
              const inEra = ep >= hf.eraCut;

              // Era-gating for dated monuments (e.g. Colosseum >= 80, St. Peter's >= 1506, Hagia Sophia >= 537, Tower >= 1078)
              if (monTag === 80 && curYear < 80) { mat = 7; hVal = 4.2; }
              else if (monTag === 81 && curYear >= 560 && hf.key === "rome") { mat = (mat === 11 ? 5 : 13); hVal = (mat === 5 ? 1.0 : 2.1); }
              else if (monTag === 82 && curYear < 125) { mat = 7; hVal = 4.2; }
              else if (monTag === 83 && curYear < 1506) { mat = 7; hVal = 4.0; }
              else if (monTag === 84 && curYear < 537) { mat = 7; hVal = 4.0; }
              else if (monTag === 85 && curYear < 1078) { mat = 7; hVal = 4.0; }
              else if (monTag === 86 && curYear < 1675) { mat = 7; hVal = 4.0; }

              // Outside active historical urban perimeter: let underlying metro_hf / fractal landscape show through!
              const nearRim = ep >= hf.eraCut - 24;
              if (!inEra && monTag === 0 && mat !== 1 && mat !== 2 && mat !== 10 && !(mat === 3 && nearRim)) {
                continue;
              }
              // In outer transition rim, don't overwrite metro_hf urban fabric with flat city_hf green grass!
              if (handledByHf && mat === 5 && rDist > 0.65) {
                continue;
              }
              handledByHf = true;

              // Distinct 20th-century modernist slab/tower redevelopment outside preserved historic old towns (ep < 155, yr >= 1915)!
              let isModernSlab = false;
              if (curYear >= 1915 && ep < 155 && monTag === 0 && (mat === 7 || mat === 8 || mat === 9)) {
                const modWave = Math.min(1.0, (curYear - 1915) / 85.0);
                if (fbm2 * 0.6 + fbm3 * 0.4 < modWave * 0.85) {
                  const sbx = Math.floor(hx / 7), sby = Math.floor(hy / 7);
                  const slx = (hx % 7) / 7, sly = (hy % 7) / 7;
                  const sbh = hash2(sbx, sby, 613);
                  if (slx > 0.18 && slx < 0.82 && sly > 0.20 && sly < 0.80) {
                    isModernSlab = true;
                    hVal = sbh > 0.62 ? 8.4 : 6.4;
                  } else {
                    mat = sbh < 0.28 ? 5 : 9;
                    hVal = 1.1;
                  }
                }
              }

              // Regional architectural color palette per city!
              const st = hf.style;
              let cr, cg, cb;
              if (mat === 1) {
                const hi = (((hx + hy) % 5) === 0 && hash2(hx, hy, 41) > 0.58);
                cr = hi ? 56 : 34; cg = hi ? 114 : 84; cb = hi ? 152 : 124;
              } else if (mat === 2) { cr = 206; cg = 194; cb = 156; }
              else if (mat === 3 || mat === 4) {
                cr = curYear >= 1910 ? 204 : 226;
                cg = curYear >= 1910 ? 200 : 214;
                cb = curYear >= 1910 ? 186 : 178;
              } else if (mat === 5) { cr = 92; cg = 126; cb = 66; }
              else if (mat === 6) { cr = 60; cg = 94; cb = 44; }
              else if (mat === 9) { cr = 214; cg = 200; cb = 166; }
              else if (mat === 10) { cr = 220; cg = 206; cb = 172; }
              else if (mat === 11) { cr = 228; cg = 206; cb = 152; }
              else if (mat === 12) {
                if (st === "islamic") { cr = 62; cg = 156; cb = 160; }
                else { cr = 178; cg = 170; cb = 150; }
              } else if (mat === 13) { cr = 168; cg = 158; cb = 128; }
              else if (isModernSlab) { cr = 154; cg = 162; cb = 170; }
              else if (st === "eastasia") {
                if (mat === 8) { cr = 176; cg = 76; cb = 58; }
                else { cr = 92; cg = 102; cb = 116; }
              } else if (st === "islamic") {
                if (mat === 8) { cr = 186; cg = 154; cb = 108; }
                else { cr = 204; cg = 174; cb = 126; }
              } else if (st === "southasia") {
                if (mat === 8) { cr = 188; cg = 106; cb = 78; }
                else { cr = 198; cg = 160; cb = 114; }
              } else if (st === "nweurope") {
                if (curYear >= 1800) {
                  if (mat === 8) { cr = 156; cg = 96; cb = 78; }
                  else { cr = 114; cg = 116; cb = 124; }
                } else {
                  if (mat === 8) { cr = 136; cg = 96; cb = 76; }
                  else { cr = 152; cg = 108; cb = 82; }
                }
              } else {
                // Mediterranean (Rome, Venice, Florence, Athens, Constantinople, Alexandria)
                if (mat === 8) { cr = 176; cg = 82; cb = 52; }
                else { cr = 198; cg = 96; cb = 62; }
              }

              // Live NW-Lit Pixel-Heightfield Slope & Multi-Step Cast Shadows!
              const hNW = (hx > 0 && hy > 0) ? buf[((hy - 1) * hf.w + (hx - 1)) * 4 + 1] / 25.0 : hVal;
              const hSE = (hx < hf.w - 1 && hy < hf.h - 1) ? buf[((hy + 1) * hf.w + (hx + 1)) * 4 + 1] / 25.0 : hVal;
              const hNW2 = (hx > 1 && hy > 1) ? buf[((hy - 2) * hf.w + (hx - 2)) * 4 + 1] / 25.0 : hVal;
              const gr = (hash2(hx, hy, 19) - 0.5) * 12;
              const lit = Math.max(-32, Math.min(32, (hVal - hNW) * 15.0 - (hSE - hVal) * 9.0));
              cr += gr + lit; cg += gr + lit * 0.92; cb += gr * 0.8 + lit * 0.80;
              if (hNW > hVal + 0.9 || hNW2 > hVal + 2.3) {
                cr *= 0.66; cg *= 0.66; cb *= 0.68;
              }
              const mix = edgeFade * coreVis;
              r = r * (1 - mix) + cr * mix;
              g = g * (1 - mix) + cg * mix;
              b = b * (1 - mix) + cb * mix;
              break;
            }
          }

          // LOW-RES (80x80) REAL-OSM WORLD CITY SHADER (176 major cities worldwide: real OSM footprint, street layout, river & regional style!)
          if (!handledByHf && activeMiniHfs.length) {
            for (let mi = 0; mi < activeMiniHfs.length; mi++) {
              const mh = activeMiniHfs[mi];
              const m = mh.meta;
              if (gx < m.gx0 || gx > m.gx1 || gy < m.gy0 || gy > m.gy1) continue;
              const wAmt = zNow >= 450 ? 0.004 : 0.0;
              const uf = Math.max(0, Math.min(0.9999, (gx - m.gx0) / (m.gx1 - m.gx0) + (wAmt ? (fbm5 - 0.5) * wAmt : 0)));
              const vf = Math.max(0, Math.min(0.9999, (gy - m.gy0) / (m.gy1 - m.gy0) + (wAmt ? (fbm4 - 0.5) * wAmt : 0)));
              const hx = Math.max(0, Math.min(mh.w - 1, Math.floor(uf * mh.w)));
              const hy = Math.max(0, Math.min(mh.h - 1, Math.floor(vf * mh.h)));
              const hIdx = (hy * mh.w + hx) * 4;
              const buf = mh.buf;
              const mat = buf[hIdx];
              if (mat === 0) continue;
              const hVal = buf[hIdx + 1] / 25.0;
              const ep = buf[hIdx + 2];

              if (mat === 4 && (ep < mh.eraCut - 8 || curYear < 1200)) continue;
              if (mat === 3 && ep < mh.eraCut - 26) continue;
              if ((mat === 7 || mat === 8) && ep < mh.eraCut) continue;
              if (mat === 6 && ep < mh.eraCut - 18) continue;

              const rNorm = Math.hypot((uf - 0.5) / 0.46, (vf - 0.5) / 0.46) + (fbm2 - 0.5) * 0.22;
              let edgeFade = mat === 1
                ? Math.min(1.0, Math.min(uf, 1 - uf, vf, 1 - vf) / 0.14)
                : (rNorm <= 0.58 ? 1.0 : Math.max(0.0, 1.0 - (rNorm - 0.58) / 0.40));
              if (edgeFade <= 0.01) continue;
              edgeFade *= miniVis;
              handledByHf = true;

              const st = mh.style;
              let cr, cg, cb;
              const isCityWall = (mat === 7 || mat === 8) && curYear >= -500 && curYear <= 1850 && mh.popK >= 12 && ep >= mh.eraCut && ep < mh.eraCut + 13;
              if (mat === 1) {
                const hi = (((hx + hy) % 5) === 0 && hash2(hx, hy, 41) > 0.58);
                cr = hi ? 56 : 34; cg = hi ? 114 : 84; cb = hi ? 152 : 124;
              } else if (isCityWall) {
                // Crisp NW-lit crenellated stone city circuit wall wrapping the historical perimeter!
                const merlon = ((hx + hy) & 1) ? 14 : -10;
                cr = 204 + merlon; cg = 194 + merlon; cb = 166 + merlon;
              } else if (mat === 3 || mat === 4) {
                cr = curYear >= 1900 ? 206 : 220;
                cg = curYear >= 1900 ? 200 : 208;
                cb = curYear >= 1900 ? 186 : 174;
              } else if (mat === 6) {
                const isTree = hash2(hx, hy, 719) > 0.64;
                cr = isTree ? 52 : 84; cg = isTree ? 86 : 116; cb = isTree ? 40 : 62;
              } else {
                // Subtle painterly NW-lit heightfield roof shading (matches city_hf seamlessly — ZERO harsh geometric courtyard boxes!)
                const isOuterMod = curYear >= 1915 && ep < 145;
                const microF = zNow >= 350 ? 280.0 : 120.0;
                const mx = Math.floor(gx * microF), my = Math.floor(gy * microF);
                const mH = hash2(mx, my, 577);
                const mNW = hash2(mx - 1, my - 1, 577);
                const subRoof = (mat === 8 || mH > 0.56) ? 1 : 0;
                if (zNow >= 350 && mH < 0.13) {
                  cr = curYear >= 1910 ? 186 : 206; cg = curYear >= 1910 ? 180 : 194; cb = curYear >= 1910 ? 168 : 164;
                } else if (isOuterMod && hash2(hx >> 1, hy >> 1, 521) > 0.48) {
                  cr = subRoof ? 144 : 162; cg = subRoof ? 148 : 156; cb = subRoof ? 154 : 150;
                } else if (st === "eastasia") {
                  cr = subRoof ? 104 : 90; cg = subRoof ? 110 : 98; cb = subRoof ? 122 : 112;
                } else if (st === "islamic") {
                  cr = subRoof ? 186 : 204; cg = subRoof ? 154 : 174; cb = subRoof ? 108 : 126;
                } else if (st === "southasia") {
                  cr = subRoof ? 186 : 196; cg = subRoof ? 110 : 156; cb = subRoof ? 82 : 114;
                } else if (st === "mesoamerica") {
                  cr = subRoof ? 196 : 180; cg = subRoof ? 168 : 146; cb = subRoof ? 124 : 104;
                } else if (st === "nweurope") {
                  cr = subRoof ? 154 : 126; cg = subRoof ? 98 : 112; cb = subRoof ? 82 : 108;
                } else {
                  cr = subRoof ? 178 : 196; cg = subRoof ? 86 : 100; cb = subRoof ? 56 : 68;
                }
                if (zNow >= 250) {
                  const mLit = (mH - mNW) * 26.0;
                  cr += mLit; cg += mLit * 0.90; cb += mLit * 0.78;
                }
              }

              const hNW = (hx > 0 && hy > 0) ? buf[((hy - 1) * mh.w + (hx - 1)) * 4 + 1] / 25.0 : hVal;
              const hSE = (hx < mh.w - 1 && hy < mh.h - 1) ? buf[((hy + 1) * mh.w + (hx + 1)) * 4 + 1] / 25.0 : hVal;
              const gr = (hash2(hx, hy, 29) - 0.5) * 10;
              const lit = Math.max(-28, Math.min(28, (hVal - hNW) * 14.0 - (hSE - hVal) * 8.0));
              cr += gr + lit; cg += gr + lit * 0.92; cb += gr * 0.8 + lit * 0.80;
              if (hNW > hVal + 0.9) { cr *= 0.68; cg *= 0.68; cb *= 0.70; }
              r = r * (1 - edgeFade) + cr * edgeFade;
              g = g * (1 - edgeFade) + cg * edgeFade;
              b = b * (1 - edgeFade) + cb * edgeFade;
              break;
            }
          }

          // Universal Regional Material-Culture City Shader (for the remaining small towns without a dedicated OSM heightfield!)
          if (!handledByHf && activeCities.length) {
            for (let ci = 0; ci < activeCities.length; ci++) {
              const ac = activeCities[ci];
              if (gx < ac.gx0 || gx > ac.gx1 || gy < ac.gy0 || gy > ac.gy1) continue;
              const dx = gx - ac.cgx, dy = gy - ac.cgy;
              const rDist = Math.hypot(dx, dy);
              const distR = rDist / ac.radG;

              // Organic radial consular avenues (6-8 spokes per city, curved naturally by terrain fBm!)
              const nSpokes = 6 + (ac.id % 3);
              const ang = Math.atan2(dy, dx);
              const angWarp = ang + (fbm1 - 0.5) * 0.34 + (fbm2 - 0.5) * 0.14;
              const spNorm = ((angWarp / (Math.PI * 2)) * nSpokes + nSpokes * 4) % 1.0;
              const dSpoke = Math.min(spNorm, 1.0 - spNorm) * ((Math.PI * 2 * Math.max(0.01, rDist)) / nSpokes);
              // Star-shaped urban sprawl: built-up lobes stretch naturally outward along the radial highways!
              const spokeBoost = Math.exp(-dSpoke / Math.max(0.015, ac.radG * 0.24)) * 0.30;
              const edgeWarp = distR - spokeBoost + (fbm2 - 0.5) * 0.34 + (fbm3 - 0.5) * 0.14;
              if (edgeWarp >= 1.08 && distR >= 1.28) continue;

              // Curving avenues & concentric historic ring roads — SKIP synthetic spokes when real OSM street plan takes over at zoom >= 80x!
              const skipSynthAve = ac.hasRealPlan && zNow >= 80;
              const aveW = Math.max(0.0022, Math.min(0.012, 1.35 / Math.max(20, zNow)));
              const rWarp = rDist + (fbm2 - 0.5) * ac.radG * 0.16;
              const onSpoke = !skipSynthAve && dSpoke < aveW && distR < 1.28 && rDist > ac.radG * 0.08;
              const onRing = !skipSynthAve && edgeWarp < 0.96 && (
                Math.abs(rWarp - ac.radG * 0.34) < aveW * 0.85 ||
                (Math.abs(rWarp - ac.radG * 0.68) < aveW * 0.72 && edgeWarp < 0.86)
              );
              const isAvenue = onSpoke || onRing;

              if (edgeWarp >= 1.04 && !onSpoke) continue;

              // Internal green parks, gardens, river meadows & commons inside the conurbation
              const parkVal = fbm2 * 0.65 + fbm3 * 0.35;
              if (!isAvenue && parkVal > 0.76 && edgeWarp > 0.15) {
                r = r * 0.55 + (64 + (fbm4 - 0.5) * 18) * 0.45;
                g = g * 0.55 + (104 + (fbm4 - 0.5) * 22) * 0.45;
                b = b * 0.55 + (52 + (fbm4 - 0.5) * 14) * 0.45;
                break;
              }

              const dens = Math.max(0, Math.min(1, (1.04 - edgeWarp) / 0.36));

              // GRADUAL PIECEMEAL MATERIAL-CULTURE ISLANDISATION (anchored to each city's regional vernacular!)
              const corePreserv = Math.max(0, Math.min(1, (0.42 - edgeWarp) / 0.34));
              const islandSeed = fbm2 * 0.52 + fbm3 * 0.33 + fbm4 * 0.15;
              const concStart = (ac.style === "nweurope" || ac.style === "mediterranean") ? 1900 : 1925;
              const concWave = curYear <= concStart ? 0.0 : Math.min(1.0, (curYear - concStart) / 115.0);
              const isConcrete = concWave > 0.02 && islandSeed < (concWave * (1.05 - corePreserv * 0.72));
              const indStart = ac.style === "nweurope" ? 1780 : (ac.style === "eastasia" ? 1868 : 1830);
              const indWave = curYear <= indStart ? 0.0 : Math.min(1.0, (curYear - indStart) / 130.0);
              const isIndustrial = !isConcrete && indWave > 0.02 && islandSeed < (indWave * (1.02 - corePreserv * 0.45));

              if (isAvenue) {
                // Crisp warm sunlit stone/travertine/asphalt avenue connecting core -> suburbs -> countryside!
                const roadFade = distR <= 0.95 ? 1.0 : Math.max(0.0, 1.0 - (distR - 0.95) / 0.33);
                const br = isConcrete ? 168 : (ac.style === "islamic" ? 214 : 212);
                const bg = isConcrete ? 170 : (ac.style === "islamic" ? 194 : 198);
                const bb = isConcrete ? 174 : (ac.style === "islamic" ? 154 : 166);
                const bMix = Math.min(0.86, roadFade * 0.88);
                r = r * (1 - bMix) + br * bMix;
                g = g * (1 - bMix) + bg * bMix;
                b = b * (1 - bMix) + bb * bMix;
                break;
              }

              // Dense two-tone architectural PALAZZO COURTYARD blocks inside the city fabric (ZERO clashing vector building blobs!)
              // Creates cohesive two-tone pitched roof wings wrapping around sunlit inner atriums/courtyards!
              const bFreq = zNow >= 2500 ? 290.0 : (zNow >= 800 ? 195.0 : (zNow >= 220 ? 140.0 : 95.0));
              let uCoord, vCoord;
              if (ac.isPlannedGrid) {
                uCoord = gx * bFreq + (fbm3 - 0.5) * 0.28;
                vCoord = gy * bFreq + (fbm4 - 0.5) * 0.28;
              } else {
                const secIdx = Math.floor(((angWarp / (Math.PI * 2)) * nSpokes + nSpokes * 4)) % nSpokes;
                const secAng = ((secIdx + 0.5) / nSpokes) * Math.PI * 2;
                const ca = Math.cos(secAng), sa = Math.sin(secAng);
                uCoord = (dx * ca + dy * sa) * bFreq + (fbm3 - 0.5) * 0.85;
                vCoord = (-dx * sa + dy * ca) * (bFreq * 0.78) + (fbm4 - 0.5) * 0.85;
              }
              const rowIdx = Math.floor(vCoord);
              const stagU = uCoord + (ac.isPlannedGrid ? 0 : (hash2(rowIdx, ac.id, 821) - 0.5) * 0.85);
              const bcx = Math.floor(stagU), bcy = rowIdx;
              const blx = stagU - bcx, bly = vCoord - bcy;
              const lotH = hash2(bcx, bcy, 919);

              // Anti-aliased street alleys & palazzo interior courtyards!
              const blkPx = zNow / bFreq;
              const isStreet = blkPx >= 4.2 && (blx < 0.13 || bly < 0.14);
              const isPiazza = blkPx >= 3.5 && (fbm4 > 0.76 && fbm3 > 0.58);
              // Two-tone pitched palazzo wings wrapping around a sunlit rectangular courtyard (or garden)
              const isCourtyard = !isPiazza && !isStreet && blkPx >= 5.5 && lotH > 0.24 && blx > 0.34 && blx < 0.72 && bly > 0.34 && bly < 0.72;
              // Crisp two-tone roof ridge split (NW sunlit roof face vs SE shaded roof face!)
              const isSunlitFace = (blx + bly) < 1.04;

              if (lotH < dens * 0.96 + 0.08) {
                let ur, ug, ub;
                if (isPiazza) {
                  ur = 212; ug = 200; ub = 168;
                } else if (isStreet) {
                  ur = isConcrete ? 142 : (ac.style === "islamic" ? 186 : 172);
                  ug = isConcrete ? 146 : (ac.style === "islamic" ? 168 : 160);
                  ub = isConcrete ? 150 : (ac.style === "islamic" ? 136 : 134);
                } else if (isCourtyard) {
                  // Sunlit travertine atrium or enclosed green palazzo garden
                  const isGarden = lotH > 0.70;
                  ur = isGarden ? 96  : 196;
                  ug = isGarden ? 122 : 184;
                  ub = isGarden ? 68  : 154;
                } else {
                  // Crisp two-tone pitched roof (NW sunlit face vs SE shaded eaves, zero muddy noise!)
                  const sunSide = (isSunlitFace ? 18 : -20) + (lotH - 0.5) * 18;
                  if (isConcrete) {
                    const modT = (bcx * 7 + bcy * 13) & 3;
                    ur = (modT === 0 ? 148 : (modT === 1 ? 132 : 162)) + sunSide;
                    ug = (modT === 0 ? 152 : (modT === 1 ? 140 : 160)) + sunSide;
                    ub = (modT === 0 ? 158 : (modT === 1 ? 150 : 158)) + sunSide;
                  } else if (isIndustrial) {
                    const indT = (bcx * 5 + bcy * 11) & 2;
                    ur = (indT === 0 ? 162 : (ac.style === "mediterranean" ? 176 : 122)) + sunSide;
                    ug = (indT === 0 ? 98  : (ac.style === "mediterranean" ? 106 : 118)) + sunSide * 0.7;
                    ub = (indT === 0 ? 80  : (ac.style === "mediterranean" ? 78  : 124)) + sunSide * 0.6;
                  } else if (ac.style === "eastasia") {
                    if (lotH < 0.08) { ur = 182 + sunSide; ug = 76 + sunSide * 0.5; ub = 58 + sunSide * 0.4; }
                    else { ur = 90 + sunSide; ug = 98 + sunSide; ub = 110 + sunSide; }
                  } else if (ac.style === "islamic") {
                    if (lotH < 0.05) { ur = 66 + sunSide; ug = 156 + sunSide; ub = 160 + sunSide; }
                    else { ur = 202 + sunSide; ug = 176 + sunSide * 0.8; ub = 136 + sunSide * 0.6; }
                  } else if (ac.style === "southasia") {
                    if (lotH < 0.14) { ur = 190 + sunSide; ug = 106 + sunSide * 0.7; ub = 80 + sunSide * 0.5; }
                    else { ur = 198 + sunSide; ug = 160 + sunSide * 0.8; ub = 116 + sunSide * 0.6; }
                  } else if (ac.style === "seasia") {
                    ur = (lotH < 0.10 ? 198 : 150) + sunSide;
                    ug = (lotH < 0.10 ? 164 : 114) + sunSide * 0.8;
                    ub = (lotH < 0.10 ? 86  : 76 ) + sunSide * 0.5;
                  } else if (ac.style === "african") {
                    ur = (lotH < 0.15 ? 208 : 186) + sunSide;
                    ug = (lotH < 0.15 ? 196 : 136) + sunSide * 0.8;
                    ub = (lotH < 0.15 ? 168 : 96 ) + sunSide * 0.6;
                  } else if (ac.style === "mediterranean") {
                    if (lotH < 0.10) { ur = 212 + sunSide; ug = 200 + sunSide; ub = 172 + sunSide; }
                    else { ur = 196 + sunSide; ug = 102 + sunSide * 0.7; ub = 66 + sunSide * 0.5; }
                  } else {
                    ur = 146 + sunSide; ug = 104 + sunSide * 0.7; ub = 82 + sunSide * 0.5;
                  }
                }
                const uBlend = Math.min(0.94, dens * 1.18);
                r = r * (1 - uBlend) + ur * uBlend;
                g = g * (1 - uBlend) + ug * uBlend;
                b = b * (1 - uBlend) + ub * uBlend;
              }
              break;
            }
          }

          // Crisp sunlit shoreline rim right along the coast
          if (coastVal < 0.54) {
            const rim = (0.54 - coastVal) / 0.06;
            r = r * (1 - rim * 0.25) + 198 * (rim * 0.25);
            g = g * (1 - rim * 0.25) + 188 * (rim * 0.25);
            b = b * (1 - rim * 0.25) + 152 * (rim * 0.25);
          }

          // Inner-Glow Border Ribbons (ONLY when user switches to 'ribbons' mode; ZERO wash in 'network' mode!)
          if (isRibbons) {
            const nx = Math.min(cols - 1, Math.round(gx));
            const ny = Math.min(rows - 1, Math.round(gy));
            const cIdx = ny * cols + nx;
            const pid = polPix[cIdx];
            if (pid > 0 && pid < 8192 && this.polHas[pid]) {
              const pL = nx > 0 ? polPix[cIdx - 1] : 0;
              const pR = nx < cols - 1 ? polPix[cIdx + 1] : 0;
              const pU = ny > 0 ? polPix[cIdx - cols] : 0;
              const pD = ny < rows - 1 ? polPix[cIdx + cols] : 0;
              if (pL !== pid || pR !== pid || pU !== pid || pD !== pid) {
                r = r * 0.35 + this.polR[pid] * 0.65;
                g = g * 0.35 + this.polG[pid] * 0.65;
                b = b * 0.35 + this.polB[pid] * 0.65;
              }
            }
          }

          d[o] = Math.max(0, Math.min(255, r | 0));
          d[o + 1] = Math.max(0, Math.min(255, g | 0));
          d[o + 2] = Math.max(0, Math.min(255, b | 0));
          d[o + 3] = 255;
        }
      }
      this.satCtx.putImageData(this.satImg, 0, 0);
      this._satTerrainKey = satKey;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.satCanvas, 0, 0, W, H);
    }

  drawLiveForcePulses(ctx, W, H) {
    if (!this.world || !this.opts.polities || this.mode === "plague" || this.isPrehistActive()) return;
    if (this.visualStyle !== "centers" || this.zoom > 8.5 || this.netWeight <= 0.05) return;
    const z = this.zoom;
    const zScale = Math.min(2.1, Math.max(0.75, 0.72 + Math.log1p(z) * 0.34));
    const maxJump = 125 * z;
    // Continuous 60fps interpolated historical year during Play (smoothly animates wavefronts & node ignition like conquests!)
    const curYrBase = this.getCurrentYear();
    const decs = this.world.decades || [];
    const decIdx = Math.max(0, this.timeIdx - this.prehistCount);
    const nextYr = (decIdx + 1 < decs.length) ? decs[decIdx + 1] : (curYrBase + 10);
    const curYrNet = this.playing ? (curYrBase + (nextYr - curYrBase) * Math.max(0.0, Math.min(1.0, this.playFrac || 0))) : curYrBase;
    if (curYrNet < -2250 || curYrNet > 2025) return;
    const spFade = (z <= 5.5 ? 1.0 : Math.max(0.0, 1.0 - (z - 5.5) / 3.0)) * Math.min(1.0, this.netWeight * 1.2);
    if (spFade <= 0.04) return;

    const relayEnv = (yr, r0, p0, p1, f1) => {
      if (yr <= r0 || yr >= f1) return 0.0;
      if (yr < p0) { const t = (yr - r0) / (p0 - r0); return 0.5 - 0.5 * Math.cos(Math.PI * t); }
      if (yr <= p1) return 1.0;
      const t = (yr - p1) / (f1 - p1);
      return 0.5 + 0.5 * Math.cos(Math.PI * t);
    };
    // Animated wavefront: head sweeps 0 -> 1 smoothly at 60fps, tail follows behind to fade from the rear!
    const waveProg = (yr, r0, f1) => {
      if (yr <= r0 || yr >= f1) return { env: 0, head: 0, tail: 0, p: 0 };
      const p = (yr - r0) / (f1 - r0);
      const head = Math.min(1.0, p / 0.58);
      const tail = Math.max(0.0, (p - 0.38) / 0.62);
      const env = Math.sin(Math.PI * Math.pow(p, 0.85));
      return { env: Math.max(0, env), head, tail, p };
    };

    // Strictly NON-OVERLAPPING Classical Mediterranean Relays with breathing room for normal network expansion!
    const wRelay1   = waveProg(curYrNet, -1350,  -920); // Relay 1: Full Fertile Crescent + Egypt + Anatolia -> Tyre (peaks right at 1150-1050 BCE!)
    const wRelay2   = waveProg(curYrNet,  -920,  -520); // Relay 2: Clockwise N.Africa->Egypt + Tyre/Levant/Anatolia -> Greece (zero overlap!)
    const wRelay3   = waveProg(curYrNet,  -320,    10); // Relay 3: Greek World ONLY -> Rome (starts AFTER Hellenistic nodes established!)
    const eRelay1 = wRelay1.env, eRelay2 = wRelay2.env, eRelay3 = wRelay3.env;

    // Medieval, Early Modern & Modern Hegemonic Force Fields (60fps animated wavefronts!)
    const wIslam    = waveProg(curYrNet,   750,  1180);
    const wCaroling = waveProg(curYrNet,   770,   900);
    const wRenaiss  = waveProg(curYrNet,  1380,  1570);
    const wCape     = waveProg(curYrNet,  1495,  1660);
    const wFrench   = waveProg(curYrNet,  1795,  1825);
    const wBritish  = waveProg(curYrNet,  1835,  1952);
    const wScramble = waveProg(curYrNet,  1875,  1935);
    const eIslam = wIslam.env, eCaroling = wCaroling.env, eRenaiss = wRenaiss.env;
    const eCape = wCape.env, eFrench = wFrench.env, eBritish = wBritish.env, eScramble = wScramble.env;
    const eAtlantic = relayEnv(curYrNet,  1935,  1955,  2025,  2060);
    // Post-WWII Aliyah era ONLY (1945-1962) — NEVER dominates 2020 CE!
    const eIsrael   = relayEnv(curYrNet,  1945,  1949,  1956,  1962);
    const eHeartlnd = relayEnv(curYrNet,  1946,  1955,  1985,  1993);

    const wUmayyad  = waveProg(curYrNet,   670,   770); // Umayyad Damascus early administrative & medical translation wave
    const eUmayyad  = wUmayyad.env;
    const anyActive = (curYrNet >= -650 && curYrNet <= 2020) || (eRelay1 + eRelay2 + eRelay3 + eUmayyad + eIslam + eCaroling + eRenaiss + eCape + eFrench + eBritish + eScramble + eAtlantic + eIsrael + eHeartlnd) > 0.02;
    if (!anyActive) return;

    // Clip all 3D Globe force-field curves & halos strictly to the globe disk so no Bezier bulge or halo ever spills into space!
    let globeClipped = false;
    if (this.projection === "globe") {
      const [gCx, gCy] = this.projToScreen(this.cols * 0.5, this.rows * 0.5);
      const [gRx] = this.projToScreen(this.cols * 0.5 + this.rows * 0.46, this.rows * 0.5);
      if (Number.isFinite(gCx) && Number.isFinite(gRx)) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(gCx, gCy, Math.abs(gRx - gCx) + 1.5, 0, Math.PI * 2);
        ctx.clip();
        globeClipped = true;
      }
    }

    const wNodes = this.world.nodes || [];
    const evalBez = (x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, t) => {
      const mt = 1 - t;
      return [
        mt*mt*mt*x0 + 3*mt*mt*t*cp1x + 3*mt*t*t*cp2x + t*t*t*x1,
        mt*mt*mt*y0 + 3*mt*mt*t*cp1y + 3*mt*t*t*cp2y + t*t*t*y1,
      ];
    };
    const traceSubBezier = (x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, t0, t1, steps = 12) => {
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const t = t0 + (t1 - t0) * (s / steps);
        const [px, py] = evalBez(x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, t);
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      return [evalBez(x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, t0), evalBez(x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, t1)];
    };

    // Brief Local Eclipse Veil under peaking field
    const drawEclipseVeil = (env, cLat, cLon, radDeg, strength = 0.42) => {
      if (env <= 0.06) return;
      const [cx, cy] = this.projToScreen(...this.latLonToProj(cLat, cLon));
      const [rx, ry] = this.projToScreen(...this.latLonToProj(cLat, cLon + radDeg));
      if (!Number.isFinite(cx) || !Number.isFinite(rx)) return;
      const rad = Math.max(40, Math.min(Math.max(W, H) * 0.72, Math.hypot(rx - cx, ry - cy)));
      const vGrad = ctx.createRadialGradient(cx, cy, rad * 0.14, cx, cy, rad);
      vGrad.addColorStop(0.0, `rgba(5, 9, 17, ${(strength * env * spFade).toFixed(3)})`);
      vGrad.addColorStop(0.58, `rgba(5, 9, 17, ${(strength * 0.60 * env * spFade).toFixed(3)})`);
      vGrad.addColorStop(1.0, "rgba(5, 9, 17, 0.0)");
      ctx.save();
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawEclipseVeil(eRelay1, 33.8, 38.0, 10.5, 0.46);
    drawEclipseVeil(eRelay2, 36.2, 29.0, 12.0, 0.48);
    drawEclipseVeil(eRelay3, 39.2, 20.5, 12.5, 0.50);
    drawEclipseVeil(eIslam,  33.5, 44.5, 15.0, 0.34);
    drawEclipseVeil(eCape,   12.0, 42.0, 22.0, 0.24);
    drawEclipseVeil(eBritish, 36.0, 18.0, 24.0, 0.26);
    drawEclipseVeil(eAtlantic, 45.0, -36.0, 28.0, 0.26);

    // Target Metropole Power-Up Halo (intensifies right as wavefront drains into metropole, then settles!)
    const drawMetropolePowerUp = (wObj, lat, lon, col) => {
      const env = typeof wObj === "number" ? wObj : wObj.env;
      const head = typeof wObj === "number" ? 1.0 : wObj.head;
      const tail = typeof wObj === "number" ? 0.0 : wObj.tail;
      const charge = Math.max(0.0, Math.min(1.0, (head - 0.62) / 0.38)) * Math.max(0.0, 1.0 - Math.max(0, tail - 0.55) / 0.45);
      const glow = env * charge;
      if (glow <= 0.04) return;
      const [mx, my] = this.projToScreen(...this.latLonToProj(lat, lon));
      if (!Number.isFinite(mx) || mx < -60 || mx > W + 60 || my < -60 || my > H + 60) return;
      const rad = Math.max(9, Math.min(24, (9 + 8.5 * glow) * zScale));
      ctx.save();
      const gM = ctx.createRadialGradient(mx, my, rad * 0.12, mx, my, rad);
      gM.addColorStop(0.0, `rgba(255, 252, 240, ${(0.44 * glow * spFade).toFixed(3)})`);
      gM.addColorStop(0.45, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(0.24 * glow * spFade).toFixed(3)})`);
      gM.addColorStop(1.0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.0)`);
      ctx.fillStyle = gM;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    // Pre-cache non-synth real nodes once so 60fps filaments never scan synthetic terrain nodes!
    if (!this._realNodesCache || this._realNodesCacheLen !== wNodes.length) {
      this._realNodesCache = wNodes.filter((n) => n && !this.isSynth[n.id]);
      this._realNodesCacheLen = wNodes.length;
    }
    const realNodes = this._realNodesCache;

    // Helper A: Batched 60fps Sequential Closest-Approach City-Node Ignition + Growing Bezier Arms!
    // ZERO per-node CanvasGradient allocations -> 30x faster, butter-smooth 60fps!
    const drawEnergyFilaments = (waveObj, riverPts, colHead, colMid, colTail, lonMin, lonMax, latMin, latMax, maxDistDeg, filterFn, dirMode = "west", intensity = 1.0) => {
      const isNum = typeof waveObj === "number";
      const env = isNum ? waveObj : waveObj.env;
      const wHead = isNum ? 1.0 : waveObj.head;
      const wTail = isNum ? 0.0 : waveObj.tail;
      if (env <= 0.04 || wHead <= 0.02) return;
      const isOut = dirMode === "out";
      const curves = [];
      const litPts = [];
      const minNodeGap = z < 2.0 ? 15 : (z < 3.2 ? 9 : 4);
      const minNodeGapSq = minNodeGap * minNodeGap;
      for (let ni = 0; ni < realNodes.length; ni++) {
        const nd = realNodes[ni];
        if (nd.lon < lonMin || nd.lon > lonMax || nd.lat < latMin || nd.lat > latMax) continue;
        if (nd.fy != null && curYrNet < nd.fy) continue;
        const pidN = this.orgNodePol[nd.id];
        if (!(pidN > 0)) continue;
        if (filterFn) {
          const pNm = this.world.polities[pidN] ? (this.world.polities[pidN].name || "").toLowerCase() : "";
          if (!filterFn(nd, pNm)) continue;
        }
        let bestR = -1, bestD = 999;
        for (let ri = 0; ri < riverPts.length; ri++) {
          const rp = riverPts[ri];
          if (dirMode === "west" && rp[1] >= nd.lon + 0.35) continue;
          const d = Math.hypot((rp[1] - nd.lon) * 0.8, rp[0] - nd.lat);
          if (d > 1.2 && d < maxDistDeg && d < bestD) { bestD = d; bestR = ri; }
        }
        if (bestR < 0) continue;
        const rp = riverPts[bestR];
        const rLa = rp[0], rLo = rp[1], tLa = rp[2], tLo = rp[3], sPos = rp[4] != null ? rp[4] : 0.45;
        let locT0 = 0.0, locT1 = 1.0, nodeLit = env;
        if (!isNum) {
          const sTrig = Math.max(0.0, sPos - 0.22);
          const sEnd  = Math.min(1.0, sPos + 0.14);
          locT1 = Math.max(0.0, Math.min(1.0, (wHead - sTrig) / Math.max(0.10, sEnd - sTrig)));
          const sFade0 = Math.max(0.0, sPos - 0.16);
          const sFade1 = Math.min(1.0, sPos + 0.22);
          locT0 = Math.max(0.0, Math.min(1.0, (wTail - sFade0) / Math.max(0.12, sFade1 - sFade0)));
          if (locT1 <= locT0 + 0.02) continue;
          nodeLit = env * Math.min(1.0, locT1 * 1.6) * Math.max(0.0, 1.0 - locT0 * 1.35);
        }
        const [x0, y0] = this.projToScreen(...this.latLonToProj(isOut ? rLa : nd.lat, isOut ? rLo : nd.lon));
        const [x1, y1] = this.projToScreen(...this.latLonToProj(isOut ? nd.lat : rLa, isOut ? nd.lon : rLo));
        if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
        if ((x0 < -60 && x1 < -60) || (x0 > W + 60 && x1 > W + 60) || (y0 < -60 && y1 < -60) || (y0 > H + 60 && y1 > H + 60)) continue;
        const dist = Math.hypot(x1 - x0, y1 - y0);
        const minFilPx = z < 2.0 ? 14 : 6;
        if (dist < minFilPx || dist > maxJump * 1.45) continue;
        // Screen-space de-crowding so 1x globe zoom shows graceful, well-spaced shining hubs instead of a dot-rash!
        if (!isOut && minNodeGapSq > 16) {
          let crowded = false;
          for (let li = 0; li < litPts.length; li++) {
            const dxL = litPts[li][0] - x0, dyL = litPts[li][1] - y0;
            if (dxL * dxL + dyL * dyL < minNodeGapSq) { crowded = true; break; }
          }
          if (crowded) continue;
        }
        let cp1x, cp1y, cp2x, cp2y;
        const [xt, yt] = this.projToScreen(...this.latLonToProj(rLa + tLa * 0.8, rLo + tLo * 0.8));
        if (!Number.isFinite(xt) || !Number.isFinite(yt)) continue;
        if (isOut) {
          const tdx = xt - x0, tdy = yt - y0, tLen = Math.hypot(tdx, tdy) || 1;
          cp1x = x0 + (tdx / tLen) * dist * 0.42; cp1y = y0 + (tdy / tLen) * dist * 0.42;
          cp2x = x1 - (x1 - x0) * 0.25; cp2y = y1 - (y1 - y0) * 0.25;
        } else {
          const tdx = xt - x1, tdy = yt - y1, tLen = Math.hypot(tdx, tdy) || 1;
          cp1x = x0 + (x1 - x0) * 0.28; cp1y = y0 + (y1 - y0) * 0.28;
          cp2x = x1 - (tdx / tLen) * dist * 0.48; cp2y = y1 - (tdy / tLen) * dist * 0.48;
        }
        curves.push([x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, locT0, locT1]);
        if (!isOut && nodeLit > 0.08) litPts.push([x0, y0]);
      }
      if (!curves.length) return;
      // Elegant, silky luminous filaments (ZERO heavy dark casings, ZERO hard outlined polka-dots!)
      const zSlim = z <= 1.8 ? 0.68 : (z <= 3.0 ? 0.84 : 1.0);
      const lwFil = Math.max(0.55, Math.min(1.45, (0.68 + 0.42 * env) * zScale * zSlim));
      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < curves.length; i++) {
        const [x0, y0, c1x, c1y, c2x, c2y, x1, y1, t0, t1] = curves[i];
        if (t0 <= 0.01 && t1 >= 0.99) {
          ctx.moveTo(x0, y0);
          ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
        } else {
          for (let s = 0; s <= 7; s++) {
            const t = t0 + (t1 - t0) * (s / 7), mt = 1 - t;
            const px = mt*mt*mt*x0 + 3*mt*mt*t*c1x + 3*mt*t*t*c2x + t*t*t*x1;
            const py = mt*mt*mt*y0 + 3*mt*mt*t*c1y + 3*mt*t*t*c2y + t*t*t*y1;
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
        }
      }
      // 2 silky light passes: restrained translucent energy sheen + civilisational inner silk (keeps polities legible!)
      const intM = Math.max(0.2, Math.min(1.15, intensity));
      ctx.lineWidth = lwFil * 3.0;
      ctx.strokeStyle = `rgba(116, 206, 224, ${(0.055 * env * spFade * intM).toFixed(3)})`;
      ctx.stroke();
      ctx.lineWidth = lwFil * 1.5;
      ctx.strokeStyle = `rgba(${colMid[0]}, ${colMid[1]}, ${colMid[2]}, ${(0.13 * env * spFade * intM).toFixed(3)})`;
      ctx.stroke();
      ctx.lineWidth = lwFil;
      ctx.strokeStyle = `rgba(${colHead[0]}, ${colHead[1]}, ${colHead[2]}, ${(0.38 * env * spFade * intM).toFixed(3)})`;
      ctx.stroke();
      // Soft radiant light-bloom on each shining city node (ZERO black outlines, ZERO hard circles!)
      if (litPts.length) {
        const glowR = Math.max(3.0, Math.min(7.0, (2.8 + Math.log1p(z) * 1.1) * zSlim));
        const coreR = Math.max(1.0, Math.min(2.1, 1.15 * zSlim));
        // Outer soft luminous halo (batched)
        ctx.fillStyle = `rgba(${colMid[0]}, ${colMid[1]}, ${colMid[2]}, ${(0.09 * env * spFade * intM).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < litPts.length; i++) { ctx.moveTo(litPts[i][0] + glowR, litPts[i][1]); ctx.arc(litPts[i][0], litPts[i][1], glowR, 0, Math.PI * 2); }
        ctx.fill();
        // Mid soft radiance
        ctx.fillStyle = `rgba(${colHead[0]}, ${colHead[1]}, ${colHead[2]}, ${(0.20 * env * spFade * intM).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < litPts.length; i++) { ctx.moveTo(litPts[i][0] + glowR * 0.52, litPts[i][1]); ctx.arc(litPts[i][0], litPts[i][1], glowR * 0.52, 0, Math.PI * 2); }
        ctx.fill();
        // Pure white-tinted starlight pinpoint core
        ctx.fillStyle = `rgba(255, 253, 246, ${(0.56 * env * spFade * intM).toFixed(2)})`;
        ctx.beginPath();
        for (let i = 0; i < litPts.length; i++) { ctx.moveTo(litPts[i][0] + coreR, litPts[i][1]); ctx.arc(litPts[i][0], litPts[i][1], coreR, 0, Math.PI * 2); }
        ctx.fill();
      }
      ctx.restore();
    };

    // Helper B: geographically-bound multi-waypoint force conduit (with dense interpolation & 60fps wavefront slicing!)
    const drawForceConduit = (waveObj, latLons, c0, c1, wMul = 1.0, opts = {}) => {
      const env = typeof waveObj === "number" ? waveObj : waveObj.env;
      // Grow cleanly 0 -> 1 on arrival, hold unbroken across oceans, and fade smoothly via opacity (never leave frozen mid-ocean stubs!)
      const t0 = 0.0;
      const t1 = (typeof waveObj === "number" || opts.noWaveSlice || !this.playing) ? 1.0 : Math.min(1.0, waveObj.head * 1.45);
      if (env <= 0.03 || latLons.length < 2 || t1 <= t0 + 0.02) return;
      const denseLL = [latLons[0]];
      for (let k = 1; k < latLons.length; k++) {
        const a = latLons[k - 1], b = latLons[k];
        const dLon = b[1] - a[1], dLat = b[0] - a[0];
        if (Math.abs(dLon) > 180) { denseLL.push(b); continue; }
        const steps = Math.max(1, Math.ceil(Math.hypot(dLon, dLat) / 8.0));
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          denseLL.push([a[0] + dLat * f, a[1] + dLon * f]);
        }
      }
      const i0 = Math.floor(t0 * (denseLL.length - 1));
      const i1 = Math.min(denseLL.length - 1, Math.ceil(t1 * (denseLL.length - 1)));
      const slicedLL = denseLL.slice(i0, i1 + 1);
      if (slicedLL.length < 2) return;
      const pts = [];
      for (let k = 0; k < slicedLL.length; k++) {
        const [sx, sy] = this.projToScreen(...this.latLonToProj(slicedLL[k][0], slicedLL[k][1]));
        if (Number.isFinite(sx) && Number.isFinite(sy)) pts.push([sx, sy]);
        else pts.push(null); // Break run cleanly when crossing to the far hemisphere of 3D Globe!
      }
      const runs = [[]];
      for (let k = 0; k < pts.length; k++) {
        if (!pts[k]) {
          if (runs[runs.length - 1].length > 0) runs.push([]);
          continue;
        }
        const curR = runs[runs.length - 1];
        if (curR.length > 0) {
          const prev = curR[curR.length - 1];
          if (Math.hypot(pts[k][0] - prev[0], pts[k][1] - prev[1]) > maxJump * 1.15) {
            runs.push([pts[k]]);
            continue;
          }
        }
        curR.push(pts[k]);
      }
      const isDrain = !!opts.drain;
      const lwBase = Math.max(0.80, Math.min(2.8, (0.80 + 1.05 * env) * wMul * zScale * (z <= 1.8 ? 0.60 : 0.76)));
      const alpha = Math.min(0.68, (isDrain ? 0.38 : 0.52) * env * spFade);
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let ri = 0; ri < runs.length; ri++) {
        const r = runs[ri];
        if (r.length < 2) continue;
        const traceSmooth = () => {
          ctx.beginPath();
          ctx.moveTo(r[0][0], r[0][1]);
          if (r.length === 2) {
            ctx.lineTo(r[1][0], r[1][1]);
          } else {
            for (let k = 1; k < r.length - 1; k++) {
              const mx = (r[k][0] + r[k + 1][0]) * 0.5;
              const my = (r[k][1] + r[k + 1][1]) * 0.5;
              ctx.quadraticCurveTo(r[k][0], r[k][1], mx, my);
            }
            ctx.lineTo(r[r.length - 1][0], r[r.length - 1][1]);
          }
        };
        const pA = r[0], pB = r[r.length - 1];
        if (isDrain) {
          ctx.setLineDash([7, 7]);
          traceSmooth();
          ctx.lineWidth = lwBase + 1.6;
          ctx.strokeStyle = `rgba(6, 10, 16, ${(0.45 * alpha).toFixed(2)})`;
          ctx.stroke();
          ctx.lineWidth = lwBase;
          ctx.strokeStyle = `rgba(${c0[0]}, ${c0[1]}, ${c0[2]}, ${alpha.toFixed(2)})`;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Cohesive layered energy stream (ZERO lightsaber dark casing / hard white straw!):
          // 1. Wide outward blue-green / teal energy sheen uniting all streams into one shared medium
          if (env > 0.12) {
            traceSmooth();
            ctx.lineWidth = lwBase * 3.8;
            ctx.strokeStyle = `rgba(104, 210, 224, ${(0.055 * env * spFade).toFixed(3)})`;
            ctx.stroke();
            ctx.lineWidth = lwBase * 2.1;
            ctx.strokeStyle = `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${(0.10 * env * spFade).toFixed(3)})`;
            ctx.stroke();
          }
          // 2. Smooth translucent civilisational-color body gradient (blending seamlessly with tributaries!)
          traceSmooth();
          const gC = ctx.createLinearGradient(pA[0], pA[1], pB[0], pB[1]);
          gC.addColorStop(0.0, `rgba(${c0[0]}, ${c0[1]}, ${c0[2]}, ${(alpha * (opts.taperStart ? 0.34 : 0.70)).toFixed(2)})`);
          gC.addColorStop(0.55, `rgba(${Math.round((c0[0]+c1[0])*0.5)}, ${Math.round((c0[1]+c1[1])*0.5)}, ${Math.round((c0[2]+c1[2])*0.5)}, ${(alpha * 0.84).toFixed(2)})`);
          gC.addColorStop(1.0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${(alpha * (opts.taperEnd ? 0.40 : 0.88)).toFixed(2)})`);
          ctx.lineWidth = lwBase;
          ctx.strokeStyle = gC;
          ctx.stroke();
          // 3. Soft warm civilisational central flare (NOT a harsh white lightsaber core!)
          if (env > 0.24 && !opts.noCore) {
            ctx.lineWidth = Math.max(0.60, lwBase * 0.30);
            ctx.strokeStyle = `rgba(${Math.min(255, c0[0] + 55)}, ${Math.min(255, c0[1] + 50)}, ${Math.min(255, c0[2] + 60)}, ${(0.30 * env * spFade).toFixed(2)})`;
            ctx.stroke();
          }
        }
      }
      if (opts.chokepoints && env > 0.15) {
        for (let ci = 0; ci < opts.chokepoints.length; ci++) {
          const [cLa, cLo, cR = 4.2] = opts.chokepoints[ci];
          const [cx, cy] = this.projToScreen(...this.latLonToProj(cLa, cLo));
          if (!Number.isFinite(cx) || cx < -30 || cx > W + 30 || cy < -30 || cy > H + 30) continue;
          const rad = Math.max(2.6, Math.min(6.8, cR * 0.82 * zScale));
          const gCh = ctx.createRadialGradient(cx, cy, rad * 0.2, cx, cy, rad * 2.1);
          gCh.addColorStop(0.0, `rgba(255, 252, 238, ${(0.42 * env * spFade).toFixed(3)})`);
          gCh.addColorStop(0.45, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${(0.22 * env * spFade).toFixed(3)})`);
          gCh.addColorStop(1.0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.0)`);
          ctx.fillStyle = gCh;
          ctx.beginPath(); ctx.arc(cx, cy, rad * 2.1, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 252, 240, ${(0.55 * env * spFade).toFixed(2)})`;
          ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.arc(cx, cy, rad * 0.68, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    };

    // --- 1-3. CLASSICAL MEDITERRANEAN RELAYS (Sequential 60fps Node Ignition + Continuous Wavefront Trunks) ---
    // Relay 1 (1350-920 BCE): Twin-wing Fertile Crescent convergence — Northern/Eastern wing (Mesopotamia & Anatolia)
    // + Southern wing (Upper & Lower Egypt along the Nile curving northeast) converging directly into TYRE!
    drawEnergyFilaments(
      wRelay1,
      [
        [35.20, 40.15, -0.18, -0.98, 0.22], // Northern Euphrates (Mari)
        [33.51, 36.29, -0.15, -0.99, 0.56], // Inland Levant (Damascus/Ebla)
        [30.05, 31.25,  0.58,  0.81, 0.32], // Southern Nile Wing (Memphis/Delta curving NE toward Tyre!)
        [33.27, 35.20, -0.10, -0.99, 0.86], // Tyre focal hub
      ],
      [255, 240, 180], [250, 206, 106], [234, 180, 82],
      28.5, 50.0, 21.0, 41.5, 16.5, null, "any"
    );
    drawEnergyFilaments(
      wRelay2,
      [[37.94, 27.34, 0.08, -0.99, 0.45], [37.98, 23.72, 0.22, -0.97, 0.84]],
      [218, 236, 255], [182, 208, 224], [232, 198, 132],
      23.8, 40.5, 27.5, 41.5, 12.5, null, "west"
    );
    // Relay 3: Rear Greek nodes (sPos=0.22..0.48) ignite FIRST and shoot through Athens; forward Magna Graecia nodes
    // (sPos=0.70..0.90) light up right as the intensified beam passes their point of closest approach!
    drawEnergyFilaments(
      wRelay3,
      [[37.98, 23.72, 0.34, -0.94, 0.24], [39.35, 19.80, 0.38, -0.92, 0.50], [40.65, 16.20, 0.40, -0.91, 0.72], [41.90, 12.50, 0.42, -0.91, 0.92]],
      [214, 238, 255], [148, 200, 252], [140, 184, 226],
      12.2, 36.5, 30.8, 42.4, 9.2,
      (nd, pNm) => /(greek|athen|sparta|macedon|achaean|aetolian|pergamon|seleuc|ptolem|antigon|pontus|rhodes|epirus|syracuse|peloponnes|thrace|odrys)/.test(pNm),
      "west"
    );

    // --- 3b. NETWORK-BOUND INTERNAL RICOCHET ("REPUBLICS OF LETTERS") & JEWISH DIASPORA MICRO-STRANDS ---
    const livePhase = (performance.now() * 0.00052) % 1.0;

    // Helper C: Internal Ricochet Pulses travelling ALONG the actual established road/polity network edges (canonicalBackbone)!
    const drawNetworkRicochet = (r0, p0, p1, f1, lon0, lon1, lat0, lat1, col, metLat, metLon, langTag, keyNodes) => {
      const env = relayEnv(curYrNet, r0, p0, p1, f1);
      if (env <= 0.04) return;
      const bb = this.canonicalBackbone || [];
      const onY = this.edgeOnYr;
      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      let anyR = false;
      for (let bi = 0; bi < bb.length; bi++) {
        if (onY && onY[bi] > curYrNet) continue;
        const e = bb[bi][0];
        if (!e || e[3]) continue;
        const nu = wNodes[e[0]], nv = wNodes[e[1]];
        if (!nu || !nv) continue;
        const mLon = (nu.lon + nv.lon) * 0.5, mLat = (nu.lat + nv.lat) * 0.5;
        if (mLon < lon0 || mLon > lon1 || mLat < lat0 || mLat > lat1) continue;
        const [x0, y0] = this.projToScreen(...this.latLonToProj(nu.lat, nu.lon));
        const [x1, y1] = this.projToScreen(...this.latLonToProj(nv.lat, nv.lon));
        if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
        if ((x0 < -40 && x1 < -40) || (x0 > W + 40 && x1 > W + 40) || (y0 < -40 && y1 < -40) || (y0 > H + 40 && y1 > H + 40)) continue;
        const dist = Math.hypot(x1 - x0, y1 - y0);
        if (dist < 4 || dist > maxJump * 1.1) continue;
        const seed = (bi * 0.173) % 1.0;
        const rawP = (livePhase * 1.85 + seed);
        const ph = rawP % 1.0;
        const fwd = (Math.floor(rawP) % 2) === 0;
        const u0 = fwd ? Math.max(0, ph - 0.34) : Math.max(0, 1 - ph - 0.34);
        const u1 = fwd ? ph : (1 - ph);
        if (u1 <= u0 + 0.02) continue;
        ctx.moveTo(x0 + (x1 - x0) * u0, y0 + (y1 - y0) * u0);
        ctx.lineTo(x0 + (x1 - x0) * u1, y0 + (y1 - y0) * u1);
        anyR = true;
      }
      if (anyR) {
        const lwR = Math.max(1.05, Math.min(2.0, 1.15 * zScale));
        ctx.lineWidth = lwR * 2.1;
        ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(0.14 * env * spFade).toFixed(3)})`;
        ctx.stroke();
        ctx.lineWidth = lwR;
        ctx.strokeStyle = `rgba(${Math.min(255, col[0] + 55)}, ${Math.min(255, col[1] + 55)}, ${Math.min(255, col[2] + 55)}, ${(0.58 * env * spFade).toFixed(3)})`;
        ctx.stroke();
      }
      const [mx, my] = this.projToScreen(...this.latLonToProj(metLat, metLon));
      if (Number.isFinite(mx) && mx > -40 && mx < W + 40 && my > -40 && my < H + 40) {
        const mRad = Math.max(6.5, Math.min(15, 7.8 * zScale));
        const pulse = 0.78 + 0.22 * Math.sin(performance.now() * 0.004);
        const gM = ctx.createRadialGradient(mx, my, mRad * 0.15, mx, my, mRad);
        gM.addColorStop(0.0, `rgba(${Math.min(255, col[0] + 50)}, ${Math.min(255, col[1] + 50)}, ${Math.min(255, col[2] + 50)}, ${(0.32 * env * pulse * spFade).toFixed(3)})`);
        gM.addColorStop(1.0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.0)`);
        ctx.fillStyle = gM;
        ctx.beginPath(); ctx.arc(mx, my, mRad, 0, Math.PI * 2); ctx.fill();
      }
      if (z >= 3.6 && this.opts.labels && keyNodes) {
        ctx.font = "600 9.5px Inter, system-ui, sans-serif";
        ctx.textAlign = "left";
        for (let ki = 0; ki < keyNodes.length; ki++) {
          const [la, lo, tag, isMet] = keyNodes[ki];
          const [sx, sy] = this.projToScreen(...this.latLonToProj(la, lo));
          if (!Number.isFinite(sx) || sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;
          const lbl = isMet && langTag ? `${tag} · ${langTag}` : tag;
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = `rgba(5, 9, 17, ${(0.82 * env * spFade).toFixed(2)})`;
          ctx.strokeText(lbl, sx + 6, sy - 4);
          ctx.fillStyle = `rgba(${Math.min(255, col[0] + 75)}, ${Math.min(255, col[1] + 75)}, ${Math.min(255, col[2] + 75)}, ${(0.92 * env * spFade).toFixed(2)})`;
          ctx.fillText(lbl, sx + 6, sy - 4);
        }
      }
      ctx.restore();
    };

    // Helper D: Delicate cross-border Jewish Diaspora micro-strands (Hebrew Responsa spanning across empires!)
    const drawDiasporaMicroStrands = (r0, p0, p1, f1, nodes, edges, langTag) => {
      const env = relayEnv(curYrNet, r0, p0, p1, f1);
      if (env <= 0.04) return;
      const col = [168, 198, 255];
      const pts = nodes.map(([la, lo, tag]) => [...this.projToScreen(...this.latLonToProj(la, lo)), tag]);
      ctx.save();
      ctx.lineCap = "round";
      for (let ei = 0; ei < edges.length; ei++) {
        const [a, b, bend = 0.14] = edges[ei];
        const pA = pts[a], pB = pts[b];
        if (!pA || !pB || !Number.isFinite(pA[0]) || !Number.isFinite(pB[0])) continue;
        const dist = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
        if (dist < 4 || dist > maxJump * 1.35) continue;
        const mx = (pA[0] + pB[0]) * 0.5 - (pB[1] - pA[1]) * bend;
        const my = (pA[1] + pB[1]) * 0.5 + (pB[0] - pA[0]) * bend;
        ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.quadraticCurveTo(mx, my, pB[0], pB[1]);
        ctx.lineWidth = Math.max(0.65, Math.min(1.1, 0.72 * zScale));
        ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(0.30 * env * spFade).toFixed(3)})`;
        ctx.stroke();
        const ph = (livePhase * 1.15 + ei * 0.23) % 1.0;
        const u0 = Math.max(0, ph - 0.22), u1 = ph;
        if (u1 > u0 + 0.02) {
          ctx.beginPath();
          for (let s = 0; s <= 6; s++) {
            const u = u0 + (u1 - u0) * (s / 6), mu = 1 - u;
            const qx = mu*mu*pA[0] + 2*mu*u*mx + u*u*pB[0], qy = mu*mu*pA[1] + 2*mu*u*my + u*u*pB[1];
            if (s === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
          }
          ctx.lineWidth = Math.max(1.0, 1.05 * zScale);
          ctx.strokeStyle = `rgba(218, 234, 255, ${(0.68 * env * spFade).toFixed(3)})`;
          ctx.stroke();
        }
      }
      for (let i = 0; i < pts.length; i++) {
        const [sx, sy, tag] = pts[i];
        if (!Number.isFinite(sx) || sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;
        ctx.fillStyle = `rgba(196, 220, 255, ${(0.88 * env * spFade).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.5, 1.6 * zScale), 0, Math.PI * 2); ctx.fill();
        if (z >= (langTag === "1st-c. Milieu" ? 7.5 : 4.2) && this.opts.labels && tag) {
          ctx.font = "italic 500 9px Inter, system-ui, sans-serif";
          ctx.textAlign = "left";
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = `rgba(5, 9, 17, ${(0.82 * env * spFade).toFixed(2)})`;
          ctx.strokeText(`${tag} · ${langTag}`, sx + 5, sy + 9);
          ctx.fillStyle = `rgba(206, 226, 255, ${(0.90 * env * spFade).toFixed(2)})`;
          ctx.fillText(`${tag} · ${langTag}`, sx + 5, sy + 9);
        }
      }
      ctx.restore();
    };

    // Internal Network-Bound Ricochet inside each shared-language ecumene (along actual canonicalBackbone roads!)
    drawNetworkRicochet(-620, -500, -240, -140, 14.0, 31.5, 30.5, 42.0, [138, 188, 242], 31.20, 29.92, "Koine Greek", [[37.98, 23.72, "Academy & Lyceum", false], [31.20, 29.92, "Library · Euclid & Eratosthenes", true], [37.07, 15.29, "Archimedes", false]]);
    drawNetworkRicochet(-380, -200, 1450, 1620, 67.0, 91.0, 8.0, 35.0, [245, 178, 66], 25.13, 85.44, "Sanskrit / Prakrit / Tamil", [[33.75, 72.81, "Panini · Grammar", false], [23.18, 75.78, "Brahmagupta · Zero", false], [25.61, 85.14, "Aryabhata · Decimal", false], [25.13, 85.44, "Nalanda Mahavihara", true], [12.83, 79.71, "Kanchipuram · Logic", false], [11.25, 75.78, "Kerala Calculus", false]]);
    drawNetworkRicochet(-220,  -80, 1480, 1680, 94.0, 138.0, 20.0, 42.0, [232, 92, 74], 34.26, 108.94, "Literary Chinese (Wenyan)", [[34.26, 108.94, "Chang'an · Paper & Silk", true], [30.67, 104.06, "Woodblock Printing", false], [30.27, 120.15, "Movable Type & Compass", false], [35.85, 129.22, "Korea · Metal Type (Jikji)", false], [35.01, 135.76, "Japan · Zen & Print", false]]);
    drawNetworkRicochet( 740,  820, 1140, 1260, 28.0, 70.0, 24.0, 42.0, [96, 228, 168], 33.31, 44.36, "Classical Arabic", [[33.31, 44.36, "House of Wisdom · Al-Jabr", true], [39.77, 64.43, "Ibn Sina · Medicine", false], [30.05, 31.25, "Ibn al-Haytham · Optics", false]]);
    drawNetworkRicochet(1460, 1540, 1740, 1800, -8.0, 24.0, 40.0, 58.0, [142, 198, 255], 52.16, 4.49, "Latin / Print Republic of Letters", [[43.77, 11.25, "Galileo · Humanism", false], [48.86, 2.35, "Descartes · Encyclopedie", false], [52.16, 4.49, "Leiden · Press & Optics", true], [51.51, -0.13, "Royal Society · Newton", false], [50.08, 14.44, "Kepler · Astronomy", false]]);

    // Bilateral & Regional Cultural Convergences (trimmed at low zoom during peak Classical Med relay to keep westward chain spotless!)
    const medRelayBusy = Math.max(eRelay1, eRelay2, eRelay3) > 0.25 && z < 2.6;
    const eGrInd = medRelayBusy ? 0 : relayEnv(curYrNet, -330, -220, 140, 260);
    if (eGrInd > 0.04) {
      drawForceConduit(eGrInd, [[31.20, 29.92], [33.10, 44.52], [37.17, 69.41], [33.74, 72.78], [23.18, 75.78]], [138, 188, 242], [245, 178, 66], 0.96, { noWaveSlice: true, chokepoints: [[37.17, 69.41, 3.6], [33.74, 72.78, 4.0]] });
    }
    const eIndCh = relayEnv(curYrNet, 100, 320, 740, 880);
    if (eIndCh > 0.04) {
      drawForceConduit(eIndCh, [[25.13, 85.44], [33.74, 72.78], [39.47, 75.99], [40.14, 94.66], [34.26, 108.94], [34.62, 112.45]], [245, 178, 66], [232, 92, 74], 1.12, { noWaveSlice: true, chokepoints: [[40.14, 94.66, 4.0]] });
      drawForceConduit(eIndCh, [[12.83, 79.70], [6.00, 95.00], [-2.99, 104.76], [23.13, 113.26]], [245, 178, 66], [232, 92, 74], 0.82, { noWaveSlice: true, noCore: true });
    }
    const wIndSEA = waveProg(curYrNet, 250, 1120);
    if (wIndSEA.env > 0.04) {
      drawEnergyFilaments(wIndSEA, [[12.83, 79.71, -0.25, 0.96, 0.30], [20.25, 85.84, -0.45, 0.89, 0.35]], [255, 224, 132], [245, 178, 66], [228, 152, 58], 72.0, 90.0, 8.0, 26.5, 11.0, null, "any");
      drawForceConduit(wIndSEA, [[12.83, 79.71], [6.50, 94.00], [13.41, 103.87]], [245, 178, 66], [108, 224, 188], 1.05, { taperStart: true, chokepoints: [[13.41, 103.87, 4.4]] });
      drawForceConduit(wIndSEA, [[12.83, 79.71], [4.00, 96.00], [-2.99, 104.76], [-7.55, 110.82]], [245, 178, 66], [108, 224, 188], 0.92, { taperStart: true, noCore: true });
    }
    // Sinosphere Multi-Node Scholarly, Zen/Shinto & Metallurgy Network (550 -> 1480 CE):
    // Tang/Song (Chang'an, Hangzhou/Tiantai) <-> Unified Silla/Goryeo (Gyeongju, Cheonghaejin, Gaeseong, Balhae) <-> Heian/Kamakura Japan (Kyoto, Nara, Dazaifu, Izumo Tatara, Mt. Koya, Kamakura, Ryukyu)!
    const wSinoPeer = waveProg(curYrNet, 550, 1480);
    if (wSinoPeer.env > 0.04) {
      drawNetworkRicochet(600, 750, 1380, 1520, 124.5, 142.5, 25.5, 44.5, [166, 142, 232], 35.01, 135.76, "Japan & Korea (Zen/Tatara/Jikji)", [[35.01, 135.76, "Heian-kyo · Tendai/Shingon", true], [35.37, 132.75, "Izumo · Tatara Steel", false], [35.32, 139.55, "Kamakura · Zen-Shinto", false], [35.85, 129.22, "Gyeongju · Silla Science", false], [37.97, 126.55, "Gaeseong · Jikji Metal Type", false], [34.31, 126.75, "Cheonghaejin · Jang Bogo", false]]);
      drawEnergyFilaments(wSinoPeer, [[35.85, 129.22, -0.08, 0.99, 0.55], [35.01, 135.76, 0.05, 0.99, 0.80]], [222, 188, 255], [166, 142, 232], [232, 92, 74], 103.0, 132.0, 22.0, 44.5, 18.0, null, "any");
      // Chang'an/Hangzhou <-> Cheonghaejin/Gyeongju <-> Dazaifu/Kyoto/Kamakura (Tang/Song Chan -> Japanese Zen & Shinto synthesis!)
      drawForceConduit(wSinoPeer, [[34.26, 108.94], [34.62, 112.45], [35.85, 129.22], [33.51, 130.52], [35.01, 135.76], [35.32, 139.55]], [232, 92, 74], [166, 142, 232], 1.42, { taperStart: true, chokepoints: [[35.85, 129.22, 4.4], [35.01, 135.76, 5.0]] });
      drawForceConduit(wSinoPeer, [[30.27, 120.15], [33.51, 130.52], [34.69, 135.50], [35.01, 135.76]], [238, 124, 92], [176, 152, 242], 1.18, { taperStart: true }); // Hangzhou (Tiantai/Tiantong Chan) -> Dazaifu -> Kyoto
      drawForceConduit(wSinoPeer, [[44.10, 129.10], [38.99, 141.11], [35.01, 135.76]], [116, 198, 218], [166, 142, 232], 0.84, { taperStart: true, noCore: true }); // Balhae -> Sea of Japan embassies
      drawForceConduit(wSinoPeer, [[26.22, 127.72], [31.60, 130.56], [33.51, 130.52]], [74, 204, 198], [166, 142, 232], 0.82, { taperStart: true, noCore: true }); // Ryukyu -> Satsuma -> Kyushu
    }

    // --- INDIGENOUS PACIFIC, AOTEAROA/MAORI, ABORIGINAL AUSTRALIAN & AMERICAS NETWORKS ---
    // A. Polynesian Multiple-Waka Settlement of Aotearoa (1250-1430 CE) via Rangitahua (Raoul Is.) & Rekohu (Chathams)!
    const wMaori = waveProg(curYrNet, 1240, 1440);
    if (wMaori.env > 0.04) {
      // Society/Southern Cooks (-17.5,-149.5 / -21.2,-159.8) -> Rangitahua (Kermadecs -29.27,-177.92) -> Aotearoa multiple waka landfalls!
      drawForceConduit(wMaori, [[-17.53, -149.56], [-21.23, -159.78], [-29.27, -177.92], [-34.82, 173.13], [-37.76, 176.45], [-41.51, 174.05]], [96, 224, 212], [134, 239, 172], 1.46, { chokepoints: [[-29.27, -177.92, 4.4], [-37.76, 176.45, 4.6], [-41.51, 174.05, 5.0]] });
      drawForceConduit(wMaori, [[-29.27, -177.92], [-37.25, 175.05], [-39.28, 174.08]], [96, 224, 212], [134, 239, 172], 0.96, { noCore: true }); // Tainui / Aotea western waka
      drawForceConduit(wMaori, [[-29.27, -177.92], [-38.66, 178.02], [-43.38, 172.66], [-45.48, 170.82]], [96, 224, 212], [134, 239, 172], 1.02, { noCore: true }); // Takitimu / Horouta / Uruao eastern waka
      drawForceConduit(wMaori, [[-41.51, 174.05], [-43.95, -176.55]], [134, 239, 172], [148, 226, 248], 0.92, { chokepoints: [[-43.95, -176.55, 4.4]] }); // Rekohu (Chathams / Tupuangi waka)
      drawMetropolePowerUp(wMaori, -41.51, 174.05, [134, 239, 172]);
    }
    // B. Aotearoa Classic Pa Era & Southward Pump (1450-1820 CE: Waitaha -> Kati Mamoe -> Ngai Tahu across Cook Strait!)
    const wSouthPump = waveProg(curYrNet, 1450, 1820);
    if (wSouthPump.env > 0.04) {
      drawNetworkRicochet(1450, 1520, 1780, 1830, 166.0, 179.5, -47.0, -34.0, [134, 239, 172], -37.76, 176.45, "Te Ao Maori (Iwi & Pa)", [[-37.25, 175.05, "Tainui · Waikato", false], [-37.76, 176.45, "Te Arawa / Mataatua", true], [-41.51, 174.05, "Cook Strait Southward Pump", false], [-43.38, 172.66, "Ngai Tahu · Kaiapoi", false]]);
      drawForceConduit(wSouthPump, [[-37.76, 176.45], [-38.66, 178.02], [-41.29, 174.78], [-41.51, 174.05], [-43.38, 172.66], [-45.48, 170.82]], [245, 178, 86], [134, 239, 172], 1.24, { taperStart: true });
    }
    // C. Aboriginal Australian Continental Songlines & Trade (Pituri, Kimberley Pearl Shell, Mt William Greenstone, Budj Bim!)
    const eAusSong = relayEnv(curYrNet, -2200, -1500, 1750, 1810);
    if (eAusSong > 0.04) {
      drawForceConduit(eAusSong, [[-17.96, 122.23], [-23.70, 133.88], [-25.00, 139.00], [-37.21, 144.80], [-38.06, 141.92]], [238, 162, 74], [248, 196, 108], 0.88, { noWaveSlice: true, noCore: true, chokepoints: [[-17.96, 122.23, 3.4], [-38.06, 141.92, 4.0]] });
    }
    // D. Mississippian & Haudenosaunee Great Law of Peace (950-1770 CE) + Andean Qhapaq Nan (600-1535 CE)
    const eMiss = relayEnv(curYrNet, 950, 1100, 1680, 1780);
    if (eMiss > 0.04) {
      drawForceConduit(eMiss, [[38.65, -90.06], [40.00, -83.00], [42.95, -76.15], [44.20, -76.50]], [238, 174, 88], [134, 212, 168], 0.92, { noWaveSlice: true, noCore: true, chokepoints: [[38.65, -90.06, 4.2], [42.95, -76.15, 4.2]] });
    }
    const eAndes = relayEnv(curYrNet, 600, 900, 1525, 1560);
    if (eAndes > 0.04) {
      drawForceConduit(eAndes, [[-0.22, -78.51], [-8.11, -79.03], [-13.53, -71.97], [-16.55, -68.67], [-33.45, -70.66]], [245, 186, 78], [236, 146, 74], 1.12, { noWaveSlice: true, chokepoints: [[-13.53, -71.97, 4.8], [-16.55, -68.67, 4.0]] });
    }

    // Jewish Diaspora Micro-Strands (-580 -> 1948 CE; softly hidden at 1x globe during peak Classical Med relay)
    if (!medRelayBusy) drawDiasporaMicroStrands(-580, -450, 420, 520, [[31.77, 35.23, "Mishnah"], [32.54, 44.42, "Talmud"], [31.20, 29.92, "Septuagint"], [36.20, 36.15, "Antioch"], [41.90, 12.50, "Rome"]], [[0,1,0.14],[0,2,-0.14],[0,3,0.12],[2,4,0.14],[3,4,-0.12]], "Hebrew");
    drawDiasporaMicroStrands( 640,  740, 1460, 1540, [[33.31, 44.36, "Geonim"], [30.05, 31.25, "Geniza · Maimonides"], [35.67, 10.10, "Kairouan"], [37.88, -4.77, "Sephardic"], [48.29, 4.07, "Rashi"], [45.44, 12.32, "Venice"], [40.64, 22.94, "Salonika"]], [[0,1,0.12],[1,2,0.14],[2,3,0.14],[3,4,0.14],[4,5,0.12],[5,6,0.12],[1,6,-0.12]], "Hebrew");
    drawDiasporaMicroStrands(1500, 1580, 1925, 1948, [[52.37, 4.89, "Spinoza"], [45.44, 12.32, "Venice"], [50.08, 14.44, "Prague"], [54.68, 25.28, "Vilna Gaon"], [52.23, 21.01, "Haskalah"], [41.01, 28.97, "Istanbul"], [51.51, -0.13, "London"], [40.71, -74.01, "NYC"]], [[0,1,0.12],[0,2,0.12],[2,3,0.14],[3,4,0.12],[1,5,-0.12],[0,6,0.12],[6,7,0.14],[4,7,-0.10]], "Hebrew");

    // --- 4a. UMAYYAD DAMASCUS EARLY CONVERGENCE (670-770 CE) ---
    if (eUmayyad > 0.03) {
      drawEnergyFilaments(wUmayyad, [[33.51, 36.29, -0.10, 0.99, 0.72]], [212, 186, 255], [176, 132, 232], [148, 112, 212], 22.0, 36.0, 30.0, 42.0, 13.0, null, "any");
      drawForceConduit(wUmayyad, [[41.01, 28.97], [37.00, 35.32], [33.51, 36.29]], [176, 132, 232], [96, 228, 168], 1.02, { taperStart: true });
      drawForceConduit(wUmayyad, [[33.31, 44.36], [33.51, 36.29]], [236, 194, 102], [96, 228, 168], 0.96, { taperStart: true });
      drawMetropolePowerUp(wUmayyad, 33.51, 36.29, [96, 228, 168]);
    }

    // 1st-Century Judea/Galilee Social-Milieu Nodes (-10 -> 45 CE, regional zoom z >= 3.2x):
    // Shows the spatial social environment surrounding the Historical Jesus (Nazareth/Sepphoris tekton boom, Capernaum,
    // John the Baptist's Jordan corridor, Qumran Essenes, Jerusalem Temple/Pharisees, Caesarea/Pilate, Alexandria/Philo)
    if (z >= 3.2 && curYrNet >= -10 && curYrNet <= 45) {
      drawDiasporaMicroStrands(
        -10, 5, 33, 45,
        [
          [32.70, 35.30, "Nazareth / Sepphoris (Tekton Boom)"],
          [32.88, 35.57, "Capernaum / Galilee"],
          [31.84, 35.55, "Jordan (John the Baptist)"],
          [31.74, 35.46, "Qumran (Essenes)"],
          [31.78, 35.23, "Jerusalem (Temple / Hillel & Caiaphas)"],
          [32.50, 34.89, "Caesarea (Pontius Pilate)"],
          [31.20, 29.92, "Alexandria (Philo)"],
        ],
        [[0,1,0.12],[0,2,0.14],[1,2,-0.12],[2,3,0.10],[2,4,0.14],[0,4,-0.12],[4,5,0.12],[4,6,-0.14]],
        "1st-c. Milieu"
      );
    }

    // --- 4b. ABBASID BAGHDAD HOUSE OF WISDOM (740-1180 CE): CIVILISATIONAL-SCALE MULTI-RELAY CONVERGENCE! ---
    //         Beams scaled to civilisational mass (thicker than Greece->Rome!) with long sweeping convergence distance
    //         across China (vermilion), India (saffron-gold), Iran/Persianate substrate (gold-amber), and Byzantium (purple)!
    if (eIslam > 0.03) {
      const wSilk1 = waveProg(curYrNet, 740,  980); // China -> wide Tarim/Hexi sweep -> Samarkand
      const wSilk2 = waveProg(curYrNet, 790, 1080); // India + Transoxiana/Khorasan -> Merv/Shiraz
      const wSilk3 = waveProg(curYrNet, 830, 1180); // Persian substrate + Samarkand + Byzantium -> Baghdad!
      // Stage 1: Wide sweeping Chinese civilisational beam (wMul 2.35 — grander than Greece->Rome!) converging over long distance
      if (wSilk1.env > 0.03) {
        drawEnergyFilaments(wSilk1, [[40.14, 94.66, 0.02, -1.00, 0.38], [39.47, 75.99, -0.04, -0.99, 0.72], [39.65, 66.96, -0.10, -0.99, 0.90]], [255, 196, 158], [232, 92, 74], [218, 72, 62], 95.0, 123.5, 20.0, 42.5, 38.0, null, "west");
        drawForceConduit(wSilk1, [[34.26, 108.94], [40.14, 94.66], [39.47, 75.99], [39.65, 66.96]], [232, 92, 74], [244, 156, 88], 2.35, { taperStart: true, chokepoints: [[40.14, 94.66, 4.0], [39.47, 75.99, 4.6]] });
      }
      // Stage 2: Wide sweeping Indian civilisational beam (wMul 2.15) converging over long distance across Sindh/Iran -> Baghdad!
      if (wSilk2.env > 0.03) {
        drawEnergyFilaments(wSilk2, [[30.20, 71.47, 0.08, -0.99, 0.35], [29.60, 52.53, 0.25, -0.97, 0.72], [37.66, 62.18, 0.05, -0.99, 0.75]], [255, 234, 156], [245, 178, 66], [228, 152, 54], 66.5, 91.5, 7.5, 35.5, 36.0, null, "west");
        drawForceConduit(wSilk2, [[25.61, 85.14], [27.49, 77.67], [30.20, 71.47], [29.60, 52.53], [33.31, 44.36]], [245, 178, 66], [178, 220, 134], 2.15, { taperStart: true });
        drawForceConduit(wSilk2, [[39.65, 66.96], [37.66, 62.18], [35.69, 51.39], [33.31, 44.36]], [244, 156, 88], [148, 224, 156], 2.25, { taperStart: true, chokepoints: [[39.65, 66.96, 5.2], [37.66, 62.18, 4.6]] });
      }
      // Stage 3: Persian/Iranian Sasanian-Khorasan civilisational substrate (wMul 2.05) + Greco-Roman/Byzantine world (wMul 1.85) -> Baghdad!
      if (wSilk3.env > 0.03) {
        // ALL Persian / Iranian hubs (Rayy, Nishapur, Isfahan, Shiraz, Gundeshapur, Merv, Balkh, Bukhara, Samarkand) -> Baghdad!
        drawEnergyFilaments(wSilk3, [[35.69, 51.39, -0.25, -0.97, 0.45], [32.65, 51.67, 0.10, -0.99, 0.55], [33.31, 44.36, 0.02, -1.00, 0.88]], [255, 226, 136], [234, 184, 78], [214, 158, 62], 45.0, 69.5, 25.0, 42.5, 24.0, null, "west");
        drawForceConduit(wSilk3, [[39.65, 66.96], [36.21, 58.79], [35.69, 51.39], [32.28, 48.52], [33.31, 44.36]], [234, 184, 78], [96, 228, 168], 2.05, { taperStart: true, chokepoints: [[35.69, 51.39, 4.2], [33.31, 44.36, 6.8]] });
        // Wider Greco-Roman / Byzantine world (Constantinople, Athens, Antioch, Edessa, Alexandria) -> Baghdad!
        drawEnergyFilaments(wSilk3, [[36.20, 37.15, -0.35, 0.94, 0.48], [33.31, 44.36, -0.35, 0.94, 0.88]], [224, 198, 255], [176, 132, 232], [148, 108, 212], 14.0, 38.5, 30.0, 43.0, 26.0, null, "any");
        drawForceConduit(wSilk3, [[41.01, 28.97], [38.50, 34.50], [36.20, 37.15], [33.31, 44.36]], [176, 132, 232], [96, 228, 168], 1.85, { taperStart: true });
        drawForceConduit(wSilk3, [[31.20, 29.92], [33.51, 36.29], [33.31, 44.36]], [176, 148, 236], [96, 228, 168], 1.35, { taperStart: true, noCore: true });
        // Outward radiation from Baghdad -> Cairo -> Cordoba
        drawForceConduit(wSilk3, [[33.31, 44.36], [30.05, 31.25], [36.80, 10.18], [37.88, -4.77]], [96, 228, 168], [146, 224, 196], 1.05, { taperEnd: true, chokepoints: [[30.05, 31.25, 4.2], [37.88, -4.77, 4.0]] });
        drawMetropolePowerUp(wSilk3, 33.31, 44.36, [96, 228, 168]);
      }
    }
    // --- 5a. CAROLINGIAN CONSOLIDATION (770-900 CE) — partially network-bound along Frankish roads ---
    if (eCaroling > 0.03) {
      drawNetworkRicochet(770, 800, 865, 900, -2.0, 15.0, 42.0, 53.5, [128, 178, 252], 50.77, 6.08, "Carolingian Minuscule", null);
      drawEnergyFilaments(wCaroling, [[50.77, 6.08, 0.30, 0.95, 0.60], [48.86, 2.35, 0.35, 0.93, 0.40]], [188, 214, 255], [116, 162, 238], [224, 196, 118], -2.0, 15.0, 41.5, 53.5, 9.5, null, "any", 0.42);
      drawForceConduit(wCaroling, [[41.90, 12.50], [45.46, 9.19], [48.86, 2.35], [50.77, 6.08]], [226, 198, 122], [128, 178, 252], 0.80, { taperStart: true, noCore: true, chokepoints: [[50.77, 6.08, 3.6]] });
    }
    // --- 5b. BYZANTINE & AL-ANDALUS -> ITALIAN RENAISSANCE (1380-1570 CE) ---
    if (eRenaiss > 0.03) {
      drawEnergyFilaments(wRenaiss, [[41.01, 28.97, -0.10, -0.99, 0.25], [38.00, 22.00, 0.25, -0.97, 0.55], [43.77, 11.25, 0.30, -0.95, 0.88]], [232, 196, 255], [212, 162, 242], [182, 132, 224], 16.0, 32.0, 35.0, 43.0, 12.0, null, "west", 0.72);
      drawEnergyFilaments(wRenaiss, [[39.86, -4.02, 0.25, 0.97, 0.30], [43.77, 11.25, 0.25, 0.97, 0.85]], [184, 244, 212], [136, 216, 182], [108, 194, 164], -9.0, 5.0, 36.0, 43.5, 14.0, null, "any", 0.65);
      drawForceConduit(wRenaiss, [[41.01, 28.97], [38.00, 22.00], [40.85, 14.27], [43.77, 11.25]], [212, 162, 242], [252, 218, 134], 1.12, { taperStart: true, chokepoints: [[43.77, 11.25, 4.2], [45.44, 12.32, 3.4]] });
      drawForceConduit(wRenaiss, [[39.86, -4.02], [41.38, 2.17], [43.77, 11.25]], [136, 216, 182], [252, 218, 134], 0.82, { taperStart: true, noCore: true });
      drawMetropolePowerUp(wRenaiss, 43.77, 11.25, [252, 218, 134]);
    }
    // --- 5c. EUROPEAN REPUBLIC OF LETTERS & SCIENTIFIC REVOLUTION (1520-1780 CE) — road-network anchored ---
    const wEuroRep = waveProg(curYrNet, 1520, 1780);
    if (wEuroRep.env > 0.04) {
      drawEnergyFilaments(wEuroRep, [[48.86, 2.35, 0.65, 0.76, 0.45], [52.16, 4.49, 0.10, -0.99, 0.68], [51.51, -0.13, -0.05, -0.99, 0.88]], [214, 238, 255], [142, 198, 255], [112, 168, 232], -8.0, 22.0, 41.0, 58.0, 13.5, null, "any", 0.38);
      drawForceConduit(wEuroRep, [[43.77, 11.25], [48.86, 2.35], [52.16, 4.49], [51.51, -0.13]], [252, 218, 134], [142, 210, 255], 0.86, { taperStart: true, noCore: true, chokepoints: [[48.86, 2.35, 3.2], [52.16, 4.49, 3.4], [51.51, -0.13, 3.8]] });
      drawMetropolePowerUp(wEuroRep, 51.51, -0.13, [142, 210, 255]);
    }
    // --- 6. PORTUGUESE CAPE ROUTE & SILK ROAD / MIDDLE EAST DRAIN (1495-1660 CE) ---
    if (eCape > 0.03) {
      drawForceConduit(wCape, [[34.26, 108.94], [39.65, 66.96], [35.69, 51.39], [33.31, 44.36], [36.20, 37.15], [31.20, 29.92]], [176, 148, 108], [130, 114, 96], 0.84, { drain: true, noWaveSlice: true });
      drawForceConduit(wCape, [[33.31, 44.36], [26.56, 56.25], [15.49, 73.82]], [196, 162, 104], [108, 216, 242], 0.80, { drain: true, noWaveSlice: true });
      drawForceConduit(wCape, [[2.19, 102.25], [7.00, 80.00], [15.49, 73.82], [2.00, 56.00], [-15.00, 41.00], [-34.36, 18.47], [-18.00, 6.00], [-2.00, -4.00], [14.92, -23.51], [28.00, -17.00], [38.72, -9.14]], [248, 206, 108], [102, 218, 248], 1.24, { chokepoints: [[2.19, 102.25, 3.4], [15.49, 73.82, 3.8], [-34.36, 18.47, 4.4], [38.72, -9.14, 4.2]] });
      drawMetropolePowerUp(wCape, 38.72, -9.14, [102, 218, 248]);
    }
    // --- 7. NAPOLEONIC / FRENCH CONTINENTAL HEGEMONY (1795-1825 CE) — road-bound + restrained ---
    if (eFrench > 0.03) {
      drawNetworkRicochet(1795, 1802, 1814, 1825, -5.0, 21.0, 40.0, 54.0, [136, 188, 255], 48.86, 2.35, "Napoleonic Corridor", null);
      const fTargets = [[45.46, 9.19], [48.21, 16.37], [52.52, 13.40], [40.42, -3.70], [52.23, 21.01]];
      for (let fi = 0; fi < fTargets.length; fi++) {
        drawForceConduit(wFrench, [[48.86, 2.35], fTargets[fi]], [136, 188, 255], [198, 216, 248], 0.62, { taperEnd: true, noCore: true, chokepoints: fi === 0 ? [[48.86, 2.35, 3.6]] : null });
      }
    }
    // --- 8. BRITISH EMPIRE ZENITH, SUEZ CHOKEPOINT & SCRAMBLE FOR AFRICA (1835-1952 CE) ---
    if (eBritish > 0.03) {
      drawNetworkRicochet(1835, 1860, 1925, 1952, -8.5, 4.5, 48.5, 58.5, [244, 178, 142], 51.51, -0.13, "Industrial Britain", null);
      drawEnergyFilaments(wBritish, [[19.08, 72.88, -0.10, -0.99, 0.25], [30.58, 32.27, 0.25, -0.97, 0.55], [51.51, -0.13, 0.15, -0.99, 0.85]], [255, 220, 178], [242, 132, 128], [218, 104, 114], 68.0, 92.0, 8.0, 32.0, 16.0, null, "any", 0.52);
      drawForceConduit(wBritish, [[22.57, 88.36], [19.08, 72.88], [12.78, 45.02], [29.97, 32.55], [31.26, 32.30], [36.14, -5.35], [44.00, -9.50], [51.51, -0.13]], [236, 116, 118], [255, 198, 148], 1.12, { taperStart: true, chokepoints: [[12.78, 45.02, 3.2], [30.58, 32.27, 4.4], [36.14, -5.35, 3.6], [51.51, -0.13, 4.2]] });
      drawForceConduit(wBritish, [[22.32, 114.17], [1.35, 103.82], [6.93, 79.86], [12.78, 45.02]], [224, 108, 116], [242, 148, 128], 0.84, { taperStart: true, noCore: true, chokepoints: [[1.35, 103.82, 3.4]] });
      drawForceConduit(wBritish, [[-33.87, 151.21], [-22.00, 110.00], [6.93, 79.86]], [216, 104, 116], [236, 138, 126], 0.68, { taperStart: true, noCore: true });
      drawForceConduit(wBritish, [[-33.92, 18.42], [-18.00, 8.00], [-4.00, 4.00], [6.45, 3.39], [14.70, -17.45], [36.14, -5.35]], [220, 112, 118], [244, 156, 132], 0.78, { taperStart: true, noCore: true });
      drawForceConduit(wBritish, [[45.42, -75.70], [49.00, -40.00], [51.51, -0.13]], [222, 118, 122], [250, 178, 142], 0.74, { taperStart: true, noCore: true });
      drawForceConduit(wBritish, [[51.51, -0.13], [48.50, -34.00], [40.71, -74.01]], [255, 198, 148], [126, 206, 255], 0.98, { noCore: true, chokepoints: [[40.71, -74.01, 4.0]] });
      drawMetropolePowerUp(wBritish, 51.51, -0.13, [255, 198, 148]);
    }
    if (eScramble > 0.03) {
      drawForceConduit(wScramble, [[48.86, 2.35], [36.75, 3.04], [14.70, -17.45], [12.64, -8.00]], [116, 168, 242], [164, 196, 244], 0.68, { taperEnd: true, noCore: true });
      drawForceConduit(wScramble, [[50.85, 4.35], [36.00, 6.00], [-4.32, 15.31]], [228, 186, 102], [238, 204, 136], 0.60, { taperEnd: true, noCore: true });
      drawForceConduit(wScramble, [[51.51, -0.13], [30.05, 31.25], [15.50, 32.56], [-1.29, 36.82], [-26.20, 28.05]], [238, 126, 126], [248, 178, 146], 0.72, { taperEnd: true, noCore: true });
    }
    // --- 9. ANGLO-AMERICAN / NORTH ATLANTIC METAPOLITY & WORLD-ISLAND ENCIRCLEMENT (1935-2020 CE) ---
    if (eAtlantic > 0.03) {
      drawNetworkRicochet(1945, 1958, 2025, 2060, -9.0, 20.0, 38.0, 58.0, [136, 206, 255], 51.51, -0.13, "Western Alliance Network", null);
      drawForceConduit(eAtlantic, [[51.51, -0.13], [49.20, -35.00], [40.71, -74.01]], [142, 214, 255], [142, 214, 255], 1.48, { chokepoints: [[51.51, -0.13, 4.4], [40.71, -74.01, 5.0]] });
      drawEnergyFilaments(eAtlantic, [[40.71, -74.01, -0.10, -0.99, 0.5]], [118, 192, 252], [136, 206, 255], [214, 240, 255], -126.0, -45.0, -36.0, 56.0, 36.0, null, "out", 0.42);
      drawEnergyFilaments(eAtlantic, [[51.51, -0.13, -0.10, 0.99, 0.5]], [118, 192, 252], [136, 206, 255], [214, 240, 255], -10.0, 32.0, 36.0, 62.0, 22.0, null, "out", 0.36);
      drawForceConduit(eAtlantic, [[40.71, -74.01], [37.50, -38.00], [36.14, -5.35], [36.00, 14.50], [32.08, 34.78]], [126, 204, 255], [196, 236, 255], 1.12, { chokepoints: [[36.14, -5.35, 3.2], [32.08, 34.78, 4.8]] });
      drawForceConduit(eAtlantic, [[32.08, 34.78], [30.58, 32.27], [12.78, 45.02], [26.56, 56.25]], [162, 222, 255], [126, 198, 248], 0.78, { taperEnd: true, noCore: true, chokepoints: [[26.56, 56.25, 3.4]] });
      drawForceConduit(eAtlantic, [[40.71, -74.01], [39.50, -98.00], [37.77, -122.42], [21.31, -157.86]], [126, 204, 255], [164, 224, 255], 1.04, { chokepoints: [[37.77, -122.42, 3.6], [21.31, -157.86, 3.6]] });
      drawForceConduit(eAtlantic, [[21.31, -157.86], [19.00, -176.00], [16.00, 165.00], [13.44, 144.79], [35.68, 139.69]], [142, 212, 255], [198, 238, 255], 1.12, { chokepoints: [[13.44, 144.79, 3.2], [35.68, 139.69, 4.8]] });
      drawForceConduit(eAtlantic, [[35.68, 139.69], [26.21, 127.68], [14.60, 120.98], [1.35, 103.82]], [168, 226, 255], [122, 194, 246], 0.78, { taperEnd: true, noCore: true, chokepoints: [[1.35, 103.82, 3.4]] });
    }
    if (eIsrael > 0.03) {
      drawEnergyFilaments(eIsrael, [[32.08, 34.78, -0.20, 0.98, 0.5]], [224, 244, 255], [156, 216, 255], [116, 180, 236], 8.0, 44.0, 28.0, 55.0, 24.0, (nd) => nd.lon < 34.2 && (nd.lat > 44.0 || (nd.lat < 36.0 && nd.lon > 28.0)), "any");
    }
    if (eHeartlnd > 0.03) {
      drawForceConduit(eHeartlnd, [[55.75, 37.62], [52.23, 21.01], [52.52, 13.40]], [236, 98, 102], [218, 86, 92], 1.18, { taperEnd: true, noCore: true, chokepoints: [[55.75, 37.62, 5.4]] });
      drawForceConduit(eHeartlnd, [[55.75, 37.62], [47.50, 19.04], [42.70, 23.32]], [236, 98, 102], [212, 84, 90], 0.90, { taperEnd: true, noCore: true });
      drawForceConduit(eHeartlnd, [[55.75, 37.62], [41.30, 69.24], [43.25, 76.95]], [236, 98, 102], [212, 84, 90], 0.94, { taperEnd: true, noCore: true });
    }

    // Classical Mediterranean Forwardly-Tangent Focal Trunk Segments (60fps Continuous Wavefront!)
    const spineSegs = [
      // RELAY 1 (1350-920 BCE): Twin-wing Fertile Crescent — Northern wing (Babylon/Assyria/Anatolia) + Southern wing (Upper/Lower Egypt) -> TYRE!
      [32.54, 44.42, 33.51, 36.29, -0.15, -0.99, wRelay1, 0.82, [238, 188, 92], [248, 208, 114], 0.96, 0.00, 0.58],
      [36.36, 43.15, 33.51, 36.29, -0.15, -0.99, wRelay1, 0.78, [238, 188, 92], [248, 208, 114], 0.84, 0.04, 0.58],
      [40.02, 34.62, 33.51, 36.29, -0.15, -0.99, wRelay1, 0.72, [232, 184, 96], [248, 208, 114], 0.74, 0.08, 0.60],
      [24.09, 32.90, 25.70, 32.64,  0.94, -0.32, wRelay1, 0.74, [236, 184, 88], [244, 198, 102], 0.76, 0.00, 0.24], // Elephantine/Nubia -> Thebes
      [25.70, 32.64, 30.05, 31.25,  0.72,  0.69, wRelay1, 0.84, [244, 198, 102], [250, 214, 122], 1.02, 0.20, 0.56], // Upper Egypt (Thebes) -> Memphis
      [30.05, 31.25, 33.27, 35.20,  0.54,  0.84, wRelay1, 0.96, [250, 214, 122], [255, 232, 156], 1.56, 0.52, 0.98], // Southern Wing: Nile Delta curving NE -> Tyre!
      [33.51, 36.29, 33.27, 35.20, -0.12, -0.99, wRelay1, 1.00, [248, 208, 114], [255, 232, 156], 1.92, 0.58, 1.00], // Northern Wing: Levant -> Tyre!

      // RELAY 2 (1120-540 BCE): Clockwise coastal N. Africa -> Egypt, then Egypt + Tyre/Levant + Anatolia -> Ionia -> Athens/Greece
      [36.85, 10.32, 32.88, 13.18, -0.58,  0.81, wRelay2, 0.56, [218, 182, 108], [226, 188, 108], 0.42, 0.00, 0.28],
      [32.88, 13.18, 32.12, 20.07, -0.10,  0.99, wRelay2, 0.60, [226, 188, 108], [232, 190, 106], 0.46, 0.28, 0.50],
      [32.12, 20.07, 30.05, 31.25, -0.14,  0.99, wRelay2, 0.64, [232, 190, 106], [238, 194, 104], 0.52, 0.50, 0.68],
      [33.27, 35.20, 37.94, 27.34,  0.08, -0.99, wRelay2, 0.74, [238, 190, 98], [198, 192, 166], 0.76, 0.20, 0.68],
      [30.05, 31.25, 37.94, 27.34,  0.08, -0.99, wRelay2, 0.70, [234, 186, 100], [192, 188, 168], 0.68, 0.30, 0.70],
      [40.02, 34.62, 37.94, 27.34,  0.08, -0.99, wRelay2, 0.66, [214, 182, 120], [192, 188, 168], 0.60, 0.24, 0.68],
      [37.94, 27.34, 37.98, 23.72,  0.24, -0.97, wRelay2, 1.00, [192, 188, 168], [156, 204, 248], 1.62, 0.68, 1.00],

      // RELAY 3 (320 BCE-10 CE): GREEK WORLD ONLY -> Continuous 60fps Wavefront Focal Beam directly into Rome!
      [31.20, 29.92, 37.98, 23.72,  0.34, -0.94, wRelay3, 0.66, [176, 184, 184], [142, 188, 232], 0.56, 0.00, 0.34],
      [39.12, 27.18, 37.98, 23.72,  0.34, -0.94, wRelay3, 0.64, [176, 182, 182], [142, 188, 232], 0.54, 0.02, 0.34],
      [36.44, 28.22, 37.98, 23.72,  0.34, -0.94, wRelay3, 0.62, [168, 182, 196], [142, 188, 232], 0.52, 0.02, 0.34],
      [40.76, 22.52, 39.35, 19.80,  0.38, -0.92, wRelay3, 0.72, [152, 186, 224], [128, 182, 238], 0.60, 0.14, 0.52],
      [37.98, 23.72, 39.35, 19.80,  0.38, -0.92, wRelay3, 0.78, [142, 188, 232], [126, 184, 244], 0.96, 0.30, 0.56],
      [37.07, 15.29, 40.65, 16.20,  0.40, -0.91, wRelay3, 0.80, [144, 186, 228], [116, 180, 248], 0.62, 0.48, 0.78],
      [38.20, 16.25, 40.65, 16.20,  0.40, -0.91, wRelay3, 0.80, [140, 184, 230], [116, 180, 248], 0.56, 0.50, 0.78],
      [39.35, 19.80, 40.65, 16.20,  0.40, -0.91, wRelay3, 0.90, [126, 184, 244], [114, 182, 252], 1.44, 0.56, 0.78],
      [40.65, 16.20, 41.90, 12.50,  0.42, -0.91, wRelay3, 1.00, [114, 182, 252], [148, 214, 255], 1.98, 0.78, 1.00],
    ];

    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < spineSegs.length; i++) {
      const [la0, lo0, la1, lo1, tLa, tLo, wObj, upMul, c0, c1, wMul = 1.0, s0 = 0.0, s1 = 1.0] = spineSegs[i];
      const energy = wObj.env;
      if (energy <= 0.03) continue;
      const locT0 = Math.max(0.0, Math.min(1.0, (wObj.tail - s0) / Math.max(0.05, s1 - s0)));
      const locT1 = Math.max(0.0, Math.min(1.0, (wObj.head - s0) / Math.max(0.05, s1 - s0)));
      if (locT1 <= locT0 + 0.02) continue;
      const [x0, y0] = this.projToScreen(...this.latLonToProj(la0, lo0));
      const [x1, y1] = this.projToScreen(...this.latLonToProj(la1, lo1));
      if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
      if ((x0 < -100 && x1 < -100) || (x0 > W + 100 && x1 > W + 100) || (y0 < -100 && y1 < -100) || (y0 > H + 100 && y1 > H + 100)) continue;
      const [xt, yt] = this.projToScreen(...this.latLonToProj(la1 + tLa * 0.8, lo1 + tLo * 0.8));
      if (!Number.isFinite(xt) || !Number.isFinite(yt)) continue;
      const tdx = xt - x1, tdy = yt - y1;
      const tLen = Math.hypot(tdx, tdy) || 1;
      const utx = tdx / tLen, uty = tdy / tLen;
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const cp1x = x0 + (x1 - x0) * 0.34;
      const cp1y = y0 + (y1 - y0) * 0.34;
      const cp2x = x1 - utx * dist * 0.44;
      const cp2y = y1 - uty * dist * 0.44;

      const eEff = energy * upMul;
      const zSp = z <= 1.8 ? 0.54 : (z <= 3.0 ? 0.74 : 0.86);
      const lwBase = Math.max(0.75, Math.min(3.2, (0.80 + 1.30 * energy) * wMul * zScale * zSp));
      const alpha = Math.min(0.82, (0.74 * eEff) * spFade * (wMul >= 0.95 ? 1.0 : 0.84));

      const [pStart, pEnd] = traceSubBezier(x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1, locT0, locT1, 12);
      if (eEff > 0.16) {
        ctx.lineWidth = lwBase * 3.2;
        ctx.strokeStyle = `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${(0.13 * eEff * spFade).toFixed(3)})`;
        ctx.stroke();
      }
      ctx.lineWidth = lwBase + 0.9;
      ctx.strokeStyle = `rgba(5, 9, 17, ${(0.24 * alpha).toFixed(2)})`;
      ctx.stroke();
      const gSp = ctx.createLinearGradient(pStart[0], pStart[1], pEnd[0], pEnd[1]);
      gSp.addColorStop(0.0, `rgba(${c0[0]}, ${c0[1]}, ${c0[2]}, ${(alpha * (locT0 > 0.02 ? 0.35 : 0.82)).toFixed(2)})`);
      gSp.addColorStop(1.0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${alpha.toFixed(2)})`);
      ctx.lineWidth = lwBase;
      ctx.strokeStyle = gSp;
      ctx.stroke();
      if (eEff > 0.24) {
        ctx.lineWidth = Math.max(0.75, lwBase * 0.34);
        ctx.strokeStyle = `rgba(255, 252, 240, ${(0.52 * eEff * spFade).toFixed(2)})`;
        ctx.stroke();
      }
    }
    ctx.restore();

    // Metropole Power-Up Halos (Tyre, Athens, Rome) intensify right as the pulse drains into them!
    drawMetropolePowerUp(wRelay1, 33.27, 35.20, [255, 224, 138]);
    drawMetropolePowerUp(wRelay2, 37.98, 23.72, [156, 204, 248]);
    drawMetropolePowerUp(wRelay3, 41.90, 12.50, [148, 214, 255]);
    if (globeClipped) ctx.restore();
  }

  drawConquestTendrils(ctx, W, H) {
    // Only animate edge growth while actually playing (NEVER leave frozen half-grown stubs on screen when paused!)
    const isPreBirth = this.timeIdx === this.prehistCount - 1;
    if (!this.playing || !this.opts.polities || this.mode === "plague" || (this.isPrehistActive() && !isPreBirth) || (this.visualStyle !== "network" && this.visualStyle !== "centers")) return;
    // On the final prehistory frame right before 3000 BCE, animate the birth of the earliest 3000 BCE cradles!
    if (isPreBirth && (!this.polNetCache || !this.polNetCache._isPreBirth)) {
      this.ensurePersistentEdgeHistory();
      const birthConq = [];
      const bb = this.canonicalBackbone || [];
      const onY = this.edgeOnYr;
      for (let bi = 0; bi < bb.length; bi++) {
        if (onY && onY[bi] <= -3000) {
          birthConq.push([bb[bi][0], (this.edgeInitPol && this.edgeInitPol[bi]) || 0, this.edgeGrowRev ? Boolean(this.edgeGrowRev[bi]) : false, (this.edgeHop && this.edgeHop[bi]) || 1]);
        }
      }
      this.polNetCache = { _isPreBirth: true, conquests: birthConq, rgbByPid: new Map() };
    }
    const hasConq = !!(this.polNetCache && this.polNetCache.conquests && this.polNetCache.conquests.length);
    const hasRoadG = !!(this._activeRoadGrowth && this._activeRoadGrowth.length);
    if (!hasConq && !hasRoadG) return;
    const isCentersC = this.visualStyle === "centers";
    const cache = this.polNetCache;
    const z = this.zoom;
    const zScale = Math.min(2.1, Math.max(0.75, 0.72 + Math.log1p(z) * 0.34));
    const maxJump = 125 * z;
    // Linear-eased continuous extension across the decade so edge hits 100% seamlessly right as the next decade locks it in!
    const rawT = Math.max(0.02, Math.min(1.0, this.playFrac));
    const growFrac = 1 - Math.pow(1 - rawT, 2);
    const baseAlpha = Math.max(0.0, Math.min(1.0, this.netWeight * 1.35));
    const baseCaseA = Math.min(1.0, this.netWeight * 1.15);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const conqList = (this.polNetCache && this.polNetCache.conquests) ? this.polNetCache.conquests : [];
    let maxHop = 1;
    for (let i = 0; i < conqList.length; i++) {
      const h = conqList[i][3] || 1;
      if (h > maxHop) maxHop = h;
    }
    // Smooth overlapping hop cascade: each hop extends visibly over 38% of the decade tick while cascading hop 1 -> hop 2 -> ...
    const hopDur = maxHop <= 1 ? 1.0 : 0.38;
    const hopStride = maxHop <= 1 ? 0.0 : (1.0 - hopDur) / (maxHop - 1);
    for (let i = 0; i < conqList.length; i++) {
      const [e, pid, rev, hop = 1] = conqList[i];
      const hopStart = (hop - 1) * hopStride;
      const hopRaw = Math.max(0.0, Math.min(1.0, (rawT - hopStart) / hopDur));
      const hopGrow = 1 - Math.pow(1 - hopRaw, 2);
      if (hopGrow <= 0.01) continue;
      const isSeaE = Boolean(e[3]);
      const nu = this.world.nodes[e[0]], nv = this.world.nodes[e[1]];
      if (!nu || !nv) continue;
      const poly = e[5];
      const pts = [];
      if (poly && poly.length >= 2) {
        for (let k = 0; k < poly.length; k++) pts.push(this.gridToScreen(poly[k][0], poly[k][1]));
      } else {
        pts.push(this.gridToScreen(nu.gx, nu.gy), this.gridToScreen(nv.gx, nv.gy));
      }
      if (rev) pts.reverse();
      const p0 = pts[0], pEnd = pts[pts.length - 1];
      if ((p0[0] < -60 && pEnd[0] < -60) || (p0[0] > W + 60 && pEnd[0] > W + 60) || (p0[1] < -60 && pEnd[1] < -60) || (p0[1] > H + 60 && pEnd[1] > H + 60)) continue;
      let totalLen = 0;
      for (let k = 1; k < pts.length; k++) totalLen += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      if (totalLen > maxJump * 1.5 || totalLen < 1.0) continue;
      const targetLen = totalLen * hopGrow;
      let acc = 0, tipX = p0[0], tipY = p0[1];
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      for (let k = 1; k < pts.length; k++) {
        const seg = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
        if (seg > maxJump) break;
        if (acc + seg >= targetLen) {
          const f = seg > 0 ? (targetLen - acc) / seg : 0;
          tipX = pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f;
          tipY = pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f;
          ctx.lineTo(tipX, tipY);
          break;
        }
        ctx.lineTo(pts[k][0], pts[k][1]);
        tipX = pts[k][0]; tipY = pts[k][1];
        acc += seg;
      }
      const rawRgb = cache.rgbByPid.get(pid) || [255, 200, 100];
      const rgb = isCentersC
        ? this.getLineageColor(pid, this.world.polities[pid]?.name || "", nu.lon, nu.lat)
        : rawRgb;
      const lwG = Math.max(2.0, Math.min(3.4, 2.15 * zScale));
      if (isSeaE) ctx.setLineDash([6, 4]);
      ctx.lineWidth = lwG + 2.4;
      ctx.strokeStyle = `rgba(6, 10, 16, ${(0.80 * baseCaseA).toFixed(2)})`;
      ctx.stroke();
      ctx.lineWidth = lwG;
      ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.96 * baseAlpha).toFixed(2)})`;
      ctx.stroke();
      if (isSeaE) ctx.setLineDash([]);
    }
    // 60fps smooth growth of newly constructing/conquered real-road segments (DARMC, Al-Thurayya, modernTransport, OSM)!
    if (this._activeRoadGrowth && this._activeRoadGrowth.length) {
      for (let i = 0; i < this._activeRoadGrowth.length; i++) {
        const [rawPts, rgb, lwR] = this._activeRoadGrowth[i];
        if (!rawPts || rawPts.length < 2) continue;
        const pts = [];
        for (let k = 0; k < rawPts.length; k++) pts.push(this.projToScreen(...this.latLonToProj(rawPts[k][1], rawPts[k][0])));
        const p0 = pts[0], pEnd = pts[pts.length - 1];
        if (!Number.isFinite(p0[0]) || (p0[0] < -60 && pEnd[0] < -60) || (p0[0] > W + 60 && pEnd[0] > W + 60) || (p0[1] < -60 && pEnd[1] < -60) || (p0[1] > H + 60 && pEnd[1] > H + 60)) continue;
        let totalLen = 0;
        for (let k = 1; k < pts.length; k++) totalLen += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
        if (totalLen > maxJump * 1.5 || totalLen < 1.5) continue;
        const targetLen = totalLen * growFrac;
        let acc = 0, tipX = p0[0], tipY = p0[1];
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        for (let k = 1; k < pts.length; k++) {
          const seg = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
          if (seg > maxJump) break;
          if (acc + seg >= targetLen) {
            const f = seg > 0 ? (targetLen - acc) / seg : 0;
            tipX = pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f;
            tipY = pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f;
            ctx.lineTo(tipX, tipY);
            break;
          }
          ctx.lineTo(pts[k][0], pts[k][1]);
          tipX = pts[k][0]; tipY = pts[k][1];
          acc += seg;
        }
        ctx.lineWidth = lwR + 1.2;
        ctx.strokeStyle = `rgba(6, 10, 16, ${(0.52 * baseCaseA).toFixed(2)})`;
        ctx.stroke();
        ctx.lineWidth = lwR;
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.88 * baseAlpha).toFixed(2)})`;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  render() {
    if (this.overlayDirty) this.rebuildMacroOverlay();
    const W = this.canvas.width;
    const H = this.canvas.height;
    const o = this.opts;
    const staticKey = `${W}x${H}|${this.projection}|${Math.round(this.tiltDeg)}|${Math.round(this.globeRoll || 0)}|${Math.round(this.mapRoll || 0)}|${this.camX.toFixed(6)},${this.camY.toFixed(6)}|${this.zoom.toFixed(5)}|${this.globeLon.toFixed(4)},${this.globeLat.toFixed(4)}|${this.mode}|${this.timeIdx}|${this.sim ? this.sim.year : 0}|${this.hoverPolity}|${this.netWeight.toFixed(2)}|${this.visualStyle}|${o.polities?1:0}${o.houses?1:0}${o.meso?1:0}${o.routes?1:0}${o.resourceFlows?1:0}${o.labels?1:0}${o.ca?1:0}${o.pf?1:0}${o.fuzzy?1:0}${o.organism?1:0}${o.trees?1:0}${o.overlap?1:0}${o.uncertainty?1:0}|${this.historicalLayers?1:0}${this.housesOverlay?1:0}`;
    if (this.staticFrameKey === staticKey && this.staticFrameCanvas && this.staticFrameCanvas.width === W && this.staticFrameCanvas.height === H) {
      // Ultra-fast 60fps playback path (<1ms!): blit cached static map + draw only optional physical resource flows & conquest tendrils!
      this.ctx.drawImage(this.staticFrameCanvas, 0, 0);
      this.drawShiftingCenters(this.ctx, W, H);
      this.drawHinterlandAndNomadClusters(this.ctx, W, H);
      if (o.resourceFlows) this.drawPhysicalResourceFlows(this.ctx, W, H);
      this.drawConquestTendrils(this.ctx, W, H);
      return;
    }
    if (!this.staticFrameCanvas) {
      this.staticFrameCanvas = document.createElement("canvas");
      this.staticFrameCtx = this.staticFrameCanvas.getContext("2d");
    }
    if (this.staticFrameCanvas.width !== W || this.staticFrameCanvas.height !== H) {
      this.staticFrameCanvas.width = W;
      this.staticFrameCanvas.height = H;
    }
    const ctx = this.staticFrameCtx;

    const isGlobe = this.projection === "globe";
    ctx.fillStyle = isGlobe ? "#050a14" : ((this.projection === "equirect" || this.projection === "cahill_1909") ? "#122a45" : "#0b1522");
    ctx.fillRect(0, 0, W, H);

    if (isGlobe) {
      // Soft luminous orbital atmosphere halo around the 3D Earth sphere
      const [gcx, gcy] = this.projToScreen(this.cols * 0.5, this.rows * 0.5);
      const gRad = this.rows * 0.46 * this.zoom;
      const atmo = ctx.createRadialGradient(gcx, gcy, gRad * 0.94, gcx, gcy, gRad * 1.07);
      atmo.addColorStop(0.0, "rgba(72, 168, 240, 0.34)");
      atmo.addColorStop(0.55, "rgba(42, 118, 198, 0.14)");
      atmo.addColorStop(1.0, "rgba(5, 10, 20, 0.0)");
      ctx.fillStyle = atmo;
      ctx.beginPath(); ctx.arc(gcx, gcy, gRad * 1.07, 0, Math.PI * 2); ctx.fill();
      this.renderFractalSatelliteTerrain(ctx, W, H);
    } else if ((this.zoom >= 4.0 || this.isPrehistActive() || (this.tiltDeg && this.tiltDeg < 89)) && this.mode !== "plague") {
      // Crisp high-res Tactile Fractal Earth at regional/local/city zoom (zero 23x blurry upscaling!)
      this.renderFractalSatelliteTerrain(ctx, W, H);
    } else {
      ctx.imageSmoothingEnabled = true;
      const [sx0, sy0] = this.projToScreen(0, 0);
      ctx.drawImage(this.baseCanvas, Math.floor(sx0), Math.floor(sy0), Math.ceil(this.cols * this.zoom), Math.ceil(this.rows * this.zoom));
    }

    // Fast interactive motion path: skip heavy 2D Canvas river/road/polity trig loops while dragging or zooming!
    // Keeps laptop & phone 3D-globe pan/zoom locked at 60 FPS; full vectors redraw automatically on mouseup / 120ms settle!
    const isFastMove = !!(this.dragging || this._isZoomingOrPanning);
    if (isFastMove) {
      this.ctx.drawImage(this.staticFrameCanvas, 0, 0);
      const modeLabelF = this.zoom >= 280 ? "True-Scale Historic Streets" : (this.zoom >= 42 ? "Building & Street Pixel Art" : (this.zoom >= 11 ? "City Street Scale" : (this.zoom >= 8 ? "Procedural Micro-World" : (this.zoom >= 3.2 ? "Regional Pixel Sprites" : "Macro Atlas"))));
      document.getElementById("scaleBadge").textContent = `v304 · ${modeLabelF} · ${this.zoom.toFixed(0)}×`;
      return;
    }

    const curYrRoute = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);

    // Real Priority-Flood D8 dendritic rivers + historical avulsions (Yellow River shifts, Ghaggar-Hakra, Uzboy)
    // Rendered like Sentinel-2 satellite composites: lush riparian green alluvial valleys + deep navy tapered water!
    const maxJumpRiv = 110 * this.zoom;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const rivList = this.rivers && this.rivers.length ? this.rivers : null;
    if (rivList) {
      // Pre-project river vertices once per non-globe projection (eliminates 100k+ trig calls per frame!)
      let rivProj = null;
      if (!isGlobe) {
        if (this._rivProjKey !== this.projection) {
          this._rivProjKey = this.projection;
          this._rivProjArr = rivList.map((rv) => {
            const pts = rv[5];
            const out = new Float32Array(pts.length * 2);
            for (let k = 0; k < pts.length; k++) {
              const [px, py] = this.latLonToProj(pts[k][1], pts[k][0]);
              out[k * 2] = px;
              out[k * 2 + 1] = py;
            }
            return out;
          });
        }
        rivProj = this._rivProjArr;
      }
      const z = this.zoom;
      const zMul = Math.min(2.1, 0.56 + z * 0.10);
      // 4 continuous downstream width buckets (headwater trickle -> wide estuary) + 2 riparian green valley buckets
      const ripWide = [], ripMed = [];
      const wBuckets = [[], [], [], []];

      for (let ri = 0; ri < rivList.length; ri++) {
        const rv = rivList[ri];
        const tier = rv[0], w0 = rv[1], w1 = rv[2], fy = rv[3], ty = rv[4], pts = rv[5];
        if (curYrRoute < fy || curYrRoute > ty) continue;
        if (tier === 1 && z < 3.4) continue;
        if (tier === 2 && z < 1.8) continue;

        const n = pts.length;
        const rp = rivProj ? rivProj[ri] : null;
        // Fast endpoint + midpoint screen-bounds cull
        const [px0, py0] = rp ? this.projToScreen(rp[0], rp[1]) : this.projToScreen(...this.latLonToProj(pts[0][1], pts[0][0]));
        const lastIdx = (n - 1) * 2;
        const [pxL, pyL] = rp ? this.projToScreen(rp[lastIdx], rp[lastIdx + 1]) : this.projToScreen(...this.latLonToProj(pts[n - 1][1], pts[n - 1][0]));
        const midIdx = (n >> 1) * 2;
        const [pxM, pyM] = rp ? this.projToScreen(rp[midIdx], rp[midIdx + 1]) : this.projToScreen(...this.latLonToProj(pts[n >> 1][1], pts[n >> 1][0]));
        if ((px0 < -80 && pxL < -80 && pxM < -80) || (px0 > W + 80 && pxL > W + 80 && pxM > W + 80) ||
            (py0 < -80 && pyL < -80 && pyM < -80) || (py0 > H + 80 && pyL > H + 80 && pyM > H + 80)) continue;

        const spts = new Array(n);
        spts[0] = [px0, py0];
        if (rp) {
          for (let k = 1; k < n; k++) spts[k] = this.projToScreen(rp[k * 2], rp[k * 2 + 1]);
        } else {
          for (let k = 1; k < n; k++) spts[k] = this.projToScreen(...this.latLonToProj(pts[k][1], pts[k][0]));
        }
        if (tier === 3) ripWide.push(spts);
        else if (tier === 2 && z >= 2.5) ripMed.push(spts);

        // Split multi-segment rivers into headwater -> mid -> mouth tapered sub-chains (ZERO screenToGrid calls!)
        const gG = this.world.grid;
        const invDegCol = (this.cols - 1) / (gG.lon1 - gG.lon0);
        const invDegRow = (this.rows - 1) / (gG.lat1 - gG.lat0);
        const nSeg = n - 1;
        for (let k = 0; k < nSeg; k++) {
          const pA = spts[k], pB = spts[k + 1];
          if (!Number.isFinite(pA[0]) || !Number.isFinite(pA[1]) || !Number.isFinite(pB[0]) || !Number.isFinite(pB[1])) continue;
          if ((pA[0] < -80 && pB[0] < -80) || (pA[0] > W + 80 && pB[0] > W + 80) || (pA[1] < -80 && pB[1] < -80) || (pA[1] > H + 80 && pB[1] > H + 80)) continue;
          if (Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) > maxJumpRiv) continue;
          // Fast native (lon, lat) -> (gx, gy) midpoint (pure arithmetic, zero inverse trig!)
          const mgx = (0.5 * (pts[k][0] + pts[k + 1][0]) - gG.lon0) * invDegCol;
          const mgy = (0.5 * (pts[k][1] + pts[k + 1][1]) - gG.lat0) * invDegRow;
          if (z >= 10) {
            const mc = Math.round(mgx), mr = Math.round(mgy);
            if (mc >= 0 && mc < this.cols && mr >= 0 && mr < this.rows && this.terrain[(mr * this.cols + mc) * 4] <= 1) continue;
          }
          const t = nSeg > 1 ? k / (nSeg - 1) : 1.0;
          const w = w0 + (w1 - w0) * t;
          const bi = w >= 2.0 ? 3 : (w >= 1.25 ? 2 : (w >= 0.78 ? 1 : 0));
          wBuckets[bi].push(pA[0], pA[1], pB[0], pB[1], mgx, mgy);
        }
      }

      // Pass 1: Riparian alluvial green corridors — ONLY at macro/regional zoom (z < 18x; fractal pixel terrain handles close zoom!)
      if (z < 18) {
        const ripAlpha = z <= 10 ? 1.0 : Math.max(0.0, 1.0 - (z - 10) / 8.0);
        const strokeRip = (list, lw, col) => {
          if (!list.length) return;
          ctx.beginPath();
          for (let i = 0; i < list.length; i++) {
            const sp = list[i];
            let hasPenR = false, prevRx = 0, prevRy = 0;
            for (let k = 0; k < sp.length; k++) {
              const rx = sp[k][0], ry = sp[k][1];
              if (!Number.isFinite(rx) || !Number.isFinite(ry)) { hasPenR = false; continue; }
              if (!hasPenR || Math.hypot(rx - prevRx, ry - prevRy) > maxJumpRiv) {
                ctx.moveTo(rx, ry);
                hasPenR = true;
              } else {
                ctx.lineTo(rx, ry);
              }
              prevRx = rx; prevRy = ry;
            }
          }
          ctx.lineWidth = lw;
          ctx.strokeStyle = col;
          ctx.stroke();
        };
        if (ripWide.length) {
          strokeRip(ripWide, Math.max(3.6, Math.min(14.0, 4.6 * zMul)), `rgba(62, 106, 46, ${(0.24 * ripAlpha).toFixed(2)})`);
          strokeRip(ripWide, Math.max(2.2, Math.min(8.5, 2.7 * zMul)), `rgba(44, 88, 38, ${(0.34 * ripAlpha).toFixed(2)})`);
        }
        if (ripMed.length) {
          strokeRip(ripMed, Math.max(2.2, Math.min(8.0, 2.6 * zMul)), `rgba(56, 98, 44, ${(0.24 * ripAlpha).toFixed(2)})`);
        }
      }

      // Pass 2: ONE Unified, Commensurate Multi-Scale River Renderer (ZERO binary 75x cliff, ZERO flipping while dragging, ZERO screenToGrid!)
      // Smoothly tapers dendritic width & ramps deterministic meanders + pixel snapping continuously from 1x -> 10,000x!
      const loadedMetros = [];
      if (z >= 4 && this.metroHfIndex && this.metroHfIndex.cities && this.metroHfData.size > 0) {
        for (const [ck, cm] of Object.entries(this.metroHfIndex.cities)) {
          const mbuf = this.metroHfData.get(ck);
          if (mbuf) loadedMetros.push({ cm, mbuf, padX: (cm.gx1 - cm.gx0) * 0.06, padY: (cm.gy1 - cm.gy0) * 0.06, mw: cm.w || 400, mh: cm.h || 260 });
        }
      }
      const loadedCores = [];
      if (z >= 45 && this.cityHfIndex && this.cityHfIndex.cities && this.cityHfData.size > 0) {
        for (const [ck, cm] of Object.entries(this.cityHfIndex.cities)) {
          if (this.cityHfData.has(ck)) loadedCores.push({ cm, padX: (cm.gx1 - cm.gx0) * 0.10, padY: (cm.gy1 - cm.gy0) * 0.10 });
        }
      }
      const rivPixBlend = z <= 16 ? 0.0 : Math.min(1.0, (z - 16) / 95.0);
      const usePixRiver = z >= 55;
      const rivPixStep = z >= 140 ? 3 : 2;
      const meanderAmp = z <= 14 ? 0.0 : Math.min(0.34, (z - 14) / 110.0 * 0.34);
      const rivMaxDepth = z < 16 ? 0 : (z < 45 ? 1 : (z < 120 ? 2 : (z < 360 ? 3 : 4)));
      const zRivGrow = z <= 20 ? zMul : Math.min(5.6, zMul + Math.log1p((z - 20) * 0.065) * 1.15);
      const bWidths = [0.48 * zRivGrow, 0.92 * zRivGrow, 1.62 * zRivGrow, 2.55 * zRivGrow];
      const mixRivCol = (r0, g0, b0, a) => {
        const mr = Math.round(r0 * (1 - rivPixBlend) + 34 * rivPixBlend);
        const mg = Math.round(g0 * (1 - rivPixBlend) + 84 * rivPixBlend);
        const mb = Math.round(b0 * (1 - rivPixBlend) + 124 * rivPixBlend);
        return `rgba(${mr}, ${mg}, ${mb}, ${a})`;
      };
      const bCols = [
        mixRivCol(22, 54, 84, 0.76),
        mixRivCol(17, 46, 74, 0.86),
        mixRivCol(14, 40, 66, 0.94),
        mixRivCol(12, 34, 58, 0.98),
      ];
      // Quantized fractal pixel-art river buffer for close zoom (z >= 55x): ZERO smooth vector straight lines, runs smoothly even during pan!
      const pixBankNW = usePixRiver ? [] : null;
      const pixWater = usePixRiver ? [] : null;
      const pixGlint = usePixRiver ? [] : null;
      const pixSeen = usePixRiver ? new Set() : null;
      const stampRivPix = (x0, y0, x1, y1, seed, depth, baseRad) => {
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        if (depth > 0 && len > rivPixStep * 4.5 && len < maxJumpRiv) {
          const h = (hash2(seed, depth, 607) - 0.5) * meanderAmp;
          const mx = (x0 + x1) * 0.5 - dy * h;
          const my = (y0 + y1) * 0.5 + dx * h;
          stampRivPix(x0, y0, mx, my, (seed * 2 + 1) & 65535, depth - 1, baseRad);
          stampRivPix(mx, my, x1, y1, (seed * 2 + 2) & 65535, depth - 1, baseRad);
          return;
        }
        if ((x0 < -40 && x1 < -40) || (x0 > W + 40 && x1 > W + 40) || (y0 < -40 && y1 < -40) || (y0 > H + 40 && y1 > H + 40)) return;
        const steps = Math.max(1, Math.min(240, Math.ceil(len / (rivPixStep * 0.85))));
        const invS = 1 / steps;
        for (let s = 0; s <= steps; s++) {
          const t = s * invS;
          const px = x0 + dx * t, py = y0 + dy * t;
          if (px < -16 || px > W + 16 || py < -16 || py > H + 16) continue;
          const qx = Math.round(px / rivPixStep);
          const qy = Math.round(py / rivPixStep);
          const wMod = 0.74 + 0.52 * hash2((qx >> 2) + seed, qy >> 2, 823);
          const effR = baseRad * wMod;
          const rad = effR < 0.55 ? 0 : Math.round(effR);
          for (let oy = -rad; oy <= rad; oy++) {
            for (let ox = -rad; ox <= rad; ox++) {
              if (rad >= 2 && ox * ox + oy * oy > (rad + 0.35) * (rad + 0.35)) continue;
              const gxP = qx + ox, gyP = qy + oy;
              const pk = (gxP + 4096) * 8192 + (gyP + 4096);
              if (pixSeen.has(pk)) continue;
              pixSeen.add(pk);
              const sxP = gxP * rivPixStep, syP = gyP * rivPixStep;
              pixWater.push(sxP, syP);
              if (rad >= 1 && (ox === -rad || oy === -rad)) pixBankNW.push(sxP - rivPixStep, syP - rivPixStep);
              if (rad >= 1 && ((gxP + gyP) % 5) === 0 && hash2(gxP, gyP, 41) > 0.58) pixGlint.push(sxP, syP);
            }
          }
        }
      };
      const traceMeander = (x0, y0, x1, y1, seed, depth) => {
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        if (depth <= 0 || len <= 16 || len > maxJumpRiv) {
          ctx.lineTo(x1, y1);
          return;
        }
        const h = (hash2(seed, depth, 607) - 0.5) * meanderAmp;
        const mx = (x0 + x1) * 0.5 - dy * h;
        const my = (y0 + y1) * 0.5 + dx * h;
        traceMeander(x0, y0, mx, my, (seed * 2 + 1) & 65535, depth - 1);
        traceMeander(mx, my, x1, y1, (seed * 2 + 2) & 65535, depth - 1);
      };

      // Clip Pass 2 coarse regional rivers cleanly outside loaded OSM metro_hf & city_hf interiors
      // so mismatched coarse river stripes NEVER double-draw over real OSM rivers (Tiber in Rome, Thames in London, etc.)!
      const hasRivClip = (loadedMetros.length > 0 || loadedCores.length > 0) && z >= 20;
      if (hasRivClip) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        const addCutQuad = (gx0, gy0, gx1, gy1) => {
          const p0 = this.gridToScreen(gx0, gy0);
          const p1 = this.gridToScreen(gx1, gy0);
          const p2 = this.gridToScreen(gx1, gy1);
          const p3 = this.gridToScreen(gx0, gy1);
          if (Math.max(p0[0], p1[0], p2[0], p3[0]) < -40 || Math.min(p0[0], p1[0], p2[0], p3[0]) > W + 40 ||
              Math.max(p0[1], p1[1], p2[1], p3[1]) < -40 || Math.min(p0[1], p1[1], p2[1], p3[1]) > H + 40) return;
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.closePath();
        };
        for (let mi = 0; mi < loadedMetros.length; mi++) {
          const lm = loadedMetros[mi], cm = lm.cm;
          addCutQuad(cm.gx0 + lm.padX, cm.gy0 + lm.padY, cm.gx1 - lm.padX, cm.gy1 - lm.padY);
        }
        for (let ci = 0; ci < loadedCores.length; ci++) {
          const lc = loadedCores[ci], cm = lc.cm;
          addCutQuad(cm.gx0 + lc.padX, cm.gy0 + lc.padY, cm.gx1 - lc.padX, cm.gy1 - lc.padY);
        }
        ctx.clip("evenodd");
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const zBoostRiv = usePixRiver ? Math.min(1.85, 0.42 + Math.log1p((z - 55) * 0.012) * 0.52) : 0;
      const biBaseRad = [0.0, 0.42, 0.95, 1.65];
      for (let bi = 0; bi < 4; bi++) {
        const arr = wBuckets[bi];
        if (!arr.length) continue;
        const lw = Math.max(0.45, Math.min(bi === 0 ? 2.4 : (bi === 1 ? 4.8 : (bi === 2 ? 8.0 : 12.0)), bWidths[bi]));
        const pixRad = usePixRiver ? (biBaseRad[bi] * zBoostRiv) : 0;
        if (!usePixRiver) ctx.beginPath();
        let anySeg = false;
        for (let i = 0; i < arr.length; i += 6) {
          const x0 = arr[i], y0 = arr[i + 1], x1 = arr[i + 2], y1 = arr[i + 3], mgx = arr[i + 4], mgy = arr[i + 5];
          let inRealHf = false;
          for (let mi = 0; mi < loadedMetros.length; mi++) {
            const lm = loadedMetros[mi], cm = lm.cm;
            if (mgx >= cm.gx0 + lm.padX && mgx <= cm.gx1 - lm.padX && mgy >= cm.gy0 + lm.padY && mgy <= cm.gy1 - lm.padY) {
              inRealHf = true;
              break;
            }
          }
          if (!inRealHf && loadedCores.length) {
            for (let ci = 0; ci < loadedCores.length; ci++) {
              const lc = loadedCores[ci], cm = lc.cm;
              if (mgx >= cm.gx0 + lc.padX && mgx <= cm.gx1 - lc.padX && mgy >= cm.gy0 + lc.padY && mgy <= cm.gy1 - lc.padY) { inRealHf = true; break; }
            }
          }
          if (inRealHf) continue;
          if (usePixRiver) {
            stampRivPix(x0, y0, x1, y1, (bi * 9973 + i * 7) & 65535, rivMaxDepth, pixRad);
          } else {
            ctx.moveTo(x0, y0);
            if (rivMaxDepth > 0) traceMeander(x0, y0, x1, y1, (bi * 9973 + i * 7) & 65535, rivMaxDepth);
            else ctx.lineTo(x1, y1);
            anySeg = true;
          }
        }
        if (!usePixRiver && anySeg) {
          ctx.lineWidth = lw;
          ctx.strokeStyle = bCols[bi];
          ctx.stroke();
        }
      }
      if (usePixRiver && pixWater.length) {
        ctx.fillStyle = `rgba(32, 52, 34, ${(0.28 + rivPixBlend * 0.22).toFixed(2)})`;
        for (let i = 0; i < pixBankNW.length; i += 2) ctx.fillRect(pixBankNW[i], pixBankNW[i + 1], rivPixStep, rivPixStep);
        ctx.fillStyle = mixRivCol(14, 40, 66, 0.96);
        for (let i = 0; i < pixWater.length; i += 2) ctx.fillRect(pixWater[i], pixWater[i + 1], rivPixStep, rivPixStep);
        ctx.fillStyle = `rgba(60, 120, 158, ${(0.35 + rivPixBlend * 0.42).toFixed(2)})`;
        for (let i = 0; i < pixGlint.length; i += 2) ctx.fillRect(pixGlint[i], pixGlint[i + 1], rivPixStep, rivPixStep);
      }
      // Pass 2b: Tapered Funnel Estuaries where major rivers meet the sea!
      if (this.estuaries && this.estuaries.length && z >= 2.2) {
        ctx.fillStyle = mixRivCol(16, 46, 76, 0.92);
        for (let ei = 0; ei < this.estuaries.length; ei++) {
          const e = this.estuaries[ei];
          if (e.tier < 3 && z < 4.5) continue;
          const [x0, y0] = this.projToScreen(...this.latLonToProj(e.in_lat, e.in_lon));
          const [x1, y1] = this.projToScreen(...this.latLonToProj(e.lat, e.lon));
          if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
          if ((x0 < -60 && x1 < -60) || (x0 > W + 60 && x1 > W + 60) || (y0 < -60 && y1 < -60) || (y0 > H + 60 && y1 > H + 60)) continue;
          const dx = x1 - x0, dy = y1 - y0;
          const len = Math.hypot(dx, dy);
          if (len < 1.5 || len > maxJumpRiv) continue;
          const nx = -dy / len, ny = dx / len;
          const wIn = Math.max(1.0, Math.min(7.0, e.flare_w * 0.28 * zMul));
          const wOut = Math.max(2.2, Math.min(18.0, e.flare_w * 0.95 * zMul));
          ctx.beginPath();
          ctx.moveTo(x0 + nx * wIn, y0 + ny * wIn);
          ctx.lineTo(x1 + nx * wOut, y1 + ny * wOut);
          ctx.lineTo(x1 - nx * wOut, y1 - ny * wOut);
          ctx.lineTo(x0 - nx * wIn, y0 - ny * wIn);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (hasRivClip) ctx.restore();
      // Pass 3: Polity-Controlled Navigable River Spines — macro/regional ONLY (z < 20x) & uses cached _rivProjArr!
      if (z < 20 && this.opts.polities && this.netWeight > 0.05 && (this.visualStyle === "network" || this.visualStyle === "centers") && this.mode !== "plague" && ripWide.length) {
        const netCacheR = this.buildPolityNetworkCache();
        const polPixR = this.curPolGrid;
        const rgbMapR = netCacheR.rgbByPid;
        const navByPid = new Map();
        const gG = this.world.grid;
        const invC = (this.cols - 1) / (gG.lon1 - gG.lon0), invR = (this.rows - 1) / (gG.lat1 - gG.lat0);
        for (let ri = 0; ri < rivList.length; ri++) {
          const rv = rivList[ri];
          if (rv[0] !== 3) continue;
          const fy = rv[3], ty = rv[4], pts = rv[5];
          if (curYrRoute < fy || curYrRoute > ty) continue;
          const rp = rivProj ? rivProj[ri] : null;
          const lastIdx = (pts.length - 1) * 2, midIdx = (pts.length >> 1) * 2;
          const [x0, y0] = rp ? this.projToScreen(rp[0], rp[1]) : this.projToScreen(...this.latLonToProj(pts[0][1], pts[0][0]));
          const [xL, yL] = rp ? this.projToScreen(rp[lastIdx], rp[lastIdx + 1]) : this.projToScreen(...this.latLonToProj(pts[pts.length - 1][1], pts[pts.length - 1][0]));
          const [xM, yM] = rp ? this.projToScreen(rp[midIdx], rp[midIdx + 1]) : this.projToScreen(...this.latLonToProj(pts[pts.length >> 1][1], pts[pts.length >> 1][0]));
          if ((x0 < -80 && xL < -80 && xM < -80) || (x0 > W + 80 && xL > W + 80 && xM > W + 80) ||
              (y0 < -80 && yL < -80 && yM < -80) || (y0 > H + 80 && yL > H + 80 && yM > H + 80)) continue;
          for (let k = 0; k < pts.length - 1; k++) {
            const pA = pts[k], pB = pts[k + 1];
            const gx = Math.min(this.cols - 1, Math.max(0, Math.round((0.5 * (pA[0] + pB[0]) - gG.lon0) * invC)));
            const gy = Math.min(this.rows - 1, Math.max(0, Math.round((0.5 * (pA[1] + pB[1]) - gG.lat0) * invR)));
            const pid = polPixR ? polPixR[gy * this.cols + gx] : 0;
            if (pid <= 0 || !rgbMapR.has(pid)) continue;
            const [sxA, syA] = rp ? this.projToScreen(rp[k * 2], rp[k * 2 + 1]) : this.projToScreen(...this.latLonToProj(pA[1], pA[0]));
            const [sxB, syB] = rp ? this.projToScreen(rp[(k + 1) * 2], rp[(k + 1) * 2 + 1]) : this.projToScreen(...this.latLonToProj(pB[1], pB[0]));
            if (!Number.isFinite(sxA) || !Number.isFinite(syA) || !Number.isFinite(sxB) || !Number.isFinite(syB) || Math.hypot(sxB - sxA, syB - syA) > maxJumpRiv) continue;
            if (!navByPid.has(pid)) navByPid.set(pid, []);
            navByPid.get(pid).push(sxA, syA, sxB, syB);
          }
        }
        const navLw = Math.max(0.75, Math.min(1.6, 0.80 * zMul));
        const navOp = Math.min(0.85, 0.28 + this.netWeight * 0.55) * (z <= 12 ? 1.0 : Math.max(0.0, 1.0 - (z - 12) / 8.0));
        for (const [pid, arr] of navByPid.entries()) {
          const rgb = rgbMapR.get(pid);
          if (!rgb) continue;
          const isHov = this.hoverPolity > 0 && pid === this.hoverPolity;
          const a = isHov ? 0.95 : (this.hoverPolity > 0 ? 0.16 : navOp);
          ctx.beginPath();
          for (let i = 0; i < arr.length; i += 4) {
            ctx.moveTo(arr[i], arr[i + 1]);
            ctx.lineTo(arr[i + 2], arr[i + 3]);
          }
          ctx.lineWidth = navLw;
          ctx.strokeStyle = `rgba(${Math.min(255, rgb[0] + 45)}, ${Math.min(255, rgb[1] + 45)}, ${Math.min(255, rgb[2] + 45)}, ${a.toFixed(2)})`;
          ctx.stroke();
        }
      }
    }
    ctx.lineCap = "butt";
    ctx.lineJoin = "miter";

    // Era-evolving curved terrain-following trunk transport network — batched by style, no triangulated mesh!
    if (this.opts.routes && !this.isPrehistActive()) {
      const seaEdges = [], railEdges = [], roadEdges = [], trailEdges = [];
      const usePoly = true; // Trunk corridors are ~600 curved paths: fast and organic at every zoom!
      const drawnByPol = (this.opts.polities && (this.visualStyle === "network" || this.visualStyle === "centers") && this.polNetCache) ? this.polNetCache.drawnEdgeSet : null;
      for (let ei = 0; ei < this.trunkEdges.length; ei++) {
        if (drawnByPol && drawnByPol.has(ei)) continue; // Never double-draw roads already colored by a polity!
        const e = this.trunkEdges[ei];
        const u = e[0], v = e[1], days = e[2], isSea = e[3], isRoad = e[4];
        if (curYrRoute < -500 && isSea && days > 8) continue;
        const nu = this.world.nodes[u], nv = this.world.nodes[v];
        if (!nu || !nv) continue;
        // Never spawn roads before both endpoints actually exist AND are inhabited by a polity or real urban center!
        if (this.mode === "polities") {
          if (nu.fy != null && curYrRoute < nu.fy) continue;
          if (nv.fy != null && curYrRoute < nv.fy) continue;
          const pu = this.samplePolitySnap(this.curPolGrid, nu.gx, nu.gy);
          const pv = this.samplePolitySnap(this.curPolGrid, nv.gx, nv.gy);
          if (pu <= 0 && pv <= 0) continue; // Roads grow WITH polities/populations — never spawn on empty map!
          if ((nu.fy == null && pu <= 0 && this.getCityUrbanK(nu.id, curYrRoute) < 2.0) ||
              (nv.fy == null && pv <= 0 && this.getCityUrbanK(nv.id, curYrRoute) < 2.0)) continue;
        }
        const [ux, uy] = this.gridToScreen(nu.gx, nu.gy);
        const [vx, vy] = this.gridToScreen(nv.gx, nv.gy);
        if ((ux < -80 && vx < -80) || (ux > W + 80 && vx > W + 80) || (uy < -80 && vy < -80) || (uy > H + 80 && vy > H + 80)) continue;
        if (isSea) {
          // In network/centers styles, coastal maritime links are integrated directly into the polity spanning-tree
          // (zero redundant criss-crossing Mediterranean dashed sea-lane spiderwebs!)
          if (this.opts.polities && (this.visualStyle === "network" || this.visualStyle === "centers")) continue;
          seaEdges.push(e);
        }
        else {
          // In network/centers styles, the monotonic canonicalBackbone + histRoads + modernTransport IS the road network
          // (suppressing raw trunkEdges trails/roads eliminates un-animated popping & vanishing lines like Hittite-Nineveh-Ugarit!)
          if (this.opts.polities && (this.visualStyle === "network" || this.visualStyle === "centers")) continue;
          if (curYrRoute >= 1845 && this.modernTransport) continue;
          if (this.zoom >= 8.0) continue;
          if (curYrRoute >= -250 && this.histRoads && nu.lon >= -12 && nu.lon <= 78 && nu.lat >= 12 && nu.lat <= 58) continue;
          if (isRoad && curYrRoute >= -400) roadEdges.push(e);
          else trailEdges.push(e);
        }
      }

      const maxJump = 120 * this.zoom;
      const traceBatch = (list) => {
        ctx.beginPath();
        for (let i = 0; i < list.length; i++) {
          const e = list[i], poly = e[5];
          if (usePoly && poly && poly.length >= 2) {
            let hasPenT = false, prevX = 0, prevY = 0;
            for (let k = 0; k < poly.length; k++) {
              const [pkx, pky] = this.gridToScreen(poly[k][0], poly[k][1]);
              if (!Number.isFinite(pkx) || !Number.isFinite(pky)) { hasPenT = false; continue; }
              if (!hasPenT || Math.hypot(pkx - prevX, pky - prevY) > maxJump) { ctx.moveTo(pkx, pky); hasPenT = true; }
              else ctx.lineTo(pkx, pky);
              prevX = pkx; prevY = pky;
            }
          } else {
            const nu = this.world.nodes[e[0]], nv = this.world.nodes[e[1]];
            const [ux, uy] = this.gridToScreen(nu.gx, nu.gy);
            const [vx, vy] = this.gridToScreen(nv.gx, nv.gy);
            if (Number.isFinite(ux) && Number.isFinite(uy) && Number.isFinite(vx) && Number.isFinite(vy) && Math.hypot(vx - ux, vy - uy) <= maxJump) {
              ctx.moveTo(ux, uy);
              ctx.lineTo(vx, vy);
            }
          }
        }
      };

      if (trailEdges.length) {
        traceBatch(trailEdges);
        ctx.setLineDash(this.zoom >= 2.2 ? [3, 3] : []);
        ctx.lineWidth = Math.max(0.9, Math.min(2.0, this.zoom * 0.14));
        ctx.strokeStyle = "rgba(235, 215, 175, 0.32)";
        ctx.stroke();
      }
      if (seaEdges.length) {
        traceBatch(seaEdges);
        ctx.setLineDash(this.zoom >= 2.2 ? (curYrRoute >= 1850 ? [6, 3] : [4, 4]) : []);
        ctx.lineWidth = Math.max(1, Math.min(2.2, this.zoom * (curYrRoute >= 1500 ? 0.34 : 0.25)));
        ctx.strokeStyle = curYrRoute >= 1500 ? "rgba(100, 215, 255, 0.45)" : "rgba(125, 208, 250, 0.28)";
        ctx.stroke();
      }
      if (roadEdges.length) {
        traceBatch(roadEdges);
        ctx.setLineDash([]);
        if (this.zoom >= 8) {
          ctx.lineWidth = Math.min(5.0, this.zoom * 0.28);
          ctx.strokeStyle = "rgba(38, 28, 18, 0.55)";
          ctx.stroke();
        }
        ctx.lineWidth = Math.max(1.2, Math.min(3.2, this.zoom * 0.18));
        ctx.strokeStyle = "rgba(255, 224, 150, 0.62)";
        ctx.stroke();
      }
      if (railEdges.length) {
        traceBatch(railEdges);
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(1.8, Math.min(4.2, this.zoom * 0.24));
        ctx.strokeStyle = "rgba(30, 41, 59, 0.85)";
        ctx.stroke();
        if (this.zoom >= 2.2) {
          ctx.setLineDash([2, 3]);
          ctx.lineWidth = Math.max(1.2, Math.min(2.6, this.zoom * 0.16));
          ctx.strokeStyle = "rgba(226, 232, 240, 0.85)";
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      // Indian Ocean Monsoon Maritime Trade Lanes (active >= 300 BCE)
      if (this.world.monsoon_lanes && curYrRoute >= -300) {
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = Math.max(1.4, Math.min(3.2, this.zoom * 0.36));
        ctx.strokeStyle = curYrRoute >= 500 ? "rgba(86, 225, 255, 0.55)" : "rgba(86, 225, 255, 0.34)";
        for (const lane of this.world.monsoon_lanes) {
          if (lane.length < 2) continue;
          ctx.beginPath();
          const [x0m, y0m] = this.gridToScreen(lane[0][0], lane[0][1]);
          ctx.moveTo(x0m, y0m);
          for (let k = 1; k < lane.length; k++) {
            const [xk, yk] = this.gridToScreen(lane[k][0], lane[k][1]);
            ctx.lineTo(xk, yk);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      // Austronesian (Borneo->Madagascar) & Polynesian Voyaging Arcs (SE Asia -> Tonga/Tahiti -> Aotearoa/NZ & Rapa Nui -> South America)
      if (curYrRoute >= -1500) {
        const polyArcs = [
          // Lapita / Polynesian expansion: SE Asia -> Bismarck -> Fiji/Tonga -> Tahiti
          { yr: -1500, pts: [[120.8, 14.6], [134.0, -1.0], [152.0, -5.0], [168.0, -16.0], [178.0, -18.0], [-175.0, -21.0], [-150.0, -17.5]] },
          // Tahiti -> Aotearoa (New Zealand)
          { yr: 1200,  pts: [[-150.0, -17.5], [-165.0, -26.0], [178.0, -34.0], [174.8, -36.9]] },
          // Tahiti -> Rapa Nui -> South America (sweet potato / Andean contact)
          { yr: 1000,  pts: [[-150.0, -17.5], [-134.0, -23.0], [-109.3, -27.1], [-90.0, -22.0], [-77.0, -12.1]] },
          // Austronesian Indian Ocean voyage: Borneo/Java -> Madagascar
          { yr: 300,   pts: [[112.4, -7.2], [95.0, -12.0], [72.0, -14.0], [56.0, -17.0], [47.5, -18.9]] },
        ];
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = Math.max(1.2, Math.min(2.6, this.zoom * 0.30));
        ctx.strokeStyle = "rgba(114, 239, 221, 0.48)";
        for (const arc of polyArcs) {
          if (curYrRoute < arc.yr) continue;
          ctx.beginPath();
          let hasPenP = false, px0 = 0, py0 = 0;
          for (let k = 0; k < arc.pts.length; k++) {
            const [pkx, pky] = this.projToScreen(...this.latLonToProj(arc.pts[k][1], arc.pts[k][0]));
            if (!Number.isFinite(pkx) || !Number.isFinite(pky)) { hasPenP = false; continue; }
            if (!hasPenP || Math.hypot(pkx - px0, pky - py0) > maxJump) { ctx.moveTo(pkx, pky); hasPenP = true; }
            else ctx.lineTo(pkx, pky);
            px0 = pkx; py0 = pky;
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    }

    // Latent Stateless / Pre-Polity Settled Populations (skip while actively dragging/zooming for 60fps regional pan!)
    const isMovingHud = this.dragging || this.playing || ((performance.now() - (this._lastSatMoveTs || 0)) < 135);
    if (!isMovingHud && this.opts.polities && this.mode === "polities" && this.hydeClear && this.hydeMeta && this.curPolGrid && this.zoom <= 14.0) {
      const hm = this.hydeMeta;
      const hRows = hm.rows || 135, hCols = hm.cols || 360;
      const yrs = hm.years || [-3000];
      let tiH = 0;
      for (let i = 0; i < yrs.length; i++) if (yrs[i] <= curYrRoute) tiH = i;
      const sliceOff = tiH * hRows * hCols;
      const scaleX = this.cols / hCols, scaleY = this.rows / hRows;
      const dotR = Math.max(1.1, Math.min(2.6, 0.9 + this.zoom * 0.25));
      ctx.save();
      ctx.fillStyle = "rgba(240, 224, 178, 0.34)";
      ctx.beginPath();
      for (let r = 1; r < hRows - 1; r++) {
        const gy = (r + 0.5) * scaleY;
        const gRow = Math.min(this.rows - 1, Math.floor(gy));
        for (let c = 1; c < hCols - 1; c++) {
          const val = this.hydeClear[sliceOff + r * hCols + c];
          if (val < 16) continue;
          const gx = (c + 0.5) * scaleX;
          const gCol = Math.min(this.cols - 1, Math.floor(gx));
          // Only draw for STATELESS / pre-polity settled populations ON LAND (never floating in the ocean!)
          if (this.terrain && this.terrain[(gRow * this.cols + gCol) * 4] <= 1) continue;
          if (this.curPolGrid[gRow * this.cols + gCol] > 0) continue;
          const jx = (((r * 73856093) ^ (c * 19349663)) & 255) / 255.0 - 0.5;
          const jy = (((r * 83492791) ^ (c * 297121507)) & 255) / 255.0 - 0.5;
          const [sx, sy] = this.gridToScreen(gx + jx * scaleX * 0.65, gy + jy * scaleY * 0.65);
          if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
          const rr = dotR * (0.75 + Math.min(1.0, val / 160.0) * 0.65);
          ctx.moveTo(sx + rr, sy);
          ctx.arc(sx, sy, rr, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      ctx.restore();
    }

    // ALWAYS-ON Historical Layers: Prehistoric Migration Waves + Bronze Age -> Med Trade Web + Yamato/Kofun Japan
    if (this.opts.polities && this.historicalLayers && this.mode !== "plague" && !this.isPrehistActive()) {
      const hl = this.historicalLayers;
      const maxJumpHL = 160 * this.zoom;
      // A. Legacy hardcoded migration arrows disabled when unified Bayesian migration system is active (zero duplicate arrows!)
      if (hl.migrations && !this.bayesMig) {
        ctx.save();
        for (const mg of hl.migrations) {
          if (curYrRoute < mg.y0 || curYrRoute > mg.y1) continue;
          const prog = Math.max(0.22, Math.min(1.0, (curYrRoute - mg.y0) / Math.max(120, (mg.y1 - mg.y0) * 0.72)));
          const pts = mg.pts;
          const maxK = Math.max(1, Math.min(pts.length - 1, Math.ceil(prog * (pts.length - 1))));
          const spts = [];
          for (let k = 0; k <= maxK; k++) spts.push(this.gridToScreen(pts[k][0], pts[k][1]));
          if (spts.length < 2) continue;
          ctx.setLineDash([]);
          ctx.lineWidth = Math.max(5.5, Math.min(16, 4.5 + this.zoom * 2.2));
          ctx.strokeStyle = mg.color + "30";
          ctx.beginPath();
          let hasPenHL = false, prevHLx = 0, prevHLy = 0;
          for (let k = 0; k < spts.length; k++) {
            const hx = spts[k][0], hy = spts[k][1];
            if (!Number.isFinite(hx) || !Number.isFinite(hy)) { hasPenHL = false; continue; }
            if (!hasPenHL || Math.hypot(hx - prevHLx, hy - prevHLy) > maxJumpHL) { ctx.moveTo(hx, hy); hasPenHL = true; }
            else ctx.lineTo(hx, hy);
            prevHLx = hx; prevHLy = hy;
          }
          ctx.stroke();
          ctx.setLineDash([7, 5]);
          ctx.lineWidth = Math.max(1.5, Math.min(3.2, 1.1 + this.zoom * 0.42));
          ctx.strokeStyle = mg.color + "cc";
          ctx.stroke();
          const pA = spts[spts.length - 2], pB = spts[spts.length - 1];
          const ang = Math.atan2(pB[1] - pA[1], pB[0] - pA[0]);
          const aLen = Math.max(7, Math.min(14, 5.5 + this.zoom * 1.2));
          ctx.setLineDash([]);
          ctx.fillStyle = mg.color + "ee";
          ctx.beginPath();
          ctx.moveTo(pB[0], pB[1]);
          ctx.lineTo(pB[0] - aLen * Math.cos(ang - 0.48), pB[1] - aLen * Math.sin(ang - 0.48));
          ctx.lineTo(pB[0] - aLen * Math.cos(ang + 0.48), pB[1] - aLen * Math.sin(ang + 0.48));
          ctx.closePath();
          ctx.fill();
          if (this.zoom >= 1.0 && this.zoom <= 28.0) {
            const mFade = this.zoom <= 18.0 ? 1.0 : Math.max(0.0, 1.0 - (this.zoom - 18.0) / 10.0);
            const mSz = Math.round(Math.max(11, Math.min(16, 10.5 + Math.log2(Math.max(1.0, this.zoom)) * 1.45)));
            ctx.font = `700 ${mSz}px Inter, system-ui, sans-serif`;
            ctx.lineWidth = 3.4;
            ctx.strokeStyle = `rgba(6, 10, 16, ${(0.90 * mFade).toFixed(3)})`;
            ctx.strokeText(mg.name, pB[0] + 8, pB[1] - 5);
            ctx.fillStyle = mg.color;
            ctx.globalAlpha = mFade;
            ctx.fillText(mg.name, pB[0] + 8, pB[1] - 5);
            ctx.globalAlpha = 1.0;
          }
        }
        ctx.restore();
      }
      // B. Inter-Polity Bronze Age -> Phoenician/Greek Mediterranean Connected Web
      // Suppressed in network/centers styles where maritime coastal links are integrated directly into the unified polity spanning-tree!
      if (hl.trade_web && this.visualStyle !== "network" && this.visualStyle !== "centers") {
        ctx.save();
        for (const tw of hl.trade_web) {
          if (curYrRoute < tw.y0 || curYrRoute > tw.y1) continue;
          const pts = tw.pts;
          ctx.beginPath();
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          ctx.moveTo(x0, y0);
          for (let k = 1; k < pts.length; k++) {
            const [xk, yk] = this.gridToScreen(pts[k][0], pts[k][1]);
            ctx.lineTo(xk, yk);
          }
          ctx.setLineDash(tw.kind === "sea" ? [6, 5] : []);
          ctx.lineWidth = Math.max(1.4, Math.min(3.5, (tw.kind === "sea" ? 1.5 : 1.95) * Math.min(2.2, 0.75 + this.zoom * 0.22)));
          ctx.strokeStyle = tw.color + (tw.kind === "sea" ? "aa" : "cc");
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }
      // C. Yamato / Kofun Early Japanese Statehood (250–538 CE, fills Cliopatria's gap before Asuka Japan!)
      if (hl.yamato_kofun && curYrRoute >= hl.yamato_kofun.y0 && curYrRoute < hl.yamato_kofun.y1) {
        const yk = hl.yamato_kofun;
        const hubs = yk.hubs.map(([gx, gy]) => this.gridToScreen(gx, gy));
        ctx.save();
        ctx.lineWidth = Math.max(1.8, Math.min(3.8, 1.6 + this.zoom * 0.35));
        ctx.strokeStyle = "rgba(225, 29, 72, 0.92)";
        ctx.beginPath();
        for (let i = 1; i < hubs.length; i++) {
          ctx.moveTo(hubs[0][0], hubs[0][1]);
          ctx.lineTo(hubs[i][0], hubs[i][1]);
        }
        ctx.stroke();
        for (const [hx, hy] of hubs) {
          ctx.fillStyle = "#fb7185";
          ctx.beginPath(); ctx.arc(hx, hy, Math.max(2.2, Math.min(4.5, 2 + this.zoom * 0.3)), 0, Math.PI * 2); ctx.fill();
        }
        if (this.zoom >= 1.1) {
          ctx.font = "700 10px ui-sans-serif, system-ui, sans-serif";
          ctx.fillStyle = "rgba(8, 12, 20, 0.85)";
          ctx.fillText("YAMATO (KOFUN)", hubs[0][0] + 7, hubs[0][1] - 5);
          ctx.fillStyle = "#fda4af";
          ctx.fillText("YAMATO (KOFUN)", hubs[0][0] + 6, hubs[0][1] - 6);
        }
        ctx.restore();
      }
    }

    // 3-tier fractal polity network (or floating empire labels in Inner-Glow Ribbons mode)
    this.drawPolityNetwork(ctx, W, H);

    // Pixel-art Great Frontier Walls (Hadrian's Wall, Limes, Great Wall, Offa's Dyke...) + Castles, Garrisons & Outposts!
    this.drawFortificationsAndWalls(ctx, W, H, curYrRoute);

    // Organism vascular resource inflows & outward military tendrils
    this.drawOrganismFlows(ctx, W, H);

    // Dated satellite towns & modern conurbation sprawl — macro/regional ONLY (z < 12x; real-OSM cities + pixel hamlets handle close zoom!)
    if (this.zoom < 12) this.drawSatellitesAndConurbations(ctx, W, H, curYrRoute);

    // Network nodes / pixel cities / plague pulses
    const polPix = this.curPolGrid;
    const pl = this.world.plague;
    const plT = Math.min(this.timeIdx, pl.obs.length - 1);
    const curYear = this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx];
    const caActive = this.mode === "polities" && curYear >= -200 && curYear <= (this.world.ca.max_year ?? 790);
    const caT = Math.max(0, Math.min(this.world.ca.st_mu.length - 1, Math.round((curYear + 200) / 10)));

    ctx.font = `${Math.max(10, Math.min(13, Math.round(9 + this.zoom * 0.5)))}px monospace`;
    ctx.textBaseline = "middle";

    const labelCands = [];
    for (const nd of this.world.nodes) {
      const [sx, sy] = this.gridToScreen(nd.gx, nd.gy);
      if (sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;

      const yrShow = this.mode === "sim" ? this.sim.year : curYear;
      const isSynth = this.isSynth[nd.id] === 1;
      // Never draw unsightly markers or coordinate labels for internal synthetic mesh-filler nodes!
      if (isSynth && this.mode !== "plague") continue;
      // Enforce real founding & abandonment dates BEFORE drawing city markers, buildings, or labels!
      if (this.mode === "polities") {
        if (nd.fy !== undefined && nd.fy !== null && yrShow < nd.fy) continue;
        if (nd.ty !== undefined && nd.ty !== null && yrShow > nd.ty) {
          // Abandoned / destroyed city: show subtle stone ruins ONLY at close local zoom (>= 24x)!
          if (this.zoom >= 24.0) {
            ctx.fillStyle = "rgba(180, 175, 165, 0.55)";
            ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2), 2, 2);
            ctx.fillRect(Math.round(sx + 1), Math.round(sy), 2, 2);
            if (this.opts.labels) {
              ctx.fillStyle = "rgba(185, 180, 170, 0.70)";
              ctx.fillText(`${this.getNodeName(nd, nd.ty)} (ruins)`, sx + 6, sy);
            }
          }
          continue;
        }
      }

      if (this.isPrehistActive()) continue;
      if (this.mode === "plague") {
        const pIdx = this.plaguePosById.get(nd.id);
        if (pIdx === undefined) continue;
        const obs = pl.obs[plT][pIdx];
        const pct = pl.pred_pct[plT][pIdx] / 100.0;
        if (obs) {
          ctx.fillStyle = "rgba(255, 68, 68, 0.35)";
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(6, this.zoom * 2.2), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ff4444";
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (pct > 0.15) {
          ctx.fillStyle = pct > 0.25 ? "rgba(244, 162, 97, 0.75)" : "rgba(139, 163, 189, 0.45)";
          ctx.beginPath();
          ctx.arc(sx, sy, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const gIdx = Math.min(this.rows - 1, Math.max(0, Math.round(nd.gy))) * this.cols + Math.min(this.cols - 1, Math.max(0, Math.round(nd.gx)));
        const pid = this.mode === "sim" && this.sim.active ? this.sim.own[nd.id] : polPix[gIdx];
        const isCA = nd.ca === 1;
        const urbK = this.getCityUrbanK(nd.id, yrShow);
        const isMajorHub = (nd.nt && nd.nt.length > 0) || urbK >= 30;

        const pRgb = (pid > 0 && this.polNetCache?.rgbByPid) ? this.polNetCache.rgbByPid.get(pid) : null;
        const pCol = pRgb ? `rgb(${pRgb[0]},${pRgb[1]},${pRgb[2]})` : (pid > 0 ? (this.world.polities[String(pid)]?.color || "#f6d58e") : "#cbd5e1");
        const isZeroNet = this.opts.polities && this.netWeight <= 0.05;

        if (this.zoom >= 7.5) {
          // Real-OSM heightfields & HYDE terrain render cities directly (removed clunky zoomed-out square marker blocks!)
          if (isZeroNet && pRgb) {
            const ringR = Math.max(4.5, Math.min(11, 3.2 + Math.log1p(urbK) * 0.9));
            ctx.strokeStyle = `rgba(${pRgb[0]},${pRgb[1]},${pRgb[2]},0.85)`;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(sx, sy, ringR, 0, Math.PI * 2); ctx.stroke();
          }
        } else if (isZeroNet) {
          // 0% Network Weight base mode: ALL active cities & city-states coloured vividly by polity!
          const isDim = this.hoverPolity > 0 && pid !== this.hoverPolity;
          const rad = Math.max(1.6, Math.min(4.8, (1.1 + Math.log1p(urbK) * 0.34) * (this.zoom < 3.0 ? 0.78 : 1.0)));
          ctx.globalAlpha = isDim ? 0.22 : 1.0;
          ctx.fillStyle = "rgba(6, 10, 16, 0.76)";
          ctx.beginPath(); ctx.arc(sx, sy, rad + 1.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = pCol;
          ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
          if (urbK >= 30) {
            ctx.fillStyle = "rgba(255, 250, 235, 0.88)";
            ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.8, rad * 0.38), 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1.0;
        }
        // Real Python Particle Filter v5 Posterior & Residual Diagnostics (200 BCE - 1800 CE, lazy-loaded on toggle!)
        if (this.opts.pfResid && !this.pfRun && !this.pfLoading) {
          this.pfLoading = true;
          Promise.all([
            this.fetchRetry("data/pf_run.json?v=5", 2).then((r) => r && r.ok ? r.json() : null),
            this.fetchRetry("data/pf_posteriors.json?v=1", 2).then((r) => r && r.ok ? r.json() : null),
          ]).then(([pf, pfp]) => {
            if (pf) this.pfRun = pf;
            if (pfp) this.pfPosteriors = pfp.eras;
            this.staticFrameKey = null;
            this.render();
          }).catch(() => {});
        }
        const pfMaxYr = this.pfRun && this.pfRun.years ? this.pfRun.years[this.pfRun.years.length - 1] : 800;
        if (this.opts.pfResid && this.pfRun && yrShow >= -200 && yrShow <= pfMaxYr && nd.id < this.pfRun.n_nodes) {
          const pfT = Math.max(0, Math.min(this.pfRun.years.length - 1, Math.round((yrShow + 200) / 10)));
          const pObs = this.pfRun.obs_st[pfT][nd.id];
          if (pObs >= 0) {
            const pPred = this.pfRun.pred_pct[pfT][nd.id] / 100.0;
            const resid = pPred - pObs;
            const absR = Math.abs(resid);
            const col = absR < 0.25 ? "rgba(52, 211, 153, 0.80)" : (resid > 0 ? "rgba(245, 158, 11, 0.90)" : "rgba(244, 63, 94, 0.92)");
            const rr = Math.max(4.5, Math.min(10.0, 3.8 + absR * 5.2));
            ctx.strokeStyle = col;
            ctx.lineWidth = absR >= 0.25 ? 2.1 : 1.3;
            ctx.beginPath();
            ctx.arc(sx, sy, rr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        if (isCA && caActive && this.opts.proxies && this.caPosById.has(nd.id) && this.zoom >= 3.0) {
          const ci = this.caPosById.get(nd.id);
          const hasPl = (this.world.ca.pleiades?.[caT]?.[ci] || 0) > 0;
          const hasSy = (this.world.ca.syriaca?.[ci] || 0) > 0;
          const hasAa = (this.world.ca.aadr?.[caT]?.[ci] || 0) > 0;
          if (hasPl || hasSy || hasAa) {
            ctx.strokeStyle = hasPl ? "rgba(76, 201, 240, 0.72)" : (hasAa ? "rgba(199, 125, 255, 0.72)" : "rgba(128, 237, 153, 0.72)");
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      if (this.opts.labels) {
        let dispName = this.getNodeName(nd, yrShow);
        if (this.zoom < 10.0) {
          dispName = dispName.replace(/\s*\([^)]*\)/g, "").trim();
        }
        const urb = this.getCityUrbanK(nd.id, yrShow);
        const isMajor = (nd.nt && nd.nt.length > 0) ? 1 : 0;
        const prio = urb + (isMajor ? 250 : 0) + (nd.ca ? 40 : 0) + (nd.port ? 15 : 0);
        labelCands.push({ sx, sy, text: dispName, ca: nd.ca, prio });
      }
    }

    // Semantic Zoom City Labels: hide city names at continental/regional zoom (< 5.8x in 0%-weight mode, < 4.2x otherwise)
    const minLblZoom = this.netWeight <= 0.05 ? 5.8 : 4.2;
    if (this.opts.labels && labelCands.length && this.zoom >= minLblZoom) {
      labelCands.sort((a, b) => b.prio - a.prio);
      const maxLabels = this.zoom < 6.5 ? 12 : (this.zoom < 12.0 ? 22 : (this.zoom < 22.0 ? 48 : 160));
      const padX = this.zoom < 6.5 ? 42 : (this.zoom < 12.0 ? 28 : (this.zoom < 22.0 ? 14 : 6));
      const padY = this.zoom < 6.5 ? 26 : (this.zoom < 12.0 ? 18 : (this.zoom < 22.0 ? 10 : 4));
      const charW = 7.2;
      const boxH = 12 + padY;
      const placed = [];
      for (let i = 0; i < labelCands.length && placed.length < maxLabels; i++) {
        const c = labelCands[i];
        const x0 = c.sx + 5;
        const y0 = c.sy - boxH * 0.5;
        const x1 = x0 + c.text.length * charW + padX;
        const y1 = y0 + boxH;
        let hit = false;
        for (let j = 0; j < placed.length; j++) {
          const b = placed[j];
          if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) { hit = true; break; }
        }
        if (hit) continue;
        placed.push([x0, y0, x1, y1]);
        ctx.fillStyle = "rgba(10, 16, 24, 0.84)";
        ctx.fillText(c.text, c.sx + 7, c.sy + 1);
        ctx.fillStyle = c.ca ? "#ffe5a8" : "#eef4fa";
        ctx.fillText(c.text, c.sx + 6, c.sy);
      }
    }

    // Optional overlay: Afro-Eurasian Ruling Houses, Cross-House Marriage Bridges & Textual Archives
    if (this.opts.houses && this.housesOverlay) {
      const ho = this.housesOverlay;
      const hById = new Map();
      for (const h of ho.houses) hById.set(h.id, h);
      const aById = new Map();
      for (const a of ho.archives) aById.set(a.id, a);
      ctx.save();
      // 1. Cross-archive textual translation corridors (luminous cyan dashed curves)
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
      for (const [sid, tid, y0, y1] of ho.arch_links) {
        if (yrShow < y0 || yrShow > y1 + 150) continue;
        const sa = aById.get(sid), ta = aById.get(tid);
        if (!sa || !ta) continue;
        const [x0, yy0] = this.gridToScreen(sa.gx, sa.gy);
        const [x1, yy1] = this.gridToScreen(ta.gx, ta.gy);
        if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
        const mx = (x0 + x1) * 0.5, my = (yy0 + yy1) * 0.5 - Math.min(40, Math.hypot(x1 - x0, yy1 - yy0) * 0.16);
        ctx.beginPath(); ctx.moveTo(x0, yy0); ctx.quadraticCurveTo(mx, my, x1, yy1); ctx.stroke();
      }
      // 2. Cross-house sovereign marriage bridges between royal capitals (luminous rose-gold arches + 💍 emblem!)
      ctx.setLineDash([]);
      ctx.font = "600 9px ui-sans-serif, system-ui, sans-serif";
      for (const m of ho.marriages) {
        const ha = hById.get(m.a), hb = hById.get(m.b);
        if (!ha || !hb) continue;
        const y0m = m.y0 != null ? m.y0 : Math.max(ha.y0, hb.y0) - 30;
        const y1m = m.y1 != null ? m.y1 : Math.min(ha.y1, hb.y1) + 30;
        if (yrShow < y0m || yrShow > y1m) continue;
        const [x0, yy0] = this.gridToScreen(ha.gx, ha.gy);
        const [x1, yy1] = this.gridToScreen(hb.gx, hb.gy);
        if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
        const dist = Math.hypot(x1 - x0, yy1 - yy0);
        if (dist < 4) continue;
        const mx = (x0 + x1) * 0.5;
        const my = (yy0 + yy1) * 0.5 - Math.min(65, Math.max(16, dist * 0.24));
        // Dark halo casing + luminous rose-gold marriage arch
        ctx.lineWidth = 4.2;
        ctx.strokeStyle = "rgba(10, 8, 16, 0.72)";
        ctx.beginPath(); ctx.moveTo(x0, yy0); ctx.quadraticCurveTo(mx, my, x1, yy1); ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "rgba(251, 113, 133, 0.92)";
        ctx.stroke();
        // Midpoint crown/ring emblem + union caption at regional zoom
        const midX = 0.25 * x0 + 0.5 * mx + 0.25 * x1;
        const midY = 0.25 * yy0 + 0.5 * my + 0.25 * yy1;
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(midX, midY, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#881337"; ctx.lineWidth = 1.2; ctx.stroke();
        if (this.zoom >= 2.2 && m.note) {
          const shortNote = `💍 ${m.note.split(" / ")[0]} (${m.yr < 0 ? Math.abs(m.yr) + " BCE" : m.yr})`;
          ctx.fillStyle = "rgba(10, 8, 16, 0.86)";
          ctx.fillText(shortNote, midX + 6, midY - 3);
          ctx.fillStyle = "#fecdd3";
          ctx.fillText(shortNote, midX + 5, midY - 4);
        }
      }
      // 3. Archival hubs (cyan square markers; crimson halo during historical archival shock!)
      ctx.font = "600 9.5px ui-sans-serif, system-ui, sans-serif";
      for (const a of ho.archives) {
        if (yrShow < a.y0 || yrShow > a.y1 + 60) continue;
        const [sx, sy] = this.gridToScreen(a.gx, a.gy);
        if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
        const shocked = (a.shocks || []).some((sy0) => Math.abs(yrShow - sy0) <= 20);
        ctx.fillStyle = shocked ? "rgba(244, 63, 94, 0.92)" : "rgba(56, 189, 248, 0.90)";
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
        ctx.strokeStyle = "#08101c"; ctx.lineWidth = 1.2; ctx.strokeRect(sx - 4, sy - 4, 8, 8);
        ctx.fillStyle = "rgba(8, 12, 22, 0.82)";
        ctx.fillText(a.name, sx + 7, sy + 3);
        ctx.fillStyle = shocked ? "#fda4af" : "#bae6fd";
        ctx.fillText(a.name, sx + 6, sy + 2);
      }
      // 4. Ruling House nodes (heraldic-colored diamonds with Y-DNA clade badge)
      for (const h of ho.houses) {
        if (yrShow < h.y0 || yrShow > h.y1) continue;
        const [sx, sy] = this.gridToScreen(h.gx, h.gy);
        if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
        ctx.fillStyle = h.color || "rgba(245, 158, 11, 0.95)";
        ctx.beginPath(); ctx.moveTo(sx, sy - 6.0); ctx.lineTo(sx + 6.0, sy); ctx.lineTo(sx, sy + 6.0); ctx.lineTo(sx - 6.0, sy); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#090d16"; ctx.lineWidth = 1.4; ctx.stroke();
        const tag = `${h.name.split(" (")[0]} [${h.ydna}]`;
        ctx.fillStyle = "rgba(10, 12, 20, 0.88)";
        ctx.fillText(tag, sx + 8, sy - 4);
        ctx.fillStyle = "#fef08a";
        ctx.fillText(tag, sx + 7, sy - 5);
      }
      // 5. High-Impact Hinge Battles (bottom-up discovered 200-yr butterfly hinges!)
      if (this.hingeBattles) {
        for (const hb of this.hingeBattles) {
          if (Math.abs(yrShow - hb.year) > 55) continue;
          const [sx, sy] = this.gridToScreen(hb.gx, hb.gy);
          if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
          ctx.strokeStyle = "rgba(244, 63, 94, 0.92)";
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(244, 63, 94, 0.95)";
          ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
          const btag = `⚔ ${hb.node} (${hb.year}) · d200=${hb.d200}`;
          ctx.fillStyle = "rgba(10, 12, 20, 0.88)";
          ctx.fillText(btag, sx + 10, sy + 4);
          ctx.fillStyle = "#fda4af";
          ctx.fillText(btag, sx + 9, sy + 3);
        }
      }
      ctx.restore();
    }

    // 6. Live Meso-World Overlay (Inpainted Dark-Window Skirmishes, Castles & Veteran Lineages!)
    if (this.opts.meso && this.livePosterior && this.livePosterior.best_world) {
      const bw = this.livePosterior.best_world;
      const g = this.world.grid;
      const yrShow = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);
      const toGxGy = (lat, lon) => [
        ((lon - g.lon0) / (g.lon1 - g.lon0)) * (g.cols - 1),
        ((lat - g.lat0) / (g.lat1 - g.lat0)) * (g.rows - 1),
      ];
      ctx.save();
      ctx.font = "600 10px Inter, system-ui, sans-serif";
      if (bw.veteran_lineages && bw.node_states) {
        const coordByName = new Map(bw.node_states.map(ns => [ns.node, toGxGy(ns.lat, ns.lon)]));
        ctx.strokeStyle = "rgba(56, 189, 248, 0.50)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        for (const vl of bw.veteran_lineages.slice(0, 10)) {
          const a = coordByName.get(vl.origin);
          const b = coordByName.get(vl.curr);
          if (!a || !b || vl.origin === vl.curr) continue;
          const [x1, y1] = this.gridToScreen(a[0], a[1]);
          const [x2, y2] = this.gridToScreen(b[0], b[1]);
          if (!Number.isFinite(x1) || !Number.isFinite(x2)) continue;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      if (bw.inpainted_dark_battles) {
        for (const db of bw.inpainted_dark_battles) {
          if (Math.abs(yrShow - db.year) > 65) continue;
          const [gx, gy] = toGxGy(db.lat, db.lon);
          const [sx, sy] = this.gridToScreen(gx, gy);
          if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
          ctx.strokeStyle = "rgba(251, 191, 36, 0.90)";
          ctx.lineWidth = 1.4;
          ctx.setLineDash([2, 2]);
          ctx.beginPath(); ctx.arc(sx, sy, 6.5, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          const lbl = `✧ ${db.node} (${db.year}) · ${db.winner_stem} · P_rec ${Math.round(db.p_recorded * 100)}%`;
          ctx.fillStyle = "rgba(10, 12, 20, 0.85)";
          ctx.fillText(lbl, sx + 9, sy + 3);
          ctx.fillStyle = "#fde68a";
          ctx.fillText(lbl, sx + 8, sy + 2);
        }
      }
      if (bw.node_states) {
        for (const ns of bw.node_states) {
          if (ns.castle_yr <= 0 || yrShow < ns.castle_yr) continue;
          const [gx, gy] = toGxGy(ns.lat, ns.lon);
          const [sx, sy] = this.gridToScreen(gx, gy);
          if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
          ctx.fillStyle = "rgba(52, 211, 153, 0.92)";
          ctx.beginPath(); ctx.arc(sx, sy, 3.6, 0, Math.PI * 2); ctx.fill();
          if (this.zoom >= 3.2) {
            const clbl = `🏰 ${ns.stem}${ns.node.split(" ")[0]} (${ns.top_ydna})`;
            ctx.fillStyle = "rgba(10, 12, 20, 0.85)";
            ctx.fillText(clbl, sx + 7, sy - 4);
            ctx.fillStyle = "#a7f3d0";
            ctx.fillText(clbl, sx + 6, sy - 5);
          }
        }
      }
      ctx.restore();
    }

    // Legacy partial terrainRoads vector overlay removed (superseded by unified real-OSM cities, pixel roads & drawFortificationsAndWalls!)
    if (false && this.opts.meso && this.zoom >= 10 && this.terrainRoads) {
      const yrShow = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);
      ctx.save();
      ctx.lineWidth = Math.max(1.1, Math.min(2.4, this.zoom * 0.035));
      ctx.strokeStyle = "rgba(214, 194, 152, 0.72)";
      for (const rd of this.terrainRoads.roads) {
        if (yrShow < rd.year) continue;
        const pts = rd.pts;
        if (!pts || pts.length < 2) continue;
        const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
        if (!Number.isFinite(x0) || x0 < -300 || x0 > W + 300 || y0 < -300 || y0 > H + 300) continue;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let i = 1; i < pts.length; i++) {
          const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
          if (Number.isFinite(xi)) ctx.lineTo(xi, yi);
        }
        ctx.stroke();
      }
      ctx.font = "600 9.5px Inter, system-ui, sans-serif";
      const placedLm = [];
      for (const lm of this.terrainRoads.landmarks) {
        if (yrShow < lm.year) continue;
        const [sx, sy] = this.gridToScreen(lm.gx, lm.gy);
        if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
        const isCastle = lm.kind === "castle";
        ctx.fillStyle = isCastle ? "rgba(148, 163, 184, 0.95)" : "rgba(192, 132, 252, 0.92)";
        ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 0.9;
        ctx.strokeRect(sx - 2.5, sy - 2.5, 5, 5);
        if (this.zoom >= 45 && !placedLm.some(([px, py]) => Math.abs(px - sx) < 110 && Math.abs(py - sy) < 18)) {
          placedLm.push([sx, sy]);
          const tag = `${isCastle ? "🏰" : "⛪"} ${lm.name.slice(0, 24)} (${lm.year})`;
          ctx.fillStyle = "rgba(10, 12, 20, 0.85)";
          ctx.fillText(tag, sx + 6, sy + 3);
          ctx.fillStyle = isCastle ? "#e2e8f0" : "#e9d5ff";
          ctx.fillText(tag, sx + 5, sy + 2);
        }
      }
      ctx.restore();
    }

    if (this.isPrehistActive()) {
      this.drawPrehistoryWaves(ctx, W, H);
    }
    this.drawBayesianOverlays(ctx, W, H);
    this.drawShiftingCenters(ctx, W, H);
    this.drawHinterlandAndNomadClusters(ctx, W, H);
    if (this.opts.resourceFlows) this.drawPhysicalResourceFlows(ctx, W, H);
    // 6f. Crisp Monument Name Labels (all genuine monument & outer-city feature footprints render
    //     as true world-aligned 3D pixel-art heightfields inside gl_terrain.js, never clashing with city_hf!)
    if (this.zoom >= 95 && this.mode !== "plague" && !this.isPrehistActive()) {
      this.drawGreatMonuments(ctx, W, H, false);
    }

    // Commit static frame cache, blit to visible canvas, and draw conquest tendrils on top (glowing force filaments removed!)
    this.staticFrameKey = staticKey;
    this.ctx.drawImage(this.staticFrameCanvas, 0, 0);
    this.drawConquestTendrils(this.ctx, W, H);

    // Update scale badge (with build tag so browser cache state is always visible!)
    const modeLabel = this.zoom >= 280 ? "True-Scale Historic Streets" : (this.zoom >= 42 ? "Building & Street Pixel Art" : (this.zoom >= 11 ? "City Street Scale" : (this.zoom >= 8 ? "Procedural Micro-World" : (this.zoom >= 3.2 ? "Regional Pixel Sprites" : "Macro Atlas"))));
    document.getElementById("scaleBadge").textContent = `v304 · ${modeLabel} · ${this.zoom.toFixed(0)}×`;
  }

  // Clean, era-gated Physical Resource Flows (metals/ore, grain/food, energy coal/oil/gas, textiles/spices/goods, timber)
  drawPhysicalResourceFlows(ctx, W, H) {
    if (this.mode === "plague" || this.isPrehistActive()) return;
    const yr = this.getCurrentYear();
    const gG = this.world.grid;
    const toScr = (lat, lon) => {
      const gx = (lon - gG.lon0) / (gG.lon1 - gG.lon0) * (this.cols - 1);
      const gy = (lat - gG.lat0) / (gG.lat1 - gG.lat0) * (this.rows - 1);
      return this.gridToScreen(gx, gy);
    };
    const PAL = {
      metal:  { col: "#f59e0b", lbl: "Metals/Ore" },
      grain:  { col: "#eab308", lbl: "Grain/Food" },
      energy: { col: "#f97316", lbl: "Coal/Oil/Gas" },
      goods:  { col: "#14b8a6", lbl: "Textiles/Goods" },
      timber: { col: "#a16207", lbl: "Timber" },
    };
    // [fy, ty, cat, label, pts[[lat,lon],...]]
    const FLOWS = [
      // Bronze & Iron Age metals, timber & grain
      [-2800, -1100, "metal",  "Tin",          [[36.9, 70.8], [34.5, 58.0], [33.3, 44.4], [35.5, 35.8]]],
      [-2400,  -400, "metal",  "Copper",       [[35.1, 33.0], [35.3, 25.1], [37.9, 23.7], [31.2, 29.9]]],
      [-2200,  -500, "timber", "Cedar",        [[34.2, 35.8], [31.2, 29.9]]],
      [-1500,   400, "metal",  "Tin",          [[50.2, -5.2], [47.2, -1.5], [43.3, 5.4], [41.9, 12.5]]],
      [ -500,   500, "grain",  "Grain",        [[31.2, 29.9], [37.5, 15.1], [41.9, 12.5]]],
      [ -450,   400, "grain",  "Black Sea Grain", [[45.3, 36.5], [41.0, 29.0], [37.9, 23.7]]],
      // Silk Road, Indian Ocean Spices & Medieval Timber/Wool
      [ -130,  1600, "goods",  "Silk",         [[34.3, 108.9], [40.1, 94.7], [39.7, 67.0], [35.7, 51.4], [36.2, 37.1], [41.0, 29.0]]],
      [  100,  1850, "goods",  "Spices",       [[-3.7, 128.2], [1.3, 103.8], [9.9, 76.2], [12.8, 45.0], [30.0, 31.2], [45.4, 12.3]]],
      [ 1150,  1800, "timber", "Baltic Timber", [[59.4, 24.7], [55.7, 12.6], [52.4, 4.9], [51.5, -0.1]]],
      // Industrial Era (Coal, Cotton, Wool, Timber, Wheat)
      [ 1780,  1955, "energy", "Coal",         [[53.5, -2.2], [51.5, -0.1], [51.5, 7.0]]],
      [ 1790,  1945, "goods",  "Cotton",       [[29.9, -90.1], [40.7, -74.0], [53.4, -3.0]]],
      [ 1830,  1960, "goods",  "Wool/Meat",    [[-41.3, 174.8], [-33.9, 151.2], [6.9, 79.8], [30.0, 31.2], [51.5, -0.1]]],
      [ 1860,  2020, "grain",  "Grain",        [[41.9, -87.6], [45.5, -73.6], [51.9, 4.5]]],
      // Modern Global Physical Economy (Oil/Gas, Iron Ore, Grain/Food, East Asian Manufacturing)
      [ 1945,  2020, "energy", "Oil & Gas",    [[26.3, 50.1], [12.8, 45.0], [30.0, 31.2], [43.3, 5.4], [51.9, 4.5]]],
      [ 1950,  2020, "energy", "Oil & LNG",    [[26.3, 50.1], [6.0, 80.0], [1.3, 103.8], [31.2, 121.5], [35.7, 139.7]]],
      [ 1965,  2020, "energy", "Gas/Oil",      [[61.0, 73.0], [55.7, 37.6], [52.5, 13.4]]],
      [ 1965,  2020, "metal",  "Iron Ore",     [[-20.3, 118.6], [1.3, 103.8], [31.2, 121.5], [35.1, 129.0]]],
      [ 1975,  2020, "metal",  "Iron/Copper",  [[-23.0, -43.2], [-23.6, -70.4], [31.2, 121.5]]],
      [ 1970,  2020, "grain",  "Dairy/Food",   [[-37.8, 175.3], [-27.5, 153.0], [31.2, 121.5]]],
      [ 1980,  2020, "grain",  "Grain",        [[46.5, 30.7], [41.0, 29.0], [31.2, 29.9]]],
      [ 1970,  2020, "goods",  "Electronics/Goods", [[22.3, 114.2], [31.2, 121.5], [35.7, 139.7], [33.7, -118.2]]],
      [ 1985,  2020, "goods",  "Manufactured Goods", [[31.2, 121.5], [1.3, 103.8], [30.0, 31.2], [51.9, 4.5]]],
    ];
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const dashOff = -((performance.now() * 0.018) % 24);
    for (const [fy, ty, cat, lbl, pts] of FLOWS) {
      if (yr < fy || yr > ty) continue;
      const spts = pts.map(([la, lo]) => toScr(la, lo));
      if (spts.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) continue;
      const col = PAL[cat].col;
      ctx.strokeStyle = "rgba(8, 14, 24, 0.55)";
      ctx.lineWidth = 3.2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(spts[0][0], spts[0][1]);
      for (let i = 1; i < spts.length; i++) ctx.lineTo(spts[i][0], spts[i][1]);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.7;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = dashOff;
      ctx.beginPath();
      ctx.moveTo(spts[0][0], spts[0][1]);
      for (let i = 1; i < spts.length; i++) ctx.lineTo(spts[i][0], spts[i][1]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle mid-route commodity tag at macro/regional zoom
      if (this.zoom < 10) {
        const mid = spts[spts.length >> 1];
        if (mid[0] > 40 && mid[0] < W - 40 && mid[1] > 50 && mid[1] < H - 50) {
          ctx.font = "600 9.5px Inter, system-ui, sans-serif";
          ctx.fillStyle = "rgba(8, 12, 20, 0.78)";
          ctx.fillText(lbl, mid[0] + 5, mid[1] - 4);
          ctx.fillStyle = col;
          ctx.fillText(lbl, mid[0] + 4, mid[1] - 5);
        }
      }
    }
    ctx.restore();
  }

  drawNadirLandscapeTiles(ctx, W, H) {
    const ls = this.landscapeSheet;
    if (!ls) return;
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const hm = this.hydeMeta;
    const hRows = hm ? (hm.rows || 135) : 135;
    const hCols = hm ? (hm.cols || 360) : 360;
    let sliceOff = 0;
    if (hm && hm.years && this.hydeClear) {
      let tiH = 0;
      for (let i = 0; i < hm.years.length; i++) if (hm.years[i] <= yr) tiH = i;
      sliceOff = tiH * hRows * hCols;
    }

    // Unrotated continuous world-aligned tile grid (zero rotated postcards, zero seam gaps!)
    // Tile size in grid cells adapts cleanly to zoom so tiles stay crisp ~48-96 px on screen
    const stepG = this.zoom >= 120 ? 0.125 : (this.zoom >= 45 ? 0.25 : 0.5);
    const [gxMin, gyMin] = this.screenToGrid(0, 0);
    const [gxMax, gyMax] = this.screenToGrid(W, H);
    const c0 = Math.max(0, Math.floor(Math.min(gxMin, gxMax) / stepG) - 1);
    const c1 = Math.min(Math.ceil(this.cols / stepG), Math.ceil(Math.max(gxMin, gxMax) / stepG) + 1);
    const r0 = Math.max(0, Math.floor(Math.min(gyMin, gyMax) / stepG) - 1);
    const r1 = Math.min(Math.ceil(this.rows / stepG), Math.ceil(Math.max(gyMin, gyMax) / stepG) + 1);
    if ((c1 - c0) * (r1 - r0) > 1200) return;

    const tw = ls.width / 4, th = ls.height / 4;
    const g = this.world.grid;
    const alpha = Math.min(0.62, Math.max(0.18, (this.zoom - 14) / 45.0));

    ctx.save();
    ctx.globalAlpha = alpha;
    for (let r = r0; r < r1; r++) {
      const gyA = r * stepG, gyB = (r + 1) * stepG;
      const gRow = Math.min(this.rows - 1, Math.max(0, Math.floor(gyA)));
      const lat = g.lat0 + (gyA / (this.rows - 1)) * (g.lat1 - g.lat0);
      const hr = Math.min(hRows - 1, Math.max(0, Math.floor((gyA / this.rows) * hRows)));
      for (let c = c0; c < c1; c++) {
        const gxA = c * stepG, gxB = (c + 1) * stepG;
        const gCol = Math.min(this.cols - 1, Math.max(0, Math.floor(gxA)));
        const bCode = this.terrain[gRow * this.cols + gCol];
        if (bCode <= 2) continue; // Skip ocean / coastal sea / major river
        const lon = g.lon0 + (gxA / (this.cols - 1)) * (g.lon1 - g.lon0);
        const hc = Math.min(hCols - 1, Math.max(0, Math.floor((gxA / this.cols) * hCols)));
        const agVal = this.hydeClear ? this.hydeClear[sliceOff + hr * hCols + hc] : 0;
        const hHash = ((r * 73856093) ^ (c * 19349663)) & 3;

        // Ground-truth biome + HYDE cropland tile selection from 4x4 landscape_nadir.jpg!
        let tc = 2, tr = 3; // default temperate meadow
        if (bCode === 3) { tc = (agVal > 20 ? 3 : 2); tr = 1; } // Desert / Oasis
        else if (bCode === 4) { tc = 0; tr = 3; } // Steppe grassland
        else if (bCode === 8 || bCode === 9) { tc = 3; tr = 3; } // Alpine / Mountains
        else if (agVal >= 22) {
          // Cultivated agricultural landscape (varies by region & historical era!)
          if (lon >= 95 && lat < 42) { tc = (hHash === 0 ? 0 : 1); tr = 2; } // East/SE Asia rice paddies
          else if (lat < 36 && lon >= 24 && lon <= 60) { tc = 1; tr = 1; }   // Nile/Mesopotamian irrigated basins
          else if (yr >= 1930 && lat >= 34 && lon >= -15 && lon <= 50) { tc = 3; tr = 0; } // Modern 21st c. ag
          else if (lat < 43.5 && lon >= -10 && lon <= 32) { tc = (hHash % 2 === 0 ? 0 : 1); tr = (hHash % 2 === 0 ? 1 : 3); } // Med olive & vineyards
          else { tc = (hHash === 0 ? 1 : 0); tr = 0; } // European strip fields & stone-walled pastures
        } else if (bCode === 6 || bCode === 7) {
          tc = (lat < 24 ? 3 : 2); tr = (lat < 24 ? 2 : 0); // Jungle vs Temperate forest canopy
        } else {
          tc = (lat < 36 ? 2 : 2); tr = (lat < 36 ? 1 : 3); // Scrub vs Meadow
        }

        const [x0, y0] = this.gridToScreen(gxA, gyA);
        const [x1, y1] = this.gridToScreen(gxB, gyB);
        const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
        const sw = Math.abs(x1 - x0) + 0.6, sh = Math.abs(y1 - y0) + 0.6;
        if (sx + sw < 0 || sx > W || sy + sh < 0 || sy > H || sw < 4 || sh < 4) continue;
        ctx.drawImage(ls, tc * tw, tr * th, tw, th, sx, sy, sw, sh);
      }
    }
    ctx.restore();
  }

  drawCityLandmarkSprites(ctx, W, H) {
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const eurS = this.citiesEurSheet;
    const gloS = this.citiesGlobalSheet;
    // Smooth fade-out above 75x zoom as true-scale OSM street plans take over
    const fade = this.zoom <= 75 ? 1.0 : Math.max(0.0, 1.0 - (this.zoom - 75) / 55.0);
    if (fade <= 0.04) return;

    const placed = [];
    const baseSz = Math.max(28, Math.min(62, 22 + Math.log1p(this.zoom) * 10.0));
    ctx.save();
    ctx.globalAlpha = 0.96 * fade;

    for (let i = 0; i < this.world.nodes.length; i++) {
      const nd = this.world.nodes[i];
      if (this.isSynth[nd.id]) continue;
      if (nd.fy != null && yr < nd.fy) continue;
      if (nd.ty != null && yr > nd.ty) continue;
      const pid = this.orgNodePol[nd.id];
      const isSteppeNode = nd.macro === "Steppe";
      const urb = this.getCityUrbanK(nd.id, yr);
      // Show icons for major capitals/cities & Steppe ordo hubs without cluttering small villages
      if (urb < 18 && !isSteppeNode && pid <= 0) continue;
      if (this.zoom < 12 && urb < 30 && !isSteppeNode) continue;

      const [sx, sy] = this.gridToScreen(nd.gx, nd.gy);
      if (!Number.isFinite(sx) || sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;

      // Collision check so landmark sprites never overlap!
      const sz = baseSz * (urb >= 120 ? 1.18 : (isSteppeNode ? 1.05 : 0.90));
      let hit = false;
      for (let k = 0; k < placed.length; k++) {
        if (Math.hypot(sx - placed[k][0], sy - placed[k][1]) < (sz + placed[k][2]) * 0.44) { hit = true; break; }
      }
      if (hit) continue;
      placed.push([sx, sy, sz]);

      // Soft ground contact shadow so upright city/steppe landmarks sit naturally on the satellite terrain
      ctx.fillStyle = "rgba(6, 10, 14, 0.34)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + sz * 0.14, sz * 0.36, sz * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      const lat = nd.lat, lon = nd.lon;
      const isSteppe = isSteppeNode || (lat >= 43 && lon >= 44 && lon <= 118 && urb < 80);
      const isEastAsia = lon >= 100 && lat >= 18;
      const isSouthAsia = lon >= 65 && lon < 100 && lat < 35;
      const isMena = lat < 37.5 && lon >= 24 && lon <= 64 && yr >= 630;

      if ((isSteppe || isEastAsia || isSouthAsia || isMena) && gloS) {
        const tc = isSteppe ? 3 : (isEastAsia ? 1 : (isSouthAsia ? 2 : 0));
        // Row 0 = Monumental/Royal Khan Ger, Row 1 = Fort/Ordo Camp, Row 2 = Housing/Corral, Row 3 = Port/Yam Post
        const tr = (urb >= 80 || nd.id % 5 === 0) ? 0 : (nd.port ? 3 : ((nd.id % 3 === 0) ? 1 : 2));
        const cw = gloS.width / 4, ch = gloS.height / 4;
        ctx.drawImage(gloS, tc * cw, tr * ch, cw, ch, sx - sz * 0.5, sy - sz * 0.62, sz, sz);
      } else if (eurS) {
        // 5 Eras (cols 0..4): Antiquity -> Medieval -> Early Modern -> Industrial -> 21st Century!
        const tc = yr < 500 ? 0 : (yr < 1500 ? 1 : (yr < 1830 ? 2 : (yr < 1945 ? 3 : 4)));
        const tr = urb >= 90 ? 0 : (nd.id % 4 === 0 ? 1 : (nd.id % 3 === 0 ? 3 : 2));
        const cw = eurS.width / 5, ch = eurS.height / 4;
        ctx.drawImage(eurS, tc * cw, tr * ch, cw, ch, sx - sz * 0.5, sy - sz * 0.62, sz, sz);
      }
    }
    ctx.restore();
  }

  drawTimeEvolvingHinterland(ctx, W, H) {
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const g = this.world.grid;
    const degPerCol = (g.lon1 - g.lon0) / (g.cols - 1);
    const degPerRow = (g.lat1 - g.lat0) / (g.rows - 1); // negative
    const kmToDegLat = 1.0 / 111.0;

    // Interpolate current era urban radius (km) smoothly across 100 -> 1000 -> 1550 -> 1880 -> 2020
    const eraYrs = [100, 1000, 1550, 1880, 2020];
    const interpRadius = (eras) => {
      if (yr <= eraYrs[0]) return eras["100"].r_km * (yr < -500 ? 0.65 : 0.92);
      if (yr >= eraYrs[eraYrs.length - 1]) return eras["2020"].r_km;
      for (let i = 0; i < eraYrs.length - 1; i++) {
        if (yr >= eraYrs[i] && yr <= eraYrs[i + 1]) {
          const f = (yr - eraYrs[i]) / (eraYrs[i + 1] - eraYrs[i]);
          return eras[String(eraYrs[i])].r_km * (1 - f) + eras[String(eraYrs[i + 1])].r_km * f;
        }
      }
      return 2.0;
    };

    const isModern = yr >= 1930;
    const isIndustrial = yr >= 1830 && yr < 1930;
    const isEarlyMod = yr >= 1500 && yr < 1830;
    const isAncient = yr < 500;

    // Era-calibrated building & field palettes (swap 1-for-1 with Gemini pixel-art sprite sheets later!)
    const urbanBlockCol = isModern
      ? "rgba(148, 163, 184, 0.72)"   // 21st c. concrete/glass metropolitan blocks
      : (isIndustrial ? "rgba(138, 104, 88, 0.72)" // 19th c. soot-brick
        : (isEarlyMod ? "rgba(168, 118, 86, 0.70)" // Renaissance brick/plaster
          : (isAncient ? "rgba(196, 126, 84, 0.72)" // Classical terracotta
            : "rgba(136, 120, 104, 0.72)")));       // Medieval slate/timber

    const agPalette = {
      strip_field:     ["rgba(146,158,86,0.44)", "rgba(176,162,92,0.42)", "rgba(116,138,76,0.44)", "rgba(160,144,88,0.42)"],
      olive_terrace:   ["rgba(162,152,96,0.42)", "rgba(132,142,84,0.42)", "rgba(182,160,104,0.40)", "rgba(148,136,86,0.42)"],
      irrigated_basin: ["rgba(112,146,82,0.45)", "rgba(154,158,92,0.42)", "rgba(96,136,78,0.45)", "rgba(168,154,102,0.40)"],
      rice_paddy:      ["rgba(92,154,96,0.46)",  "rgba(116,164,98,0.44)", "rgba(78,138,94,0.46)", "rgba(134,168,104,0.42)"],
      pasture:         ["rgba(104,136,74,0.38)", "rgba(118,144,80,0.38)", "rgba(94,126,68,0.38)", "rgba(128,148,84,0.38)"],
    };

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const key of Object.keys(this.urbanHinterland)) {
      const uh = this.urbanHinterland[key];
      const [sxC, syC] = this.gridToScreen(uh.gx, uh.gy);
      if (!Number.isFinite(sxC) || sxC < -900 || sxC > W + 900 || syC < -900 || syC > H + 900) continue;

      const cosLat = Math.max(0.25, Math.cos((uh.lat * Math.PI) / 180));
      const kmToGx = (kmToDegLat / cosLat) / degPerCol;
      const kmToGy = -kmToDegLat / degPerRow; // degPerRow is negative -> positive screen Y per south km
      const toScrKm = (xKm, yKm) => this.gridToScreen(uh.gx + xKm * kmToGx, uh.gy + yKm * kmToGy);

      const [sx1, sy1] = toScrKm(1.0, 0.0);
      const pxPerKm = Math.hypot(sx1 - sxC, sy1 - syC);
      if (pxPerKm < 1.6) continue;

      const rCur = interpRadius(uh.eras);
      const agScale = yr < -500 ? 0.55 : (yr < 500 ? 0.78 : (yr < 1500 ? 0.90 : 1.0));

      // 1. Coherent Road-Aligned Agricultural Field Patchwork (or Urban Sprawl Blocks once absorbed by rCur!)
      for (let i = 0; i < uh.fields.length; i++) {
        const [cx, cy, wf, hf, ang, kind, tone, distC] = uh.fields[i];
        if (distC > 15.5 * agScale) continue;
        const [fx, fy] = toScrKm(cx, cy);
        if (fx < -80 || fx > W + 80 || fy < -80 || fy > H + 80) continue;
        const absorbed = distC <= rCur;
        const pw = Math.max(2.0, wf * pxPerKm);
        const ph = Math.max(1.5, hf * pxPerKm);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(ang);
        if (absorbed) {
          // Dynamically evolved urban district block replacing former farmland!
          ctx.fillStyle = urbanBlockCol;
          ctx.fillRect(-pw * 0.45, -ph * 0.45, pw * 0.90, ph * 0.90);
          ctx.strokeStyle = isModern ? "rgba(226, 232, 240, 0.45)" : "rgba(38, 28, 20, 0.45)";
          ctx.lineWidth = Math.max(0.6, Math.min(1.6, pxPerKm * 0.08));
          ctx.strokeRect(-pw * 0.45, -ph * 0.45, pw * 0.90, ph * 0.90);
        } else {
          const ls = this.landscapeSheet;
          if (ls && pw >= 6) {
            // Stamp real 4x4 Gemini pixel-art agricultural tile (automatically upgrades to modern center-pivot ag >= 1925!)
            let tc = 0, tr = 0;
            if (isModern && kind !== "rice_paddy") { tc = 3; tr = 0; }
            else if (kind === "pasture") { tc = 1; tr = 0; }
            else if (kind === "olive_terrace") { tc = (tone % 2 === 0) ? 0 : 2; tr = (tone % 2 === 0) ? 1 : 3; }
            else if (kind === "irrigated_basin") { tc = 1; tr = 1; }
            else if (kind === "rice_paddy") { tc = (tone % 2 === 0) ? 0 : 1; tr = 2; }
            else { tc = 0; tr = 0; } // Medieval/Early Modern strip fields
            const tw = ls.width / 4, th = ls.height / 4;
            ctx.globalAlpha = 0.88;
            ctx.drawImage(ls, tc * tw, tr * th, tw, th, -pw * 0.52, -ph * 0.52, pw * 1.04, ph * 1.04);
            ctx.globalAlpha = 1.0;
          } else {
            const pal = agPalette[kind] || agPalette.strip_field;
            ctx.fillStyle = pal[tone % pal.length];
            ctx.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);
          }
          // Subtle hedgerow / irrigation channel parcel boundary
          ctx.strokeStyle = kind === "irrigated_basin" ? "rgba(42, 92, 128, 0.38)" : "rgba(36, 54, 28, 0.34)";
          ctx.lineWidth = Math.max(0.5, Math.min(1.4, pxPerKm * 0.06));
          ctx.strokeRect(-pw * 0.5, -ph * 0.5, pw, ph);
        }
        ctx.restore();
      }

      // 2. Era-Evolving Concentric Ring-Roads / City Walls (walls in Antiquity/Medieval -> ring highways in Modern!)
      for (const rg of uh.rings) {
        if (yr < rg.min_yr || rg.r_km > rCur * 1.12) continue;
        ctx.beginPath();
        for (let k = 0; k < rg.pts.length; k++) {
          const [rx, ry] = toScrKm(rg.pts[k][0], rg.pts[k][1]);
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.lineWidth = Math.max(1.1, Math.min(3.8, pxPerKm * (isModern ? 0.22 : 0.16)));
        ctx.strokeStyle = isModern ? "rgba(226, 232, 240, 0.72)" : (yr <= 1650 && rg.r_km <= rCur ? "rgba(186, 174, 150, 0.78)" : "rgba(214, 194, 152, 0.65)");
        ctx.stroke();
      }

      // 3. Stitched Arterial Approaches (connect urban core seamlessly out to regional roads + rail >= 1840!)
      for (const art of uh.arterials) {
        ctx.beginPath();
        for (let k = 0; k < art.pts.length; k++) {
          const [ax, ay] = toScrKm(art.pts[k][0], art.pts[k][1]);
          if (k === 0) ctx.moveTo(ax, ay);
          else ctx.lineTo(ax, ay);
        }
        const lwA = Math.max(1.2, Math.min(4.2, pxPerKm * 0.20));
        ctx.lineWidth = lwA + 1.2;
        ctx.strokeStyle = "rgba(18, 16, 14, 0.55)";
        ctx.stroke();
        ctx.lineWidth = lwA;
        ctx.strokeStyle = isModern ? "rgba(226, 232, 240, 0.85)" : "rgba(232, 212, 168, 0.82)";
        ctx.stroke();
        // Industrial & Modern Railway Spur entering city core (>= 1840 CE)
        if (yr >= 1840 && art.is_rail) {
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = Math.max(1.0, lwA * 0.55);
          ctx.strokeStyle = "rgba(30, 41, 59, 0.92)";
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 4. Roadside Hamlets & Ribbon Villages (cluster outside walls, coalesce into suburbs in 1880-2020!)
      for (let i = 0; i < uh.hamlets.length; i++) {
        const [hx, hy, nBldg, fyHam, distH] = uh.hamlets[i];
        if (yr < fyHam) continue;
        const [sxH, syH] = toScrKm(hx, hy);
        if (sxH < -40 || sxH > W + 40 || syH < -40 || syH > H + 40) continue;
        const isSuburb = distH <= rCur * 1.15;
        const ls = this.landscapeSheet;
        if (ls && !isSuburb && pxPerKm >= 6) {
          // Stamp pixel-art thatched peasant farmstead cluster (tile [1, 3])!
          const tw = ls.width / 4, th = ls.height / 4;
          const hs = Math.max(10, Math.min(48, pxPerKm * 1.15));
          ctx.save();
          ctx.beginPath(); ctx.arc(sxH, syH, hs * 0.48, 0, Math.PI * 2); ctx.clip();
          ctx.globalAlpha = 0.92;
          ctx.drawImage(ls, 1 * tw, 3 * th, tw, th, sxH - hs * 0.5, syH - hs * 0.5, hs, hs);
          ctx.restore();
          continue;
        }
        const bSz = Math.max(1.5, Math.min(5.0, pxPerKm * (isSuburb ? 0.26 : 0.18)));
        ctx.fillStyle = isSuburb ? urbanBlockCol : (isAncient ? "rgba(188, 126, 86, 0.82)" : "rgba(156, 134, 108, 0.82)");
        for (let b = 0; b < Math.min(8, nBldg); b++) {
          const ba = (b / Math.max(1, nBldg)) * Math.PI * 2 + i;
          const br = (b === 0 ? 0 : (0.55 + (b % 3) * 0.45)) * bSz * 1.3;
          ctx.fillRect(sxH + Math.cos(ba) * br - bSz * 0.5, syH + Math.sin(ba) * br - bSz * 0.5, bSz, bSz);
        }
      }
    }
    ctx.restore();
  }

  // True-coordinate top-down NW-lit pixel-art architectural monuments (Colosseum, Circus Maximus, Pantheon,
  // Roman Forum, Baths of Caracalla, St. Peter's, Castel Sant'Angelo, Hagia Sophia, Parthenon, Great Pyramids...)
  // 100% Real OpenStreetMap z=14 Architectural Blocks, Streets, Stone Bridges, Rivers & Parks for 17 Flagship World Cities
  // Rendered onto a crisp step=2 pixel-art offscreen buffer (the sweet spot between illustrated architecture & tactile pixel art!)
  drawRealCityPlans(ctx, W, H) {
    const idx = this.cityPlanIndex;
    if (!idx || !idx.cities) return;
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const z = this.zoom;
    const [vgx0, vgy0] = this.screenToGrid(0, 0);
    const [vgx1, vgy1] = this.screenToGrid(W, H);
    const minGx = Math.min(vgx0, vgx1) - 0.5, maxGx = Math.max(vgx0, vgx1) + 0.5;
    const minGy = Math.min(vgy0, vgy1) - 0.5, maxGy = Math.max(vgy0, vgy1) + 0.5;

    // Crisp 2x2 pixel-art offscreen canvas so architectural polygons match our tactile fractal pixel aesthetic 1:1!
    const step = (this.dragging || this.playing) ? 3 : 2;
    const pw = Math.ceil(W / step), ph = Math.ceil(H / step);
    if (!this._cityPixCanvas || this._cityPixCanvas.width !== pw || this._cityPixCanvas.height !== ph) {
      this._cityPixCanvas = document.createElement("canvas");
      this._cityPixCanvas.width = pw;
      this._cityPixCanvas.height = ph;
      this._cityPixCtx = this._cityPixCanvas.getContext("2d");
    }
    const pctx = this._cityPixCtx;
    pctx.clearRect(0, 0, pw, ph);
    pctx.save();
    pctx.scale(1 / step, 1 / step);
    pctx.lineCap = "round";
    pctx.lineJoin = "round";

    const lwScale = Math.max(0.65, Math.min(2.8, Math.log1p(z / 80) * 0.78));
    let drewAny = false;

    for (const [ckey, meta] of Object.entries(idx.cities)) {
      if (meta.gx1 < minGx || meta.gx0 > maxGx || meta.gy1 < minGy || meta.gy0 > maxGy) continue;
      const plan = this.cityPlans.get(ckey);
      if (!plan) {
        if (!this.cityPlanLoading.has(ckey)) {
          this.cityPlanLoading.add(ckey);
          this.fetchRetry(`data/city_plans/${encodeURIComponent(ckey)}.json?v=2`, 2)
            .then((r) => r && r.ok ? r.json() : null)
            .then((obj) => {
              if (obj) { this.cityPlans.set(ckey, obj); this.staticFrameKey = null; this.render(); }
            }).catch(() => {});
        }
        continue;
      }
      drewAny = true;

      // Find matching city node for authentic historical popK & regional architectural vernacular
      let popK = 120, style = "mediterranean";
      for (let ni = 0; ni < this.world.nodes.length; ni++) {
        const nd = this.world.nodes[ni];
        const nmL = nd.name.toLowerCase();
        if (nmL === ckey || (idx.aliases && idx.aliases[nmL] === ckey)) {
          popK = this.getCityUrbanK(nd.id, yr);
          style = this.getCityStyle(nd);
          break;
        }
      }
      const cgx = plan.cgx ?? ((meta.gx0 + meta.gx1) * 0.5);
      const cgy = plan.cgy ?? ((meta.gy0 + meta.gy1) * 0.5);
      // Historical active radius in grid cells (e.g. Rome 100 CE 950k -> 0.135 covers full Aurelian core; 630 CE 35k -> 0.048 inner abitato!)
      const activeRadG = yr >= 1900 ? 0.50 : Math.max(0.036, Math.min(0.24, Math.pow(Math.max(8, popK), 0.35) * 0.0125));
      const inEra = (pt) => Math.hypot(pt[0] - cgx, pt[1] - cgy) <= activeRadG * 1.15;

      // 1. Real parks, hills & villa gardens (Villa Borghese, Palatine Hill, Tuileries, Hyde Park)
      if (plan.parks && plan.parks.length && z >= 110) {
        pctx.fillStyle = "rgba(74, 112, 54, 0.72)";
        pctx.strokeStyle = "rgba(44, 68, 34, 0.45)";
        pctx.lineWidth = 1.2;
        for (const poly of plan.parks) {
          if (poly.length < 3) continue;
          pctx.beginPath();
          const [x0, y0] = this.gridToScreen(poly[0][0], poly[0][1]);
          pctx.moveTo(x0, y0);
          for (let i = 1; i < poly.length; i++) {
            const [xi, yi] = this.gridToScreen(poly[i][0], poly[i][1]);
            pctx.lineTo(xi, yi);
          }
          pctx.closePath();
          pctx.fill();
          pctx.stroke();
        }
      }

      // 2. Real OpenStreetMap Streets — soft sunlit travertine streets carving naturally through our two-tone pixel palazzi!
      //    (ZERO dark-brown vector building blobs on top! Unified 100% with the pixel-art palazzo fabric!)
      if (plan.streets && plan.streets.length) {
        const isMod = yr >= 1910;
        // Pass A: subtle warm-earth curb casing (never heavy black outlines!)
        pctx.strokeStyle = "rgba(58, 44, 30, 0.34)";
        for (const [tier, pts] of plan.streets) {
          if (tier === 4 && yr < 1945) continue;
          if (tier === 1 && z < 260) continue;
          if (tier === 2 && z < 110) continue;
          if (tier < 3 && !inEra(pts[0])) continue;
          pctx.lineWidth = (tier >= 3 ? 3.8 : (tier === 2 ? 2.4 : 1.4)) * lwScale;
          pctx.beginPath();
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          pctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            pctx.lineTo(xi, yi);
          }
          pctx.stroke();
        }
        // Pass B: sunlit travertine / cobblestone / asphalt surface
        for (const [tier, pts] of plan.streets) {
          if (tier === 4 && yr < 1945) continue;
          if (tier === 1 && z < 260) continue;
          if (tier === 2 && z < 110) continue;
          if (tier < 3 && !inEra(pts[0])) continue;
          pctx.lineWidth = (tier >= 3 ? 2.5 : (tier === 2 ? 1.5 : 0.85)) * lwScale;
          pctx.strokeStyle = tier === 4
            ? "rgba(196, 204, 214, 0.86)"
            : (isMod
              ? (tier >= 3 ? "rgba(218, 214, 198, 0.88)" : (tier === 2 ? "rgba(202, 198, 182, 0.76)" : "rgba(184, 180, 166, 0.56)"))
              : (tier >= 3 ? "rgba(235, 224, 190, 0.90)" : (tier === 2 ? "rgba(218, 206, 172, 0.76)" : "rgba(198, 186, 154, 0.56)")));
          pctx.beginPath();
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          pctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            pctx.lineTo(xi, yi);
          }
          pctx.stroke();
        }
      }

      // 4. Real High-Resolution River Channels & Islands with Sunlit Stone Embankments (Tiber Island, Grand Canal, Seine, Thames!)
      if (plan.water && plan.water.length) {
        for (const [gtype, pts] of plan.water) {
          if (pts.length < 2) continue;
          pctx.beginPath();
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          pctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            pctx.lineTo(xi, yi);
          }
          if (gtype === 3) {
            pctx.closePath();
            // Stone embankment rim + deep cerulean water
            pctx.strokeStyle = "#d4c6a2";
            pctx.lineWidth = Math.max(2.2, 2.2 * lwScale);
            pctx.stroke();
            pctx.fillStyle = "#2b678f";
            pctx.fill();
            pctx.strokeStyle = "rgba(88, 152, 192, 0.45)";
            pctx.lineWidth = 1.0;
            pctx.stroke();
          } else {
            pctx.strokeStyle = "#d4c6a2";
            pctx.lineWidth = Math.max(3.4, 3.8 * lwScale);
            pctx.stroke();
            pctx.strokeStyle = "#2b678f";
            pctx.lineWidth = Math.max(2.0, 2.6 * lwScale);
            pctx.stroke();
          }
        }
      }

      // 5. Real Stone Bridges drawn cleanly OVER the river!
      if (plan.bridges && plan.bridges.length && z >= 120) {
        pctx.strokeStyle = "rgba(48, 36, 24, 0.72)";
        pctx.lineWidth = Math.max(3.6, 3.4 * lwScale);
        for (const pts of plan.bridges) {
          if (pts.length < 2) continue;
          pctx.beginPath();
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          pctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            pctx.lineTo(xi, yi);
          }
          pctx.stroke();
        }
        pctx.strokeStyle = "#eadec0";
        pctx.lineWidth = Math.max(2.2, 2.1 * lwScale);
        for (const pts of plan.bridges) {
          if (pts.length < 2) continue;
          pctx.beginPath();
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          pctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            pctx.lineTo(xi, yi);
          }
          pctx.stroke();
        }
      }
    }
    pctx.restore();

    if (drewAny) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this._cityPixCanvas, 0, 0, W, H);
      ctx.restore();
    }
    // Crisp monument labels drawn at full resolution on top (shapes live in city_hf / WebGL pixel-art heightfields!)
    if (z >= 320) {
      this.drawGreatMonuments(ctx, W, H, false);
    }
  }

  // Real ground-truth OSM historic street layout anchored directly onto the fractal pixel-art fabric (ZERO city plate!)
  drawRealHistoricStreets(ctx, W, H) {
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const g = this.world.grid;
    const degPerCol = Math.abs((g.lon1 - g.lon0) / (g.cols - 1));
    const degPerRow = Math.abs((g.lat1 - g.lat0) / (g.rows - 1));
    const cityRad = { rome: 0.0042, roma: 0.0042, paris: 0.0040, lutetia: 0.0040, constantinople: 0.0060, istanbul: 0.0060 };
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const nd of this.world.nodes) {
      if (nd.fy != null && yr < nd.fy) continue;
      if (nd.ty != null && yr > nd.ty) continue;
      const key = nd.name.toLowerCase();
      const osm = this.osmOldTowns[key];
      if (!osm || !osm.streets || !osm.streets.length) continue;
      const [sxC, syC] = this.gridToScreen(nd.gx, nd.gy);
      if (!Number.isFinite(sxC) || sxC < -900 || sxC > W + 900 || syC < -900 || syC > H + 900) continue;
      const rad = cityRad[key] || 0.0055;
      const dGx = (rad * 1.4) / degPerCol;
      const dGy = rad / degPerRow;
      const [sxEdge, syEdge] = this.gridToScreen(nd.gx + dGx, nd.gy + dGy);
      const pxRad = Math.hypot(sxEdge - sxC, syEdge - syC);
      if (pxRad < 40) continue;
      const toScr = (nx, ny) => this.gridToScreen(nd.gx + nx * dGx, nd.gy - ny * dGy);
      const lwScale = Math.min(1.6, Math.max(0.45, pxRad / 260));
      for (const st of osm.streets) {
        const pts = st.p;
        if (!pts || pts.length < 2) continue;
        ctx.strokeStyle = yr >= 1880
          ? (st.t >= 3 ? "rgba(186, 192, 198, 0.78)" : "rgba(154, 160, 168, 0.56)")
          : (st.t >= 3 ? "rgba(218, 206, 174, 0.78)" : "rgba(186, 174, 146, 0.54)");
        ctx.lineWidth = (st.t >= 3 ? 3.2 : (st.t === 2 ? 1.9 : 1.1)) * lwScale;
        const [x0, y0] = toScr(pts[0][0], pts[0][1]);
        ctx.beginPath(); ctx.moveTo(x0, y0);
        for (let i = 1; i < pts.length; i++) { const [xi, yi] = toScr(pts[i][0], pts[i][1]); ctx.lineTo(xi, yi); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  getPrehistParams(yr) {
    if (yr >= -3000) return [0.0, 0.0];
    // Ice Age sea-level / ice-sheet curve: peaks at 1.0 during Last Glacial Maximum (-22,000 BCE), melts -15,000 -> -7,500 BCE
    let ice = 0.0;
    if (yr <= -22000) ice = 0.58 + 0.42 * Math.max(0, 1.0 - (-22000 - yr) / 48000);
    else if (yr < -7500) ice = Math.max(0.0, (-7500 - yr) / 14500);
    // African Humid Period (Green Sahara + Mega-Lake Chad): -11,500 -> -3,200 BCE, peaks around -8,000 BCE
    let sah = 0.0;
    if (yr >= -11500 && yr <= -3200) {
      sah = yr <= -8000 ? (yr + 11500) / 3500 : (-3200 - yr) / 4800;
    }
    return [Math.max(0, Math.min(1, ice)), Math.max(0, Math.min(1, sah))];
  }

  drawPrehistoryWaves(ctx, W, H) {
    const yr = this.getCurrentYear();
    if (yr >= -3000) return;
    const [ice, sah] = this.getPrehistParams(yr);
    const g = this.world.grid;
    const ll2s = (lat, lon) => this.gridToScreen(
      (lon - g.lon0) / (g.lon1 - g.lon0) * (this.cols - 1),
      (lat - g.lat0) / (g.lat1 - g.lat0) * (this.rows - 1)
    );

    ctx.save();
    // 1. Legacy prehistory_network edges disabled when unified Bayesian dendritic waves are loaded (zero duplicate lines!)
    if (this.prehistNet && this.prehistNet.edges && !this.bayesMig) {
      for (const ed of this.prehistNet.edges) {
        if (yr < ed.y0 - 2000 || yr > ed.y1 + 6000) continue;
        const pts = ed.pts;
        if (!pts || pts.length < 2) continue;
        const active = yr >= ed.y0 && yr <= ed.y1;
        const prog = Math.max(0.18, Math.min(1.0, (yr - ed.y0) / Math.max(800, ed.y1 - ed.y0)));
        const maxK = Math.max(1, Math.min(pts.length - 1, Math.ceil(prog * (pts.length - 1))));
        const spts = [];
        for (let k = 0; k <= maxK; k++) spts.push(this.gridToScreen(pts[k][0], pts[k][1]));

        const tracePath = () => {
          ctx.beginPath();
          ctx.moveTo(spts[0][0], spts[0][1]);
          for (let k = 1; k < spts.length; k++) {
            if (Math.hypot(spts[k][0] - spts[k - 1][0], spts[k][1] - spts[k - 1][1]) > W * 0.42) ctx.moveTo(spts[k][0], spts[k][1]);
            else ctx.lineTo(spts[k][0], spts[k][1]);
          }
        };

        // Soft Uncertainty Band / Corridor Envelope (wider for deep Pleistocene uncertainty, tighter for Holocene!)
        const uncW = (yr < -15000 ? 18 : 11) * Math.min(2.2, 0.7 + this.zoom * 0.25);
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.setLineDash([]);
        ctx.lineWidth = uncW;
        ctx.strokeStyle = ed.c + (active ? "26" : "14");
        tracePath(); ctx.stroke();

        // Crisp Core Branching Trajectory (solid for exchange/pump, dashed for migration/admixture)
        ctx.lineWidth = Math.max(1.8, Math.min(3.6, 1.5 + this.zoom * 0.35));
        ctx.strokeStyle = ed.c + (active ? "dd" : "66");
        ctx.setLineDash(ed.m === "exch" ? [3, 4] : (ed.m === "pump" ? [8, 3] : [6, 4]));
        tracePath(); ctx.stroke();
        ctx.setLineDash([]);

        // Frontier arrowhead on active waves
        if (active && spts.length >= 2) {
          const pA = spts[spts.length - 2], pB = spts[spts.length - 1];
          if (Number.isFinite(pB[0]) && pB[0] > 10 && pB[0] < W - 10 && pB[1] > 10 && pB[1] < H - 10) {
            const ang = Math.atan2(pB[1] - pA[1], pB[0] - pA[0]);
            ctx.fillStyle = ed.c;
            ctx.beginPath();
            ctx.moveTo(pB[0], pB[1]);
            ctx.lineTo(pB[0] - 9 * Math.cos(ang - 0.45), pB[1] - 9 * Math.sin(ang - 0.45));
            ctx.lineTo(pB[0] - 9 * Math.cos(ang + 0.45), pB[1] - 9 * Math.sin(ang + 0.45));
            ctx.closePath(); ctx.fill();
          }
        }
      }

      // 2. Paleo-Settlement, Cultural Cradle & Admixture Hubs (with uncertainty rings!)
      const placed = [];
      for (const h of (this.prehistNet.hubs || [])) {
        if (yr < h.y0 || yr > h.y1) continue;
        const [sx, sy] = this.gridToScreen(h.gx, h.gy);
        if (!Number.isFinite(sx) || sx < 24 || sx > W - 24 || sy < 24 || sy > H - 24) continue;
        const r = Math.min(18, (h.k === "admix" || h.k === "cradle" ? 7 : 5) + this.zoom * 1.1);
        // Translucent distribution uncertainty halo around cultural hub
        ctx.fillStyle = h.c + "28";
        ctx.beginPath(); ctx.arc(sx, sy, r * 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = h.c + "cc";
        ctx.lineWidth = h.k === "admix" ? 2.0 : 1.4;
        if (h.k === "admix") ctx.setLineDash([3, 2]);
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = h.c;
        ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, Math.PI * 2); ctx.fill();

        if (this.opts.labels) {
          if (placed.some(([px, py]) => Math.abs(px - sx) < 138 && Math.abs(py - sy) < 26)) continue;
          placed.push([sx, sy]);
          const fSz = Math.round(Math.max(9.5, Math.min(13.5, 9.5 + Math.log2(Math.max(1, this.zoom)) * 1.1)));
          ctx.font = `700 ${fSz}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.lineWidth = 3.0; ctx.strokeStyle = "rgba(6, 10, 16, 0.90)";
          ctx.strokeText(h.n, sx, sy - r - 5);
          ctx.fillStyle = h.c;
          ctx.fillText(h.n, sx, sy - r - 5);
          if (this.zoom >= 2.2) {
            ctx.font = `600 ${Math.max(8, fSz - 2)}px Inter, system-ui, sans-serif`;
            ctx.lineWidth = 2.4;
            ctx.strokeText(h.d, sx, sy + r + 10);
            ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
            ctx.fillText(h.d, sx, sy + r + 10);
          }
        }
      }
      ctx.textAlign = "left";
    }

    // 3. Paleogeographic Ice Age / Green Sahara Labels
    if (this.opts.labels) {
      const paleos = [
        ["SUNDALAND (-120m Shelf)", 1.0, 108.0, ice > 0.35],
        ["SAHUL (Aus + New Guinea)", -11.0, 135.0, ice > 0.35],
        ["DOGGERLAND", 54.5, 3.0, ice > 0.35],
        ["BERINGIA LAND BRIDGE", 64.5, -172.0, ice > 0.35],
        ["LAURENTIDE ICE SHEET", 58.0, -95.0, ice > 0.45],
        ["FENNOSCANDIAN ICE SHEET", 63.0, 20.0, ice > 0.45],
        ["GREEN SAHARA (African Humid Period)", 22.0, 12.0, sah > 0.35],
      ];
      ctx.font = "700 10.5px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const [nm, la, lo, show] of paleos) {
        if (!show) continue;
        const [sx, sy] = ll2s(la, lo);
        if (!Number.isFinite(sx) || sx < 40 || sx > W - 40 || sy < 30 || sy > H - 30) continue;
        ctx.lineWidth = 3.0; ctx.strokeStyle = "rgba(6, 10, 16, 0.88)";
        ctx.strokeText(nm, sx, sy);
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText(nm, sx, sy);
      }
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  cleanPolityName(raw) {
    let s = (raw || "").replace(/^\(|\)$/g, "").trim();
    if (!s) return "";
    const exact = {
      "Federated Republic of Germany": "Germany",
      "French Fifth Republic": "France",
      "Third Hellenic Republic": "Greece",
      "Commonwealth of Nations": "United Kingdom",
      "Union of Soviet Socialist Republics": "USSR",
      "People's Republic of China": "China",
      "Democratic People's Republic of Algeria": "Algeria",
      "Kingdom of Spain": "Spain",
      "Republic of Italy": "Italy",
      "Republic of Poland": "Poland",
      "Republic of Turkey": "Turkey",
      "Russian Federation": "Russia",
      "East Franks nominally subject to Carolingian Empire": "East Francia",
      "Second Republic of Austria": "Austria",
      "Swiss Confederation": "Switzerland",
      "Arab Republic of Egypt": "Egypt",
      "Islamic Republic of Iran": "Iran",
      "Syrian Arab Republic": "Syria",
      "State of Israel": "Israel",
      "United States of America": "United States",
    };
    if (exact[s]) return exact[s];
    s = s.replace(/^(Federated |People's |Democratic |Socialist |Islamic |Arab |Second |Third |Fourth |Fifth )+/i, "")
         .replace(/^(Republic of |Kingdom of |State of )/i, "")
         .trim();
    return s || raw;
  }

  getLineageColor(pid, name, lon = 15, lat = 42) {
    const nm = (name || "").toLowerCase();
    const yr = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
    // Continuous zero-jump institutional lineages (no sudden snap on Cliopatria renames!):
    // 1. Continuous Fertile Crescent Gold [224,174,86] + Aegean Blue [96,158,218] exact RGB synthesis:
    //    - Hellenistic (Seleucid/Ptolemaic/Pergamon/Lydia): 50% Gold + 50% Blue = [160, 166, 152] (+ parallel Gold strand)
    if (/(seleuc|ptolem|greco-bactr|antigon|pergamon|pontus|lydia|phrygia)/.test(nm)) {
      return [160, 166, 152];
    }
    // 1b. Roman Republic / Roman Empire -> Eastern Roman Empire -> Byzantine Empire (gradual Greco-Roman drift 330->650 CE!)
    if (/(^roman |eastern roman|western roman|byzant)/.test(nm)) {
      const hellenT = yr <= 330 ? 0.0 : Math.min(1.0, (yr - 330) / 320.0);
      return [
        Math.round(96 + 44 * hellenT),
        Math.round(158 - 24 * hellenT),
        Math.round(218 - 8 * hellenT),
      ];
    }
    // 2. Frankish -> Carolingian -> Kingdom/Republic of France
    if (/(frank|meroving|caroling|france|french)/.test(nm)) return [94, 156, 214];
    // 3. Kievan Rus' -> Muscovy -> Tsardom of Russia -> Russian Empire -> USSR -> Russia
    if (/(kievan rus|muscov|tsardom of russia|russian |ussr|soviet)/.test(nm)) return [166, 122, 202];
    // 4. Turkic Steppe -> Islamification (Seljuk/Ghaznavid) -> Ottoman Imperial Core -> Republic of Turkey (ZERO abrupt flip!)
    if (/(seljuk|ghaznav|karakhan|khwarazm|rum\b)/.test(nm)) {
      // Smooth Islamification blend from Steppe Bronze [202,138,80] -> Islamo-Turkic Bronze-Emerald [118,168,124]
      const islT = Math.max(0.0, Math.min(1.0, (yr - 930) / 180.0));
      return [
        Math.round(202 - 84 * islT),
        Math.round(138 + 30 * islT),
        Math.round(80 + 44 * islT),
      ];
    }
    if (/(ottoman|turkey|turkish republic)/.test(nm)) {
      // Continuous Anatolian-Ottoman -> Republican Turkey lineage (gentle imperial teal-bronze -> modern civic teal-slate 1923->1965)
      const repT = yr <= 1923 ? 0.0 : Math.min(1.0, (yr - 1923) / 45.0);
      return [
        Math.round(92 + 12 * repT),
        Math.round(174 - 8 * repT),
        Math.round(142 + 18 * repT),
      ];
    }

    let base = [110, 162, 208]; // Default Mediterranean / Western steel-blue
    if (/(sumer|akkad|babylon|assyr|elam|hittit|persia|achaemen|parth|sasan|iran|safav|qajar|phoenic|carthag|punic|numid|mauretan|egypt|pharaoh|kush|uruk|mitanni|median|israel|judah|canaan|urartu|aramean|sabaean|himyar|hadhramaut|gutian|amorite|kassite|hurrian|hyksos|philist|moab|edom|ammon|palmyra|nabatae|dilmun|magan)/.test(nm)) {
      base = [224, 174, 86]; // Fertile Crescent / Afro-Asiatic / Phoenician-Punic / Ancient Near East warm gold
    } else if (yr < 330 && /(greek|hellen|macedon|athen|sparta|peloponnes|achaean|minoan|mycenae|etrusc|epirus|syracuse|massalia)/.test(nm)) {
      base = [141, 164, 172]; // 35% Fertile Crescent Gold + 65% Aegean Blue synthesis (+ parallel Gold strand!)
    } else if (/(caliph|umayyad|abbasid|fatimid|ayyubid|mamluk|ottoman|cordoba|almohad|almoravid|ghaznav|seljuk|safavid|arab|syria|algeria|morocco|tunisia|libya|saudi|yemen|oman|iraq|jordan|palestin|aghlab|idris|tulun|rustamid)/.test(nm)) {
      base = [62, 182, 148]; // Islamic / MENA emerald-teal
    } else if (/(novgorod|bulgar|serb|ukrain|belarus|greek|hellen|macedon|athen|sparta|achaean|georgia|armenia|romania)/.test(nm)) {
      base = [168, 122, 204]; // Byzantine / Orthodox / Eastern Slavic plum-violet
    } else if (/(china|qin|han|tang|song|ming|qing|zhou|shang|jin|sui|yuan|korea|joseon|goryeo|japan|tokugawa|meiji|viet|dai viet)/.test(nm)) {
      base = [218, 98, 84]; // Sinosphere cinnabar-vermilion
    } else if (/(maurya|gupta|chola|delhi|mughal|maratha|vijayanag|india|pala|rashtrakuta|pratihara|khmer|srivijaya|majapahit|siam|thai|burma|myanmar|indones)/.test(nm)) {
      base = [228, 152, 68]; // Indic / SE Asia saffron-ochre
    } else if (/(xiongnu|scyth|hun\b|hunnic|gokturk|turkic|mongol|khazar|kipchak|cuman|golden horde|timur|chagatai|rouran|avar|hephthal|saka|steppe)/.test(nm)) {
      base = [202, 138, 80]; // Steppe burnished bronze
    } else if (/(spain|castil|aragon|portug|england|britain|united kingdom|commonwealth|germany|prussia|austria|holy roman|italy|venice|genoa|lombard|norman|norse|viking|swed|norway|denmark|netherland|dutch|belg|swiss|poland|hungar|czech|ireland|scot|usa|united states|canada|australia|new zealand)/.test(nm)) {
      base = [94, 156, 214]; // Western / Mediterranean / Latin-Germanic Aegean blue
    } else if (lon < -30) {
      base = [118, 180, 114]; // Americas jade-green
    } else if (lat < 15 && lon > -20 && lon < 55) {
      base = [194, 142, 88]; // Sub-Saharan warm terracotta-ochre
    }
    const h = ((pid * 2654435761) >>> 0) % 100 / 100.0 - 0.5;
    const mul = 1.0 + h * 0.22;
    return [
      Math.max(40, Math.min(242, Math.round(base[0] * mul))),
      Math.max(40, Math.min(242, Math.round(base[1] * mul))),
      Math.max(40, Math.min(242, Math.round(base[2] * mul))),
    ];
  }

  // Returns [r, g, b, strength] for a collinear braided dual-influence strand grounded in historical & aDNA continuity:
  // - Roman Gaul: subtle Celtic/Gallic sage substrate under Roman blue (stronger in N. Gaul)
  // - Visigoths/Ostrogoths/Lombards/Franks: enduring Roman-Mediterranean blue primary + Germanic migration amber-gold elite braid
  //   (stronger in N. Gaul/Lombardy; S. Gaul/Aquitaine stays overwhelmingly Roman, percolating north as they fuse!)
  // - Post-Reconquista Spain/Portugal: enduring Andalusian/Islamic emerald-teal strand (strongest in Andalusia/South, fading over centuries)
  getBraidSubstrate(name, yr, lon = 10, lat = 42) {
    const nm = (name || "").toLowerCase();
    // 0. Classical Greece, Hellenistic Kingdoms & Early Rome inheriting Fertile Crescent / Phoenician writing, astronomy & urbanism
    if (yr >= -900 && yr <= 150 && /(greek|athen|sparta|macedon|seleuc|ptolem|pergamon|roman republic|etrusc)/.test(nm)) {
      return [224, 174, 86, yr < -200 ? 0.68 : 0.44]; // Enduring Fertile Crescent / Phoenician gold band
    }
    // 1. Roman Gaul (-50 -> 450 CE): enduring Celtic/Gallic substrate beneath Roman blue (stronger north of Narbonensis)
    if (yr >= -50 && yr <= 460 && /(^roman |western roman)/.test(nm) && lon >= -5 && lon <= 8 && lat >= 44.5 && lat <= 51.5) {
      const gallicStr = lat >= 47.0 ? 0.56 : 0.34;
      return [122, 182, 136, gallicStr];
    }
    // 2. Germanic successor kingdoms over Roman-Mediterranean populations (Visigoths, Ostrogoths, Lombards, Vandals, Franks/Merovingians/Carolingians):
    //    Germanic migration amber-gold elite strand braided onto the enduring Roman-Mediterranean blue network!
    if (yr >= 400 && yr <= 950 && /(visigoth|ostrogoth|vandal|lombard|frank|meroving|aquitaine|burgund|caroling)/.test(nm)) {
      const fuseFade = yr <= 750 ? 1.0 : Math.max(0.22, 1.0 - (yr - 750) / 220.0);
      // Stronger Germanic elite strand in N. Gaul/Rhineland/Lombardy; S. Gaul (Aquitaine) & Iberia stay heavily Roman!
      const latFactor = /aquitaine/.test(nm) ? 0.35 : (lat >= 46.5 ? 0.78 : 0.48);
      return [238, 166, 66, Math.min(0.85, latFactor * fuseFade)]; // Matches Germanic migration wave amber-gold!
    }
    // 3. Post-Reconquista Spain, Castile, Aragon & Portugal (1085 -> 1780 CE):
    //    Enduring Islamic/Andalusian emerald-teal influence (Mudéjar, irrigation, lexicon) — strongest in Southern Spain/Andalusia!
    if (yr >= 1085 && yr <= 1780 && /(castil|aragon|spain|portug|leon|navarr)/.test(nm)) {
      const timeFade = yr <= 1492 ? 0.82 : Math.max(0.20, 0.82 - (yr - 1492) / 360.0);
      const southWeight = lat < 39.5 ? 1.0 : (lat < 41.2 ? 0.62 : 0.36);
      return [62, 184, 150, Math.min(0.82, timeFade * southWeight)];
    }
    // 4. Seljuk / Ottoman synthesis over Byzantine/Roman imperial civil substrate + late-imperial multi-ethnic fragmentation!
    if (yr >= 1070 && yr <= 1922 && /(seljuk|ottoman)/.test(nm)) {
      // Late Ottoman (1800-1922): as Constantinople loses dominance, distal provinces show diverging multi-ethnic braids!
      if (yr >= 1800) {
        if (lat >= 40.5 && lon <= 26.5) return [168, 122, 204, 0.78]; // Balkan Orthodox/Slavic-Greek divergence
        if (lat < 35.5) return [62, 186, 148, 0.72];                 // Arab/Levantine divergence
      }
      // Early-to-Peak Ottoman (1299-1800): incoming Islamo-Turkic/nomad culture fused with enduring Byzantine imperial bureaucracy & population
      return [138, 134, 210, yr < 1600 ? 0.72 : 0.48];
    }
    // 4b. Late Austro-Hungarian multi-ethnic centrifugal braiding (1815-1918 CE)
    if (yr >= 1815 && yr <= 1918 && /(austria|habsburg|austro)/.test(nm)) {
      if (lon >= 17.0) return [188, 136, 198, 0.64]; // Hungarian / Slavic / Balkan multi-ethnic strands
    }
    // 4c. Circum-Mediterranean Enduring Roman Strain across Southern & Eastern Mediterranean (North Africa, Egypt, Levant, Anatolia):
    //     Every long-occupied former Roman province carries an enduring Roman-Mediterranean blue foundation alongside its successor band!
    if (yr >= 400 && yr <= 1920) {
      const inRomanNAfrica = lon >= -10.0 && lon <= 35.5 && lat >= 29.0 && lat <= 37.5;
      const inRomanLevantAnatolia = lon >= 26.0 && lon <= 42.0 && lat >= 30.0 && lat <= 42.0;
      const isRomanSelf = /(^roman |western roman|eastern roman|byzant)/.test(nm);
      if (!isRomanSelf && (inRomanNAfrica || inRomanLevantAnatolia)) {
        const romStr = yr <= 1100 ? 0.68 : (yr <= 1550 ? 0.48 : 0.30);
        return [112, 168, 226, romStr];
      }
    }
    // 4d. Umayyad / Fatimid / Ayyubid / Mamluk Mediterranean rule over Greco-Roman / Byzantine coastal networks
    if (yr >= 635 && yr <= 1680 && /(umayyad|fatimid|cordoba|ayyubid|mamluk|aghlab|hafsid|idris|vandal|ziri|almohad|almoravid)/.test(nm)) {
      return [112, 168, 226, 0.64];
    }
    // 5. Varangian / Kievan Rus' over East Slavic forest-steppe substrate (860-1150 CE)
    if (yr >= 860 && yr <= 1150 && /(kievan rus|novgorod)/.test(nm)) {
      return [120, 196, 168, 0.68];
    }
    // 6. Norman England / Danelaw over Anglo-Saxon substrate (865-1220 CE)
    if (yr >= 865 && yr <= 1220 && /(norman|danelaw|angevin|england)/.test(nm)) {
      return [196, 178, 122, 0.65];
    }
    // 7. Punic/Carthaginian & Roman North Africa over enduring Amazigh/Berber substrate (Green Sahara northern dispersal!)
    if (yr >= -850 && yr <= 650 && /(carthag|phoenic|roman|numid|mauretan)/.test(nm) && lon >= -10 && lon <= 18 && lat >= 30 && lat <= 37.5) {
      return [214, 168, 96, 0.62]; // Enduring Amazigh/North African ochre braided with Punic/Roman coastal network
    }
    // 8. Multi-Cultural China Civilisation-State & Distinct Sinosphere Peers (NOT a monolith!):
    //    Even under unified dynasties (Han, Tang, Song, Ming, Qing, PRC), China carries distinct regional cultural/linguistic bands
    //    (Northern Steppe/Huaxia, Jiangnan Wu-Yue, Chu/Bashu Sichuan, Lingnan Min-Yue, Hexi/Silk Road) while Korea & Japan carry distinct peer bands!
    if ((yr >= 1271 && yr <= 1368 && /yuan/.test(nm)) || (yr >= 1644 && yr <= 1850 && /qing/.test(nm))) {
      return [222, 110, 92, 0.70];
    }
    if (lon >= 124.5 && lon <= 130.5 && lat >= 33.5 && lat <= 42.5 && yr >= -300) {
      return [102, 198, 218, 0.66]; // Korea (Goryeo/Joseon celadon-azure distinct Sinosphere peer band)
    }
    if (lon >= 129.5 && lon <= 146.0 && lat >= 30.0 && lat <= 45.5 && yr >= -200) {
      return [166, 142, 232, 0.66]; // Japan (Yamato/Heian/Edo sakura-indigo distinct Sinosphere peer band)
    }
    if (lon >= 98.0 && lon <= 124.5 && lat >= 19.5 && lat <= 43.0 && yr >= -1200) {
      if (lat < 27.2 && lon >= 105.0) {
        return [64, 196, 212, 0.62]; // Lingnan / Canton / Fujian (Min-Yue & Kra-Dai maritime band)
      } else if (lat >= 27.2 && lat < 34.0 && lon >= 114.5) {
        return [74, 198, 172, 0.56]; // Jiangnan / Lower Yangtze (Wu-Yue scholarly-maritime jade band)
      } else if (lat >= 26.5 && lat < 34.5 && lon >= 99.0 && lon < 114.5) {
        return [238, 176, 82, 0.54]; // Middle Yangtze Chu & Bashu / Sichuan Basin warm amber band
      } else if (lon < 105.0 && lat >= 34.0) {
        return [218, 152, 192, 0.58]; // Hexi Corridor / Silk Road / Tibetan-Sogdian frontier band
      } else if (lat >= 34.5 && yr >= 280) {
        return [226, 178, 96, 0.54]; // North China Plain + Xianbei/Steppe/Khitan/Jurchen frontier admixture
      }
    }
    // 8b. Austronesian / Melanesian / Polynesian Parallel Ancestry Strands (Mainland East Asian + Austronesian + Papuan!)
    if (/(srivijaya|majapahit|mataram|sunda|brunei|philippin|malay|indones)/.test(nm) || (lon >= 95 && lon <= 135 && lat >= -11 && lat <= 23 && yr >= -1500)) {
      return [218, 98, 84, 0.42]; // Mainland East Asian / Taiwanese heritage paired with maritime Austronesian
    }
    if (/(tonga|samoa|tahiti|hawai|maori|fiji|polynes|melanes|lapita|papua|new guinea|solomon|vanuatu)/.test(nm) || (lon >= 135 && lat <= 5 && lat >= -48)) {
      return [132, 204, 22, lon < 168 ? 0.72 : 0.46]; // Papuan/Sahul green strand (stronger in Melanesia, ~25% in Polynesia!)
    }
    // 8c. Pre-Islamic Iranic World (Western Iranic gold + Eastern Iranic / Steppe bronze parallel synthesis)
    if (yr >= -900 && yr <= 900 && /(parth|kushan|saka|scyth|sarmat|sogd|bactr|hephthal|khwarazm|alan|gandhar|indo-scyth|indo-parth)/.test(nm)) {
      return [224, 174, 86, 0.72]; // Enduring Iranic/Persianate gold fused with Eastern Iranic / Steppe bronze
    }
    // 8d. Indian Subcontinent & Pakistan North-to-South Ancestry Concentration Gradient (Zagros/Iranic + Steppe NW -> AASI South!)
    if (lon >= 61.0 && lon <= 89.0 && lat >= 7.0 && lat <= 36.0 && yr >= -2500) {
      if (lon <= 75.5 && lat >= 24.5) {
        // Pakistan / Balochistan / Indus / Gandhara: Zagros-Iranic + Harappan + Steppe/Indo-Iranic multi-layered frontier
        return [224, 174, 86, 0.66];
      } else if (lat <= 20.5) {
        // Deccan & South India: strong AASI (Southern Coastal dispersal) + Dravidian-Zagros gradient
        return [82, 184, 212, 0.62];
      } else if (lon >= 83.0 && lat >= 19.0 && lat <= 27.0) {
        // Eastern India / Bengal / Chota Nagpur: Austroasiatic (Munda) + Indic gradient
        return [45, 212, 191, 0.50];
      }
    }
    // 9. UNIVERSAL GEOGRAPHIC-CIVILIZATIONAL SUBSTRATE FALLBACK (100% independent of Cliopatria polity names!):
    //    Whenever ANY external ruling lineage governs a region with a distinct enduring substrate
    //    (e.g., Caliphates in Iran/Central Asia -> Iranic Persianate gold; Delhi/Mughals/British in India -> Indic saffron;
    //    Mongols/Manchus in China -> Sinosphere; Colonial empires in Americas/Africa -> Indigenous substrates),
    //    automatically braid the local enduring substrate along the network!
    const ruleRgb = this.getLineageColor(0, name, lon, lat);
    let subRgb = null, subStr = 0.64;
    if (lon >= 45.0 && lon <= 73.0 && lat >= 25.0 && lat <= 44.0) {
      subRgb = [224, 174, 86]; subStr = 0.70; // Enduring Iranic / Persianate substrate (Iran, Khorasan, Transoxiana)
    } else if (lon >= 68.0 && lon <= 92.0 && lat >= 8.0 && lat <= 34.0) {
      subRgb = [228, 152, 68]; subStr = 0.68; // Enduring Indic substrate (South Asia)
    } else if (lon >= 100.0 && lon <= 125.0 && lat >= 20.0 && lat <= 42.0) {
      subRgb = [218, 98, 84]; subStr = 0.68;  // Enduring Sinosphere substrate (China)
    } else if (lon >= -10.0 && lon <= 18.0 && lat >= 30.0 && lat <= 37.5) {
      subRgb = [214, 168, 96]; subStr = 0.58; // Enduring Amazigh / North African substrate
    } else if (lon < -30.0 && yr >= 1500 && yr <= 1920) {
      subRgb = [118, 180, 114]; subStr = 0.56;// Enduring Indigenous Americas substrate
    } else if (lat < 15.0 && lon >= -18.0 && lon <= 52.0 && yr >= 1800 && yr <= 1975) {
      subRgb = [194, 142, 88]; subStr = 0.60; // Enduring Sub-Saharan African substrate
    }
    if (subRgb) {
      const diff = Math.abs(ruleRgb[0] - subRgb[0]) + Math.abs(ruleRgb[1] - subRgb[1]) + Math.abs(ruleRgb[2] - subRgb[2]);
      if (diff >= 90) return [subRgb[0], subRgb[1], subRgb[2], subStr];
    }
    return null;
  }

  drawShiftingCenters(ctx, W, H) {
    if (this.visualStyle !== "centers" || this.mode === "plague" || !this.opts.polities || this.zoom >= 13.0) return;
    const yr = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
    const g = this.world.grid;
    const ll2s = (lat, lon) => this.gridToScreen(
      (lon - g.lon0) / (g.lon1 - g.lon0) * (this.cols - 1),
      (lat - g.lat0) / (g.lat1 - g.lat0) * (this.rows - 1)
    );
    const zoomFade = this.zoom <= 8.0 ? 1.0 : Math.max(0.0, 1.0 - (this.zoom - 8.0) / 5.0);
    if (zoomFade <= 0.02) return;
    const phase = (performance.now() * 0.00045) % 1.0;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // A. LOCAL CONTESTED FRONTIER PIPS ONLY (ZERO long-range straight orange spiderweb lines across seas/continents!)
    //    Marks only genuine short overland border crossings between rival civilizational lineages with a subtle ember pip.
    const polPix = this.curPolGrid;
    if (polPix && this.world && this.world.edges && this.world.nodes && this.zoom >= 2.2) {
      const nodes = this.world.nodes;
      const edges = this.world.edges;
      const pulseF = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
      const getNodePid = (n) => {
        const gx = Math.max(0, Math.min(this.cols - 1, Math.round(n.gx)));
        const gy = Math.max(0, Math.min(this.rows - 1, Math.round(n.gy)));
        return polPix[gy * this.cols + gx];
      };
      const sparks = [];
      for (let i = 0; i < edges.length && sparks.length < 18; i++) {
        const e = edges[i];
        // Skip sea/maritime edges (e[3] === 'sea' or e[4] === 1) and long-range links (> 4.5 deg)!
        if (e[3] === "sea" || e[4] === 1) continue;
        const nu = nodes[e[0]], nv = nodes[e[1]];
        if (!nu || !nv) continue;
        if (Math.hypot(nu.lon - nv.lon, nu.lat - nv.lat) > 4.2) continue;
        const pu = getNodePid(nu), pv = getNodePid(nv);
        if (pu <= 0 || pv <= 0 || pu >= 9000 || pv >= 9000 || pu === pv) continue;
        const linU = this.getLineageColor(pu, this.world.polities[pu]?.name || "", nu.lon, nu.lat);
        const linV = this.getLineageColor(pv, this.world.polities[pv]?.name || "", nv.lon, nv.lat);
        const colorDiff = Math.abs(linU[0] - linV[0]) + Math.abs(linU[1] - linV[1]) + Math.abs(linU[2] - linV[2]);
        if (colorDiff < 95) continue; // Only genuine rival-lineage frontiers
        const [x0, y0] = this.gridToScreen(nu.gx, nu.gy);
        const [x1, y1] = this.gridToScreen(nv.gx, nv.gy);
        if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
        const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
        if (mx < 16 || mx > W - 16 || my < 16 || my > H - 16) continue;
        if (sparks.some(([sx, sy]) => Math.hypot(sx - mx, sy - my) < 28)) continue;
        sparks.push([mx, my]);
      }
      for (let i = 0; i < sparks.length; i++) {
        const [mx, my] = sparks[i];
        ctx.fillStyle = `rgba(249, 115, 22, ${((0.26 + 0.18 * pulseF) * zoomFade).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(mx, my, 3.0 + pulseF * 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 215, 170, ${(0.76 * zoomFade).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(mx, my, 1.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // B. SHIFTING HEGEMONIC CENTERS OF POWER — LIGHTING UP THE CENTRAL NODES OF THE EXISTING NETWORK
    //    No extra floating arrows or colliding ✦ text labels: purely luminous metabolic cores right on the hub cities!
    const centers = [
      ["Uruk & Babylon",  32.5,  44.4, -3600, -3000,  -550,  -300, [244,188, 92]],
      ["Memphis & Thebes",29.8,  31.2, -3100, -2600,  -525,  -200, [244,188, 92]],
      ["Knossos",         35.3,  25.1, -2100, -1800, -1400, -1150, [245,172, 82]],
      ["Tyre & Carthage", 36.8,  10.2,  -950,  -700,  -200,  -146, [ 72,186,232]],
      ["Athens",          38.0,  23.7,  -600,  -480,  -320,  -146, [104,174,236]],
      ["Alexandria",      31.2,  29.9,  -330,  -280,   150,   640, [118,186,238]],
      ["Rome",            41.9,  12.5,  -300,  -150,   330,   476, [112,172,242]],
      ["Constantinople",  41.0,  29.0,   330,   400,  1204,  1453, [186,136,226]],
      ["Damascus",        33.5,  36.3,   650,   661,   750,   820, [ 68,212,172]],
      ["Baghdad",         33.3,  44.4,   750,   762,  1220,  1258, [ 72,220,176]],
      ["Merv & Nishapur", 37.6,  62.2,   800,   840,  1180,  1221, [224,186,102]],
      ["Córdoba",         37.9,  -4.8,   756,   820,  1031,  1236, [ 68,212,172]],
      ["Cairo (Mamluk)",  30.0,  31.2,   969,  1000,  1517,  1798, [ 72,220,176]],
      ["Isfahan",         32.6,  51.7,  1501,  1598,  1722,  1790, [228,184, 96]],
      ["Angkor",          13.4, 103.9,   802,   900,  1350,  1431, [232,162, 82]],
      ["Venice",          45.4,  12.3,  1080,  1204,  1570,  1750, [112,176,236]],
      ["Istanbul",        41.0,  29.0,  1453,  1520,  1780,  1922, [ 68,204,166]],
      ["Paris",           48.9,   2.3,  1180,  1640,  1914,  2020, [112,176,236]],
      ["London",          51.5,  -0.1,  1588,  1760,  1945,  2020, [112,176,236]],
      ["Vienna",          48.2,  16.4,  1526,  1683,  1914,  1945, [112,176,236]],
      ["Berlin",          52.5,  13.4,  1815,  1871,  1945,  2020, [112,176,236]],
      ["Moscow",          55.7,  37.6,  1480,  1650,  1991,  2020, [186,136,226]],
      ["Chang'an",        34.3, 108.9, -1100,  -220,   907,  1000, [238,116, 98]],
      ["Beijing",         39.9, 116.4,  1271,  1420,  1850,  2020, [238,116, 98]],
      ["Delhi",           28.6,  77.2,  1206,  1556,  1750,  2020, [242,164, 78]],
      ["Samarkand",       39.7,  66.9,  -300,   650,  1450,  1600, [218,154, 92]],
      ["New York",        40.7, -74.0,  1825,  1900,  2020,  2030, [112,176,236]],
      ["Tokyo",           35.7, 139.7,  1603,  1880,  2020,  2030, [238,116, 98]],
      // African Civilizational Shifting Centers (Nile-Horn, Sahel/Mali, West African Forest, Swahili/Indian Ocean & Great Zimbabwe)
      ["Meroë & Kush",    16.9,  33.7,  -900,  -550,   250,   380, [224,174, 86]],
      ["Aksum & Ethiopia",14.1,  38.7,    50,   250,  1600,  1950, [218,162, 82]],
      ["Timbuktu & Mali", 16.8,  -3.0,   750,  1235,  1591,  1750, [228,166, 78]],
      ["Benin & Ife",      6.3,   5.6,   900,  1200,  1750,  1897, [214,148, 86]],
      ["Kilwa & Swahili", -8.9,  39.5,   950,  1150,  1505,  1750, [ 68,196,164]],
      ["Great Zimbabwe", -20.3,  30.9,  1050,  1220,  1450,  1550, [216,158, 88]],
    ];
    const pulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
    for (const [, lat, lon, y0, yp0, yp1, y1, rgb] of centers) {
      if (yr < y0 || yr > y1) continue;
      let w = 1.0;
      if (yr < yp0) w = Math.max(0.15, (yr - y0) / Math.max(1, yp0 - y0));
      else if (yr > yp1) w = Math.max(0.15, (y1 - yr) / Math.max(1, y1 - yp1));
      const [sx, sy] = ll2s(lat, lon);
      if (!Number.isFinite(sx) || sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      const baseR = Math.max(7, Math.min(22, (8.5 + w * 9.5) * Math.min(1.3, 0.70 + this.zoom * 0.13)));
      const rHalo = baseR * (1.10 + 0.14 * pulse);
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, rHalo * 1.65);
      grad.addColorStop(0.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.38 * w * zoomFade).toFixed(3)})`);
      grad.addColorStop(0.48, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.14 * w * zoomFade).toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.0)`);
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(sx, sy, rHalo * 1.65, 0, Math.PI * 2); ctx.fill();

      ctx.lineWidth = 1.35;
      ctx.strokeStyle = `rgba(${Math.min(255, rgb[0] + 65)},${Math.min(255, rgb[1] + 65)},${Math.min(255, rgb[2] + 65)},${(0.68 * w * zoomFade).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(3.0, baseR * 0.32 + pulse * 1.1), 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = `rgba(255, 250, 232, ${(0.90 * w * zoomFade).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawHinterlandAndNomadClusters(ctx, W, H) {
    if (this.mode === "plague" || !this.opts.polities || this.zoom >= 15.0) return;
    const yr = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
    if (yr < -8800 || yr > 1780) return;
    const g = this.world.grid;
    const ll2s = (lat, lon) => this.gridToScreen(
      (lon - g.lon0) / (g.lon1 - g.lon0) * (this.cols - 1),
      (lat - g.lat0) / (g.lat1 - g.lat0) * (this.rows - 1)
    );
    const zoomFade = this.zoom <= 9.5 ? 1.0 : Math.max(0.0, 1.0 - (this.zoom - 9.5) / 5.5);
    if (zoomFade <= 0.02) return;
    const phase = (performance.now() * 0.00028) % 1.0;
    const polPix = this.curPolGrid;
    const isStateOccupied = (lat, lon) => {
      if (!polPix) return false;
      const gx = Math.round(((lon - g.lon0) / (g.lon1 - g.lon0)) * (this.cols - 1));
      const gy = Math.round(((lat - g.lat0) / (g.lat1 - g.lat0)) * (this.rows - 1));
      if (gx < 0 || gx >= this.cols || gy < 0 || gy >= this.rows) return false;
      const pid = polPix[gy * this.cols + gx];
      return pid > 0 && pid < 9000;
    };

    ctx.save();
    // 0. Enduring Inter-Regional Pre-Imperial & Afro-Eurasian Trade Corridors
    //    (Amber Road, Rhône-Rhine, Dnieper-Black Sea, Trans-Saharan Gold/Salt, Nile-Red Sea-Ethiopia & Indian Ocean Monsoon!)
    if (yr >= -2500 && yr <= 1780) {
      const protoRoutes = [
        [-1600,  450, [[55.5,10.2],[52.5,13.4],[48.1,16.9],[45.6,13.8]]],                         // Amber Road
        [ -750,   50, [[43.3, 5.4],[45.8, 4.8],[48.6, 7.7],[50.9, 6.9]]],                         // Rhône-Rhine
        [ -650,  550, [[51.5,30.5],[48.5,32.0],[46.7,31.9]]],                                     // Dnieper-Black Sea
        [-2200, 1750, [[30.0,31.2],[24.1,32.9],[16.9,33.7],[14.1,38.7],[15.3,39.7]]],             // Nile -> Kush -> Aksum/Red Sea
        [ -400, 1750, [[31.3,-4.3],[22.7,-5.0],[16.8,-3.0],[16.3, 0.0],[13.5,13.0],[26.0,14.0]]], // Trans-Saharan (Sijilmasa -> Timbuktu -> Gao -> Chad -> Fezzan)
        [  100, 1750, [[15.3,39.7],[12.8,45.0],[ 2.0,45.3],[-4.0,39.7],[-8.9,39.5],[-20.1,34.8]]],// Red Sea -> Swahili Coast -> Sofala
        [  100, 1750, [[12.8,45.0],[23.6,58.5],[19.0,72.8],[11.2,75.8]]],                         // Arabian Sea -> Indian Ocean Monsoon -> Malabar
      ];
      ctx.lineWidth = 0.85;
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = `rgba(206, 184, 136, ${(0.28 * zoomFade).toFixed(3)})`;
      ctx.beginPath();
      for (const [ry0, ry1, rpts] of protoRoutes) {
        if (yr < ry0 || yr > ry1) continue;
        const p0 = ll2s(rpts[0][0], rpts[0][1]);
        if (!Number.isFinite(p0[0])) continue;
        ctx.moveTo(p0[0], p0[1]);
        for (let k = 1; k < rpts.length; k++) {
          const pk = ll2s(rpts[k][0], rpts[k][1]);
          if (Number.isFinite(pk[0]) && Math.hypot(pk[0] - p0[0], pk[1] - p0[1]) < W * 0.55) ctx.lineTo(pk[0], pk[1]);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 1. ANCHORED GLOBAL HINTERLAND SETTLEMENT NETWORKS & AGRICULTURAL CLEARINGS (ZERO rigid sliding!)
    //    Covers Europe (Anatolian Neolithic -> Yamnaya admixture -> Nordic/Germanic/Slavic/Celtic),
    //    Green Sahara -> North/East/South African dispersal + Bantu seeded settlements, and East Asian Neolithic hearths!
    const hinterlands = [
      // Deep Prehistory Seeded Populations from Out-of-Africa Southern Coastal & Inland Dispersals (-64,000 -> -2,200 BCE)
      ["S. Yemen & Arabian Coast Foragers", -64000, -9000, 13.5, 44.5, 16.5, 53.5, 1.8, 4.2,  8, 18, [92,186,224], 211, null, null],
      ["AASI South & Deccan India",         -56000, -2200, 10.5, 76.5, 22.5, 81.5, 3.8, 4.6, 10, 26, [82,184,212], 213, null, [-5400, -2600, "admixture", [226,180,88]]],
      ["Amur / NE Siberia -> Beringia",     -40000,-15000, 48.0,130.0, 62.5,164.0, 3.8, 7.5,  8, 18, [96,198,192], 219, ["beringia_amer", 0], null],
      ["Sahul & New Guinea Foragers",       -50000, -7000,-12.5,133.0, -5.5,144.0, 3.6, 5.5,  8, 18, [112,196,152],221, null, null],
      // South Asia, Pakistan & Pre-Islamic Iranic Substrates (Zagros -> Mehrgarh/Baloch/Indus -> Gandhara/Iranic)
      ["Mehrgarh / Baloch / Brahui",         -7000, -1500, 29.4, 66.8, 26.8, 63.5, 2.0, 3.6, 10, 22, [226,180,88], 223, null, [-5200, -2600, "admixture", [82,184,212]]],
      ["Indus / Harappan & Punjab-Sindh",    -3300, -1300, 27.3, 68.1, 31.2, 73.5, 2.4, 3.6, 12, 28, [224,168,84], 227, null, [-1900, -1200, "admixture", [251,113,133]]],
      ["Gandhara / Dardic / Pashtun",        -1800,   600, 34.2, 71.8, 33.5, 68.5, 1.8, 3.2, 10, 22, [216,154,96], 229, null, [-150, 450, "admixture", [202,138,80]]],
      ["Western Iranic (Media/Persis)",      -2200,  -550, 34.8, 48.5, 30.0, 52.8, 2.4, 4.0, 12, 24, [228,176,84], 233, null, [-1600, -900, "admixture", [251,113,133]]],
      ["Eastern Iranic (Sogdia/Bactria/Saka)",-1600,  750, 37.5, 67.0, 41.0, 65.5, 2.6, 5.2, 12, 26, [216,158,84], 239, null, [-200, 500, "elite_dominance", [202,138,80]]],
      // Anatolian Neolithic Farmer Persistence & Seamless Yamnaya Admixture -> Bronze Age / Germanic / Celtic Continuum!
      // Soft sage-olive Neolithic [132,184,88] + Crimson Yamnaya [244,63,94] -> Warm Amber-Ochre [196,144,84]
      // Note: Anatolian/Aegean & Balkan farmers coalesce into emerging Bronze Age states rather than lingering as neon halos!
      ["Anatolian / Aegean Neolithic", -6800, -1850, 38.0, 31.0, 40.5, 23.0, 1.8, 4.2, 10, 24, [132,184,88], 3,  null, null],
      ["Starčevo / Vinča Farmers",     -6200, -1650, 42.5, 23.5, 45.8, 19.5, 2.0, 4.0, 10, 24, [130,180,86], 5,  null, [-3200, -1650, "admixture", [244,63,94]]],
      ["LBK & Cardial Farmers",        -5600, -1500, 47.8, 15.5, 49.5,  5.5, 2.4, 6.0, 12, 26, [128,178,86], 7,  null, [-2900, -1500, "admixture", [244,63,94]]],
      // Direct Anatolian-Farmer + Yamnaya-Steppe Synthesis bridging seamlessly into Urnfield/Hallstatt & Jastorf Germanic (ZERO gap!)
      ["Corded Ware & Únětice Bronze", -2700,  -550, 51.8, 16.5, 52.8,  9.8, 2.2, 5.2, 12, 26, [196,144,84], 9,  null, null],
      // Green Sahara Pastoral Hubs & Full Radial Dispersal (North -> Maghreb/Amazigh, East -> Nile/Kush, South -> Sahel/Mali/Nok!)
      ["Green Sahara (Takarkori/Fezzan)",-8500,-3000, 24.8, 10.5, 26.5, 14.5, 2.8, 6.5, 10, 24, [156,192,126], 161, ["sahara_pump_nile", 0], null],
      ["Mega-Lake Chad & Wadi Howar",  -8000, -2400, 15.5, 15.5, 17.2, 24.5, 2.6, 6.5, 10, 22, [148,188,134], 163, ["sahara_pump_nile", 1], null],
      ["Proto-Amazigh & Garamantes",   -3400,   200, 32.5,  6.5, 34.8, -3.5, 2.4, 7.5, 12, 26, [208,170,104], 167, null, [-850, 100, "admixture", [96,158,218]]],
      ["Dhar Tichitt & Niger Delta",   -2200,  1050, 18.0, -9.5, 14.5, -4.0, 2.4, 5.5, 10, 24, [212,164, 96], 173, null, null],
      ["Nok & Forest Ironworkers",     -1500,  1050,  9.5,  8.0,  6.8,  5.5, 2.2, 4.5, 10, 22, [204,152, 92], 179, null, null],
      ["Kerma / Kush & Pre-Aksum",     -3200,   350, 19.5, 30.5, 14.5, 38.5, 2.4, 5.0, 10, 22, [214,172, 98], 181, null, null],
      // Bantu Expansion Seeded Settlements (-1500 BCE -> 1500 CE)
      ["Cameroon-Congo Bantu Hearth",  -1600,   600,  4.5, 11.5, -1.5, 16.5, 2.6, 4.8, 10, 22, [186,154,104], 191, ["bantu_east_south", 0], null],
      ["Great Lakes Urewe Ironworkers", -800,  1400,  0.5, 30.5, -3.5, 32.5, 2.6, 4.2, 10, 24, [192,158,102], 193, ["bantu_east_south", 1], null],
      ["Zambezi & Swahili Iron Age",     100,  1500,-12.0, 35.0,-20.0, 30.8, 3.2, 5.0, 10, 24, [196,162, 98], 197, null, [900, 1450, "admixture", [68,196,164]]],
      // China & East Asia CONTINUOUS In-Place Evolution (Paleo Yellow/Yangtze Foragers -> Millet/Wet-Rice Neolithic -> Yangshao/Hemudu -> Shang/Zhou!)
      [yr < -8000 ? "Paleo Yellow River Foragers" : (yr < -5500 ? "Peiligang / Cishan Millet" : "Yangshao / Longshan Hearth"),
        -46000, -1550, 34.8,109.5, 36.2,116.5, 2.2, 5.0,  8, 28, [110,188,218], 201, null, [-8500, -4500, "replacement", [218,132,92]]],
      [yr < -8000 ? "Paleo Yangtze Foragers" : (yr < -5500 ? "Shangshan / Kuahuqiao Rice" : "Hemudu / Liangzhu Yangtze"),
        -46000, -1100, 30.5,120.2, 30.2,113.5, 2.0, 4.6,  8, 24, [106,186,214], 203, null, [-8500, -4500, "replacement", [212,144,102]]],
      // Nordic Continuum: Battle-Axe/Corded Ware -> Nordic Bronze Age -> Vendel & Old Norse Petty Kingdoms -> Viking/Varangian Waves!
      ["Nordic Bronze Age",            -2100,  -550, 55.6, 11.2, 58.6, 14.5, 2.0, 4.0,  8, 18, [168,158,118], 11, null, null],
      ["Old Norse Petty Kingdoms",      -550,   920, 56.2, 10.6, 60.2, 16.5, 2.4, 5.4, 14, 28, [148,176,204], 17, ["viking_varangian", 0], null],
      ["West Norse Fjords",             -300,   920, 58.4,  6.5, 62.5,  8.5, 2.2, 3.6,  8, 18, [144,174,206], 19, ["viking_varangian", 1], null],
      // Germanic Continuum: Corded Ware/Únětice -> Jastorf -> Elbe-Germanic & Wielbark/Przeworsk (true Anatolian-Green + Yamnaya-Crimson amber-ochre blend!)
      ["Jastorf Germanic",              -650,   -50, 53.8, 10.4, 51.8, 11.2, 1.6, 3.4, 12, 22, [196,144,84], 23, null, null],
      ["Elbe-Germanic & Suebi",         -100,   380, 52.4, 10.4, 49.8, 11.0, 1.5, 3.4, 16, 26, [198,144,84], 37, ["germanic_volker", 0], [350, 430, "elite_dominance", [244,114,82]]],
      ["Wielbark / Przeworsk",           -80,   390, 53.2, 18.0, 50.2, 20.5, 1.6, 3.6, 15, 24, [202,140,84], 51, ["germanic_volker", 1], [360, 420, "elite_dominance", [244,114,82]]],
      // Balto-Slavic Continuum: Forest -> Zarubintsy/Kiev -> Prague-Korchak Early Slavs
      ["Balto-Slavic Forest",          -1600,  -250, 53.6, 25.8, 52.4, 27.4, 1.8, 4.2,  8, 14, [164,166,112], 67, null, null],
      ["Zarubintsy / Kiev Culture",     -250,   520, 52.2, 28.4, 50.8, 29.8, 1.8, 4.0, 12, 22, [156,170,122], 83, ["slavic_exp", 0], [370, 450, "admixture", [218,162,102]]],
      ["Prague-Korchak Slavs",           420,   865, 51.4, 24.5, 51.8, 18.5, 2.0, 5.0, 16, 26, [144,174,136], 97, ["slavic_exp", 1], [820, 882, "elite_dominance", [56,189,248]]],
      // Celtic Continuum: Urnfield/Hallstatt -> La Tène Oppida (slightly higher Anatolian Neolithic green + Yamnaya crimson -> warm olive-ochre!)
      ["Urnfield / Hallstatt",         -1300,  -450, 48.2, 10.6, 47.8,  7.6, 1.7, 3.8, 12, 20, [172,168,90], 113, ["celtic_latene", 0], null],
      ["La Tène Oppida",                -480,   -30, 48.0,  5.2, 48.6,  2.2, 1.9, 4.4, 15, 24, [168,172,94], 131, null, [-120, -30, "admixture", [112,172,242]]],
      ["Finno-Ugric Taiga",            -1800,  1100, 60.0, 34.0, 59.4, 40.5, 2.2, 6.5,  7, 13, [144,158,164], 149, null, null],
    ];

    for (const [nm, y0, y1, la0, lo0, la1, lo1, sLa, sLo, nMin, nMax, rgb, seed, feedSpec, inMix] of hinterlands) {
      if (yr < y0 || yr > y1) continue;
      const t = Math.max(0, Math.min(1, (yr - y0) / Math.max(1, y1 - y0)));
      const fade = Math.min(1.0, (yr - y0) / 140.0, (y1 - yr) / 140.0);
      const cLat = la0 + (la1 - la0) * 0.5;
      const cLon = lo0 + (lo1 - lo0) * 0.5;
      const nPockets = Math.round(nMin + (nMax - nMin) * Math.pow(t, 0.72));
      let coreRgb = rgb, ringRgb = rgb, mixFrac = 0.0, mech = null;
      if (inMix && yr >= inMix[0]) {
        mixFrac = Math.min(1.0, (yr - inMix[0]) / Math.max(1, inMix[1] - inMix[0]));
        mech = inMix[2];
        const inR = inMix[3];
        if (mech === "elite_dominance") {
          ringRgb = [
            Math.round(rgb[0] * (1 - mixFrac) + inR[0] * mixFrac),
            Math.round(rgb[1] * (1 - mixFrac) + inR[1] * mixFrac),
            Math.round(rgb[2] * (1 - mixFrac) + inR[2] * mixFrac),
          ];
        } else if (mech === "admixture") {
          const mf = mixFrac * 0.55;
          coreRgb = [Math.round(rgb[0] * (1 - mf) + inR[0] * mf), Math.round(rgb[1] * (1 - mf) + inR[1] * mf), Math.round(rgb[2] * (1 - mf) + inR[2] * mf)];
          ringRgb = coreRgb;
        } else {
          coreRgb = [Math.round(rgb[0] * (1 - mixFrac) + inR[0] * mixFrac), Math.round(rgb[1] * (1 - mixFrac) + inR[1] * mixFrac), Math.round(rgb[2] * (1 - mixFrac) + inR[2] * mixFrac)];
          ringRgb = coreRgb;
        }
      }
      const pts = [];
      const isEarlyNeolithic = y0 <= -5000 && yr > -3200;
      const activeStateNodes = [];
      if (isEarlyNeolithic && this.world && this.world.nodes && this.orgNodePol) {
        for (let ni = 0; ni < this.world.nodes.length; ni++) {
          const nd = this.world.nodes[ni];
          if (!nd || this.isSynth[nd.id] || !(this.orgNodePol[nd.id] > 0)) continue;
          if (nd.lat >= la0 - 8 && nd.lat <= la1 + 8 && nd.lon >= Math.min(lo0, lo1) - 10 && nd.lon <= Math.max(lo0, lo1) + 10) {
            activeStateNodes.push(nd);
          }
        }
      }
      const coalesceLinks = [];
      for (let k = 0; k < nPockets; k++) {
        // Permanently anchor village k to its own fixed spot along the expansion axis (k / nMax) -> ZERO sliding!
        const fracK = nMax > 1 ? (k / (nMax - 1)) : 0.0;
        const h1 = hash2(seed, k * 7 + 1, 521) - 0.5;
        const h2 = hash2(seed, k * 7 + 2, 547) - 0.5;
        const h3 = hash2(seed, k * 7 + 3, 577);
        const pLat = (la0 + (la1 - la0) * fracK) + h1 * sLa * 1.55;
        const pLon = (lo0 + (lo1 - lo0) * fracK) + h2 * sLo * 1.55;
        if (isStateOccupied(pLat, pLon)) continue;
        const [sx, sy] = ll2s(pLat, pLon);
        if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
        // Fade Neolithic farmer villages smoothly as nearby Bronze Age polities emerge & coalesce them into state nodes!
        let proxFade = 1.0;
        if (activeStateNodes.length) {
          let bestD = 999, bestNd = null;
          for (let si = 0; si < activeStateNodes.length; si++) {
            const sn = activeStateNodes[si];
            const d = Math.hypot((sn.lon - pLon) * 0.78, sn.lat - pLat);
            if (d < bestD) { bestD = d; bestNd = sn; }
          }
          if (bestNd && bestD < 6.8) {
            proxFade = Math.max(0.16, Math.min(1.0, (bestD - 1.2) / 5.6));
            const [nx, ny] = ll2s(bestNd.lat, bestNd.lon);
            if (Number.isFinite(nx) && Number.isFinite(ny)) coalesceLinks.push([sx, sy, nx, ny, 1.0 - proxFade]);
          }
        }
        pts.push([sx, sy, h3, proxFade]);
      }
      if (pts.length < 3) continue;

      // 1a. Restrained, organic cleared agricultural/pasture footprint (never flashy neon blobs!)
      const haloBase = isEarlyNeolithic ? 0.048 : 0.068;
      for (let i = 0; i < pts.length; i++) {
        const [sx, sy, sz, pFade] = pts[i];
        const clrR = Math.max(4.0, (4.8 + sz * 4.2 + t * 2.0) * Math.min(1.65, 0.62 + this.zoom * 0.13));
        ctx.fillStyle = `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},${(haloBase * fade * zoomFade * pFade).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, clrR, 0, Math.PI * 2); ctx.fill();
      }

      // 1a-ii. Subtle coalescence filaments drawing local Neolithic villages into emerging Bronze Age polity nodes!
      if (coalesceLinks.length) {
        ctx.save();
        ctx.lineWidth = Math.max(0.55, Math.min(1.0, 0.60 + this.zoom * 0.04));
        ctx.strokeStyle = `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},${(0.18 * fade * zoomFade).toFixed(3)})`;
        ctx.beginPath();
        for (let ci = 0; ci < coalesceLinks.length; ci++) {
          const [x0, y0, x1, y1] = coalesceLinks[ci];
          const mx = (x0 + x1) * 0.5 + ((ci & 1) ? 4 : -4);
          const my = (y0 + y1) * 0.5 + ((ci & 1) ? -3 : 3);
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(mx, my, x1, y1);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 1b. Connected Local Settlement Network (Prim MST + short local loops -> structured tribal web, not random dots!)
      const nP = pts.length;
      const inTree = new Uint8Array(nP);
      inTree[0] = 1;
      const webEdges = [];
      for (let step = 1; step < nP; step++) {
        let bestD = 1e9, bu = -1, bv = -1;
        for (let u = 0; u < nP; u++) {
          if (!inTree[u]) continue;
          for (let v = 0; v < nP; v++) {
            if (inTree[v]) continue;
            const d = Math.hypot(pts[u][0] - pts[v][0], pts[u][1] - pts[v][1]);
            if (d < bestD) { bestD = d; bu = u; bv = v; }
          }
        }
        if (bv < 0) break;
        inTree[bv] = 1;
        if (bestD < 75 * Math.min(2.2, 0.7 + this.zoom * 0.18)) webEdges.push([bu, bv]);
      }
      ctx.lineWidth = Math.max(0.60, Math.min(1.1, 0.60 + this.zoom * 0.045));
      ctx.strokeStyle = `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},${((isEarlyNeolithic ? 0.19 : 0.24) * fade * zoomFade).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < webEdges.length; i++) {
        const a = pts[webEdges[i][0]], b = pts[webEdges[i][1]];
        const mx = (a[0] + b[0]) * 0.5 + ((i & 1) ? 3 : -3);
        const my = (a[1] + b[1]) * 0.5 + ((i & 1) ? -2 : 2);
        ctx.moveTo(a[0], a[1]);
        ctx.quadraticCurveTo(mx, my, b[0], b[1]);
      }
      ctx.stroke();

      // 1c. Mass-Conserving Tributary Convergence directly into the EXACT live tail of the launching migration wave!
      //     (Total cumulative thickness of converging tributaries === thickness of the migration wavefront arrow!)
      if (feedSpec && this.bayesMig && this.bayesMig.waves) {
        const wv = this.bayesMig.waves.find((w) => w.id === feedSpec[0]);
        if (wv && yr >= wv.y0 && yr <= wv.y1) {
          const brs = wv.branches && wv.branches.length ? wv.branches : [{ pts: wv.pts, y0: wv.y0, y1: wv.y1 }];
          const br = brs[Math.min(feedSpec[1], brs.length - 1)];
          const bY0 = br.y0 ?? wv.y0, bY1 = br.y1 ?? wv.y1;
          const bProg = (yr - bY0) / Math.max(80, bY1 - bY0);
          // Only feed tributaries while the wave's tail is still near the origin (bProg <= 0.42), fading smoothly as the tail moves on!
          if (br.pts && br.pts.length >= 2 && bProg >= 0.0 && bProg <= 0.42) {
            const maxK = Math.max(1, Math.min(br.pts.length - 1, Math.ceil(Math.max(0.12, bProg) * (br.pts.length - 1))));
            const tailLen = Math.max(5, Math.floor(br.pts.length * 0.34));
            const minK = Math.max(0, maxK - tailLen);
            const [tx, ty] = this.gridToScreen(br.pts[minK][0], br.pts[minK][1]);
            const [nx, ny] = this.gridToScreen(br.pts[Math.min(br.pts.length - 1, minK + 1)][0], br.pts[Math.min(br.pts.length - 1, minK + 1)][1]);
            if (Number.isFinite(tx) && Number.isFinite(nx)) {
              const popW = Math.max(0.65, Math.min(1.6, 0.55 + Math.log10(Math.max(5, wv.pop_k || 50)) * 0.45));
              const waveLw = Math.max(1.2, Math.min(2.6, 1.3 * popW));
              const tribFade = Math.min(1.0, (0.42 - bProg) / 0.16);
              const ranked = pts.map((p) => [Math.hypot(p[0] - tx, p[1] - ty), p]).sort((a, b) => a[0] - b[0]).slice(0, 5);
              const nTrib = ranked.length;
              const tribLw = Math.max(0.45, waveLw / Math.max(1, nTrib)); // Strict mass/thickness conservation!
              const tanX = tx - nx, tanY = ty - ny;
              const tanL = Math.hypot(tanX, tanY) || 1;
              const ux = tanX / tanL, uy = tanY / tanL;
              ctx.save();
              ctx.lineCap = "round";
              ctx.lineWidth = tribLw;
              ctx.strokeStyle = wv.color;
              ctx.globalAlpha = 0.78 * tribFade * zoomFade;
              ctx.beginPath();
              let drawnT = 0;
              for (let i = 0; i < nTrib; i++) {
                const [dist, p] = ranked[i];
                if (dist > 155 * Math.min(2.0, 0.7 + this.zoom * 0.16)) continue;
                // Smooth cubic S-curve leaving the village gently and merging tangentially into the wave tail!
                const cp1x = p[0] + (tx - p[0]) * 0.42;
                const cp1y = p[1] + (ty - p[1]) * 0.42;
                const cp2x = tx + ux * Math.min(dist * 0.38, 26);
                const cp2y = ty + uy * Math.min(dist * 0.38, 26);
                ctx.moveTo(p[0], p[1]);
                ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tx, ty);
                drawnT++;
              }
              ctx.stroke();
              if (drawnT > 0) {
                ctx.fillStyle = wv.color;
                ctx.globalAlpha = 0.65 * tribFade * zoomFade;
                ctx.beginPath(); ctx.arc(tx, ty, Math.max(1.8, waveLw * 0.85), 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }
          }
        }
      }

      // 1d. Village & Hillfort/Oppidum Nodes along the connected web
      for (let i = 0; i < pts.length; i++) {
        const [sx, sy, sz] = pts[i];
        const isHillfort = sz > 0.80;
        const r = Math.max(1.1, (isHillfort ? 2.1 : (1.1 + sz * 0.9 + t * 0.45)) * Math.min(1.4, 0.7 + this.zoom * 0.12));
        if (mech === "elite_dominance" && mixFrac > 0.15) {
          ctx.strokeStyle = `rgba(${ringRgb[0]},${ringRgb[1]},${ringRgb[2]},${(0.70 * fade * zoomFade).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(sx, sy, r + 1.0, 0, Math.PI * 2); ctx.stroke();
        } else if (isHillfort) {
          ctx.strokeStyle = `rgba(22, 20, 14, ${(0.65 * fade * zoomFade).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.arc(sx, sy, r + 0.6, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},${((isHillfort ? 0.82 : 0.56) * fade * zoomFade).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      if (this.opts.labels && this.zoom >= 3.0 && fade > 0.40) {
        const [lx, ly] = ll2s(cLat, cLon);
        if (Number.isFinite(lx) && lx > 40 && lx < W - 40 && ly > 28 && ly < H - 28 && !isStateOccupied(cLat, cLon)) {
          ctx.font = "italic 500 9px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = `rgba(6, 10, 16, ${(0.72 * fade * zoomFade).toFixed(3)})`;
          ctx.strokeText(nm, lx, ly);
          ctx.fillStyle = `rgba(${Math.min(255, coreRgb[0] + 45)},${Math.min(255, coreRgb[1] + 45)},${Math.min(255, coreRgb[2] + 40)},${(0.72 * fade * zoomFade).toFixed(3)})`;
          ctx.fillText(nm, lx, ly);
          ctx.textAlign = "left";
        }
      }
    }

    // 2. STEPPE NOMADIC PASTORALIST SHIFTING CLUSTERS (-1100 BCE -> 1750 CE) — Muted bronze-sand (no neon halos!)
    const nomads = [
      ["Cimmerians",       -1100, -620, 47.8, 41.0, 46.2, 33.5, 2.0, 5.8, 14, [196,154, 96], 211],
      ["Scythians",         -800, -200, 48.2, 46.0, 47.4, 32.0, 2.3, 7.8, 20, [206,160, 98], 227],
      ["Saka & Massagetae", -750, -120, 44.5, 68.0, 42.8, 63.0, 2.5, 7.2, 18, [198,150, 92], 241],
      ["Sarmatians",        -350,  360, 49.0, 56.0, 47.5, 36.0, 2.4, 8.5, 20, [204,148, 92], 257],
      ["Xiongnu",           -250,  160, 46.8,104.0, 45.8, 92.0, 2.4, 8.2, 20, [212,140, 88], 271],
      ["Huns",               340,  465, 48.2, 52.0, 47.2, 20.5, 2.0, 6.8, 18, [218,128, 84], 283],
      ["Avars",              540,  796, 47.5, 46.0, 47.2, 19.5, 1.8, 5.0, 16, [208,144, 90], 293],
      ["Göktürks",           550,  745, 46.5, 96.0, 45.5, 72.0, 2.5,11.0, 22, [212,154, 92], 307],
      ["Oghuz / Seljuk Turkic",850,1150, 44.5, 62.0, 39.0, 46.0, 2.4, 8.5, 20, [156,166,108], 313],
      ["Khazars",            650,  969, 47.2, 46.5, 46.8, 42.5, 2.2, 5.8, 16, [202,162,102], 317],
      ["Pechenegs",          860, 1091, 48.2, 52.0, 46.6, 30.5, 2.0, 6.2, 16, [208,150, 94], 331],
      ["Cumans / Kipchaks", 1040, 1240, 49.0, 62.0, 47.5, 36.0, 2.3,10.0, 20, [212,158, 98], 347],
      ["Kazakh Steppe",     1465, 1750, 47.5, 68.0, 48.2, 64.0, 2.5, 9.5, 18, [202,158, 98], 359],
    ];

    for (const [nm, y0, y1, la0, lo0, la1, lo1, sLa, sLo, nCamps, rgb, seed] of nomads) {
      if (yr < y0 || yr > y1) continue;
      const t = Math.max(0, Math.min(1, (yr - y0) / Math.max(1, y1 - y0)));
      const fade = Math.min(1.0, (yr - y0) / 80.0, (y1 - yr) / 80.0);
      const cLat = la0 + (la1 - la0) * t;
      const cLon = lo0 + (lo1 - lo0) * t;
      if (isStateOccupied(cLat, cLon)) continue; // Never clutter over established steppe polities (Khazaria, Old Great Bulgaria, etc.)!
      const seasonLat = Math.sin(phase * Math.PI * 2 + seed) * 0.35;
      for (let k = 0; k < nCamps; k++) {
        const h1 = hash2(seed, k * 5 + 1, 619) - 0.5;
        const h2 = hash2(seed, k * 5 + 2, 641) - 0.5;
        const h3 = hash2(seed, k * 5 + 3, 661);
        const pLat = cLat + h1 * sLa * 1.6 + seasonLat * (0.5 + h3 * 0.5);
        const pLon = cLon + h2 * sLo * 1.6;
        const [sx, sy] = ll2s(pLat, pLon);
        if (!Number.isFinite(sx) || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
        const r = Math.max(1.1, (1.15 + h3 * 1.1) * Math.min(1.35, 0.72 + this.zoom * 0.12));
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.56 * fade * zoomFade).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      if (this.opts.labels && this.zoom >= 2.6 && fade > 0.40) {
        const [lx, ly] = ll2s(cLat + seasonLat * 0.25, cLon);
        if (Number.isFinite(lx) && lx > 40 && lx < W - 40 && ly > 28 && ly < H - 28) {
          ctx.font = "italic 600 9.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = `rgba(6, 10, 16, ${(0.76 * fade * zoomFade).toFixed(3)})`;
          ctx.strokeText("🐎 " + nm, lx, ly);
          ctx.fillStyle = `rgba(232, 202, 146, ${(0.78 * fade * zoomFade).toFixed(3)})`;
          ctx.fillText("🐎 " + nm, lx, ly);
          ctx.textAlign = "left";
        }
      }
    }
    ctx.restore();
  }

  getEraTechProfile(name, lon, lat, yr, isSteppe) {
    // Encodes military/industrial tech in the outline/shadow, wealth in thickness, and literacy/science in brightness!
    const isWestEu = lon >= -10 && lon <= 16 && lat >= 36 && lat <= 58;
    const isIslamCore = lon >= -8 && lon <= 68 && lat >= 22 && lat <= 42 && yr >= 650 && yr <= 1380;
    const isByz = /(byzant|eastern roman)/.test((name || "").toLowerCase());
    const isChinaCore = lon >= 100 && lon <= 125 && lat >= 20 && lat <= 42;
    let wealthMul = 1.0, brightMul = 1.0, opMul = 1.0, sciGlow = 0.65;
    // Early/High Middle Ages (500-1350 CE): Western Europe visibly thinner & dimmer while Islamic Golden Age, Byzantium & Tang/Song China shine!
    if (isWestEu && yr >= 500 && yr <= 1350) {
      wealthMul = 0.72; brightMul = 0.80; opMul = 0.78; sciGlow = 0.25;
    } else if ((isIslamCore || isByz) && yr >= 700 && yr <= 1350) {
      wealthMul = 1.18; brightMul = 1.16; sciGlow = 0.92;
    } else if (isWestEu && yr >= 1450) {
      // Renaissance & Industrial brightening of Western Europe!
      const renT = Math.min(1.0, (yr - 1450) / 150.0);
      wealthMul = 0.95 + 0.25 * renT; brightMul = 1.0 + 0.16 * renT; sciGlow = 0.70 + 0.25 * renT;
    } else if (isChinaCore && yr >= 600 && yr <= 1450) {
      wealthMul = 1.15; brightMul = 1.14; sciGlow = 0.88;
    }
    // Military & Industrial technology outline colors:
    let outR = 6, outG = 10, outB = 16;
    let isIndustrial = false, isElectric = false;
    if (yr < -1150) {
      outR = 198; outG = 136; outB = 64; // Bronze Age warm burnished bronze outline
    } else if (isSteppe && yr >= 200 && yr <= 1450) {
      outR = 148; outG = 88; outB = 42;  // Steppe horse/stirrup saddle-brown outline
    } else if (yr < 450) {
      outR = 178; outG = 194; outB = 212;// Iron Age crisp silvery-iron outline
    } else if (yr >= 1450 && yr < 1815) {
      outR = 14; outG = 14; outB = 18;   // Gunpowder charcoal-black outline
    } else if (yr >= 1815 && yr < 1910) {
      isIndustrial = true;               // Industrial steel-upper / black-underside outline
    } else if (yr >= 1910) {
      isIndustrial = true; isElectric = true; // Electrification flicker along major trunks!
    }
    return { wealthMul, brightMul, opMul, sciGlow, outR, outG, outB, isIndustrial, isElectric };
  }

  drawKnowledgeAndResourceFlows(ctx, W, H) {
    if (this.mode === "plague" || this.zoom >= 14.0 || !this.opts.polities) return;
    const yr = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
    const g = this.world.grid;
    const ll2s = (lat, lon) => this.gridToScreen(
      (lon - g.lon0) / (g.lon1 - g.lon0) * (this.cols - 1),
      (lat - g.lat0) / (g.lat1 - g.lat0) * (this.rows - 1)
    );
    const zoomFade = this.zoom <= 9.0 ? 1.0 : Math.max(0.0, 1.0 - (this.zoom - 9.0) / 5.0);
    if (zoomFade <= 0.02) return;
    const phase = (performance.now() * 0.00042) % 1.0;

    ctx.save();
    ctx.lineCap = "round";

    // 1. INTELLECTUAL PROPAGATION FLOWS:
    //    - Islamic Translation Movement (750-1100 CE): Greek/Roman, Indian & Chinese texts flowing into Baghdad/Khorasan!
    //    - Renaissance Transfer (1350-1560 CE): Byzantine scholars (1453!) & Andalusian/Sicilian translations igniting Florence/Venice/Paris!
    const knowledgeFlows = [
      // [y0, y1, pts[[lat,lon]...], rgb, label]
      [ 750, 1080, [[38.0,23.7],[31.2,29.9],[33.5,36.3],[33.3,44.4]], [254,240,168], "Greek & Roman Texts → Baghdad"],
      [ 750, 1080, [[28.6,77.2],[31.5,74.3],[37.6,62.2],[33.3,44.4]], [253,216,136], "Indian Numerals & Astronomy → Baghdad"],
      [ 750, 1100, [[34.3,108.9],[39.7,66.9],[37.6,62.2],[33.3,44.4]],[252,196,132], "Chinese Papermaking → Samarkand & Baghdad"],
      [1100, 1380, [[33.3,44.4],[30.0,31.2],[37.9,-4.8],[39.9,-4.0],[48.9,2.3]], [134,239,172], "Arabic-to-Latin Translations (Toledo)"],
      [1390, 1550, [[41.0,29.0],[38.0,23.7],[45.4,12.3],[43.8,11.2],[48.9,2.3]], [216,180,254], "Byzantine Scholars → Italian Renaissance"],
    ];
    for (const [y0, y1, pts, rgb] of knowledgeFlows) {
      if (yr < y0 || yr > y1) continue;
      const fade = Math.min(1.0, (yr - y0) / 45.0, (y1 - yr) / 45.0) * zoomFade;
      const spts = pts.map(([la, lo]) => ll2s(la, lo)).filter((p) => Number.isFinite(p[0]));
      if (spts.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(spts[0][0], spts[0][1]);
      for (let k = 1; k < spts.length; k++) {
        if (Math.hypot(spts[k][0] - spts[k - 1][0], spts[k][1] - spts[k - 1][1]) > W * 0.4) ctx.moveTo(spts[k][0], spts[k][1]);
        else ctx.lineTo(spts[k][0], spts[k][1]);
      }
      ctx.setLineDash([4, 18]);
      ctx.lineDashOffset = -phase * 22;
      ctx.lineWidth = Math.max(1.5, 2.0 * Math.min(1.4, 0.75 + this.zoom * 0.14));
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.76 * fade).toFixed(3)})`;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. ANIMATED RESOURCE & COMBINED-OUTPUT MICRO-ICONS ALONG REAL ECONOMIC CORRIDORS (transport_economy_network.json)
    //    Draws crisp tiny icons of actual goods: timber boards, stone blocks, wheat sheaves, silk bolts, steel ingots, and oil barrels!
    if (this.opts.routes && this.transportEcon && this.transportEcon.corridors && this.zoom >= 2.2) {
      for (const cor of this.transportEcon.corridors) {
        if (cor.tier === "beaten_path" || yr < cor.y0 || yr > cor.y1) continue;
        const pts = cor.pts;
        if (!pts || pts.length < 2) continue;
        const nmL = (cor.name || "").toLowerCase();
        const rKey = yr >= 1900 && /(persian|gulf|atlantic|suez|north sea|caspian|texas)/.test(nmL) ? "oil"
          : (yr >= 1780 && /(rhine|ruhr|britain|rail|north|danube|yangtze)/.test(nmL) ? "steel"
          : (/(silk|spice|monsoon|incense|trans-saharan)/.test(nmL) ? "silk"
          : (/(baltic|amber|forest|russia|nordic|volga|timber)/.test(nmL) ? "wood"
          : (/(anatol|greece|italy|roman|egypt|levant|mediter)/.test(nmL) ? "stone" : "grain"))));
        const tPos = (phase + ((cor.y0 & 31) / 32.0)) % 1.0;
        const fIdx = tPos * (pts.length - 1);
        const i0 = Math.floor(fIdx), i1 = Math.min(pts.length - 1, i0 + 1), fr = fIdx - i0;
        const gx = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * fr;
        const gy = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * fr;
        const [sx, sy] = this.gridToScreen(gx, gy);
        if (!Number.isFinite(sx) || sx < 12 || sx > W - 12 || sy < 12 || sy > H - 12) continue;
        ctx.save();
        ctx.globalAlpha = 0.92 * zoomFade;
        ctx.translate(Math.round(sx), Math.round(sy));
        if (rKey === "wood") {
          // Stacked wooden boards/planks
          ctx.fillStyle = "#1c1917"; ctx.fillRect(-5.5, -4, 11, 8);
          ctx.fillStyle = "#b4733c"; ctx.fillRect(-4.5, -3, 9, 2.2);
          ctx.fillStyle = "#c9874c"; ctx.fillRect(-4.5, -0.2, 9, 2.2);
          ctx.fillStyle = "#9c5f2e"; ctx.fillRect(-4.5, 2.2, 9, 1.2);
        } else if (rKey === "stone") {
          // Staggered ashlar stone blocks
          ctx.fillStyle = "#1c1917"; ctx.fillRect(-5, -4, 10, 8);
          ctx.fillStyle = "#cbd5e1"; ctx.fillRect(-4, -3, 4.2, 2.6);
          ctx.fillStyle = "#94a3b8"; ctx.fillRect(0.6, -3, 3.4, 2.6);
          ctx.fillStyle = "#94a3b8"; ctx.fillRect(-4, 0.2, 2.6, 2.8);
          ctx.fillStyle = "#e2e8f0"; ctx.fillRect(-1.0, 0.2, 5.0, 2.8);
        } else if (rKey === "steel") {
          // Metallic beveled steel ingot
          ctx.fillStyle = "#0f172a"; ctx.fillRect(-5.5, -3.5, 11, 7);
          ctx.fillStyle = "#94a3b8"; ctx.fillRect(-4.5, -2.5, 9, 5);
          ctx.fillStyle = "#e2e8f0"; ctx.fillRect(-4.5, -2.5, 9, 1.8);
          ctx.fillStyle = "#475569"; ctx.fillRect(-4.5, 1.0, 9, 1.5);
        } else if (rKey === "oil") {
          // Dark oil barrel with amber stripe
          ctx.fillStyle = "#09090b"; ctx.fillRect(-3.8, -5, 7.6, 10);
          ctx.fillStyle = "#27272a"; ctx.fillRect(-2.8, -4, 5.6, 8);
          ctx.fillStyle = "#f97316"; ctx.fillRect(-2.8, -1.2, 5.6, 2.4);
          ctx.fillStyle = "#52525b"; ctx.fillRect(-2.8, -4, 5.6, 1.1);
        } else if (rKey === "silk") {
          // Rolled crimson-gold silk bolt
          ctx.fillStyle = "#1c1917"; ctx.fillRect(-5, -3.5, 10, 7);
          ctx.fillStyle = "#e11d48"; ctx.fillRect(-4, -2.5, 6.2, 5);
          ctx.fillStyle = "#fbbf24"; ctx.fillRect(-1.5, -2.5, 1.6, 5);
          ctx.fillStyle = "#fde68a"; ctx.fillRect(2.2, -2.5, 1.8, 5);
        } else {
          // Golden wheat / grain sheaf
          ctx.fillStyle = "#1c1917"; ctx.fillRect(-3.5, -5, 7, 10);
          ctx.fillStyle = "#eab308"; ctx.fillRect(-2.5, -4, 5, 8);
          ctx.fillStyle = "#fef08a"; ctx.fillRect(-1.5, -4, 1.8, 3.2);
          ctx.fillStyle = "#92400e"; ctx.fillRect(-2.5, -0.5, 5, 1.5);
        }
        ctx.restore();
      }
    }

    // 3. TURCHIN STEPPE-ADJACENCY PRESSURE -> WALLED-TOWN CONSOLIDATION -> IMPERIAL STATE FORMATION:
    //    Mounted steppe warfare exerts directional existential pressure on agrarian frontiers,
    //    driving scattered villages to consolidate into fortified walled towns and mega-states
    //    (Northern China, Iranian Plateau & Fertile Crescent, NW India/Gandhara, Pontic-Danubian frontier).
    const steppeFrontiers = [
      // [y0, y1, steppeSrc[lat,lon], frontierTowns[[lat,lon]...], rgb]
      [-1000,  220, [43.5, 108.0], [[39.9,116.4],[34.7,112.4],[34.3,108.9]], [214,148,84]], // Ordos/Xiongnu -> Warring States / Qin / Han
      [ -750,  650, [41.5,  58.5], [[37.6, 62.2],[34.8, 48.5],[36.4, 43.1],[33.3, 44.4]], [214,148,84]], // Cimmerian/Scythian/Parthian -> Iran & Fertile Crescent
      [ 1040, 1275, [43.5,  64.5], [[39.7, 66.9],[37.6, 62.2],[35.7, 51.4],[33.3, 44.4]], [222,138,76]], // Seljuk & Mongol pressure -> Iran & Mesopotamia
      [ -200,  550, [39.5,  67.0], [[33.7, 72.8],[31.5, 74.3],[28.6, 77.2]], [218,144,82]], // Saka/Kushan/Hephthalite -> Gandhara/Punjab/North India
      [  980, 1220, [39.0,  66.5], [[33.7, 72.8],[31.5, 74.3],[28.6, 77.2]], [222,138,76]], // Ghaznavid/Ghurid steppe pressure -> N. India
      [ -400,  600, [47.2,  35.5], [[45.0, 19.6],[48.1, 16.9],[43.2, 27.6]], [214,148,84]], // Scythian/Sarmatian/Hunnic/Avar -> Danubian Limes
    ];
    for (const [y0, y1, srcLL, towns, rgb] of steppeFrontiers) {
      if (yr < y0 || yr > y1) continue;
      const fade = Math.min(1.0, (yr - y0) / 50.0, (y1 - yr) / 50.0) * zoomFade;
      const [sx0, sy0] = ll2s(srcLL[0], srcLL[1]);
      if (!Number.isFinite(sx0)) continue;
      for (let ti = 0; ti < towns.length; ti++) {
        const [tx, ty] = ll2s(towns[ti][0], towns[ti][1]);
        if (!Number.isFinite(tx) || tx < -20 || tx > W + 20 || ty < -20 || ty > H + 20) continue;
        const dist = Math.hypot(tx - sx0, ty - sy0);
        if (dist > W * 0.45 || dist < 6) continue;
        // Subtle steppe pressure pulse arc moving from steppe toward agrarian frontier
        const mx = (sx0 + tx) * 0.5 - (ty - sy0) * 0.12;
        const my = (sy0 + ty) * 0.5 + (tx - sx0) * 0.12;
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.quadraticCurveTo(mx, my, tx, ty);
        ctx.setLineDash([3, 16]);
        ctx.lineDashOffset = -((phase + ti * 0.27) % 1.0) * 19;
        ctx.lineWidth = 1.15;
        ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.38 * fade).toFixed(3)})`;
        ctx.stroke();
        ctx.setLineDash([]);
        // Fortified walled-town rampart square (4 bastions) symbolizing defensive consolidation into polity nodes!
        const rWall = Math.max(3.2, Math.min(5.8, 3.2 + this.zoom * 0.28));
        ctx.strokeStyle = `rgba(242, 224, 178, ${(0.72 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.strokeRect(tx - rWall, ty - rWall, rWall * 2, rWall * 2);
        // 4 tiny corner bastion dots
        ctx.fillStyle = `rgba(248, 232, 186, ${(0.85 * fade).toFixed(3)})`;
        for (const [bx, by] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
          ctx.fillRect(tx + bx * rWall - 1, ty + by * rWall - 1, 2, 2);
        }
      }
    }

    // 4. MIGRATION PERIOD STEPPE DOMINO PUSH (355 -> 455 CE):
    //    Hunnic westward steppe shockwave impacts Pontic/Danubian & Wielbark/Przeworsk/Elbe-Germanic hinterland webs,
    //    visually displacing settled populations into the converging Völkerwanderung migration wavefronts!
    if (yr >= 355 && yr <= 455) {
      const hFade = Math.min(1.0, (yr - 355) / 22.0, (455 - yr) / 25.0) * zoomFade;
      const hunProg = Math.max(0.0, Math.min(1.0, (yr - 355) / 70.0));
      const hunLon = 45.0 - hunProg * 24.0; // Volga (45E) -> Pontic (32E) -> Pannonia (21E)
      const [hx, hy] = ll2s(47.4, hunLon);
      const targets = [
        [51.4, 19.2], // Wielbark / Przeworsk (Goths / Vandals)
        [50.8, 10.8], // Elbe-Germanic & Suebi
        [46.8, 26.5], // Tervingi / Greuthungi Danubian frontier
      ];
      if (Number.isFinite(hx)) {
        for (let i = 0; i < targets.length; i++) {
          const [tx, ty] = ll2s(targets[i][0], targets[i][1]);
          if (!Number.isFinite(tx) || tx < -20 || tx > W + 20 || ty < -20 || ty > H + 20) continue;
          const dist = Math.hypot(tx - hx, ty - hy);
          if (dist > W * 0.45) continue;
          // Crimson-bronze steppe shockwave arc hitting the hinterland cluster
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.quadraticCurveTo((hx + tx) * 0.5, (hy + ty) * 0.5 - 12, tx, ty);
          ctx.setLineDash([5, 11]);
          ctx.lineDashOffset = -((phase * 1.4 + i * 0.3) % 1.0) * 16;
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = `rgba(244, 92, 86, ${(0.62 * hFade).toFixed(3)})`;
          ctx.stroke();
          ctx.setLineDash([]);
          // Expanding displacement pressure ripple on the impacted hinterland cluster
          const ripR = 6 + ((phase * 1.4 + i * 0.33) % 1.0) * 16;
          const ripA = (1.0 - ((phase * 1.4 + i * 0.33) % 1.0)) * 0.55 * hFade;
          ctx.strokeStyle = `rgba(249, 134, 62, ${ripA.toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(tx, ty, ripR, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  drawBayesianOverlays(ctx, W, H) {
    if (this.mode === "plague" || this.zoom >= 70) return;
    const yr = this.mode === "sim" ? this.sim.year : this.getCurrentYear();
    const g = this.world.grid;
    const ll2s = (lat, lon) => this.gridToScreen(
      (lon - g.lon0) / (g.lon1 - g.lon0) * (this.cols - 1),
      (lat - g.lat0) / (g.lat1 - g.lat0) * (this.rows - 1)
    );
    ctx.save();

    // 0. Unified Visual Language: Pre-urban migration territories now render natively inside curPolGrid
    //    (same land-masked watercolor polity shader as Cliopatria, auto-subsumed by conquering states -> ZERO circle clutter!)
    const traceSmooth = (spts) => {
      if (!spts || spts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(spts[0][0], spts[0][1]);
      for (let k = 1; k < spts.length; k++) {
        if (!Number.isFinite(spts[k][0]) || !Number.isFinite(spts[k - 1][0]) ||
            Math.hypot(spts[k][0] - spts[k - 1][0], spts[k][1] - spts[k - 1][1]) > W * 0.40) {
          ctx.moveTo(spts[k][0], spts[k][1]);
        } else if (k < spts.length - 1 && Number.isFinite(spts[k + 1][0]) &&
            Math.hypot(spts[k + 1][0] - spts[k][0], spts[k + 1][1] - spts[k][1]) <= W * 0.40) {
          const mx = (spts[k][0] + spts[k + 1][0]) * 0.5;
          const my = (spts[k][1] + spts[k + 1][1]) * 0.5;
          ctx.quadraticCurveTo(spts[k][0], spts[k][1], mx, my);
        } else {
          ctx.lineTo(spts[k][0], spts[k][1]);
        }
      }
    };

    // 0b. Prehistoric Beaten Footpaths ONLY (< -1500 BCE where real DARMC/al-Thurayya/modern roads don't exist yet!)
    //     Historical roads are unified directly into drawPolityNetwork's real DARMC/al-Thurayya/modern road polylines!
    if (this.opts.routes && this.transportEcon && this.transportEcon.corridors && yr < -1200) {
      for (const cor of this.transportEcon.corridors) {
        if (cor.tier !== "beaten_path" || yr < cor.y0 || yr > cor.y1) continue;
        const pts = cor.pts;
        if (!pts || pts.length < 2) continue;
        const spts = pts.map(p => this.gridToScreen(p[0], p[1]));
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(1.0, Math.min(2.0, 0.95 + this.zoom * 0.12));
        ctx.strokeStyle = "rgba(214, 185, 140, 0.52)";
        ctx.setLineDash([3, 4]);
        traceSmooth(spts); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 0b. aDNA Split-Time Corridors & Postulated Unrecorded Settlements (grounded in 13 peer-reviewed papers)
    if (this.opts.adnaOverlay && this.adnaOverlay) {
      const posts = this.adnaOverlay.settlement_postulates || [];
      for (const sp of posts) {
        if (yr < sp.year - 1200 || yr > sp.year + 1800) continue;
        const gxS = ((sp.lon + 180) / 360) * this.cols;
        const gyS = ((80 - sp.lat) / 135) * this.rows;
        const pt = this.gridToScreen(gxS, gyS);
        if (!pt || !Number.isFinite(pt[0]) || pt[0] < -40 || pt[0] > this.canvas.width + 40) continue;
        ctx.save();
        ctx.strokeStyle = "rgba(245, 194, 107, 0.92)";
        ctx.fillStyle = "rgba(245, 194, 107, 0.22)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "600 10px -apple-system, BlinkMacSystemFont, monospace";
        ctx.fillStyle = "#fde6b0";
        ctx.fillText(`◈ ${sp.name} (${sp.plan_type}, ~${sp.pop_ci90 ? sp.pop_ci90[0] + "-" + sp.pop_ci90[1] : ""})`, pt[0] + 9, pt[1] + 3);
        ctx.restore();
      }
    }

    // 0c. H6-Fauna: 12-Guild 72,020-Year Wildlife, Megafauna & Livestock Corridors (antimeridian-safe)
    if (this.opts.faunaOverlay && this.faunaOverlay && this.faunaOverlay.guilds) {
      for (const g of this.faunaOverlay.guilds) {
        const [a0, a1] = g.active_range || [-70000, 2020];
        if (yr < a0 || yr > a1) continue;
        // Compute era retention from rupture chronology
        let ret = 1.0;
        for (const r of (g.ruptures || [])) {
          if (yr >= r.year) ret = Math.min(ret, r.retention);
        }
        if (ret <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0.28, Math.min(0.85, 0.35 + ret * 0.55));
        ctx.strokeStyle = g.color || "#d4b45a";
        ctx.lineWidth = g.category === "wild_megafauna" ? 2.4 : 1.7;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.setLineDash(g.category === "avian_flyway" ? [4, 4] : (g.category === "marine_fauna" ? [6, 3] : []));
        for (const cor of (g.corridors || [])) {
          if (cor.y0 != null && (yr < cor.y0 || yr > cor.y1)) continue;
          const pts = cor.pts || [];
          if (pts.length < 2) continue;
          let midPt = null;
          ctx.beginPath();
          let started = false;
          for (let k = 0; k < pts.length; k++) {
            const [lon, lat] = pts[k];
            if (k > 0 && Math.abs(lon - pts[k - 1][0]) > 160) {
              started = false;
            }
            const gxF = ((lon + 180) / 360) * this.cols;
            const gyF = ((80 - lat) / 135) * this.rows;
            const sp = this.gridToScreen(gxF, gyF);
            if (!sp || !Number.isFinite(sp[0])) { started = false; continue; }
            if (!started) { ctx.moveTo(sp[0], sp[1]); started = true; }
            else ctx.lineTo(sp[0], sp[1]);
            if (k === Math.floor(pts.length / 2)) midPt = sp;
          }
          ctx.stroke();
          if (midPt && midPt[0] > 20 && midPt[0] < this.canvas.width - 40 && midPt[1] > 20 && midPt[1] < this.canvas.height - 40) {
            ctx.setLineDash([]);
            ctx.font = "600 9.5px -apple-system, BlinkMacSystemFont, monospace";
            ctx.fillStyle = g.color || "#e6d8ad";
            ctx.fillText(cor.name, midPt[0] + 6, midPt[1] - 4);
          }
        }
        ctx.restore();
      }
    }

    // 1. Dendritic Migration Waves Breaking Up Into Persistent Seeded Settlements:
    //    - Main trunk fades FIRST from the rear as the wavefront advances;
    //    - Dendritic branches fade from the trunk outward toward their tips, visibly breaking up into seeded settlements;
    //    - Seeded settlements persist faintly tinted with the wave's color (or band nearby polity nodes when passing through a state!)
    if (this.opts.bayesMig && this.bayesMig && this.bayesMig.waves) {
      const skipEmpireDup = new Set(["arab_exp", "mongol_eurasia"]);
      const placedMigLbl = [];
      const polPixM = this.curPolGrid;
      for (const wv of this.bayesMig.waves) {
        const isHist = wv.era === "historical";
        const isDeepPrehist = wv.id === "ooa_south" || wv.id === "beringia_amer" || wv.id === "trans_new_guinea";
        const seedPersistYrs = isHist ? 380 : (wv.id === "ooa_south" ? 58000 : (isDeepPrehist ? 18000 : 3400));
        if (skipEmpireDup.has(wv.id) || yr < wv.y0 || yr > wv.y1 + seedPersistYrs) continue;
        const inWave = yr <= wv.y1;
        const prog = Math.max(0.12, Math.min(1.0, (yr - wv.y0) / Math.max(100, wv.y1 - wv.y0)));
        const postFade = inWave ? 1.0 : Math.max(0.0, 1.0 - (yr - wv.y1) / seedPersistYrs);
        const tailFade = inWave ? (prog > 0.80 ? Math.max(0.16, (1.0 - prog) / 0.20) : 1.0) : 0.0;
        const branches = wv.branches && wv.branches.length ? wv.branches : [{ pts: wv.pts, share: 1.0, name: wv.name }];
        let lblPt = null;
        if (inWave) {
          for (let bi = 0; bi < branches.length; bi++) {
            const br = branches[bi];
            const pts = br.pts;
            if (!pts || pts.length < 2) continue;
            const bY0 = br.y0 ?? wv.y0;
            const bY1 = br.y1 ?? wv.y1;
            if (yr < bY0 || yr > bY1 + 8) continue;
            const bProg = Math.max(0.12, Math.min(1.0, (yr - bY0) / Math.max(80, bY1 - bY0)));
            const bFade = yr > bY1 - Math.max(15, (bY1 - bY0) * 0.16)
              ? Math.max(0.14, (bY1 + 8 - yr) / Math.max(20, (bY1 - bY0) * 0.16 + 8))
              : 1.0;
            const maxK = Math.max(1, Math.min(pts.length - 1, Math.ceil(bProg * (pts.length - 1))));
            // Main trunk dissolves from the rear FIRST (both prehistoric & historical waves!) leaving branches & settlements behind!
            const tailLen = Math.max(5, Math.floor(pts.length * (isHist ? 0.34 : 0.44)));
            const minK = Math.max(0, maxK - tailLen);
            const spts = [];
            for (let k = minK; k <= maxK; k++) spts.push(this.gridToScreen(pts[k][0], pts[k][1]));
            if (!lblPt && spts.length >= 2) lblPt = spts[Math.floor(spts.length * 0.72)];
            const trace = () => traceSmooth(spts);
            const popW = Math.max(0.65, Math.min(1.6, 0.55 + Math.log10(Math.max(5, wv.pop_k || 50)) * 0.45));
            ctx.save();
            ctx.globalAlpha = bFade;
            ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.setLineDash([]);
            ctx.lineWidth = Math.max(3.5, Math.min(10, 4.5 * popW));
            ctx.strokeStyle = wv.color + "22";
            trace(); ctx.stroke();
            const lwMain = Math.max(1.2, Math.min(2.6, 1.3 * popW));
            ctx.lineWidth = lwMain;
            ctx.strokeStyle = wv.color + "c8";
            trace(); ctx.stroke();

            // Parallel-banded ancestry strands for Austronesian / Melanesian (Lapita) / Polynesian admixture:
            // Taiwan/ISEA: Mainland East Asian (#e06254) + Austronesian (#06b6d4)
            // Melanesia (Lapita) -> Polynesia: Austronesian (#06b6d4) + Papuan (#84cc16) parallel band!
            if (wv.id === "austronesian_lapita" && spts.length >= 2) {
              const isLapita = br.id === "lapita_polynesia";
              const secCol = isLapita ? (bProg > 0.34 ? "#84cc16" : "#e06254") : "#e06254";
              const secFrac = isLapita ? (bProg > 0.34 && bProg < 0.65 ? 0.85 : 0.52) : 0.45;
              const offPx = lwMain * 0.95;
              const parPts = [];
              for (let k = 0; k < spts.length; k++) {
                const prev = spts[Math.max(0, k - 1)], next = spts[Math.min(spts.length - 1, k + 1)];
                const dx = next[0] - prev[0], dy = next[1] - prev[1];
                const d = Math.hypot(dx, dy) || 1;
                parPts.push([spts[k][0] - (dy / d) * offPx, spts[k][1] + (dx / d) * offPx]);
              }
              ctx.lineWidth = Math.max(0.85, lwMain * secFrac);
              ctx.strokeStyle = secCol + "cc";
              traceSmooth(parPts); ctx.stroke();
            }

            if (spts.length >= 2) {
              const pA = spts[spts.length - 2], pB = spts[spts.length - 1];
              if (Number.isFinite(pB[0]) && pB[0] > 10 && pB[0] < W - 10 && pB[1] > 10 && pB[1] < H - 10) {
                const ang = Math.atan2(pB[1] - pA[1], pB[0] - pA[0]);
                ctx.fillStyle = wv.color;
                ctx.beginPath();
                ctx.moveTo(pB[0], pB[1]);
                ctx.lineTo(pB[0] - 7.5 * Math.cos(ang - 0.42), pB[1] - 7.5 * Math.sin(ang - 0.42));
                ctx.lineTo(pB[0] - 7.5 * Math.cos(ang + 0.42), pB[1] - 7.5 * Math.sin(ang + 0.42));
                ctx.closePath(); ctx.fill();
              }
            }
            ctx.restore();
          }
        }
        ctx.save();
        ctx.globalAlpha = inWave ? tailFade : postFade;
        // Dendritic branches fade from the TRUNK OUTWARD toward their tips as the wavefront passes, breaking up into settlements!
        if (inWave && wv.offshoots && wv.offshoots.length) {
          for (const off of wv.offshoots) {
            if (prog < off.t0) continue;
            const age = prog - off.t0;
            if (age > 0.46) continue;
            const oProg = Math.min(1.0, age / 0.20);
            const opts = off.pts;
            const oMaxK = Math.max(1, Math.min(opts.length - 1, Math.ceil(oProg * (opts.length - 1))));
            // Fade from trunk root (0) outward toward tip (oMaxK) after age > 0.16!
            const oMinK = age > 0.16 ? Math.min(oMaxK - 1, Math.floor(((age - 0.16) / 0.30) * (opts.length - 1))) : 0;
            if (oMaxK <= oMinK) continue;
            const ospts = [];
            for (let k = oMinK; k <= oMaxK; k++) ospts.push(this.gridToScreen(opts[k][0], opts[k][1]));
            const isSub = off.ord === 2;
            const brFade = age > 0.30 ? Math.max(0.15, (0.46 - age) / 0.16) : 1.0;
            ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.lineWidth = isSub ? 0.8 : 1.15;
            ctx.strokeStyle = wv.color + (isSub ? "66" : "99");
            ctx.globalAlpha = brFade * tailFade;
            ctx.setLineDash([]);
            traceSmooth(ospts); ctx.stroke();
          }
        }
        // Persistent faintly wave-colored seeded settlements left behind as trunk & twigs visibly dissolve into them!
        // Where a wave passes through an existing polity, render a parallel wave-color absorption band on that node/corridor!
        if (wv.seeds && wv.seeds.length && postFade > 0.04) {
          for (let si = 0; si < wv.seeds.length; si++) {
            const sd = wv.seeds[si];
            const sdGx = Array.isArray(sd) ? sd[0] : sd.gx;
            const sdGy = Array.isArray(sd) ? sd[1] : sd.gy;
            const sdT0 = Array.isArray(sd) ? (sd[3] ?? 0) : (sd.t0 ?? 0);
            const sdPop = Array.isArray(sd) ? (sd[4] ?? 4) : (sd.pop_k ?? 4);
            if (!Number.isFinite(sdGx) || !Number.isFinite(sdGy)) continue;
            if (inWave && prog < sdT0) continue;
            const [sx, sy] = this.gridToScreen(sdGx, sdGy);
            if (!Number.isFinite(sx) || sx < -15 || sx > W + 15 || sy < -15 || sy > H + 15) continue;
            const gxI = Math.max(0, Math.min(this.cols - 1, Math.round(sdGx)));
            const gyI = Math.max(0, Math.min(this.rows - 1, Math.round(sdGy)));
            const cellPid = polPixM ? polPixM[gyI * this.cols + gxI] : 0;
            const rSeed = Math.max(1.7, Math.min(3.8, (1.7 + Math.log10(Math.max(1, sdPop)) * 0.85) * Math.min(1.45, 0.78 + this.zoom * 0.12)));
            const ageSeed = inWave ? Math.max(0, prog - sdT0) : 1.0;
            const bloomF = (inWave && ageSeed < 0.22) ? (1.0 - ageSeed / 0.22) : 0.0;
            if (cellPid > 0 && cellPid < 9000) {
              // Passed through an established polity: wave-colored absorption ring integrated into the polity node!
              ctx.globalAlpha = 0.62 * postFade;
              ctx.strokeStyle = wv.color;
              ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.arc(sx, sy, rSeed + 1.5, 0, Math.PI * 2); ctx.stroke();
            } else {
              // Open hinterland: wave visibly breaks up into faintly wave-colored seeded settlement + clearing halo!
              ctx.globalAlpha = (0.16 + 0.14 * bloomF) * postFade;
              ctx.fillStyle = wv.color;
              ctx.beginPath(); ctx.arc(sx, sy, rSeed * (3.1 + bloomF * 1.4), 0, Math.PI * 2); ctx.fill();
              if (bloomF > 0.05) {
                // Active breakup ripple right as the twig dissolves into this settlement!
                ctx.globalAlpha = 0.55 * bloomF;
                ctx.strokeStyle = wv.color;
                ctx.lineWidth = 1.1;
                ctx.beginPath(); ctx.arc(sx, sy, rSeed * (1.8 + (1.0 - bloomF) * 2.2), 0, Math.PI * 2); ctx.stroke();
              }
              ctx.globalAlpha = (0.64 + 0.24 * bloomF) * postFade;
              ctx.fillStyle = wv.color;
              ctx.beginPath(); ctx.arc(sx, sy, rSeed, 0, Math.PI * 2); ctx.fill();
              // Tiny satellite hamlet dot for larger seeded basins so it reads as a genuine population cluster!
              if (sdPop >= 4.0) {
                const angS = (si * 2.39996) % (Math.PI * 2);
                ctx.globalAlpha = 0.45 * postFade;
                ctx.beginPath();
                ctx.arc(sx + Math.cos(angS) * rSeed * 2.1, sy + Math.sin(angS) * rSeed * 2.1, rSeed * 0.55, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
        ctx.globalAlpha = inWave ? tailFade : 0.0;
        // Crisp, collision-free label for every active migration wave so it's immediately clear!
        if (this.opts.labels && lblPt && Number.isFinite(lblPt[0]) && lblPt[0] > 40 && lblPt[0] < W - 40 && lblPt[1] > 30 && lblPt[1] < H - 30) {
          if (!placedMigLbl.some(([px, py]) => Math.abs(px - lblPt[0]) < 130 && Math.abs(py - lblPt[1]) < 24)) {
            placedMigLbl.push(lblPt);
            const shortNm = wv.name.split("(")[0].replace(/->/g, "→").trim().slice(0, 30);
            ctx.font = "700 10.5px Inter, system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 3.2; ctx.strokeStyle = "rgba(6, 10, 16, 0.90)";
            ctx.strokeText(shortNm, lblPt[0], lblPt[1] - 8);
            ctx.fillStyle = wv.color;
            ctx.fillText(shortNm, lblPt[0], lblPt[1] - 8);
            ctx.textAlign = "left";
          }
        }
        ctx.restore();
        // Hypothesis Posterior Probes (zoom-gated >= 2.6 so world view stays crisp!)
        if (this.zoom >= 2.6 && wv.hypotheses) {
          for (const h of wv.hypotheses) {
            const [sx, sy] = ll2s(h.lat, h.lon);
            if (!Number.isFinite(sx) || sx < 16 || sx > W - 16 || sy < 16 || sy > H - 16) continue;
            const col = h.delta >= 0 ? "#4ade80" : "#fb7185";
            ctx.strokeStyle = col; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.stroke();
          }
        }
      }
    }

    // 2. Global Settlement In-Painting & Autonomous Groups (zoom-gated >= 2.6 to eliminate macro clutter!)
    if (this.opts.globalInpaint && this.globalInpaint && this.zoom >= 2.6 && yr >= -1800 && yr <= 1750) {
      // Autonomous & uncontacted peoples subtle dotted territory rings (PNG, Amazonia, Andaman, Kalahari, Congo, etc.)
      if (this.zoom >= 1.4 && this.globalInpaint.ethnolinguistic_groups) {
        for (const eg of this.globalInpaint.ethnolinguistic_groups) {
          const isUncont = eg.contact_status.includes("uncontacted") || eg.contact_status.includes("low_contact") || eg.region === "PNG";
          if (!isUncont && this.zoom < 2.8) continue;
          const [sx, sy] = this.gridToScreen(eg.gx, eg.gy);
          if (!Number.isFinite(sx) || sx < 18 || sx > W - 18 || sy < 18 || sy > H - 18) continue;
          const rad = Math.max(7, Math.min(28, (eg.radius_km / 180) * (0.9 + this.zoom * 0.45)));
          ctx.strokeStyle = isUncont ? "rgba(52, 211, 153, 0.52)" : "rgba(148, 163, 184, 0.30)";
          ctx.lineWidth = isUncont ? 1.4 : 1.0;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          if (this.opts.labels && this.zoom >= 2.2 && isUncont) {
            ctx.font = "600 9px Inter, system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(6, 10, 16, 0.88)";
            const lbl = eg.name.split("(")[0].trim().slice(0, 26);
            ctx.strokeText(lbl, sx, sy - rad - 3);
            ctx.fillStyle = "#6ee7b7";
            ctx.fillText(lbl, sx, sy - rad - 3);
          }
        }
        ctx.textAlign = "left";
      }
      // In-painted HYDE+Terrain settlements (Global + Late Antique Europe 300-900 CE)
      const inpList = [...(this.globalInpaint.inpainted_settlements || [])];
      if (this.ancientCivs && this.ancientCivs.europe_late_antique_settlements && yr >= 250 && yr <= 950) {
        inpList.push(...this.ancientCivs.europe_late_antique_settlements);
      }
      for (const s of inpList) {
        const [sx, sy] = this.gridToScreen(s.gx, s.gy);
        if (!Number.isFinite(sx) || sx < 10 || sx > W - 10 || sy < 10 || sy > H - 10) continue;
        const r = Math.max(2.2, Math.min(5.5, 1.8 + Math.log10(Math.max(1, s.pop_k)) * 1.4));
        ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
        ctx.beginPath(); ctx.arc(sx, sy, r * 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // 3. 74 Chronicle-Attrition Dark-Window Battles (zoom-gated >= 2.6 so macro overview stays clean!)
    if (this.opts.darkBattles && this.darkBattles && this.zoom >= 2.6 && this.darkBattles.inpainted_battles) {
      for (const db of this.darkBattles.inpainted_battles) {
        if (Math.abs(yr - db.year) > 160) continue;
        const [sx, sy] = this.gridToScreen(db.gx, db.gy);
        if (!Number.isFinite(sx) || sx < 14 || sx > W - 14 || sy < 14 || sy > H - 14) continue;
        ctx.fillStyle = "rgba(244, 63, 94, 0.28)";
        ctx.beginPath(); ctx.arc(sx, sy, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fb7185";
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 5, sy);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }

    // 4. 9 Enigmatic & Partially Recorded Ancient Civilizations (Boundary-Constrained Horizons)
    if (this.opts.ancientCivs && this.ancientCivs && this.ancientCivs.civilizations) {
      for (const civ of this.ancientCivs.civilizations) {
        if (yr < civ.y0 - 300 || yr > civ.y1 + 300) continue;
        const [sx, sy] = ll2s(civ.lat, civ.lon);
        if (!Number.isFinite(sx) || sx < 20 || sx > W - 20 || sy < 20 || sy > H - 20) continue;
        ctx.fillStyle = "rgba(250, 204, 21, 0.26)";
        ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(sx, sy, 6.2, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, Math.PI * 2); ctx.fill();
        if (this.opts.labels) {
          ctx.font = "700 10px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 3.0; ctx.strokeStyle = "rgba(6, 10, 16, 0.90)";
          ctx.strokeText("✦ " + civ.name.split("(")[0].trim(), sx, sy - 11);
          ctx.fillStyle = "#fef08a";
          ctx.fillText("✦ " + civ.name.split("(")[0].trim(), sx, sy - 11);
          ctx.textAlign = "left";
        }
      }
    }
    ctx.restore();
  }

  drawCityAnchors(ctx, W, H) {
    if (!this.cityFeatures || this.zoom < 95) return;
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const g = this.world.grid;
    const degPerCol = (g.lon1 - g.lon0) / (g.cols - 1);
    const degPerRow = (g.lat1 - g.lat0) / (g.rows - 1);
    const llToScr = (lat, lon) => this.gridToScreen((lon - g.lon0) / degPerCol, (lat - g.lat0) / degPerRow);
    const tiltSin = (this.tiltDeg && this.tiltDeg < 89 && this.projection !== "globe") ? Math.sin(this.tiltDeg * Math.PI / 180) : 1.0;

    ctx.save();
    for (const cm of Object.values(this.cityFeatures)) {
      const [cxS, cyS] = llToScr(cm.lat, cm.lon);
      if (!Number.isFinite(cxS) || cxS < -900 || cxS > W + 900 || cyS < -900 || cyS > H + 900) continue;
      const mPerLon = 111320 * Math.cos(cm.lat * Math.PI / 180);
      const [pxE] = llToScr(cm.lat, cm.lon + 100 / mPerLon);
      const pxPer100m = Math.abs(pxE - cxS);
      if (pxPer100m < 1.2) continue;

      for (const f of (cm.f || [])) {
        const [ft, dx100, dy100, angDeg, rad100, fy] = f;
        if (yr < fy) continue;
        const fLat = cm.lat + (dy100 * 100) / 111320;
        const fLon = cm.lon + (dx100 * 100) / mPerLon;
        const [sx, sy] = llToScr(fLat, fLon);
        if (!Number.isFinite(sx) || sx < -220 || sx > W + 220 || sy < -220 || sy > H + 220) continue;
        const rPx = Math.max(3, rad100 * pxPer100m);

        ctx.save();
        ctx.translate(Math.round(sx), Math.round(sy));
        ctx.scale(1, tiltSin);
        ctx.rotate(-angDeg * Math.PI / 180);

        if (ft === 0) {
          // Real Airport Runway at exact heading & length!
          const rw = Math.max(4, Math.min(12, rPx * 0.12));
          ctx.fillStyle = "rgba(68, 102, 54, 0.72)";
          ctx.fillRect(-rPx * 1.06, -rw * 2.8, rPx * 2.12, rw * 5.6);
          ctx.fillStyle = "#3f464e";
          ctx.fillRect(-rPx, -rw * 0.5, rPx * 2, rw);
          // Pale centerline & threshold stripes
          ctx.strokeStyle = "rgba(235, 235, 228, 0.85)";
          ctx.lineWidth = Math.max(1, rw * 0.16);
          ctx.setLineDash([Math.max(3, rPx * 0.08), Math.max(3, rPx * 0.08)]);
          ctx.beginPath(); ctx.moveTo(-rPx * 0.92, 0); ctx.lineTo(rPx * 0.92, 0); ctx.stroke();
          ctx.setLineDash([]);
          // Terminal concourse building beside runway
          ctx.fillStyle = "#dad8d0";
          ctx.fillRect(-rPx * 0.25, rw * 1.1, rPx * 0.5, rw * 1.1);
        } else if (ft === 1 || ft === 9) {
          // Real Industrial Estate / Rail Yard (asphalt apron + bright flat-roofed warehouse sheds!)
          ctx.fillStyle = ft === 9 ? "rgba(134, 114, 88, 0.78)" : "rgba(116, 120, 116, 0.78)";
          ctx.fillRect(-rPx * 0.9, -rPx * 0.65, rPx * 1.8, rPx * 1.3);
          ctx.fillStyle = "#dcdbd4";
          const cols = Math.max(2, Math.min(4, Math.round(rPx / 12)));
          const sw = (rPx * 1.5) / cols;
          for (let i = 0; i < cols; i++) {
            ctx.fillRect(-rPx * 0.75 + i * sw + 1.5, -rPx * 0.45, sw - 3, rPx * 0.36);
            ctx.fillRect(-rPx * 0.75 + i * sw + 1.5, rPx * 0.08, sw - 3, rPx * 0.36);
          }
        } else if (ft === 3 || ft === 7 || ft === 8) {
          // Real Major Park / Botanical Garden / Golf Course / Cemetery
          ctx.fillStyle = ft === 7 ? "rgba(68, 126, 58, 0.82)" : (ft === 8 ? "rgba(86, 110, 74, 0.78)" : "rgba(44, 92, 42, 0.82)");
          ctx.beginPath(); ctx.ellipse(0, 0, rPx, rPx * 0.74, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(30, 68, 30, 0.72)";
          ctx.beginPath(); ctx.ellipse(-rPx * 0.28, -rPx * 0.14, rPx * 0.36, rPx * 0.28, 0, 0, Math.PI * 2); ctx.fill();
        } else if (ft === 4) {
          // Real Oval Stadium / Sports Complex / Racecourse
          ctx.fillStyle = "#d4d2ca";
          ctx.beginPath(); ctx.ellipse(0, 0, rPx, rPx * 0.72, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#3c9844";
          ctx.beginPath(); ctx.ellipse(0, 0, rPx * 0.64, rPx * 0.44, 0, 0, Math.PI * 2); ctx.fill();
        } else if (ft === 5 || ft === 6) {
          // Real University Campus / Major Hospital (green quadrangle + institutional blocks)
          ctx.fillStyle = "rgba(74, 110, 64, 0.78)";
          ctx.fillRect(-rPx * 0.85, -rPx * 0.68, rPx * 1.7, rPx * 1.36);
          ctx.fillStyle = ft === 6 ? "#e8e6e0" : "#cfc4ac";
          ctx.fillRect(-rPx * 0.62, -rPx * 0.44, rPx * 0.50, rPx * 0.88);
          ctx.fillRect(rPx * 0.12, -rPx * 0.44, rPx * 0.50, rPx * 0.88);
        } else if (ft === 2) {
          // Real Commercial / Retail Hub
          ctx.fillStyle = "rgba(218, 216, 208, 0.76)";
          ctx.fillRect(-rPx * 0.8, -rPx * 0.6, rPx * 1.6, rPx * 1.2);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Returns true if (gx, gy) falls inside any flagship city_hf core tile (so genuine additions never clash with city_hf!)
  isInsideCityHfGrid(gx, gy) {
    if (!this.cityHfIndex || !this.cityHfIndex.cities) return false;
    for (const meta of Object.values(this.cityHfIndex.cities)) {
      if (gx >= meta.gx0 && gx <= meta.gx1 && gy >= meta.gy0 && gy <= meta.gy1) return true;
    }
    return false;
  }

  // Collect up to 8 nearest visible genuine world monuments & outer-city OSM features (STRICTLY outside city_hf cores!)
  // Passed to gl_terrain.js so they render on the exact same world-aligned pixel-art heightfield grid with 3D extrusion!
  getActivePixelFeatures(yr, W, H) {
    if (this.zoom < 90 || !this.world || !this.world.grid) return [];
    const g = this.world.grid;
    const degPerCol = (g.lon1 - g.lon0) / (g.cols - 1);
    const degPerRow = (g.lat1 - g.lat0) / (g.rows - 1);
    const llToGrid = (lat, lon) => [(lon - g.lon0) / degPerCol, (lat - g.lat0) / degPerRow];

    // Genuine world monuments outside flagship city_hf tiles (Rome/London/Paris/Athens/Constantinople/Beijing live in city_hf!)
    if (!this._genuinePixelMonuments) {
      this._genuinePixelMonuments = [
        // EGYPT (GIZA, SAQQARA, DAHSHUR, MEMPHIS, KARNAK)
        { lat: 29.9792, lon: 31.1342, fy: -2560, rM: 115, rot: 0.0, kindId: 1, styleId: 1 },
        { lat: 29.9760, lon: 31.1308, fy: -2530, rM: 108, rot: 0.0, kindId: 1, styleId: 1 },
        { lat: 29.9725, lon: 31.1283, fy: -2510, rM: 54,  rot: 0.0, kindId: 1, styleId: 1 },
        { lat: 29.9753, lon: 31.1376, fy: -2530, rM: 38,  rot: 0.0, kindId: 8, styleId: 1 },
        { lat: 29.8713, lon: 31.2165, fy: -2670, rM: 68,  rot: 0.0, kindId: 2, styleId: 0 },
        { lat: 29.8088, lon: 31.2061, fy: -2590, rM: 110, rot: 0.0, kindId: 1, styleId: 2 },
        { lat: 29.7903, lon: 31.2092, fy: -2600, rM: 94,  rot: 0.0, kindId: 1, styleId: 1 },
        { lat: 29.8490, lon: 31.2530, fy: -3000, rM: 145, rot: 0.08, kindId: 4, styleId: 0 },
        { lat: 25.7188, lon: 32.6573, fy: -2000, rM: 165, rot: -0.35, kindId: 4, styleId: 0 },
        // MESOPOTAMIA & NEAR EAST
        { lat: 30.9627, lon: 46.1031, fy: -2100, rM: 62,  rot: 0.55, kindId: 3, styleId: 0, eraFlag: 0 },
        { lat: 32.5363, lon: 44.4209, fy: -1800, rM: 92,  rot: 0.18, kindId: 3, styleId: 0, eraFlag: 1 },
        { lat: 29.9352, lon: 52.8915, fy: -518,  rM: 165, rot: 0.25, kindId: 4, styleId: 1 },
        { lat: 31.7781, lon: 35.2354, fy: -950,  rM: 135, rot: 0.12, kindId: 4, styleId: 2, domeYr: 691 },
        // EUROPE (outside city_hf)
        { lat: 51.1789, lon: -1.8262, fy: -2500, rM: 52,  rot: 0.0,  kindId: 7, styleId: 0 },
        { lat: 37.1761, lon: -3.5881, fy: 1238,  rM: 130, rot: -0.22, kindId: 4, styleId: 3 },
        // ASIA (outside city_hf)
        { lat: 13.4125, lon: 103.8670, fy: 1150, rM: 460, rot: 0.0,  kindId: 5, styleId: 0 },
        { lat: 27.1751, lon: 78.0421,  fy: 1648, rM: 165, rot: 0.0,  kindId: 6, styleId: 0 },
        { lat: -7.6079, lon: 110.2038, fy: 800,  rM: 64,  rot: 0.0,  kindId: 2, styleId: 2 },
        // AMERICAS
        { lat: 19.6923, lon: -98.8435, fy: 200,  rM: 112, rot: 0.27, kindId: 2, styleId: 1 },
        { lat: 19.6997, lon: -98.8437, fy: 200,  rM: 74,  rot: 0.27, kindId: 2, styleId: 1 },
        { lat: 20.6830, lon: -88.5686, fy: 800,  rM: 48,  rot: 0.30, kindId: 2, styleId: 1 },
        { lat: 19.4350, lon: -99.1313, fy: 1325, rM: 88,  rot: 0.12, kindId: 2, styleId: 1 },
        { lat: 38.6606, lon: -90.0621, fy: 1050, rM: 140, rot: 0.0,  kindId: 3, styleId: 1 },
      ];
    }

    const out = [];
    const cx = W * 0.5, cy = H * 0.5;
    for (const m of this._genuinePixelMonuments) {
      if (yr < m.fy) continue;
      const [gx, gy] = llToGrid(m.lat, m.lon);
      if (this.isInsideCityHfGrid(gx, gy)) continue;
      const [sx, sy] = this.gridToScreen(gx, gy);
      if (!Number.isFinite(sx) || sx < -260 || sx > W + 260 || sy < -260 || sy > H + 260) continue;
      const cosLat = Math.max(0.2, Math.cos(m.lat * Math.PI / 180));
      const rGx = (m.rM / (111320 * cosLat)) / degPerCol;
      const rGy = (m.rM / 111320) / Math.abs(degPerRow);
      const eraFlag = m.domeYr !== undefined ? (yr >= m.domeYr ? 1.0 : 0.0) : (m.eraFlag || 0.0);
      out.push({ gx, gy, rGx, rGy, kindId: m.kindId, rot: m.rot || 0, styleId: m.styleId || 0, eraFlag, dist2: (sx - cx) ** 2 + (sy - cy) ** 2 });
    }

    // Legacy outer-city cityFeatures & proxy monument boxes disabled (keep ONLY genuine named wonders + real city_hf!)

    if (out.length > 8) {
      out.sort((a, b) => a.dist2 - b.dist2);
      return out.slice(0, 8);
    }
    return out;
  }

  drawGreatMonuments(ctx, W, H, drawShapes = false) {
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const g = this.world.grid;
    const degPerCol = (g.lon1 - g.lon0) / (g.cols - 1);
    const degPerRow = (g.lat1 - g.lat0) / (g.rows - 1);
    const llToScr = (lat, lon) => this.gridToScreen((lon - g.lon0) / degPerCol, (lat - g.lat0) / degPerRow);
    // Measure exact pixels per 100 meters at Rome's latitude so every monument scales at 100% TRUE geographic size!
    const monuments = [
      // ROME
      { name: "Colosseum", kind: "colosseum", lat: 41.8902, lon: 12.4922, fy: 80, rM: 95, rot: -0.22 },
      { name: "Circus Maximus", kind: "circus", lat: 41.8859, lon: 12.4854, fy: -300, rM: 285, rot: 0.62 },
      { name: "Pantheon", kind: "pantheon", lat: 41.8986, lon: 12.4769, fy: 125, rM: 42, rot: 0.0 },
      { name: "Roman Forum", kind: "forum", lat: 41.8925, lon: 12.4853, fy: -500, rM: 125, rot: -0.45 },
      { name: "Baths of Caracalla", kind: "baths", lat: 41.8790, lon: 12.4924, fy: 216, rM: 155, rot: -0.58 },
      { name: "Castel Sant'Angelo", kind: "castel", lat: 41.9031, lon: 12.4663, fy: 139, rM: 58, rot: 0.15 },
      { name: "St. Peter's Basilica", kind: "stpeters", lat: 41.9022, lon: 12.4539, fy: 330, rM: 135, rot: 0.05 },
      // CONSTANTINOPLE
      { name: "Hagia Sophia", kind: "hagiasophia", lat: 41.0086, lon: 28.9802, fy: 537, rM: 68, rot: 0.55 },
      { name: "Hippodrome", kind: "circus", lat: 41.0063, lon: 28.9756, fy: 203, rM: 215, rot: 0.52 },
      // ATHENS
      { name: "Parthenon", kind: "temple", lat: 37.9715, lon: 23.7257, fy: -438, rM: 52, rot: -0.20 },
      // EGYPT (GIZA, SAQQARA, DAHSHUR, MEMPHIS, THEBES/KARNAK)
      { name: "Great Pyramid of Khufu", kind: "pyramid", lat: 29.9792, lon: 31.1342, fy: -2560, rM: 115, rot: 0.0 },
      { name: "Pyramid of Khafre", kind: "pyramid", lat: 29.9760, lon: 31.1308, fy: -2530, rM: 108, rot: 0.0 },
      { name: "Pyramid of Menkaure", kind: "pyramid", lat: 29.9725, lon: 31.1283, fy: -2510, rM: 54, rot: 0.0 },
      { name: "Great Sphinx", kind: "sphinx", lat: 29.9753, lon: 31.1376, fy: -2530, rM: 38, rot: 0.0 },
      { name: "Step Pyramid of Djoser (Saqqara)", kind: "step_pyramid", lat: 29.8713, lon: 31.2165, fy: -2670, rM: 68, rot: 0.0 },
      { name: "Red Pyramid (Dahshur)", kind: "pyramid", lat: 29.8088, lon: 31.2061, fy: -2590, rM: 110, rot: 0.0 },
      { name: "Bent Pyramid (Dahshur)", kind: "pyramid", lat: 29.7903, lon: 31.2092, fy: -2600, rM: 94, rot: 0.0 },
      { name: "Memphis (Temple of Ptah)", kind: "temple", lat: 29.8490, lon: 31.2530, fy: -3000, rM: 145, rot: 0.08 },
      { name: "Karnak Temple Complex", kind: "temple", lat: 25.7188, lon: 32.6573, fy: -2000, rM: 165, rot: -0.35 },
      // MESOPOTAMIA & NEAR EAST
      { name: "Great Ziggurat of Ur", kind: "ziggurat", lat: 30.9627, lon: 46.1031, fy: -2100, rM: 62, rot: 0.55 },
      { name: "Babylon (Etemenanki)", kind: "ziggurat", lat: 32.5363, lon: 44.4209, fy: -1800, rM: 92, rot: 0.18 },
      { name: "Persepolis", kind: "palace", lat: 29.9352, lon: 52.8915, fy: -518, rM: 165, rot: 0.25 },
      { name: "Temple Mount / Dome of the Rock", kind: "temple", lat: 31.7781, lon: 35.2354, fy: -950, rM: 135, rot: 0.12 },
      // EUROPE & BRITAIN
      { name: "Tower of London", kind: "castle", lat: 51.5081, lon: -0.0759, fy: 1078, rM: 75, rot: 0.08 },
      { name: "Notre-Dame de Paris", kind: "cathedral", lat: 48.8530, lon: 2.3499, fy: 1163, rM: 65, rot: -0.42 },
      { name: "Stonehenge", kind: "stonehenge", lat: 51.1789, lon: -1.8262, fy: -2500, rM: 52, rot: 0.0 },
      { name: "Alhambra", kind: "palace", lat: 37.1761, lon: -3.5881, fy: 1238, rM: 130, rot: -0.22 },
      // ASIA
      { name: "Forbidden City", kind: "palace", lat: 39.9163, lon: 116.3972, fy: 1420, rM: 390, rot: 0.0 },
      { name: "Angkor Wat", kind: "angkor", lat: 13.4125, lon: 103.8670, fy: 1150, rM: 460, rot: 0.0 },
      { name: "Taj Mahal", kind: "taj", lat: 27.1751, lon: 78.0421, fy: 1648, rM: 165, rot: 0.0 },
      { name: "Borobudur", kind: "step_pyramid", lat: -7.6079, lon: 110.2038, fy: 800, rM: 64, rot: 0.0 },
      // AMERICAS
      { name: "Pyramid of the Sun (Teotihuacan)", kind: "step_pyramid", lat: 19.6923, lon: -98.8435, fy: 200, rM: 112, rot: 0.27 },
      { name: "Pyramid of the Moon (Teotihuacan)", kind: "step_pyramid", lat: 19.6997, lon: -98.8437, fy: 200, rM: 74, rot: 0.27 },
      { name: "Chichen Itza (El Castillo)", kind: "step_pyramid", lat: 20.6830, lon: -88.5686, fy: 800, rM: 48, rot: 0.30 },
      { name: "Tenochtitlan (Templo Mayor)", kind: "ziggurat", lat: 19.4350, lon: -99.1313, fy: 1325, rM: 88, rot: 0.12 },
      { name: "Cahokia (Monks Mound)", kind: "ziggurat", lat: 38.6606, lon: -90.0621, fy: 1050, rM: 140, rot: 0.0 },
    ];

    // Paris arrondissement number labels & dashed ellipse ring removed per user request

    ctx.save();
    ctx.font = "700 10px Inter, system-ui, sans-serif";
    for (const m of monuments) {
      if (yr < m.fy) continue;
      const [sx, sy] = llToScr(m.lat, m.lon);
      if (!Number.isFinite(sx) || sx < -260 || sx > W + 260 || sy < -260 || sy > H + 260) continue;
      const [sxE, syE] = llToScr(m.lat, m.lon + (m.rM / (111320 * Math.cos(m.lat * Math.PI / 180))));
      const rPx = Math.max(4, Math.hypot(sxE - sx, syE - sy));
      if (rPx < 4.5) continue;

      if (!drawShapes) {
        if (rPx >= 10) {
          ctx.fillStyle = "rgba(12, 10, 8, 0.86)";
          ctx.fillText(m.name, Math.round(sx + rPx * 0.6 + 5), Math.round(sy + 4));
          ctx.fillStyle = "#fef3c7";
          ctx.fillText(m.name, Math.round(sx + rPx * 0.6 + 4), Math.round(sy + 3));
        }
        continue;
      }

      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy));
      ctx.rotate(m.rot || 0);

      if (m.kind === "colosseum") {
        const ruined = yr >= 550;
        // Ground shadow
        ctx.fillStyle = "rgba(18, 14, 10, 0.36)";
        ctx.beginPath(); ctx.ellipse(rPx * 0.14, rPx * 0.14, rPx * 1.04, rPx * 0.84, 0, 0, Math.PI * 2); ctx.fill();
        // Outer travertine stone arcade ring
        ctx.fillStyle = "#dfd3b6";
        ctx.beginPath(); ctx.ellipse(0, 0, rPx, rPx * 0.80, 0, 0, Math.PI * 2); ctx.fill();
        // Shaded SE outer facade & radial seating bays
        ctx.strokeStyle = "#8a7b5e"; ctx.lineWidth = Math.max(1.2, rPx * 0.08);
        ctx.beginPath(); ctx.ellipse(0, 0, rPx * 0.94, rPx * 0.74, 0, ruined ? 0.3 : 0, ruined ? Math.PI * 1.45 : Math.PI * 2); ctx.stroke();
        // Tiered cavea seating
        ctx.fillStyle = "#c4b494";
        ctx.beginPath(); ctx.ellipse(0, 0, rPx * 0.82, rPx * 0.64, 0, 0, Math.PI * 2); ctx.fill();
        // Radial vault spokes
        ctx.strokeStyle = "rgba(74, 62, 46, 0.45)"; ctx.lineWidth = Math.max(0.8, rPx * 0.03);
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * rPx * 0.46, Math.sin(ang) * rPx * 0.34);
          ctx.lineTo(Math.cos(ang) * rPx * 0.96, Math.sin(ang) * rPx * 0.76);
          ctx.stroke();
        }
        // Central sunlit arena sand oval (or hypogeum ruins in medieval+)
        ctx.fillStyle = ruined ? "#8c8369" : "#e8d29c";
        ctx.beginPath(); ctx.ellipse(0, 0, rPx * 0.48, rPx * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      } else if (m.kind === "circus") {
        const ruined = yr >= 560;
        const w = rPx * 1.85, h = rPx * 0.46;
        // Sunken earthen valley with muted terraced stone walls (blends naturally into terrain, zero cartoon green pill!)
        ctx.fillStyle = ruined ? "rgba(92, 106, 68, 0.72)" : "#c4b698";
        ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.48); ctx.fill();
        ctx.strokeStyle = "rgba(64, 58, 44, 0.55)"; ctx.lineWidth = Math.max(1.0, rPx * 0.04);
        ctx.stroke();
        ctx.fillStyle = ruined ? "rgba(118, 126, 84, 0.72)" : "#d8c494";
        ctx.beginPath(); ctx.roundRect(-w * 0.42, -h * 0.34, w * 0.84, h * 0.68, h * 0.34); ctx.fill();
        if (!ruined) {
          ctx.fillStyle = "#a89878";
          ctx.fillRect(-w * 0.28, -h * 0.06, w * 0.56, h * 0.12);
          ctx.fillStyle = "#ece4ce";
          ctx.fillRect(-2, -2, 4, 4);
        }
      } else if (m.kind === "pantheon") {
        // SE Shadow
        ctx.fillStyle = "rgba(18, 14, 10, 0.38)";
        ctx.beginPath(); ctx.arc(rPx * 0.18, rPx * 0.18, rPx, 0, Math.PI * 2); ctx.fill();
        // North columned portico
        ctx.fillStyle = "#c96e48";
        ctx.fillRect(-rPx * 0.75, -rPx * 1.55, rPx * 1.5, rPx * 0.68);
        ctx.fillStyle = "#e8dfc8";
        ctx.fillRect(-rPx * 0.75, -rPx * 1.55, rPx * 1.5, rPx * 0.16);
        // Circular marble rotunda + lead-grey dome + central oculus
        ctx.fillStyle = "#d9ceb2";
        ctx.beginPath(); ctx.arc(0, 0, rPx, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#a89f8e";
        ctx.beginPath(); ctx.arc(0, 0, rPx * 0.78, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#26221e";
        ctx.beginPath(); ctx.arc(0, 0, rPx * 0.20, 0, Math.PI * 2); ctx.fill();
      } else if (m.kind === "forum") {
        const ruined = yr >= 550;
        const w = rPx * 1.6, h = rPx * 0.82;
        ctx.fillStyle = ruined ? "rgba(148, 142, 114, 0.65)" : "#e3d8bc";
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        // Colonnaded Basilica Julia & Temple of Saturn roofs
        ctx.fillStyle = ruined ? "#b8ad92" : "#c76842";
        ctx.fillRect(-w * 0.44, -h * 0.44, w * 0.56, h * 0.24);
        ctx.fillRect(-w * 0.36, h * 0.18, w * 0.62, h * 0.26);
        ctx.fillStyle = "#f2ead6";
        ctx.fillRect(w * 0.22, -h * 0.38, w * 0.22, h * 0.36);
      } else if (m.kind === "baths") {
        const ruined = yr >= 540;
        const w = rPx * 1.4, h = rPx * 1.1;
        ctx.fillStyle = ruined ? "#8d8a6c" : "#d8ccb0";
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.fillStyle = ruined ? "#a89b7e" : "#c46844";
        ctx.fillRect(-w * 0.34, -h * 0.32, w * 0.68, h * 0.64);
        if (!ruined) {
          ctx.fillStyle = "#4898b8";
          ctx.fillRect(-w * 0.16, -h * 0.24, w * 0.32, h * 0.18);
        }
      } else if (m.kind === "castel") {
        // Hadrian's circular drum + (after 1500) pentagonal papal star bastion!
        if (yr >= 1500) {
          ctx.fillStyle = "#a89a82";
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            ctx.lineTo(Math.cos(a) * rPx * 1.25, Math.sin(a) * rPx * 1.25);
          }
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "#d9ccb0";
        ctx.beginPath(); ctx.arc(0, 0, rPx * 0.78, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#b85c3a";
        ctx.beginPath(); ctx.arc(0, 0, rPx * 0.42, 0, Math.PI * 2); ctx.fill();
      } else if (m.kind === "stpeters") {
        const isRen = yr >= 1506;
        // Bernini's Oval Colonnade Piazza (1656+)
        if (yr >= 1656) {
          ctx.strokeStyle = "#e6dcc2"; ctx.lineWidth = Math.max(2, rPx * 0.14);
          ctx.beginPath(); ctx.ellipse(rPx * 0.95, 0, rPx * 0.68, rPx * 0.85, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#d8cdb2";
          ctx.beginPath(); ctx.ellipse(rPx * 0.95, 0, rPx * 0.56, rPx * 0.72, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Nave & Transept
        ctx.fillStyle = isRen ? "#e5dcc4" : "#c46842";
        ctx.fillRect(-rPx * 0.85, -rPx * 0.32, rPx * 1.4, rPx * 0.64);
        ctx.fillRect(-rPx * 0.35, -rPx * 0.78, rPx * 0.52, rPx * 1.56);
        // Michelangelo's Great Dome
        if (isRen) {
          ctx.fillStyle = "#8a96a0";
          ctx.beginPath(); ctx.arc(-rPx * 0.12, 0, rPx * 0.36, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f2ead6";
          ctx.beginPath(); ctx.arc(-rPx * 0.12, 0, rPx * 0.12, 0, Math.PI * 2); ctx.fill();
        }
      } else if (m.kind === "hagiasophia") {
        ctx.fillStyle = "#d68666";
        ctx.fillRect(-rPx * 0.85, -rPx * 0.72, rPx * 1.7, rPx * 1.44);
        ctx.fillStyle = "#8c969e";
        ctx.beginPath(); ctx.arc(0, 0, rPx * 0.48, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-rPx * 0.44, 0, rPx * 0.30, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(rPx * 0.44, 0, rPx * 0.30, 0, Math.PI * 2); ctx.fill();
        if (yr >= 1453) {
          ctx.fillStyle = "#f0ead8";
          for (const [mx, my] of [[-0.9, -0.8], [0.9, -0.8], [-0.9, 0.8], [0.9, 0.8]]) {
            ctx.beginPath(); ctx.arc(mx * rPx, my * rPx, Math.max(2, rPx * 0.10), 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (m.kind === "pyramid") {
        // Ground shadow + iconic NW-lit 4-facet limestone pyramid!
        ctx.fillStyle = "rgba(38, 28, 16, 0.34)";
        ctx.beginPath(); ctx.moveTo(-rPx * 0.6, rPx); ctx.lineTo(rPx, -rPx * 0.6); ctx.lineTo(rPx * 1.45, rPx * 1.45); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#f2e2b8"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-rPx, -rPx); ctx.lineTo(rPx, -rPx); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#e0cb9a"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-rPx, -rPx); ctx.lineTo(-rPx, rPx); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#bfa676"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rPx, -rPx); ctx.lineTo(rPx, rPx); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#987f52"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-rPx, rPx); ctx.lineTo(rPx, rPx); ctx.closePath(); ctx.fill();
      } else if (m.kind === "step_pyramid" || m.kind === "ziggurat") {
        const tiers = m.kind === "step_pyramid" ? 5 : 4;
        const baseC = m.kind === "ziggurat" ? ["#b99a6c", "#cdb082", "#dec496", "#eee0bc"] : ["#b89f74", "#c9b288", "#d9c59c", "#e8d6b0", "#f3e5c4"];
        for (let t = 0; t < tiers; t++) {
          const s = rPx * (1.0 - t * 0.17);
          ctx.fillStyle = "rgba(30, 22, 14, 0.28)";
          ctx.fillRect(-s + 1.5, -s + 1.5, s * 2, s * 2);
          ctx.fillStyle = baseC[t % baseC.length];
          ctx.fillRect(-s, -s, s * 2, s * 2);
        }
      } else if (m.kind === "sphinx") {
        ctx.fillStyle = "#c9b082";
        ctx.fillRect(-rPx * 0.9, -rPx * 0.28, rPx * 1.8, rPx * 0.56);
        ctx.fillStyle = "#ead8ae";
        ctx.fillRect(rPx * 0.35, -rPx * 0.34, rPx * 0.52, rPx * 0.68);
      } else if (m.kind === "angkor") {
        // Outer moat + concentric Khmer sandstone galleries + 5 lotus towers
        ctx.fillStyle = "#2b678e";
        ctx.fillRect(-rPx, -rPx * 0.84, rPx * 2, rPx * 1.68);
        ctx.fillStyle = "#5c7d48";
        ctx.fillRect(-rPx * 0.78, -rPx * 0.64, rPx * 1.56, rPx * 1.28);
        ctx.fillStyle = "#b8a88a";
        ctx.fillRect(-rPx * 0.48, -rPx * 0.40, rPx * 0.96, rPx * 0.80);
        ctx.fillStyle = "#dfd2b4";
        for (const [qx, qy] of [[0, 0], [-0.26, -0.22], [0.26, -0.22], [-0.26, 0.22], [0.26, 0.22]]) {
          ctx.fillRect(qx * rPx - rPx * 0.07, qy * rPx - rPx * 0.07, rPx * 0.14, rPx * 0.14);
        }
      } else if (m.kind === "palace") {
        // Walled imperial courtyard palace (Forbidden City / Persepolis / Alhambra)
        ctx.fillStyle = "#a85242";
        ctx.fillRect(-rPx * 0.86, -rPx, rPx * 1.72, rPx * 2);
        ctx.fillStyle = "#dfd4b8";
        ctx.fillRect(-rPx * 0.74, -rPx * 0.86, rPx * 1.48, rPx * 1.72);
        ctx.fillStyle = "#d9a848";
        ctx.fillRect(-rPx * 0.42, -rPx * 0.58, rPx * 0.84, rPx * 0.32);
        ctx.fillRect(-rPx * 0.38, -rPx * 0.10, rPx * 0.76, rPx * 0.30);
        ctx.fillRect(-rPx * 0.42, rPx * 0.34, rPx * 0.84, rPx * 0.28);
      } else if (m.kind === "taj") {
        // Charbagh Mughal garden + white marble plinth & central onion dome
        ctx.fillStyle = "#487440";
        ctx.fillRect(-rPx * 0.78, -rPx, rPx * 1.56, rPx * 2);
        ctx.fillStyle = "#5ba4c9";
        ctx.fillRect(-rPx * 0.06, -rPx * 0.9, rPx * 0.12, rPx * 1.4);
        ctx.fillStyle = "#f4f2ec";
        ctx.fillRect(-rPx * 0.46, -rPx * 0.92, rPx * 0.92, rPx * 0.54);
        ctx.beginPath(); ctx.arc(0, -rPx * 0.65, rPx * 0.18, 0, Math.PI * 2); ctx.fill();
      } else if (m.kind === "stonehenge") {
        ctx.strokeStyle = "#567046"; ctx.lineWidth = Math.max(1.5, rPx * 0.10);
        ctx.beginPath(); ctx.arc(0, 0, rPx * 0.92, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#c8c6bc";
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.fillRect(Math.cos(a) * rPx * 0.44 - 1.5, Math.sin(a) * rPx * 0.44 - 1.5, 3, 3);
        }
      } else if (m.kind === "temple") {
        ctx.fillStyle = "#ebe3cc";
        ctx.fillRect(-rPx, -rPx * 0.52, rPx * 2, rPx * 1.04);
        ctx.fillStyle = yr >= 1687 ? "#b5ac94" : "#d8ceba";
        ctx.fillRect(-rPx * 0.82, -rPx * 0.34, rPx * 1.64, rPx * 0.68);
      } else if (m.kind === "castle" || m.kind === "cathedral") {
        ctx.fillStyle = "#948d82";
        ctx.fillRect(-rPx * 0.85, -rPx * 0.55, rPx * 1.7, rPx * 1.1);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(-rPx * 0.35, -rPx * 0.35, rPx * 0.7, rPx * 0.7);
      }
      ctx.restore();
      if (this.opts.labels && rPx >= 7) {
        ctx.fillStyle = "rgba(12, 10, 8, 0.86)";
        ctx.fillText(m.name, Math.round(sx + rPx * 0.7 + 5), Math.round(sy + 4));
        ctx.fillStyle = "#fef3c7";
        ctx.fillText(m.name, Math.round(sx + rPx * 0.7 + 4), Math.round(sy + 3));
      }
    }
    ctx.restore();
  }

  drawMetroLabelsOnly(ctx, W, H) {
    const cr = this.cityRasterIndex;
    if (!cr || !cr.cities) return;
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const z = this.zoom;
    ctx.save();
    ctx.font = "600 9.5px Inter, system-ui, sans-serif";
    const placed = [];
    for (const [ckey, meta] of Object.entries(cr.cities)) {
      const [sxC, syC] = this.gridToScreen(meta.cgx, meta.cgy);
      if (!Number.isFinite(sxC) || sxC < -900 || sxC > W + 900 || syC < -900 || syC > H + 900) continue;
      for (const tw of (meta.towns || [])) {
        if (tw.kind === "suburb" && yr < 1850) continue;
        const [tx, ty] = this.gridToScreen(tw.gx, tw.gy);
        if (tx < -20 || tx > W + 20 || ty < -20 || ty > H + 20) continue;
        if (placed.some(([px, py]) => Math.abs(px - tx) < 82 && Math.abs(py - ty) < 16)) continue;
        placed.push([tx, ty]);
        ctx.fillStyle = "rgba(10, 12, 16, 0.82)";
        ctx.fillText(tw.name, Math.round(tx + 5), Math.round(ty + 3));
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(tw.name, Math.round(tx + 4), Math.round(ty + 2));
      }
      // Subtle historic core landmark labels at very close zoom (>= 380x)
      const cGraph = z >= 380 && this.cityGraphs ? this.cityGraphs.get(ckey) : null;
      if (cGraph && cGraph.nodes) {
        const g = this.world.grid;
        const rad = { rome: 0.0042, paris: 0.0040, constantinople: 0.0060 }[ckey] || 0.0055;
        const dGx = (rad * 1.4) / Math.abs((g.lon1 - g.lon0) / (g.cols - 1));
        const dGy = rad / Math.abs((g.lat1 - g.lat0) / (g.rows - 1));
        for (const ln of cGraph.nodes) {
          if (ln.kind === "home" || ln.kind === "field") continue;
          const [lx, ly] = this.gridToScreen(meta.cgx + ln.x * 0.78 * dGx, meta.cgy - ln.y * 0.78 * dGy);
          if (lx < -20 || lx > W + 20 || ly < -20 || ly > H + 20) continue;
          ctx.fillStyle = "rgba(12, 10, 8, 0.85)";
          ctx.fillText(ln.label, Math.round(lx + 5), Math.round(ly + 3));
          ctx.fillStyle = "#fef3c7";
          ctx.fillText(ln.label, Math.round(lx + 4), Math.round(ly + 2));
        }
      }
    }
    ctx.restore();
  }

  drawMetroCorridors(ctx, W, H) {
    const mc = this.metroCorridors;
    if (!mc || !mc.cities) return;
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : 1500);
    const z = this.zoom;
    const lwBase = Math.max(0.9, Math.min(3.4, Math.log1p(z) * 0.42));
    const drawnKeys = new Set();

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const nd of this.world.nodes) {
      if (nd.fy != null && yr < nd.fy) continue;
      if (nd.ty != null && yr > nd.ty) continue;
      const nmL = nd.name.toLowerCase();
      const canon = mc.aliases ? mc.aliases[nmL] : nmL;
      if (!canon || drawnKeys.has(canon)) continue;
      const city = mc.cities[canon];
      if (!city) continue;

      const [sxC, syC] = this.gridToScreen(city.gx, city.gy);
      if (!Number.isFinite(sxC) || sxC < -900 || sxC > W + 900 || syC < -900 || syC > H + 900) continue;
      drawnKeys.add(canon);

      const popK = this.getCityUrbanK(nd.id, yr);
      // Historical urban conurbation radius in km: grows & contracts genuinely with historical population!
      // e.g. 15k -> 1.1 km, 60k -> 2.1 km, 400k -> 4.4 km, 1000k -> 6.8 km, 3500k -> 13.5 km, 10000k -> 21 km
      const urbRadKm = Math.max(0.8, Math.min(24.0, Math.pow(Math.max(5, popK), 0.41) * 0.44));
      const isMed = city.lat < 45.5;
      const eraPal = yr < 500
        ? (isMed ? ["#c96a44", "#d68255", "#b85836"] : ["#a46b4c", "#8f5d42", "#7a533e"])
        : (yr < 1500
          ? (isMed ? ["#b56140", "#9c563c", "#876953"] : ["#8a614a", "#6e5d52", "#5c5652"])
          : (yr < 1850
            ? (isMed ? ["#bf6a47", "#a87654", "#7d6858"] : ["#7d5e4e", "#636b74", "#8a7866"])
            : ["#8a5d4e", "#76818e", "#949ca6"]));

      // 1. High-resolution real meandering rivers (e.g. Tiber + Aniene, Seine + Marne, Thames, Bosphorus)
      if (city.rivers && city.rivers.length) {
        const rivW = Math.max(1.8, Math.min(10.0, z * 0.018));
        ctx.strokeStyle = "rgba(42, 98, 138, 0.88)";
        ctx.lineWidth = rivW;
        for (const rv of city.rivers) {
          if (rv.length < 2) continue;
          const [x0, y0] = this.gridToScreen(rv[0][0], rv[0][1]);
          ctx.beginPath(); ctx.moveTo(x0, y0);
          for (let i = 1; i < rv.length; i++) {
            const [xi, yi] = this.gridToScreen(rv[i][0], rv[i][1]);
            ctx.lineTo(xi, yi);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(104, 174, 212, 0.45)";
        ctx.lineWidth = Math.max(0.7, rivW * 0.38);
        for (const rv of city.rivers) {
          if (rv.length < 2) continue;
          const [x0, y0] = this.gridToScreen(rv[0][0], rv[0][1]);
          ctx.beginPath(); ctx.moveTo(x0, y0);
          for (let i = 1; i < rv.length; i++) {
            const [xi, yi] = this.gridToScreen(rv[i][0], rv[i][1]);
            ctx.lineTo(xi, yi);
          }
          ctx.stroke();
        }
      }

      // 2. Era-evolving pixel-art urban conurbation blocks hugging the REAL arterial road corridors!
      //    As popK grows (e.g. Imperial peak or 1850-2020 sprawl), pixel-art blocks spread out along the real highways!
      if (z >= 24 && city.roads && city.roads.length) {
        const degPerRow = (this.world.grid.lat1 - this.world.grid.lat0) / (this.rows - 1);
        const kmPerGrid = degPerRow * 111.0;
        const urbRadG = urbRadKm / kmPerGrid;
        const blkPx = Math.max(2, Math.min(7, Math.round(z * 0.012 + 1.6)));
        for (let ri = 0; ri < city.roads.length; ri++) {
          const rd = city.roads[ri];
          if (yr < rd.era) continue;
          if (rd.k === "rail" && yr < 1850) continue;
          const pts = rd.p;
          for (let pi = 0; pi < pts.length; pi++) {
            const pgx = pts[pi][0], pgy = pts[pi][1];
            const distG = Math.hypot(pgx - city.gx, pgy - city.gy);
            if (distG > urbRadG) continue;
            // Inner core (< 0.06 grid ~ 1.3 km) is handled at true building resolution by drawTrueScaleCityPlans when zoom >= 180
            if (z >= 260 && distG < 0.032) continue;
            const density = Math.max(0.15, 1.0 - distG / urbRadG);
            const [bx, by] = this.gridToScreen(pgx, pgy);
            if (bx < -20 || bx > W + 20 || by < -20 || by > H + 20) continue;
            const nLots = Math.max(1, Math.min(5, Math.round(density * (z >= 90 ? 5 : 3))));
            for (let li = 0; li < nLots; li++) {
              const h1 = hash2(ri * 31 + pi, li, 503);
              const h2 = hash2(ri * 17 + pi, li, 619);
              if (h1 > density + 0.25) continue;
              const ox = Math.round((h1 - 0.5) * blkPx * 4.5);
              const oy = Math.round((h2 - 0.5) * blkPx * 4.5);
              const rx = Math.round(bx + ox);
              const ry = Math.round(by + oy);
              ctx.fillStyle = "rgba(18, 16, 14, 0.32)";
              ctx.fillRect(rx + 1, ry + 1, blkPx, blkPx);
              ctx.fillStyle = eraPal[(ri + pi + li) % eraPal.length];
              ctx.fillRect(rx, ry, blkPx, blkPx);
            }
          }
        }
      }

      // 3. Real OSM regional arterial roads, ancient consular highways, railways & modern ring roads!
      //    Connects the city's historic core directly into the regional DARMC / Pure Network arteries!
      if (city.roads && city.roads.length) {
        // Pass A: dark crisp casing for ancient & primary arterials
        for (const rd of city.roads) {
          if (yr < rd.era) continue;
          const pts = rd.p;
          if (!pts || pts.length < 2) continue;
          const isAnc = rd.k === "ancient";
          const isRing = rd.k === "modern_ring";
          const isRail = rd.k === "rail";
          const isTrunk = rd.k === "trunk";
          if (isRail) continue;
          ctx.strokeStyle = isRing ? "rgba(20, 24, 32, 0.65)" : "rgba(28, 22, 16, 0.52)";
          ctx.lineWidth = (isAnc ? 2.4 : (isRing ? 2.6 : (isTrunk ? 2.0 : 1.5))) * lwBase;
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          ctx.beginPath(); ctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            ctx.lineTo(xi, yi);
          }
          ctx.stroke();
        }
        // Pass B: sunlit inner road surface by historical road class
        for (const rd of city.roads) {
          if (yr < rd.era) continue;
          const pts = rd.p;
          if (!pts || pts.length < 2) continue;
          const isAnc = rd.k === "ancient";
          const isRing = rd.k === "modern_ring";
          const isRail = rd.k === "rail";
          const isTrunk = rd.k === "trunk";
          if (isRail) {
            ctx.strokeStyle = "rgba(56, 66, 82, 0.85)";
            ctx.lineWidth = 1.2 * lwBase;
            ctx.setLineDash([4, 3]);
          } else {
            ctx.setLineDash([]);
            ctx.strokeStyle = isAnc ? "rgba(236, 218, 174, 0.90)"
              : (isRing ? "rgba(226, 232, 240, 0.82)"
              : (isTrunk ? "rgba(218, 206, 178, 0.82)" : "rgba(206, 192, 156, 0.72)"));
            ctx.lineWidth = (isAnc ? 1.4 : (isRing ? 1.5 : (isTrunk ? 1.15 : 0.85))) * lwBase;
          }
          const [x0, y0] = this.gridToScreen(pts[0][0], pts[0][1]);
          ctx.beginPath(); ctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [xi, yi] = this.gridToScreen(pts[i][0], pts[i][1]);
            ctx.lineTo(xi, yi);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // 4. Real satellite towns & hamlets around the city (Ostia, Tivoli, Albano, Versailles, Greenwich...)
      if (city.towns && city.towns.length && z >= 32) {
        const placedT = [];
        ctx.font = "600 9.5px Inter, system-ui, sans-serif";
        for (let ti = 0; ti < city.towns.length; ti++) {
          const tw = city.towns[ti];
          // Suburbs only appear in the modern expansion era (>= 1850); historic towns/villages exist earlier
          if (tw.kind === "suburb" && yr < 1850) continue;
          const [tx, ty] = this.gridToScreen(tw.gx, tw.gy);
          if (tx < -20 || tx > W + 20 || ty < -20 || ty > H + 20) continue;
          const isAbsorbed = tw.dkm <= urbRadKm;
          // Crisp pixel-art hamlet cluster (3-5 tiny pixel roofs, zero generic icons!)
          const ps = Math.max(2, Math.min(4, Math.round(z * 0.008 + 1.8)));
          const nH = isAbsorbed ? 4 : (tw.kind === "town" ? 3 : 2);
          for (let h = 0; h < nH; h++) {
            const hx = Math.round(tx + (hash2(ti, h, 701) - 0.5) * ps * 3.5);
            const hy = Math.round(ty + (hash2(ti, h, 733) - 0.5) * ps * 3.5);
            ctx.fillStyle = "rgba(14, 12, 10, 0.45)";
            ctx.fillRect(hx + 1, hy + 1, ps, ps);
            ctx.fillStyle = eraPal[(ti + h) % eraPal.length];
            ctx.fillRect(hx, hy, ps, ps);
          }
          if (z >= 48 && !placedT.some(([px, py]) => Math.abs(px - tx) < 76 && Math.abs(py - ty) < 16)) {
            placedT.push([tx, ty]);
            ctx.fillStyle = "rgba(10, 12, 16, 0.82)";
            ctx.fillText(tw.name, Math.round(tx + 6), Math.round(ty + 3));
            ctx.fillStyle = isAbsorbed ? "#fde68a" : "#e2e8f0";
            ctx.fillText(tw.name, Math.round(tx + 5), Math.round(ty + 2));
          }
        }
      }
    }
    ctx.restore();
  }

  drawTrueScaleCityPlans(ctx, W, H) {
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);
    const g = this.world.grid;
    const degPerCol = (g.lon1 - g.lon0) / (g.cols - 1);
    const degPerRow = (g.lat1 - g.lat0) / (g.rows - 1);
    // Exact bbox half-radius in degrees matching fetch_osm_oldtowns.py
    const cityRad = { rome: 0.0042, roma: 0.0042, paris: 0.0040, lutetia: 0.0040, constantinople: 0.0060, istanbul: 0.0060 };

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const nd of this.world.nodes) {
      if (nd.fy != null && yr < nd.fy) continue;
      if (nd.ty != null && yr > nd.ty) continue;
      const key = nd.name.toLowerCase();
      const osm = this.osmOldTowns[key];
      if (!osm || !osm.streets || !osm.streets.length) continue;
      const [sxC, syC] = this.gridToScreen(nd.gx, nd.gy);
      if (!Number.isFinite(sxC) || sxC < -900 || sxC > W + 900 || syC < -900 || syC > H + 900) continue;

      const rad = cityRad[key] || 0.0055;
      const dGx = (rad * 1.4) / Math.abs(degPerCol);
      const dGy = rad / Math.abs(degPerRow);
      // Measure true screen pixel radius of this city's historic core at current zoom!
      const [sxEdge, syEdge] = this.gridToScreen(nd.gx + dGx, nd.gy + dGy);
      const pxRad = Math.hypot(sxEdge - sxC, syEdge - syC);
      if (pxRad < 14) continue;

      const toScr = (nx, ny) => this.gridToScreen(nd.gx + nx * dGx, nd.gy - ny * dGy);
      const isMed = nd.lat < 45.5;
      const lwScale = Math.min(2.0, Math.max(0.45, pxRad / 220));

      // Genuine historical urban extent driven by real city_pop(nd.id, yr)!
      // e.g. Rome 100 CE (~500k+) -> full core (1.15); Rome 700 CE (~25k) -> contracts to inner abitato (~0.45);
      // 1900+ CE -> full core (1.20) seamlessly merging with metro_corridors conurbation!
      const popK = this.getCityUrbanK(nd.id, yr);
      const eraRad = yr >= 1900 ? 1.25 : Math.max(0.32, Math.min(1.18, Math.pow(Math.max(4, popK) / 320, 0.30) * 1.05));
      const inEraBounds = (nx, ny) => {
        const ang = Math.atan2(ny, nx);
        const ripple = 1.0 + 0.14 * Math.sin(ang * 3 + nd.id) + 0.08 * Math.cos(ang * 5 - nd.id);
        return Math.hypot(nx, ny) <= eraRad * ripple;
      };

      // ZERO flat "city plate"! Streets and pixel-art buildings sit directly on the high-res fractal terrain!

      // 1. Real OSM rivers at true coordinates
      if (osm.rivers && osm.rivers.length) {
        ctx.strokeStyle = "#3a7ca5";
        ctx.lineWidth = Math.max(2.5, 9 * lwScale);
        for (const rv of osm.rivers) {
          if (rv.length < 2) continue;
          const [x0, y0] = toScr(rv[0][0], rv[0][1]);
          ctx.beginPath(); ctx.moveTo(x0, y0);
          for (let i = 1; i < rv.length; i++) { const [xi, yi] = toScr(rv[i][0], rv[i][1]); ctx.lineTo(xi, yi); }
          ctx.stroke();
        }
      }

      // 2. Era-filtered connected real OSM streets at true coordinates (arterials persist, side-streets expand/contract!)
      for (const st of osm.streets) {
        const pts = st.p;
        if (!pts || pts.length < 2) continue;
        // Major arteries (t >= 3) always stay open to connect outward; minor alleys appear only inside the active era footprint!
        if (st.t < 3 && !inEraBounds(pts[0][0], pts[0][1])) continue;
        ctx.strokeStyle = yr < 500
          ? (st.t >= 3 ? "#e8d8b0" : (st.t === 2 ? "#d6c49a" : "#bfa97c"))
          : (yr < 1850
            ? (st.t >= 3 ? "#dfd5bc" : (st.t === 2 ? "#c9be9e" : "#b5a888"))
            : (st.t >= 3 ? "#e2e8f0" : (st.t === 2 ? "#cbd5e1" : "#94a3b8")));
        ctx.lineWidth = (st.t >= 3 ? 4.0 : (st.t === 2 ? 2.4 : 1.4)) * lwScale;
        const [x0, y0] = toScr(pts[0][0], pts[0][1]);
        ctx.beginPath(); ctx.moveTo(x0, y0);
        for (let i = 1; i < pts.length; i++) { const [xi, yi] = toScr(pts[i][0], pts[i][1]); ctx.lineTo(xi, yi); }
        ctx.stroke();
      }

      // 3. Era-evolving crisp pixel-art building footprints at true OSM coordinates!
      if (osm.buildings && osm.buildings.length && pxRad >= 35) {
        const bldgDensity = yr >= 1850 ? 1.0 : Math.min(1.0, Math.max(0.35, Math.pow(Math.max(5, popK) / 180, 0.25)));
        for (let i = 0; i < osm.buildings.length; i++) {
          const [bxn, byn, bwn, bhn] = osm.buildings[i];
          if (!inEraBounds(bxn, byn)) continue;
          const sd = hash2(nd.id, i, 97);
          if (sd > bldgDensity) continue;
          const [bx, by] = toScr(bxn, byn);
          if (bx < -20 || bx > W + 20 || by < -20 || by > H + 20) continue;
          const bw = Math.max(2, Math.round(bwn * pxRad * 0.92));
          const bh = Math.max(2, Math.round(bhn * pxRad * 0.92));
          const rx = Math.round(bx - bw * 0.5);
          const ry = Math.round(by - bh * 0.5);
          // Crisp pixel-art drop shadow
          ctx.fillStyle = "rgba(12, 10, 8, 0.35)";
          ctx.fillRect(rx + 1, ry + 1, bw, bh);
          // Era-authentic sunlit roof + shaded eaves
          let roofCol, shadeCol;
          if (yr < 500) {
            roofCol = isMed ? (sd > 0.45 ? "#cc6e48" : "#d9885a") : (sd > 0.5 ? "#a87050" : "#8f5e44");
            shadeCol = isMed ? "#803c22" : "#5c3b28";
          } else if (yr < 1500) {
            roofCol = isMed ? (sd > 0.5 ? "#b56140" : "#9c563c") : (sd > 0.5 ? "#8c654d" : "#6c5f56");
            shadeCol = isMed ? "#6e3824" : "#453b34";
          } else if (yr < 1850) {
            roofCol = isMed ? (sd > 0.5 ? "#c26c47" : "#a67552") : (sd > 0.5 ? "#7a6658" : "#5e6c78");
            shadeCol = isMed ? "#733e26" : "#3e464f";
          } else {
            roofCol = sd > 0.62 ? "#94a3b8" : (sd > 0.30 ? "#8c5c4c" : "#788594");
            shadeCol = "#3f4650";
          }
          ctx.fillStyle = roofCol;
          ctx.fillRect(rx, ry, bw, Math.max(1, Math.round(bh * 0.58)));
          ctx.fillStyle = shadeCol;
          ctx.fillRect(rx, ry + Math.max(1, Math.round(bh * 0.58)), bw, Math.max(1, bh - Math.round(bh * 0.58)));
        }
      }

      // 4. Landmark labels (clean, inside true city footprint)
      const cGraph = this.cityGraphs ? this.cityGraphs.get(key) : null;
      if (cGraph && cGraph.nodes && pxRad >= 95) {
        ctx.font = "700 10.5px Inter, system-ui, sans-serif";
        for (const ln of cGraph.nodes) {
          if (ln.kind === "home" || ln.kind === "field") continue;
          const [lx, ly] = toScr(ln.x * 0.78, ln.y * 0.78);
          ctx.fillStyle = "#fef3c7"; ctx.strokeStyle = "#1c1917"; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(18, 16, 12, 0.85)"; ctx.fillText(ln.label, lx + 7, ly + 3.5);
          ctx.fillStyle = "#fef3c7"; ctx.fillText(ln.label, lx + 6, ly + 2.5);
        }
      }
    }
    ctx.restore();
  }

  findNearestMeso(lat, lon, name) {
    const key = name ? name.toLowerCase() : "";
    let mNode = key ? this.mesoByNode.get(key) : null;
    let prof = (key && this.settlementProfiles) ? this.settlementProfiles[key] : null;
    if (!mNode && this.mesoByNode && this.mesoByNode.size > 0) {
      let bestD = 2.4;
      for (const ns of this.mesoByNode.values()) {
        const d = Math.hypot(ns.lat - lat, ns.lon - lon);
        if (d < bestD) { bestD = d; mNode = ns; }
      }
      if (mNode && this.settlementProfiles) prof = this.settlementProfiles[mNode.node.toLowerCase()] || prof;
    }
    return { mNode, prof };
  }

  getOrBuildCityGraph(nd, yr, prof) {
    const key = `${nd.id}:${yr < 460 ? 0 : (yr < 950 ? 1 : 2)}`;
    if (this._cityRuntimeCache && this._cityRuntimeCache.has(key)) return this._cityRuntimeCache.get(key);
    // 1. Use authentic historical city blueprint if available (Rome, London, Paris, Trier, Constantinople, Baghdad, Xi'an)
    let base = this.cityGraphs ? this.cityGraphs.get(nd.name.toLowerCase()) : null;
    if (!base) {
      // 2. Otherwise synthesize a deterministic, resource- & era-driven urban street graph!
      const isRom = yr < 460 && (!prof || prof.resources.spolia > 0.45);
      const isTimb = prof && prof.resources.timber >= 0.58 && !isRom;
      const nodes = [];
      const edges = [];
      if (isRom) {
        // 3x3 Roman Cardo-Decumanus orthogonal insulae + 4 cardinal gates
        const kinds = ["home", "official", "home", "market", "keep", "abbey", "work", "home", "field"];
        const lbls = ["West Insula", "Forum", "North Quarter", "Market", "Praetorium", "Temple/Basilica", "Smithy/Baths", "South Quarter", "Fields"];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const id = r * 3 + c;
            nodes.push({ id, x: (c - 1) * 0.44, y: (r - 1) * 0.44, kind: kinds[id], label: lbls[id] });
            if (c < 2) edges.push([id, id + 1]);
            if (r < 2) edges.push([id, id + 3]);
          }
        }
        nodes.push({ id: 9, x: 0, y: -0.88, kind: "gate", label: "North Gate" }); edges.push([1, 9]);
        nodes.push({ id: 10, x: 0, y: 0.88, kind: "gate", label: "South Gate" }); edges.push([7, 10]);
      } else if (isTimb) {
        // Timber Chieftain Longhall + radial palisade village + smithy + outer fields
        nodes.push({ id: 0, x: 0, y: 0, kind: "keep", label: "Timber Longhall" });
        const ringKinds = ["work", "home", "abbey", "home", "market", "home"];
        const ringLbls = ["Smithy", "Clan Hearth A", "Shrine/Chapel", "Clan Hearth B", "Trade Green", "Clan Hearth C"];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + (nd.id % 5) * 0.15;
          nodes.push({ id: k + 1, x: Math.cos(a) * 0.52, y: Math.sin(a) * 0.52, kind: ringKinds[k], label: ringLbls[k] });
          edges.push([0, k + 1]);
          edges.push([k + 1, ((k + 1) % 6) + 1]);
        }
        nodes.push({ id: 7, x: 0.85, y: 0.45, kind: "field", label: "Cleared Strips" }); edges.push([1, 7]);
      } else {
        // Medieval Incastellamento Stone Keep + Abbey + Market Square + Burgage Quarters + Gates
        nodes.push(
          { id: 0, x: 0.00, y: 0.04, kind: "market", label: "Market Square" },
          { id: 1, x: -0.36, y: -0.34, kind: "keep", label: "Stone Keep" },
          { id: 2, x: 0.36, y: -0.22, kind: "abbey", label: "Parish Abbey" },
          { id: 3, x: -0.38, y: 0.32, kind: "work", label: "Guild Workshops" },
          { id: 4, x: 0.34, y: 0.36, kind: "home", label: "East Burgage Homes" },
          { id: 5, x: -0.02, y: -0.52, kind: "home", label: "North Quarter" },
          { id: 6, x: -0.78, y: 0.02, kind: "gate", label: "West Gate" },
          { id: 7, x: 0.78, y: 0.08, kind: "gate", label: "East Gate" },
          { id: 8, x: 0.02, y: 0.78, kind: "field", label: "Parish Fields" },
        );
        edges.push([0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 5], [5, 2], [1, 6], [6, 3], [2, 7], [7, 4], [3, 8], [4, 8]);
      }
      base = { name: nd.name, wall_type: isRom ? "roman_wall" : (isTimb ? "palisade" : "medieval_ring"), river: [], nodes, edges, streets: [] };
    }

    // Build adjacency list & BFS shortest-path helper
    const adj = new Map();
    for (const n of base.nodes) adj.set(n.id, []);
    for (const [u, v] of base.edges) {
      if (adj.has(u) && adj.has(v)) { adj.get(u).push(v); adj.get(v).push(u); }
    }
    const bfsPath = (s, g) => {
      if (s === g) return [s];
      const q = [[s]], vis = new Set([s]);
      while (q.length) {
        const p = q.shift(), last = p[p.length - 1];
        for (const nx of (adj.get(last) || [])) {
          if (nx === g) return [...p, nx];
          if (!vis.has(nx)) { vis.add(nx); q.push([...p, nx]); }
        }
      }
      return [s, g];
    };

    // Instantiate purposeful daily-schedule residents (Home -> Work -> Official/Market -> Kin -> Home!)
    const byKind = (k) => base.nodes.filter(n => n.kind === k);
    const homes = byKind("home").length ? byKind("home") : base.nodes.slice(0, 2);
    const works = byKind("work").length ? byKind("work") : (byKind("market").length ? byKind("market") : homes);
    const markets = byKind("market").length ? byKind("market") : works;
    const keeps = byKind("keep").length ? byKind("keep") : base.nodes.slice(0, 1);
    const abbeys = byKind("abbey").length ? byKind("abbey") : markets;
    const gates = byKind("gate").length ? byKind("gate") : keeps;
    const fields = byKind("field").length ? byKind("field") : homes;
    const officials = byKind("official").length ? byKind("official") : keeps;

    const roster = prof && prof.surname_roster ? prof.surname_roster : null;
    const roleSpecs = [
      { role: "Elite",   col: "#fbbf24", rIdx: 0, dests: [keeps, officials, abbeys] },
      { role: "Clergy",  col: "#c084fc", rIdx: 0, dests: [abbeys, officials, markets] },
      { role: "Warrior", col: "#38bdf8", rIdx: 1, dests: [keeps, gates, markets] },
      { role: "Artisan", col: "#fb923c", rIdx: 2, dests: [works, markets, homes] },
      { role: "Tenant",  col: "#a3e635", rIdx: 3, dests: [fields, markets, homes] },
    ];
    const agents = [];
    const nAgents = 16;
    for (let a = 0; a < nAgents; a++) {
      const sType = a < 2 ? 0 : (a < 4 ? 1 : (a < 7 ? 2 : (a < 12 ? 3 : 4)));
      const sp = roleSpecs[sType];
      const homeN = homes[a % homes.length];
      const kinN = homes[(a + 1) % homes.length];
      const workN = sp.dests[0][a % sp.dests[0].length];
      const funcN = sp.dests[1][a % sp.dests[1].length];
      // Build full cyclic daily route along real street edges!
      const legs = [
        { toLabel: workN.label, path: bfsPath(homeN.id, workN.id) },
        { toLabel: funcN.label, path: bfsPath(workN.id, funcN.id) },
        { toLabel: `Kin (${kinN.label})`, path: bfsPath(funcN.id, kinN.id) },
        { toLabel: `Home (${homeN.label})`, path: bfsPath(kinN.id, homeN.id) },
      ];
      const stems = roster && roster[sp.rIdx] ? roster[sp.rIdx].stems : [sp.role];
      const stem = stems[a % stems.length].split(" ")[0];
      agents.push({
        name: `${stem} (${sp.role})`, col: sp.col, legs,
        phaseOff: hash2(nd.id, a, 83) * 16.0, speed: 0.14 + hash2(nd.id, a, 89) * 0.14,
      });
    }
    const built = { graph: base, nodeMap: new Map(base.nodes.map(n => [n.id, n])), agents };
    if (this._cityRuntimeCache) this._cityRuntimeCache.set(key, built);
    return built;
  }

  drawLivingTowns(ctx, W, H) {
    // Legacy schematic town plans & fake circling farmland fillRects disabled (replaced by WebGL 2.5D heightfields & Earth fractal!)
    return;
    const yr = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);
    const tSec = performance.now() * 0.001;
    // Scale town blueprint strictly linearly with map zoom so it matches the exact dispSz urban footprint!
    const sc = this.zoom / 95.0;
    ctx.save();
    for (const nd of this.world.nodes) {
      if (nd.fy != null && yr < nd.fy) continue;
      if (nd.ty != null && yr > nd.ty) continue;
      const [sx, sy] = this.gridToScreen(nd.gx, nd.gy);
      if (!Number.isFinite(sx) || sx < -260 || sx > W + 260 || sy < -260 || sy > H + 260) continue;
      const { prof } = this.findNearestMeso(nd.lat, nd.lon, nd.name);
      const isRomanEra = yr < 460 && (!prof || prof.resources.spolia > 0.45);
      // Match the exact urban building cluster footprint (dispSz = zoom * 1.65 -> radius ≈ zoom * 0.68)
      const R = Math.max(16, this.zoom * 0.68);
      const hasRealPlan = (this.cityGraphs && this.cityGraphs.has(nd.name.toLowerCase())) || (this.osmOldTowns && this.osmOldTowns[nd.name.toLowerCase()]);

      // 0. Surrounding Farmland Plots (outside the urban wall ring so they never overlap town buildings!)
      const nPlots = 10;
      for (let fp = 0; fp < nPlots; fp++) {
        const ang = (fp / nPlots) * Math.PI * 2 + (hash2(nd.id, fp, 11) - 0.5) * 0.22;
        const dist = R * (1.25 + hash2(nd.id, fp, 17) * 0.75);
        const fx = sx + Math.cos(ang) * dist;
        const fy = sy + Math.sin(ang) * dist;
        const pw = (12 + hash2(nd.id, fp, 23) * 10) * Math.min(2.2, sc);
        const ph = (7 + hash2(nd.id, fp, 29) * 7) * Math.min(2.2, sc);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(isRomanEra ? 0 : (ang + (hash2(nd.id, fp, 37) - 0.5) * 0.4));
        const cropTone = hash2(nd.id, fp, 41);
        ctx.fillStyle = cropTone > 0.65 ? "rgba(180, 152, 74, 0.24)" : (cropTone > 0.32 ? "rgba(104, 146, 68, 0.24)" : "rgba(132, 112, 72, 0.20)");
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx.strokeStyle = "rgba(82, 98, 56, 0.34)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
        ctx.restore();
      }
      if (this.zoom < 55 || !hasRealPlan) continue;

      // 1. Authentic Historical (or Resource-Grammar) City Street Network, River, Walls & Buildings!
      const { graph, nodeMap, agents } = this.getOrBuildCityGraph(nd, yr, prof);
      const pxOf = (n) => [sx + n.x * R, sy + n.y * R];

      // 1a. City River (if encoded in historical blueprint: Tiber, Thames, Seine, Moselle, Tigris, Golden Horn)
      if (graph.river && graph.river.length >= 2) {
        ctx.strokeStyle = "rgba(56, 138, 210, 0.72)";
        ctx.lineWidth = Math.max(4.5, 6.5 * sc);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx + graph.river[0][0] * R, sy + graph.river[0][1] * R);
        for (let i = 1; i < graph.river.length; i++) ctx.lineTo(sx + graph.river[i][0] * R, sy + graph.river[i][1] * R);
        ctx.stroke();
      }

      // 1b. City Perimeter Wall / Palisade
      ctx.lineWidth = Math.max(1.6, 2.3 * sc);
      if (graph.wall_type === "round_city" || graph.wall_type === "palisade") {
        ctx.strokeStyle = graph.wall_type === "palisade" ? "rgba(146, 104, 62, 0.88)" : "rgba(218, 192, 146, 0.85)";
        ctx.beginPath(); ctx.arc(sx, sy, R * 0.78, 0, Math.PI * 2); ctx.stroke();
      } else if (graph.wall_type === "roman_wall" || graph.wall_type === "tang_grid") {
        ctx.strokeStyle = "rgba(214, 204, 194, 0.85)";
        ctx.strokeRect(sx - R * 0.82, sy - R * 0.78, R * 1.64, R * 1.56);
      } else {
        ctx.strokeStyle = "rgba(176, 184, 196, 0.82)";
        ctx.beginPath(); ctx.ellipse(sx, sy, R * 0.88, R * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // 1c. Real OpenStreetMap Historic Old-Town Street Skeleton (1,594 real polylines across 10 cities!) or City Graph fallback
      const osmCity = this.osmOldTowns ? this.osmOldTowns[nd.name.toLowerCase()] : null;
      if (osmCity && osmCity.streets && osmCity.streets.length > 0) {
        ctx.lineCap = "round";
        for (const st of osmCity.streets) {
          const pts = st.p;
          if (!pts || pts.length < 2) continue;
          ctx.strokeStyle = st.t >= 3 ? "rgba(234, 222, 198, 0.85)" : (st.t === 2 ? "rgba(210, 196, 168, 0.68)" : "rgba(182, 168, 142, 0.45)");
          ctx.lineWidth = st.t >= 3 ? Math.max(1.5, 2.0 * Math.min(2.2, sc)) : (st.t === 2 ? Math.max(1.0, 1.3 * Math.min(2.2, sc)) : 0.85);
          ctx.beginPath();
          ctx.moveTo(sx + pts[0][0] * R, sy + pts[0][1] * R);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(sx + pts[i][0] * R, sy + pts[i][1] * R);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = "rgba(226, 215, 194, 0.78)";
        ctx.lineWidth = Math.max(1.8, 2.6 * sc);
        for (const [uId, vId] of graph.edges) {
          const a = nodeMap.get(uId), b = nodeMap.get(vId);
          if (!a || !b) continue;
          const [ax, ay] = pxOf(a), [bx, by] = pxOf(b);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }

      // 1d. Functional City Landmarks (Keep, Abbey, Market, Guilds, Homes, Gates)
      const kindCol = { keep: "#94a3b8", abbey: "#e9d5ff", market: "#fde68a", official: "#fca5a5", work: "#fdba74", home: "#d6d3d1", gate: "#cbd5e1", field: "#86efac" };
      ctx.font = `600 ${Math.max(8, Math.round(6.8 * sc))}px Inter, system-ui, sans-serif`;
      for (const n of graph.nodes) {
        const [nx, ny] = pxOf(n);
        const sz = (n.kind === "keep" || n.kind === "abbey" || n.kind === "market" || n.kind === "official") ? 5.5 * sc : 3.6 * sc;
        ctx.fillStyle = kindCol[n.kind] || "#e2e8f0";
        ctx.fillRect(nx - sz / 2, ny - sz / 2, sz, sz);
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 0.9;
        ctx.strokeRect(nx - sz / 2, ny - sz / 2, sz, sz);
        if (this.zoom >= 85 && n.kind !== "home") {
          ctx.fillStyle = "rgba(10,12,20,0.85)";
          ctx.fillText(n.label, nx + sz * 0.65 + 0.8, ny + 2.8);
          ctx.fillStyle = kindCol[n.kind] || "#f8fafc";
          ctx.fillText(n.label, nx + sz * 0.65, ny + 2.0);
        }
      }

      // 2. Quiet population-scaled residents (no floating nametag clutter; inspect Town Chronicle in Inspector!)
      if (this.zoom >= 70) {
        const popMult = Math.min(4, Math.max(1, Math.round(Math.log1p(nd.pop || 5))));
        for (let i = 0; i < agents.length; i++) {
          const ag = agents[i];
          const cyc = (tSec * (ag.speed * 0.45) + ag.phaseOff) % ag.legs.length;
          const legIdx = Math.floor(cyc);
          const legT = cyc - legIdx;
          const leg = ag.legs[legIdx];
          const p = leg.path;
          if (!p || p.length < 2) continue;
          const segF = legT * (p.length - 1);
          const sIdx = Math.min(p.length - 2, Math.floor(segF));
          const frac = segF - sIdx;
          const nA = nodeMap.get(p[sIdx]), nB = nodeMap.get(p[sIdx + 1]);
          if (!nA || !nB) continue;
          const [ax, ay] = pxOf(nA), [bx, by] = pxOf(nB);
          for (let g = 0; g < popMult; g++) {
            const jx = (hash2(nd.id, i * 7 + g, 19) - 0.5) * 6 * Math.min(2, sc);
            const jy = (hash2(nd.id, i * 7 + g, 23) - 0.5) * 6 * Math.min(2, sc);
            const px = ax + (bx - ax) * frac + jx;
            const py = ay + (by - ay) * frac + jy;
            ctx.fillStyle = ag.col;
            ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
          }
        }
      }
    }
    ctx.restore();
  }

  updateInspector(gx, gy) {
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    if (ix < 0 || ix >= this.cols || iy < 0 || iy >= this.rows) return;
    const idx = iy * this.cols + ix;
    const biome = this.terrain[idx * 4];
    const elev = Math.round(this.terrain[idx * 4 + 1] / 255 * 5200 - 100);
    const nid = this.nodeMap[idx];
    const nd = nid !== 65535 ? this.nodeById.get(nid) : null;
    const g = this.world.grid;
    const lat = (g.lat0 + (iy / (this.rows - 1)) * (g.lat1 - g.lat0)).toFixed(2);
    const lon = (g.lon0 + (ix / (this.cols - 1)) * (g.lon1 - g.lon0)).toFixed(2);

    const yrInsp = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);
    const isSynth = nd && /^(desert|steppe|forest|farmland)\s+[-0-9]/i.test(nd.name);
    const isUnbuilt = nd && this.mode === "polities" && nd.fy != null && yrInsp < nd.fy && !isSynth;
    const isRuins = nd && this.mode === "polities" && nd.ty != null && yrInsp > nd.ty;
    const inspTitle = !nd || isUnbuilt || isSynth ? BIOME_NAMES[biome] : (isRuins ? `${this.getNodeName(nd, nd.ty)} (Abandoned)` : this.getNodeName(nd, yrInsp));
    let html = `<div class="insp-name" style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><span>${inspTitle}</span>${this.pinnedInsp ? `<button id="btnUnpinInsp" style="font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid #475569;background:#1e293b;color:#fde68a;cursor:pointer;">📌 Unpin</button>` : `<span style="font-size:9px;color:#94a3b8;">Click to pin</span>`}</div>`;
    if (nd && !isUnbuilt && !isSynth) {
      // Legacy 1:10,000 schematic city-plan popup removed in favor of real zoom-in OSM/procedural street cities.
    }
    html += `<div class="insp-row"><span class="insp-k">Coords</span><span class="insp-v">${lat}°N, ${lon}°E</span></div>`;
    html += `<div class="insp-row"><span class="insp-k">Biome</span><span class="insp-v">${BIOME_NAMES[biome]}</span></div>`;
    html += `<div class="insp-row"><span class="insp-k">Elevation</span><span class="insp-v">${elev} m</span></div>`;

    if (this.mode === "polities") {
      const pid = this.curPolGrid[idx];
      html += `<div class="insp-row"><span class="insp-k">Polity</span><span class="insp-v">${this.getPolityName(pid)}</span></div>`;
    } else if (this.mode === "sim" && this.sim.active && nd) {
      const pid = this.sim.own[nd.id];
      const sub = this.sim.substrate[nd.id];
      html += `<div class="insp-badge">Simulated (${formatYear(this.sim.year)})</div>`;
      html += `<div class="insp-row"><span class="insp-k">Ruling Elite</span><span class="insp-v">${this.getPolityName(pid)}</span></div>`;
      html += `<div class="insp-row"><span class="insp-k">Local Substrate</span><span class="insp-v">${this.getPolityName(sub)}</span></div>`;
      const dObj = this.sim.dyn ? this.sim.dyn.get(pid) : null;
      if (dObj) {
        const sCol = dObj.strat === "Split-Self Crisis" ? "#fb7185" : (dObj.strat === "Expansionist" ? "#fbbf24" : "#34d399");
        html += `<div class="insp-row"><span class="insp-k">Grand Strategy</span><span class="insp-v" style="color:${sCol}">${dObj.strat}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Extended Mind</span><span class="insp-v">M_ext ${dObj.M.toFixed(2)} · C ${dObj.C >= 0 ? "+" : ""}${dObj.C.toFixed(2)}</span></div>`;
      }
    }
    if (nd) {
      const yrNow = this.mode === "sim" ? this.sim.year : (this.mode === "polities" ? this.getCurrentYear() : this.world.plague.years[this.timeIdx]);
      const urbK = this.getCityUrbanK(nd.id, yrNow);
      const urbStr = urbK >= 1000 ? `${(urbK / 1000).toFixed(2)}M` : `${Math.round(urbK)}k`;
      html += `<div class="insp-row"><span class="insp-k">Region</span><span class="insp-v">${nd.macro}</span></div>`;
      html += `<div class="insp-row"><span class="insp-k">Urban Pop</span><span class="insp-v">${urbStr}</span></div>`;
      if (nd.ht && nd.ht !== "none") {
        const hNames = { canal: "River Canal / Weir", dam: "Gravity Dam Pinch", qanat: "Piedmont Qanat / Karez", baray: "Monsoon Baray Reservoir" };
        html += `<div class="insp-row"><span class="insp-k">Hydraulic Type</span><span class="insp-v">${hNames[nd.ht] || nd.ht} (${Math.round(nd.hv * 100)}%)</span></div>`;
      }
      if (this.world.indo_sinic && (this.world.indo_sinic.ind[nd.id] > 15 || this.world.indo_sinic.chi[nd.id] > 15)) {
        html += `<div class="insp-row"><span class="insp-k">Indo-Sinic Pull</span><span class="insp-v">Ind ${this.world.indo_sinic.ind[nd.id]}% · Chi ${this.world.indo_sinic.chi[nd.id]}%</span></div>`;
      }
      const hist = this.world.city_hist?.[String(nd.id)];
      if (hist) {
        const tags = [];
        if (hist.ha > 0) tags.push(`${hist.ha} ha`);
        if (hist.rank) tags.push(hist.rank);
        if (hist.m) tags.push("Mosque");
        if (hist.c) tags.push("Church");
        if (hist.t) tags.push("Temple");
        if (tags.length) html += `<div class="insp-row"><span class="insp-k">Hist. Anchors</span><span class="insp-v">${tags.slice(0, 3).join(" · ")}</span></div>`;
        if (hist.src && hist.src.length) html += `<div class="insp-row"><span class="insp-k">Sources</span><span class="insp-v">${hist.src.join(", ")}</span></div>`;
      }
      if (this.mode === "polities" && (this.opts.meso || this.opts.pfResid)) {
        const curYear = this.getCurrentYear();
        const caIdx = (curYear >= -200 && curYear <= (this.world.ca.max_year ?? 790)) ? this.caPosById.get(nd.id) : undefined;
        if (caIdx !== undefined) {
          const caT = Math.max(0, Math.min(this.world.ca.st_mu.length - 1, Math.round((curYear + 200) / 10)));
          const mu = this.world.ca.st_mu[caT][caIdx];
          const sd = this.world.ca.st_sd[caT][caIdx];
          const sz = this.world.ca.sz_mu[caT][caIdx];
          const szSd = this.world.ca.sz_sd[caT][caIdx];
          const hop = this.world.ca.hops[caIdx];
          const conf = this.world.ca.conf?.[caT]?.[caIdx] ?? 0;
          const tierIdx = this.world.ca.tier?.[caT]?.[caIdx] ?? 2;
          const tierNames = ["Mapped Record", "Proxy-Supported", "Model Extrapolation"];
          html += `<div class="insp-badge">Central Asia Estimate · ${tierNames[tierIdx]}</div>`;
          html += `<div class="insp-row"><span class="insp-k">Confidence</span><span class="insp-v">${Math.round(conf * 100)}%</span></div>`;
          html += `<div class="insp-row"><span class="insp-k">Statehood Est.</span><span class="insp-v">${(mu * 100).toFixed(0)}% ± ${(sd * 100).toFixed(0)}%</span></div>`;
        }
      } else if (this.mode !== "polities") {
        const pIdx = this.plaguePosById.get(nd.id);
        if (pIdx !== undefined) {
          const plT = Math.min(this.timeIdx, this.world.plague.obs.length - 1);
          const obs = this.world.plague.obs[plT][pIdx];
          const pct = this.world.plague.pred_pct[plT][pIdx];
          html += `<div class="insp-row"><span class="insp-k">Biraben Record</span><span class="insp-v">${obs ? "OUTBREAK" : "None"}</span></div>`;
          html += `<div class="insp-row"><span class="insp-k">1-yr Filter Risk</span><span class="insp-v">${pct}%</span></div>`;
        }
      }
    }
    // Always show Settlement Layout Grammar, Material Culture & Demographic Strata when hovering ANY town!
    if (nd) {
      const { mNode, prof } = this.findNearestMeso(nd.lat, nd.lon, nd.name);
      if (mNode && mNode.strata) {
        const st = mNode.strata;
        const layout = yrInsp >= 1860
          ? "Modern Boulevards & Metropolitan Grid"
          : (prof
              ? (yrInsp < 450 ? prof.evolution.antiquity : (yrInsp < 920 ? prof.evolution.medieval : prof.evolution.high_medieval))
              : ((mNode.castle_yr > 0 && yrInsp >= mNode.castle_yr) ? "Concentric Stone Keep & Spur" : "Cardo–Decumanus Spolia & Infill"));
        html += `<div class="insp-badge">🏘 Urban Character (${formatYear(yrInsp)})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Street Plan</span><span class="insp-v">${layout}</span></div>`;
        if (prof) {
          const rs = prof.resources;
          html += `<div class="insp-row"><span class="insp-k">Materials</span><span class="insp-v">Timber ${Math.round(rs.timber * 100)}% · Stone ${Math.round(rs.stone * 100)}%</span></div>`;
          if (prof.real_castles || prof.real_abbeys) {
            html += `<div class="insp-row"><span class="insp-k">Historic Sites</span><span class="insp-v">🏰 ${prof.real_castles} castles · ⛪ ${prof.real_abbeys} abbeys</span></div>`;
          }
          if (prof.earliest_castle) {
            html += `<div class="insp-row"><span class="insp-k">Earliest Fort</span><span class="insp-v">${prof.earliest_castle}</span></div>`;
          }
          if (this.opts.meso) {
            html += `<div class="insp-row"><span class="insp-k">Stem · Y-DNA</span><span class="insp-v">${mNode.stem} · <b>${mNode.top_ydna}</b></span></div>`;
            html += `<div class="insp-row"><span class="insp-k">Craft School</span><span class="insp-v">${prof.craftsman_school}</span></div>`;
          }
        }
        html += `<div class="insp-row"><span class="insp-k">Est. Households</span><span class="insp-v">~${st.est_families.toLocaleString()} families</span></div>`;
        // Dwarf-Fortress-style Textual Milieu & Embedded Household Chronicle (pre-1500 CE historical eras only!)
        if (yrInsp < 1500 && this.textualPriors && this.textualPriors.era_milieus) {
          const em = this.textualPriors.era_milieus.find(e => yrInsp >= e.y0 && yrInsp <= e.y1) || this.textualPriors.era_milieus[this.textualPriors.era_milieus.length - 1];
          const hIdx = Math.abs((nd.id * 17 + Math.floor(yrInsp / 10)) % em.everyday_genres.length);
          const docType = em.everyday_genres[hIdx];
          const artStem = prof && prof.surname_roster && prof.surname_roster[2] ? prof.surname_roster[2].stems[0] : "Faber";
          const rurStem = prof && prof.surname_roster && prof.surname_roster[3] ? prof.surname_roster[3].stems[0] : "Rusticus";
          html += `<div class="insp-badge">📜 Town Chronicle · ~${em.functional_literacy_pct}% Literate</div>`;
          html += `<div class="insp-row"><span class="insp-k">Everyday Writing</span><span class="insp-v">${docType}</span></div>`;
          html += `<div class="insp-row"><span class="insp-k">Active Concepts</span><span class="insp-v">${em.active_concepts.slice(0, 2).join(", ").replace(/_/g, " ")}</span></div>`;
          html += `<div class="insp-row"><span class="insp-k">Life-Log Sample</span><span class="insp-v">${artStem} household (guild) filed a ${docType.toLowerCase()}; ${rurStem} kin worked autumn strips.</span></div>`;
        }
      } else if (!this.isSynth[nd.id] && (nd.fy == null || yrInsp >= nd.fy)) {
        // Regionally & era-grounded Urban Character using actual decade urban population (never hardcoded ~962 families!)
        const actualPopK = Math.max(0.5, (typeof urb === "number" && urb > 0) ? urb : (nd.pop || 2));
        const estPop = Math.round(actualPopK * 1000);
        const famSize = yrInsp >= 1950 ? 3.4 : 5.0;
        const estFam = Math.max(80, Math.round(estPop / famSize));
        const inChina = nd.lon >= 98 && nd.lon <= 125 && nd.lat >= 20 && nd.lat <= 43;
        const inIndia = nd.lon >= 67 && nd.lon <= 92 && nd.lat >= 7 && nd.lat <= 35;
        const inMENA  = nd.lon >= -10 && nd.lon <= 60 && nd.lat >= 15 && nd.lat <= 38;
        const inAfrica = nd.lon >= -18 && nd.lon <= 52 && nd.lat < 15;
        let layout, mat;
        if (yrInsp >= 1920) {
          layout = "Modern Arterial Grid & Metropolitan Core";
          mat = "Reinforced Concrete, Steel, Brick & Glass";
        } else if (yrInsp < -1200) {
          layout = "Bronze Age Citadel, Temple Precinct & Mudbrick Quarter";
          mat = "Sun-Dried Mudbrick, Timber Beams & Reed/Plaster";
        } else if (inChina) {
          layout = "Imperial Walled Ward Grid (Lifang) & Drum-Tower Axis";
          mat = "Rammed Earth, Timber Post-and-Beam & Glazed Roof Tile";
        } else if (inIndia) {
          layout = "Vastu-Mandala Temple Axis, Tanks & Artisan Quarters";
          mat = "Fired Brick, Carved Sandstone/Granite & Lime Plaster";
        } else if (inMENA) {
          layout = yrInsp >= 650 ? "Medina Courtyard Fabric, Souq & Friday Mosque" : "Classical Colonaded Cardo, Agora & Fortified Acropolis";
          mat = "Cut Limestone, Baked Brick, Courtyard Plaster & Cedar";
        } else if (inAfrica) {
          layout = "Walled Royal Compound, Market Plaza & Craft Guilds";
          mat = "Adobe / Laterite Masonry, Timber & Woven Thatch";
        } else {
          layout = yrInsp < 500 ? "Classical Walled Avenue, Forum & Precinct" : (elev > 450 ? "Terraced Hilltop Citadel & Market Lanes" : "Walled Burgage Grid, Market Square & Guild Lanes");
          mat = biome === 2 ? "Timber Framing, Wattle-and-Daub & Tile/Thatch" : (elev > 450 ? "Cut Stone Masonry & Slate/Tile" : "Fired Brick, Limestone & Terracotta Tile");
        }
        const strata = yrInsp >= 1880 ? "Urban/Industrial ~62% · Services ~28% · Agri ~10%" : (actualPopK >= 40 ? "Elites ~3% · Merchants/Artisans ~22% · Labor/Rural ~75%" : "Elites ~2% · Artisans/Trade ~10% · Rural ~88%");
        html += `<div class="insp-badge">🏘 Urban Character (${formatYear(yrInsp)})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Street Plan</span><span class="insp-v">${layout}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Materials</span><span class="insp-v">${mat}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Households</span><span class="insp-v">~${estFam.toLocaleString()} families (${strata})</span></div>`;
      }
      // Real Documented Historical Figures active near this settlement in this era (from 795 pre-1000 CE Wikidata figures!)
      if (this.prosopography && this.prosopography.people) {
        const nearP = this.prosopography.people.filter(p =>
          yrInsp >= p.b - 60 && yrInsp <= p.d + 60 &&
          Math.abs(p.lat - nd.lat) <= 2.6 && Math.abs(p.lon - nd.lon) <= 3.2
        ).slice(0, 3);
        if (nearP.length) {
          const pStr = nearP.map(p => `<b>${p.n}</b> (${p.occ}, ${p.b})`).join(" · ");
          html += `<div class="insp-row"><span class="insp-k">Documented People</span><span class="insp-v">${pStr}</span></div>`;
        }
      }
    }
    if (this.livePosterior && this.opts.meso) {
      const lp = this.livePosterior;
      const topRec = lp.recommended_downloads && lp.recommended_downloads[0];
      html += `<div class="insp-badge">🤖 Autonomous Learner (R${lp.rounds_completed} · ${lp.total_worlds_evaluated} worlds)</div>`;
      html += `<div class="insp-row"><span class="insp-k">Joint LL · ESS</span><span class="insp-v">${lp.best_ll} · ESS ${lp.ess}${lp.converged_plateau ? " · PLATEAU" : ""}</span></div>`;
      if (topRec) {
        html += `<div class="insp-row"><span class="insp-k">Next Data (EIG)</span><span class="insp-v">${topRec.name.slice(0, 32)} (${topRec.eig_score})</span></div>`;
      }
    }

    // Bayesian Enigmatic Civilizations, Global In-Painting, Ethnolinguistic Mix & Dark-Window Battle Cards
    const latNum = parseFloat(lat), lonNum = parseFloat(lon);
    if (this.ancientCivs && this.ancientCivs.civilizations) {
      const nearCiv = this.ancientCivs.civilizations.find(c =>
        yrInsp >= c.y0 - 500 && yrInsp <= c.y1 + 500 && Math.hypot(c.lat - latNum, c.lon - lonNum) < 4.5
      );
      if (nearCiv) {
        const topH = nearCiv.hypotheses_posterior[0];
        html += `<div class="insp-badge">✦ ${nearCiv.name} (${formatYear(nearCiv.y0)}–${formatYear(nearCiv.y1)})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Top Posterior</span><span class="insp-v"><b>${Math.round(topH.posterior * 100)}%</b> (90% CI ${Math.round(topH.ci90[0]*100)}–${Math.round(topH.ci90[1]*100)}%) · ${topH.label}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Precursors</span><span class="insp-v">${nearCiv.precursors}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Descendants</span><span class="insp-v">${nearCiv.descendants}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Families</span><span class="insp-v">${nearCiv.daily_life.family_structure}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Daily Life</span><span class="insp-v">${nearCiv.daily_life.subsistence}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Institutions</span><span class="insp-v">${nearCiv.daily_life.institutions}</span></div>`;
      }
    }
    if (this.globalInpaint) {
      // Attested city ethnolinguistic composition (with geographic sanity guard against mismatched legacy IDs!)
      if (nd && this.globalInpaint.attested_node_ethno_1000ce) {
        const eth = this.globalInpaint.attested_node_ethno_1000ce[String(nd.id)];
        if (eth && eth.mix && eth.mix.length) {
          const mStr = eth.mix.map(m => `${m.family} ${m.pct}%`).join(" · ");
          const badEuropeAfro = nd.lat > 36.5 && nd.lon > -10 && nd.lon < 32 && /Afroasiatic \(Berber\)|Afroasiatic \(Semitic\)/i.test(mStr);
          const badSaharaAust = nd.lon < 55 && nd.lat > 0 && /Austronesian/i.test(mStr);
          if (!badEuropeAfro && !badSaharaAust) {
            html += `<div class="insp-row"><span class="insp-k">Ethnolinguistic</span><span class="insp-v">${mStr}</span></div>`;
          }
        }
      }
      if (nd && this.caInpaintById && this.caInpaintById.has(nd.id)) {
        const caObj = this.caInpaintById.get(nd.id);
        const ep = caObj.epochs.reduce((a, b) => Math.abs(b.y - yrInsp) < Math.abs(a.y - yrInsp) ? b : a, caObj.epochs[0]);
        if (ep) {
          html += `<div class="insp-badge">🏔 Central Asia Migration-Coupled In-Painting</div>`;
          html += `<div class="insp-row"><span class="insp-k">Statehood Post.</span><span class="insp-v">${Math.round(ep.st_mu*100)}% ± ${Math.round(ep.st_sd*100)}% (Conf ${Math.round(ep.conf*100)}%)</span></div>`;
          html += `<div class="insp-row"><span class="insp-k">Layer Mix (${formatYear(ep.y)})</span><span class="insp-v">${ep.mix.map(m => `${m.family} ${m.pct}%`).join(" · ")}</span></div>`;
        }
      }
      // Nearby In-Painted Settlement (Global or Late Antique Europe)
      const allInp = [...(this.globalInpaint.inpainted_settlements || []), ...((this.ancientCivs && this.ancientCivs.europe_late_antique_settlements) || [])];
      const nearInp = allInp.find(s => Math.hypot(s.lat - latNum, s.lon - lonNum) < 1.8);
      if (nearInp) {
        html += `<div class="insp-badge">📍 In-Painted Settlement (${nearInp.evidence_tier.replace(/_/g, " ")})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Est. Pop (90% CI)</span><span class="insp-v">~${nearInp.pop_k}k (${nearInp.pop_ci90[0]}–${nearInp.pop_ci90[1]}k) · Conf ${Math.round(nearInp.confidence*100)}%</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Layout Grammar</span><span class="insp-v">${nearInp.layout_archetype.replace(/_/g, " ")}</span></div>`;
        if (nearInp.mix) html += `<div class="insp-row"><span class="insp-k">Composition</span><span class="insp-v">${nearInp.mix.map(m => `${m.family} ${m.pct}%`).join(" · ")}</span></div>`;
        else if (nearInp.ethnolinguistic) html += `<div class="insp-row"><span class="insp-k">Substrate</span><span class="insp-v">${nearInp.ethnolinguistic}</span></div>`;
      }
      // Nearby Autonomous / Uncontacted Ethnolinguistic Group
      const nearEg = (this.globalInpaint.ethnolinguistic_groups || []).find(eg => Math.hypot(eg.lat - latNum, eg.lon - lonNum) < Math.min(5.0, eg.radius_km / 111.0));
      if (nearEg) {
        html += `<div class="insp-badge">🌿 ${nearEg.name}</div>`;
        html += `<div class="insp-row"><span class="insp-k">Family · Status</span><span class="insp-v">${nearEg.family} · ${nearEg.contact_status.replace(/_/g, " ")}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Context</span><span class="insp-v">${nearEg.notes}</span></div>`;
      }
    }
    if (this.persistSubs) {
      const nearTr = (this.persistSubs.transitions || []).find(tr =>
        yrInsp >= tr.y0 && yrInsp <= tr.y1 && Math.hypot(tr.lat - latNum, tr.lon - lonNum) < 3.2
      );
      if (nearTr) {
        const mLbl = nearTr.mode === "elite_dominance" ? "Elite Dominance (Rim Overlay)" : (nearTr.mode === "mass_replacement" ? "Mass Replacement" : "Balanced Admixture (RGB Blend)");
        html += `<div class="insp-badge">🧬 ${mLbl} (${formatYear(nearTr.y0)}–${formatYear(nearTr.y1)})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Lineage Mix</span><span class="insp-v">${nearTr.label}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Successor</span><span class="insp-v">${nearTr.successor_hint}</span></div>`;
      } else {
        const nearDom = (this.persistSubs.domains || []).find(d =>
          yrInsp >= d.y_start && yrInsp <= d.y_persist_end &&
          d.zones.some(z => yrInsp >= z.y_born && Math.hypot(z.lat - latNum, z.lon - lonNum) < Math.min(4.2, z.r_km / 95))
        );
        if (nearDom) {
          html += `<div class="insp-badge">🏛 Persisted Cultural Domain (${formatYear(nearDom.y_start)}–${formatYear(nearDom.y_persist_end)})</div>`;
          html += `<div class="insp-row"><span class="insp-k">Substrate</span><span class="insp-v">${nearDom.name}${nearDom.dynastic_hook ? ` · ${nearDom.dynastic_hook}` : ""}</span></div>`;
          if (nearDom.subsistence_label) {
            html += `<div class="insp-row"><span class="insp-k">Subsistence</span><span class="insp-v">${nearDom.subsistence_label} (~${nearDom.pop_k}k regional pop)</span></div>`;
          }
        }
      }
    }
    if (this.transportEcon) {
      if (nd && this.transportEcon.city_economy && this.transportEcon.city_economy[String(nd.id)]) {
        const ce = this.transportEcon.city_economy[String(nd.id)];
        html += `<div class="insp-badge">⚙ Tile Extraction &amp; City Industry</div>`;
        html += `<div class="insp-row"><span class="insp-k">Extracts</span><span class="insp-v">${ce.ext}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Processes</span><span class="insp-v">${ce.proc}</span></div>`;
      }
      const nearRh = (this.transportEcon.resource_hubs || []).find(rh =>
        yrInsp >= rh.y0 && yrInsp <= rh.y1 && Math.hypot(rh.lat - latNum, rh.lon - lonNum) < 2.6
      );
      if (nearRh) {
        html += `<div class="insp-badge">⛏ Resource Hub: ${nearRh.name}</div>`;
        html += `<div class="insp-row"><span class="insp-k">Commodity</span><span class="insp-v">${nearRh.resource.replace(/_/g, ", ")} -> ${nearRh.industry}</span></div>`;
      }
    }
    if (this.morphByUid && nd) {
      const md = this.morphByUid.get(`node_${nd.id}`);
      if (md) {
        html += `<div class="insp-badge">🧱 Craftsman Guild &amp; 12B Morphology DNA</div>`;
        html += `<div class="insp-row"><span class="insp-k">Guild School</span><span class="insp-v">${md.craft_label}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Founding Pop</span><span class="insp-v">${md.founding_substrate}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Roof · Wall</span><span class="insp-v">${md.roof.replace(/_/g, " ")} · ${md.wall.replace(/_/g, " ")} (T:${Math.round(md.materials.timber*100)}% S:${Math.round(md.materials.stone*100)}% C:${Math.round(md.materials.clay*100)}%)</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Street DNA</span><span class="insp-v">Grid ${Math.round(md.morph.gridness*100)}% · Block ${md.morph.block_m}m · Align ${Math.round(md.morph.alignment*100)}% · Court ${Math.round(md.morph.courtyard*100)}%</span></div>`;
      }
    }
    if (this.bayesMig && this.bayesMig.interactions) {
      const nearIx = this.bayesMig.interactions.find(ix =>
        yrInsp >= ix.y0 && yrInsp <= ix.y1 && Math.hypot(ix.lat - latNum, ix.lon - lonNum) < 2.8
      );
      if (nearIx) {
        html += `<div class="insp-badge">🔀 ${nearIx.type === "same_source_recontact" ? "Branch Re-Convergence" : "Cross-Wave Contact & Admixture"} (~${formatYear(nearIx.year)})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Groups</span><span class="insp-v">${nearIx.label}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Synthesis</span><span class="insp-v">${nearIx.outcome} (~${nearIx.admix_est_pct}% est. admixture · intensity ${Math.round(nearIx.intensity*100)}%)</span></div>`;
      }
    }
    if (this.darkBattles && this.darkBattles.inpainted_battles) {
      const nearDb = this.darkBattles.inpainted_battles.find(db =>
        Math.abs(yrInsp - db.year) <= 180 && Math.hypot(db.lat - latNum, db.lon - lonNum) < 2.2
      );
      if (nearDb) {
        html += `<div class="insp-badge">⚔ Dark-Window Inpainted Clash (~${formatYear(nearDb.year)})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Belligerents</span><span class="insp-v">${nearDb.belligerents}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Forces (90% CI)</span><span class="insp-v">${nearDb.forces_k}k (${nearDb.forces_ci90[0]}–${nearDb.forces_ci90[1]}k) · ${nearDb.chokepoint.replace(/_/g, " ")}</span></div>`;
        html += `<div class="insp-row"><span class="insp-k">Chronicle Filter</span><span class="insp-v">P(occurred) ${Math.round(nearDb.p_occurred*100)}% · P(recorded) ${Math.round(nearDb.p_recorded*100)}%</span></div>`;
      }
    }
    if (this.deepGenealogyABC && this.opts.meso) {
      const hr = this.deepGenealogyABC.hierarchical_regional_abc;
      if (hr) {
        html += `<div class="insp-badge">🧬 Hierarchical Regional ABC (log BF = +${hr.log_bayes_factor_regional_vs_universal})</div>`;
        html += `<div class="insp-row"><span class="insp-k">Model Test</span><span class="insp-v">Region-specific mechanisms decisively beat a universal model</span></div>`;
        const rKey = lonNum > 95 ? "China_Imperial_CHGIS" : (lonNum > 52 ? "Steppe_CentralAsia" : (latNum < 15 && lonNum > -18 && lonNum < 52 ? "Africa_Bantu_Expansion" : "Europe_LateAntique"));
        const rg = hr.regimes && hr.regimes[rKey];
        if (rg) {
          html += `<div class="insp-row"><span class="insp-k">${rg.label}</span><span class="insp-v">${rg.inferred_mode.replace(/_/g, " ")} · Mig ${rg.params.migration_mult.mean}× · Elite ${Math.round(rg.params.elite_dominance.mean*100)}% · Sub ${Math.round(rg.params.substrate_inertia.mean*100)}%</span></div>`;
        }
      }
    }

    const _tEl = document.getElementById("inspPanelTitle"); if (_tEl) _tEl.textContent = "LOCATION INSPECTOR";
    const backBar = `<button id="btnBackChronicle" style="width:100%;margin:0 0 6px;padding:3px 7px;border-radius:5px;border:1px solid #334155;background:rgba(15,23,42,0.8);color:#93c5fd;font-size:10px;font-weight:600;cursor:pointer;text-align:left;">← Back to Chronicle &amp; Forces</button>`;
    const _icEl = document.getElementById("inspContent");
    if (!_icEl) return;
    _icEl.innerHTML = backBar + html;
    const unpinBtn = document.getElementById("btnUnpinInsp");
    if (unpinBtn) {
      unpinBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.pinnedInsp = null;
        this.updateInspector(gx, gy);
      });
    }
    const backChronBtn = document.getElementById("btnBackChronicle");
    if (backChronBtn) {
      backChronBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.pinnedInsp = null;
        this.updateChronicle(true);
      });
    }
  }

  updateLegend() {
    const el = document.getElementById("legend");
    if (this.mode === "prehistory") {
      el.innerHTML = `
        <span class="leg-item"><span class="leg-swatch" style="background:#d4e2f0"></span>Ice Sheets (LGM)</span>
        <span class="leg-item"><span class="leg-swatch" style="background:#588c48"></span>Exposed Shelf / Green Sahara</span>
        <span class="leg-item"><span class="leg-swatch" style="background:#38bdf8"></span>Human Migrations</span>
      `;
    } else if (this.mode === "plague") {
      el.innerHTML = `
        <span class="leg-item"><span class="leg-swatch" style="background:#eb303a"></span>Recorded Outbreak</span>
        <span class="leg-item"><span class="leg-swatch" style="background:#f4a261"></span>1-yr Filter Risk</span>
      `;
    } else if (this.mode === "sim") {
      el.innerHTML = `
        <span class="leg-item"><span class="leg-swatch" style="background:#2a9d8f"></span>Simulated Polities</span>
        <span class="leg-item"><span class="leg-swatch" style="background:repeating-linear-gradient(45deg,#fff0b4 0 2px,#1d2d44 2px 5px)"></span>Foreign Dynasty</span>
      `;
    } else {
      el.innerHTML = `
        <span class="leg-item"><span class="leg-swatch" style="background:#f4a261"></span>Estimated Statehood</span>
        <span class="leg-item"><span class="leg-swatch" style="background:repeating-linear-gradient(45deg,#ffe6aa 0 2px,#1d2d44 2px 5px)"></span>Historical Uncertainty</span>
        <span class="leg-item"><span class="leg-swatch" style="background:#4192c4"></span>Major Rivers</span>
      `;
    }
  }

  jumpTo(key) {
    if (key === "bronze") {
      this.mode = "polities";
      document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === "polities"));
      document.getElementById("simControls").style.display = "none";
      this.opts.fuzzy = true;
      this.opts.hydraulic = true;
      document.getElementById("chkFuzzy").checked = true;
      document.getElementById("chkHydraulic").checked = true;
      const [px, py] = this.latLonToProj(29, 46);
      this.camX = px; this.camY = py; this.zoom = 3.4;
      this.setTime(this.prehistCount + 10); // 2000 BCE
      return;
    }
    if (key === "seasia") {
      this.mode = "polities";
      document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === "polities"));
      document.getElementById("simControls").style.display = "none";
      this.opts.indoSinic = true;
      this.opts.fuzzy = true;
      document.getElementById("chkIndoSinic").checked = true;
      document.getElementById("chkFuzzy").checked = true;
      const [px, py] = this.latLonToProj(10, 105);
      this.camX = px; this.camY = py; this.zoom = 3.6;
      this.setTime(this.prehistCount + 168); // 1200 CE (Angkor Wat peak!)
      return;
    }
    if (key === "world") {
      this.camX = this.cols * 0.5;
      this.camY = this.rows * 0.5;
      if (this.projection === "globe") {
        this.globeLon = 28.0;
        this.globeLat = 26.0;
        this.zoom = Math.max(0.95, (Math.min(this.canvas.width, this.canvas.height) / (this.rows * 0.98)) * 0.92);
      } else {
        this.zoom = Math.max(0.9, Math.min(this.canvas.width / this.cols, this.canvas.height / this.rows) * 0.94);
      }
      this.render();
      return;
    }
    const geoPresets = {
      ca:       { lat: 40,  lon: 68,   z: 4.0 },
      southhem: { lat: -26, lon: 132,  z: 2.3 },
      americas: { lat: 6,   lon: -78,  z: 1.9 },
      europe:   { lat: 47,  lon: 12,   z: 4.5 },
    };
    const gp = geoPresets[key] || { lat: 20, lon: 40, z: 1.4 };
    if (this.projection === "globe") {
      this.globeLat = gp.lat;
      this.globeLon = gp.lon;
      this.camX = this.cols * 0.5;
      this.camY = this.rows * 0.5;
      this.zoom = gp.z * 0.72;
      this.render();
      return;
    }
    const [px, py] = this.latLonToProj(gp.lat, gp.lon);
    this.camX = px;
    this.camY = py;
    this.zoom = gp.z;
    this.render();
  }

  updateChronicle(force = false) {
    const ic = document.getElementById("inspContent");
    if (!ic || (!force && this.pinnedInsp)) return;
    if (window.WHA_CHRONICLE) {
      window.WHA_CHRONICLE.renderInto(this, ic, document.getElementById("inspPanelTitle"));
    }
  }

  setTime(idx) {
    const maxIdx = this.mode === "polities" ? (this.getAtlasYears().length - 1) : this.world.plague.years.length - 1;
    this.timeIdx = Math.max(0, Math.min(maxIdx, idx));
    document.getElementById("timeSlider").max = String(maxIdx);
    document.getElementById("timeSlider").value = String(this.timeIdx);
    const yr = this.getCurrentYear();
    document.getElementById("yearDisplay").textContent = formatYear(yr);
    this.overlayDirty = true;
    this.staticFrameKey = null;
    if (this.pinnedInsp) this.updateInspector(this.pinnedInsp.gx, this.pinnedInsp.gy);
    else this.updateChronicle();
    this.render();
  }

  bindUI() {
    window.addEventListener("resize", () => this.resize());

    // Coalesce high-frequency 120Hz mousemove / trackpad wheel events into 1 smooth rAF render per frame!
    const scheduleRender = () => {
      if (this._rafRenderPending) return;
      this._rafRenderPending = true;
      requestAnimationFrame(() => {
        this._rafRenderPending = false;
        this.render();
      });
    };

    // Pan & zoom (or 3D spherical rotation when in 'globe' mode!)
    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      this.dragging = true;
      this.dragMoved = false;
      this.dragShift = !!e.shiftKey;
      this.dragStart = [e.clientX, e.clientY, this.camX, this.camY, this.globeLon, this.globeLat, this.globeRoll || 0, this.tiltDeg || 90, this.mapRoll || 0];
    });
    window.addEventListener("mousemove", (e) => {
      if (this.dragging) {
        const dx = e.clientX - this.dragStart[0];
        const dy = e.clientY - this.dragStart[1];
        if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;
        if (this.dragShift || e.shiftKey) {
          // Natural pulling-on-the-map Shift+drag EVERYWHERE (3D Globe AND Flat/2.5D):
          // Dragging left turns map right, right turns left; dragging forward/up tilts down (oblique), back/down tilts up!
          if (this.projection === "globe") {
            this.globeRoll = ((this.dragStart[6] || 0) - dx * 0.35 + 360.0) % 360.0;
          } else {
            this.mapRoll = ((this.dragStart[8] || 0) - dx * 0.35 + 360.0) % 360.0;
          }
          const nextTilt = Math.max(30, Math.min(90, (this.dragStart[7] ?? 90) + dy * 0.25));
          this.tiltDeg = Math.round(nextTilt);
          const steps = [90, 60, 45, 30];
          const nearest = steps.reduce((a, b) => Math.abs(b - this.tiltDeg) < Math.abs(a - this.tiltDeg) ? b : a, 90);
          document.querySelectorAll(".btn-tilt").forEach((b) => b.classList.toggle("active", Number(b.dataset.tilt) === nearest));
        } else if (this.projection === "globe") {
          // Exact 1:1 spherical drag scale rotated into current heading frame — NEVER snap camX/camY!
          const rRad = (this.globeRoll || 0) * Math.PI / 180.0;
          const tSin = this.tiltDeg < 89 ? Math.sin(this.tiltDeg * Math.PI / 180) : 1.0;
          const dyAdj = dy / Math.max(0.45, tSin);
          const rdx = dx * Math.cos(rRad) + dyAdj * Math.sin(rRad);
          const rdy = -dx * Math.sin(rRad) + dyAdj * Math.cos(rRad);
          const degPerPx = (180.0 / Math.PI) / Math.max(20.0, this.rows * 0.46 * this.zoom);
          const lonScale = degPerPx / Math.max(0.25, Math.cos(this.dragStart[5] * Math.PI / 180));
          let nLon = (this.dragStart[4] - rdx * lonScale) % 360.0;
          if (nLon > 180.0) nLon -= 360.0;
          if (nLon < -180.0) nLon += 360.0;
          this.globeLon = nLon;
          this.globeLat = Math.max(-85.0, Math.min(85.0, this.dragStart[5] + rdy * degPerPx));
        } else {
          const rRad = -(this.mapRoll || 0) * Math.PI / 180.0;
          const tSin = this.tiltDeg < 89 ? Math.sin(this.tiltDeg * Math.PI / 180) : 1.0;
          const dyAdj = dy / Math.max(0.45, tSin);
          const rdx = dx * Math.cos(rRad) - dyAdj * Math.sin(rRad);
          const rdy = dx * Math.sin(rRad) + dyAdj * Math.cos(rRad);
          this.camX = this.dragStart[2] - rdx / this.zoom;
          this.camY = this.dragStart[3] - rdy / this.zoom;
        }
        scheduleRender();
      } else if (!this.pinnedInsp && !this.playing) {
        const nowInsp = performance.now();
        if (!this._lastInspMs || nowInsp - this._lastInspMs >= 75) {
          this._lastInspMs = nowInsp;
          const rect = this.canvas.getBoundingClientRect();
          const [gx, gy] = this.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
          this.updateInspector(gx, gy);
        }
      }
    });
    window.addEventListener("mouseup", (e) => {
      if (this.dragging && !this.dragMoved) {
        // Click pins the Inspector on this location without hijacking or snapping the camera!
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const [cgx, cgy] = this.screenToGrid(sx, sy);
        this.pinnedInsp = { gx: cgx, gy: cgy };
        this.updateInspector(cgx, cgy);
      }
      const wasDrag = this.dragging && this.dragMoved;
      this.dragging = false;
      if (wasDrag) { this.staticFrameKey = null; scheduleRender(); }
    });
    window.addEventListener("blur", () => { this.dragging = false; });

    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      // Normalize mouse wheel vs. smooth Mac trackpad pixel deltas (and ignore deltaY === 0 horizontal scroll!)
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 24;
      else if (e.deltaMode === 2) dy *= 300;
      if (Math.abs(dy) < 0.01) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const [pxBefore, pyBefore] = this.screenToProj(sx, sy);
      // Smooth proportional exponential zoom (gentle on Mac trackpads, responsive on mouse wheels, ZERO giant jumps!)
      const clampedDy = Math.max(-140, Math.min(140, dy));
      const factor = Math.exp(-clampedDy * (e.ctrlKey ? 0.0085 : 0.0028));
      const nextZoom = Math.max(0.85, Math.min(32000, this.zoom * factor));
      if (!Number.isFinite(nextZoom) || nextZoom === this.zoom) return;
      this._isZoomingOrPanning = true;
      clearTimeout(this._zoomSettleTmr);
      this._zoomSettleTmr = setTimeout(() => {
        this._isZoomingOrPanning = false;
        this.staticFrameKey = null;
        this.render();
      }, 120);
      if (this.projection === "globe") {
        // Google Earth-style centered-globe zoom: keep the sphere ALWAYS dead-center on screen (camX=cols/2, camY=rows/2)
        // and rotate (globeLon, globeLat) gently toward the cursor's lat/lon so zooming in/out NEVER snaps or drifts off-center!
        const [gxBefore, gyBefore] = this.screenToGrid(sx, sy);
        this.camX = this.cols * 0.5;
        this.camY = this.rows * 0.5;
        this.zoom = nextZoom;
        if (Number.isFinite(gxBefore) && Number.isFinite(gyBefore) && gxBefore >= 0 && gxBefore < this.cols) {
          const [gxAfter, gyAfter] = this.screenToGrid(sx, sy);
          if (Number.isFinite(gxAfter) && Number.isFinite(gyAfter) && gxAfter >= 0 && gxAfter < this.cols) {
            const gG = this.world.grid;
            const dLon = (gxBefore - gxAfter) * (gG.lon1 - gG.lon0) / (this.cols - 1);
            const dLat = (gyBefore - gyAfter) * (gG.lat1 - gG.lat0) / (this.rows - 1);
            if (Math.abs(dLon) < 40 && Math.abs(dLat) < 40) {
              let nLon = (this.globeLon + dLon) % 360.0;
              if (nLon > 180.0) nLon -= 360.0;
              if (nLon < -180.0) nLon += 360.0;
              this.globeLon = nLon;
              this.globeLat = Math.max(-85.0, Math.min(85.0, this.globeLat + dLat));
            }
          }
        }
      } else {
        this.zoom = nextZoom;
        const [pxAfter, pyAfter] = this.screenToProj(sx, sy);
        if (Number.isFinite(pxBefore) && Number.isFinite(pxAfter) && Number.isFinite(pyBefore) && Number.isFinite(pyAfter)) {
          this.camX += pxBefore - pxAfter;
          this.camY += pyBefore - pyAfter;
        }
      }
      scheduleRender();
    }, { passive: false });

    // Mobile & touch controls: 1-finger pan / 3D globe rotation, 2-finger pinch-to-zoom, tap to inspect
    this.pinchStart = null;
    this.canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (e.touches.length === 1) {
        const t = e.touches[0];
        this.dragging = true;
        this.dragMoved = false;
        this.pinchStart = null;
        this.dragStart = [t.clientX, t.clientY, this.camX, this.camY, this.globeLon, this.globeLat];
      } else if (e.touches.length === 2) {
        this.dragging = false;
        const t0 = e.touches[0], t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const cx = (t0.clientX + t1.clientX) * 0.5;
        const cy = (t0.clientY + t1.clientY) * 0.5;
        this.pinchStart = {
          dist: Math.max(10, dist),
          zoom: this.zoom,
          cx, cy,
          globeRoll: this.globeRoll || 0,
          mapRoll: this.mapRoll || 0,
          tiltDeg: this.tiltDeg || 90,
          mode: null, // Locks cleanly to either "zoom" or "tilt_rot" so they NEVER fight each other!
        };
      }
    }, { passive: false });

    this.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && this.dragging) {
        const t = e.touches[0];
        const dx = t.clientX - this.dragStart[0];
        const dy = t.clientY - this.dragStart[1];
        if (Math.abs(dx) + Math.abs(dy) > 4) this.dragMoved = true;
        if (this.projection === "globe") {
          const degPerPx = 0.34 / Math.max(0.7, this.zoom);
          let nLon = (this.dragStart[4] - dx * degPerPx) % 360.0;
          if (nLon > 180.0) nLon -= 360.0;
          if (nLon < -180.0) nLon += 360.0;
          this.globeLon = nLon;
          this.globeLat = Math.max(-80.0, Math.min(80.0, this.dragStart[5] + dy * degPerPx));
          this.camX = this.cols * 0.5;
          this.camY = this.rows * 0.5;
        } else {
          this.camX = this.dragStart[2] - dx / this.zoom;
          this.camY = this.dragStart[3] - dy / this.zoom;
        }
        scheduleRender();
      } else if (e.touches.length === 2 && this.pinchStart) {
        const t0 = e.touches[0], t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const cxNow = (t0.clientX + t1.clientX) * 0.5;
        const cyNow = (t0.clientY + t1.clientY) * 0.5;
        const dcx = cxNow - this.pinchStart.cx;
        const dcy = cyNow - this.pinchStart.cy;
        const dDist = Math.abs(dist - this.pinchStart.dist);
        const dMove = Math.hypot(dcx, dcy);
        // Lock gesture mode once past deadzone: pinch = pure zoom; two-finger drag = pure tilt + rotate!
        if (!this.pinchStart.mode) {
          if (dDist > 14 && dDist > dMove * 0.9) this.pinchStart.mode = "zoom";
          else if (dMove > 10) this.pinchStart.mode = "tilt_rot";
        }
        this._isZoomingOrPanning = true;
        if (this.pinchStart.mode === "tilt_rot") {
          this.tiltDeg = Math.round(Math.max(30, Math.min(90, this.pinchStart.tiltDeg + dcy * 0.30)));
          if (this.projection === "globe") {
            this.globeRoll = (this.pinchStart.globeRoll - dcx * 0.35 + 360.0) % 360.0;
          } else {
            this.mapRoll = (this.pinchStart.mapRoll - dcx * 0.35 + 360.0) % 360.0;
          }
        } else if (this.pinchStart.mode === "zoom") {
          const rect = this.canvas.getBoundingClientRect();
          const sx = cxNow - rect.left;
          const sy = cyNow - rect.top;
          const [pxBefore, pyBefore] = this.screenToProj(sx, sy);
          this.zoom = Math.max(0.85, Math.min(32000, this.pinchStart.zoom * (dist / this.pinchStart.dist)));
          const [pxAfter, pyAfter] = this.screenToProj(sx, sy);
          this.camX += pxBefore - pxAfter;
          this.camY += pyBefore - pyAfter;
        }
        clearTimeout(this._zoomSettleTmr);
        this._zoomSettleTmr = setTimeout(() => { this._isZoomingOrPanning = false; this.staticFrameKey = null; this.render(); }, 120);
        scheduleRender();
      }
    }, { passive: false });

    this.canvas.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) {
        if (this.dragging && !this.dragMoved && e.changedTouches.length === 1) {
          const t = e.changedTouches[0];
          const rect = this.canvas.getBoundingClientRect();
          const [gx, gy] = this.screenToGrid(t.clientX - rect.left, t.clientY - rect.top);
          this.updateInspector(gx, gy);
        }
        const wasDrag = this.dragging && this.dragMoved;
        this.dragging = false;
        this.pinchStart = null;
        if (wasDrag && this.projection === "globe") this.render();
      }
    }, { passive: false });

    // Collapsible side panels (start collapsed by default so user lands straight on the full-screen 3D globe!)
    const hudLeft = document.querySelector(".hud-left");
    const hudRight = document.querySelector(".hud-right");
    const btnL = document.getElementById("btnToggleLeft");
    const btnR = document.getElementById("btnToggleRight");
    if (hudLeft) hudLeft.classList.add("collapsed");
    if (hudRight) hudRight.classList.add("collapsed");
    if (btnL && hudLeft) btnL.addEventListener("click", () => hudLeft.classList.toggle("collapsed"));
    if (btnR && hudRight) btnR.addEventListener("click", () => hudRight.classList.toggle("collapsed"));

    // Mode tabs
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const nextMode = btn.dataset.mode;
        this.playing = false;
        document.getElementById("btnPlay").textContent = "▶ Play";
        if (nextMode === "sim") {
          this.initSimFromCurrentDecade();
          return;
        }
        document.getElementById("simControls").style.display = "none";
        this.mode = nextMode;
        this.pinnedInsp = null;
        this.setTime(this.mode === "prehistory" ? 8 : (this.mode === "polities" ? this.timeIdx : 0));
        this.updateLegend();
        this.updateChronicle(true);
        if (this.mode === "plague") this.jumpTo("europe");
      });
    });

    // Live simulation controls
    document.getElementById("btnBranchSim").addEventListener("click", () => {
      this.initSimFromCurrentDecade();
    });
    document.getElementById("simAgg").addEventListener("input", (e) => {
      this.sim.agg = Number(e.target.value);
      document.getElementById("valAgg").textContent = `${this.sim.agg.toFixed(1)}×`;
    });
    document.getElementById("simReach").addEventListener("input", (e) => {
      this.sim.reach = Number(e.target.value);
      document.getElementById("valReach").textContent = `${this.sim.reach.toFixed(0)}d`;
    });
    document.getElementById("simFrag").addEventListener("input", (e) => {
      this.sim.frag = Number(e.target.value);
      document.getElementById("valFrag").textContent = `${this.sim.frag.toFixed(1)}×`;
    });

    // Region jumps & Map Projection selector (ONLY buttons with data-jump, NOT Layers/Info panel toggles!)
    document.querySelectorAll(".jump[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => this.jumpTo(btn.dataset.jump));
    });
    const projSel = document.getElementById("projSelect");
    if (projSel) {
      projSel.addEventListener("change", (e) => {
        // Preserve exact current (lat, lon) center and zoom level when switching projections!
        const g = this.world && this.world.grid;
        let curLat = this.globeLat || 26.0, curLon = this.globeLon || 22.0;
        if (this.projection !== "globe" && g) {
          const rect = this.canvas.getBoundingClientRect();
          const [cgx, cgy] = this.screenToGrid(rect.width * 0.5, rect.height * 0.5);
          if (Number.isFinite(cgx) && Number.isFinite(cgy)) {
            curLon = g.lon0 + (cgx / (this.cols - 1)) * (g.lon1 - g.lon0);
            curLat = g.lat0 + (cgy / (this.rows - 1)) * (g.lat1 - g.lat0);
          }
        }
        const prevZoom = this.zoom;
        this.projection = e.target.value;
        this.buildProjLut();
        this.overlayDirty = true;
        this.staticFrameKey = null;
        if (this.projection === "globe") {
          this.globeLon = curLon;
          this.globeLat = Math.max(-85, Math.min(85, curLat));
          this.zoom = prevZoom;
        } else if (g) {
          const [px, py] = this.latLonToProj(curLat, curLon);
          if (Number.isFinite(px) && Number.isFinite(py)) {
            this.camX = px;
            this.camY = py;
          }
          this.zoom = prevZoom;
        }
        this.rebuildMacroOverlay();
        this.render();
      });
    }
    const styleSel = document.getElementById("styleSelect");
    if (styleSel) {
      const syncStyle = (st) => {
        this.visualStyle = st;
        this.overlayDirty = true;
        this.render();
      };
      this.visualStyle = styleSel.value || "network";
      styleSel.addEventListener("change", (e) => syncStyle(e.target.value));
    }

    const netW = document.getElementById("netWeightSlider");
    if (netW) {
      netW.addEventListener("input", (e) => {
        const pct = Number(e.target.value);
        this.netWeight = pct / 100.0;
        const lbl = document.getElementById("valNetWeight");
        if (lbl) lbl.textContent = `${pct}%`;
        this.overlayDirty = true;
        this.render();
      });
    }

    // Layer toggles
    const bindChk = (id, key, dirty = true) => {
      document.getElementById(id).addEventListener("change", (e) => {
        this.opts[key] = e.target.checked;
        if (dirty) this.overlayDirty = true;
        this.render();
      });
    };
    bindChk("chkPolities", "polities", true);
    bindChk("chkOrganism", "organism", false);
    bindChk("chkResourceFlows", "resourceFlows", false);
    bindChk("chkFuzzy", "fuzzy", true);
    bindChk("chkHydraulic", "hydraulic", true);
    bindChk("chkIndoSinic", "indoSinic", true);
    bindChk("chkCAInpaint", "caInpaint", true);
    bindChk("chkBayesMig", "bayesMig", false);
    if (document.getElementById("chkAdnaOverlay")) bindChk("chkAdnaOverlay", "adnaOverlay", false);
    if (document.getElementById("chkFaunaOverlay")) bindChk("chkFaunaOverlay", "faunaOverlay", false);
    bindChk("chkGlobalInpaint", "globalInpaint", false);
    bindChk("chkDarkBattles", "darkBattles", false);
    bindChk("chkAncientCivs", "ancientCivs", false);
    bindChk("chkPFResid", "pfResid", false);
    bindChk("chkHouses", "houses", false);
    bindChk("chkMeso", "meso", false);
    bindChk("chkProxies", "proxies", false);
    bindChk("chkOverlap", "overlap", true);
    bindChk("chkUncertainty", "uncertainty", true);
    bindChk("chkRoutes", "routes", false);
    bindChk("chkTrees", "trees", false);
    bindChk("chkLabels", "labels", false);

    document.getElementById("caViewMode").addEventListener("change", (e) => {
      this.opts.caView = e.target.value;
      this.overlayDirty = true;
      this.render();
    });

    // Zoom buttons
    document.getElementById("btnZoomIn").addEventListener("click", () => {
      this.zoom = Math.min(32000, this.zoom * 1.45);
      this.render();
    });
    // Stage 1: 2.5D Pixel-Art Tilt Controls (90° Top-Down, 60°, 45°, 30° Oblique — works on 3D Globe AND Flat maps!)
    const setTilt = (deg) => {
      this.tiltDeg = deg;
      document.querySelectorAll(".btn-tilt").forEach((b) => b.classList.toggle("active", Number(b.dataset.tilt) === deg));
      this.staticFrameKey = null;
      this.render();
    };
    document.querySelectorAll(".btn-tilt").forEach((b) => b.addEventListener("click", () => setTilt(Number(b.dataset.tilt))));
    window.addEventListener("keydown", (e) => {
      if (!e.shiftKey) return;
      const steps = [90, 60, 45, 30];
      const idx = steps.indexOf(this.tiltDeg);
      if (e.key === "ArrowDown" && idx >= 0 && idx < steps.length - 1) { e.preventDefault(); setTilt(steps[idx + 1]); }
      else if (e.key === "ArrowUp" && idx > 0) { e.preventDefault(); setTilt(steps[idx - 1]); }
    });
    document.getElementById("btnZoomOut").addEventListener("click", () => {
      this.zoom = Math.max(0.9, this.zoom / 1.45);
      this.render();
    });
    const snapNearestCity = (targetZoom) => {
      let best = null, bd = Infinity;
      for (const nd of this.world.nodes) {
        if (/^(desert|steppe|forest|farmland)\s+\d/.test(nd.name)) continue;
        const [px, py] = this.gridToProj(nd.gx, nd.gy);
        const d = Math.hypot(px - this.camX, py - this.camY);
        if (d < bd) { bd = d; best = nd; }
      }
      if (best) {
        const [px, py] = this.gridToProj(best.gx, best.gy);
        this.camX = px;
        this.camY = py;
      }
      const projMult = (this.projection === "cahill" || this.projection === "equalearth") ? 2.2 : 1.0;
      this.zoom = Math.min(32000, targetZoom * projMult);
      this.render();
    };
    document.getElementById("btnZoomCity").addEventListener("click", () => snapNearestCity(28.0));
    document.getElementById("btnZoomStreet").addEventListener("click", () => snapNearestCity(7500.0));

    // Time controls
    document.getElementById("timeSlider").addEventListener("input", (e) => {
      this.setTime(Number(e.target.value));
    });
    document.getElementById("btnStepBack").addEventListener("click", () => this.setTime(this.timeIdx - 1));
    document.getElementById("btnStepFwd").addEventListener("click", () => {
      if (this.mode === "sim") this.stepSimulation();
      else this.setTime(this.timeIdx + 1);
    });
    this.chronicleVerbosity = "normal";
    document.querySelectorAll("#chronicleVerbosity button").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.chronicleVerbosity = btn.dataset.verb || "normal";
        document.querySelectorAll("#chronicleVerbosity button").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.style.opacity = on ? "1" : "0.65";
        });
        this.pinnedInsp = null;
        this.updateChronicle(true);
      });
    });
    document.getElementById("btnPlay").addEventListener("click", () => {
      this.playing = !this.playing;
      document.getElementById("btnPlay").textContent = this.playing ? "⏸ Pause" : "▶ Play";
    });
    const speeds = [1, 3, 6];
    let spIdx = 0;
    document.getElementById("btnSpeed").addEventListener("click", (e) => {
      spIdx = (spIdx + 1) % speeds.length;
      this.speed = speeds[spIdx];
      e.target.textContent = `${this.speed}×`;
    });
    const btnLog = document.getElementById("btnLogTime");
    if (btnLog) {
      btnLog.addEventListener("click", () => {
        this.logTime = !this.logTime;
        btnLog.textContent = this.logTime ? "Auto" : "Lin";
        btnLog.style.opacity = this.logTime ? "1.0" : "0.65";
      });
    }
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.world) this.render();
  }

  // Adaptive Information-Rate Pacing: measures actual political turnover + urban/infrastructure growth
  // between decade t and t+1 so every period delivers a similar visual rate of historical change!
  getDecadeActivityMult() {
    const key = `${this.mode}:${this.timeIdx}`;
    if (this._actKey === key && this._actMult != null) return this._actMult;
    this.updateOrganismState();
    const yr = this.world.decades[Math.min(this.timeIdx, this.world.decades.length - 1)] || 0;
    const yrNext = this.world.decades[Math.min(this.timeIdx + 1, this.world.decades.length - 1)] || yr + 10;
    const nodes = this.world.nodes;
    let flips = 0, urbGain = 0;
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      if (this.isSynth[nd.id]) continue;
      const p0 = this.orgNodePol[nd.id], p1 = this.orgNextPol[nd.id];
      if (p0 !== p1) flips++;
      if (nd.fy == null || yrNext >= nd.fy) {
        const u0 = this.getCityUrbanK(nd.id, yr);
        const u1 = this.getCityUrbanK(nd.id, yrNext);
        if (u1 > u0) urbGain += (u1 - u0);
      }
    }
    // Combine political flips + log-scaled urban/rail expansion into a smooth [0.28x .. 6.0x] dwell multiplier
    const polTerm = Math.min(2.6, Math.sqrt(flips) * 0.28);
    const urbTerm = Math.min(3.4, Math.log1p(urbGain * 0.04) * 0.62);
    const modInfra = yr >= 1840 ? Math.min(1.6, (yr - 1830) / 110.0) : 0.0;
    const mult = Math.max(0.28, Math.min(6.2, 0.22 + polTerm + urbTerm + modInfra));
    this._actKey = key;
    this._actMult = mult;
    return mult;
  }

  loop(ts) {
    if (this.playing) {
      let interval = 600 / this.speed;
      if (this.logTime && this.mode === "polities" && this.world?.decades) {
        interval *= this.getDecadeActivityMult();
      }
      // Guarantee every decade that grows new network edges gets a full, clearly visible 60fps growth window
      // (fixes early BCE ticks like Byblos/Akkad flashing past in 168ms so edges looked like they popped in!)
      const cLen = (this.polNetCache && this.polNetCache.conquests) ? this.polNetCache.conquests.length : 0;
      if (this.mode === "polities" && (cLen > 0 || this.timeIdx === this.prehistCount - 1)) {
        const minGrowMs = (cLen >= 12 ? 1250 : 900) / Math.max(0.25, this.speed);
        if (interval < minGrowMs) interval = minGrowMs;
      }
      const elapsed = ts - this.lastTick;
      if (elapsed >= interval) {
        this.lastTick = ts;
        this.playFrac = 0.0;
        this.animPhase = (ts * 0.00045) % 1.0;
        try {
          if (this.mode === "sim") {
            this.stepSimulation();
          } else {
            const maxIdx = this.mode === "polities" ? (this.getAtlasYears().length - 1) : this.world.plague.years.length - 1;
            this.setTime(this.timeIdx >= maxIdx ? 0 : this.timeIdx + 1);
          }
        } catch (err) {
          console.error("Playback step error:", err);
          this.playing = false;
          document.getElementById("btnPlay").textContent = "▶ Play";
        }
      } else if (this.mode === "polities" && (!this.lastFracDraw || ts - this.lastFracDraw >= 16)) {
        // Silky 60fps organic tendril propagation using <1ms cached staticFrameCanvas!
        this.lastFracDraw = ts;
        this.playFrac = Math.max(0.0, Math.min(1.0, elapsed / interval));
        if (this.world && !this.dragging) this.render();
      }
    } else if (this.opts.organism && this.mode !== "plague" && (!this.lastAnimDraw || ts - this.lastAnimDraw >= 120)) {
      // Only run idle organism pulse animation when paused so Play never contends with idle redraws
      this.lastAnimDraw = ts;
      this.animPhase = (ts * 0.00045) % 1.0;
      if (this.world && !this.dragging) this.render();
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

window.app = new AtlasApp();
