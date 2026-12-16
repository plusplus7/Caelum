# Aggregate atlas

## Purpose

Explore published route groups and geographic coverage across projections using one accessible set of controls.

The following synthetic buckets use three airports in three distinct regions across two continents. A and B share a continent. B is a transfer. X and Y represent catalog carriers.

| Pair | Year | Airline | Legs | km | Includes estimate |
| --- | --- | --- | ---: | ---: | --- |
| A–B | 2022 | X | 2 | 200 | yes |
| A–B | 2022 | Y | 1 | 110 | no |
| A–B | 2023 | X | 1 | 100 | no |
| B–C | 2022 | X | 1 | 300 | no |

## ADDED Requirements

### Requirement: Linked projections and summaries

The viewer SHALL start with a 3D globe and all years. It SHALL offer a 2D world view, indicative undirected arcs and selectable route summaries with matching counts and qualified kilometres. Switching views MUST preserve filters and selected route.

#### Scenario: Projection change
- **WHEN** a visitor selects a filtered route crossing the date line and changes projections
- **THEN** the same route and summary stay selected without a spurious line across the flat map or hidden-side arcs on the globe

### Requirement: Continuous horizontal navigation

The 2D map SHALL follow horizontal mouse and touch drags continuously in either direction at default and adjusted zoom. Longitude SHALL wrap without moving the world frame or exposing a blank strip. Vertical movement stays bounded and ordinary wheel scrolling remains available to the page.

#### Scenario: Drag across the seam
- **WHEN** a visitor drags through multiple world widths in either direction
- **THEN** the map keeps moving with the pointer, preserves filters and selection, and releasing the drag does not pick a route
- **AND** either visible fragment of a split route can be picked and both fragments highlight without a line across the map

#### Scenario: Recenter after wrapping
- **WHEN** a visitor recenters the wrapped, zoomed map
- **THEN** the original world extent and central longitude return with the same filters and route selection

### Requirement: Synchronized filtering

Year, airline and either-endpoint airport filters SHALL intersect across map, list, summaries and totals. Totals SHALL sum leg counts and kilometres and count distinct endpoint airports including transfers, their countries/regions and their continents under a seven-continent model.

#### Scenario: Transfer and repeated endpoints
- **WHEN** two connecting legs sharing one airport match all filters
- **THEN** the shared transfer is counted once among three distinct airports and shared regions and continents are each counted once

#### Scenario: Empty intersection
- **WHEN** a filter removes every route
- **THEN** the selection clears, all totals show zero, the list and map show no routes and reset restores the full collection

### Requirement: Mobile and keyboard access

All filters, projection choice, route selection, detail dismissal and reset SHALL work by keyboard and touch. Focus MUST be visible and predictable. Every route summary MUST be accessible without canvas interaction.

#### Scenario: Narrow viewport
- **WHEN** a visitor navigates a phone-width layout using touch or keyboard alone
- **THEN** they can select a route, read its totals and estimate label, close details and return to the trigger without clipped controls or a focus trap

### Requirement: Consistent pair selection

List, globe and flat-map picks SHALL select the same undirected pair, synchronize highlights and accessible list state and leave filters and totals unchanged. The selected summary MUST recompute from surviving buckets after every filter and clear when the pair disappears. All list, summary and total distances SHALL show kilometres and indicate any contributing estimate.

#### Scenario: Select through all three entry points
- **WHEN** a visitor independently picks A–B from the list, 2D map and 3D globe
- **THEN** each pick synchronizes the selected row, map and summary at four legs and 410 km including estimates, leaving totals at five legs, 710 km including estimates, three airports, three regions and two continents

#### Scenario: Narrow a surviving pair
- **WHEN** the visitor selects A–B, filters to 2022, then X, then airport B
- **THEN** the selected summary changes to three legs and 310 km, then two and 200 km, then remains at two and 200 km, all marked as including estimates
- **AND** totals progress from four legs and 610 km to three and 500 km and stay there, all marked as including estimates with three airports, three regions and two continents

#### Scenario: Either endpoint and stale selection
- **WHEN** the visitor changes B to A under 2022 and X
- **THEN** only A–B remains with two legs, 200 km including estimates, two airports, two regions and one continent
- **WHEN** the visitor changes A to C
- **THEN** the selection clears while B–C remains with one leg, 300 km without an estimate label, two airports, two regions and two continents

### Requirement: Accessible updates and focus recovery

Keyboard and screen reader users SHALL be able to identify active controls, selected state, summary, units and estimate qualifiers. Changes MUST announce updated totals and any lost selection or empty result. Focus MUST remain visible on narrow screens after switching views, closing details or removing a selection.

#### Scenario: Keyboard and screen reader on mobile
- **WHEN** a keyboard user with a screen reader selects A–B from the list, switches projections and adjusts year, airline and airport
- **THEN** focus remains visible, the selected list state follows the pair and the reader conveys the summary and total leg counts, kilometres and applicable estimate labels
- **AND** dismissing details restores visible focus to the original trigger if it still exists

#### Scenario: Focus target removed
- **WHEN** filtering removes the selected route or leaves an empty result
- **THEN** the reader announces selection loss or empty results as applicable and visible focus stays on the active filter or moves to a surviving logical control if its target vanished

### Requirement: Empty and failed loads

The viewer SHALL distinguish a valid empty dataset, an empty filter intersection and unavailable or invalid data. A failed load MUST present an accessible recovery action without stale totals, fabricated zeros, raw errors or paths. Preview MUST still refuse unverified output.

#### Scenario: Valid empty dataset
- **WHEN** a valid payload contains no groups
- **THEN** the viewer reports no published routes and zero totals with no private facets or exclusion reasons

#### Scenario: Filtered empty dataset
- **WHEN** the visitor chooses 2023 and Y in the synthetic collection
- **THEN** the viewer offers reset and activating it restores both routes and the original totals

#### Scenario: Unavailable or invalid payload
- **WHEN** a request fails or the payload violates the public schema
- **THEN** the viewer announces failure, withholds totals and offers keyboard-accessible retry without diagnostics or paths
- **AND** retry restores the atlas only upon receiving a valid payload and cannot bypass preview refusal

### Requirement: Bilingual aggregate viewer

The viewer SHALL retain English by default and support Simplified Chinese via an always available language button and a local #zh-CN entry fragment for owner previews. Switching SHALL update the title, document language, controls, accessible names, statistics, units, estimate qualifiers, details, privacy guidance, status messages and announcements without refetching or changing canonical data.

#### Scenario: Switch with a selection
- **WHEN** a phone or desktop visitor filters, selects a pair, zooms and wraps the flat map and switches languages twice
- **THEN** the projection, camera, filters, selection, counts and canonical codes persist and the switch retains keyboard focus
- **AND** updated details, selection loss and empty results are conveyed in the active language

#### Scenario: Open Chinese directly
- **WHEN** a visitor opens the Chinese fragment at the root or a supported subpath
- **THEN** loading, empty data, unavailable map, failure and retry are localized without paths or diagnostics
- **AND** the same verified inventory and privacy rules apply in both languages

#### Scenario: Navigate within the document
- **WHEN** a visitor follows #zh-CN or traverses fragment history
- **THEN** Chinese applies only to the literal #zh-CN and other fragments, including #%7Ah-CN, use English without refetching routes or resetting the camera, selection or filters
- **AND** before atlas.js arrives, the visible loading status and its effective language match the runtime language at either mount, including for encoded fragments

### Requirement: Route endpoint places

List rows and selected details SHALL show the two airport codes and their corresponding places in the same undirected order. Accessible route names, selection announcements and detail dismissal SHALL convey both codes and places. Place labels SHALL come from reusable public airport metadata, with Simplified Chinese translations where available, otherwise the source locality, then a known region. The viewer MUST NOT infer places from private input or make external requests.

#### Scenario: Localized route
- **WHEN** a visitor selects HND – SIN and switches from English to Chinese
- **THEN** Tokyo – Singapore becomes 东京 – 新加坡 in the list, details and accessible feedback without changing codes, selection, map or totals

#### Scenario: Shared city and narrow display
- **WHEN** two airports serve the same city or a locality has a long name
- **THEN** both airport codes remain distinct, a shared place can appear once and names wrap on narrow displays without hiding distance or estimate labels

#### Scenario: Incomplete reference
- **WHEN** an airport lacks a locality
- **THEN** the viewer uses its known country or region without guessing a city or changing the public route schema

#### Scenario: Navigate languages with a focused row
- **WHEN** a visitor moves backward or forward through language history with a surviving route button focused
- **THEN** its visible focus, selection, filters and camera persist without an extra Tab or a new data request
- **AND** a focused language button or native link keeps its own focus during translation
