# WardMD Redesign Execution Plan

This file is current as of 2026-03-28.

It replaces the old phase checklist as the practical execution plan.

## Current Position
The app is in active redesign implementation, not early planning.

Already done:
- worklist-oriented nav
- shared EMR / master chart behavior
- encounter focus inside the chart
- review-first behavior on historical encounters
- major encounter-aware reads
- major encounter-first write paths
- OPD one-page workspace introduction
- OPD structured lab flow
- OPD AI treatment assist

Still in progress:
- OPD workspace stabilization and routing cleanup
- eliminating remaining legacy patient-level clinical state assumptions

## Active Objectives
### 1. Stabilize OPD Workspace Phase 1
Target:
- OPD should be usable as the main outpatient workflow without dropping the user back into the old chart unexpectedly.

Focus areas:
- full-record routing from OPD to EMR
- back-stack return from EMR to OPD workspace
- structured lab workflow polish
- compact reference sidebar usefulness
- save/reopen consistency from all OPD entry points

### 2. Build OPD Prescription Templates
Target:
- save common OPD prescriptions as reusable templates
- search and apply templates by disease / name
- support quick reuse for common diseases without leaving the OPD workspace

Suggested rollout:
1. template data model
2. save current prescription as template
3. search/apply template in OPD workspace
4. optional diagnosis-based suggestions later

### 3. Continue Clinical State Consolidation
Target the remaining direct mutations or reads of:
- `p.diagnoses`
- `p.notes`
- `p.investigations`
- `p.treatments`
- `p.movements`
- older summary/history compatibility fields

Preferred pattern:
- mutate encounter
- sync patient snapshot only if needed for compatibility

### 4. Reduce Legacy Sync Surface
Audit and simplify carefully:
- `syncEncounterFromPatient(...)`
- `syncLegacyPatientsToEncounters(...)`
- legacy encounter seeding from patient arrays
- residual logic that assumes patient arrays are the primary record

## Recommended Working Order
1. verify and stabilize OPD workflow in browser
2. implement OPD prescription templates
3. continue compatibility cleanup in small batches
4. decide later whether any compatibility mirrors can be reduced further

## Guardrails
- preserve stored data usability
- avoid destructive migration unless explicitly planned
- keep each batch small enough to validate
- re-run `node --check js/app.js` after each substantial change
- when changing OPD routing, test dashboard -> workspace -> save -> full record -> back

## Canonical Reference
For detailed status, use `CODEX_HANDOFF.md`.
