# WIREFRAMES.md

Simple wireframes and layout notes (textual). Use these to implement components quickly.

## Main layout (desktop)
-------------------------------------------------------
| Header (search + health)                           |
-------------------------------------------------------
| Sidebar (filters) |           Viewer              |
|                   |                              |
|                   |                              |
|                   |                              |
|                   |                              |
|                   |                              |
-------------------------------------------------------
| Inspector Drawer (slide-over from right)          |
-------------------------------------------------------

## Inspector Drawer sections (top → bottom)
- Title row: 3D ULPIN, locator_code, close button
- Summary: address, centroid, **stratum**, **vertical extent**, parent, tileset, quick actions
- **Vertical column**: elevation strip (air-rights → building → ground line → basement / utilities) + clickable list of volumes with owner and extent
- Ownership: owner name, id, contact
- Rights & restrictions: badges or pill list
- **3D ULPIN anatomy** (collapsed): scheme · city · zone · plot · stratum · check letter
- Flats & floors: clickable list with floor and unit label (loads on demand)

## Viewer overlays
- Bottom-left: legend (land-use + Subsurface + Air-rights).
- Bottom-right: **Subsurface x-ray** toggle, Recentre.

## Vertical column strip (inspector)
```
        ┌────────────────────┐ +36 m
        │  Air-rights  (A01) │
        ├────────────────────┤ +12 m
        │  Building    (G00) │
 ground ┼────────────────────┼  0 m
        │  Basement    (B01) │
        └────────────────────┘ −7 m
```
Volumes never overlap in a column; one lane is enough. Current volume is outlined.

## Mobile considerations
- Viewer occupies top, filters collapse into modal.
- Inspector opens as bottom sheet.
- Provide a "focus" button to maximize viewer and hide overlays.

---

If you want, I can generate rough PNG wireframes from these textual wireframes next.