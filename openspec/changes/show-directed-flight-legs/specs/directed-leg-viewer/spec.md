# Directed leg viewer

## Purpose

Make each flight distinguishable by direction and individually selectable across the list, globe and wrapped map.

## ADDED Requirements

### Requirement: One row and selection per occurrence

Each matching group SHALL offer exactly its count of independently selectable logical rows and paths. Each occurrence gives ordered codes and places, direction, year, carrier and a display copy marker for repeats. Localized accessible names and selection feedback MUST express origin and destination in words and distinguish identical occurrences using stable, nonchronological display labels. Selection SHALL bind to exactly one occurrence across list, detail, globe and flat map.

#### Scenario: Synthetic date-line fixture
- **WHEN** a synthetic year contains three NZ flights AKL → SFO totaling 31,500 km and two NZ flights SFO → AKL totaling 21,020 km on separate days
- **THEN** five rows and five individual paths are available, with three distinguishable outbound occurrences and two distinguishable inbound occurrences
- **AND** selecting any one by list, flat map or visible globe geometry presses one row, emphasizes only its path fragments and shows only its own details
- **AND** an occurrence label identifies a display copy without claiming which trip happened first

### Requirement: DR-SPEC-03 F01 and CR-SPEC-03 F04 accessible bounded navigation

The list, group summaries and overlap chooser SHALL each mount at most 32 entries at once and provide localized, keyboard- and touch-operable navigation across the complete matching set. Display the current range and full matching count. Paging MUST NOT filter the map, alter totals, change rank or silently select a flight. Every supported occurrence MUST be reachable independently, including when canvas is unavailable.

#### Scenario: A dense directed group at 320 CSS pixels
- **WHEN** one group contains 511 or 512 copies and the visitor uses either language and either projection
- **THEN** keyboard and touch navigation can reach and activate every copy, including the first, page boundaries and final copy, with visible focus, distinct spoken labels and no horizontal page overflow
- **AND** a dense hit offers all visible candidates across chooser pages, and committing an off-page candidate reveals the corresponding list page, single pressed row, detail and highlighted path without changing totals

#### Scenario: Many groups at 320 CSS pixels
- **WHEN** a supported synthetic collection contains 4,095 or 4,096 occurrences distributed across groups
- **THEN** every occurrence and group summary remains reachable under both locales, with or without canvas, and changing pages leaves the full map and filtered totals intact
- **AND** translation and history preserve the active page and visible focus, dismissal restores the trigger page when needed, and filtering recovers to a valid page without stale options

#### Scenario: Oversized response
- **WHEN** the last group pushes the unfiltered total beyond 4,096 or any single count exceeds 512
- **THEN** both locales present an accessible refusal with the supported limit and recovery action before drawing any flight or presenting partial data

### Requirement: Directional geometry and picking

Both projections SHALL show separate repeated paths and reciprocal offsets with forward tangent arrowheads on eligible runs, an indicative direction legend, readable endpoints and muted context around a selection. Each leg MUST remain individually actionable. Visible clipped geometry SHALL drive drawing and picking. Where geometry is crowded, an accessible candidate choice MUST resolve ambiguous hits without silently choosing the topmost stroke.

#### Scenario: Five paths cross the seam
- **WHEN** the five-leg fixture is shown in 2D, dragged through several world widths in both directions by mouse and touch, zoomed and recentered
- **THEN** each path has distinct geometry, eligible arrows point along travel, and picking either side directly or through the chooser selects the same occurrence
- **AND** no seam chord, blank strip, false arrow at a cut, stale hit target or pick on drag release appears

#### Scenario: Horizon and dense overlaps
- **WHEN** the globe rotates a selected leg partly and then wholly out of view
- **THEN** only its visible geometry can paint or receive hits, and its list selection survives occlusion
- **WHEN** many repeats or very short paths overlap within the pointer tolerance
- **THEN** each visible candidate can be chosen by pointer, keyboard and touch, selected emphasis exposes its direction and the full list remains operable without a map

### Requirement: DR-SPEC-01 F02 accessible overlap chooser

An ambiguous hit SHALL open a visibly and accessibly named, localized flight chooser, with visible focus on the first candidate and no automatic selection. Visible and spoken labels MUST distinguish every option using only approved public fields and stable nonchronological copy markers. Both maps SHALL support touch, pointer and keyboard operation without clipping or horizontal page overflow.

#### Scenario: Distinguishable options at 320 CSS pixels
- **WHEN** a hit at 320 CSS pixels covers reciprocal flights, equal copies and same-direction occurrences differing only by year or carrier and copies with different private measurements, in either projection and each locale
- **THEN** the chooser distinguishes direction, codes and places, year and carrier, omits distances and estimate status, and gives copies distinct labels in both visible text and accessible names
- **AND** opening and moving focus leave any prior selection and totals unchanged
- **WHEN** the visitor activates a candidate with Enter, click or tap
- **THEN** the chooser closes, exactly that row, detail and all its visible fragments agree, totals stay fixed and focus moves to a visible control for that selection

#### Scenario: Cancel or invalidate choices
- **WHEN** Escape or the named dismissal control closes the chooser
- **THEN** the prior selection is unchanged and focus returns visibly to the trigger or a surviving logical control
- **WHEN** a filter or projection change invalidates the open candidate set
- **THEN** stale choices cannot be activated, the chooser refreshes or closes, and focus remains usable on the active control or a surviving candidate
- **AND** any lost selection follows normal filter announcements

### Requirement: DR-SPEC-01 F03 visible arrow clearance

A visible run SHALL be a continuous projected segment after seam, horizon and viewport clipping. An arrow requires a 24 CSS pixel uninterrupted section measured along the stroke. Its full painted footprint MUST remain at least 4 CSS pixels from seam cuts, the globe limb, frame, endpoint markers, labels and overlays. The tip MUST point along the forward local tangent. Chooser, list and detail SHALL give textual From and To roles even when no arrow fits.

#### Scenario: Seam and reciprocal paths
- **WHEN** each of the five synthetic date-line flights is selected in turn at a zoom with room for an arrow
- **THEN** each selected path shows a forward arrow on an eligible run, reverses direction for reciprocal travel and stays selectable from either visible fragment directly or through the chooser
- **AND** no arrow uses combined length across a cut or creates a hit beyond visible geometry

#### Scenario: Short or occluded run at 320 CSS pixels
- **WHEN** a short flat path or horizon-clipped globe path has only 23 CSS pixels available, or a proposed glyph has under 4 CSS pixels of clearance
- **THEN** the unsafe arrow is omitted without dropping the visible leg, its hit candidates or its textual direction
- **WHEN** zoom or rotation exposes a clear 24 CSS pixel section with the required clearance
- **THEN** the selected flight has a forward arrow, while fully hidden fragments have neither arrows nor hits

### Requirement: Selected occurrence and group summary are separate

Rows, paths, individual detail, chooser, tooltips, focus names and selection announcements MUST NOT convey individual kilometres or flags, inferred averages or repeated group measurements. A separate localized group summary SHALL present each matching group once with year, carrier, ordered endpoints, count, total kilometres and an explicit group-level estimate qualifier. Expose the same separation and headings to assistive technology.

#### Scenario: Select siblings in a mixed group
- **WHEN** a visitor selects each of three outbound copies in a separate mixed group containing an estimate
- **THEN** the selected copy changes, but the single independent group summary still identifies all three flights and their combined distance including estimates
- **AND** no selected copy is marked as estimated, assigned kilometres or associated with an average, including in hidden markup, accessible descriptions or map interactions

#### Scenario: Singleton
- **WHEN** a matching group contains only one flight
- **THEN** its count, distance and estimate qualifier are still labeled as a group summary, never attached to an individual control
- **AND** the bilingual privacy explanation acknowledges the resulting inference

### Requirement: Filtered totals and surviving selection

Intersect year, carrier and either endpoint on whole groups. The viewer SHALL sum counts for flights, count unique ordered pairs for directed routes and add each matching group's rounded kilometres exactly once. Mark the total if any matching group includes an estimate. Deduplicate airports including transfers, regions and continents. Selection MUST NOT alter totals. Clear and announce a filtered-out selection even if a sibling route survives.

#### Scenario: Reconcile metrics
- **WHEN** the five-leg fixture is unfiltered and both groups use supplied distances
- **THEN** the viewer reports 5 flights, 2 directed routes, 52,520 km, 2 airports, 2 countries or regions and 2 continents
- **AND** either endpoint filter preserves both directions, and selection, projection and locale changes never multiply totals by copy count
- **WHEN** a sixth outbound flight of 2 km in another year and carrier forms a separate estimated group
- **THEN** the totals become 6 flights, 2 directed routes and 52,522 km including estimates
- **WHEN** that occurrence is selected and filtered out, leaving only the original two fully supplied groups
- **THEN** the original totals return without an estimate mark, selected sibling or stale detail

#### Scenario: DR-SPEC-03 F02 and CR-SPEC-03 F03 exact filtered rendering
- **WHEN** a two-copy group of `"90071992547409.90"` km and a distinct one-copy estimated group of `"0.01"` km are visible
- **THEN** in both languages the three flights total exactly 90,071,992,547,409.91 km including estimates, counting the first group once
- **AND** isolating the first group reports 90,071,992,547,409.90 km without the qualifier, isolating the second reports 0.01 km including estimates, and reset restores the exact sum
- **AND** visible group summaries, filtered totals and their accessible text preserve both decimal places, with no distance or estimate cue attached to any copy

### Requirement: Bilingual and accessible interaction

English and Simplified Chinese SHALL retain exact fragment semantics, early loading language, localized From and To roles, place fallback, units, estimates, errors and focus recovery. Locale and projection changes MUST preserve surviving occurrence identity and filters. Locale changes MUST preserve camera, zoom, visible focus and the existing data request. List and detail MUST work by keyboard and touch at narrow widths without clipping, with a usable fallback if canvas fails.

#### Scenario: History on a focused repeat
- **WHEN** a wrapped, zoomed map has one repeated leg selected and its row focused during Back and Forward between languages
- **THEN** the same occurrence remains focused and visible without Tab, refetch or camera movement, and labels and announcements use the active language
- **AND** focus on the language button or a native link also survives translation

#### Scenario: Narrow list and recovery
- **WHEN** a 320-pixel viewport shows long names, two airports serving one city, missing translations or a group containing estimates
- **THEN** the two roles and codes remain legible, the verified place or region fallback is clear and dismissal restores visible focus to the trigger or a surviving logical control
- **AND** filtering to zero, resetting, map failure and invalid-load retry preserve the established distinct localized states

### Requirement: Independent endpoint locality labels

Each endpoint SHALL retain its own role, IATA code and place in travel order, even for the same city. Equal text and country MUST NOT imply locality identity. Resolve a verified served city or locality for each code, using a reliable translation when available, otherwise the original locality. A region SHALL appear only when the source genuinely lacks a locality.

#### Scenario: CR-04 F04 P1 homonyms and shared cities
- **WHEN** synthetic PDX → PWM and LGW → LHR flights and both reverses are selected in English and Simplified Chinese
- **THEN** each list row, detail, accessible name and selection announcement gives both role/code/place combinations in the correct order
- **AND** both Portland endpoints remain separate without claiming a shared city, and both London endpoints are explicitly labeled even though they serve one city

#### Scenario: CR-04 F05 P2 locality precision
- **WHEN** synthetic MLA → GUM and GUM → MLA are viewed in either locale
- **THEN** the two roles identify Valletta and Hagåtña in the corresponding order, using reliable local translations or these originals, never a country or territory substitute
- **AND** a separate airport lacking municipality data exercises the region fallback, while an untranslated known municipality keeps its original spelling

### Requirement: D11 stable carrier colours and redundant cues

The map SHALL assign the D11 design palette by canonical code, including a neutral unspecified carrier and deterministic fallback. The viewer MUST preserve ordered textual endpoints, carrier names and selectable geometry independently of hue. A selected leg SHALL retain its hue, gain an ivory outline and stronger weight above muted context. The complete arrow casing MUST obey the existing four-pixel clearance.

#### Scenario: Stable colours in both projections
- **WHEN** synthetic dense mixed, single-carrier and reciprocal NZ flights are filtered, reordered, translated, revisited through history, wrapped, zoomed or rotated
- **THEN** each matching code keeps its base colour, including on both seam fragments, with no paint or hits on the hidden hemisphere
- **AND** selection highlights one occurrence with its own colour, without changing totals, list and chooser access, clipping, or group-only mileage

#### Scenario: Readable external key
- **WHEN** English and Chinese users inspect a 320-pixel or desktop view at 1× or 2×
- **THEN** the key outside the map explains direction and the selected outline and lists matching carrier codes and names by keyboard disclosure for multiple carriers or inline for one
- **AND** decorative samples do not add spoken content, the key stays within the viewport width, and no stale key remains on empty or failed maps
- **AND** rendered line or edge contrast reaches 3:1 and small text reaches 4.5:1, with direction and selection distinguishable in grayscale and simulated colour vision deficiencies
