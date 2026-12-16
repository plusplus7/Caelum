# Proposal

## Why

A return flight shares a line and summary with the outbound trip. Several flights on different days can appear as a single entry. D7 asks to see and select every eligible leg and understand which way it went while keeping dates private.

## What Changes

- **BREAKING** Replace the unversioned unordered groups in `routes.json` with closed v2 directed groups. Keep v1 private CSV and mapping interfaces. D9 supersedes D8. Publish one count, total kilometres and any-estimate flag per local departure year, approved carrier, origin and destination.
- Validate the entire release before expansion. Support up to 512 eligible flights per group and 4,096 across all groups. Refuse excess data in English and Simplified Chinese without a partial preview.
- Resolve counts lazily for one logical row and independently selectable path per eligible flight. Preserve localized endpoint roles, place names and codes, separated curves, arrows, overlap choices and single-occurrence emphasis. No display copy carries distance, estimate status or an inferred average.
- Keep group mileage separate from individual selection. Count filtered flights and distinct directed routes separately. Carry group kilometres as canonical two-decimal strings and add each matching amount once in exact integer hundredths. Warn about inference from singletons, direction, repeated travel and comparisons between releases.
- Keep local review, eligibility, verification and serving controls. No finer dates, source identifiers, chronology, external enrichment or publication.

## Capabilities

### New Capabilities

- `directed-leg-data` covers private validation, deterministic public projection, compatible input and safe version transitions.
- `directed-leg-viewer` covers synchronized leg exploration, metrics, direction, accessible selection and map interactions.

### Modified Capabilities

There are no archived canonical specs. These additions supersede the conflicting parts of the in-flight [generate-private-flight-atlas](../generate-private-flight-atlas/proposal.md) plan at `811844c7fe099e14fc23619cd578044f642e9c32`. The design identifies the affected requirements and prior evidence. Reconcile both plans before archival. The separate legacy viewer stays out of scope.

## Impact

The two reviews of `93ca108` covered D8. Recheck the D9 schema, privacy boundary, geometry inputs, labels, totals and test evidence before implementation. The generator, shared validator, verified preview, bundler, two projections, accessible list, translations, guides, repository import Skill and synthetic test harnesses depend on the old groups. Rebuild from reviewed local input. Existing aggregates have lost direction and cannot supply it reliably. Keep current previews isolated and intact. This proposal authorizes no runtime change, private rebuild or deployment.
