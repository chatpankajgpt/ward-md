# Next Codex Notes

This file is current as of 2026-03-28.

Use `CODEX_HANDOFF.md` as the primary source of truth. Older phased instructions are no longer active.

## Current Stop Point
The redesign is past basic chart consolidation.

Current stop point:
- encounter-centric shared EMR is working in the main patient flow
- OPD has a dedicated one-page `opd-visit` workspace
- OPD save stays in that workspace
- OPD structured labs and OPD AI treatment assist were added
- compatibility patient arrays still exist and still need careful cleanup
- OPD full-record / back-stack behavior was changed late and should be browser-verified before more routing edits

## What The Next Codex Should Do
Priority order:
1. stabilize OPD Phase 1 behavior
2. build OPD prescription templates
3. continue compatibility cleanup only after OPD behavior is stable

## Immediate Verification Targets
Check these first in the browser:
- `Today OPD` -> open patient -> save -> reopen
- `View Full Record` from OPD workspace
- back from shared EMR to OPD workspace
- structured lab add flow in OPD
- OPD AI treatment assist follow-up Q and A behavior

## Do Not Do
- do not continue from old `Phase 1 only` notes
- do not remove compatibility mirrors in one pass
- do not assume OPD routing is finished without browser verification
- do not spend time renaming historical route ids unless behavior requires it

## Read First
- `CODEX_HANDOFF.md`
- `REDESIGN_EXECUTION_PLAN.md`
