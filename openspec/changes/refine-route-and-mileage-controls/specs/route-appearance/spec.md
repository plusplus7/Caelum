# Route appearance

## Purpose

Make dense routes easier to read while retaining direction, selection and identical hit targets.

## ADDED Requirements

### Requirement: Shared width and dark casing

Both projections SHALL share a labeled native range from 1 through 4 CSS px in 0.25 increments, initially 1.5, and a separate labeled native dark casing checkbox initially checked. Selected cores SHALL add 1 CSS px and retain carrier hue and an ivory halo.

#### Scenario: Adjust independently
- **WHEN** English and Simplified Chinese users operate the controls at 320 CSS px and desktop by arrows, Home/End, Space, keyboard reset, touch and pointer
- **THEN** show and speak the numeric width with units and checkbox state, update the external key and paint together, and preserve visible focus, camera, zoom, filters, selection, pages and totals
- **AND** disabling casing removes all dark path and arrow outlines including selected ones. Width reset remains focusable and restores only 1.5 even on repeated activation
- **AND** settings survive locale, history, projection and filter changes until reload or explicit adjustment. Controls wrap without clipping or horizontal overflow
- **WHEN** a late redraw fails with focus on any appearance control
- **THEN** recover visible focus to Year before hiding unavailable controls, announce localized map failure and preserve unaffected focus and ticket access

#### Scenario: Paint and hit invariants
- **WHEN** testing all 13 widths and both casing states at fixed cameras on flat and globe views with repeated and reciprocal legs, seam fragments and limb clipping
- **THEN** retain identical ordered 16 CSS px stroke and glyph picks, chooser ambiguity, lanes, cuts and selection with no bridge, hidden or off-frame targets
- **AND** draw forward tangent arrows only on continuous visible runs of at least 24 CSS px with at least 4 CSS px around the entire painted glyph clear of cuts, limb, frame, markers, labels and controls. Omit unsafe arrows without losing leg access
- **AND** at 1× and 2× verify rendered line or edge contrast of at least 3:1 and small text 4.5:1, with direction and selection distinguishable in grayscale and simulated color vision deficiencies

#### Scenario: Dense redraw
- **WHEN** each projection warms with 512 copies and separately eight groups of 512, then cycles 1 → 1.5 → 4 → 1.5 ten times with casing changes and a rapid burst ending at 4 with casing off
- **THEN** reuse clipped geometry, glyphs and picks without retained per-input copies, settle on the last request and preserve focus, totals, ordered hits and keyboard access to the last candidate
- **AND** invalidate affected geometry when viewport, camera, projection, selection or routes change

#### Scenario: CAELUM-275-SPEC-F03 mixed globe comparison
- **WHEN** running the reviewed baseline and candidate on the same machine, browser version, 1360 × 900 viewport, camera and warmed fixture at DPR 1 and 2
- **THEN** include 4,095 interior reciprocal HND–SIN flights plus one limb-clipped HND–JFK flight alongside the existing flat and globe cases. Compare 40 settled changes, ten alternating native Home/End inputs spaced 100 ms after settling and five-input bursts, using baseline presets and candidate extremes with the default between them
- **AND** repeat candidate widths with casing on and off, spaced checkbox toggles and mixed five-input bursts ending at each extreme with opposite casing states. Identify candidate-only cases separately from like-for-like comparisons
- **AND** report input to frame after paint submission as a proxy, per-input timings, median, p95, maximum, burst settling, dropped and coalesced counts and baseline deltas. No spaced loss or stale final paint is allowed. Investigate regressions before acceptance
- **AND** inspect actual final core, casing, arrow and halo pixels, identical ordered 4,096 picks at the reference hit, focus, totals, selection and retained geometry. Separately select HND–JFK and rotate JFK behind the limb. At both extremes and casing states preserve visible selection and safe arrows with no hidden hits or route paint beyond the two-device-pixel antialiasing allowance
