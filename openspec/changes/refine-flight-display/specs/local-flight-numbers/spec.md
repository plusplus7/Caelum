# Local flight numbers

## Purpose

Allow a reviewed local view of source flight numbers while keeping ordinary atlas distribution free of those numbers.

## ADDED Requirements

### Requirement: D3 closed ordinary release

Ordinary direct and mapped builds, previews, dev and existing owner builds SHALL retain the closed six-file v2 contract. No flight number data, number lookup, private identifiers, finer dates, times, order evidence or approval material SHALL enter these assets or responses. No public control or client option SHALL enable number access.

#### Scenario: Public noninterference
- **WHEN** only private number values change without changing eligibility, duplicate outcomes or groups under fixed build conditions
- **THEN** all six files remain byte-identical, public validation rejects extra fields and every ordinary server denies the number route
- **AND** no source canary appears in filenames, diagnostics, logs, browser storage, DOM, accessible names or network responses of ordinary sessions

### Requirement: Explicit isolated authority

Real numbers SHALL require a fresh, single-use, separately number-authorized owner review in an isolated workspace and a restricted loopback session. Existing carrier authorization alone SHALL never suffice. Every request SHALL require current review, integrity, generation and session authority. Numbers SHALL stay in memory and out of persistent output.

#### Scenario: Refusal and revocation
- **WHEN** approval is missing, replayed, revoked or mismatched, evidence or output changes, a replacement fails, or an unauthorized client requests data
- **THEN** no such request receives numbers, including requests to a previously running invalidated session
- **AND** invalidated sessions cannot revive by restoring old files or retrying an old grant

#### Scenario: Synthetic demonstration
- **WHEN** an explicit local demo runs on its pinned synthetic source with present and absent numbers
- **THEN** it identifies itself as synthetic in both locales, accepts no owner input or arbitrary replacement, needs no real grant and writes no release

### Requirement: Evidence before display

Direct and mapped imports SHALL preserve existing status, date, review, carrier, multiplicity and conflict rules before eligibility and display. Only an eligible resolved occurrence's own reviewed source number MAY appear. No value may be reconstructed from a group, carrier, rank, timetable or another flight.

#### Scenario: Repeated legs
- **WHEN** distinct eligible legs share a directed group, including same-day legs distinguished by accepted evidence, identical numbers on different days and missing numbers
- **THEN** each retains one separately selectable occurrence with its own number or no number field, label or placeholder
- **AND** reordering input preserves the displayed multiset and stable copy assignment without revealing chronology or reducing the count

#### Scenario: Decisions bound to evidence
- **WHEN** exact repeats or compatible records have matching reviewed decisions
- **THEN** each approved family contributes once using only reviewed nonconflicting evidence
- **WHEN** a day, status, number, multiplicity or other evidence changes
- **THEN** stale decisions cannot apply, unresolved ambiguity or conflict blocks before exclusion, and independently established distinct flights remain separate after fresh review
- **AND** excluded rows never supply a displayed number, only departure year is exposed as travel time and measurements remain group-only

### Requirement: CR SPEC-F01 exact source spelling and rank

Scoped display SHALL validate original decoded fields before general trimming, transforms, merges or exclusions. Strip only outer U+0020 spaces. Absent, empty and space-only fields mean missing. Otherwise require a full-string match of `[A-Za-z0-9]{2}[ ]?[0-9]{1,4}[A-Za-z]?` with no trailing newline. Preserve case, zeros and internal space. No Unicode normalization, case folding, substitution or numeric conversion is allowed for display.

#### Scenario: Literal rank oracle
- **WHEN** direct and mapped synthetic imports each run forwards and backwards with one group on distinct eligible days containing JSON strings `["nh01a","NH2"," NH 0001A ","NH10","NH01","NH01","","   ","NH01A","NH01a","N12","NH0"]`, plus cancelled and future legs on other days with `NH91` and `NH92`
- **THEN** ranks 1 through 12 display exactly `["N12","NH 0001A","NH0","NH01","NH01","NH01A","NH01a","NH10","NH2","nh01a",null,null]` in both languages, with neither excluded leg present
- **AND** compare stripped strings lexicographically by unsigned ASCII byte, shorter prefix first, missing last. Assign consecutive one-based copy ranks to equal values without a source-order or time tie-break. Null here means an empty slot object with no number property, caption, placeholder or speech
- **AND** a separate otherwise valid source without a number column yields only empty slots in all four runs

#### Scenario: Reviewed duplicate spelling
- **WHEN** all four runs above are repeated on isolated approved synthetic families on separate eligible days within one group, with exact pair `["NH7","NH7"]`, compatible padded pair `[" NH 07a","NH 07a "]` and compatible blank pair `["","NH8"]`, matching all other evidence
- **THEN** the entire output is `["NH 07a","NH7","NH8"]` with ranks 1–3. Each approved family must have at most one distinct nonblank stripped spelling
- **AND** a same-flight pair differing only by case or internal spacing such as `["NH7","nh7"]` or `["NH 7","NH7"]` still blocks as conflicting nonblank evidence even with a compatible decision. No first-row preference or change to the private distinctness rules is allowed

#### Scenario: Malformed evidence
- **WHEN** the fixture `["N1","N 1","NH  1","NH12345","NH1AA","NH-1","NH1!","NH1\n","\t","NH\t1","NH1\r","\u00a0NH1","ＮＨ1","NH１","NH1\u200b"]` is decoded exactly once as JSON
- **THEN** independently assert these zero-based (array index, code-point offset, scalar) triples before CSV encoding, using numeric expectations independent of the parser and validator. Require (7,3,U+000A LF), (8,0,U+0009 TAB), (9,2,U+0009 TAB), (10,3,U+000D CR), (11,0,U+00A0 NBSP) and (14,3,U+200B ZWSP). No value contains U+005C
- **AND** separately decode `["NH1\\n","\\t","NH\\t1","NH1\\r","\\u00a0NH1","NH1\\u200b"]` once. Assert literal U+005C at offsets 3, 0, 2, 3, 0 and 3 respectively, followed by literal escape text. Never unescape again
- **WHEN** each element of both arrays is separately inserted as a quoted field preserving exact scalars in direct and mapped sources, each forward and reversed, independently on an eligible and an excluded row
- **THEN** scoped preparation for display fails closed with a generic local review reason, no partial output, raw echo, identifying location or diagnostic marker. Retain original evidence privately for fresh review. Ordinary import behavior stays unchanged

### Requirement: CR SPEC-F02 and DR-SPEC-01-F02 live owner authority

An owner process SHALL expire after 15 minutes from launch without extension. A visible, focused page SHALL retain numbers for at most five seconds from the start of a successful authorization request, capped by process expiry. Every new application-controlled disclosure SHALL require its own fresh current authorization even within that interval. The client SHALL fail closed on timeout, uncertainty, suspension, expiry or denial.

#### Scenario: External revocation during active use
- **WHEN** an owner page shows numbered tickets and detail and approval is removed externally without browser input
- **THEN** while foregrounded, recheck at least every two seconds and clear on failure or by the five-second deadline even if a response hangs. No grace period follows expiry
- **AND** in independent runs revoke immediately before selecting a previously unopened flight, opening an overlap chooser, paging either list, switching locale, filtering, moving DOM focus to announce a number or scheduling a new render. Each action first removes old values and waits for a fresh check. No revoked number appears even transiently or is newly announced
- **AND** clear retained client payloads, fields, titles, hidden and visible text, accessible labels and descriptions, live regions, queued app speech, callbacks and pending renders in list, chooser, detail and feedback. Discard delayed or reordered successes for any previous request, view or session

#### Scenario: Suspension and late response
- **WHEN** focus or visibility is lost, pagehide or freeze occurs, or the page resumes after a timer gap, navigation or back-forward cache restoration
- **THEN** scrub on departure and keep the view number-free on return before first paint or speech. Reject stale completions even if the old request succeeds while hidden or after return
- **AND** only fresh successful authorization for the current foreground view permits redisplay. Test stalled, denied and successful revalidation, process expiry during suspension and a delayed payload released after external revocation
- **AND** a failed or expired session cannot be revived by restoring files, switching language, retrying a cached result or navigating history

#### Scenario: Owner and demo feedback
- **WHEN** testing both English and Simplified Chinese at 320 CSS px and desktop through active, checking, revoked and expired states
- **THEN** a persistent visible and spoken mode label distinguishes Owner / 所有者 from Synthetic demo / 模拟演示. During user-initiated checking announce “Checking access, please wait” / “正在验证权限，请稍候”
- **AND** on terminal denial or expiry announce “Numbers hidden. Start a new reviewed owner session.” / “航班号已隐藏。请重新审核并启动所有者会话。” Keep safe ticket navigation available and retain visible focus on the invoking control or move it to Year if removed
- **AND** the demo never substitutes for a denied owner session. Neither revocation nor clearing can retract previously observed content, screenshots or speech already delivered to external assistive technology

#### Scenario: DR-SPEC-01-F02 native reading and fresh presentations
- **WHEN** an actual reader in each language uses Tab, virtual browse and repeat on a numbered ticket, then approval is revoked externally and each action is repeated before and after the scrub and after suspend/resume
- **THEN** fresh application-controlled focus labels, detail, live messages, rerenders and scheduled speech require a new final authority check. Revoke before that check and no new number may be committed. Drop stale callbacks even after resume
- **AND** revocation after a valid final check cannot undo that authorized presentation. Native virtual-cursor rereading or repeating an already exposed name without an application event can still read it until detection or the existing five-second deadline, whichever comes first. Rereading never renews authority. The application cannot intercept native reader history or recall cached speech
- **AND** after clearing, inspect visible text and the accessibility tree and navigate again. Only number-free roles, codes, places, carrier, year and copy marker remain on tickets, focus stays visible and usable, and no app-generated speech repeats a number. Record native replay separately from new app output

### Requirement: CR SPEC-F04 and DR-SPEC-02-F01 owner handoff and recovery

The owner SHALL receive bilingual launch and recovery instructions outside the numbered page, available after its server stops. The fixed deadline SHALL be launch time T plus 900 seconds, exclusive. A separate verified number-free loopback preview of the same build SHALL be available independently while its own authority remains valid. No link, timer, retry or fallback may grant access, rebuild, extend the deadline or substitute the demo.

#### Scenario: First open and resume against the launch clock
- **WHEN** a controlled clock launches the numbered process at T, before any browser visit
- **THEN** the private handoff gives the numbered and number-free addresses separately, exact launch and expiry timestamps with date, seconds and UTC offset, the 15-minute limit, manual sign-in and recovery instructions. Include no secret or travel data. Both languages remain readable outside the server
- **AND** at T+840 seconds test first open and resume separately in both languages. Show “1:00 remaining” / “剩余 1:00” and the absolute deadline. Withhold until successful current authentication or same-session revalidation. Show remaining time to the second without a live countdown announcement or focus changes
- **AND** successful two-second heartbeats update only internal validity, with no checking notice, flicker, ticket or name mutation, speech interruption, focus movement or countdown reset. Observe multiple renewals with a reader and focused ticket
- **AND** at T+900 seconds stop numbered access and clear any active page. At T+960 test a first visit, resume and old links after shutdown. No number can return. A surviving page shows localized expiry and safe next steps. If the port is gone, the external handoff alone must suffice

#### Scenario: Transient timeout versus termination
- **WHEN** a check hangs at minute 14 while generation and permissions remain valid
- **THEN** scrub by the current five-second deadline, invalidate pending work and discard the client credential. Show “Numbers hidden. Sign in again or use the number-free preview.” / “航班号已隐藏。请重新登录或使用无航班号预览。” Keep focus visible and safe navigation usable
- **AND** only explicit owner re-entry of the live session secret and fresh server checks of all authority, generation and remaining time may start a new client view. Ignore the hung reply. Never extend T+900. If unavailable use the independent preview
- **AND** actual expiry, revocation, shutdown or invalidation permanently rejects the old session. A new numbered session needs fresh explicit review and authorization. Verify zero automatic grants, launches, builds or demo substitutions throughout

#### Scenario: Independent verified fallback
- **WHEN** the owner follows the external number-free instructions before or after numbered shutdown
- **THEN** the separate preview independently verifies the same generation, six-file digest and current ordinary owner permissions on startup and each request. Serve no numbers or number endpoint. No new build or number permission is required
- **AND** if verification, carrier authority or the preview itself is unavailable, disclose nothing through that link. Explain “Preview unavailable. Verify the existing build locally.” / “预览不可用。请在本地验证现有构建。” in the external instructions. Never bypass revocation or serve a stale copy
