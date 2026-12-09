// Main-Thread Manager for Contiguous Streaming OpenFreeMap z=12 Heightfield Tiles
// Delegates 100% of fetch + gunzip + MVT decode + rasterization to osm_tile_worker.js (ZERO main-thread lag!)
(function (global) {
  "use strict";

  const TILE_Z = 12;
  const MAX_CACHE = 48;

  function tileToLonLat(tx, ty) {
    const n = 1 << TILE_Z;
    const lon = (tx / n) * 360.0 - 180.0;
    const lat = Math.atan(Math.sinh(Math.PI * (1.0 - (2.0 * ty) / n))) * (180.0 / Math.PI);
    return [lon, lat];
  }

  class LiveOsmTileEngine {
    constructor(onTileReady) {
      this.onTileReady = onTileReady;
      this.tpl = null;
      this.tplPromise = null;
      this.cache = new Map();     // "tx/ty" -> { empty, tx, ty, rg, gx0, gx1, gy0, gy1, invGx, invGy, lonMid, latMid, version }
      this.pending = new Map();   // "tx/ty" -> meta
      this.tileVer = 1;
      this.worker = null;
      try {
        this.worker = new Worker("osm_tile_worker.js?v=1");
        this.worker.onmessage = (e) => {
          const { key, empty, rg } = e.data;
          const meta = this.pending.get(key);
          this.pending.delete(key);
          if (!meta) return;
          if (empty || !rg) {
            this._putCache(key, { empty: true });
            return;
          }
          this._putCache(key, {
            empty: false,
            tx: meta.tx, ty: meta.ty,
            rg, // interleaved Uint8Array(256*256*2): R=mat (0..6), G=hgt*25
            gx0: meta.gx0, gx1: meta.gx1, gy0: meta.gy0, gy1: meta.gy1,
            invGx: 1.0 / (meta.gx1 - meta.gx0),
            invGy: 1.0 / (meta.gy1 - meta.gy0),
            lonMid: meta.lonMid, latMid: meta.latMid,
            version: this.tileVer++,
          });
          if (this.onTileReady) this.onTileReady();
        };
      } catch (_) {
        this.worker = null;
      }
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

    lonLatToTileInt(lon, lat) {
      const n = 1 << TILE_Z;
      const tx = Math.max(0, Math.min(n - 1, Math.floor(((lon + 180.0) / 360.0) * n)));
      const lr = Math.max(-85, Math.min(85, lat)) * (Math.PI / 180.0);
      const ty = Math.max(0, Math.min(n - 1, Math.floor(((1.0 - Math.asinh(Math.tan(lr)) / Math.PI) * 0.5) * n)));
      return [tx, ty];
    }

    getVisibleTiles(lon0, lat0, lon1, lat1, gGrid, cols, rows, allowFetch) {
      if (!this.worker) return [];
      const loW = Math.min(lon0, lon1), loE = Math.max(lon0, lon1);
      const laS = Math.min(lat0, lat1), laN = Math.max(lat0, lat1);
      const [tx0, ty0] = this.lonLatToTileInt(loW, laN);
      const [tx1, ty1] = this.lonLatToTileInt(loE, laS);
      if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 12) return [];

      const invDegCol = (cols - 1) / (gGrid.lon1 - gGrid.lon0);
      const invDegRow = (rows - 1) / (gGrid.lat1 - gGrid.lat0);
      const out = [];
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const k = `${tx}/${ty}`;
          const hit = this.cache.get(k);
          if (hit) {
            if (!hit.empty) out.push(hit);
          } else if (allowFetch && !this.pending.has(k) && this.pending.size < 6) {
            const [tLonW, tLatN] = tileToLonLat(tx, ty);
            const [tLonE, tLatS] = tileToLonLat(tx + 1, ty + 1);
            const meta = {
              tx, ty,
              gx0: (tLonW - gGrid.lon0) * invDegCol,
              gx1: (tLonE - gGrid.lon0) * invDegCol,
              gy0: (tLatN - gGrid.lat0) * invDegRow,
              gy1: (tLatS - gGrid.lat0) * invDegRow,
              lonMid: (tLonW + tLonE) * 0.5,
              latMid: (tLatN + tLatS) * 0.5,
            };
            this.pending.set(k, meta);
            this.ensureTemplate().then((tpl) => {
              if (!tpl) { this.pending.delete(k); return; }
              const url = tpl.replace("{z}", String(TILE_Z)).replace("{x}", String(tx)).replace("{y}", String(ty));
              this.worker.postMessage({ key: k, url });
            }).catch(() => { this.pending.delete(k); });
          }
        }
      }
      return out.slice(0, 8);
    }

    _putCache(k, val) {
      if (this.cache.size >= MAX_CACHE) {
        const firstK = this.cache.keys().next().value;
        if (firstK !== undefined) this.cache.delete(firstK);
      }
      this.cache.set(k, val);
    }
  }

  global.LiveOsmTileEngine = LiveOsmTileEngine;
})(window);
