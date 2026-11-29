# Explainable ML for vineyard mapping in Niphad taluka (Sentinel-2)

Interactive companion website for the paper by **Rushikesh Satish Thakare** and **Dr. Shreya Banerjee**
(Department of Architecture and Regional Planning, IIT Kharagpur), prepared for MLHMI 2027.

It covers: study area, method, accuracy (spatial vs random cross-validation), land-cover and vineyard maps for
2020-21, 2023-24 and 2025-26, SHAP explanations, vineyard change and canopy condition, and a map explorer.

## Open it offline
Double-click `index.html`. Everything (Leaflet 1.9.4, Chart.js 4.4.7, data, maps) is bundled in this folder.
No server or internet connection is needed. Without internet the grey basemap is hidden, and the taluka and district
boundaries are shown instead.

## Host it on GitHub Pages
1. Create a public repository and upload the contents of this folder, with `index.html` at the repository root.
2. Go to the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then select the branch `main` and the folder `/ (root)`. Save.
4. After about a minute the site is live at `https://<username>.github.io/<repository>/`.

The `.nojekyll` file tells GitHub Pages to serve the files exactly as they are.

## Folder contents
| Path | Contents |
|---|---|
| `index.html`, `css/`, `js/` | The page, styles, and scripts (`app.js` for the story and charts, `map.js` for the explorer) |
| `lib/` | Leaflet 1.9.4 and Chart.js 4.4.7 (pinned, with their licences) |
| `data/data.js` | Tables from the analysis: areas, accuracy, confusion matrices, SHAP, NDVI, scenes |
| `data/vectors.js` | Boundaries, sampling windows, reference polygons, and 1 km hexagons (GeoJSON, WGS84) |
| `data/grid.js` | Land-cover classes on a ~21 m grid, gzip-compressed, used for click-to-identify |
| `img/` | Map overlays (EPSG:3857 PNGs at 10.5 m), QGIS layouts, and figures |
| `downloads/` | The paper PDF, CSV/JSON result tables, and the hexagon GeoJSON |

## Data and credits
- Sentinel-2 L2A: Copernicus / ESA, accessed through the Microsoft Planetary Computer.
- Classification: XGBoost trained on 10,010 labelled pixels, validated with spatial block cross-validation.
- Basemap (online only): Esri Light Gray Canvas.
- Boundaries: Census 2011 / LGD administrative boundaries.
