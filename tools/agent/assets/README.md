# Asset handoff v1 · issue #19

From the **Godot** checkout, Python 3.10+ and Git:

    git fetch --no-tags origin 03798f13f522d54e9a519e3ef435a375959aaaf8
    python tools/agent/assets/check.py --audit
    python tools/agent/assets/check.py
    python tools/agent/assets/test_gate.py

Pass explicit JSON paths for an isolated package. Default is every record under
`godot/data/assets`. Exit 1 blocks a malformed handoff. Fetch each recorded
source SHA first (also add the pinned SHA to CI). This gate never writes to art,
changes the registry or awards approval. Issue #19 is the durable review record.

Use the Gunship JSON as a worked example. It measures the **existing** native
cells against the runtime contract, not the identity of the new Gunship.
Muse owns replacement decomposition and Claude owns the playable destruction
pilot. Never label this sample a production replacement. See the lock at
[03798f13](../../../../../tree/03798f13f522d54e9a519e3ef435a375959aaaf8/docs/high-orbit-art-lock).

- One `graft.asset/1` record per id. Cite exact master path, full Git commit,
  original SHA-256, approval path and verbatim citation at that commit. Record
  issue number, owner, next owner, gate and evidence. A human verifies scope
  and identity of the approval. Build and test references required at playable
  review, Pat's issue comment at acceptance. Never infer acceptance.
- Layers are in draw order. Sprite keys reference art/manifest.json, which
  remains authoritative for **sheet** dimensions and offsets. Cell and pivot
  are native pixels, origin top left; grid is columns, rows. Exactly one null
  parent. Optional mount names a parent socket. Sockets and emitter anchors
  use registered local art coordinates. Declare empty maps/arrays explicitly.
  Collision circles [dx,dy,radius] are combat pixels from the component center.
  For legacy Gunship, sockets are 114×160 before MG_S=1.5. The turret
  muzzle is the open center cell only. All other angles remain in gunship.json.
- Record movement, damage, future fire on loss, audio or explicit N/A.
  Pink allows grafting, red forbids it. Hazardous debris requires a telegraph.
  Check source death, collision, visibility and timing in the game separately.
- Audit reports missing loose sprites separately from strict modular checks.
  Preserve existing generated aliases, Kagura rig, Hunter bank files,
  docs/provenance-register.md, tools/agent/export_inventory.py and gcheck.sh.
  Rights, artistic fidelity, performance and playable approval require review.

## Muse authoring adapter

At Muse's production-19 commit fc9e7d5c, run Muse's own tests/validator for
the JSON structure and pass the same manifest/gunship.asset.json to
`python tools/agent/assets/check.py --decomposition PATH` from this checkout.
Fetch the pinned master and runtime revision first. This second check compares
all runtime blob IDs and the working files (including registered anchors), the
master blob and byte count, and the live PNG sheet grid for every listed pose.
It deliberately fails on runtime drift: review and re-pin with the author.
