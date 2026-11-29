/* Story page: stats, tables and charts. Data come from data/data.js (window.DATA). */
(function () {
  "use strict";
  const D = window.DATA;
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (x, d = 1) => (x * 100).toFixed(d) + "%";
  const SEASONS = ["2020_21", "2023_24", "2025_26"];
  const SL = { "2020_21": "2020-21", "2023_24": "2023-24", "2025_26": "2025-26", "2020_21_unnormalised": "2020-21 (uncorrected)" };
  const TOTAL_HA = 104785.8; // Niphad raster area (10,478,575 px x 0.01 ha)
  window.FMT = { fmt, pct };

  /* ---------- nav ---------- */
  const nav = document.getElementById("nav"), btn = document.getElementById("menuBtn");
  btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
  nav.addEventListener("click", (e) => { if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", false); } });
  const links = [...nav.querySelectorAll("a")];
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id)); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));

  /* ---------- hero stats ---------- */
  const xs = D.acc["XGBoost|spatial_block_CV"], xr = D.acc["XGBoost|random_CV"];
  const vin25 = D.area["2025_26"][0];
  const cmOA = (m) => m.reduce((a, r, i) => a + r[i], 0) / m.flat().reduce((a, b) => a + b, 0);
  const oaS = cmOA(D.cm.xgb_spatial), oaR = cmOA(D.cm.xgb_random);
  document.getElementById("heroStats").innerHTML = [
    ["rose", fmt(vin25) + " ha", "vineyards mapped in 2025-26 (" + pct(vin25 / TOTAL_HA) + " of the taluka)"],
    ["teal", pct(oaS), "overall accuracy, spatial CV (kappa " + xs.Kappa.toFixed(2) + ")"],
    ["rose", xs.F1_Vineyard.toFixed(2), "vineyard F1-score, spatial CV"],
    ["teal", "+" + ((oaR - oaS) * 100).toFixed(0) + " pts", "accuracy inflation from random CV"],
  ].map(([c, b, s]) => `<div class="stat ${c}"><b>${b}</b><span>${s}</span></div>`).join("");

  /* ---------- scene table ---------- */
  const byEp = {};
  D.scenes.forEach(([ep, date]) => (byEp[ep] = byEp[ep] || []).push(date));
  const mon = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  document.getElementById("sceneTable").insertAdjacentHTML("beforeend",
    "<thead><tr><th>Season</th><th>Dates (Oct → May)</th></tr></thead><tbody>" +
    Object.keys(byEp).map((ep) => `<tr><td>${SL[ep] || ep}</td><td>${byEp[ep].map(mon).join(", ")}</td></tr>`).join("") + "</tbody>");

  /* ---------- charts ---------- */
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 13;
  Chart.defaults.color = "#3a464e";
  Chart.defaults.plugins.legend.labels.boxWidth = 12;
  Chart.defaults.maintainAspectRatio = false;
  const ROSE = "#b5306b", TEAL = "#2f6b6a", ROSE_S = "#e7a9c4", TEAL_S = "#9fc9c2", GREY = "#c9c2b6";
  const charts = {};
  const mk = (id, cfg) => (charts[id] = new Chart(document.getElementById(id), cfg));

  // accuracy
  mk("chAcc", {
    type: "bar",
    data: {
      labels: ["XGBoost · spatial", "RF · spatial", "XGBoost · random", "RF · random"],
      datasets: [
        { label: "Overall accuracy", backgroundColor: TEAL, data: ["XGBoost|spatial_block_CV", "RF|spatial_block_CV", "XGBoost|random_CV", "RF|random_CV"].map((k) => D.acc[k].OA * 100) },
        { label: "Vineyard F1 (×100)", backgroundColor: ROSE, data: ["XGBoost|spatial_block_CV", "RF|spatial_block_CV", "XGBoost|random_CV", "RF|random_CV"].map((k) => D.acc[k].F1_Vineyard * 100) },
      ],
    },
    options: { scales: { y: { min: 0, max: 100, title: { display: true, text: "%" } } }, plugins: { tooltip: { callbacks: { label: (c) => c.dataset.label + ": " + c.raw.toFixed(1) } } } },
  });

  // per-class F1
  const F1k = ["F1_Vineyard", "F1_Other cropland", "F1_Trees/orchard", "F1_Water", "F1_Scrub/barren", "F1_Built-up"];
  mk("chF1", {
    type: "bar",
    data: { labels: D.classes, datasets: [
      { label: "XGBoost", backgroundColor: TEAL, data: F1k.map((k) => D.acc["XGBoost|spatial_block_CV"][k]) },
      { label: "Random Forest", backgroundColor: TEAL_S, data: F1k.map((k) => D.acc["RF|spatial_block_CV"][k]) },
    ] },
    options: { scales: { y: { min: 0, max: 1, title: { display: true, text: "F1-score" } } }, plugins: { tooltip: { callbacks: { label: (c) => c.dataset.label + ": " + c.raw.toFixed(2) } } } },
  });

  // confusion matrix
  const short = ["Vineyard", "Other crop", "Trees", "Water", "Scrub", "Built-up"];
  function drawCM(key) {
    const m = D.cm[key], n = m.flat().reduce((a, b) => a + b, 0);
    let diag = 0; m.forEach((r, i) => (diag += r[i]));
    const col = short.map((_, j) => m.reduce((a, r) => a + r[j], 0));
    let h = `<caption class="note" style="caption-side:bottom;text-align:left;padding-top:6px">Rows: reference class · columns: predicted class · shading = share of the row</caption><thead><tr><th class="rowh">True ↓ / Predicted →</th>${short.map((s) => `<th scope="col">${s}</th>`).join("")}<th scope="col">Recall</th></tr></thead><tbody>`;
    m.forEach((r, i) => {
      const tot = r.reduce((a, b) => a + b, 0);
      h += `<tr><th class="rowh" scope="row">${short[i]}</th>` + r.map((v, j) => {
        const s = v / tot, bg = i === j ? `rgba(47,107,106,${0.12 + 0.8 * s})` : `rgba(181,48,107,${Math.min(0.75, 1.6 * s)})`;
        const fg = (i === j && s > 0.55) || (i !== j && s > 0.35) ? "#fff" : "#1f2a30";
        return `<td style="background:${bg};color:${fg}" title="${short[i]} → ${short[j]}: ${fmt(v)} px (${pct(s)})">${fmt(v)}</td>`;
      }).join("") + `<td><b>${pct(r[i] / tot)}</b></td></tr>`;
    });
    h += `<tr><th class="rowh" scope="row">Precision</th>${col.map((c, j) => `<td><b>${pct(m[j][j] / c)}</b></td>`).join("")}<td></td></tr></tbody>`;
    document.getElementById("cmTable").innerHTML = h;
    document.getElementById("cmNote").textContent = `${fmt(n)} pixels · overall accuracy ${pct(diag / n)}. The main confusion is between vineyard and other cropland.`;
  }
  document.querySelectorAll("[data-cm]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-cm]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    drawCM(b.dataset.cm);
  }));
  drawCM("xgb_spatial");

  // area
  const areaDs = (raw) => {
    const ds = SEASONS.map((s, i) => ({ label: SL[s], data: D.area[s], backgroundColor: [GREY, TEAL_S, TEAL][i] }));
    if (raw) ds.unshift({ label: SL["2020_21_unnormalised"], data: D.area["2020_21_unnormalised"], backgroundColor: ROSE_S });
    return ds;
  };
  mk("chArea", {
    type: "bar", data: { labels: D.classes, datasets: areaDs(false) },
    options: { scales: { y: { title: { display: true, text: "hectares" }, ticks: { callback: (v) => fmt(v) } } }, plugins: { tooltip: { callbacks: { label: (c) => c.dataset.label + ": " + fmt(c.raw, 1) + " ha" } } } },
  });
  document.getElementById("showRaw").addEventListener("change", (e) => { charts.chArea.data.datasets = areaDs(e.target.checked); charts.chArea.update(); });

  // SHAP
  const hiCol = (vals, c1, c2) => { const mx = Math.max(...vals); return vals.map((v) => (v === mx ? c1 : c2)); };
  mk("chShapM", { type: "bar", data: { labels: D.shap_month.labels, datasets: [{ label: "Σ mean |SHAP|", data: D.shap_month.values, backgroundColor: hiCol(D.shap_month.values, ROSE, TEAL_S) }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { title: { display: true, text: "Σ mean |SHAP|" } } } } });
  const bandName = { B02: "Blue B2", B03: "Green B3", B04: "Red B4", B05: "Red edge B5", B08: "NIR B8", B11: "SWIR B11" };
  const si = D.shap_index.labels.map((l, i) => [bandName[l] || l, D.shap_index.values[i]]).sort((a, b) => b[1] - a[1]);
  mk("chShapI", { type: "bar", data: { labels: si.map((x) => x[0]), datasets: [{ label: "Σ mean |SHAP|", data: si.map((x) => x[1]), backgroundColor: hiCol(si.map((x) => x[1]), ROSE, TEAL_S) }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { title: { display: true, text: "Σ mean |SHAP|" } } } } });
  const pretty = (f) => { const [a, m] = f.split("_"); return (bandName[a] || a) + ", " + m; };
  mk("chShapT", { type: "bar", data: { labels: D.shap_top.labels.map(pretty), datasets: [{ label: "mean |SHAP|", data: D.shap_top.values, backgroundColor: D.shap_top.values.map((_, i) => (i === 0 ? ROSE : TEAL_S)) }] },
    options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: "mean |SHAP| (vineyard class)" } } } } });

  // NDVI profile with IQR band
  const nd = D.ndvi, seasonCol = { "2020_21": "#9a9184", "2023_24": TEAL_S, "2025_26": ROSE };
  const ndviDs = (band) => {
    const out = [];
    SEASONS.forEach((s) => {
      if (band) {
        out.push({ label: SL[s] + " p75", data: nd[s + "_p75"], borderWidth: 0, pointRadius: 0, fill: false, backgroundColor: "transparent", _band: true });
        out.push({ label: SL[s] + " p25", data: nd[s + "_p25"], borderWidth: 0, pointRadius: 0, fill: "-1", backgroundColor: seasonCol[s] + "33", _band: true });
      }
      out.push({ label: SL[s], data: nd[s + "_median"], borderColor: seasonCol[s], backgroundColor: seasonCol[s], borderWidth: s === "2025_26" ? 3 : 2, pointRadius: 3, tension: 0.25 });
    });
    return out;
  };
  mk("chNdvi", { type: "line", data: { labels: nd.months, datasets: ndviDs(true) },
    options: { interaction: { mode: "index", intersect: false }, scales: { y: { min: 0.15, max: 0.9, title: { display: true, text: "NDVI" } } },
      plugins: { legend: { labels: { filter: (it, d) => !d.datasets[it.datasetIndex]._band } }, tooltip: { filter: (it) => !it.dataset._band, callbacks: { label: (c) => c.dataset.label + ": " + c.raw.toFixed(3) } } } } });
  const bandBtn = document.getElementById("bandBtn");
  bandBtn.addEventListener("click", () => {
    const on = bandBtn.getAttribute("aria-pressed") !== "true";
    bandBtn.setAttribute("aria-pressed", on);
    charts.chNdvi.data.datasets = ndviDs(on); charts.chNdvi.update();
  });

  // change
  const chgOrder = ["Stable vineyard", "Vineyard lost", "Vineyard gained", "Stable non-vineyard"];
  const chgCol = ["#2f6b6a", "#d9667f", "#e0c341", "#d8d2c7"];
  const chgData = (k) => chgOrder.map((c) => D.change[k][c]);
  mk("chChg", { type: "bar", data: { labels: chgOrder, datasets: [{ label: "hectares", data: chgData("2020_21->2025_26"), backgroundColor: chgCol }] },
    options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => fmt(c.raw, 1) + " ha" } } }, scales: { y: { ticks: { callback: (v) => fmt(v) }, title: { display: true, text: "hectares" } } } } });
  document.querySelectorAll("[data-chg]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-chg]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    charts.chChg.data.datasets[0].data = chgData(b.dataset.chg); charts.chChg.update();
  }));

  // chart PNG downloads
  document.querySelectorAll(".dl[data-chart]").forEach((b) => b.addEventListener("click", () => {
    const c = charts[b.dataset.chart]; if (!c) return;
    const tmp = document.createElement("canvas"); tmp.width = c.canvas.width; tmp.height = c.canvas.height;
    const x = tmp.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, tmp.width, tmp.height); x.drawImage(c.canvas, 0, 0);
    const a = document.createElement("a"); a.href = tmp.toDataURL("image/png"); a.download = b.dataset.chart + ".png";
    document.body.appendChild(a); a.click(); a.remove();
  }));
  window.CHARTS = charts;

  /* ---------- downloads list ---------- */
  const files = [
    ["Niphad_Vineyard_Paper.pdf", "Full paper (IEEE format)"],
    ["vineyard_density_hex_1km.geojson", "Vineyard share per 1 km hexagon"],
    ["class_area_ha.csv", "Area by class and season"],
    ["accuracy_summary.csv", "Accuracy of both models"],
    ["confusion_XGBoost_spatial_block_CV.csv", "Confusion matrix, XGBoost (spatial)"],
    ["confusion_RF_spatial_block_CV.csv", "Confusion matrix, RF (spatial)"],
    ["shap_importance_vineyard.csv", "SHAP importance, all 88 features"],
    ["shap_by_month.csv", "SHAP by month"],
    ["shap_by_index.csv", "SHAP by band / index"],
    ["stable_vineyard_NDVI_profile.csv", "NDVI of stable vineyards"],
    ["vineyard_change_ha.json", "Vineyard change areas"],
    ["scene_list.csv", "Sentinel-2 scenes used"],
    ["PIF_normalisation_coefficients_2020_21.csv", "PIF correction coefficients"],
  ];
  document.getElementById("dlList").innerHTML = files.map(([f, t]) =>
    `<li><a href="downloads/${f}" download>${t}<span>${f.split(".").pop().toUpperCase()}</span></a></li>`).join("");
})();
