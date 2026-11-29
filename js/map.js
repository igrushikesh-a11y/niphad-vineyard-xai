/* Map explorer. Rasters are pre-coloured PNGs in EPSG:3857 (L.imageOverlay); vectors come from data/vectors.js.
   Click-to-identify reads a gzip-packed class grid (data/grid.js, ~21 m) loaded on demand. */
(function () {
  "use strict";
  const D = window.DATA, V = window.VEC, M = D.meta, fmt = window.FMT.fmt;
  const CLS = D.classes, COL = D.colors;
  const HEX_BREAKS = [10, 20, 30, 45, 60], HEX_COLS = ["#E3CF5F", "#A9C260", "#6FA66A", "#3F8670", "#23585F", "#173A44"];
  const HEX_LBL = ["up to 10%", "10 to 20%", "20 to 30%", "30 to 45%", "45 to 60%", "over 60%"];
  const CHG_BREAKS = [-30, -15, -5, 5, 15, 30], CHG_COLS = ["#b5306b", "#d9667f", "#efb6c8", "#ebe6dd", "#a9d3cb", "#5f9e96", "#2f6b6a"];
  const CHG_LBL = ["below −30", "−30 to −15", "−15 to −5", "−5 to +5", "+5 to +15", "+15 to +30", "above +30"];
  const CHANGE = { 2: ["Vineyard lost", "#d9667f"], 3: ["Vineyard gained", "#e0c341"], 4: ["Stable vineyard", "#2f6b6a"] };
  const binOf = (v, br) => { let i = 0; while (i < br.length && v >= br[i]) i++; return i; };

  const map = L.map("map", { zoomControl: true, zoomSnap: 0.25, minZoom: 8, maxZoom: 17, attributionControl: true, keyboard: true });
  map.createPane("rasters").style.zIndex = 300;
  map.createPane("hexes").style.zIndex = 410;
  map.createPane("vecs").style.zIndex = 420;
  const niphad = L.geoJSON(V.niphad, { pane: "vecs", interactive: false, style: { color: "#1f2a30", weight: 2.2, dashArray: "6 4", fill: false } });
  const home = niphad.getBounds();
  map.fitBounds(home, { padding: [16, 16] });

  /* ---------- layers ---------- */
  const basemap = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    { maxNativeZoom: 16, maxZoom: 17, attribution: "Basemap © Esri, HERE, Garmin, © OpenStreetMap contributors" });
  const img = (k) => L.imageOverlay("img/" + k + ".png", M.bounds, { pane: "rasters", interactive: false, alt: "Raster layer " + k, className: "ov-" + k });
  const hexStyleFn = (key, field, br, cols) => (f) => {
    const v = f.properties[field], hi = v >= hexMin || field === "chg_pts";
    const op = L_.get(key) ? L_.get(key).opacity : 0.85;
    return { color: "#ffffff", weight: 0.4, fillColor: cols[binOf(v, br)], fillOpacity: hi ? op : op * 0.12, opacity: hi ? 0.8 : 0.2 };
  };
  let hexMin = 0;
  const L_ = new Map(); // key -> {layer, opacity, on, kind, label, group}
  const def = (key, group, label, layer, opts = {}) => L_.set(key, { key, group, label, layer, opacity: opts.opacity ?? 1, on: !!opts.on, kind: opts.kind || "raster", legend: opts.legend });

  def("base", "Basemap", "Esri Light Gray (online only)", basemap, { on: true, kind: "tile" });
  def("lulc_2025", "Land cover", "Land cover 2025-26", img("lulc_2025"), { on: true, opacity: 0.9, legend: "lulc" });
  def("lulc_2023", "Land cover", "Land cover 2023-24", img("lulc_2023"), { opacity: 0.9, legend: "lulc" });
  def("lulc_2020", "Land cover", "Land cover 2020-21 (corrected)", img("lulc_2020"), { opacity: 0.9, legend: "lulc" });
  def("lulc_2020raw", "Land cover", "Land cover 2020-21 (uncorrected)", img("lulc_2020raw"), { opacity: 0.9, legend: "lulc" });
  def("chg_2020", "Vineyard change", "Change 2020-21 → 2025-26", img("chg_2020"), { opacity: 0.95, legend: "chg" });
  def("chg_2023", "Vineyard change", "Change 2023-24 → 2025-26", img("chg_2023"), { opacity: 0.95, legend: "chg" });
  const hexLayer = (key, field, br, cols) => L.geoJSON(V.hex, { pane: "hexes", interactive: false, style: hexStyleFn(key, field, br, cols) });
  def("hex_2025", "Vineyard density (1 km hexagons)", "Vineyard share 2025-26", hexLayer("hex_2025", "vin_pct_2025", HEX_BREAKS, HEX_COLS), { opacity: 0.85, kind: "hex", legend: "hex" });
  def("hex_2020", "Vineyard density (1 km hexagons)", "Vineyard share 2020-21", hexLayer("hex_2020", "vin_pct_2020", HEX_BREAKS, HEX_COLS), { opacity: 0.85, kind: "hex", legend: "hex" });
  def("hex_chg", "Vineyard density (1 km hexagons)", "Change in share (points)", hexLayer("hex_chg", "chg_pts", CHG_BREAKS, CHG_COLS), { opacity: 0.85, kind: "hex", legend: "hexchg" });
  def("windows", "Reference data", "Sampling windows (24)", L.geoJSON(V.windows, { pane: "vecs", interactive: false, style: { color: "#b5306b", weight: 1.6, fillColor: "#b5306b", fillOpacity: 0.12 } }), { kind: "vec", legend: "win" });
  def("samples", "Reference data", "Reference polygons (443)", L.geoJSON(V.samples, { pane: "vecs", interactive: false, style: (f) => ({ color: "#1f2a30", weight: 0.8, fillColor: COL[f.properties.class_id - 1], fillOpacity: 0.85 }) }), { kind: "vec", legend: "samples" });
  def("niphad", "Boundaries", "Niphad taluka", niphad, { on: true, kind: "vec", legend: "niphad" });
  def("nashik", "Boundaries", "Nashik district", L.geoJSON(V.nashik, { pane: "vecs", interactive: false, style: { color: "#7a8288", weight: 1.2, fill: false } }), { kind: "vec", legend: "nashik" });

  function setOpacity(o) {
    const l = o.layer;
    if (o.kind === "raster" || o.kind === "tile") l.setOpacity(o.opacity);
    else if (o.kind === "hex") l.setStyle(l.options.style);
    else l.setStyle({ opacity: o.opacity, fillOpacity: (o.key === "windows" ? 0.12 : o.key === "samples" ? 0.85 : 0) * o.opacity });
  }
  function apply(o) {
    if (o.on && !map.hasLayer(o.layer)) { o.layer.addTo(map); setOpacity(o); }
    if (!o.on && map.hasLayer(o.layer)) map.removeLayer(o.layer);
    const cb = document.getElementById("cb_" + o.key), sl = document.getElementById("op_" + o.key);
    if (cb) cb.checked = o.on;
    if (sl) sl.disabled = !o.on;
  }

  /* ---------- layer panel ---------- */
  const list = document.getElementById("layerList");
  const groups = [...new Set([...L_.values()].map((o) => o.group))];
  list.innerHTML = groups.map((g) => `<div class="grp" role="group" aria-label="${g}"><h4>${g}</h4>` +
    [...L_.values()].filter((o) => o.group === g).map((o) => `<div class="lyr"><label><input type="checkbox" id="cb_${o.key}" data-k="${o.key}">${o.label}</label>` +
      `<input type="range" id="op_${o.key}" data-k="${o.key}" min="0" max="100" value="${Math.round(o.opacity * 100)}" aria-label="Opacity of ${o.label}"></div>`).join("") + "</div>").join("");
  list.addEventListener("change", (e) => {
    const k = e.target.dataset.k; if (!k || e.target.type !== "checkbox") return;
    const o = L_.get(k); o.on = e.target.checked; apply(o);
    if (k.startsWith("lulc_") && k !== "lulc_2020raw" && o.on) syncSeasonFromLayer(k);
    clearPresets(); refresh();
  });
  list.addEventListener("input", (e) => {
    const k = e.target.dataset.k; if (!k || e.target.type !== "range") return;
    const o = L_.get(k); o.opacity = e.target.value / 100; if (map.hasLayer(o.layer)) setOpacity(o);
  });

  /* ---------- season slider ---------- */
  const SEAS = ["lulc_2020", "lulc_2023", "lulc_2025"], SEAS_L = ["2020-21", "2023-24", "2025-26"];
  const season = document.getElementById("season"), seasonLbl = document.getElementById("seasonLbl");
  function setSeason(i, turnOn = true) {
    season.value = i; seasonLbl.textContent = SEAS_L[i]; season.setAttribute("aria-valuetext", SEAS_L[i]);
    if (!turnOn) return;
    SEAS.forEach((k, j) => { const o = L_.get(k); o.on = j === i; apply(o); });
  }
  function syncSeasonFromLayer(k) {
    const i = SEAS.indexOf(k);
    SEAS.forEach((kk, j) => { if (j !== i) { const o = L_.get(kk); o.on = false; apply(o); } });
    setSeason(i, false);
  }
  season.addEventListener("input", () => { if (swipeOn.checked) { swipeOn.checked = false; stopSwipe(); } setSeason(+season.value); clearPresets(); refresh(); });

  /* ---------- hexagon filter ---------- */
  const hexMinEl = document.getElementById("hexMin"), hexMinLbl = document.getElementById("hexMinLbl"), hexCount = document.getElementById("hexCount");
  function updateHexCount() {
    const field = L_.get("hex_2020").on && !L_.get("hex_2025").on ? "vin_pct_2020" : "vin_pct_2025";
    const n = V.hex.features.filter((f) => f.properties[field] >= hexMin).length;
    hexCount.textContent = `${fmt(n)} of ${fmt(V.hex.features.length)} hexagons (${field === "vin_pct_2020" ? "2020-21" : "2025-26"}) have ≥ ${hexMin}% vineyard.`;
  }
  hexMinEl.addEventListener("input", () => {
    hexMin = +hexMinEl.value; hexMinLbl.textContent = hexMin;
    ["hex_2025", "hex_2020"].forEach((k) => { const o = L_.get(k); o.layer.setStyle(o.layer.options.style); });
    if (hexMin > 0 && !L_.get("hex_2025").on && !L_.get("hex_2020").on) { const o = L_.get("hex_2025"); o.on = true; apply(o); refresh(); }
    updateHexCount();
  });

  /* ---------- legend ---------- */
  const legendEl = document.getElementById("legend");
  const it = (c, t, border) => `<div class="it"><i style="background:${c};${border ? "border:2px " + border : ""}"></i>${t}</div>`;
  function refresh() {
    const on = new Set([...L_.values()].filter((o) => o.on).map((o) => o.legend));
    if (swipeOn.checked) on.add("lulc");
    let h = "";
    if (on.has("lulc")) h += "<h5>Land cover</h5>" + CLS.map((c, i) => it(COL[i], c)).join("");
    if (on.has("chg")) h += "<h5>Vineyard change</h5>" + [4, 3, 2].map((v) => it(CHANGE[v][1], CHANGE[v][0])).join("");
    if (on.has("hex")) h += "<h5>Vineyard share per hexagon</h5>" + HEX_COLS.map((c, i) => it(c, HEX_LBL[i])).join("");
    if (on.has("hexchg")) h += "<h5>Change in share, 2020-21 → 2025-26 (points)</h5>" + CHG_COLS.map((c, i) => it(c, CHG_LBL[i])).join("");
    if (on.has("samples")) h += "<h5>Reference polygons</h5>" + CLS.map((c, i) => it(COL[i], c)).join("");
    if (on.has("win")) h += it("rgba(181,48,107,.15)", "Sampling window (1.5 km)", "solid #b5306b");
    if (on.has("niphad")) h += it("transparent", "Niphad taluka", "dashed #1f2a30");
    if (on.has("nashik")) h += it("transparent", "Nashik district", "solid #7a8288");
    legendEl.innerHTML = h || "<span class='note'>No layers on</span>";
    updateHexCount();
  }

  /* ---------- basemap with offline fallback ---------- */
  const offNote = document.getElementById("offlineNote");
  let loaded = 0, errors = 0, offline = false;
  function goOffline() {
    if (offline) return; offline = true;
    const o = L_.get("base"); o.on = false; apply(o);
    document.getElementById("map").classList.add("offline");
    offNote.hidden = false;
    const cb = document.getElementById("cb_base"); if (cb) { cb.disabled = true; cb.parentElement.title = "Basemap needs an internet connection"; }
    if (!L_.get("niphad").on) { L_.get("niphad").on = true; apply(L_.get("niphad")); }
    if (!L_.get("nashik").on) { L_.get("nashik").on = true; apply(L_.get("nashik")); }
    refresh();
  }
  basemap.on("tileload", () => loaded++);
  basemap.on("tileerror", () => { errors++; if (errors >= 3 && loaded === 0) goOffline(); });
  if (navigator.onLine === false) goOffline();
  setTimeout(() => { if (loaded === 0 && L_.get("base").on) goOffline(); }, 8000);
  window.addEventListener("offline", goOffline);

  /* ---------- swipe ---------- */
  const swipeOn = document.getElementById("swipeOn"), swipeOpts = document.getElementById("swipeOpts"), swipeEl = document.getElementById("swipe");
  const swL = document.getElementById("swL"), swR = document.getElementById("swR"), handle = document.getElementById("swipeHandle");
  const lineEl = swipeEl.querySelector(".swipe-line");
  let swFrac = 0.5, swPrev = null;
  const lblOf = (k) => L_.get(k).label.replace("Land cover ", "");
  function clipRight() {
    const o = L_.get(swR.value), el = o.layer.getElement(); if (!el) return;
    const mr = map.getContainer().getBoundingClientRect(), ir = el.getBoundingClientRect();
    const scale = ir.width / (el.offsetWidth || ir.width);
    const x = Math.max(0, (mr.left + swFrac * mr.width - ir.left) / scale);
    el.style.clipPath = `inset(0 0 0 ${x}px)`;
    lineEl.style.left = handle.style.left = swFrac * 100 + "%";
  }
  function startSwipe() {
    swPrev = swPrev || [...L_.values()].filter((o) => o.on).map((o) => o.key);
    swipeOpts.hidden = false; swipeEl.hidden = false;
    SEAS.concat("lulc_2020raw").forEach((k) => { const o = L_.get(k); o.on = k === swL.value || k === swR.value; apply(o); o.layer.getElement() && (o.layer.getElement().style.clipPath = ""); });
    L_.get(swR.value).layer.bringToFront();
    document.getElementById("swLblL").textContent = "◀ " + lblOf(swL.value);
    document.getElementById("swLblR").textContent = lblOf(swR.value) + " ▶";
    clipRight(); refresh();
  }
  function stopSwipe() {
    swipeOpts.hidden = true; swipeEl.hidden = true;
    SEAS.concat("lulc_2020raw").forEach((k) => { const el = L_.get(k).layer.getElement(); if (el) el.style.clipPath = ""; });
    setSeason(+season.value); swPrev = null; refresh();
  }
  swipeOn.addEventListener("change", () => (swipeOn.checked ? startSwipe() : stopSwipe()));
  [swL, swR].forEach((s) => s.addEventListener("change", () => { SEAS.concat("lulc_2020raw").forEach((k) => { const el = L_.get(k).layer.getElement(); if (el) el.style.clipPath = ""; }); startSwipe(); }));
  map.on("move zoom zoomend moveend resize viewreset", () => { if (swipeOn.checked) clipRight(); });
  let drag = false;
  handle.addEventListener("pointerdown", (e) => { drag = true; handle.setPointerCapture(e.pointerId); map.dragging.disable(); });
  handle.addEventListener("pointermove", (e) => { if (!drag) return; const r = map.getContainer().getBoundingClientRect(); swFrac = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width)); clipRight(); });
  handle.addEventListener("pointerup", () => { drag = false; map.dragging.enable(); });
  handle.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { swFrac = Math.min(0.98, Math.max(0.02, swFrac + (e.key === "ArrowLeft" ? -0.05 : 0.05))); clipRight(); e.preventDefault(); }
  });
  ["click", "dblclick", "mousedown", "wheel"].forEach((ev) => handle.addEventListener(ev, (e) => e.stopPropagation()));

  /* ---------- presets ---------- */
  const presetBtns = document.querySelectorAll("[data-preset]");
  function clearPresets() { presetBtns.forEach((b) => b.classList.remove("on")); }
  function only(keys, opac = {}) {
    L_.forEach((o) => { if (o.key === "base") return; o.on = keys.includes(o.key); if (opac[o.key] != null) { o.opacity = opac[o.key]; const s = document.getElementById("op_" + o.key); if (s) s.value = Math.round(o.opacity * 100); } apply(o); });
  }
  const presets = {
    lulc: () => { only(["lulc_2025", "niphad"]); setSeason(2, false); map.fitBounds(home); },
    hot: () => { hexMinEl.value = 45; hexMinEl.dispatchEvent(new Event("input")); only(["hex_2025", "niphad"], { hex_2025: 0.9 }); map.fitBounds(home); },
    change: () => { only(["chg_2020", "niphad"]); map.fitBounds(home); },
    sampling: () => { only(["lulc_2025", "windows", "samples", "niphad"], { lulc_2025: 0.45 }); map.fitBounds(L_.get("windows").layer.getBounds(), { padding: [20, 20] }); },
    pif: () => { only(["niphad"]); swL.value = "lulc_2020raw"; swR.value = "lulc_2020"; swipeOn.checked = true; startSwipe(); map.fitBounds(home); return; },
  };
  presetBtns.forEach((b) => b.addEventListener("click", () => {
    if (swipeOn.checked && b.dataset.preset !== "pif") { swipeOn.checked = false; stopSwipe(); }
    if (b.dataset.preset !== "hot" && hexMin) { hexMinEl.value = 0; hexMinEl.dispatchEvent(new Event("input")); }
    presets[b.dataset.preset](); clearPresets(); b.classList.add("on"); refresh();
  }));

  /* ---------- identify ---------- */
  let grid = null, gridPromise = null;
  function loadGrid() {
    if (gridPromise) return gridPromise;
    gridPromise = new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = "data/grid.js"; s.onload = () => res(); s.onerror = () => rej(new Error("grid.js not found"));
      document.head.appendChild(s);
    }).then(async () => {
      if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot unpack the class grid.");
      const bin = Uint8Array.from(atob(window.GRID_B64), (c) => c.charCodeAt(0));
      const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      grid = new Uint8Array(buf); window.GRID_B64 = null; return grid;
    });
    return gridPromise;
  }
  const exSec = document.getElementById("explorer");
  new IntersectionObserver((e, ob) => { if (e[0].isIntersecting) { loadGrid().catch(() => {}); ob.disconnect(); } }, { rootMargin: "400px" }).observe(exSec);

  function classesAt(latlng) {
    const p = L.CRS.EPSG3857.project(latlng);
    const col = Math.floor((p.x - M.x0) / M.res), row = Math.floor((M.y0 - p.y) / M.res);
    if (col < 0 || row < 0 || col >= M.w || row >= M.h || !grid) return null;
    const g = M.grid, gc = Math.min(g.w - 1, Math.floor(col / g.step)), gr = Math.min(g.h - 1, Math.floor(row / g.step));
    const out = {}; g.layers.forEach((k, i) => (out[k] = grid[i * g.w * g.h + gr * g.w + gc]));
    return out;
  }
  function inRing(pt, ring) {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function inGeom(pt, g) {
    const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    return polys.some((poly) => inRing(pt, poly[0]) && !poly.slice(1).some((h) => inRing(pt, h)));
  }
  const findF = (fc, pt) => fc.features.find((f) => inGeom(pt, f.geometry));
  const sw = (c) => `<span class="sw" style="background:${c}"></span>`;
  const clsCell = (v) => (v ? sw(COL[v - 1]) + CLS[v - 1] : "<span class='muted'>outside Niphad</span>");
  const chgOf = (a, b) => { if (!a || !b) return "–"; const v = 1 + (a === 1) + 2 * (b === 1); return v === 1 ? "Not vineyard in either" : sw(CHANGE[v][1]) + CHANGE[v][0]; };

  async function identify(latlng) {
    const pt = [latlng.lng, latlng.lat];
    let h = `<div class="pop">`;
    try { await loadGrid(); } catch (e) { h += `<p class="muted">${e.message}</p>`; }
    const c = classesAt(latlng);
    if (c && c.lulc_2025) {
      h += `<h4>Land cover at this point</h4><table>
        <tr><td>2025-26</td><td>${clsCell(c.lulc_2025)}</td></tr>
        <tr><td>2023-24</td><td>${clsCell(c.lulc_2023)}</td></tr>
        <tr><td>2020-21</td><td>${clsCell(c.lulc_2020)}</td></tr>
        <tr><td class="muted">2020-21 uncorrected</td><td class="muted">${clsCell(c.lulc_2020raw)}</td></tr>
        <tr><td>Change 2020→25</td><td>${chgOf(c.lulc_2020, c.lulc_2025)}</td></tr>
        <tr><td>Change 2023→25</td><td>${chgOf(c.lulc_2023, c.lulc_2025)}</td></tr></table>`;
    } else if (grid) h += `<h4>Outside Niphad taluka</h4>`;
    const hx = findF(V.hex, pt);
    if (hx) { const p = hx.properties; h += `<h4 style="margin-top:8px">Hexagon #${p.id}</h4><table><tr><td>Vineyard share 2025-26</td><td><b>${p.vin_pct_2025}%</b></td></tr><tr><td>Vineyard share 2020-21</td><td>${p.vin_pct_2020}%</td></tr><tr><td>Change</td><td>${p.chg_pts > 0 ? "+" : ""}${p.chg_pts} points</td></tr><tr><td>Area in Niphad</td><td>${p.area_ha} ha</td></tr></table>`; }
    if (L_.get("samples").on || L_.get("windows").on) {
      const s = findF(V.samples, pt), w = findF(V.windows, pt);
      if (s) h += `<h4 style="margin-top:8px">Reference polygon #${s.properties.sid}</h4><table><tr><td>Class</td><td>${sw(COL[s.properties.class_id - 1])}${s.properties.class}</td></tr><tr><td>Confidence</td><td>${s.properties.conf}</td></tr><tr><td>Note</td><td>${s.properties.note || "–"}</td></tr></table>`;
      if (w) h += `<p class="muted" style="margin:6px 0 0">Sampling window ${w.properties.win_id}</p>`;
    }
    h += `<p class="muted" style="margin:6px 0 0">${latlng.lat.toFixed(5)}° N, ${latlng.lng.toFixed(5)}° E · class read from a ~21 m grid</p></div>`;
    return h;
  }
  map.on("click", async (e) => {
    const pop = L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent("<div class='pop'>Reading…</div>").openOn(map);
    pop.setContent(await identify(e.latlng));
  });
  window.MAPAPI = { map, layers: L_, identify, loadGrid, classesAt, setSeason, presets, refresh };

  /* ---------- panel toggle (phone) ---------- */
  const panel = document.getElementById("panel"), pt = document.getElementById("panelToggle");
  pt.addEventListener("click", () => { const c = panel.classList.toggle("collapsed"); pt.setAttribute("aria-expanded", !c); });
  if (window.matchMedia("(max-width:900px)").matches) { panel.classList.add("collapsed"); pt.setAttribute("aria-expanded", false); }

  L_.forEach(apply);
  refresh();
  let fitted = false;
  new ResizeObserver(() => { map.invalidateSize(); if (!fitted) map.fitBounds(home, { padding: [16, 16] }); }).observe(map.getContainer());
  new IntersectionObserver((e, ob) => { if (e[0].isIntersecting) { map.invalidateSize(); map.fitBounds(home, { padding: [16, 16] }); fitted = true; ob.disconnect(); } }).observe(map.getContainer());
})();
