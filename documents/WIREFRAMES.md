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
- Title row: ULPIN, locator_code, close button
- Summary: display_name, centroid, quick actions
- Ownership: owner name, id, contact
- Rights & restrictions: badges or pill list
- Units: clickable list with floor and unit label (loads on demand)
- Metadata: raw JSON (collapsible)

## Mobile considerations
- Viewer occupies top, filters collapse into modal.
- Inspector opens as bottom sheet.
- Provide a "focus" button to maximize viewer and hide overlays.

---

If you want, I can generate rough PNG wireframes from these textual wireframes next.