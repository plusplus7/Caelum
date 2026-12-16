# Design

## Context

Review baseline is main at `9eae6c389782f3a8b5a5d89153c525b0b87fccc3`. The pending directed-leg changes supersede older undirected grouping. Their public prohibition on flight numbers stands. Their prohibition on individual flags concerns estimate indicators. Country emoji use already public airport regions. The proposed private session is a new exception for numbers alone, outside the public viewer contract.

## Goals / Non-Goals

Improve line visibility and make each selectable flight readable at a glance. Give the owner a narrowly scoped way to see recorded numbers. Preserve year-only travel dates, group-only distance, existing caps, language fragments and offline operation. Exclude new itinerary fields, personal builds during review, exports, sharing, remote services and changes to existing previews.

## Decisions

### D1. Keep geometry independent of paint

Place a labeled native range (0–2, step 1) beside the external key in a wrapping row with visible Thin / Standard / Thick labels, translated value text and a dedicated reset. Give touch controls at least 44 CSS px height. Keep the value in page memory across redraws and camera resets. Avoid canvas keyboard handlers intercepting range keys. Keep reset focusable even at Standard. On late failure capture whether focus belongs to the removed map or key, move it to the visible Year control if so, then hide both controls. Preserve outside focus and announce the localized list fallback.

In atlas/map.js draw existing clipped paths with these CSS pixel widths before the existing DPR transform takes effect.

| Stop | Core | Selected core | Normal ink | Selected ivory / ink |
| --- | ---: | ---: | ---: | ---: |
| Thin | 1.5 | 2.5 | 4 | 6.5 / 9 |
| Standard | 2 | 3 | 4 | 6.5 / 9 |
| Thick | 2.75 | 3.75 | 4 | 6.5 / 9 |

Retain one current scene of clipped paths, glyphs and hit records. Coalesce width inputs to the latest value per frame, repaint without rebuilding geometry and discard obsolete frames on scene change. Instrument actual paint completion and retained geometry at both supported limits as specified in CR SPEC-F03. Reserve stable control space so switching stops cannot resize the canvas. Leave lane offsets, samples, projection, seam splitting, horizon clipping, arrow sizing, annotation budget, active-first placement and 16 px picking untouched. Use the same visible fragments and glyphs for each stop. Keep the 24 px run and 4 px full-footprint clearance tests. Compare candidates at fixed coordinates within each projection.

### D2. One ticket per slot

Reuse the paged list and chooser button renderer in atlas/main.js. Preserve focus by updating button contents in place. Retain the list's pressed semantics and chooser's action semantics. Use a white ticket with a faint, noninteractive world silhouette generated locally from bundled land geometry, separate carrier accent from the existing palette, selection rail and high-contrast focus outline. Do not embed the reference image or its passenger, seat, gate, date, rating or boarding details.

Arrange unlabeled origin and destination columns around a narrow, centered right-facing plane and chevrons. Use #A62639 codes at 26–28 px mobile and 32–36 px desktop. Pair each with its own emoji derived from the validated two-letter region. Hide decoration from assistive technology. Keep code and place usable if the platform renders letters or no flag. Use independent 13–14 px wrapping city lines beneath codes with existing locality fallback. At 320 px use flexible columns, compact gutters, one metadata row below and no fixed ticket height. Keep repeat ranks compact and stationary.

D5 keeps the spoken roles and removes the visible role line. Use a shrinkable viewport for one carrier and year string, a fixed accent and optional copy rank, and a nonshrinking rightmost number supplied only by the existing authorized client. Measure real overflow after layout changes and translate only the text with dwell at both ends. Offer a native pause control on each surface. Suppress autoplay with reduced motion and provide complete static text in the selected detail. Keep presentation independent of number authorization, hit testing and focus.

Derive visual and spoken content from the same slot. Read From code and place, To code and place, carrier, year, optional permitted number and copy marker in that order. Preserve English and Simplified Chinese roles, focus recovery, paging of at most 32 entries per surface and canvas fallback. Keep measurements exclusively in group summaries and totals.

### D3. Scope number access to one live process

1. Keep ordinary build, dev, preview and current owner commands unchanged. A future dedicated number session uses a fresh isolated non-Git owner workspace with owner-only permissions. Extend the existing prepare/claim workflow with an explicit numbers purpose bound to scope, source, mapping, review plan, root and mount. Require a separate affirmative number permission in a purpose-specific exact grant alongside exact carrier authority. Reject cross-mode grants. Consume once even on failure. Existing grants cannot opt in implicitly.
2. Reuse the reviewed importer and one UTC cutoff. Preserve original evidence and status checks, fresh status-free attestation, exact carrier review and evidence-bound repeat resolution before eligibility. In the eligible contribution loop only, collect one optional source field per resolved leg in a private parallel bucket. Never repurpose the conflict comparison key as a display value. Validate original decoded fields before trimming or exclusion using the exact CR SPEC-F01 grammar. Keep raw evidence private and strip only outer U+0020 for display. Compatible decisions require agreement of all present stripped spellings, including case and internal spacing. Do not derive a missing prefix, carrier, city or number.
3. Align buckets to sorted v2 keys within this same pass. Order slots lexicographically by stripped ASCII bytes, shorter prefix first, with absent values last, independent of source order or date. Equal values remain separate interchangeable slots. Require exact group coverage and count equality, including empty slots, within 512 per group and 4,096 total. Use the existing group index and rank before filtering for selection. Never join to an earlier release or reverse-engineer numbers from public copies.
4. Reuse generation invalidation before attempting the scoped build, six-file render, seal and verification inside that disposable workspace. Bind the in-memory slot arrays to that generation, verified digest and review commitment. No number file, manifest field containing numbers or persistent browser state. A dedicated local entry served from memory fetches only the currently needed aligned optional fields in a closed schema, rejecting extras and mismatches. Keep its code and route outside ordinary bundles and servers. Render as text only. Only this session and the synthetic demo can enrich ticket, chooser and selected detail.
5. Bind to 127.0.0.1 on an ephemeral port. Keep exact Host, method and mount allowlists, no-store, no-referrer, restrictive CSP and no CORS. Require a random per-session secret delivered privately to the owner, entered locally and sent in a same-origin request header, never URLs, logs or storage. Restrict sensitive responses to authenticated requests. Recheck current generation, permit, ticket, tree hashes, receipt, source commitments and both permissions before every response. Deny unauthorized clients. On integrity loss, revocation, replacement attempt or shutdown discard the session, permanently refuse further access and require fresh review. Expire the process after 15 minutes regardless of activity.
6. For demonstration use an explicit separate in-memory mode with a pinned synthetic numbered fixture, a persistent localized synthetic label and no arbitrary file option. The existing six-column demo stays unchanged. Exercise the same occurrence mapping without owner inputs or grants.

### D3. Foreground disclosure and revocation

Keep one generation counter for the active client view. Before any new application-controlled numbered presentation, including focus feedback and locale changes, increment it, abort old work, scrub every surface and request only the current view. Bind responses to a unique request, view and session. After asynchronous payload delivery, confirm current authority again with a fresh one-use challenge before committing text or speech. Reject superseded responses. Commit synchronously only when the document is visible, focused and within both deadlines. Recheck these conditions in every deferred callback. Never prefetch unseen numbers.

Use a two-second foreground heartbeat and a separate five-second hard expiry measured from request start, bounded by remaining server lifetime. A renewal extends existing display only on timely success. Check elapsed wall and monotonic time conservatively, withhold on disagreement or missed deadlines and never rely solely on a throttled timer. On blur, hiding, pagehide or freeze, clear client values and pending work before suspension. On return, start empty and require fresh validation. On denial, timeout or expiry lock the client, discard its secret and show the localized next action. Keep safe controls usable. A frozen browser cannot run cleanup until scheduled, and previously seen pixels or externally queued speech cannot be recalled.

The final server decision bounds each authorized presentation. A revocation before that decision blocks it. After success, use the existing five-second limit and immediate clearing on detected failure. A native reader can revisit an exposed name without dispatching application events. Keep application-triggered Tab and speech checks separate from observations of native browse and replay. Never treat a native read as a renewal.

### D3. Owner handoff independent of the numbered page

At numbered process launch record T and an immutable deadline of T + 900 seconds. In a separate private terminal and both offline guides provide bilingual instructions usable without the numbered port. Print the exact dated times with UTC offset and separate loopback addresses in the terminal, never credentials. Explain how to use the already verified number-free preview, reauthenticate after a transient interruption and seek fresh explicit review after shutdown. Display a quiet, accessible seconds countdown and absolute deadline in the page. Drive it from the launch clock independently of heartbeats. Successful renewals leave the DOM, focus and reader output untouched.

Keep the verified six-file generation and carrier receipt separate from the ephemeral number permission and number-serving process. The owner can explicitly start a separate number-free listener for that same build with independent verification and a distinct port. Its lifetime does not depend on the number process. Loss of shared generation integrity or carrier authority blocks both. Loss of number authority alone ends only numbered access. Preserve the existing ordinary validation path and never convert a number grant into carrier authority.

A transient client timeout locks that view. Only explicit secret re-entry into a new client view of the same still-authorized live process can recover, after complete fresh validation and before the original deadline. An unreachable or invalid session offers only safe fallback instructions. No automatic restart or rebuild. Expired or revoked authority requires a new explicit review.

## Risks / Trade-offs

A number can identify a journey even with only a year. Restrict use to a trusted local machine and explain exposure in both guides. Requiring a fresh session avoids a reusable private export but costs another review after restart. Malformed evidence blocks the scoped session until fresh private review. Dense lines can obscure neighbors, so preserve candidate choice and independent list access. Roll back by closing the isolated session and using the existing number-free workflow, with no migration or reuse of its authorization.
