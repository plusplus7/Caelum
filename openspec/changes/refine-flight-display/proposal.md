## Why

Dense routes need adjustable contrast, and repeated journeys need legible direction and distinct labels. A public occurrence is a display copy of a group, so it cannot tell the owner which flight number was recorded.

## What Changes

- D1 adds a localized three-stop line control shared by both projections.
- D2 presents each occurrence as an accessible ticket with country flags, airport codes, cities, direction and carrier cues. D5 compacts this ticket, retaining spoken roles and scrolling only overflowing carrier and year text beside a stationary optional number.
- D3 permits sourced numbers only in a separately authorized local owner session or a clearly synthetic demonstration. Ordinary releases and existing owner assets remain number-free.

## Capabilities

### New Capabilities

- `flight-display` adds route styling and occurrence presentation to the pending directed-leg viewer.
- `local-flight-numbers` defines an isolated, optional display channel outside the public data contract.

### Modified Capabilities

None in the archived inventory. These additions depend on the unarchived `show-directed-flight-legs` and `generate-private-flight-atlas` changes. Their public restrictions continue to apply.

## Impact

Future work touches atlas controls, map paint, row rendering, localization, reviewed import and local serving, synthetic tests and bilingual guides. No public schema migration, additional public file, network service or new dependency is proposed. This change requests review only and authorizes no implementation, owner operation or publication.
