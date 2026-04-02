# WardMD Codex Handoff

This is the canonical handoff document as of 2026-03-28.

Older redesign instructions in the other markdown files are superseded by this document. Those files should be treated as historical reference only unless explicitly updated later.

## Product Direction
WardMD is being migrated from a screen-centric app to a patient-centric, encounter-centric app.

Core rules:
- one patient identity
- many encounters
- worklists open either the shared EMR or a workflow-specific workspace built on the same encounter model

Encounter types in use:
- `ipd`
- `opd`
- `followup`

Encounter statuses in use:
- `active`
- `completed`
- `discharged`

## Current State Of The App
The app is still a large vanilla JS SPA and `js/app.js` remains the main implementation file.

The redesign is no longer just chart consolidation. It now has two parallel surfaces:
- shared EMR / master patient chart for longitudinal record review
- workflow-specific OPD workspace for single-visit OPD work

Implemented already:
- bottom navigation follows the redesign direction: `Active IPD`, `Today OPD`, `Discharged`, `Search`
- patient search exists and opens patient records
- one encounter-aware chart route is reused from multiple worklists
- encounter selection exists inside the chart and timeline
- main chart tabs are encounter-aware across overview, timeline, treatments, labs, notes, vitals, and glucose
- historical encounters are review-first and most important write actions are blocked outside the current encounter
- many read paths were converted from patient-level arrays to encounter-aware snapshot helpers
- many write paths now update encounter state first and sync patient snapshots afterward
- OPD now has a dedicated one-page `opd-visit` workspace instead of depending only on the old shared chart workflow

## Key Helpers And Architecture Already In Place
Main encounter helpers in `js/app.js` include:
- `createEncounter(...)`
- `getPatientEncounters(...)`
- `getLatestEncounter(...)`
- `getPatientChartContext(...)`
- `getEncounterSnapshot(...)`
- `getDiagnosisSnapshot(...)`
- `syncEncounterFromPatient(...)`
- `syncPatientSnapshotFromEncounter(...)`
- `syncCurrentEncounterSnapshot(...)`

Important current pattern:
- encounter data is the preferred source of truth for clinical state
- patient-level arrays still exist for compatibility
- compatibility snapshot sync is still required because legacy flows still read `p.diagnoses`, `p.notes`, `p.investigations`, `p.treatments`, `p.movements`, and some older summary fields

## What Was Completed In This Session Series
### Navigation And Worklists
- nav aligned to `Active IPD`, `Today OPD`, `Discharged`, `Search`
- search route and patient search screen added
- FAB behavior aligned to context:
  - `Active IPD` FAB opens IPD admission directly
  - `Today OPD` FAB opens OPD workspace directly
- discharged patients are no longer shown in the Active IPD panel

### Shared EMR / Master Chart
- one chart shell is reused from different worklists
- timeline can select encounters
- overview can focus a selected encounter
- desktop uses a right sidebar for encounter metadata and actions
- mobile uses an `Encounter Tools` sheet instead of stacking those blocks inline
- back navigation respects originating worklist context
- discharged patients now open into a discharge-focused current view rather than looking like active IPD charts

### Review-First Enforcement
- old encounters are read-only in main chart tabs
- diagnoses editing is blocked on past encounters
- investigation ordering/result entry, movement, discharge, and other main mutation paths are guarded to current encounter only
- historical encounter screens show review behavior instead of allowing live chart actions

### Encounter-Aware Read Cleanup
Encounter-aware snapshot reads are already in place for:
- ward round checklist and ward round cards
- PDF export / summary generation paths
- Assist patient context
- search cards
- discharged/archive cards
- re-admission summaries
- quick follow-up search and summary
- discharge advice diagnosis-based text
- multiple overview and sidebar summary surfaces

### Encounter-First Write Cleanup
Encounter-first writes are already in place for major chart actions such as:
- note add/edit/delete
- treatment add/stop/delete
- antibiotic add
- investigation add/edit/result/delete
- batch investigation ordering
- movement save
- discharge save
- glucose add/delete
- diagnosis add/remove

### Compatibility Layer Work
- `p.opdVisits` is now treated as a compatibility mirror, not the primary OPD record store
- legacy migration skips re-creating encounters when `opdVisits` already point to valid encounters
- compatibility sync paths were tightened so encounter-owned state survives edits instead of being overwritten by stale patient arrays

### OPD Workspace Phase 1
A dedicated one-page OPD workspace now exists via `opd-visit`.

Implemented in the OPD workspace:
- full-page OPD entry/edit workflow
- existing patient OPD encounter save without dropping into the old chart immediately
- patient header plus right-side compact reference panel
- vitals, complaints/history, examination, diagnosis, prescription, advice, and follow-up on one page
- `General Physical Examination` fields
- `Systemic Examination` free-text area
- `Labs / Reports` section
- structured lab add flow using existing investigation templates
- OPD-specific interactive AI treatment assist with follow-up Q and A in the same panel
- save flow that creates a new patient only when needed, otherwise adds a new OPD encounter to the existing patient

### OPD Routing / Record Review
Current intended behavior:
- OPD dashboard patient cards open the OPD workspace, not the old shared chart by default
- OPD save stays in the OPD workspace
- `View Full Record` from OPD should open the shared EMR on a history-oriented entry point
- back from that EMR should return to the OPD workspace because `opd-visit` is now preserved in `_worklistView`

This area was actively changed late in the session and should be browser-checked first if further routing work is done.

### Clinical UX Fixes Added
Implemented recently:
- note form now has only `Upload Records`, not the duplicate `Photos` section
- saved note attachments can be opened on click
- investigation summaries now show abnormal flags more consistently
- OPD digital prescription pad now has height and auto-calculated BMI
- IPD treatment rows now have delete support
- glucose section has simple logging again plus a glucose-only AI suggestion box
- glucose log entries can be deleted
- discharge flow now has a logical `Suggest Discharge Treatment` flow and editable discharge medicine rows
- discharge medicine inputs support choosing from existing drugs or typing a new one
- discharged patient current view can switch between `IPD Records` and `Discharge Meds`
- OPD patient delete was added

## Known Weak Spots / Areas To Verify
These are not all proven in the browser after the last edits and should be treated as active verification targets:
- OPD `View Full Record` and EMR back behavior
- OPD structured lab add flow polish
- OPD AI treatment assist persistence and usability
- discharged patient `IPD Records` completeness and layout
- any remaining routes that still drop into the old shared chart unexpectedly from OPD

## Recommended Next Work
### 1. Finish OPD Phase 1 Stabilization
Focus on behavior, not new scope.

Check and fix:
- OPD `View Full Record` / EMR routing and back stack
- OPD structured lab workflow polish
- OPD workspace save / reopen behavior from all OPD entry points
- OPD reference sidebar usefulness and compactness

### 2. Build OPD Prescription Templates
This is the next real feature project.

Target behavior:
- save current OPD prescription as template
- search/apply template by disease or template name
- allow typed edits after apply
- keep this inside the OPD workspace, not in old chart modals

### 3. Continue Compatibility Cleanup Carefully
Only after OPD stabilization.

Focus on:
- remaining direct patient-level clinical mutations
- remaining legacy sync logic in `syncLegacyPatientsToEncounters(...)`
- residual reads that still prefer patient arrays when an encounter exists

## Guardrails For The Next Codex
- do not continue from older phase documents; use this file first
- do not remove compatibility mirrors blindly; the app still relies on them in older flows
- do not assume OPD routing is fully settled without browser verification
- keep validating with `node --check js/app.js` after code changes
- if touching OPD routing, test the full flow: dashboard -> workspace -> save -> reopen -> full record -> back

## Read Order
1. `CODEX_HANDOFF.md`
2. `NEXT_CODEX_NOTES.md`
3. `REDESIGN_EXECUTION_PLAN.md`
