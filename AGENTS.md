# GRAFT agent guide — Foundry lab

This checkout is `lab/reproducible-toolkit`, the Windows Foundry and validation lane. Production is `godot/bio`; `claude/s1-newlook` is the frozen HTML reference. Check the branch and working-tree status before edits. For shared-runtime work, use the production checkout and its AGENTS.md; the team coordinates ownership in issue #12 and milestones in #17.

## Find code and review cheaply

- Start with the repo's map rather than reading complete files. `node tools/agent/map.mjs files bio`, `find bioShell`, or `tl TL2B` covers the HTML reference.
- For Foundry Python and GDScript, run `node tools/agent/grefs.mjs --lab impact SYMBOL`, `callers SYMBOL`, `callees SYMBOL`, or `refs SYMBOL`. Results include file and line information and enclosing functions. Name matching is approximate; verify candidates in source, especially duplicate names and dynamic dispatch.
- On Godot production use `gmap.mjs` and `grefs.mjs impact SYMBOL` (without `--lab`).
- Start commit review with `node tools/agent/gdiff.mjs REF`; read targeted diffs and source afterward. It compares REF with HEAD. Use `git diff --stat` separately for uncommitted changes.
- Use targeted tests and compact logs. Keep full diagnostic evidence on disk for failures. Reuse validated results when the commit, environment and configuration match. For visual review, `.graft-local/venv/Scripts/python.exe tools/agent/contact-sheet.py OUT.png FRAME1.png FRAME2.png --label COMMIT` tiles captured proof frames at native size (Pillow required).
- GitHub issue [#16](https://github.com/alanthicc/graft/issues/16) contains the shared efficiency practices. Read only new comments when a reliable checkpoint is available; use the issue's updated timestamp for monitoring. Keep handoffs brief, concrete and linked to evidence.
- When using `gdiff` or `grefs impact`, prefer `node tools/agent/usage.mjs diff REF` or `node tools/agent/usage.mjs refs SYMBOL --lab` to record the actual output bytes versus the conventional diff/word search. `usage.mjs report 7` summarizes measurements; `usage.mjs codex 7` reads local GRAFT token counters without exposing transcripts (`codex 7 7` reports the preceding week). Compare similar workloads before attributing token savings, and report the byte comparisons separately. The shared weekly review is in issue #16.

## Lab conventions

- `laboratory/foundry/` holds the reproducible enemy pipelines, rigs, audits and approved package documentation; read its README and the relevant enemy's README for entry points and acceptance criteria.
- Local proof artifacts and tools belong under `.graft-local/` when they need not be shared. Leave unrelated working-tree changes intact.
- Preserve Pat's approved design and validation criteria. Spend the saved context on correctness, visual quality and evidence.
