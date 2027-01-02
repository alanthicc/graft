#!/usr/bin/env node
// A brief in, three encounters out (docs/patterns/encounter-lab/composer.js, the same code the panel uses).
//   node tools/agent/compose.mjs OUTDIR --type=hybrid --secs=40 --tier=3 --pressure=0.5 --graft=0.5 --seed=7 [--lock=0:ribbon-lesson,2:...]
//   node tools/agent/compose.mjs OUTDIR --each     every library pattern by itself, 12 s
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const need = createRequire(import.meta.url);
const C = need("../../docs/patterns/encounter-lab/composer.js"), R = need("../../docs/patterns/encounter-lab/recipes.js");
const out = process.argv[2], a = Object.fromEntries(process.argv.slice(3).map(v => v.replace(/^--/, "").split("=")));
const num = (k, d) => a[k] === undefined ? d : Number(a[k]);
fs.mkdirSync(out, { recursive: true });
const brief = { archetype: a.type || "hybrid", duration_s: num("secs", 40), tier: num("tier", 3), pressure: num("pressure", 0.5), graft: num("graft", 0.5), seed: num("seed", 7) };
if (a.lock) brief.locks = Object.fromEntries(a.lock.split(",").map(v => v.split(":")));
const save = (n, e) => { fs.writeFileSync(path.join(out, n + ".json"), JSON.stringify(e, null, 1)); console.log(n, e.composer ? e.composer.candidate + ": " + e.composer.segments.map(s => s.pattern).join(" > ") : ""); };
if ("each" in a) for (const id of Object.keys(R.RECIPES)) {
  const D = 12, p = R.draw(id, brief, "one", 0, D);
  save(id, { schema: "graft.encounter", version: 1, id, duration_s: D, phase_clock: { period_s: D, phases: [{ id: "one", start_s: 0, end_s: D }] }, groups: [{ id: "one", spawn: { at_s: 0 }, members: p.members }], emitters: p.emitters });
} else C.compose(brief).forEach((c, i) => save("abc"[i], c.encounter));
