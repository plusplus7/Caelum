# Private offline export

## Purpose

Let the owner reopen a reviewed personal atlas with source flight numbers on a disconnected computer.

## ADDED Requirements

### Requirement: Single explicit private exception

Only a separate private export SHALL persist sourced designators in one HTML file. It MUST require independent code and design review followed by fresh, single-use owner approval for that export of the unchanged #262 D12 CSV and decisions, reviewed code, scope and destination. The owner SHALL be warned before approval that anyone with a copy can read it indefinitely and revocation cannot recall it.

#### Scenario: CAELUM-275-SPEC-F01 independent historical proof
- **WHEN** synthetic evidence models the independent #262 D12 CSV pin, prior verified decision and receipt evidence and #274 approved generation evidence or equivalent historical proof of the UTC eligibility cutoff and rules or exact occurrence set
- **THEN** require the exact reviewed inputs and eligible occurrences, and bind the fresh approval to all those references, implementation, owner, single personal numbered HTML purpose, verified destination directory identity and filename
- **AND** claim before midnight UTC and project after midnight with a next-day leg. The eligible set and ranks MUST match the pinned cutoff exactly, excluding that leg. Repeat with exact-set evidence and reject a substituted sibling even at unchanged count. Derive designators from bound eligible records under new permission without requiring a D12 numbered export
- **WHEN** historical input proof is missing or neither cutoff nor exact set is proven, a CSV or decision is replaced with recomputed current hashes and fresh approval, or a purpose or destination differs
- **THEN** refuse without publication even if aggregates appear identical

#### Scenario: Denial and replay
- **WHEN** approval is missing, consumed, concurrent, revoked before atomic publication, for legacy use, or mismatched to any bound input, decision, permission, build or destination
- **THEN** refuse unauthorized attempts without disclosing data or changing a release, and never reuse a claimed approval even after failure
- **AND** identical concurrent requests produce at most one authorized file

#### Scenario: Unprivileged Darwin boundary
- **WHEN** using the fixed user Application Support/Caelum/PrivateExports directory on macOS without administrator services or policy changes
- **THEN** require trusted no-follow ancestry, owner-only 0700 private directories and 0600 files with no ACL grants to others, a verified fixed local APFS volume, non-cloud status, known sync exclusions and owner confirmation outside other sync, served and repository trees
- **AND** explain before approval that the current user and OS are trusted and arbitrary same-user sync, privileged interference, backups and later copying cannot be excluded. Reject ambiguous locations and missing platform guarantees

#### Scenario: Safe destination
- **WHEN** an approved export targets an owner-only nonsynced directory outside the repository, releases and public preview roots
- **THEN** publish exactly one complete owner-readable and owner-writable file with no other access, verifying integrity before and after atomic creation
- **WHEN** a target exists, links or paths change, privacy or sync status is uncertain, verification fails or writing is interrupted
- **THEN** fail safely without overwriting existing files, exposing partial HTML, leaving unprotected residue or reporting success

#### Scenario: CAELUM-275-SPEC-F02 competing decisions
- **WHEN** synthetic barriers pause a claimed export before its final exclusive section and revocation commits first under the shared authority lock
- **THEN** the publisher MUST observe revocation and publish nothing. The claim remains consumed
- **WHEN** the publisher owns that lock, pauses immediately before atomic no-replace creation and a revoker queues, then creation succeeds
- **THEN** the revoker MUST wait and report irreversible publication. No check-to-create gap permits a successful intervening revocation
- **AND** pin directory descriptors through Darwin exclusive rename and recheck ancestor, directory, mount, ACL, sync status and exclusive staging identity at the final locked barrier. Simulate each substitution before final validation and refuse. Never follow a swapped link. Treat any post-rename discrepancy as possible irreversible disclosure
- **AND** race a new target into the final name. Preserve the competing file unchanged and never redirect publication

#### Scenario: Interrupted publication
- **WHEN** synthetic crashes occur immediately before and after atomic creation, including before durable completion recording, or post-create verification fails
- **THEN** recover only positively identified abandoned private staging under lock, retaining live or ambiguous stages, never unlink a replacement or foreign object and never reuse the approval. Before creation no final file exists. After creation the complete copy remains independently readable
- **AND** distinguish verified success, proven nonpublication and uncertain possible disclosure. On missing or substituted output after a crash never claim recall, retry publication or report verified success

#### Scenario: Ordinary workflows
- **WHEN** ordinary builds, previews, dev, legacy owner or demo sessions run before or after export
- **THEN** preserve their existing contracts including six number-free release assets, legacy code, expiry and revocation, with no export discovery, serving, public switch or new number endpoint

### Requirement: Minimal offline document

The file SHALL contain only reviewed viewer assets and notices, required public v2 data and exact eligible designators assigned to their own copy ranks. It MUST function by direct file:// open without login, timer, session, installation, server or connectivity.

#### Scenario: Reopen disconnected
- **WHEN** a user double-clicks the file offline, closes it and opens it again more than 15 minutes later
- **THEN** start in Simplified Chinese each time with a visible and spoken private-copy warning, support English and switching back, both maps, filters, tickets, chooser, detail, route controls and grouped mileage with no authorization prompts
- **AND** at 320 CSS px and desktop, keyboard, touch and reader users retain the existing ticket roles, motion controls, bare list number and localized spoken prefix, with safe list access if canvas fails

#### Scenario: Evidence and containment
- **WHEN** synthetic approved repeats, reversed input, blanks, excluded rows, hostile strings and private canaries exercise export
- **THEN** preserve reviewed source spelling and stable ASCII ranks with missing last, no invented number or missing placeholder, and reject unresolved conflicts or invalid values
- **AND** exclude raw rows, finer time, chronology, private IDs, paths, decisions, secrets and grants. No sensitive values enter URLs, logs, caches managed by the app or browser storage
- **AND** encode data as inert content, enforce restrictive CSP, allow no external or sibling loads, telemetry or outbound requests and reject corrupt payloads before displaying data

#### Scenario: DR-SPEC-01-F01 disconnected reader and static recovery
- **WHEN** opening directly while disconnected on macOS 26.7.3 with Safari 27.2 for keyboard and visual checks and in isolated Debian 13 with Firefox 153.9.0 ESR and Orca 48.1 for keyboard and native reader checks, at desktop and 320 CSS px
- **THEN** a permanent visible warning precedes the viewer in normal reader order, explaining that anyone with a copy can read the numbers indefinitely and that copies cannot be revoked. Verify it before and after language changes, keyboard traversal and reopen, using synthetic files without host setting changes
- **WHEN** JavaScript is disabled, bootstrap is blocked or throws, or the embedded payload is truncated, malformed, digest-invalid or inconsistent in group or slot counts
- **THEN** the intact static shell retains the warning and readable Simplified Chinese and English recovery guidance without script or network. Render no partial data, loading loop, inaccessible controls or private diagnostics
- **AND** direct the user to open an existing intact copy locally in a supported browser while offline. If no intact copy remains, explain that a fresh independently approved export is required. Never suggest upload, login or a server
- **AND** verify both language passages and warning by native reader in document order and keyboard alone without clipping or a focus trap
