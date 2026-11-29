# Testing record (29 Nov 2026)

Tested in headless Chrome from `file://` (with no internet, so the offline fallback was exercised), at 1366×768 (laptop), 820×1180 (tablet) and 390×844 (phone).

## Interaction checks
| Check | Result |
|---|---|
| All 11 nav links scroll to their section (top offset 66 px under the fixed bar) | Pass |
| All 14 layer checkboxes toggle on/off; every opacity slider changes opacity | Pass (basemap correctly disabled when offline) |
| Season slider shows 2020-21 / 2023-24 / 2025-26 | Pass |
| 5 presets set the expected layers; 'Vineyard hotspots' shows 175 hexagons ≥ 45% | Pass |
| Swipe: mouse drag, arrow keys, left/right season change | Pass |
| Hexagon filter at 0/30/45/60%: 1,325 / 406 / 175 / 46 hexagons | Pass |
| Click-to-identify at an interior point of all 1,325 hexagons returns the right hexagon | 1,325 / 1,325 |
| Chart controls (confusion-matrix model, uncorrected area, NDVI band, change period) | Pass |
| 8 chart PNG downloads and 14 file downloads | Pass |
| Keyboard: skip link, nav, all controls focusable; all images have alt text | Pass |
| Console errors (excluding blocked basemap tiles offline) | None |
| Phone: no horizontal overflow; menu opens and closes; layer panel collapses | Pass |

## Numbers audit (site vs source files)
| Item                                 | On site          | Source value     | Source file                      | Result   |
|:-------------------------------------|:-----------------|:-----------------|:---------------------------------|:---------|
| Vineyard area 2025-26 (hero)         | 26,519 ha        | 26,519 ha        | class_area_ha.csv                | OK       |
| Vineyard share of taluka             | 25.3%            | 25.3%            | class_area_ha.csv / raster px    | OK       |
| Overall accuracy XGB spatial         | 71.2%            | 71.2%            | confusion_XGBoost_spatial        | OK       |
| Kappa XGB spatial                    | 0.58             | 0.58             | accuracy_summary.csv             | OK       |
| Vineyard F1 XGB spatial (hero)       | 0.72             | 0.72             | accuracy_summary.csv             | OK       |
| Random-CV inflation                  | 24               | 24               | accuracy_summary.csv             | OK       |
| Chart: OA RF spatial                 | 70.41            | 70.41            | accuracy_summary.csv             | OK       |
| Chart: OA XGB random                 | 95.43            | 95.43            | accuracy_summary.csv             | OK       |
| Chart: Vineyard F1 RF random         | 94.42            | 94.42            | accuracy_summary.csv             | OK       |
| Chart: F1 water XGB spatial          | 0.8191           | 0.8191           | accuracy_summary.csv             | OK       |
| Chart: F1 built-up RF spatial        | 0.5609           | 0.5609           | accuracy_summary.csv             | OK       |
| CM cell vineyard→vineyard            | 2623             | 2623             | confusion_XGBoost_spatial        | OK       |
| CM cell vineyard→other crop          | 793              | 793              | confusion_XGBoost_spatial        | OK       |
| CM cell other crop→vineyard          | 842              | 842              | confusion_XGBoost_spatial        | OK       |
| CM vineyard recall                   | 71.9%            | 71.9%            | confusion_XGBoost_spatial        | OK       |
| CM vineyard precision                | 72.1%            | 72.1%            | confusion_XGBoost_spatial        | OK       |
| Chart: area built-up 2020_21         | 9674.3           | 9674.3           | class_area_ha.csv                | OK       |
| Chart: area built-up 2023_24         | 9477.2           | 9477.2           | class_area_ha.csv                | OK       |
| Chart: area built-up 2025_26         | 9270.6           | 9270.6           | class_area_ha.csv                | OK       |
| Chart: area vineyard 2020-21         | 26577.3          | 26577.3          | class_area_ha.csv                | OK       |
| Text: uncorrected built-up 18,220 ha | 18,220           | 18,220           | class_area_ha.csv                | OK       |
| Text: corrected built-up 9,674 ha    | 9,674            | 9,674            | class_area_ha.csv                | OK       |
| Text: net change −58 ha              | -58              | -58              | class_area_ha.csv                | OK       |
| Text: stable vineyard 12,405 ha      | 12,405           | 12,405           | vineyard_change_ha.json          | OK       |
| Chart: vineyard lost 2020→25         | 14172.4          | 14172.4          | vineyard_change_ha.json          | OK       |
| Chart: vineyard gained 2020→25       | 14114.4          | 14114.4          | vineyard_change_ha.json          | OK       |
| Chart: SHAP May (highest month)      | 1.3207           | 1.3207           | shap_by_month.csv                | OK       |
| Chart: top SHAP feature              | NDMI, Oct 0.3595 | NDMI, Oct 0.3595 | shap_importance_vineyard.csv     | OK       |
| Chart: NDVI Jan 2025-26 median       | 0.6231           | 0.6231           | stable_vineyard_NDVI_profile.csv | OK       |
| Chart: NDVI Jan 2023-24 median       | 0.7536           | 0.7536           | stable_vineyard_NDVI_profile.csv | OK       |
| Hexagons ≥45%                        | 175              | 175              | vineyard_density_hex_1km.gpkg    | OK       |
| Hexagons ≥60%                        | 46               | 46               | vineyard_density_hex_1km.gpkg    | OK       |
| Hexagon count                        | 1325             | 1325             | vineyard_density_hex_1km.gpkg    | OK       |

## Legends vs QGIS project (R0_GIS.qgz)
- Land cover colours #b5306b, #ede1c4, #86c5b4, #8eb2dc, #f2d3a3, #a99bc9: identical to the QGIS paletted renderer.
- Vineyard change colours (lost #d9667f, gained #e0c341, stable #2f6b6a): identical.
- Hexagon classes 0–10, 10–20, 20–30, 30–45, 45–60, 60–100% and colours #E3CF5F…#173A44: identical to the QGIS graduated renderer on `vin_pct_2025`.
