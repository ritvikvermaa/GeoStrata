# DESIGN_SYSTEM.md

Design tokens, component guidance and Tailwind configuration guidance for the 3D ULPIN / vertical property-mapping dashboard.

## Design tokens (examples)
- Colors
  - `primary`: `--color-primary` — #0f172a
  - `accent`: `--color-accent` — #2563eb
  - `muted`: `--color-muted` — #6b7280
  - `success`: `--color-success` — #10b981
  - `danger`: `--color-danger` — #ef4444
  - `surface`: `--color-surface` — #ffffff
- Typography
  - `font-sans`: Inter / system-ui
  - `font-mono`: Menlo, monospace
  - `size-sm`: 12px
  - `size-base`: 16px
  - `size-lg`: 20px
- Spacing / radii
  - `space-1`: 4px
  - `space-2`: 8px
  - `radius-sm`: 6px
  - `radius-md`: 12px

## Volume colour coding
Land-use categories and strata share one legend (`app/src/lib/legend.ts`):

| Category | Colour |
|---|---|
| Residential | `#3b82f6` |
| Commercial | `#f59e0b` |
| Mixed-use | `#8b5cf6` |
| Civic | `#14b8a6` |
| Green | `#22c55e` |
| Infrastructure | `#64748b` |
| Vacant | `#a8a29e` |
| **Subsurface volume** (basement, utility corridor) | `#b45309` |
| **Air-rights volume** | `#db2777` |

- Buried and floating volumes render as translucent boxes with bright edges; air-rights use the
  same treatment so they read as "a volume you can own", not a building.
- Subsurface x-ray: ground at 20 % opacity, street layer at 30 % and click-inert.

## Tailwind CSS recommendations
- Use Tailwind v3+ with `@tailwindcss/forms` and `@tailwindcss/typography`.
- Expose tokens via `theme.extend` in `tailwind.config.js` (colors, spacing, fontFamily).
- Example:
```js
// tailwind.config.js (snippet)
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: { primary: 'var(--color-primary)', accent: 'var(--color-accent)' },
      fontFamily: { sans: ['Inter', 'system-ui'] }
    }
  },
  plugins: [require('@tailwindcss/forms')]
}
```

## Component guidance
- Viewer panel (full-bleed or split): independent component fed by `tilesetRootUrl` prop.
- Search / Autocomplete: debounce input (250–400ms), show small cards with `ulpin`, `display_name`, and preview image.
- Inspector drawer: slide-over on the right with sections:
  - Overview (3D ULPIN, display_name, locator_code, stratum, vertical extent)
  - Vertical column (elevation strip)
  - Ownership & rights
  - 3D ULPIN anatomy
  - Units & floors (if building)
  - Actions (open in 2D map, download report)
- Filters panel: collapsible, persistent state in URL (for shareable links).

## Accessibility
- Ensure color contrast for panels and labels.
- Keyboard support for search, focus-visible outlines for selected parcel, and ESC to close inspector.