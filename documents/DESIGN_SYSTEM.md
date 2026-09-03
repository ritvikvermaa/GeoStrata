# DESIGN_SYSTEM.md

Design tokens, component guidance and Tailwind configuration guidance for the 3D cadastral dashboard.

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
  - Overview (ULPIN, display_name, locator_code)
  - Ownership & rights
  - Units & floors (if building)
  - Actions (open in 2D map, download report)
- Filters panel: collapsible, persistent state in URL (for shareable links).

## Accessibility
- Ensure color contrast for panels and labels.
- Keyboard support for search, focus-visible outlines for selected parcel, and ESC to close inspector.