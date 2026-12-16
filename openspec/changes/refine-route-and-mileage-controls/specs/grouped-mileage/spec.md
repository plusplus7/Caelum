# Grouped mileage

## Purpose

Compare matching groups by frequency or departure year without changing flight order or map context.

## ADDED Requirements

### Requirement: Compact optional summary

A native disclosure SHALL start collapsed with a localized heading and matching group count. Expanded content SHALL be width-bounded with eight groups per page at most. Each group SHALL lead with ordered endpoints and exact combined kilometres, followed by carrier, departure year, flight count and explicit estimate status.

#### Scenario: Collapse and return
- **WHEN** users expand, page, collapse and reopen with keyboard or touch
- **THEN** restore focus to the summary if content focus would be hidden. While collapsed remove rows, sorting and paging from layout, tab order and reader navigation with no blank panel
- **AND** preserve valid summary page and sort across collapse, language and projection changes. Keep all groups reachable even without canvas
- **WHEN** filtering changes matches
- **THEN** recompute count and start the summary at page one, retaining sort and disclosure preference. At zero show the localized empty state with no stale content or controls and recover lost focus to Year

#### Scenario: Exact amounts
- **WHEN** a two-flight supplied group of 90,071,992,547,409.90 km and an estimated singleton of 0.01 km appear at 320 CSS px and desktop in both languages
- **THEN** wrap long text without truncation, overlap or horizontal page scrolling. Display and speak both decimals, separate group qualifiers and a three-flight total of 90,071,992,547,409.91 km including estimates
- **AND** never attach distances, averages or estimate status to occurrences, tickets, detail, chooser, map or selection speech

### Requirement: Independent numeric ordering

A localized native select SHALL offer departure year newest first (default), oldest first, flight count highest first and lowest first. Compare numerically across all matching groups before paging. Break ties by ascending departure year, canonical carrier code, origin code then destination code in ASCII order, skipping the primary field.

#### Scenario: Stable ties across pages
- **WHEN** sorting from page two with counts 2 and 10, tied years and counts, reciprocal legs, unspecified carriers, mixed estimates and shuffled input
- **THEN** both locales yield the same deterministic order for each option. Return only the group page to one, retain visible select focus and announce the new range and full group count once
- **AND** localized page controls expose range and count through the last partial page including 4,096 singleton groups. No group is duplicated or omitted
- **AND** sorting, paging and disclosure leave filters, totals, map camera and picks, ticket order and page, ranks, detail and selected occurrence unchanged

#### Scenario: DR-SPEC-01-F02 native reader page landing
- **WHEN** navigating a 17-group fixture at 320 CSS px in both locales with keyboard and native reader, forward to groups 9–16 and 17–17 and backward to 9–16 and 1–8
- **THEN** each page action moves visible focus to its first group. Hear the new range, total of 17 and first entry each exactly once, without a duplicate live message
- **AND** Tab away and Shift+Tab back, then test the reverse traversal. On each return hear only the ordinary group name with its complete group information, never a stale range or duplicate entry
- **WHEN** changing sort from a later page
- **THEN** retain select focus, announce 1–8 of 17 once and do not focus or read the first group automatically
- **WHEN** collapsing and reopening from a later page, then filtering to a shorter set, zero and back
- **THEN** retain summary focus on reopening and restore the valid page without replaying landing speech. Filtering retains the invoking filter when present, resets summary paging, updates count and removes stale ranges and hidden entries from reader navigation. Verify the next page landing again after restoring matches
