---
name: FleetDocs
colors:
  surface: '#f9f9ff'
  surface-dim: '#d3daea'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eefe'
  surface-container-high: '#e2e8f8'
  surface-container-highest: '#dce2f3'
  on-surface: '#151c27'
  on-surface-variant: '#42474f'
  inverse-surface: '#2a313d'
  inverse-on-surface: '#ebf1ff'
  outline: '#72777f'
  outline-variant: '#c2c7d0'
  surface-tint: '#35618d'
  primary: '#00375e'
  on-primary: '#ffffff'
  primary-container: '#1f4e79'
  on-primary-container: '#95bff1'
  inverse-primary: '#a0cafc'
  secondary: '#006a63'
  on-secondary: '#ffffff'
  secondary-container: '#99efe5'
  on-secondary-container: '#006f67'
  tertiary: '#4c2e00'
  on-tertiary: '#ffffff'
  tertiary-container: '#6a4300'
  on-tertiary-container: '#e9b268'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d1e4ff'
  primary-fixed-dim: '#a0cafc'
  on-primary-fixed: '#001d35'
  on-primary-fixed-variant: '#184974'
  secondary-fixed: '#9cf2e8'
  secondary-fixed-dim: '#80d5cb'
  on-secondary-fixed: '#00201d'
  on-secondary-fixed-variant: '#00504a'
  tertiary-fixed: '#ffddb5'
  tertiary-fixed-dim: '#f5bc72'
  on-tertiary-fixed: '#2a1800'
  on-tertiary-fixed-variant: '#643f00'
  background: '#f9f9ff'
  on-background: '#151c27'
  surface-variant: '#dce2f3'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

FleetDocs is built for small transport and logistics business owners in India who manage commercial vehicles, driver licenses, permits, insurance, and tax compliance. The brand personality is **clean, professional, and trustworthy**, evoking calm control over complex regulatory deadlines.

The design system adopts a **Corporate / Modern** style, pairing high-clarity data presentation with generous whitespace and restrained visual cues. Every interface element prioritizes legibility, scannability, and zero-ambiguity status communication so fleet operators can verify compliance at a glance without cognitive fatigue.

## Colors

The palette is anchored in a `light` color mode to maximize readability in bright office and on-the-road environments:

- **Primary (`#1F4E79`):** Deep Blue conveys institutional trust and reliability. Used for primary actions, active navigation states, and key structural accents.
- **Secondary / Accent (`#0F766E`):** Teal provides a calm, modern counterpoint for secondary actions, focus rings, and interactive highlights.
- **Background & Surfaces:** The application canvas uses an off-white background (`#F7F8FA`) to reduce glare, while cards, tables, and modals sit on pure white (`#FFFFFF`) surfaces.
- **Semantic Status Colors:** Compliance states are communicated with high-contrast text and light-tinted backgrounds:
  - **Valid:** `#15803D` text/icon on a light green tint background.
  - **Expiring Soon (≤30 days):** `#B45309` text/icon on a light amber tint background.
  - **Expired:** `#B91C1C` text/icon on a light red tint background.
  - **Missing:** `#6B7280` text/icon on a light grey tint background.

## Typography

This design system uses **Inter** across all typographic roles for its neutral, systematic clarity and crisp screen rendering.

- **Minimum Body Size:** All primary body copy (`body-md`) is set at `16px` (`24px` line-height) to guarantee comfortable reading across desktop monitors and mobile devices.
- **Tabular Numbers:** Apply `font-variant-numeric: tabular-nums` to all dates, vehicle registration numbers, document counts, and Indian Rupee (`₹`) currency values so columns align vertically in tables and summary cards.
- **Hierarchy:** Headings use tight negative letter-spacing (`-0.01em` to `-0.02em`) and semibold/bold weights (`600`–`700`) to establish clear visual anchors above dense compliance tables.

## Layout & Spacing

The layout uses a **12-column fluid grid** with `1.5rem` (`24px`) gutters and generous `1.5rem` (`24px`) outer canvas margins on desktop, ensuring data tables and document cards have ample breathing room.

- **Desktop (`>= 1024px`):** 12-column grid with a persistent left navigation sidebar and a fluid main content area. Cards and summary metrics typically span 3, 4, or 6 columns; full-width data tables span 12 columns.
- **Tablet (`768px – 1023px`):** 8-column grid with collapsible navigation. Multi-column card rows reflow into 2-column pairs.
- **Mobile (`< 768px`):** 4-column grid with `1rem` (`16px`) outer margins. All cards stack vertically, and wide data tables support horizontal scrolling or compact card-row views.
- **Component Rhythm:** Use `space-md` (`1rem`) for internal card padding and form field gaps, `space-lg` (`1.5rem`) between distinct sections, and `space-sm` (`0.5rem`) for tight inline pairings such as icons and labels.

## Elevation & Depth

Visual hierarchy relies on **low-contrast outlines** paired with **subtle ambient shadows**:

- **Cards & Data Tables:** Pure white (`#FFFFFF`) surfaces are separated from the off-white (`#F7F8FA`) canvas by a crisp `1px solid #E5E7EB` border and a soft, diffused shadow (`0 1px 3px rgba(17, 24, 39, 0.06)`).
- **Interactive & Floating Elements:** Dropdown menus, popovers, and toast notifications elevate using a slightly stronger ambient shadow (`0 4px 12px rgba(17, 24, 39, 0.08)`) while maintaining the `1px` `#E5E7EB` border.
- **Modals & Confirmation Dialogs:** Centered overlays use a deep, soft shadow (`0 12px 28px rgba(17, 24, 39, 0.14)`) over a semi-transparent dark backdrop (`rgba(17, 24, 39, 0.45)`).

## Shapes

The design system uses a **Rounded** shape language (`0.5rem` / `8px` base radius) across cards, buttons, form inputs, and data table containers. This consistent `8px` radius softens the utilitarian interface without sacrificing the structured, professional feel required for compliance workflows. Status badges and chips use `0.5rem` (`8px`) or full-pill (`9999px`) rounding depending on density, while checkboxes use a `4px` (`0.25rem`) radius.

## Components

- **Buttons:**
  - *Primary:* Deep Blue (`#1F4E79`) background, white text, `8px` radius, `16px` medium label, generous horizontal padding (`space-md` to `space-lg`).
  - *Secondary:* Pure white (`#FFFFFF`) background with `1px solid #E5E7EB` border and `#1F4E79` or dark neutral text.
  - *Destructive:* Red (`#B91C1C`) background with white text for irreversible actions such as deleting a vehicle or document record.
- **Status Badges (Chips):** Always pair a leading semantic icon (e.g., checkmark, clock, alert triangle, minus circle) with a clear text label (`Valid`, `Expiring Soon`, `Expired`, `Missing`). Never rely on color alone.
- **Data Tables:** Pure white surface with `1px solid #E5E7EB` outer border and `8px` radius. Include sortable column headers with directional indicators, a top filter bar (search, status filter, vehicle type), tabular-numeral columns for dates and `₹` amounts, and a bottom pagination bar.
- **Form Fields:** Stack a clear `14px`–`16px` label above an `8px`-rounded input (`1px solid #E5E7EB`, `#FFFFFF` background). Focus states use a `2px` Teal (`#0F766E`) ring. Include helper text below the input and inline error messages in `#B91C1C` with an error icon.
- **File Upload Dropzone:** Dashed `2px` `#E5E7EB` border on a `#F7F8FA` background (`8px` radius) that highlights in Teal (`#0F766E`) on drag-over, displaying accepted formats (PDF, JPG, PNG) and file size limits.
- **Toast Notifications:** Floating `8px`-rounded cards with a `1px` border, semantic status icon, concise message, and dismiss button, anchored to the top-right or bottom-right.
- **Confirmation Dialogs:** Centered modal (`8px` radius) with a clear title, concise consequence description, and right-aligned Secondary (Cancel) and Primary/Destructive action buttons.