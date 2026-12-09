// Background Web Worker for Live OpenFreeMap z=12 Vector Tile Fetching, Protobuf Decoding & Rasterization
// Runs 100% off the main thread so panning/zooming stays locked at 60-120fps with ZERO frame stalls!
"use strict";

const TILE_SZ = 256;
const WANT_LAYERS = new Set(["water", "waterway", "park", "landcover", "landuse", "transportation", "building"]);
const td = new TextDecoder("utf-8");

let offCvs = null, offCtx = null;
if (typeof OffscreenCanvas !== "undefined") {
  offCvs = new OffscreenCanvas(TILE_SZ, TILE_SZ);
  offCtx = offCvs.getContext("2d", { willReadFrequently: true });
}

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
function readStr(buf, p, len) {
  const s = td.decode(buf.subarray(p.i, p.i + len));
  p.i += len;
  return s;
}

function decodeGeom(garr) {
  const lines = [];
  let i = 0, cx = 0, cy = 0, cur = null;
  const n = garr.length;
  while (i < n) {
    const cmdInt = garr[i++];
    const cmd = cmdInt & 7, cnt = cmdInt >>> 3;
    if (cmd === 1) {
      for (let k = 0; k < cnt; k++) {
        cx += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
        cy += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
        cur = [cx, cy];
        lines.push(cur);
      }
    } else if (cmd === 2) {
      if (!cur) { cur = [cx, cy]; lines.push(cur); }
      for (let k = 0; k < cnt; k++) {
        cx += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
        cy += (garr[i] >>> 1) ^ -(garr[i] & 1); i++;
        cur.push(cx, cy);
      }
    } else if (cmd === 7) {
      if (cur && cur.length >= 4) cur.push(cur[0], cur[1]);
    } else break;
  }
  return lines;
}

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
        if (geom.length) feats.push({ gtype, cls, lines: decodeGeom(geom) });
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

function rasterize(layers) {
  if (!offCtx) return null;
  const ctx = offCtx;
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

  // R = material (0..6), G = height*25 (0..220)
  drawPolys(layers.landuse, (c) => c === "residential" || c === "commercial" || c === "industrial" || c === "retail" || c === "suburb" || c === "quarter" || c === "neighbourhood", "rgb(6,74,0)");
  drawPolys(layers.park, null, "rgb(2,20,0)");
  drawPolys(layers.landcover, (c) => c === "wood" || c === "grass", "rgb(2,24,0)");
  drawPolys(layers.building, null, "rgb(5,128,0)");
  drawLines(layers.transportation, (c) => c === "minor" || c === "service" || c === "tertiary", "rgb(3,8,0)", 1.25);
  drawLines(layers.transportation, (c) => c === "secondary" || c === "primary", "rgb(3,6,0)", 1.85);
  drawLines(layers.transportation, (c) => c === "trunk" || c === "motorway", "rgb(4,6,0)", 2.35);
  drawPolys(layers.water, null, "rgb(1,0,0)");
  drawLines(layers.waterway, (c) => c === "river" || c === "canal", "rgb(1,0,0)", 1.75);

  const img = ctx.getImageData(0, 0, TILE_SZ, TILE_SZ).data;
  // Pack directly into interleaved RG8 (2 bytes/pixel = 128 KB) ready for zero-copy WebGL2 RG8 texture upload!
  const rg = new Uint8Array(TILE_SZ * TILE_SZ * 2);
  let nonEmpty = 0;
  for (let i = 0, j = 0, k = 0; i < TILE_SZ * TILE_SZ; i++, j += 4, k += 2) {
    const m = img[j];
    rg[k] = m;
    if (m > 0) nonEmpty++;
    if (m >= 5) {
      const x = i & 255, y = i >>> 8;
      const v = ((Math.imul(x >> 1, 374761393) ^ Math.imul(y >> 1, 668265263)) >>> 24) & 63;
      rg[k + 1] = Math.min(220, img[j + 1] + v - 24);
    } else {
      rg[k + 1] = img[j + 1];
    }
  }
  return nonEmpty > 0 ? rg : null;
}

self.onmessage = async (e) => {
  const { key, url } = e.data;
  try {
    const res = await fetch(url);
    if (!res.ok) { self.postMessage({ key, empty: true }); return; }
    const ab = await res.arrayBuffer();
    const u8 = await maybeGunzip(ab);
    if (!u8 || u8.length < 8) { self.postMessage({ key, empty: true }); return; }
    const rg = rasterize(parseMvt(u8));
    if (!rg) { self.postMessage({ key, empty: true }); return; }
    self.postMessage({ key, empty: false, rg }, [rg.buffer]);
  } catch (_) {
    self.postMessage({ key, empty: true });
  }
};
