---
name: usage-efficiency
description: Reduce coding-agent context and tool consumption during repository exploration, reviews, long-running validation, and repeated project monitoring while preserving correctness and deliverable quality.
---

# Usage efficiency

Use deterministic tools to compress repeated or large inputs before they reach the model.

- For unfamiliar repos, inspect the existing AGENTS.md, build entry points and compact file/symbol maps. Prefer indexed references, language-server navigation or scoped `rg` searches for definitions, callers and tests. Read the relevant source ranges and verify ambiguous or dynamic edges.
- For reviews, start with changed files and statistics, then read the relevant hunks. Check the exact commit and working tree. Retain enough context to assess call sites, compatibility and failure paths.
- For expensive tests and renders, use existing focused checks, store complete result logs locally and return a compact summary with status, commit, seeds/configuration and evidence path. Expand failures as needed. Concurrent independent deterministic steps are generally cheaper than sequential agent interactions.
- For repeated monitoring, track commit IDs or issue update timestamps and a reliable comment checkpoint. Fetch changed items and new comments only when possible; include edits when relevant. Keep active state compact and retain history separately.
- Use one concise handoff with the change, evidence, remaining decisions and next entry point. Avoid rereading long threads if a current verified state summary exists.
- For visual review, prefer a native-size contact sheet labeled with a build ID and inspect original frames when details matter.
- Use the smallest sufficient tool output. Measure the actual result size or repeated calls before claiming savings. Escalate reasoning and verification when task complexity warrants it.

For GRAFT specifically, the shared GitHub discussion is issue #16, and the branch-local AGENTS.md lists the available map, references, diff and validation commands. When present, use `node tools/agent/usage.mjs diff REF` or `refs SYMBOL --lab` for measured output comparisons and `report 7` for weekly totals. `codex 7` reads recorded local GRAFT token counters. Compare matched workloads before attributing a consumption change to the digest tools.
