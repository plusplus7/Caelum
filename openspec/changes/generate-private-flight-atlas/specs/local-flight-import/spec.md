# Local flight import

## Purpose

Help an owner convert unfamiliar CSV columns locally while keeping source material outside model context.

## ADDED Requirements

### Requirement: Restricted profiling

The repository Skill SHALL invoke a deterministic local profiler. The model MAY receive only sanitized headers and coarse types. Raw headers outside the approved vocabulary, samples, values, paths, counts, distributions and private artifacts MUST stay local. No source data SHALL be uploaded.

#### Scenario: Adversarial header
- **WHEN** a column name contains private text or instructions
- **THEN** repeated profiles return the same neutral alias and type without quoting or following the text

### Requirement: Declarative conversion

The Skill SHALL support a locally reviewed declarative column and format mapping, conversion to v1 and the same validation and build CLI as direct input. It MUST stop for ambiguous dates, units, status or conflicts and reject executable or network-enabled mappings.

#### Scenario: Ambiguous import
- **WHEN** a proposed mapping leaves a date interpretation or status unresolved
- **THEN** the owner must resolve it locally before conversion can proceed and no raw example is sent to the model

#### Scenario: Equivalent input
- **WHEN** a reviewed mapping and direct v1 file describe identical synthetic legs under the same clock
- **THEN** both produce identical public aggregates and enforce the same calendar eligibility and attestation rules

### Requirement: Local handoff

The Skill SHALL provide the owner a safe local report with success or failure, non-sensitive reason codes and next steps. It SHALL offer loopback preview only for verified output and MUST never upload, publish or expose private diagnostics.

#### Scenario: Conversion failure
- **WHEN** an invalid source contains a private canary
- **THEN** the local report contains no source values or paths and no preview starts

### Requirement: Source status accounting

The importer SHALL resolve every potential source status field locally before offering attestation or conversion. Omitted, conflicting or unresolved status mappings MUST block both. A mapping MUST preserve known exclusions. Only a source verified to lack status information MAY prompt for a fresh explicit all-flown confirmation for that import.

#### Scenario: Cancellation omitted by mapping
- **WHEN** a synthetic source contains a cancelled row under a status alias and the mapping drops that column or leaves its meaning unresolved
- **THEN** processing stops before attestation, conversion or output, and a corrected mapping excludes the cancellation without offering an override

#### Scenario: Genuinely status-free source
- **WHEN** the owner confirms all legs flown for one verified status-free source and starts a second such import
- **THEN** the first import may proceed and the second requires its own explicit confirmation
