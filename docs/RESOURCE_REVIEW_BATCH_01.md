# Naviboa Resource Review — Batch 01 (Triage, NOT approval)

Prepared December 10, 2026 from the ranked `data/review-queue.json`. These entries **have not** passed the eight-point human review protocol, and this document must not be imported as a review ledger. Clinical safety judgments and accessibility testing require authorized human reviewers.

## Review steps

For each URL: open the original source and verify source identity, relevance, description accuracy, currency, geographic fit, language, accessibility and medical safety. Record evidence and pseudonymous reviewer ID through the private dashboard or local CLI. Two reviewers should independently check approvals. Keep patient data and reviewer private details out of GitHub.

## First 20 queued URLs

| # | Directory entry | Location | Priority | Outstanding flags | First-pass observation |
|---|---|---|---:|---|---|
| 1 | [Advancing Diagnosis of Dementia in Primary Care Practice Research Study / Memory and Aging Center](https://memory.ucsf.edu/healthcare-professionals/addpcp) | US | 27 | no_human_review, description_placeholder, language_not_tagged | Pending direct source inspection and all eight review criteria. |
| 2 | [Assessment of Cognitive Complaints Toolkit / Memory and Aging Center](https://memory.ucsf.edu/healthcare-professionals/acct-ad) | US | 27 | no_human_review, description_placeholder, language_not_tagged | External page confirmed discoverable via indexed UCSF source. Clinician-focused cognitive complaint toolkit. Directory metadata has placeholder description and untagged language; manual accessibility, description, currency and safety check pending. |
| 3 | [Behavior & Personality Changes / Memory and Aging Center](https://memory.ucsf.edu/caregiving-support/behavior-personality-changes) | US | 27 | no_human_review, description_placeholder, language_not_tagged | Pending direct source inspection and all eight review criteria. |
| 4 | [Caregiver Well-Being / Memory and Aging Center](https://memory.ucsf.edu/caregiving-support/caregiver-well-being) | US | 27 | no_human_review, description_placeholder, language_not_tagged | External UCSF page discoverable; describes caregiver well-being and stress management. Description and language still need source-grounded review; no approval. |
| 5 | [Conversations with Caregivers / Memory and Aging Center](https://memory.ucsf.edu/caregiving-support/caregiver-well-being/conversations-caregivers) | US | 27 | no_human_review, description_placeholder, language_not_tagged | External UCSF page discoverable; caregiver conversations and lived-experience examples. Scope and language need manual review. |
| 6 | [Alzheimer's and related dementias](https://www.alzheimers.gov/) | US | 26 | no_human_review, description_placeholder, link_not_recently_checked | Unreviewed national resource; placeholder description and stale link-check flag. Verify live site before approval. |
| 7 | [Eldercare Locator](https://eldercare.acl.gov/) | US | 26 | no_human_review, description_placeholder, link_not_recently_checked | Unreviewed national service locator; placeholder description and stale link-check flag. Verify jurisdiction, eligibility and accessibility. |
| 8 | [Caregiving toolkit](https://www.nia.nih.gov/toolkits/caregiving) | US | 26 | no_human_review, description_placeholder, link_not_recently_checked | Pending direct source inspection and all eight review criteria. |
| 9 | [Getting help with caregiving](https://www.nia.nih.gov/health/alzheimers-caregiving/getting-help-alzheimers-caregiving) | US | 26 | no_human_review, description_placeholder, link_not_recently_checked | Pending direct source inspection and all eight review criteria. |
| 10 | [Clinical trials directory](https://clinicaltrials.gov/) | Global | 26 | no_human_review, description_placeholder, link_not_recently_checked | Pending direct source inspection and all eight review criteria. |
| 11 | [Dementia caregiver information](https://www.who.int/news-room/questions-and-answers/item/dementia-information-for-caregivers) | Global | 23 | no_human_review, description_placeholder | Pending direct source inspection and all eight review criteria. |
| 12 | [404 - VA Caregiver Support Program](https://www.caregiver.va.gov/CAREGIVER/Announcements.asp) | US | 21 | no_human_review, language_not_tagged | Queue title says 404. Suspected broken or changed URL; verify directly before removal/replacement. |
| 13 | [404 - VA Caregiver Support Program](https://www.caregiver.va.gov/CAREGIVER/EVENTS.asp) | US | 21 | no_human_review, language_not_tagged | Queue title says 404. Suspected broken or changed URL; verify directly before removal/replacement. |
| 14 | [Additional Resources for Caregivers - VA Caregiver Support Program](https://www.caregiver.va.gov/CAREGIVER/support/Advance_Care_Planning.asp) | US | 21 | no_human_review, language_not_tagged | Pending direct source inspection and all eight review criteria. |
| 15 | [Caregiver Resources - VA Caregiver Support Program](https://www.caregiver.va.gov/CAREGIVER/Publications_Resources_Topic.asp) | US | 21 | no_human_review, language_not_tagged | Pending direct source inspection and all eight review criteria. |
| 16 | [Caregiver Resources - VA Caregiver Support Program](https://www.caregiver.va.gov/Publications_Resources_Topic.asp) | US | 21 | no_human_review, language_not_tagged | Pending direct source inspection and all eight review criteria. |
| 17 | [Preferred product characteristics of blood-based biomarker diagnostics for Alzheimer disease](https://www.who.int/publications/i/item/9789240099067) | Global | 21 | no_human_review, language_not_tagged | Pending direct source inspection and all eight review criteria. |
| 18 | [Adaptar actividades para una persona con Alzheimer](https://www.nia.nih.gov/espanol/cuidar-familiar-enfermedad-alzheimer/adaptar-actividades-persona-alzheimer) | US | 20 | no_human_review, link_not_recently_checked | Pending direct source inspection and all eight review criteria. |
| 19 | [Dementia support in Canada](https://alzheimer.ca/en) | Canada | 14 | no_human_review, description_placeholder | Pending direct source inspection and all eight review criteria. |
| 20 | [DemSupport - Post Diagnostic Care](https://dementia-india.org/demsupport.html) | India | 14 | no_human_review, description_placeholder | Pending direct source inspection and all eight review criteria. |

## Immediate follow-up

1. Investigate and resolve directory records whose imported titles explicitly report **404**, with a working source URL as evidence; do not silently redirect to unrelated content.
2. Correct placeholder descriptions and language tags only from inspected pages; do not infer fields from title or publisher.
3. Prioritize caregiver-facing resources for public launch; clinician-only diagnostic toolkits should be clearly identified as professional information.
4. After human sign-off, use the existing `scripts/review_resource.py` workflow and regenerate quality artifacts. Do not write approvals automatically.

## Externally checked examples

- UCSF ACCT-AD: https://memory.ucsf.edu/healthcare-professionals/acct-ad
- UCSF Caregiver Well-Being: https://memory.ucsf.edu/caregiving-support/caregiver-well-being
- UCSF Conversations with Caregivers: https://memory.ucsf.edu/caregiving-support/caregiver-well-being/conversations-caregivers
- VA Caregiver Support Program homepage for comparison: https://www.caregiver.va.gov/

**Status:** Triage started, 20 records queued, 0 newly approved, 0 excluded by this document.
