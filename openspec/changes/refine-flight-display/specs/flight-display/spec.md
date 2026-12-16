# Flight display

## Purpose

Make direction and repeated flights easy to read while preserving route selection and map geometry.

## ADDED Requirements

### Requirement: D1 shared line thickness

Both projections SHALL share a native range beside the external map key. Its visible localized label, stops and spoken value SHALL expose Thin, Standard and Thick (细、标准、粗). Normal cores SHALL measure 1.5, 2 and 2.75 CSS px respectively. Selected cores SHALL add 1 px and retain the contrasting halo.

#### Scenario: Adjust and reset
- **WHEN** a fresh page opens in English or Simplified Chinese
- **THEN** Standard matches the existing appearance
- **WHEN** a user adjusts by arrows, Home/End, touch or pointer
- **THEN** the map and localized visible and spoken value update together without losing focus, camera, zoom, filters, page, selection or totals
- **AND** width survives locale, projection and filter changes until explicit thickness reset or reload restores Standard

#### Scenario: Geometry at identical coordinates
- **WHEN** identical viewports and cameras are tested at every stop on the flat map and globe with dense repeated and reciprocal legs
- **THEN** the same coordinates yield the same ordered candidates with a 16 CSS px hit stroke and unchanged glyph picking, including wrapped seam fragments
- **AND** no seam bridge, hidden hemisphere, clipped fragment or outside-frame target appears
- **AND** forward tangent arrows require a continuous visible run of at least 24 CSS px and at least 4 CSS px clearance around the entire painted glyph from cuts, limb, frame, markers, labels and controls
- **AND** eligible arrows remain legible, selection stays prominent and ambiguous taps open the chooser without auto-selection

### Requirement: D2 ticket for each occurrence

Each list and chooser occurrence SHALL be one white native button with a faint world watermark, origin and destination columns with spoken From and To roles, a centered directional plane and chevrons, carrier accent and name, year and stable nonchronological repeat marker. Both endpoints SHALL show a region emoji flag beside a large deep red airport code above smaller wrapping locality text. Only authorized local views may add a sourced number.

#### Scenario: Narrow and wide layouts
- **WHEN** both locales render at 320 CSS px and desktop width with long labels, the same city at both ends, reciprocal flights and missing translations
- **THEN** codes and independent places remain readable without truncation, overlap or horizontal page scrolling, including when controls wrap
- **AND** each endpoint uses its verified translation or original locality, falling back to region only when locality is absent
- **AND** unavailable flag rendering leaves readable text and no dependency on emoji or color

#### Scenario: D5 compact metadata
- **WHEN** a ticket appears in the list or chooser in either language
- **THEN** omit visible endpoint role labels, keep the two flags, codes, places and plane, and place the carrier and year together on the left below the route with a compact, static repeat marker when applicable
- **AND** an authorized sourced number stays fully visible and flush right on that same row without moving with the carrier. Missing and unauthorized numbers have no placeholder
- **AND** only the flight-list badge shows the exact designator alone. Keep the localized Flight or 航班号 prefix in its accessible name and in chooser and detail captions
- **WHEN** disclosure, resizing, font metrics or language change the available width
- **THEN** only overflowing carrier and year text scrolls smoothly to both ends without moving adjacent content or duplicating speech. Fitting text is stationary
- **AND** keyboard and touch users can pause motion. Reduced motion suppresses automatic movement and preserves full text access. Selection, authorization, focus and visible ticket geometry remain stable during animation

#### Scenario: Keyboard, touch and reader
- **WHEN** a user navigates repeated flights, opens and dismisses overlapping choices or activates a candidate
- **THEN** the list exposes pressed state and a selection rail distinct from visible keyboard focus, the chooser focuses its first option and focus returns to its trigger on dismissal
- **AND** a reader announces origin and destination roles with codes and places, carrier, year, permitted number when present, then copy marker, without reading decoration
- **AND** selection, detail and map agree on one occurrence through paging, locale and projection changes, and list selection still works without canvas

#### Scenario: Summary separation
- **WHEN** a singleton or repeated flight is selected or filtered
- **THEN** no individual surface or announcement includes distance, estimate status or averages
- **AND** each matching group contributes once to summaries and totals with its exact rounded amount and group estimate qualifier

### Requirement: DR-SPEC-01-F01 recovery from late map failure

The dedicated thickness reset SHALL remain enabled and keyboard-focusable at Standard while the map works. Losing the map after initial success SHALL preserve a usable ticket list and recover focus before removing map controls.

#### Scenario: Redraw failure after interaction
- **WHEN** at 320 CSS px in each locale, a later redraw fails in separate runs with focus on the slider, on the dedicated reset at Standard, and on an unaffected ticket
- **THEN** focus from either map control lands on visible Year / 年份 with a visible focus indicator. Outside focus stays on the same ticket. Remove unavailable controls from tab order
- **AND** show and announce “Map unavailable. Use the flight list.” / “地图不可用。请使用航班列表。” without clipping or page overflow. Tab to a ticket and select it by keyboard with filters, totals and surviving selection intact until changed
- **AND** in a healthy map, activating reset twice at Standard retains focus and Standard both times

### Requirement: CR SPEC-F03 repeated thickness performance

Width-only changes SHALL reuse current clipped paths, glyphs and hit geometry with bounded retention and finish on the latest requested stop. A changed viewport, camera, projection, selection or route set SHALL invalidate affected geometry.

#### Scenario: Supported limits under repeated input
- **WHEN** testing both projections independently with one 512-copy group and eight 512-copy groups totaling 4,096, warm the view, then run ten cycles of Thin → Standard → Thick → Standard followed by a rapid burst ending on Thick
- **THEN** record each settled input-to-painted-frame time in milliseconds, median, p95, maximum, burst settling time, browser, hardware, viewport and pixel ratio for each case. Report dropped or coalesced inputs separately
- **AND** compare live path, glyph and hit counts and retained heap after warm-up, cycle five and cycle ten after collection. Width-only input creates no replacement geometry or retained per-input copies. No queued stale paint overrides the final value
- **AND** verify final Thick widths, slider focus, unchanged selection and totals, identical ordered picks at fixed coordinates and keyboard selection of the last candidate
