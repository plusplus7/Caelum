# Proposal

## Why

Dense paths obscure geography and the full-width mileage grid makes frequent trips hard to compare. The owner also wants to reopen personal flight numbers offline without a code or deadline.

## What Changes

- D1 follows owner decision e2877, superseding the proposed dedicated window. Add an explicitly approved personal HTML export with embedded designators, Chinese by default. Anyone with a copy can read it indefinitely. This is a narrow exception to number-free persistence.
- D2 replaces three width presets with a 1–4 CSS px range and independent dark outline control for paths and arrows.
- D3 replaces the grid with a collapsed, sortable summary of matching groups.

## Capabilities

### New Capabilities

- `private-offline-export` governs the one-file exception and independent approval.
- `route-appearance` governs shared width and outline controls.
- `grouped-mileage` governs compact summary ordering and disclosure.

### Modified Capabilities

None in the archived inventory. Reconcile pending changes as described in design before archiving.

## Impact

CAELUM-275 targets the atlas UI, localization, synthetic tests and bilingual guides. Only D1 needs a separate export path and review boundary. Ordinary six-file v2 releases, legacy owner and demo sessions, their access rules and public data remain unchanged. D2 and D3 can ship independently. Planning authorizes no implementation, private input access, grant, export or publication.
