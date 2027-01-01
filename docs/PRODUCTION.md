# GRAFT Production Manual
Owner and final creative authority: Pat. Approved initiative 2027-01-01.
Start at /AGENTS.md. Art authority: GRAFT_Art_Bible.md and visual-references/README.md. Existing explicit asset approvals remain valid; missing records are not grounds for redesign.

## One task, one record
Use a GitHub issue as the handoff record. Record asset ID, target branch, owner, dependencies, exact reference links and commit hashes, scope, status, next action and evidence. States: brief, concept, concept-approved, decomposition, implementation, validation, playable-review, accepted, blocked. Only Pat can approve concept or playable acceptance. Other transitions require evidence. Do not infer approval from silence.

## Ordered gates
1. Brief: stage, combat role, tier, silhouette, engineering, anatomy, movement, attacks, compatibility, damage scope, constraints. Read references and existing assets.
2. Concept: show alternatives and compare craftsmanship to visual exemplars. Pat selects; archive exact original and record hash.
3. Decomposition: preserve silhouette; plan layers, pivots, attachments, emitters, hitboxes, motion, damage states, audio and export requirements. Mark irrelevant fields explicitly. Review feasibility before construction.
4. Implementation: reuse current Godot systems; isolate branch and files; use approved artwork. No unrelated edits.
5. Motion/effects: travel, attack, banking, transformation, damage and death as applicable. Validate pink/red readability.
6. Validation: check manifest, asset paths, approvals, collision, emitters, deterministic reset, performance, gameplay and visual fidelity. Record actual test commands and results; mark unrun tests.
7. Playable review: deliver build/clip, controls, test scenario, known limitations and commit. Pat approves or requests revisions.
8. Acceptance: update registry/issue, preserve approved source, merge only with approval. Next owner can retrieve all evidence from issue without Pat restating requirements.

## Damage and destruction — approved direction
Hybrid cosmetic and selected functional damage. Small fighters: immediate expressive destruction. Medium enemies: structural separation where appropriate. Selected heavy enemies and bosses: authored destructible components that alter behavior and future emissions. Reusable lightweight debris physics, pooled effects, modular attachment points, rupture and damage states. Debris harmless by default; hazards require telegraph. Effects cannot obscure live bullets. Hunter damage cosmetic by default; controls remain reliable. No universal mandatory death animation or component simulation.

## Projectile and encounter direction — approved
Four ammunition families: conventional, biological, hybrid, incomprehensible. Physical identity, behavior and compatibility independent. Pink graftable, red ungraftable. Action-driven shmup with choreographed bullet hell elements, varied assault/tactical/pattern/hybrid/spectacle pacing. Enemy cooperation, synchronization and disruption are available tools. Issue #18 owns the playable authoring pilot.

## Toolkit roadmap
P0: audit existing manifests, registry, queue, branch conventions; adopt one schema and issue handoff format; reconcile approved assets without overwriting.
P1: extend existing pattern library and Godot timeline through #18; modular asset assembler with attachment points and layers.
P2: motion and destruction authoring, shared effects, validation and build automation. First prove on one existing approved heavy enemy; do not redesign it. Validate functional weapon loss, cosmetic Hunter damage, safe debris and bullet visibility.
P3: unified interface only after end-to-end pilot works.
Do not build a parallel engine or pause all game content for tooling.

## Automation boundaries
GitHub issues are durable work queues, not agent execution. CI can validate manifests, run tests and produce build artifacts once configured. Agent activation requires a connected orchestrator or explicit invocation. No claim of automatic handoff until demonstrated. Report next owner, blockers and evidence in issue. Pat should only need to approve creative decisions and playable builds, not relay technical details.

## Handoff template
Asset/task ID:
Owner / next owner:
Branch / commit:
Dependencies:
Approved reference links and approval evidence:
Current gate:
Deliverables and acceptance criteria:
Tests run / results / unrun:
Build or visual evidence:
Blockers / decisions needed:
Next action:
