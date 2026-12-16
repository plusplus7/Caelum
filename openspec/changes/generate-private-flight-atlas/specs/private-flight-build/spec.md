# Private flight build

## Purpose

Let an owner generate a static atlas locally without distributing individual travel records.

## ADDED Requirements

### Requirement: Strict v1 input

UTF-8 v1 CSV SHALL require one leg per row with departure_date, departure_airport, arrival_airport and status. Only the verified absence exception below permits omitting status. Optional columns SHALL be departure_time, arrival_date, arrival_time, airline, flight_number and distance_km. Dates and times SHALL be valid locally and airport codes unambiguous. Malformed fields, invalid encoding, duplicate or unexpected headers and unresolved conflicts MUST stop generation.

#### Scenario: Minimal input
- **WHEN** a valid eligible leg supplies only required columns
- **THEN** the leg contributes once under its departure year and the unspecified airline bucket

#### Scenario: Invalid file
- **WHEN** a file contains a broken quote, wrong field count, impossible date, unknown airport, ambiguous carrier or nonnumeric supplied distance
- **THEN** the command exits unsuccessfully without producing a distributable result or echoing the input

### Requirement: Confirmed travel only

Only explicit flown status SHALL qualify. Known non-flown statuses including booked, cancelled and unknown SHALL be excluded. Only verified absence of status in the original source MAY permit explicit local all-flown attestation for that import. Dropping a source status field MUST block attestation and output. Blank cells, unrecognized mappings and ambiguous duplicates or conflicting evidence MUST pause generation for local resolution.

#### Scenario: Missing column
- **WHEN** status is absent and the owner has not attested
- **THEN** no output is generated until the owner supplies status or explicitly confirms every row was flown

#### Scenario: Existing status column
- **WHEN** an owner attempts to override a present status column with all-flown attestation
- **THEN** the override is refused even if only one cell is blank or unknown

#### Scenario: Repeated legs
- **WHEN** two distinct confirmed legs share an airport pair, year and airline
- **THEN** each contributes once, while an indistinguishable duplicate or conflicting status for the same leg blocks generation

### Requirement: Calendar release boundary

The generator SHALL capture one UTC calendar date at build start for every row, independent of host time zone. It SHALL include confirmed legs as soon as both departure and any known arrival are on or before that UTC day. When arrival_date is missing it SHALL use departure_date with no extra waiting period. The year SHALL always come from local departure_date.

#### Scenario: UTC midnight across hosts
- **WHEN** hosts in UTC−08 and UTC+09 build the same confirmed synthetic arrival of 2026-01-01 at 2025-12-31T23:59:59Z and again at 2026-01-01T00:00:00Z
- **THEN** both hosts withhold it in the first build even for rows processed after midnight and include it in the second

#### Scenario: Explicit arrival
- **WHEN** a confirmed flight spans New Year and the build date equals its arrival date
- **THEN** the leg qualifies under the prior departure year

#### Scenario: Missing arrival
- **WHEN** arrival_date is absent
- **THEN** the first eligible build date is the confirmed departure date, including across leap days and year boundaries

#### Scenario: Excluded records
- **WHEN** all input legs are future or explicitly excluded
- **THEN** a valid empty atlas reveals no input-derived facets, endpoints or exclusion details

### Requirement: Catalog-only carriers

Every supplied carrier MUST resolve to a verified catalog entry before release. A noncatalog value MUST stop generation until explicitly mapped locally. Only canonical identities and labels MAY appear in records, facets or references, except for one shared unspecified bucket reserved for missing carriers.

#### Scenario: Unique noncatalog text
- **WHEN** a synthetic airline has a unique but unlisted label
- **THEN** the build fails without echoing it and after local mapping only its canonical carrier appears across the released tree, facets and references

#### Scenario: Absent carrier
- **WHEN** multiple eligible rows omit the airline
- **THEN** they share one unspecified airline option and no supplied unrecognized value can enter that bucket

### Requirement: Restricted public data

Travel data SHALL contain only local departure year, airline, undirected airport pair, leg count and qualified kilometres per group, including singletons. Dates, times, direction, flight numbers, raw rows, source names and private metadata MUST stay private. The build SHALL use positive finite supplied kilometres and substitute a marked great-circle estimate for missing or nonpositive distances.

#### Scenario: Mixed distances and reverse legs
- **WHEN** two eligible legs reverse endpoints within one year and airline, one with known positive kilometres and one without
- **THEN** one undirected group reports count two and the supplied plus estimated distance marked as including an estimate

#### Scenario: Singleton and excluded data
- **WHEN** one eligible leg is accompanied by a withheld leg with a different airline and endpoint
- **THEN** only the eligible singleton and its public reference data appear, with no trace of the withheld airline or endpoint

### Requirement: Safe local build and serving

The command `npm run build -- --input flights.csv [--base /flights/]` SHALL build self-contained dist assets for the root or a validated local mount path without uploads. Only verified public assets MAY be served or reported as ready. Failures MUST exit nonzero and prevent stale or partial preview. Existing originals MUST be preserved. Development and preview SHALL bind only to loopback and deny access to private files.

#### Scenario: Legacy output
- **WHEN** existing output contains old CSVs and the source public directory still contains originals
- **THEN** the generator preserves originals, isolates old output before replacement and never copies or serves those CSVs

#### Scenario: Invalid or tampered output
- **WHEN** validation fails, the base escapes the mount, an unsafe link exists or a verified tree gains an unexpected file
- **THEN** the affected operation refuses success and preview cannot serve the unsafe tree

#### Scenario: Same-size mutation
- **WHEN** a verified file is replaced at the same path with different bytes of identical length after preview starts
- **THEN** a fresh preview refuses the tree and subsequent requests to the running preview withhold the changed bytes

#### Scenario: Failed rebuild
- **WHEN** a rebuild fails validation while an earlier preview is running
- **THEN** both running and newly started previews refuse the previous generation until a successful verified build

#### Scenario: Canary containment
- **WHEN** unique synthetic markers occur in private fields, paths, rejected rows and legacy assets
- **THEN** no marker appears in diagnostics, Git staging or history from the workflow, served responses, bundles, maps, filenames or metadata

### Requirement: Reusable distribution

The project SHALL supply MIT-licensed code, synthetic examples, English and Chinese guides and documented redistributable reference data including airport coordinates, country/region and seven-continent assignments. Guides MUST explain input, exclusions, estimates, safe output inspection and singleton and cross-release inference.

#### Scenario: Clean local example
- **WHEN** a new owner follows either guide with the supplied synthetic example
- **THEN** they can build and preview without private assets and locate the source, version, redistribution terms and required notices for bundled data

### Requirement: Local review before sharing

Both English and Chinese guides SHALL instruct the owner to review the exact verified output locally before sharing. They MUST explain singleton counts and kilometres, inference by comparing filters or releases, and the risk of revealing recent travel even with year-only grouping.

#### Scenario: Output changes after review
- **WHEN** the owner follows either guide and a rebuild or modification occurs after review
- **THEN** the guide directs them to verify the new inventory and digest and repeat local preview and disclosure review before sharing that output
