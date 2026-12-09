// Live On-Demand OpenFreeMap z=13 Vector Tile -> Pixel-Art Street/Building/Water Heightfield Engine
// Zero external dependencies, zero disk space, CORS-enabled global street layouts for 100% of Earth!
// Each cached tile is a 256x256 Uint8Array (64 KB) with material codes:
//   0 = open land (transparent -> fractal fields & pixel trees show through)
//   1 = real OSM river / canal / lake / harbour water
//   2 = real OSM park / wood / garden
//   3 = real OSM street (residential / tertiary / secondary / primary)
//   4 = real OSM motorway / trunk highway (appears >= 1945 CE)
//   5 = real OSM building footprint / dense urban block (filled with regional material-culture roofs!)
//   6 = real OSM urban block interior (suburb/residential landuse between streets)
(function (global) {
  "use strict";

  const TILE_Z = 13;
  const TILE_SZ = 256;
  const MAX_CACHE = 48;

  // Minimal fast Protobuf wire reader for Mapbox Vector Tiles (MVT v2)
  function readVarint(buf, p) {
    let val = 0, shift = 0;
    while (p.i < p.end) {
      const b = buf[p.i++];
      val |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) return val >>> 0;
      shift += 7;
      if (shift > 35) break;
    }
    return val >>> 0;
  }
  function readSVarint(buf, p) {
    const v = readVarint(buf, p);
    return (v >>> 1) ^ -(v & 1);
  }
  function skipField(buf, p, wt) {
    if (wt === 0) readVarint(buf, p);
    else if (wt === 1) p.i += 8;
    else if (wt === 2) p.i += readVarint(buf, p);
    else if (wt === 5) p.i += 4;
    else p.i = p.end;
  }
  const td = new TextDecoder("utf-8");
  function readStr(buf, p, len) {
    const s = td.decode(buf.subarray(p.i, p.i + len));
    p.i += len;
    return s;
  }

  function decodeGeom(garr, gtype) {
    const lines = [];
    let i = 0, cx = 0, cy = 0, cur = null;
    const n = garr.length;
    while (i < n) {
      const cmdInt = garr[i++];
      const cmd = cmdInt & 7, cnt = cmdInt >>> 3;
      if (cmd === 1) { // MoveTo
        for (let k = 0; k < cnt; k++) {
          cx += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
          cy += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
          cur = [cx, cy];
          lines.push(cur);
        }
      } else if (cmd === 2) { // LineTo
        if (!cur) { cur = [cx, cy]; lines.push(cur); }
        for (let k = 0; k < cnt; k++) {
          cx += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
          cy += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
          cur.push(cx, cy);
        }
      } else if (cmd === 7) { // ClosePath
        if (cur && cur.length >= 4) cur.push(cur[0], cur[1]);
      } else break;
    }
    return lines;
  }

  const WANT_LAYERS = new Set(["water", "waterway", "park", "landcover", "landuse", "transportation", "building"]);

  function parseMvt(buf) {
    const layers = {};
    const p = { i: 0, end: buf.length };
    while (p.i < p.end) {
      const tag = readVarint(buf, p);
      const fn = tag >>> 3, wt = tag & 7;
      if (fn === 3 && wt === 2) {
        const len = readVarint(buf, p);
        const lEnd = p.i + len;
        const lp = { i: p.i, end: lEnd };
        p.i = lEnd;
        let name = "", extent = 4096;
        const keys = [], vals = [], rawFeats = [];
        while (lp.i < lp.end) {
          const lt = readVarint(buf, lp);
          const lfn = lt >>> 3, lwt = lt & 7;
          if (lfn === 1 && lwt === 2) { name = readStr(buf, lp, readVarint(buf, lp)); }
          else if (lfn === 2 && lwt === 2) {
            const flen = readVarint(buf, lp);
            rawFeats.push([lp.i, lp.i + flen]);
            lp.i += flen;
          } else if (lfn === 3 && lwt === 2) { keys.push(readStr(buf, lp, readVarint(buf, lp))); }
          else if (lfn === 4 && lwt === 2) {
            const vlen = readVarint(buf, lp);
            const vp = { i: lp.i, end: lp.i + vlen };
            lp.i += vlen;
            let v = null;
            while (vp.i < vp.end) {
              const vt = readVarint(buf, vp);
              const vfn = vt >>> 3, vwt = vt & 7;
              if (vfn === 1 && vwt === 2) v = readStr(buf, vp, readVarint(buf, vp));
              else if (vfn === 4 && vwt === 0) v = readVarint(buf, vp);
              else if (vfn === 5 && vwt === 0) v = readVarint(buf, vp);
              else if (vfn === 6 && vwt === 0) v = readSVarint(buf, vp);
              else if (vfn === 7 && vwt === 0) v = readVarint(buf, vp) !== 0;
              else skipField(buf, vp, vwt);
            }
            vals.push(v);
          } else if (lfn === 5 && lwt === 0) { extent = readVarint(buf, lp); }
          else skipField(buf, lp, lwt);
        }
        if (!WANT_LAYERS.has(name)) continue;
        const feats = [];
        for (let fi = 0; fi < rawFeats.length; fi++) {
          const fp = { i: rawFeats[fi][0], end: rawFeats[fi][1] };
          let gtype = 0, cls = "";
          const tags = [], geom = [];
          while (fp.i < fp.end) {
            const ft = readVarint(buf, fp);
            const ffn = ft >>> 3, fwt = ft & 7;
            if (ffn === 2 && fwt === 2) {
              const tEnd = fp.i + readVarint(buf, fp);
              while (fp.i < tEnd) tags.push(readVarint(buf, fp));
            } else if (ffn === 3 && fwt === 0) {
              gtype = readVarint(buf, fp);
            } else if (ffn === 4 && fwt === 2) {
              const gEnd = fp.i + readVarint(buf, fp);
              while (fp.i < gEnd) geom.push(readVarint(buf, fp));
            } else skipField(buf, fp, fwt);
          }
          for (let ti = 0; ti + 1 < tags.length; ti += 2) {
            if (keys[tags[ti]] === "class") { cls = vals[tags[ti + 1]] || ""; break; }
          }
          if (geom.length) feats.push({ gtype, cls, lines: decodeGeom(geom, gtype) });
        }
        layers[name] = { extent, feats };
      } else skipField(buf, p, wt);
    }
    return layers;
  }

  async function maybeGunzip(ab) {
    const u8 = new Uint8Array(ab);
    if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("gzip");
      const stream = new Response(u8).body.pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return u8;
  }

  class LiveOsmTileEngine {
    constructor(onTileReady) {
      this.onTileReady = onTileReady;
      this.tpl = null;
      this.tplPromise = null;
      this.cache = new Map();     // "x/y" -> { mat: Uint8Array(256*256), tx, ty }
      this.loading = new Set();
      this.offCvs = document.createElement("canvas");
      this.offCvs.width = TILE_SZ;
      this.offCvs.height = TILE_SZ;
      this.offCtx = this.offCvs.getContext("2d", { willReadFrequently: true });
    }

    ensureTemplate() {
      if (this.tpl) return Promise.resolve(this.tpl);
      if (!this.tplPromise) {
        this.tplPromise = fetch("https://tiles.openfreemap.org/planet")
          .then((r) => r.ok ? r.json() : null)
          .then((j) => {
            if (j && j.tiles && j.tiles[0]) this.tpl = j.tiles[0];
            return this.tpl;
          })
          .catch(() => null);
      }
      return this.tplPromise;
    }

    lonLatToTileFloat(lon, lat) {
      const n = 1 << TILE_Z;
      const fx = ((lon + 180.0) / 360.0) * n;
      const lr = Math.max(-85, Math.min(85, lat)) * (Math.PI / 180.0);
      const fy = ((1.0 - Math.asinh(Math.tan(lr)) / Math.PI) * 0.5) * n;
      return [fx, fy];
    }

    getTile(tx, ty) {
      const k = `${tx}/${ty}`;
      const hit = this.cache.get(k);
      if (hit) return hit;
      if (!this.loading.has(k) && this.loading.size < 8) {
        this.loading.add(k);
        this.ensureTemplate().then((tpl) => {
          if (!tpl) { this.loading.delete(k); return; }
          const url = tpl.replace("{z}", String(TILE_Z)).replace("{x}", String(tx)).replace("{y}", String(ty));
          return fetch(url)
            .then((r) => r.ok ? r.arrayBuffer() : null)
            .then((ab) => ab ? maybeGunzip(ab) : null)
            .then((u8) => {
              this.loading.delete(k);
              if (!u8 || u8.length < 8) {
                // Cache empty tile so we don't refetch open ocean/wilderness
                this._putCache(k, { mat: new Uint8Array(TILE_SZ * TILE_SZ), tx, ty, empty: true });
                return;
              }
              const mat = this._rasterize(parseMvt(u8));
              this._putCache(k, { mat, tx, ty, empty: false });
              if (this.onTileReady) this.onTileReady();
            });
        }).catch(() => { this.loading.delete(k); });
      }
      return null;
    }

    _putCache(k, val) {
      if (this.cache.size >= MAX_CACHE) {
        const firstK = this.cache.keys().next().value;
        if (firstK !== undefined) this.cache.delete(firstK);
      }
      this.cache.set(k, val);
    }

    _rasterize(layers) {
      const ctx = this.offCtx;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, TILE_SZ, TILE_SZ);
      ctx.fillStyle = "rgb(0,0,0)";
      ctx.fillRect(0, 0, TILE_SZ, TILE_SZ);

      const drawPolys = (layer, filterFn, fillCol) => {
        if (!layer) return;
        const sc = TILE_SZ / layer.extent;
        ctx.fillStyle = fillCol;
        ctx.beginPath();
        for (let i = 0; i < layer.feats.length; i++) {
          const ft = layer.feats[i];
          if (filterFn && !filterFn(ft.cls)) continue;
          for (let li = 0; li < ft.lines.length; li++) {
            const ln = ft.lines[li];
            if (ln.length < 6) continue;
            ctx.moveTo(ln[0] * sc, ln[1] * sc);
            for (let j = 2; j < ln.length; j += 2) ctx.lineTo(ln[j] * sc, ln[j + 1] * sc);
            ctx.closePath();
          }
        }
        ctx.fill("evenodd");
      };

      const drawLines = (layer, filterFn, strokeCol, lw) => {
        if (!layer) return;
        const sc = TILE_SZ / layer.extent;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i < layer.feats.length; i++) {
          const ft = layer.feats[i];
          if (filterFn && !filterFn(ft.cls)) continue;
          for (let li = 0; li < ft.lines.length; li++) {
            const ln = ft.lines[li];
            if (ln.length < 4) continue;
            ctx.moveTo(ln[0] * sc, ln[1] * sc);
            for (let j = 2; j < ln.length; j += 2) ctx.lineTo(ln[j] * sc, ln[j + 1] * sc);
          }
        }
        ctx.stroke();
      };

      // Encode material ID directly into the Red channel (R = 0..6):
      // 1) Urban landuse blocks (R=6)
      drawPolys(layers.landuse, (c) => c === "residential" || c === "commercial" || c === "industrial" || c === "retail" || c === "suburb" || c === "quarter" || c === "neighbourhood", "rgb(6,0,0)");
      // 2) Parks & urban woods (R=2)
      drawPolys(layers.park, null, "rgb(2,0,0)");
      drawPolys(layers.landcover, (c) => c === "wood" || c === "grass", "rgb(2,0,0)");
      // 3) Real OSM building footprints (R=5)
      drawPolys(layers.building, null, "rgb(5,0,0)");
      // 4) Real OSM streets (R=3) and motorways/trunks (R=4)
      drawLines(layers.transportation, (c) => c === "minor" || c === "service" || c === "tertiary", "rgb(3,0,0)", 1.35);
      drawLines(layers.transportation, (c) => c === "secondary" || c === "primary", "rgb(3,0,0)", 2.15);
      drawLines(layers.transportation, (c) => c === "trunk" || c === "motorway", "rgb(4,0,0)", 2.75);
      // 5) Real OSM water & rivers on top (R=1)
      drawPolys(layers.water, null, "rgb(1,0,0)");
      drawLines(layers.waterway, (c) => c === "river" || c === "canal", "rgb(1,0,0)", 2.0);

      const img = ctx.getImageData(0, 0, TILE_SZ, TILE_SZ).data;
      const mat = new Uint8Array(TILE_SZ * TILE_SZ);
      for (let i = 0, j = 0; i < mat.length; i++, j += 4) mat[i] = img[j];
      return mat;
    }
  }

  global.LiveOsmTileEngine = LiveOsmTileEngine;
})(window);
