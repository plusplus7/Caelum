# CAELUM-275 · Implementation review candidate

Based on `ced119cb967f45c90673ed0279db9ac93a8d82c8`. All evidence below is synthetic. Independent implementation reviews and any private operation remain outstanding. No owner input, historical files, real destination, real grants or existing previews were inspected.

## Repair 1 · Independent recheck requested on the changes since b05e72d

- **DR-IMPL-01-F01.** The localized level-two heading sits beside the native disclosure in document order. It stays visible in either state and shares the same compact row. Its text and the live group count label the sole toggle. Run `bash test/reader.sh` with each of `LOCAL_READER=headings`, `file-headings`, `desktop-headings` and `file-desktop-headings`. In 16 isolated Firefox/Orca cases at 320 and 1280 px, AT-SPI found both level-two headings and one expandable control. Orca's 2 and Shift+2 navigation dispatched Flights and Distance by group, or 航班 and 分组里程, collapsed and expanded. Ordinary and `LOCAL_READER=file` runs retained paging, revisit and sort speech.
- **Browser evidence.** With `ATLAS_URL` set to the verified loopback demo, `node test/headings.js` passed 32 states in Chromium and WebKit at 320 and 1360 px. It records section screenshots, checks the accessible name and heading level, and inspects Chromium's native disclosure state. The same scratch directory contains synthetic, damaged and script-blocked HTML. The disconnected fallback and interactive tests passed in both engines. The ordinary browser suite passed on both mounts, along with controls and 37 Node tests. No Safari interaction in this repair.
- **CR-IMPL-01-F01–03.** The Darwin suite below now passes 25 cases. A status-free fixture accepted a matching JSON boolean and refused numeric, string, null and mismatched attestations before requesting approval. A fresh process revoked while both input and destination were absent. Recovery with the original directory restored removed the abandoned stage without source access. Restoring the source did not permit replay. After interruptions either side of rename, moving the same inode to a replacement directory yielded uncertain and preserved evidence. Returning it to the recorded chain allowed cleanup or recognition of publication.
- **CR-IMPL-01-F04.** Compile `test/location_test.m` with the helper flags below and run the resulting executable in scratch. Synthetic local, managed and indeterminate classifications passed. The unprivileged local APFS positive case on macOS 26.7.3 returned a successful but nil ubiquitous resource value. The helper also requires the manager's negative ubiquitous check and two File Provider lookups. A missing identifier alone is ambiguous. The second lookup must explicitly report no provider for the exact URL. This relies on the observed system diagnostic and fails closed on changed wording, unexpected domains, timeout or missing evidence. A simulated check failure before staging or at commit prevented publication. Separate confirmation against other sync or sharing remains mandatory.

## D1 · Private file and authority

- **SPEC-F01.** The writer requires independent historical transcriptions outside the input workspace. D12 pins input, plan, mapping and carrier decisions. The separately attested generation binds that receipt and the original inclusive UTC cutoff. This implementation requires cutoff evidence and does not infer an occurrence set from an aggregate. The reviewer is the provenance trust anchor. A party controlling every record can replace history. No number-specific D12 receipt is assumed. The synthetic fixture includes a flight on the following day. Only the eligible original number survived projection even though both dates are now past. Missing proof, changed CSV or decisions, a later cutoff, wrong purpose, destination and incomplete local confirmation all refused.
- **SPEC-F02.** In a disposable 0700 directory on internal APFS, `clang -fobjc-arc -framework Foundation -framework FileProvider bin/location.m -o bin/location` and `python3 -B test/export_test.py -v` passed 20 cases. With the writer paused after staging, a second claim failed, cleanup could not acquire the live stage and revocation won. With the writer paused inside the final lock the revoker waited and then received published. An ACL grant, link, swapped directory and substituted staging failed. A competing destination survived unchanged. Subprocess exits immediately before and after exclusive rename respectively recovered an abandoned stage and a verified copy. Removing a committed file before recovery yielded uncertain. Restoring a valid ledger prefix did not bypass the additional consumption marker. The tests exercised the transaction using disposable roots, never the production destination. Locks coordinate protocol participants. They cannot stop malicious same-user tools, privileged changes, independent sync or backup copies.
- **DR-SPEC-01-F01.** `node test/offline-browser.js` produced a standalone file from the pinned demo. Chromium 156.0.8078.4 and Playwright WebKit 27.2 passed disconnected 320 and 1360 CSS px checks, both languages, a 960-second clock advance, reopen, filters, selection, overlap chooser, number labels, no missing badge, projection, sorting, broken payload and script-disabled fallback. No secondary requests or browser errors were observed. WebKit's native select creates a text-overflow attribute. Only its exact style hash was added after reproducing that CSP violation on a standalone select.
- **Verification limit.** On macOS 26.7.3 Safari 27.2, SafariDriver rejected session creation because Allow remote automation is disabled. Host preferences were left alone. WebKit coverage does not verify the Safari application. No physical touch device or VoiceOver session was used.

## D2 and D3 · Controls, access and regression

- The initial controls test failed on the previous slider value. A seam check caught insufficient opaque ivory during development. The final selected core adds one pixel and retains an independent ivory band. The darker land and lighter muted routes keep context legible without casing. Public group order already follows year, carrier, origin and destination, so original validated indices break numeric ties without sorting occurrence references in place.
- `node test/controls.js` passed at 320 and 1360 CSS px. The test exercises 13 stops, both casing states, both projections, visible and spoken values, numeric counts 2 and 10, reciprocal ties, first/last groups, 8, 9 and 17 group boundaries, retained selection and focus. The fixed-marker matrix compared ordered chooser labels at each width and casing with a 16 px hit stroke. Both browser mounts passed `node test/browser.js` including long exact amounts, keyboard paging through 4,096 groups, seam and hidden-side paths, rendered contrast samples at 1× and 2×, touch emulation, late failure from the checkbox and other controls, bilingual history and fallback. This is sampled contrast evidence. It does not certify every antialiased pixel or individual color-vision perception.
- **DR-SPEC-01-F02.** The isolated Debian 13 image runs Firefox ESR 153.9.0 with Orca 48.1. `bash test/reader.sh` passed the synthetic navigation baseline and both languages at 320 CSS px, including first entries on pages 9–16 and 97–99, their ranges and ordinary return names, dispatch counts and virtual audio. `LOCAL_READER=file bash test/reader.sh` uses a local 320 px frame and a direct damaged-file visit. It checks the bilingual warning, number focus, sort, collapse/reopen, year filtering and static recovery. A synchronous sort announcement lost to the native select. The implementation delays the polite update and cancels obsolete announcements. On the 17-group fixture, each locale passed next, next, previous, previous and next (including the 17–17 partial page). Each landing dispatched the range and first entry once. Tab and Shift+Tab returns in both directions dispatched the ordinary name once without the range. Modifier-only input after each observation flushed buffered Orca diagnostics without advancing focus. The native sort dispatched 1–8 of 17 once with the select still focused.
- **Legacy checks.** The final Node suite passed 37 tests. The separate synthetic browser runs passed eight ticket cases, 32 recovery cases, both list and chooser motion checks and 18 local demo/lifecycle checks. Both isolated legacy reader modes passed in English and Mandarin. The simulated navigation transport logged canceled response pipes during superseded requests. The assertions for safe post-revocation speech passed. The code-entry harness confirmed three corrections and successful entry without a save prompt in each language.

## SPEC-F03 · Comparative redraw evidence

Apple M5 Pro, Chromium 156.0.8078.4, 1360 × 900. Run `DPR=1 ATLAS_URL=<synthetic-loopback-root> node test/width.js` and repeat at DPR 2 on each revision. The baseline used the three reviewed presets. The candidate used 1, 1.5, 4 and 1.5 in ten cycles, with and without casing. The comparison used the candidate map and width scheduler before the final sort-only announcement delay adjustment. Times measure milliseconds to the frame after canvas submission. This proxy includes frame scheduling. All ten spaced Home/End changes and ten checkbox changes settled separately. Each five-input burst produced one final paint, coalescing four intermediate requests. No stale paint or changed ordered picks were observed. The mixed case comprises 4,095 reciprocal HND–SIN occurrences and one HND–JFK limb path. Selecting that last candidate and rotating JFK behind the globe retained visible hue, ivory and glyph with no route paint outside the two-device-pixel fringe at both extremes and casing states.

Settled columns show median / p95 / maximum. Keys and toggles are medians. The burst column compares one width-only burst. Paths are distinct painted paths after collection, constant across samples with no new Path2D construction. Heap values exclude native canvas storage.

| DPR | Scene | Flights | Base | Candidate | Off | Keys base → new | Toggle | Burst base → new | Paths |
|---|---|---:|---|---|---|---|---:|---|---:|
| 1 | mixed | 4096 | 65.0/71/73 | 62.0/73/76 | 35.5/44/46 | 95.0 → 79.0 | 44.5 | 74 → 76 | 4100 |
| 1 | flat | 512 | 33.0/35/35 | 33.0/35/38 | 33.0/36/38 | 38.0 → 43.0 | 13.5 | 32 → 35 | 514 |
| 1 | globe | 512 | 31.5/38/38 | 32.5/37/53 | 33.0/35/36 | 45.0 → 45.0 | 13.0 | 38 → 33 | 514 |
| 1 | flat | 4096 | 65.0/72/76 | 63.0/76/77 | 33.0/46/48 | 97.0 → 79.0 | 54.0 | 67 → 81 | 4098 |
| 1 | globe | 4096 | 66.0/70/72 | 61.5/73/75 | 35.5/44/47 | 96.5 → 86.0 | 46.0 | 74 → 76 | 4099 |
| 2 | mixed | 4096 | 84.0/99/100 | 89.0/98/107 | 50.0/56/60 | 115.5 → 111.5 | 64.0 | 94 → 99 | 4100 |
| 2 | flat | 512 | 33.0/36/38 | 32.0/38/38 | 32.0/38/52 | 45.0 → 47.0 | 16.5 | 38 → 30 | 514 |
| 2 | globe | 512 | 32.5/37/37 | 32.5/37/38 | 33.0/36/37 | 46.5 → 49.5 | 19.5 | 36 → 39 | 514 |
| 2 | flat | 4096 | 100.0/104/106 | 102.0/110/111 | 52.0/66/70 | 130.5 → 130.0 | 81.0 | 110 → 118 | 4098 |
| 2 | globe | 4096 | 86.0/100/101 | 87.0/100/100 | 49.0/56/58 | 114.0 → 122.0 | 72.5 | 99 → 101 | 4099 |

The mixed median changed by −3 ms at DPR 1 and +5 ms at DPR 2. The DPR 2 p95 was 98 ms versus 99 ms. The largest flat DPR 2 p95 rose by 6 ms. Compare the same geometry with casing disabled in the table. Removing the second stroke roughly halves dense paint time. The candidate maximum core is wider, and no replacement geometry or additional clip pass appeared. These are single-machine runs with scheduling variance, not a latency guarantee.

<details><summary>Per-input milliseconds, mixed burst times and collected heap at warm-up and cycles five and ten</summary>

```json
[{"dpr":1,"baseline":{"projection":"mixed","total":4096,"ms":[47,52,53,64,71,63,68,63,67,68,70,62,63,73,61,71,64,65,69,65,58,68,70,62,68,65,66,68,61,53,65,72,61,67,68,64,68,67,65,64],"median":65,"p95":71,"max":73,"burst":74,"keys":[93,97,80,95,101,92,85,95,98,95],"samples":[{"created":16410,"paths":4100,"bytes":4939240},{"created":16410,"paths":4100,"bytes":4947148},{"created":16410,"paths":4100,"bytes":4950080}]},"candidate":{"projection":"mixed","total":4096,"ms":[29,63,68,64,49,71,69,58,29,54,74,58,30,52,53,65,49,66,70,63,45,65,69,65,45,47,60,62,51,63,76,60,45,73,65,62,47,70,70,60],"median":62,"p95":73,"max":76,"burst":76,"keys":[58,80,67,94,69,95,78,96,65,95],"samples":[{"created":16410,"paths":4100,"bytes":4943840},{"created":16410,"paths":4100,"bytes":4949068},{"created":16410,"paths":4100,"bytes":4953432}],"toggles":[35,68,28,55,28,54,28,55,27,55],"off":[30,38,37,29,25,40,37,28,29,38,39,45,23,44,35,46,25,38,36,28,28,38,36,28,30,38,36,32,25,37,37,29,28,38,35,31,27,37,36,29],"mixedBursts":[24,64,38]}},
{"dpr":1,"baseline":{"projection":"flat","total":512,"ms":[15,31,34,32,33,31,34,32,34,31,35,33,33,30,35,31,34,32,34,32,29,33,32,31,33,34,33,34,31,32,34,30,34,33,31,33,35,32,33,33],"median":33,"p95":35,"max":35,"burst":32,"keys":[42,31,46,34,43,47,32,45,29,32],"samples":[{"created":2058,"paths":514,"bytes":3517640},{"created":2058,"paths":514,"bytes":3541316},{"created":2058,"paths":514,"bytes":3547408}]},"candidate":{"projection":"flat","total":512,"ms":[13,38,31,34,33,34,31,31,35,35,31,34,33,31,35,32,27,34,33,33,32,32,34,29,32,34,32,30,34,35,35,31,33,29,35,35,34,29,36,34],"median":33,"p95":35,"max":38,"burst":35,"keys":[37,45,34,45,33,33,42,49,44,44],"samples":[{"created":2058,"paths":514,"bytes":3571568},{"created":2058,"paths":514,"bytes":3590844},{"created":2058,"paths":514,"bytes":3601564}],"toggles":[12,15,13,15,20,13,9,18,11,14],"off":[33,30,30,36,30,32,34,33,31,35,36,32,33,33,29,35,33,34,30,31,31,33,34,36,31,32,30,33,35,32,31,37,35,31,28,35,31,36,30,38],"mixedBursts":[35,27,33]}},
{"dpr":1,"baseline":{"projection":"globe","total":512,"ms":[22,33,31,31,32,36,35,33,30,31,31,37,34,32,30,31,36,30,37,31,26,31,32,38,33,31,31,30,33,34,38,31,32,35,31,34,30,31,38,31],"median":31.5,"p95":38,"max":38,"burst":38,"keys":[42,28,37,43,46,47,46,47,44,46],"samples":[{"created":2058,"paths":514,"bytes":3532984},{"created":2058,"paths":514,"bytes":3553140},{"created":2058,"paths":514,"bytes":3558876}]},"candidate":{"projection":"globe","total":512,"ms":[19,32,32,37,30,34,34,28,37,32,30,33,37,29,33,33,33,34,32,34,27,33,30,33,36,32,30,37,31,53,32,31,31,36,35,32,32,32,34,35],"median":32.5,"p95":37,"max":53,"burst":33,"keys":[43,45,33,44,46,45,48,44,46,45],"samples":[{"created":2058,"paths":514,"bytes":3578100},{"created":2058,"paths":514,"bytes":3606036},{"created":2058,"paths":514,"bytes":3612364}],"toggles":[11,19,11,18,9,12,13,13,13,18],"off":[30,35,30,33,35,31,33,35,27,33,32,36,34,34,34,28,34,32,31,34,29,35,34,32,33,30,33,36,33,31,33,34,28,33,35,33,33,33,30,35],"mixedBursts":[30,34,31]}},
{"dpr":1,"baseline":{"projection":"flat","total":4096,"ms":[52,73,65,67,64,65,72,62,62,72,66,66,64,63,72,64,64,68,71,63,59,68,68,64,65,70,67,63,65,65,71,65,62,76,64,61,68,68,64,70],"median":65,"p95":72,"max":76,"burst":67,"keys":[89,98,95,97,98,97,93,101,94,100],"samples":[{"created":16400,"paths":4098,"bytes":4862048},{"created":16400,"paths":4098,"bytes":4871024},{"created":16400,"paths":4098,"bytes":4876508}]},"candidate":{"projection":"flat","total":4096,"ms":[32,55,72,62,44,68,76,61,48,69,70,61,49,62,76,59,51,66,73,62,39,66,77,60,43,53,75,61,47,71,66,65,49,68,66,64,46,74,69,64],"median":63,"p95":76,"max":77,"burst":81,"keys":[56,82,59,98,64,100,63,102,76,98],"samples":[{"created":16400,"paths":4098,"bytes":4870072},{"created":16400,"paths":4098,"bytes":4876828},{"created":16400,"paths":4098,"bytes":4883188}],"toggles":[30,71,38,70,37,71,38,70,38,70],"off":[31,44,29,31,24,48,28,33,27,43,34,30,26,42,33,27,28,42,39,43,22,43,34,31,28,41,38,44,26,39,40,47,24,40,37,24,29,46,28,32],"mixedBursts":[31,66,36]}},
{"dpr":1,"baseline":{"projection":"globe","total":4096,"ms":[47,61,67,68,61,68,69,62,65,72,62,70,65,65,68,64,64,70,66,65,62,66,68,65,65,69,67,65,66,67,67,64,65,67,68,66,65,67,67,64],"median":66,"p95":70,"max":72,"burst":74,"keys":[93,99,97,95,98,96,95,99,95,97],"samples":[{"created":16402,"paths":4099,"bytes":4874780},{"created":16402,"paths":4099,"bytes":4883404},{"created":16402,"paths":4099,"bytes":4883468}]},"candidate":{"projection":"globe","total":4096,"ms":[30,57,74,55,31,57,75,59,45,69,69,63,48,66,73,59,50,67,68,63,40,54,72,59,48,69,71,60,50,63,71,61,50,68,73,59,49,69,70,62],"median":61.5,"p95":73,"max":75,"burst":76,"keys":[62,95,77,98,63,97,64,96,77,100],"samples":[{"created":16402,"paths":4099,"bytes":4885128},{"created":16402,"paths":4099,"bytes":4892268},{"created":16402,"paths":4099,"bytes":4893712}],"toggles":[35,67,29,69,36,67,27,59,28,56],"off":[31,39,36,28,30,38,39,44,23,42,38,29,25,41,38,47,25,39,36,25,26,41,35,33,25,38,38,28,26,40,38,25,26,46,31,31,27,38,36,30],"mixedBursts":[28,62,40]}},
{"dpr":2,"baseline":{"projection":"mixed","total":4096,"ms":[87,81,88,80,87,78,89,100,95,83,85,78,83,86,83,83,85,79,85,77,82,81,84,83,86,99,77,90,100,97,78,86,81,87,78,83,81,84,90,97],"median":84,"p95":99,"max":100,"burst":94,"keys":[113,116,113,114,112,128,115,116,125,117],"samples":[{"created":16410,"paths":4100,"bytes":4937560},{"created":16410,"paths":4100,"bytes":4946212},{"created":16410,"paths":4100,"bytes":4949228}]},"candidate":{"projection":"mixed","total":4096,"ms":[90,83,90,93,83,83,92,95,95,82,89,98,75,86,91,94,74,89,94,89,78,83,86,98,76,89,82,78,82,84,95,90,82,84,89,95,85,101,107,88],"median":89,"p95":98,"max":107,"burst":99,"keys":[96,118,110,117,112,114,101,111,99,114],"samples":[{"created":16410,"paths":4100,"bytes":4943380},{"created":16410,"paths":4100,"bytes":4948632},{"created":16410,"paths":4100,"bytes":4953368}],"toggles":[43,85,43,85,43,86,43,85,43,86],"off":[47,55,52,41,48,50,59,60,48,51,52,48,45,51,54,45,47,51,56,40,49,53,53,46,47,50,56,40,53,51,50,47,48,50,54,45,47,56,50,43],"mixedBursts":[57,97,57]}},
{"dpr":2,"baseline":{"projection":"flat","total":512,"ms":[24,31,36,31,34,29,38,33,30,34,35,31,33,35,32,30,36,33,30,35,27,33,35,36,31,31,29,33,34,33,35,31,34,35,30,31,36,31,32,36],"median":33,"p95":36,"max":38,"burst":38,"keys":[42,45,48,48,46,43,45,51,44,42],"samples":[{"created":2058,"paths":514,"bytes":3517116},{"created":2058,"paths":514,"bytes":3538276},{"created":2058,"paths":514,"bytes":3548268}]},"candidate":{"projection":"flat","total":512,"ms":[24,30,32,35,31,32,38,30,30,36,32,31,36,30,32,35,33,32,38,28,32,32,31,31,33,38,27,35,34,29,37,28,35,29,34,31,35,32,33,34],"median":32,"p95":38,"max":38,"burst":30,"keys":[44,50,47,44,47,48,49,50,42,47],"samples":[{"created":2058,"paths":514,"bytes":3523688},{"created":2058,"paths":514,"bytes":3543620},{"created":2058,"paths":514,"bytes":3553820}],"toggles":[19,19,11,18,13,19,12,18,11,15],"off":[29,35,34,30,31,32,40,31,32,30,32,32,37,34,32,32,32,37,29,32,36,31,34,35,30,36,32,32,30,34,33,32,35,32,31,38,29,52,33,34],"mixedBursts":[29,29,36]}},
{"dpr":2,"baseline":{"projection":"globe","total":512,"ms":[24,32,34,31,32,33,33,33,33,33,33,32,32,35,32,32,35,32,31,34,30,32,35,31,33,33,33,37,31,34,32,31,35,31,37,31,31,33,37,31],"median":32.5,"p95":37,"max":37,"burst":36,"keys":[45,46,62,64,44,61,46,45,47,63],"samples":[{"created":2058,"paths":514,"bytes":3532076},{"created":2058,"paths":514,"bytes":3552648},{"created":2058,"paths":514,"bytes":3556960}]},"candidate":{"projection":"globe","total":512,"ms":[22,33,34,31,32,33,32,34,31,33,36,30,37,30,33,32,35,30,32,37,27,31,36,29,38,30,35,29,34,31,32,37,30,34,33,33,31,37,33,30],"median":32.5,"p95":37,"max":38,"burst":39,"keys":[48,61,43,50,49,57,48,64,46,60],"samples":[{"created":2058,"paths":514,"bytes":3531012},{"created":2058,"paths":514,"bytes":3560260},{"created":2058,"paths":514,"bytes":3565292}],"toggles":[13,26,12,23,17,27,10,26,16,22],"off":[27,32,36,34,32,34,31,34,33,34,35,32,29,37,32,34,32,30,34,36,32,34,33,34,34,33,32,31,34,33,29,37,33,32,33,31,35,33,32,34],"mixedBursts":[24,29,36]}},
{"dpr":2,"baseline":{"projection":"flat","total":4096,"ms":[89,101,101,97,99,100,104,95,98,100,102,100,98,96,106,96,100,104,101,92,101,96,101,98,99,99,100,100,98,101,100,96,100,102,101,97,101,97,104,98],"median":100,"p95":104,"max":106,"burst":110,"keys":[137,129,130,132,131,131,129,130,132,127],"samples":[{"created":16400,"paths":4098,"bytes":4862976},{"created":16400,"paths":4098,"bytes":4871952},{"created":16400,"paths":4098,"bytes":4877436}]},"candidate":{"projection":"flat","total":4096,"ms":[86,105,104,90,98,102,109,110,95,101,107,90,98,103,106,91,98,102,108,110,93,99,109,110,97,101,102,93,98,104,108,109,95,102,107,90,101,103,105,111],"median":102,"p95":110,"max":111,"burst":118,"keys":[118,130,112,130,131,131,128,131,129,144],"samples":[{"created":16400,"paths":4098,"bytes":4870424},{"created":16400,"paths":4098,"bytes":4877180},{"created":16400,"paths":4098,"bytes":4883540}],"toggles":[57,107,57,106,57,107,57,105,57,108],"off":[52,48,55,65,43,50,59,63,42,57,70,57,53,50,47,52,44,57,69,61,45,52,54,66,65,45,58,61,47,51,50,52,48,47,57,64,43,55,47,52],"mixedBursts":[44,96,56]}},
{"dpr":2,"baseline":{"projection":"globe","total":4096,"ms":[76,91,89,100,99,101,99,98,99,79,81,86,84,81,84,87,94,81,85,81,80,83,81,83,80,87,81,86,80,85,87,101,94,83,86,100,95,82,88,98],"median":86,"p95":100,"max":101,"burst":99,"keys":[113,117,113,116,109,115,113,115,108,117],"samples":[{"created":16402,"paths":4099,"bytes":4874364},{"created":16402,"paths":4099,"bytes":4882724},{"created":16402,"paths":4099,"bytes":4882788}]},"candidate":{"projection":"globe","total":4096,"ms":[74,96,83,99,75,89,86,100,94,85,85,100,93,85,89,92,82,86,85,99,73,87,88,96,75,87,86,78,81,87,87,100,94,84,88,98,74,87,91,98],"median":87,"p95":100,"max":100,"burst":101,"keys":[113,132,113,129,114,129,112,133,117,127],"samples":[{"created":16402,"paths":4099,"bytes":4889052},{"created":16402,"paths":4099,"bytes":4895928},{"created":16402,"paths":4099,"bytes":4897372}],"toggles":[50,94,50,97,50,94,50,95,51,95],"off":[45,53,51,45,47,58,48,45,49,53,54,41,48,57,49,46,52,49,53,44,53,49,52,45,46,53,56,40,54,47,54,48,44,55,54,41,52,48,52,45],"mixedBursts":[51,100,55]}}]
```

</details>

# CAELUM-273 · Combined reader and reduced-motion repair

Based on `df37013`. All tests used disposable synthetic fixtures and test authorities.

- **CR-IMPL-04 F06**. The Orca FIFO reducer emits fixed voice, correction, prompt and failure records. Only validated timestamps and enumerated languages survive. Unknown events and clipboard lines are dropped. The consumer checks records again. Code mode suppresses unstructured process output and reports only validated sample counts or a fixed failure. `python3 -B test/dispatch_test.py` passed in both languages, including settings and speech canaries, appended corrections, unknown records, invalid times, duplicate corrections and password prompts. Injecting inert canaries into a disposable copy of the live FIFO path failed verification as expected. No sentinel reached shell output.
- **Native verification**. `LOCAL_READER=code bash test/reader.sh` ran Firefox and Orca on isolated top-level synthetic listener pages. Each language delivered exactly one correction per attempt across three attempts, followed by successful entry without a save or update prompt. Active virtual audio sample counts were 70905, 70904, 70320 (English) and 70940, 70674, 69854 (Mandarin). Audio activity checks do not assess pronunciation. The separate `LOCAL_READER=1` navigation run passed both languages with simulated authorization.
- **CR-IMPL-04 F07 and DR-IMPL-04-F01**. Before repair, switching motion preferences lost pause focus on both surfaces and horizontal touch ended at zero. With `node test/motion.js`, Chromium at 320 × 812 kept visible focus through the switch and continued Tab and Shift+Tab navigation. On real synthetic loopback with emulated touch and controlled time, both list locales reached and retained 10 CSS px through renewal. Chooser endpoints were 41 px in English and 44 px in Chinese. The carrier fits without the number. No animation or new slot fetch occurred during the pan and renewal. Focus, selection, number position and D6 bare list designators stayed intact. Revocation (English) and expiry (Chinese) cleared DOM and accessible values. Only inner reduced-motion panning of the identical authorized elements and slots can reuse the active lease. Changed exposure still requires a fresh check.
- **Regression**. Both browser mounts passed, along with 35 unit tests, eight ticket cases, 32 recovery cases and 18 lifecycle cases. The motion test uses the root list and subpath chooser. No physical touch device or personal build was used.

# CAELUM-273 · D5 compact boarding passes

Base `0698a2dc8b860ef0bfbc0a457ce105612c89f21b`. Updated the D2 OpenSpec presentation delta before implementation. Ran in isolated snapshots using synthetic input only.

## Behavior and evidence

- The list and chooser share one ticket. The visible route starts with flags and codes above independent localities. The accessible name retains localized endpoint roles and the original copy description. The repeat fraction, carrier accent and optional right-aligned number stay fixed. There is no badge or placeholder when the source number is absent. The detail close control stays clickable above the positioned summary.
- The carrier and year occupy one measured strip. Only positive overflow activates an alternating translation with rests at both ends. A native toggle in each affected header pauses that surface. Reduced motion disables autoplay. The strip supports horizontal scrolling in that mode and selection exposes the full static carrier and year in detail. The animation does not clone content or issue live announcements.
- `node test/tickets.js` passed eight Chromium layout cases at 320 × 900 and 1440 × 900, switching languages and resizing in place. The pinned fixture fits on desktop and scrolls its first two carriers on mobile. A separate approved synthetic 58-character carrier overflows at both widths. The test seeks the animation endpoint, checks fixed badge and ticket rectangles, uncut right alignment, unchanged spoken name, absent numbers and stationary short text. It exercises Space, Enter, tap, pause and resume, reduced motion, close and repeat selection through the chooser. Paired screenshots use the same synthetic fixtures and capture both ends of travel.
- Passed 35 unit tests, 32 disclosure and recovery cases, 18 lifecycle cases plus pinned demo, and both ordinary browser mounts. The ordinary runs preceded the local-only close stacking adjustment. Final numbered tests exercised that adjustment. Both isolated reader modes passed again. The real top-level owner session delivered exactly one localized correction per attempt with active English samples 70,816 / 70,985 / 70,181 and Mandarin 70,830 / 70,645 / 69,840. The separate simulated transport verified safe post-revocation Tab speech. Firefox's passive address-bar key remains as described below.

# CAELUM-273 implementation review · repair 3

Base `251b23607a82fd6eba761fc41b18b71c0a68da4c`. Only disposable synthetic approvals, test profiles and loopback listeners. The ticket and map styles were untouched in this repair.

## DR-IMPL-03 F01 and F02 · Temporary code correction

On the base, the first fullwidth paste and Enter produced a Firefox save-password alert and no correction dispatch in either language. The repaired field retains native password masking, identifies a one-time code and supports Enter and the explicit button without submitting a password form. After a successful original-instance probe the empty field's accessible name includes the localized correction and retry instruction. The visual correction stays outside the live region to prevent duplicate speech.

`LOCAL_READER=code bash test/reader.sh` used Firefox 153.9.0esr in normal browser windows with fresh profiles, password manager enabled and native Orca English and Mandarin voices. The isolated reader image has no external network. A loopback HTTP relay carries requests and responses over anonymous pipes to the actual Node owner listener. The top-level page, CSP, authorization, 401, instance probe, confirmation and synthetic data come from that listener. No iframe or simulated permission decisions in this mode. Gecko's window minimum is 500 px. The focused password control was empty and inside the visible 375 × 812 virtual screen after every correction.

The two actual fullwidth clipboard pastes generated zero POSTs. A third, well-formed wrong value was rejected by the listener. Each action dispatched the complete reason and next step once. The repeat used the button. Correct re-entry via Enter in English and the button in Chinese exposed the confirmed synthetic ticket. No save/update prompt appeared in the accessible UI or speech, and neither disposable login store contained a saved login. Firefox retains its closed address-bar key that lets a user manually open password management. The application cannot prevent deliberate saving or external clipboard and reader histories.

An initial diagnostic run detected the disposable synthetic value in Orca's raw clipboard debug trace inside the isolated container. That container was removed. The harness now streams debug events through a FIFO and retains only language and filtered dispatch evidence. No credential is included in the report.

Active 16 kHz virtual samples after each matched dispatch were 70783 / 70942 / 70201 in English and 70478 / 70523 / 69577 in Mandarin. These counts verify non-silent output alongside dispatch text, not a transcription. The separate `LOCAL_READER=1` simulated transport regression also passed safe post-revocation navigation. Chromium covered both mounts and locales at 320 × 812 with real disposable listeners, visible focus outlines, malformed whitespace, correction, timeout, shutdown and expiry. Passed 35 unit tests, 32 recovery cases, 18 lifecycle cases plus demo, ordinary browser suites on both mounts, strict OpenSpec and index guard.

# CAELUM-273 implementation review · repair 2

Base `0ecdc50fbc22643effc353fdf05800cfc0937f7a`. Synthetic fixtures and disposable authorities only. These results supersede the corresponding findings below.

## CAELUM-273-CR-IMPL-02 F03 · Correcting a pasted code

On the base a fullwidth character caused a live listener to be reported as unreachable. Submission now requires exactly 48 lowercase ASCII hex characters before building an authorization header. There is no trimming, case folding or normalization. The empty field receives focus only after the original listener passes a credential-free instance check. A well-formed wrong code still exercises HTTP 401.

At 320 × 812, `node test/recovery.js` covers English and Simplified Chinese on both `/` and `/flights/`. A fullwidth substitution in a valid code, leading and trailing spaces and a short typo produced zero POSTs, no probe credential and no numbers in the DOM or accessible names. Manual correction succeeded. Shutdown, timeout and expiry during the listener check kept the form hidden, restored Year focus and showed independent fallback instructions.

## CAELUM-273-CR-IMPL-02 F05 · One crossing among 4,096 flights

One HND–JFK occurrence alongside 4,095 reciprocal HND–SIN flights made the base mask the entire globe scene. Each hit now records one clipping decision with the existing conservative margin. The canvas switches masks in paint order, preserving strokes, arrows and selected overlays. Viewport clipping remains automatic. Flat projection and all-boundary scenes retain the full mask cost.

Chromium 156.0.8078.4, Apple M5 Pro, 1360 × 900. Run `ATLAS_URL=<ordinary-synthetic-root> DPR=1 node test/width.js` and repeat at DPR 2. Milliseconds to the frame after paint submission are a browser proxy. Settled columns show median / p95 / max over 40 changes. Keys show median / max over ten alternating native Home and End inputs spaced 100 ms after settling. Each five-input burst coalesced into one final Thick paint. No settled or spaced change was lost.

| DPR | Scene | Flights | Base settled | Repair settled | Base keys | Repair keys | Burst |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | mixed | 4096 | 188 / 202 / 207 | 65.5 / 70 / 73 | 216 / 230 | 80 / 84 | 195 → 74 |
| 1 | flat | 512 | 32 / 38 / 49 | 32.5 / 37 / 38 | 46.5 / 51 | 32.5 / 48 | 32 → 33 |
| 1 | globe | 512 | 32 / 38 / 39 | 33 / 36 / 37 | 45.5 / 51 | 45 / 51 | 29 → 34 |
| 1 | flat | 4096 | 66 / 71 / 71 | 66 / 72 / 73 | 87 / 99 | 95.5 / 101 | 69 → 67 |
| 1 | globe | 4096 | 63 / 70 / 75 | 65 / 71 / 72 | 89.5 / 99 | 89 / 98 | 67 → 72 |
| 2 | mixed | 4096 | 507.5 / 533 / 540 | 93.5 / 101 / 102 | 545.5 / 550 | 115 / 116 | 519 → 92 |
| 2 | flat | 512 | 33 / 37 / 38 | 33 / 36 / 40 | 60.5 / 66 | 45.5 / 54 | 30 → 29 |
| 2 | globe | 512 | 33 / 37 / 39 | 33 / 39 / 54 | 47 / 59 | 45 / 50 | 33 → 29 |
| 2 | flat | 4096 | 99.5 / 105 / 109 | 99 / 102 / 104 | 129 / 136 | 128.5 / 133 | 106 → 108 |
| 2 | globe | 4096 | 84 / 95 / 98 | 88 / 101 / 102 | 116.5 / 128 | 113 / 130 | 99 → 99 |

The mixed scene preserved 4,096 ordered picks at all stops, totals, selection and slider focus. It retained 4,100 stroke and glyph paths without new Path2D construction. Collected DPR 2 JS heap measured 4,925,220 / 4,933,440 / 4,936,456 bytes at warm-up and cycles five and ten, excluding native canvas memory. A separate mixed run selected HND–JFK and rotated JFK behind the limb. At Thin and Thick, both DPRs showed selected ink within four CSS pixels of the limb, a nine-pixel halo and a filled selected arrow. Before marker paint, no route pixels changed beyond the two-device-pixel antialiasing allowance.

## Repair 2 regression gates

Passed 35 tests via `npm test`, 32 recovery and disclosure cases, 18 lifecycle cases plus pinned demo checks, and ordinary Chromium suites at both mounts. `LOCAL_READER=1 bash test/reader.sh` passed in isolated Firefox and Orca with simulated number transport and a syntax-compatible synthetic input. Safe post-revocation speech produced 66,357 English and 75,715 Chinese active samples. Chromium separately used real disposable synthetic listeners. Index guard and strict OpenSpec validation passed. No personal data or real grants were used.

# CAELUM-273 implementation review · repair 1

Base `a1163f1b39a8c4b3063cbb1c743adf77286f1002`. All runs used generated data, disposable synthetic authorities and new loopback listeners. These results supersede the initial review below.

## Findings

- **CAELUM-273-IMPL-F01** — Removed the numbered exception from the kilometre-suffix carrier adapter. Separate synthetic approvals now produce identical groups and counts for NH placeholders, an explicit SQ override and an explicit NH label overriding an unknown prefix. The unknown ZZ prefix with a missing carrier fails with CARRIER in both workflows.
- **CAELUM-273-IMPL-F02** — At 320 × 812 the authenticated page requested zero slots when none of the 32 mounted tickets intersected the viewport. Requests account for clipping by scroll containers, focused accessible items and selected detail. Only choices qualify while the chooser is open. Scroll, resize, focus and view changes invalidate old work. The client rechecks presentation before committing. `test/recovery.js` compares requested keys with DOM captions and accessible names, including nested lists, offscreen focus, delayed responses and new exposures after revocation.
- **CAELUM-273-DR-IMPL-01-F01 and CAELUM-273-IMPL-F03** — Reproduced the dead sign-in and countdown with a selected ticket on the base at 320 px in both languages and both mounts. Stopping the actual listener now clears numbers and accessible names, hides the form and countdown, restores visible focus, preserves safe ticket selection and directs the owner to the launch terminal. A typo or transient timeout permits manual retry only after checking the original listener instance without sending credentials. Unreachable, denied and expired states terminate access. No automated grant, build or fallback launch occurs.
- **CAELUM-273-IMPL-F04** — The handoff contains generation-bound verification and launch commands. Only the successfully bound listener prints its address. Missing or superseded generations fail even for identical six-file digests. Occupied port and stale startup tests produced no address. Number-only revocation preserved independent verified access.
- **CAELUM-273-DR-IMPL-01-F02 and CAELUM-273-IMPL-F05** — A convex globe contains the segments joining interior vertices. Check each projected run once per scene and skip the costly antialiased canvas circle clip only with a conservative margin for halos, glyphs and the polygonal limb. Boundary and flat scenes keep their clip. No extra raster cache or retained per-input geometry. Near-limb scenes may still incur the previous cost.

## Regression evidence

`npm test` passed 35 tests. `node test/local-browser.js` passed 18 live lifecycle cases and the demo checks. `node test/recovery.js` passed 20 cases across both mounts and languages, including an actual stopped listener and controlled browser clock. Both ordinary `test/browser.js` runs passed on `/` and `/flights/`, including keyboard, touch, clipping, wrapping, paging, focus fallback and blocked external traffic.

`LOCAL_READER=1 bash test/reader.sh` passed in isolated Firefox ESR and Orca with simulated number transport. The reader dispatched the localized width and synthetic number. After revocation, safe Tab speech matched in English and Chinese with 66,468 and 75,835 active audio samples. The mock server can report a closed pipe on cancelled requests. Chromium separately exercised the real loopback workflow. Already observed material and native reader history cannot be withdrawn.

## Matched timings

Chromium 156.0.8078.4 on Apple M5 Pro, 1360 × 900 CSS px. Run `ATLAS_URL=<synthetic-root> DPR=1 node test/width.js` and repeat at DPR 2 for both renderers. Milliseconds to the frame after paint submission are a browser proxy. Each row gives median / p95 / maximum for 40 settled changes, median / maximum for ten real alternating Home and End keys spaced 100 ms after settling, and the final five-input burst. Reviewers measured base DPR 2 dense globe medians of 519.5 and 523.5 ms. This paired run measured 502 ms before and 85 ms after.

| DPR | View | Flights | Base settled | Repair settled | Base keys | Repair keys | Burst |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | flat | 512 | 33 / 37 / 37 | 32 / 38 / 38 | 45 / 51 | 43.5 / 48 | 33 → 33 |
| 1 | globe | 512 | 32 / 37 / 44 | 33 / 37 / 37 | 62.5 / 67 | 45.5 / 50 | 40 → 31 |
| 1 | flat | 4096 | 65 / 73 / 74 | 64.5 / 74 / 75 | 82.5 / 97 | 97 / 100 | 73 → 69 |
| 1 | globe | 4096 | 200 / 206 / 213 | 63 / 72 / 75 | 217 / 236 | 95 / 99 | 200 → 70 |
| 2 | flat | 512 | 32 / 39 / 39 | 33 / 37 / 39 | 60 / 64 | 60.5 / 64 | 31 → 33 |
| 2 | globe | 512 | 80 / 87 / 88 | 33 / 38 / 38 | 110.5 / 117 | 48.5 / 62 | 94 → 35 |
| 2 | flat | 4096 | 99 / 104 / 112 | 99 / 106 / 106 | 126 / 134 | 128.5 / 136 | 109 → 107 |
| 2 | globe | 4096 | 502 / 522 / 530 | 85 / 96 / 100 | 544.5 / 549 | 120 / 130 | 517 → 98 |

Every key preserved slider focus and painted the requested selected width. The burst yielded one final Thick paint. Ordered picks at all three widths, final keyboard selection, totals and selection passed. Live stroke and glyph counts held at 514 for 512 flights and 4,098 flat or 4,099 globe for 4,096 flights. Path construction counts did not increase across ten cycles. Repaired DPR 2 dense globe JS heap after collection was 4,838,152 / 4,862,696 / 4,862,760 bytes at warm-up, cycle five and cycle ten. Native canvas memory is excluded. Raw timing arrays and screenshots accompany the local handoff.

# CAELUM-273 flight display review

Implementation starts at approved spec commit `0be0deb55c1511cf314718c6b40f71b842eb34c3`. All observations below use synthetic data and disposable local workspaces. No previous preview or personal data was used.

## Reproduction and results

- Run `npm test`. All 33 tests passed under Node v27.0.0-alpha.0.0.0. This includes the original 30, plus number projection, scope and listener tests. The new tests create their own mode-0700 workspaces and independent synthetic approvals. The two public number canaries produced identical six-file bytes across both import paths and row orders.
- `test/numbers.test.js` decodes the two JSON arrays in the spec once. It checks six numeric code-point positions and six literal backslashes, then rejects all 21 cases in both orders on direct and mapped paths, separately for eligible and excluded rows (168 runs). It checks the 12-slot order, absent column, exact, padded and blank compatible families, conflicting spellings, future and cancelled omissions. Existing directed and privacy suites cover changed evidence, same-day distinct legs, schema and aggregate limits.
- Use the clean-copy browser instructions below separately at `/` and `/flights/`. Both runs passed with the fixed ordinary example. Tests include the same antimeridian points at all three widths, touch and keyboard changes, map failure after slider, reset and outside focus, keyboard return to the list, long and matching city names, region fallback, repeated and reciprocal selection, paging, globe clipping, both languages, and a blocked external network. The public root inventory SHA-256 was `a6cb08a5209932de8bbf25557d3fafd99f153133e0e35753a9758c82ec66ab56`.
- With Playwright available, run `node test/local-browser.js`. All nine owner cases passed at each mount (desktop English and 320 px Chinese), plus the separate synthetic demo, missing number and hidden-flag checks. The browser used disposable source values and synthetic grants. Independent runs revoked access before selection, paging, chooser opening and language switching. Checks covered quiet renewal, idle removal, stalled and delayed responses, manual re-entry, pagehide/pageshow and expiry. DOM, accessible names and storage were checked after clearing. The independent listener still served the verified number-free generation after removal of number permission and denied the view route.
- The controlled browser clock starts at minute 14 and advances to minute 16 for expiry. A separate mocked server clock accepts minute 14 and refuses the exact deadline and subsequent retries. Tests reject wrong host, foreign origin, missing credentials, challenge replay, altered evidence and grants, same-size output mutation, failed replacement and old links. There is no automatic build, grant or fallback to demo. OS suspension and browser history caches are represented by lifecycle events, not a physical machine sleep.
- `bash test/reader.sh` passed on the existing network-isolated Firefox ESR and Orca image at 375 px. There were 41 matched utterances with audio, including pages 33, 65 and 97 and return visits in each language. `LOCAL_READER=1 bash test/reader.sh` used the actual client with a simulated local number transport in that image. AT-SPI exposed the permitted number on the focused ticket. Orca dispatched the synthetic number and the localized Thick value in both languages. The harness exercised native arrows and keypad repeat around revocation. After scrub, Tab produced safe speech with 66,369 active English samples and 75,835 Chinese samples at 16 kHz. Native reader history and previously delivered speech cannot be erased. Chromium separately exercised the real loopback protocol.
- Screenshot pairs were captured from the ordinary and demo listeners at 1440 and 320 CSS px, English and Chinese, DPR 2. Files supplied separately follow `{atlas,tickets}-{en,zh-CN}-{1440,320}.png`. The mobile crop begins at the map key. Flags are system emoji and glyphs vary by platform.

## Width latency and retained geometry

Run `ATLAS_URL=<synthetic-root> DPR=1 node test/width.js` and repeat at DPR 2. Chromium 156.0.8078.4 on Apple M5 Pro, 1360 × 900 CSS px. Milliseconds span input through the frame after paint submission. This is a browser frame proxy, not display hardware timing. Ten cycles of Thin, Standard, Thick, Standard completed with no dropped settled inputs. The five-event burst coalesced four intermediate changes and ended on Thick. All three stops yielded identical ordered endpoint picks. The slider retained focus, totals and selection held, and keyboard selection reached the final candidate.

| DPR / projection / flights | Median ms | p95 | Max | Burst | Paths including glyphs | JS heap bytes after GC at warm-up / 5 / 10 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 / flat / 512 | 32 | 37 | 38 | 29 | 514 | 3492436 / 3515264 / 3523052 |
| 1 / globe / 512 | 32 | 37 | 40 | 34 | 514 | 3510836 / 3533776 / 3540020 |
| 1 / flat / 4096 | 65 | 73 | 74 | 64 | 4098 | 4820372 / 4844760 / 4849584 |
| 1 / globe / 4096 | 196.5 | 205 | 209 | 197 | 4099 | 4838568 / 4862528 / 4865484 |
| 2 / flat / 512 | 32 | 38 | 39 | 34 | 514 | 3492340 / 3515184 / 3524108 |
| 2 / globe / 512 | 79.5 | 88 | 90 | 65 | 514 | 3511020 / 3533984 / 3541364 |
| 2 / flat / 4096 | 99 | 105 | 107 | 93 | 4098 | 4821204 / 4845088 / 4849480 |
| 2 / globe / 4096 | 505 | 527 | 530 | 495 | 4099 | 4837600 / 4861980 / 4864936 |

Path constructor and painted-object counts stayed constant through each run. Heap samples include the test harness and exclude native canvas storage. At maximum density the DPR 2 globe visibly lags continuous input. Its worst frame took 530 ms. Coalescing prevents a backlog but does not remove raster cost. The range remains operable and the final selection and picks were correct.

<details><summary>Settled frame samples in milliseconds</summary>

```text
1 / flat / 512  17,32,34,34,32,34,29,31,33,37,31,31,32,36,36,32,31,32,31,38,27,31,32,32,31,34,37,32,30,35,31,38,28,33,32,32,31,33,35,34
1 / globe / 512  38,32,32,31,32,35,32,37,32,36,25,33,36,32,32,32,40,31,32,30,28,37,34,35,26,35,33,32,32,35,34,30,34,37,29,35,32,31,32,32
1 / flat / 4096  53,64,73,62,62,73,63,63,67,68,63,68,64,66,73,61,62,74,65,62,58,70,64,67,65,69,70,62,60,74,63,63,68,66,64,66,67,66,64,67
1 / globe / 4096  183,194,208,187,189,202,199,198,188,187,194,200,196,191,185,186,204,202,195,203,193,194,209,200,196,202,203,196,198,202,201,197,200,195,195,205,196,201,203,192
2 / flat / 512  26,27,34,32,33,31,36,35,27,35,30,34,36,32,32,32,32,38,28,38,27,32,36,32,31,37,31,31,32,34,39,27,34,34,30,34,31,37,31,30
2 / globe / 512  73,90,76,87,79,83,83,85,83,74,67,84,79,65,68,65,71,80,88,80,76,64,73,79,86,81,86,77,90,79,79,88,78,88,83,82,78,84,88,76
2 / flat / 4096  90,98,101,99,95,103,101,99,99,105,97,97,99,103,102,97,97,105,97,96,94,102,101,99,95,107,92,103,101,96,97,102,95,105,97,102,98,104,96,101
2 / globe / 4096  509,503,522,527,499,501,523,527,496,500,507,510,494,502,509,508,508,510,530,495,497,501,503,508,496,499,518,500,501,496,510,508,495,504,508,506,501,493,509,511
```

</details>

# CAELUM-262 directed flight atlas review

D11 builds on `cda22747c2e55ddc11c9595bf84bbf094e994de2`, which passed CR-IMPL-04 and DR-IMPL-04. Specification base `18cb8e3f02e35620b782fbdc76700617ee65fa48` passed both SPEC-04 reviews. D9 supersedes the earlier mileage proposal. The old unordered-pair inventory and interaction evidence cannot validate v2. The migration table in `openspec/changes/show-directed-flight-legs/design.md` records the affected predecessor requirements. Independent code and design acceptance remain open.

## Reproduce in a clean copy

Use the committed tree in a separate directory to avoid revoking a running review preview. No personal data is needed.

```sh
npm ci
npm run guard
npm test
npm run build -- --input examples/demo.csv
npm run verify
npm run preview
```

The root preview is http://127.0.0.1:4173/ by default. For the second pass, stop that process, build with `npm run build -- --input examples/demo.csv --base /flights/` and restart preview. Open http://127.0.0.1:4173/flights/. The development command `npm run dev` independently serves only the pinned demo at http://127.0.0.1:5173/.

The optional browser harness uses a separately available Playwright package and Chromium. Point NODE_PATH at the directory containing the Playwright package if it is outside the project. Set CHROME to the Chromium executable if it differs from Playwright's default. With a synthetic preview running in another terminal, run `npm run test:browser` at the default root or `ATLAS_URL=http://127.0.0.1:4173/flights/ npm run test:browser` for the subpath. It checks the actual preview before intercepting only the public JSON response with synthetic acceptance fixtures. Never run against private data.

## Synthetic verification

The clean copy used Node v27.0.0-alpha.0.0.0, npm 12.1.0 and an offline npm cache. Both guides use the same six-column v1 mapping. On each mount, profile, direct and mapped builds and verify succeeded. Recursive file comparison found identical bytes for atlas.css, atlas.js, index.html, locale.js, notices.txt and routes.json. The pinned demo has 13 flights, 11 directed routes, 76,890.10 km including estimates and 8 airports.

| Mount | Direct and mapped SHA-256 inventory |
| --- | --- |
| / | `12e25b4c643827deea4f881c25d23d008cd3c5013b248b47403ce490bdc12bcd` |
| /flights/ | `affa1ed6e0d452a180ea5036631b0d77f95bbac1b700fb483e720c5c1fd96d8c` |

- All 30 Node tests passed, including 7 import, 7 directed and 16 privacy cases. The suite covers UTC and status rules, exact private evidence, scoped synthetic carrier authority in a disposable copy, pinned references, decimal and count budgets, equivalent six-file assets, tampering even with rewritten hashes, interrupted builds, permission failures, generation revocation, blocked URLs, links, Git and canaries. The ordinary CLI accepts no review credential.
- Git guard and all three strict OpenSpec changes passed. On the D11 base, GitNexus rated draw, paint and orient high risk across map construction, recenter and zoom. The refreshed graph rated the complete change critical across 22 flows. Unresolved harness and UI dependencies were checked directly. Full-text indexing was unavailable.
- Chromium 156.0.8078.4 with Playwright 1.64.1 passed both mounts. The harness checks the pinned synthetic response, intercepts additional synthetic fixtures, and blocks external requests. English and Simplified Chinese coverage includes exact and encoded fragments before the bundle, Back and Forward focus, single fetch, delayed selection loss, localized failure and retry, and canvas fallback.
- At desktop, 375 and 320 CSS pixels the tests exercise mouse and touch wrap, zoom, recenter, rotation, drag release, scrolling, list activation and focus return. Five synthetic NZ occurrences across the date line give 52,520.00 km, two directions and five separately selectable paths on both sides of the cut. A sixth estimated flight changes the total to 52,522.00 km. Removing it clears its selection and qualifier. The short-run unit test checks the 24-pixel and four-pixel thresholds, clipped globe and flat-map zoom. Interpretation of direction remains available as text.
- CR-04 F04 and F05 cover PDX and PWM, LGW and LHR, MLA and GUM in both directions and locales. Both roles retain place and code. Public place audit and provenance are in NOTICES.md. The pinned catalog SHA-256 is `44f702fdb82941db2d1f7da397e9983ec6ef73716b5625dd0fa144c6dca5ba06`.
- Each 320-pixel run at device scale 2 enumerated the full list, chooser and group summaries in pages of up to 32, including 511, 512, 4,095 and 4,096 flights. Both projections and list-only fallback were exercised. Touch and keyboard activation sampled the boundaries and last page. The harness checks pressed state, unchanged totals, candidate cancellation and stale option removal. Excess counts and amounts showed recovery without drawing any paths. Exact filtered totals distinguished 90,071,992,547,409.90 and 90,071,992,547,409.91 km.
- Eight groups of 512 and 4,096 singleton groups rendered 4,096 core strokes each. The browser instrumentation counted Path2D cores separately from arrows and outlines, then traced selected fragments. Across zoom in, zoom out and recenter, measured synchronous handler times ranged from 13 to 35 ms across both mounts. Post-GC JavaScript heap rounded up to 8–9 MiB including test probes. These measurements exclude compositor latency and native canvas memory. They describe this synthetic environment only.

## D11 CR-IMPL-01 F01 · Focus after a late drawing failure

On `f7aebfe551458dc4e504a872b0a400512abb80bb`, keyboard focus fell from the open carrier summary to the document body in both languages when a resize triggered a canvas failure. The selection survived. The new regression fails on that base at the post-resize focus assertion. The handler now checks both the chart and external key before hiding either. GitNexus rated this repair high risk across nine flows. Both browser runs passed all twelve focus cases in total.

Run the browser command above for each mount. The lateMapFocus test chooses a flight, opens the disclosure by keyboard at 320 CSS pixels and forces the next stroke to fail while resizing to 330 pixels. For English and Chinese it checks the summary, globe control and Reset. Focus moves to Year from either disappearing region and stays on Reset otherwise. Each case checks visible keyboard focus fully inside the viewport, a localized fallback, hidden chart and key, the retained selection and detail, and keyboard selection of a second flight without a totals change. The palette and geometry are unchanged. The visual comparison and reader recordings below remain evidence for the D11 base.

## D11 visual checks

Use the synthetic preview commands above. Open the airline disclosure with Enter, inspect codes and names, switch languages and traverse history. Filter to NH to see the inline key. Select one flight and check the ivory contour around its blue core. Switch to NZ on the flat map to check both parts of the gold route. The neutral entry and fallback determinism are covered by Node tests. Public carrier codes alone determine colour. Hues can repeat, so the list, chooser and detail retain the carrier name.

- Chromium checked both projections at 320 and 1,360 CSS pixels with device scales 1 and 2. The tests inspect actual canvas pixels, disclosure focus, Space, touch, locale history, single fetch, the pressed row and unchanged totals. The 24-pixel arrow test includes the four-pixel gap beyond the rounded casing, using bounding radii of seven and eight CSS pixels.
- An offline synthetic comparison used identical 99-flight, 24-airport networks with eight carriers and one carrier, plus three outbound and two inbound NZ flights across the date line. The base and candidate screenshots use 1,440 × 960 at 1× and 375 × 812 at 2×, in Chinese, with and without selection. Each fixture was built and verified separately. No screenshots or fixture CSVs enter the inventory.
- Across 48 additional views at 320 and 1,440 pixels, both scales, modes and selection states, the minimum median sampled contrast was 7.53:1 for ordinary cores, 4.55:1 for muted cores and 15.56:1 for selected ivory edges. Sample opaque colour pixels against the darkest opaque neighbour within three CSS pixels along either axis. The key text and background compute to 13.96:1. These measurements describe local contrast at the outer edge. The light carrier core can have low contrast against the adjacent ivory. They do not guarantee separation of overlapping paths or every antialiased pixel.
- Chromium emulated grayscale, protanopia, deuteranopia and tritanopia at 320 pixels for both projections before and after selection. The contour, stroke width, arrow shapes and text remain available even when colours converge. These simulations supplement independent visual and assistive review.

## Implementation review repairs

Run these checks from a clean copy with dependencies installed. The owner tests create and delete their own isolated synthetic workspaces. They invoke the production CLI on unmerged CSVs.

```sh
node --test --test-name-pattern='owner CLI|owner offline|explicit numeric|quoted padding|unknown private carrier' test/privacy.test.js
npm run guard
openspec validate --all --strict
```

- CR-IMPL-03 F01 reproduced the suffix adapter accepting an unknown name on the base. The new test runs 30 separately authorized synthetic production CLI cases across direct, mapped and 公里 imports with NH372. Aéro Exemple, Northstar Air, Ltd. (CSV quoted), ??? and N/A each produce only the safe CARRIER diagnostic and fail verification. Empty and whitespace-only fields use Unspecified on direct and mapped paths. Only the suffix adapter accepts those fields and the explicit placeholders `--` and `—` for NH fallback. Both 98 and 星河航空 still resolve to 98 on all three paths. Each successful build checks group attribution, verifies all six assets, scans for private tokens and compares bytes across equivalent results.
- Repair 3 reran offline install, Node tests, profile, build, verification, guard and strict OpenSpec validation. On both mounts, recursive comparisons of the candidate direct and mapped demo outputs against a clean build of the repair base found identical six-file inventories. The same six files served by each preserved synthetic preview also matched. Repair 3 left the UI unchanged. D11 reran the browser and reader suites.
- CR-IMPL-02 F01 compares six files across separately authorized direct, mapped and 公里 imports. Both 98 and 星河航空 resolve to 98 despite an NH prefix. Empty input permits trusted prefix lookup. Unknown codes and labels and duplicate grants for one label block the build.
- CR-IMPL-02 F02 exercises quoted, padded flight numbers in both input orders. Direct and mapped builds retain the approved pair once plus one distinct same-day flight. Removing padding on either or both copies invalidates the old evidence. Fresh matching evidence for two trimmed copies gives identical output.
- CR F01 covers independent direct and mapped reservations, a synthetic Z0 / 示例航空 grant, a mapped alias, an unused entry and byte-identical output. Replaying a spent request, changing its source, supplying a missing, foreign, conflicting, ambiguous or shadowing grant, or invoking ordinary verification fails. Deleting or changing the grant also blocks an already running preview. Local authority stays in the protected workspace.
- CR F02 exercises exact and complementary raw records in both permutations with a separate same-day flight. Verified counts are two with approval and three after moving one member to a different day. Stale changes, extra ambiguous copies, missing decisions and contradictory status fail before exclusion. The offline adapter test covers unmodified evidence, approved airport names, time padding and explicit km suffixes.
- CR F03 checks literal Valletta and Hagåtña in both directions and languages independently of the reference file. The assertions cover visible buttons, accessible names, detail and dismissal labels.
- DR F02 separates the 512-flight group ceiling from the 4,096-flight collection ceiling. Both locales were checked at 320 pixels with distinct guidance, no partial output, no drawing and restored Year focus after a valid retry. Generic transport and validation failures omit both ceilings.

## Isolated screen reader

Run the following only in a clean synthetic checkout with the local reader image already available. The harness checks the synthetic route payload digest. It runs Firefox ESR and Orca with an AT-SPI verified 375 × 812 frame. It uses the image's virtual audio sink. No host accessibility or audio settings are needed.

```sh
bash test/reader.sh
```

Keep reader output local and outside any release or Git staging. The harness checks focus, matches Speech Dispatcher phrases within each required announcement’s WAV time window, checks for non-silent PCM after dispatch, and prints recording hashes. It waits for buffered trace output before matching. These checks establish dispatched words and audio activity. They do not independently transcribe the audio or certify every screen reader.

Firefox ESR 153.9.0, Orca 48.1 and Speech Dispatcher 0.12.0 passed the English 375 × 812 regression on the D11 base before the focus repair. The synthetic routes.json SHA-256 was `a1ac9bdf95d0a2f102525fcd82a9bef00a577c4a7030be581ba7009874c37d0c`. The harness verified committed Year 2022 twice and checked the focused outbound toggle before selection. The English baseline covers the scenarios below. Both languages also ran the native paging regression.

| Step | Focus and spoken result | Dispatch offset | WAV SHA-256 prefix |
| --- | --- | --- | --- |
| A | Close identified From HND Tokyo, To SIN Singapore, 2022 and All Nippon Airways without mileage | 0.401 s | b7e2b22b205f |
| B | Airport retained focus, selection removed, one flight and one direction, 6,300.00 km | 1.891 s | 2ef52912706f |
| C | Airline retained focus, empty result and reset guidance | 1.892 s | 6a7a839f7b08 |
| D | Retry with availability and recovery guidance after HTTP failure | 0.411 s | 42cf159197d9 |
| F | Retry with recovery guidance after malformed JSON | 0.410 s | 838ebced57e7 |

Both retries returned focus to Year. Independent reviewers should check spoken labels, the distinction between flights and group totals, directional readability, privacy and release integrity using only synthetic fixtures. The workflow assumes a trusted local checkout and private manifest. No publication or archival is included.


### DR-IMPL-02 F01 and CR-IMPL-02 F04 native page announcements

The paging harness verifies the pinned demo hash before answering the reader's loopback data request with 99 synthetic year groups. Each disposable container runs as UID 10001 without networking, mounts, published ports or capabilities. The local image supplies Firefox, Orca, Speech Dispatcher and eSpeak NG with Mandarin. The dispatcher reported en-us and zh-cn. Native Tab or Shift+Tab navigates to Next and Return activates it. Each of 18 page turns dispatched the localized range and total exactly once together with the first new entry. On 18 Tab then Shift+Tab revisits the ordinary entry name was dispatched once without the range. AT-SPI verified the focused name and vertical visibility. All 36 windows had active virtual audio following dispatch. The script runs the two paging containers in parallel after the baseline and removes all three. Chromium also checked that the range remained in the pager and that the selection summary and totals stayed unchanged on both mounts at 320 pixels.


| Surface and action | English offsets in seconds for 33–64, 65–96, 97–99 | Mandarin offsets in seconds for the same ranges |
| --- | --- | --- |
| Flights turn | 0.432, 0.435, 0.390 | 0.433, 0.409, 0.371 |
| Flights revisit | 0.389, 0.382, 0.385 | 0.380, 0.368, 0.377 |
| Group distance turn | 0.467, 0.426, 0.397 | 0.446, 0.413, 0.384 |
| Group distance revisit | 0.402, 0.400, 0.407 | 0.394, 0.405, 0.393 |
| Chooser turn | 0.416, 0.397, 0.395 | 0.422, 0.419, 0.389 |
| Chooser revisit | 0.385, 0.375, 0.395 | 0.380, 0.379, 0.374 |
