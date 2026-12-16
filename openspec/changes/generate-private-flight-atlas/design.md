# Design

## Context

The current Vite build copies public assets, and both legacy CSV filenames already appear in the ignored output. The public source directory is untracked and unprotected. The existing parser ignores status, merges compatible rows and sends individual legs to the browser. The airport table lacks geography and redistribution evidence. The map uses world-atlas for borders. Its package notice does not establish rights to the airport table.

## Goals / Non-Goals

Keep ingestion on the owner's computer. A static host should receive only reviewed assets and the approved aggregates. Preserve globe exploration and make all route information usable without a canvas. Exclude accounts, hosted imports, analytics, automated publishing, private timelines and actual track reconstruction.

## Decisions

### Separate private processing from rendering

Run a local CLI before bundling. Read a regular input file outside served roots, reject ambiguous paths and symlinks, and parse strictly with no row echo. Keep conversion in memory or owner-only ignored storage. Never pass source data to the bundler. Browser filtering alone would expose the source in network responses.

Use strict Gregorian YYYY-MM-DD and optional local HH:mm. Before conversion, account locally for every source column that carries or may carry travel status, including aliases. Resolve uncertain columns and contradictory signals with the owner. Reject omitted status mappings and preserve exclusions through conversion. Only verified absence in the original source permits explicit all-flown confirmation for that single import. Never persist or infer consent from a mapping. Known exclusions never become flown. Flag indistinguishable repeats and contradictory records for local resolution instead of applying the old first-match merge. Compare private identifiers before discarding them. Repeated routes with distinct flight numbers or departure times can represent separate legs. Never infer travel from a booking.

For reproducibility use the UTC calendar date captured once at build start for all rows regardless of host time zone or elapsed build time as the cutoff reference, with an injected clock in tests only. Require both the departure and any supplied arrival date to be on or before that UTC day. When arrival is absent use departure, with no additional wait. Preserve a valid previous-day local arrival across the date line. Reject impossible dates and unresolved chronology. Do not derive elapsed time from wall clocks.

### Construct the public contract

Resolve codes against a pinned, licensed airport snapshot with coordinates, country/region and a documented seven-continent crosswalk including territories and historical codes. Require provenance, version, attribution and permission to redistribute derivatives before inclusion. Reject unresolved endpoints. Use canonical public carrier identifiers or approved names checked locally against a catalog, with a single unspecified bucket for missing airlines. Block every supplied noncatalog carrier, even unique text, until explicitly mapped locally to a catalog entry. Recheck membership in buckets, facets and references before release and on load. Reserve the unspecified bucket for genuine absence.

Sort endpoint codes and group by departure year, airline and pair. Sum positive supplied kilometres or spherical distances using mean radius 6371.0088 km. Round once per group to a documented precision and sum the displayed group values consistently. A distance qualifier records whether any estimate contributed. Emit sorted records with only these dimensions, count and qualified distance. Include public reference entries only for eligible endpoints and carriers. Derive all facets and totals from those records. Never encode original order, direction, eligibility reasons or private identifiers.

### Isolate every serving path

Disable Vite public copying. Use a dedicated allowlisted frontend root, local assets and relative or validated base-aware URLs. Serve only verified static files on loopback, including for development using a synthetic build. Avoid a repository-root development server with filesystem access. Reject traversal, remote bases, unexpected files, source maps, links and private metadata. Keep the output inventory and verification state outside the served tree. Verify content against the public schema and expected generated assets before swapping a fresh directory into place. Bind verification to a private manifest of relative paths and cryptographic content digests. Invalidate the previous generation at rebuild start, including for running previews. At startup and on each request verify the active generation and inventory, hash the response bytes and serve only that same checked buffer with caching disabled. Recheck generation validity before sending. Withhold changed bytes even if the name, size and timestamps match. Refuse stale generations after any failure. No success report until verification completes.

### Share one accessible selection model

Use year, airline and endpoint predicates over a single aggregate collection. Derive route summaries by pair across matching buckets. Use the same undirected pair key for list, globe and flat-map picks. Synchronize highlights, accessible list selection and summary without changing totals. Recompute selected counts and qualified kilometres from surviving buckets after every filter. Any contributing estimate marks that distance in the list, summary and totals. Clear and announce a removed pair even when other routes remain. Keep filters and selection through projection changes. Keep focus visible on the active control, or recover to a surviving logical control if the focused element disappears. Return focus to the original trigger on dismissal when available. Expose selected state and announce updated summary and total leg counts, units, estimate qualifiers and empty results to screen readers.

Render totals only after validating the full payload. Distinguish a valid empty collection from a filtered empty intersection with reset. Announce load failures with safe retry guidance and suppress stale data, diagnostic text and zero placeholders. This client recovery does not relax preview verification. Use a keyboard-operable list as an equivalent to map picking, visible focus, named controls, announced updates and a compact mobile detail panel. Draw indicative great-circle arcs with seam clipping and globe occlusion. Avoid direction markers and per-leg offsets.

### Keep assisted import optional

The repository Skill invokes a deterministic local profiler through a private input handle. Only recognized header tokens or stable positional aliases and coarse types enter model context. Arbitrary headers may themselves contain secrets or instructions. A versioned declarative mapping permits column references, explicit date formats, unit conversion and status categories. Resolve private literals locally. Reject scripts, remote references and guesses. Run the same CLI for validation and generation. The owner sees the safe local report and can start loopback preview. The model never reads the output, private diagnostics or preview.

### Review the exact release locally

Both guides walk the owner through verifying the current inventory and digest, previewing that exact tree on loopback and examining singleton counts and kilometres, filter differences and comparisons with prior releases. Bind the local review to that digest and repeat after a rebuild or change. Explain that comparisons can reveal even recent travel. Keep review evidence private.

## Risks / Trade-offs

- Singleton cells, filter differences and comparisons across releases may reveal travel. Explain this in both guides and before sharing. Year-only grouping cannot guarantee anonymity.
- A local calendar cutoff may differ by a day across time zones. Document the UTC reference and test both sides of midnight.
- Missing geographic rights or disputed mappings block affected releases. Record the chosen source and conventions alongside notices. Never silently reuse the legacy table.
- A CLI cannot prevent manual publication of unrelated files or shell history. Document private input placement, safe staging and inspection of the exact output inventory.

## Migration Plan

1. Protect legacy data, private work files, backups and output with Git exclusions and staged-file checks before importing anything. Leave source originals untouched. Refuse tracked private assets and explain local remediation without printing paths.
2. Disable legacy serving first. Preserve any existing unverified output intact in private ignored storage outside all served roots before replacement. Refuse unsafe moves or collisions. Never recursively clean an unknown directory.
3. Verify with synthetic data in isolation. If generation fails, leave no publishable partial or stale target. Recover only a previously verified safe build through revalidation. Keep legacy backups offline.
4. Require passing CR Master and Designer re-reviews of this plan before implementation. Keep the old unarchived change separate and reconcile its conflicting requirements before archival.
