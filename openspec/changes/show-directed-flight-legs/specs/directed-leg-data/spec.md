# Directed leg data

## Purpose

Preserve every confirmed occurrence through directed group counts while keeping individual measurements and the travel diary local.

## ADDED Requirements

### Requirement: Eligibility and duplicate review precede projection

Direct v1 CSV and locally reviewed v1 mappings SHALL use identical strict validation, carrier and airport resolution, original status accounting and duplicate checks before discarding private fields. Only confirmed flown legs qualify. The existing fresh, per-import all-flown confirmation applies solely to a verified status-free source.

#### Scenario: Status-free source
- **WHEN** a source is verified to contain no status information
- **THEN** only fresh, explicit confirmation covering this import permits processing

### Requirement: CR-SPEC-01 F01 isolated carrier authority

Ordinary builds SHALL accept only the pinned carrier catalog and the existing genuinely absent carrier case. A mapping may resolve a reviewed alias to a pinned identity, never add an identity or override its label. D3 SHALL authorize only the exact locally approved canonical identity and display label together for the intended isolated owner build. The approval MUST NOT grant ordinary or cross-build acceptance.

#### Scenario: Ordinary catalog stays closed
- **WHEN** equivalent direct and mapped synthetic inputs supply a carrier outside the pinned catalog with no valid mapping to a pinned identity
- **THEN** both ordinary builds fail, even if the pair was approved for an isolated owner build
- **AND** a supplied unknown carrier never falls into the missing-carrier bucket

#### Scenario: Exact local authorization
- **WHEN** equivalent direct and mapped synthetic inputs resolve to the approved identity and label in the intended owner build
- **THEN** both produce identical v2 data and six byte-identical assets under the same build conditions
- **AND** only eligible canonical entries appear, with no raw alias, unused catalog entry, approval evidence or private metadata in any asset

#### Scenario: Changed or out-of-scope entry
- **WHEN** the identity or label changes independently, the resolution is ambiguous, approval is absent or the authorization is replayed in another build
- **THEN** direct and mapped attempts fail closed before release, even if the candidate text is otherwise safe

### Requirement: Inclusive eligibility date

The one UTC calendar day captured at build start MUST bound departure and any known arrival inclusively, with missing arrival using departure and no waiting period. The year SHALL be the local departure year.

#### Scenario: Calendar and status exclusions
- **WHEN** a build crosses UTC midnight with a confirmed departure today lacking arrival, a future departure, a future arrival and cancelled, unknown or booked travel
- **THEN** only today's confirmed departure qualifies, consistently across host time zones
- **AND** invalid dates, unresolved status, dropped status fields and unapproved aliases still block generation

### Requirement: Distinct flights survive private review

The generator SHALL distinguish legitimate repetitions using private evidence before projecting safe public fields.

#### Scenario: Legitimate repeats
- **WHEN** three confirmed legs on distinct days share a year, airline and ordered endpoints and two confirmed legs reverse their endpoints
- **THEN** both import paths produce two groups with counts three outbound and two reciprocal, yielding five selectable occurrences
- **AND** distinct same-day flights established by the existing private flight-number or time rules also remain separate

#### Scenario: Genuine duplicates and conflicts
- **WHEN** two original rows are indistinguishable, complementary for the same flight, or have conflicting evidence
- **THEN** unresolved records stop generation before release without a silent merge or an extra occurrence
- **AND** a locally reviewed exact repeat retained once or an explicitly approved compatible consolidation contributes one leg, with no global deduplication rule inferred

### Requirement: CR-SPEC-01 F02 evidence-bound repeat decisions

Only the local review workflow MAY apply a D4 decision to its exact matching private evidence, including multiplicity, original statuses and departure days. Direct and mapped processing SHALL give the same result under every row permutation. Changed evidence MUST trigger fresh classification before eligibility filtering. Private days, record identifiers and approval material MUST stay outside v2 and all served files.

#### Scenario: Exact and compatible approvals
- **WHEN** synthetic fixtures contain an approved exact pair and a separately approved compatible pair for two confirmed flights, with matching evidence in either input order
- **THEN** retain one exact copy and fill only nonconflicting blanks in the compatible pair, producing two eligible legs in total
- **AND** without the corresponding decision either unresolved pair blocks both input paths

#### Scenario: A different day establishes another flight
- **WHEN** one member of either approved pair moves to a different valid departure day in the same year and both are independently confirmed and eligible
- **THEN** the old decision no longer applies and both flights contribute independently, raising the count to two when their group keys match
- **AND** no field is copied between the two distinct flights

#### Scenario: Stale evidence cannot resolve ambiguity
- **WHEN** a previously reviewed pair gains an ambiguous extra copy, conflicting nonblank evidence or a contradictory status such as flown versus cancelled for the same flight
- **THEN** the previous decision is invalid and both input paths block release in every source order, even if eligibility would later exclude a member

### Requirement: Closed versioned directed groups

The static `routes.json` SHALL contain exactly numeric `version` 2, `groups`, `airports` and `carriers`. Each group SHALL contain exactly local departure `year` (integer 1000–9999), approved `airline` or the existing missing-carrier code, distinct ordered IATA `from` and `to`, integer `count` from 1 to 512, canonical decimal string `km` and Boolean `anyEstimated`. The key (year, airline, from, to) MUST be unique.

#### Scenario: Version boundary
- **WHEN** a legacy unordered payload, the withdrawn per-leg v2 shape, unsupported version, duplicate key, unsorted group, invalid field, unsafe count or sum, invalid code or mismatched reference reaches verification or loading
- **THEN** verification and preview refuse invalid output and the viewer withholds the list, map and totals with localized recovery guidance
- **AND** a valid v2 empty group array with empty catalogs yields the distinct empty state

#### Scenario: Reference closure
- **WHEN** a flight is excluded and no eligible leg uses its destination
- **THEN** its destination reference and associated place entry are absent from the payload and bundle
- **AND** reference sets exactly match eligible codes and approved catalogs

### Requirement: CR-SPEC-03 F04 and DR-SPEC-03 F01 bounded release

The producer, verifier, preview and browser SHALL enforce 1–512 occurrences per directed group and at most 4,096 across the complete unfiltered release. Validate all counts, amounts, running sums and references before allocating occurrence-dependent storage, controls, geometry or hit targets. Any violation MUST reject the entire release. Filtering, pagination or merging MUST NOT bypass a limit.

#### Scenario: Adjacent supported sizes
- **WHEN** direct and mapped sources produce one group of 511 or 512 flights, or many distinct groups totaling 4,095 or 4,096 flights
- **THEN** all stages accept otherwise valid data with exactly that multiplicity, including 4,096 singleton groups and eight groups of 512
- **AND** the existing empty release with no groups remains valid

#### Scenario: Excessive group or aggregate
- **WHEN** one group contains 513 flights, or a final valid singleton raises the cumulative count from 4,096 to 4,097
- **THEN** direct and mapped builds refuse to issue a verified tree, verification and preview reject equivalent synthetic payloads, and the browser creates no occurrence controls, paths, hit targets or partial results
- **AND** the same refusal applies to zero, negative, fractional, nonnumeric or unsafe group counts and a single malicious count of 9,007,199,254,740,991

#### Scenario: Recovery without truncation
- **WHEN** a limit is exceeded
- **THEN** a safe localized message identifies the applicable limit and advises reviewing the source locally and rebuilding a smaller complete collection
- **AND** no source details, prefix of the list, fabricated zero totals, stale generation or silent truncation appear, and retry accepts only a valid replacement

### Requirement: DR-SPEC-01 F01 revised by D9 — group-only distance

Direct and mapped builds SHALL sum converted positive distances and required great-circle estimates for eligible members before rounding each group once to the nearest hundredth of a kilometre, half up. Publish only the count, resulting sum and whether any member required estimation alongside the key. Individual measurements, flags, estimate counts, averages, allocations and member arrays MUST NOT be released.

#### Scenario: Round after summation
- **WHEN** two distinct flights in one group supply 10.004 and 10.001 km
- **THEN** publish count 2, `km` equal to `"20.01"` and a false qualifier, with no intermediate rounding
- **AND** equivalent direct kilometres and mapped miles yield identical output, including 3,906.25 miles equal to 6,286.50 km

#### Scenario: Estimation and scope
- **WHEN** one member lacks a distance or has a nonpositive value
- **THEN** its private contribution uses the spherical estimate and the group qualifier is true, regardless of the number of estimated members
- **AND** a fully supplied reciprocal group or another year or carrier remains independent, and a positive contribution below 0.01 km never triggers estimation

### Requirement: CR-SPEC-03 F03 and DR-SPEC-03 F02 exact group amounts

Each group SHALL encode `km` as an ASCII string with an unsigned integer part, a dot and exactly two fractional digits. Only zero may start with zero. The range is `"0.00"` through `"90071992547409.91"` inclusive. The maximum applies to each rounded group and their cumulative sum. All stages MUST preserve exact hundredths from group rounding through display, including filtered totals, without conversion through binary floating-point kilometres.

#### Scenario: Adjacent upper boundaries
- **WHEN** separate synthetic direct and mapped builds supply exact decimal kilometres 90071992547409.90 and 90071992547409.91 for one group
- **THEN** each amount survives as its distinct two-decimal string through generation, verification, preview and browser rendering
- **AND** 90071992547409.92 or a private sum of 90071992547409.915 that rounds to it fails generation and an over-limit payload is rejected downstream

#### Scenario: Individually valid groups overflow together
- **WHEN** two distinct groups publish `"90071992547409.90"` and `"0.01"`
- **THEN** the collection qualifies at the exact maximum
- **WHEN** the second amount becomes `"0.02"`
- **THEN** both import paths, verification, preview and browser refuse the entire collection before expansion, even when a filter would exclude the second group

#### Scenario: Private precision versus wire precision
- **WHEN** the direct or mapped private input supplies positive distances finer than a hundredth
- **THEN** conversion and summation retain that precision until one group-level half-up rounding
- **WHEN** public `km` is a JSON number, null, a signed, padded, exponent or whitespace form, or a string such as `"1"`, `"1.0"`, `"01.00"`, `"1.000"`, `"1.005"`, `"NaN"` or `"Infinity"`
- **THEN** the shared output validator, verifier, preview and viewer reject the payload without coercion, clipping or a second rounding

### Requirement: No chronology or private identity

Groups SHALL be sorted by ascending numeric year then ASCII airline, origin and destination. The release MUST NOT encode finer dates, times, flight numbers, raw identifiers, aliases, private hashes, input order, individual distances, individual estimate flags or derived chronology. Display ranks, lanes, arrows and hit order SHALL depend only on canonical group keys and counts, public geography and view state, independent of distance and estimation.

#### Scenario: Estimate count stays private
- **WHEN** both import paths compare [missing, E, 40] with [40, missing, missing] for three distinct flights in one group, where E is the synthetic endpoint estimate supplied at its calculation precision
- **THEN** one versus two estimated members yield the same count 3, rounded sum of twice E plus 40 km and true qualifier, with byte-identical assets and identical geometry

#### Scenario: Equivalent inputs
- **WHEN** rows are permuted or private dates within a year and private discriminators change without altering validity, eligibility or public summaries
- **THEN** all six public files and their inventory digest match byte for byte under the same toolchain, mount and reference snapshots
- **AND** equal viewport, filters and camera give identical display order, occurrence labels and geometry

#### Scenario: Member distances and flags are unobservable
- **WHEN** direct and mapped synthetic variants redistribute supplied distances of 10 and 30 km to 15 and 25 km within one group
- **AND** in a separate mixed group the private values change from [missing, 10, 30] to [15, 25, missing] on the same directed endpoints
- **THEN** each variant pair preserves its key, count, rounded total and any-estimate qualifier and yields identical assets, digest, visible and accessible content, copy labels, geometry and picks for the same interactions
- **AND** no copy can be linked to a source member by an identifier, selection, styling, tooltip, chooser option or announcement

### Requirement: Local review and disclosure

The six-file allowlist, guarded Git workflow, integrity and revocation checks, loopback restriction, CSP and sanitized profiler boundary SHALL remain in force. Both guides and the bilingual viewer MUST explain group-only mileage, singleton disclosure and recent-trip inference from direction, frequency, filters and release comparisons. The repository Skill SHALL preserve local review and equivalent v2 output without receiving private rows, mappings or diagnostics.

#### Scenario: Bilingual disclosure
- **WHEN** the owner reads either guide or a visitor views either language
- **THEN** the text explains that one-flight groups reveal that flight's rounded distance and estimation status, and differencing releases can isolate recent travel or a contribution
- **AND** the text explains why adding rounded group sums may differ from rounding the original overall sum

#### Scenario: Independent release review
- **WHEN** an owner rebuilds or compares versions
- **THEN** the guides require fresh review of the exact verified inventory before any sharing and explain that year-only dates cannot ensure anonymity
- **AND** excluded-only endpoints, carriers, labels and private canaries are absent from assets, diagnostics, staged files and responses
