# Design

## Context

At `811844c`, `bin/import.js` sorts endpoints and combines rows by year, carrier and pair. `atlas/schema.js` requires unique unordered groups. `atlas/main.js` merges these again into pairs, and `atlas/map.js` paints and picks a single stroke per key. Direction and multiplicity must survive the first transformation. No viewer-only change can recover them.

## Goals / Non-Goals

Deliver year-only directed group summaries and one selectable display copy per counted flight. Keep the two projections, bilingual entry, responsive layout and offline build. No dated itinerary, connecting-trip reconstruction, actual track claims, persistent tracking tokens or public raw source. No changes to the private owner records or active previews during review.

## Decisions

### Private review first, public ordering second

Use one local review and validation path for direct and mapped inputs. D6 retains one inclusive UTC build day, local departure year, status gates and no waiting period.

#### CR-SPEC-01 F01 — Carrier authority

Use the pinned catalog for every ordinary import. Keep D3 approvals in a separate owner-only workspace outside Git and the serving tree. Bind an isolated build to its intended local authorization and independently reviewed canonical identity/label pairs. Compare both values exactly against that authority before projection and at verification. A self-asserted payload, a safe-looking string, an alias mapping or an earlier release cannot authorize a pair. A missing or unusable source name permits only an unambiguous lookup in trusted local references, still subject to the same approval. Block mismatches, ambiguous aliases, shadowed pinned entries and replay. Only eligible canonical pairs reach the payload and bundle. Keep the same public catalog pin and verification rules for subsequent ordinary builds.

#### CR-SPEC-01 F02 — Repeat evidence

Compare each potential duplicate family with the reviewed private multiset, including full local departure day, ordered endpoints, original status evidence, carrier, flight discriminators, complementary values and multiplicities. Compare independent of row position and before excluding any member. Exact retention and compatible blank filling are separate local decisions. Recheck all nonblank values before any fill. No approval rides in a mapping or public key.

If the evidence changes, discard the stale decision and classify the current rows afresh. Distinct valid days yield independent flights with their own values. An unresolved family, changed multiplicity within a duplicate group or conflicting status blocks release pending local resolution. Revalidate each surviving leg before projection. The permutation invariant applies to the same private multiset. Moving a member to a new day can legitimately change the public multiplicity.

#### DR-SPEC-01 F01 — D9 private reduction

D9 replaces the D8 per-leg payload. Group only after the D3, D4 and D6 checks, by local departure year, approved carrier, origin and destination. Increment count once for each eligible flight, including independent same-day flights. Swap endpoints only to construct a common map frame, never for grouping.

#### CR-SPEC-03 F03 and DR-SPEC-03 F02 — Exact amounts

Read supplied decimals as integer coefficients and scales. Convert miles by the exact ratio 1609344/1000000. For missing or nonpositive distance keep the spherical model with radius 6371.0088 km. For equal directed endpoints compute the estimate once, use its shortest round-trip decimal representation and multiply by the private estimate count. Add contributions as exact decimals regardless of order. Round the nonnegative group sum once to integer hundredths using quotient and remainder, incrementing when twice the remainder reaches the divisor. Positive tiny values retain supplied provenance even when the sum rounds to zero.

Choose canonical decimal strings for `km` because parsing an unscaled JSON number can collapse adjacent hundredths before validation. Require a full ASCII match of `(0|[1-9][0-9]{0,13})[.][0-9]{2}` with no extra characters. Split digits and combine as integer hundredths using arbitrary-precision integers. Set M = 9,007,199,254,740,991 hundredths, the largest interoperable safe integer unit. Reject amounts above M and check each incoming amount against M minus the running sum before addition. Apply the same checks at generation, verification, preview and load, before any expansion.

Format wire and displayed values from the integer quotient and two-digit zero-padded remainder. Localize grouping and separators without converting the full amount to floating-point kilometres. Add each matching group once, regardless of count, page or selection. Keep qualifiers at group and filtered-total level only. The former numeric `km` payload is incompatible and requires a fresh build.

Emit only [v2 directed groups](specs/directed-leg-data/spec.md) in canonical key order and sorted eligible reference dictionaries. Only the final count, rounded sum and logical OR of the estimate indicators survive for each key. Keep all member measurements and flags, intermediate sums and estimate counts out of the bundle, release metadata, diagnostics and public ordering. Do not embed group measurements again in script data.

#### CR-SPEC-03 F04 and DR-SPEC-03 F01 — Bounded count expansion

Use a common ceiling of 512 flights per key and 4,096 per release. These are proposed support budgets for a personal atlas, independent of the source data. A single key can fill 16 pages of 32 copies. The full collection spans at most 128 such pages and 4,096 possible visible paths and distinct pick candidates per view. Pagination alone cannot bound the map's work when all flights overlap. Validate these budgets with the near-limit fixtures before treating them as supported.

Count only confirmed eligible flights after duplicate resolution. In both producers reject a key or total crossing its limit before issuing assets. At every public boundary reject more than 4,096 groups immediately. Scan the complete unfiltered payload, validating canonical keys, references, amounts and positive integer counts. Reject a count above 512 or above 4,096 minus the running count before adding. No count-sized arrays, expansion loops, partial UI, paths or candidates until the entire check succeeds. Preserve revocation on build failure. Use safe reason codes with English and Simplified Chinese guidance in local tools and accessible viewer errors. Keep profiler failures silent.

Use cumulative group counts to locate a logical page without materializing every row. A slot is the canonical group key and a rank from 1 through count, for example “Copy 2 of 3”. Assign ranks by arithmetic on the full group before filtering. Never associate them with input positions, dates, distances or flags. Keep slots in memory only. Treat equivalent copies as interchangeable across builds.

Give the list, summaries and candidate chooser independent 32-entry pages with named first, previous, next and last controls, a current range and announced page changes. Move focus to a visible control or first entry on the new page. Keep selection independent of paging and reveal its page on activation. Restore a surviving trigger's page and slot on dismissal. Retain page and focus through translation. Reset or clamp invalid pages on filtering, retaining a surviving selection. Paging never changes filter scope.

Draw all matching occurrences independently of the mounted page. Generate lanes from bounded ranks, share base samples by endpoint pair and retain only the current camera's clipped geometry and candidate set. Bound sampling work per path with a finite subdivision budget and avoid pairwise lane comparisons. Invalidate previous buffers on redraw and deduplicate candidate slots before paging. Measure peak mounted controls, retained geometry and interaction latency on the maximum fixtures. If performance falls short, revisit the design before release, never omit copies or reduce the set silently.

### One active leg across surfaces

Intersect filters on groups, then expose the matching slots. Keep the selected slot, focused control and trigger independent of the map family. The leg detail and its accessible name identify only the public roles, places, codes, year, carrier and copy marker. Render a separately headed group summary collection with one entry per matching key, including count, total distance and group estimate status. Never divide by count, repeat group mileage on each row, or attach that collection to a selected control's accessible name or description. Announce filtered totals separately from selection feedback.

Sum group counts for flights and integer hundredths once per group for distance. Combine group qualifiers with logical OR. Count distinct ordered routes and use set unions for airports, regions and continents. Preserve selection while present, otherwise clear and announce once with current totals. Retain debounced loss handling. Reuse surviving buttons by slot on translation and keep the focused item visible after native history scroll restoration.

For D5, resolve each endpoint independently. Replace the equal-label collapse in `placePair` with two explicit roles. Keep both place/code labels even for London. Without reliable city identifiers, equal spelling gives no identity guarantee. For CR-04 F05, audit the complete public catalog for translations substituting broader areas, starting with MLA and GUM. Remove uncertain overrides in favor of source text. Verify public provenance and licensing, update the digest in `bin/release.js` and document the transformation in `NOTICES.md`. No lookup from personal data.

### Direction and path separation

Use a canonical unordered endpoint frame only to construct parallel paths. Start with a sampled spherical great circle in a fixed code order. Assign distinct lateral offsets by public slot within the full family before filtering. With reciprocal travel reserve opposite sides, with one direction center the set. Taper offsets to zero at the airport endpoints. Reverse traversal for reciprocal flights while keeping the common normal fixed so they cannot fall onto the outbound side. Use a deterministic fallback plane for degenerate geometry. Treat coincident projected endpoints as an explicit crowded pick, never draw an invented long track.

#### DR-SPEC-01 F03 — Visible runs

Resample and clip in travel order after every zoom, rotation, wrap or resize. Preserve separate polylines at seams, the globe limb and viewport cuts. Paint and hit-test the same visible geometry. Measure each continuous run in CSS pixels independent of device scale. Search for arrow centers with 12 pixels of arc length available in each direction on that run. Reject a position if the painted glyph including its stroke comes within 4 pixels of a cut, horizon, frame, endpoint, label or overlay. Use the forward screen tangent on that run, never a chord across fragments.

Place the selected arrow first on an eligible section. Use weight and contrast to emphasize that leg, mute context and suppress colliding secondary arrows. When no safe section exists, keep the visible path and give direction in words in the chooser, list and detail. Discard hidden geometry and its hits. Recompute on overlay or language layout changes.

#### DR-SPEC-01 F02 — Candidate selection

Collect all visible hits within tolerance, deduplicate seam fragments by occurrence slot and order by canonical display order. A unique hit selects directly. Multiple slots open a named localized chooser with a paged, single-column set of native buttons and a named close action. Focus the first button without committing. Give every button readable From and To labels and year and carrier, with a copy marker for every repeat in a group and no distance or estimate cue. Support Tab and Shift+Tab, Enter, Space, touch and pointer activation. Save the trigger separately from the selected leg.

On activation commit one slot, close and focus the detail dismissal control. On Escape or cancellation restore the trigger if available, otherwise a visible surviving filter. On filter or projection change close stale options before painting the new set and retain focus on the initiating control. If focus was inside the chooser, return it to a surviving control. No stale slot may activate after redraw. The full list remains usable when a leg is occluded.

## Risks / Trade-offs

- A singleton exposes its rounded distance and estimate status. Differences between releases can reveal recent travel or isolate one contribution. Direction and frequency increase this risk. D9 grants no permission to publish. Show the disclosure in both languages and repeat local review for each verified build.
- Repeated paths increase drawing and hit-test cost. Measure dense synthetic families at phone and desktop widths, invalidate geometry on view changes and bound offset spread. Keep a usable list on canvas failure.
- A closed contract deliberately rejects older releases. Retain the same six filenames and CSP, verify the schema version in build, verify, preview and viewer, and deploy a matched tree only. Reject legacy unordered groups, the withdrawn D8 per-leg shape and numeric D9 amounts, even if tagged v2. Only validated directed counts may expand.

## Migration Plan

1. Obtain incremental design and architecture review of D9 before implementation. The SPEC-02 approvals at `93ca108` covered the superseded D8 contract. Keep existing isolated previews on their original generations.
2. Rebuild from reviewed v1 sources in a separate workspace. Require exact v2 schema and inventory checks for both mounts. Roll back only with a matched previously verified toolchain and tree after revalidation. Preserve revocation on failed replacement.
3. Reconcile the unarchived predecessor before syncing or archiving either plan. Keep its source, review, storage, privacy and interaction requirements unless explicitly superseded below.

| Predecessor dependency | D7 replacement and invalidated evidence |
| --- | --- |
| Private flight build, Restricted public data | Preserve group counts and aggregate rounding, change the key to directed endpoints and prohibit per-leg measures. Re-run tasks 2.5 and 3.1–3.3, including inventory hashes. |
| Local flight import, Equivalent input | Compare direct and mapped v2 directed group assets. Re-run 5.2–5.3 and both guide walkthroughs. |
| Aggregate atlas, Linked projections, Consistent pair selection, Synchronized filtering | Replace pair keys, undirected summaries, offsets prohibition, hit ordering and old fixture arithmetic. Re-run 4.1–4.4 including wrap, accessibility and error paths. |
| Aggregate atlas, Route endpoint places and Bilingual aggregate viewer | Supersede shared-place collapse, qualify both roles, retain exact locale and focus behavior. Re-run 7.1–7.2 with CR-04 fixtures. |
| Integration, 6.1–6.2 | Replace stale synthetic inventory, counts, screenshots, speech digest and expected phrases. Previous approvals cover their original revision only. |

## D11 · Carrier colours and selection

Use only the public carrier code to choose a colour. Reserve NZ #FFCA69, NH #76CBFF, SQ #FF9D86, CX #F3A7D3, QF #83E5C4, BA #C9B4FF, UA #DCEB82 and unspecified #D2DDE5. Select other hues by a fixed hash of the canonical code into a finite palette. Collisions are possible, so always keep carrier names and textual direction. No source-order, date, count, approval, mileage or estimate input enters the palette.

Preserve the teal basemap. Trace each existing clipped path with dark ink #0A2530 under a 1.6–2 CSS pixel carrier line. Mute other colours during selection. Draw the selected occurrence last with an ink edge, ivory #FFFDF0 outline and a three-pixel core of its original hue. Apply the same layers to the tangent arrow. Reserve clearance for all strokes including rounded joins. Keep pointer hit tolerance and the chooser independent of paint layers.

Place a compact bilingual key outside the plotting area. Show direction and the selection outline together. Give one filtered carrier inline or use a keyboard-operable disclosure of the matching codes and names. Keep swatches decorative. Hide the key when there are no matching flights or the map fails. Preserve the canvas dimensions, focus and locale history. Reuse the v2 payload and six assets.
