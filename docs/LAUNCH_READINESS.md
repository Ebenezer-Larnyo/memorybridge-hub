# Naviboa Hub — Launch readiness and completion checklist

Status assessed: December 10, 2026. Implemented software does not imply clinical verification.

## Implemented
- [x] Public resource directory, accessibility preferences, and GitHub Pages publishing workflow.
- [x] Daily resource discovery and metadata-only automatic screening (not clinical verification).
- [x] Naviboa AI guided directory navigation by default; experimental modes documented separately.
- [x] Google Maps Embed worldwide location and keyword search, optional browser location, external Google Maps list handoff.
- [x] No paid Google Places API calls from the Nearby feature.
- [x] Public reviewer workspace replaced with a restriction notice. Private admin portal code prepared separately.

## Review work started
- Batch 01 triage (20 highest-priority queued entries): [RESOURCE_REVIEW_BATCH_01.md](RESOURCE_REVIEW_BATCH_01.md). Triage notes are not human approvals; do not copy them to the review ledger.

## Priorities before broad public promotion
- [ ] Independently human-review an initial prioritized sample of 30–50 resources; retain evidence and adjudicate disagreement.
- [ ] Audit source accuracy, accessibility, privacy, geographic applicability, broken links and medical safety.
- [ ] Test on iPhone Safari, Android Chrome, desktop, keyboard, screen reader and low bandwidth.
- [ ] Test emergency, medication and ambiguous prompts in Naviboa AI with clinical/caregiver reviewers; keep public generative pilot disabled pending approval.
- [ ] Verify latest Actions deployment and public site; check secrets and private review artifacts are never in Pages.
- [ ] Configure Google Cloud billing alerts; do not enable billable Places API without approval.

## Online admin (only if needed at launch)
- [ ] Configure Cloudflare Access-protected administrator Worker and verify unauthorized users receive no private assets.
- [ ] Verify owner intake/PR approval process, takedown process and reviewer responsibilities.

## Future enhancements — not launch blockers
- [ ] Own worldwide list using independently sourced, license-compliant data and reliable hosting (not Google Embed results).
- [ ] Full translation/localization, native apps, optional generative AI, user accounts and push features after governance and testing.

## Resource QA snapshot (December 10, 2026)
- 284 resources; 251 links checked; 0 currently human approved; 13 metadata-only screened; 271 pending manual screening.
- 57 descriptions incomplete; 142 language tags missing. None of these are a clinical quality endorsement.

## Map scope and cost
- Google Maps Embed API supports a visual location search. It cannot supply the individual records for an on-site list.
- The external Google Maps list link preserves the search location and term. Hide map only hides the iframe.
- Map listings and Naviboa directory entries are separate data sources; do not imply identical resources.
- Embed usage is free under Google's currently published terms, but billing configuration, restrictions and monitoring still matter.

## Reference documents
- Resource data quality: data/quality-report.json
- Source discovery health: data/crawl-report.json
- Admin setup: private-admin/README.md
- Evaluation: docs/EVALUATION.md
- Maintenance: docs/MAINTENANCE.md
- Deployment: .github/workflows/pages.yml
