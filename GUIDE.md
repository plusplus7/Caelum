# Caelum

[中文指南](GUIDE.zh-CN.md) · [License](LICENSE) · [Reference data](NOTICES.md)

Build a static flight atlas on your computer. Only the owner needs the source CSV. Anyone who receives the generated files can inspect every published group, including single flights.

## Try the synthetic atlas

Use Node.js 22.14 or newer and npm in a clean checkout. Install locked dependencies before handling private files. The build, tests, profiler and viewer run locally without network services. Use `npm ci --offline` if dependencies are cached.

```sh
npm ci
npm test
npm run build -- --input examples/demo.csv
npm run verify
npm run preview
```

Open http://127.0.0.1:4173/ locally. Stop with Ctrl+C. For a subdirectory run `npm run build -- --input examples/demo.csv --base /flights/`, then restart preview and open http://127.0.0.1:4173/flights/. Use a trailing slash. Only slash-delimited letters, digits, underscores and hyphens are accepted. Use `npm run dev` on port 5173 for the pinned synthetic example in memory. Neither server exposes the repository. Do not run an old Vite command or serve the working directory.

## Private input

Create an owner-only directory with `mkdir -m 700 .private` and place a regular UTF-8 file there under the neutral name input.csv. Keep original files and backups offline. Avoid links, identifying shell arguments and shared terminals. Use `npm run build -- --input .private/input.csv`. A regular file named flights.csv outside the served trees works with `npm run build -- --input flights.csv`. Never put imports in public, atlas, dist or the examples directory.

CSV v1 has a header and one leg per row. See [the synthetic file](examples/demo.csv). Quote fields containing commas, escape quotes by doubling them and omit unrelated columns locally after accounting for every status signal. Blank, duplicate or additional headers, broken rows and invalid values stop the build.

| Column | Rule |
| --- | --- |
| departure_date | Required local Gregorian YYYY-MM-DD. Determines year. |
| departure_airport, arrival_airport | Required distinct unambiguous IATA airport codes in the pinned [snapshot](reference/airports.json). Resolve historical codes locally before import. |
| status | Required. Only flown qualifies. booked, cancelled, unknown, scheduled, no_show and refunded are excluded. Blank or unresolved values stop the build. |
| departure_time, arrival_time | Optional local HH:mm in 24-hour time. No elapsed time is inferred. |
| arrival_date | Optional local YYYY-MM-DD. The prior calendar day is possible across the date line. |
| airline | Optional [catalog](reference/carriers.json) code or exact name. Missing entries share Unspecified. Map other spellings to a verified entry locally. |
| flight_number | Optional private text for conflict detection. |
| distance_km | Optional decimal kilometres. Missing, zero or negative distances use a great-circle estimate with mean Earth radius 6371.0088 km. |

Only if the original source genuinely has no status field or equivalent signal, and you personally confirm every row was flown, add `--all-flown` for that one import. Never drop a cancellation or blank status to enable this option. A present status column rejects the flag. Resolve contradictions and indistinguishable repeats locally. For the same departure day and ordered endpoints, distinct flight numbers or, when numbers are missing, distinct departure times separate legs. There is no silent merge.

The build captures one UTC calendar day at startup. Future departures and arrivals are withheld. Confirmed flights qualify on the later of departure and known arrival, using departure when arrival is missing. There is no additional wait. Totals count flights, unique directed routes, unique endpoint airports including transfers, distinct ISO countries/regions and continents under the [seven-continent convention](NOTICES.md). Distances are rounded per group to hundredths of a kilometre. Any estimated contribution marks that distance.

## Directed atlas v2

Rebuild from reviewed v1 input. Older unordered groups, per-flight measurements and numeric mileage payloads are incompatible. Keep each verified six-file tree together. Roll back only with its matching tools and verification.

Each departure year, carrier, origin and destination has one group. Its count drives individual rows and indicative arrow paths. Copy labels are interchangeable display slots with no itinerary order. Choose overlapping flights from the named chooser, or press Escape to cancel. Flights and candidates have 32 entries per page. Group summaries have eight. Changing pages preserves totals and map scope.

Only groups publish distance and whether they include estimates. Sum exact decimal contributions first (one mile equals 1.609344 km), round half up once per group, and store km as an unsigned two-place decimal string. Adding rounded groups may differ from rounding the overall source sum. Each group and the total must fit 90071992547409.91 km. The maximum is 512 flights per group and 4,096 in the entire release. Oversized builds fail without truncation. Review status, units, repeat evidence and counts privately, then rebuild and verify the complete supported dataset before retrying. Never split a group to evade a limit.

The ordinary import accepts only pinned carrier identities and labels or genuinely missing information. Any isolated extension requires independent approval of each exact code and label for that specific local build. It grants no general approval. Recheck repeat evidence including original status, full departure day, discriminators and multiplicity before exclusions. Retain one exact copy or fill compatible blanks only under a matching explicit local decision. Changes require fresh classification. Different valid days remain independent flights.

## Optional local import Skill

The [repository Skill](.agents/skills/flight-import/SKILL.md) needs no global installation. Only `npm run --silent profile` may feed the assistant. A failed profile emits nothing and exits nonzero. For a local explanation run `npm run profile:local` yourself outside model context. It emits recognized headers or positional aliases and coarse types only. Never send records, paths, mapping contents, generated output or previews. Review all source columns yourself, including any indication of travel status. Save a private declarative file as .private/import.mapping.json. For the six columns of the example in source order, use

```json
{"version":1,"columns":["departure_date","departure_airport","arrival_airport","status","airline","distance_km"],"dateFormat":"YMD","unit":"km"}
```

Use exactly one v1 name per source column. Resolve extra or conflicting columns locally first. YMD means YYYY-MM-DD. DMY and MDY mean DD/MM/YYYY and MM/DD/YYYY. A mapped distance requires km or mi. Optional statuses and carriers objects translate local literals, for example `"statuses":{"completed":"flown","void":"cancelled"}` and `"carriers":{"Example alias":"NH"}`. Resolve every alias yourself. The profiler cannot prove that an unfamiliar column lacks status information. Do not attest while uncertain.

Run `npm run build -- --input .private/input.csv --map .private/import.mapping.json` yourself. Conversion stays in memory. The same validation, build and preview rules apply. A reason code prompts local correction without printing raw data. Never pass private diagnostics to the assistant.

## Review before sharing

1. Run `npm run verify` and compare its SHA-256 inventory digest with the successful build. Inspect exactly dist/index.html, atlas.css, atlas.js, locale.js, routes.json and notices.txt inside dist. Never share a repository, backups, source files, maps, logs or a private manifest.
2. Start a fresh loopback preview of this exact output. Inspect the public groups by departure year, carrier and ordered airport pair. A singleton reveals that flight’s rounded distance and estimate status. Direction, frequency, filters and differences between releases can expose a recent trip or isolate a single contribution. **Recent trips can be identifiable even when only the year is shown.** Skip sharing when inference is unacceptable.
3. Drag to rotate or pan and use zoom or recenter. Select a flight on the globe, flat map or list. The list works with Tab and Enter or Space. Close details to return to the trigger. Filters intersect and reset restores all groups. Routes are indicative. An empty atlas differs from a failed load. Retry a failure only after verification.
4. Verify the same digest again immediately before sharing. Any change or rebuild requires a new verification, preview and disclosure review. Keep review notes local. No command publishes.

## Migration, recovery and Git

The generator never copies public assets. Leave old public/data originals offline and untouched. A build revokes preview and moves an old dist intact to a fresh owner-only .caelum/saved-*/tree before replacement. Backups accumulate. Never serve or restore an unverified tree. On failure correct the issue, rebuild and restart preview. If interrupted, confirm no build is running before privately renaming .caelum/attempt to an unused backup name. Preserve old files and regenerate from trusted input. Never run concurrent builds.

A preview requires a matching root .caelum-preview ticket, .caelum/current.json manifest and owner-only `.caelum/permit-<generation>` record. Every build first attempts to overwrite and flush one byte in the existing record, then removes the ticket and retires the manifest independently. Revocation works even if neither directory allows entry changes, provided the record remains accessible and writable. Missing or invalid records block preview. Each successful rebuild requires a fresh preview process even when the output is identical.

Use a trusted local filesystem. The build must be able to persist at least one of those three changes. If both directory operations and the in-place write are denied together, no durable failure signal can be guaranteed. Stop all previews, correct the storage problem and rebuild before previewing again. Never restore old credentials. Previously loaded pages and other copies cannot be recalled.

Run `npm run guard` and inspect `git diff --cached --name-only` locally before committing. Stage only named reviewed files. The guard checks indexed private locations, common data extensions and the pinned example. It cannot detect arbitrary secrets in code or undo prior Git history. Never force-add private data. If private assets were already tracked, stop and remediate locally before continuing.

## Isolated owner review

The ordinary build, verify and preview commands keep the pinned catalog. Use the following separate workflow only for independently authorized local extensions or repeat decisions. Use an owner-only POSIX directory outside Git (mode 0700) with an unchanged copy of the toolchain and an owner-only `.private` subdirectory. Use a fresh directory for each build to preserve existing previews. Do not copy an existing grant, pending request, permit, manifest or output. The local filesystem and approval channel must be trusted. A holder of write access to all private state can replace that state.

1. Keep the original, unmerged CSV in `.private/input.csv`. Use v1 headers for direct import. For mapped input also supply `.private/import.mapping.json` as above. Place proposed extensions and explicit duplicate decisions in `.private/review.json`. Its shape is `{"pairs":[["Z0","示例航空"]],"repeats":[]}` for a synthetic example with no duplicates. Use empty arrays when applicable. Each repeat decision has a kind of `exact` or `compatible` and a `rows` array of complete original CSV field objects keyed by v1 column names. Use strings exactly as parsed after CSV unquoting, including leading and trailing spaces, blanks, dates and status tokens. Review takes place before trimming, alias resolution and unit conversion. Include every copy. A changed day triggers fresh classification. Unresolved matches, conflicts or stale multiplicities block the build before eligibility filtering.
2. Run `node bin/cli.js owner-prepare` (add `--mapped` for the positional mapping, optionally `--base /flights/`). Privately review the exact source, plan, mapping and intended build. A separate owner authorization must supply `.private/grant.json` with the new `scope` from `.caelum/owner-request.json` and the independently approved `pairs` array. Never derive approval from proposed or published values. A request cannot authorize itself.
3. Run `node bin/cli.js owner-build` once. The same rules on explicit status and per-import confirmation apply. Run `node bin/cli.js owner-verify` and compare digests, then `node bin/cli.js owner-preview --port 0`. Keep the exact grant and private verification state local. Verification and live requests reject changed or absent grants. After refusal use a fresh request and independent grant. Never reuse a generation or share this preview.

For the specific offline format with kilometre suffixes the mapped plan may additionally contain `airportAliases`, an array of reviewed unique [source airport name, IATA] pairs. This selects explicit km suffix parsing, local time padding and blank time placeholders. Use km units and no carrier alias map. An approved code (including two digits) or exact label in the dedicated carrier field takes priority over a conflicting flight number. Only this adapter may use an exact trusted local marketing prefix when the carrier field is absent, blank after trimming or exactly `--` or `—` after trimming. Every other unresolved value, including a name with accents or punctuation, and every ambiguous match stops import with `CARRIER`. Keep this entire workflow outside model context.

Run `node --test --test-name-pattern='owner CLI|owner offline' test/privacy.test.js` to exercise disposable synthetic workspaces without any personal inputs.

## Reading tickets and adjusting routes

Use **Line width** beside the map key. Drag or tap the slider, or use arrow keys and Home/End. Choose 1–4 CSS pixels in quarter-pixel steps. The default is 1.5. The curved arrow resets only the width. Uncheck **Dark outline** to remove dark edges from routes and arrows. Selected paths keep their ivory halo. Both maps share the settings until reload.

Expand **Distance by group** below the map for eight groups per page. The default order is newest departure year first. Sort by year or flight count in either direction. Sorting returns only this summary to its first page. Collapse it to hide the rows and controls. Filters and totals still apply to the full selection.

Each ticket reads from left to right. Flags use the airport region and may appear as letters on some devices. The copy label distinguishes repeated flights without implying their order. Distance and estimates belong to the group summary.

For the fixed **Synthetic demo**, run `node bin/numbers.js demo` or add `--base /flights/`. Open the printed loopback address. This separate example accepts no input file, writes no release and includes a missing number. Ordinary build, dev, preview and existing owner output stay number-free.

## Optional local owner numbers

Use only a trusted, private terminal and browser in a fresh isolated workspace as described above. A number can identify an itinerary even with only a year. Never send input, codes, approval files, recordings, screenshots or session URLs to an assistant or another party.

1. Prepare the same originals, mapping and review decisions. In place of ordinary preparation run `node bin/numbers.js prepare` with optional `--mapped` and `--base /flights/`. Verify the exact new request, sources, exclusions, duplicates and carrier pairs independently. Obtain the usual separate carrier grant for this scope. Also require independent affirmative permission in `.private/numbers.json` with exactly the reviewed request's `scope`, `commitment`, `purpose` equal to `numbers`, and boolean `allow` equal to true. Never manufacture permission from the request.
2. Run `node bin/numbers.js owner` once in that directory. The same fresh `--all-flown` rule applies. Keep the private terminal open. It shows the sign-in code, loopback address, launch time and fixed UTC deadline. Enter the code only in that local page. Access ends 15 minutes after launch even if first opened late.
3. For the **number-free fallback**, keep the launch terminal instructions. In another private terminal in the same directory, run the two commands printed there, first `node bin/cli.js owner-verify --generation <generation>`, then `node bin/cli.js owner-preview --generation <generation> --port 0`. Use the original generation exactly. Match both digests to the launch digest. Open only the address printed by that listener after it binds. If verification or binding fails, there is no verified address. A later build with identical bytes cannot replace the original. Removing number permission alone does not revoke the carrier grant or number-free generation.
4. The private page requests only tickets visible within the current viewport and list, the focused ticket and selected detail. While choosing an overlap, only presented choices qualify. Scrolling clears old numbers and checks newly presented items. Leaving the page clears numbers until revalidation. Foreground checks run every two seconds with a five-second display limit. Reader history, screenshots and previously seen content cannot be recalled.
5. Correct a mistyped code or sign in manually after a timeout only when the original verified listener is still live. If the server is unreachable, follow the launch terminal instructions for the independent number-free preview. Expiry, revocation or shutdown requires a fresh explicit review for new numbered access. There is no automatic grant, build, launch or switch to demo. To revoke, stop the numbered process or remove its separate permission. Close the page when finished.

Only sourced numbers are displayed. After removing outer ASCII spaces the full field must contain two ASCII letters or digits, optionally one space, one to four digits and optionally one letter. Preserve case and zeros. Empty fields are omitted. Malformed fields, even on excluded rows, require private correction and fresh review. The kilometre-suffix adapter applies exactly the same reviewed carrier rules in both modes. An explicit approved carrier wins. A permitted placeholder requires a trusted prefix. Unknown prefixes in that case block the build. Copy ranks sort source spellings in ASCII order, blanks last. Equal numbers can still belong to distinct flights.

## Personal offline HTML on macOS

**Anyone with a copy can read all embedded flight numbers indefinitely. Copies cannot be revoked.** Use a trusted account and OS. Do not sync, publish, upload or serve the file. File permissions cannot prevent same-user applications, administrators or backups from copying it.

Double-click the approved private `Caelum.html` while disconnected. It opens in Simplified Chinese. Choose **English** to switch. There is no login, server or timer. Viewer targets are Safari 27.2 on macOS 26.7.3 and Firefox 153.9 ESR on Debian 13. If the viewer fails, open an intact local copy in a supported browser. If none survives, request a newly approved export. A damaged header can also remove the recovery text.

### Separate operator procedure

Use only after independent code and design acceptance and separate owner approval. Existing previews and number sessions do not authorize an export. Never send files, hashes, or approvals to an assistant. Work in a fresh 0700 non-Git tool copy with pinned dependencies and unchanged `.private/input.csv`, `.private/review.json` and any required `.private/import.mapping.json`. Retain the lockfile. Compile the local check with `clang -fobjc-arc -framework Foundation -framework FileProvider bin/location.m -o bin/location` before review. The writer uses macOS Python 3 and Node from this trusted environment.

1. A trusted operator prepares `~/Library/Application Support/Caelum` with separate `Review` and empty `PrivateExports` directories. Use 0700 for private directories, 0600 for files and no granting ACLs, links, cloud storage, served trees or repositories. Confirm no third-party sync or sharing. Only fixed internal local APFS is accepted. No administrator service is required.
2. Independent reviewers supply the three historical files described below and a new empty `Review/ledger`. Run `python3 -B bin/private_export.py prepare`. Review the generated `Review/request.json`, including the code digest, destination identity, scope and irreversible disclosure. The owner independently provides `Review/approval.json` containing exactly those fields plus boolean `allow`, `localOnly` and `permanent`, all true. Never derive permission automatically. The request cannot approve itself.
3. Run `python3 -B bin/private_export.py publish` once. Success reports `published` for `PrivateExports/Caelum.html`. Existing names are never overwritten. Use the same command with `revoke` to cancel before atomic rename. Only the serialized revocation command coordinates with the writer.
4. After interruption use `recover`. A matching abandoned stage can be removed. A committed file cannot be recalled. Treat uncertainty or an error as possible disclosure and inspect privately. Never reset, edit or restore a ledger, replay a request or retry a consumed approval. Preserve the entire old review directory privately for audit before any independently authorized new cycle.

Revocation uses the trusted review ledger even if the source or destination is missing. Recovery needs the original approved directory chain and matching file identity, without the source. A replacement directory leaves the outcome uncertain. The macOS checks require corroborated absence of File Provider membership. An unfamiliar system response or timeout stops the operation. Keep checking separately for third-party sync and sharing.

The three evidence files are **independently authenticated review transcriptions**, supplied outside the input workspace. The operator must verify the original records. The tool checks their mutual consistency and byte commitments but cannot establish their origin if the trusted reviewer replaces them all. Missing historical proof blocks the workflow. Never substitute today's input hashes or infer a cutoff from group counts.

- `decision-receipt.json` contains exactly `reference` equal to `#262 D12`, `source`, `decisions`, `mapping` (lowercase SHA-256 of the reviewed input, plan and mapping bytes, null for absent mapping) and reviewed carrier `pairs`.
- `eligibility.json` contains exactly `reference` equal to `#274`, `receipt` (SHA-256 of the first file), `cutoff` (approved UTC YYYY-MM-DD), `rules` equal to `v2-inclusive-utc` and the original boolean `attest` for a status-free import. Supply equivalent verified cutoff evidence under this review scope if needed. This writer requires a proven cutoff.
- `history.json` contains `d12` with the first file's fields except `reference`, plus `receipt`, and `eligibility` with the second file's cutoff, rules and attest plus `generation` (SHA-256 of the second file). Number spelling comes from the pinned eligible source records. Neither historical reference grants permission to persist numbers.
