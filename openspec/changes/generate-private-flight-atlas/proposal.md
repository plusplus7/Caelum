## Why

The current viewer fetches individual journeys from public CSV files. A person sharing a static map can inadvertently share their travel history, including records the map hides.

## What Changes

- **BREAKING** Replace browser CSV loading and individual flight details with a local UTF-8 v1 build and an aggregate-only static atlas.
- Require confirmed travel with no future departure or known future arrival. Publish year, airline, unordered airport pair, count and distance even for singletons. Explain what a reader can still infer.
- Keep both map projections, coordinated filters and totals. Add accessible route summaries and geographic coverage.
- Supply an optional repository Skill for local conversion, an MIT code license, redistributable reference data, synthetic examples and English and Chinese instructions.

## Capabilities

### New Capabilities

- `private-flight-build` defines input validation, eligibility, aggregation, safe output and distribution.
- `aggregate-atlas` defines the public map, shared state and statistics.
- `local-flight-import` defines the privacy boundary for assisted conversion and preview.

### Modified Capabilities

None. There are no canonical specs. The unarchived `add-flight-atlas` proposal describes the private viewer and must stay separate from the public contract.

## Impact

Changes will affect npm scripts, Vite asset handling, the parser, map, controls, documentation and Git exclusions. Legacy files need isolation before any server starts. No hosting, deployment, remote processing or changes to an external site are included.
