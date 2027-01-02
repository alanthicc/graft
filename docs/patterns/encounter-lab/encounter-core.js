// GRAFT encounter lab core — shared by authoring UI (browser) and tests (node).
// One data format for simulator + Godot runner (issue #18). No DOM, no rendering.
// Conventions (match godot/scripts/game.gd g.fire): field 360x640, y down,
// angle_deg 0 = right, 90 = down, increasing clockwise on screen; speed px/s.
// Pink = graftable, red = ungraftable. Compatibility is explicit data, never
// inferred from ammunition identity/look.
(function (root) {
  "use strict";
  const COMPAT = { pink: true, red: false }; // compatibility -> graftable
  const PATTERNS = ["fan", "ring", "stream", "aimed", "spiral"];
  const EASES = ["linear", "smooth", "hold"];

  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function memberKey(g, m) { return g + "/" + m; }

  function validate(enc) {
    const e = [];
    const err = (p, m) => e.push(p + ": " + m);
    if (!enc || typeof enc !== "object") return ["root: not an object"];
    if (enc.schema !== "graft.encounter") err("schema", 'must be "graft.encounter"');
    if (enc.version !== 1) err("version", "must be 1");
    if (!enc.id) err("id", "required");
    if (!isNum(enc.duration_s) || enc.duration_s <= 0) err("duration_s", "must be > 0");
    const pc = enc.phase_clock || {};
    if (!isNum(pc.period_s) || pc.period_s <= 0) err("phase_clock.period_s", "must be > 0");
    const phaseIds = new Set();
    (pc.phases || []).forEach((p, i) => {
      if (!p.id || phaseIds.has(p.id)) err("phase_clock.phases[" + i + "].id", "missing/duplicate");
      phaseIds.add(p.id);
      if (!isNum(p.start_s) || !isNum(p.end_s) || p.end_s <= p.start_s)
        err("phase_clock.phases[" + i + "]", "need 0 <= start_s < end_s");
      else if (isNum(pc.period_s) && p.end_s > pc.period_s)
        err("phase_clock.phases[" + i + "].end_s", "exceeds period_s");
    });
    const members = new Map(); // "group/member" -> member
    const groupIds = new Set();
    if (!Array.isArray(enc.groups) || !enc.groups.length) err("groups", "need >= 1 group");
    (enc.groups || []).forEach((g, gi) => {
      const gp = "groups[" + gi + "]";
      if (!g.id || groupIds.has(g.id)) err(gp + ".id", "missing/duplicate");
      groupIds.add(g.id);
      if (!g.spawn || !isNum(g.spawn.at_s) || g.spawn.at_s < 0) err(gp + ".spawn.at_s", "must be >= 0");
      if (!Array.isArray(g.members) || !g.members.length) err(gp + ".members", "need >= 1 member");
      (g.members || []).forEach((m, mi) => {
        const mp = gp + ".members[" + mi + "]";
        if (!m.id) err(mp + ".id", "required");
        const k = memberKey(g.id, m.id);
        if (members.has(k)) err(mp + ".id", "duplicate member " + k);
        members.set(k, m);
        if (!m.kind) err(mp + ".kind", "required (existing enemy kind, e.g. loop/gunship)");
        if (m.hp !== undefined && (!isNum(m.hp) || m.hp <= 0)) err(mp + ".hp", "must be > 0");
        const wps = (m.path && m.path.waypoints) || [];
        if (!wps.length) err(mp + ".path.waypoints", "need >= 1 waypoint");
        let prev = -Infinity;
        wps.forEach((w, wi) => {
          if (!isNum(w.t) || !isNum(w.x) || !isNum(w.y)) err(mp + ".path.waypoints[" + wi + "]", "need numeric t,x,y");
          if (isNum(w.t) && w.t < prev) err(mp + ".path.waypoints[" + wi + "].t", "waypoints must be time-ordered");
          prev = w.t;
          if (w.ease && !EASES.includes(w.ease)) err(mp + ".path.waypoints[" + wi + "].ease", "one of " + EASES.join("/"));
        });
      });
    });
    // Optional Projectile Foundry profiles, keyed by sequence[].ammo.
    // Compatibility stays explicit on the sequence entry; a reacting carrier
    // must be red (ungraftable) until resolution (Codex #18 contract).
    const profiles = enc.projectile_profiles || {};
    if (enc.projectile_profiles !== undefined &&
        (typeof profiles !== "object" || Array.isArray(profiles)))
      err("projectile_profiles", "must be an object keyed by ammo");
    Object.entries(profiles).forEach(([ammo, prof]) => {
      const pp = "projectile_profiles." + ammo;
      if (!prof || typeof prof !== "object") { err(pp, "must be an object"); return; }
      const r = prof.reaction;
      if (r !== undefined) {
        if (!["bloom", "molt", "incubator"].includes(r.kind))
          err(pp + ".reaction.kind", "one of bloom/molt/incubator");
        if (!isNum(r.after_s) || r.after_s <= 0) err(pp + ".reaction.after_s", "must be > 0");
        if (!(r.result in COMPAT)) err(pp + ".reaction.result", 'must be "pink" or "red"');
      }
    });
    const emitterIds = new Set();
    (enc.emitters || []).forEach((em, i) => {
      const p = "emitters[" + i + "]";
      if (!em.id || emitterIds.has(em.id)) err(p + ".id", "missing/duplicate");
      emitterIds.add(em.id);
      const src = em.source || {};
      if (!members.has(memberKey(src.group, src.member)))
        err(p + ".source", "unknown member " + memberKey(src.group, src.member));
      if (!isNum(em.start_s) || em.start_s < 0) err(p + ".start_s", "must be >= 0 (encounter time)");
      if (em.end_s !== undefined && em.end_s !== null && (!isNum(em.end_s) || em.end_s <= em.start_s))
        err(p + ".end_s", "must be > start_s or null");
      if (!isNum(em.period_s) || em.period_s <= 0) err(p + ".period_s", "must be > 0");
      if (em.phase_offset_s !== undefined && !isNum(em.phase_offset_s)) err(p + ".phase_offset_s", "must be numeric");
      (em.phases || []).forEach(ph => { if (!phaseIds.has(ph)) err(p + ".phases", "unknown phase " + ph); });
      const pat = em.pattern || {};
      if (!PATTERNS.includes(pat.type)) err(p + ".pattern.type", "one of " + PATTERNS.join("/"));
      if (!Number.isInteger(pat.count) || pat.count < 1 || pat.count > 64) err(p + ".pattern.count", "integer 1..64");
      if (!isNum(pat.speed) || pat.speed <= 0) err(p + ".pattern.speed", "must be > 0 px/s");
      if (!isNum(pat.angle_deg)) err(p + ".pattern.angle_deg", "required (90 = down)");
      const seq = pat.sequence;
      if (!Array.isArray(seq) || !seq.length) err(p + ".pattern.sequence", "need >= 1 entry");
      (seq || []).forEach((s, si) => {
        const sp = p + ".pattern.sequence[" + si + "]";
        if (!(s.compatibility in COMPAT)) err(sp + ".compatibility", 'must be "pink" or "red"');
        // The one hard semantic rule: pink graftable, red never.
        if (s.graftable !== undefined && s.graftable !== COMPAT[s.compatibility])
          err(sp + ".graftable", s.compatibility + " must be graftable=" + COMPAT[s.compatibility]);
        if (!s.ammo) err(sp + ".ammo", "required identity (independent of compatibility)");
        if (s.ammo && profiles[s.ammo] && profiles[s.ammo].reaction && s.compatibility !== "red")
          err(sp + ".compatibility", "reacting carrier must be red until resolution");
      });
    });
    return e;
  }

  function ease(u, kind) {
    if (kind === "smooth") return u * u * (3 - 2 * u);
    if (kind === "hold") return u < 1 ? 0 : 1;
    return u;
  }
  // Member position at encounter time t (seconds since encounter start).
  // Waypoint t is seconds since group spawn. Before spawn / after last
  // waypoint (unless path.loop) the member holds the end position.
  function memberPos(enc, group, member, t) {
    const local = t - group.spawn.at_s;
    const wps = member.path.waypoints;
    if (local <= wps[0].t) return { x: wps[0].x, y: wps[0].y, spawned: local >= 0 };
    const span = wps[wps.length - 1].t - wps[0].t;
    let lt = local;
    if (member.path.loop && span > 0) lt = wps[0].t + ((local - wps[0].t) % span);
    for (let i = 1; i < wps.length; i++) {
      if (lt <= wps[i].t) {
        const a = wps[i - 1], b = wps[i];
        const u = ease((lt - a.t) / Math.max(1e-9, b.t - a.t), b.ease);
        return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, spawned: true };
      }
    }
    const last = wps[wps.length - 1];
    return { x: last.x, y: last.y, spawned: true };
  }

  function phaseAt(enc, t) {
    const pc = enc.phase_clock, ct = ((t % pc.period_s) + pc.period_s) % pc.period_s;
    const ph = (pc.phases || []).find(p => ct >= p.start_s && ct < p.end_s);
    return ph ? ph.id : null;
  }

  // Deterministic, stateless: bullets alive at time t. Scrubbing to t always
  // yields the same field. opts: {player:{x,y}, deadAt:{"group/member":t}}
  // Aimed shots aim at opts.player at emission time (preview approximation;
  // Godot runner aims at the live Hunter — same data, live input).
  function bulletsAt(enc, t, opts) {
    opts = opts || {};
    const player = opts.player || { x: 180, y: 545 };
    const deadAt = opts.deadAt || {};
    const byKey = {};
    enc.groups.forEach(g => g.members.forEach(m => { byKey[memberKey(g.id, m.id)] = { g, m }; }));
    const out = [];
    for (const em of enc.emitters || []) {
      const src = byKey[memberKey(em.source.group, em.source.member)];
      if (!src) continue;
      const pat = em.pattern;
      const end = em.end_s == null ? enc.duration_s : Math.min(em.end_s, enc.duration_s);
      const first = em.start_s + (em.phase_offset_s || 0);
      const death = deadAt[memberKey(em.source.group, em.source.member)];
      for (let k = 0, et = first; et <= Math.min(t, end) + 1e-7; k++, et = first + k * em.period_s) { // end epsilon matches Godot runner
        if (em.phases && em.phases.length && !em.phases.includes(phaseAt(enc, et))) continue;
        if (em.stop_on_source_death !== false && death !== undefined && et >= death) continue;
        const pos = memberPos(enc, src.g, src.m, et);
        if (!pos.spawned) continue;
        const ex = pos.x + (em.offset ? em.offset.x || 0 : 0);
        const ey = pos.y + (em.offset ? em.offset.y || 0 : 0);
        const entry = pat.sequence[k % pat.sequence.length];
        let base = pat.angle_deg + k * (pat.angle_step_deg || 0);
        if (pat.type === "aimed") base = Math.atan2(player.y - ey, player.x - ex) * 180 / Math.PI + (pat.angle_deg - 90);
        for (let i = 0; i < pat.count; i++) {
          let ang = base;
          if (pat.type === "fan" && pat.count > 1) ang = base + (i / (pat.count - 1) - 0.5) * (pat.spread_deg || 0);
          if (pat.type === "ring") ang = base + i * 360 / pat.count;
          if (pat.type === "stream" || pat.type === "spiral") ang = base + i * (pat.spread_deg || 0);
          const spd = pat.speed + i * (pat.speed_step || 0);
          const rad = ang * Math.PI / 180, age = t - et;
          const bx = ex + Math.cos(rad) * spd * age, by = ey + Math.sin(rad) * spd * age;
          if (bx < -60 || bx > 420 || by < -60 || by > 700) continue;
          out.push({ x: bx, y: by, vx: Math.cos(rad) * spd, vy: Math.sin(rad) * spd,
            compatibility: entry.compatibility, graftable: COMPAT[entry.compatibility],
            ammo: entry.ammo, look: entry.look, emitter: em.id, emitted_s: et,
            profile: (enc.projectile_profiles || {})[entry.ammo] || null });
        }
      }
    }
    return out.sort((a, b) => a.emitted_s - b.emitted_s || (a.emitter < b.emitter ? -1 : 1));
  }

  // First on-screen time (path y>=0, linear between waypoints; matches
  // audit_first_fire.py) and exposed-before-first-fire per member.
  function entryTime(enc, group, member) {
    const wps = member.path.waypoints;
    for (let i = 0; i < wps.length; i++) {
      if (wps[i].y >= 0) {
        if (i === 0) return group.spawn.at_s + wps[0].t;
        const a = wps[i - 1], b = wps[i];
        const u = (0 - a.y) / Math.max(1e-9, b.y - a.y);
        return group.spawn.at_s + a.t + u * (b.t - a.t);
      }
    }
    return null;
  }
  function firstFire(enc) {
    const out = {};
    for (const g of enc.groups || []) for (const m of g.members || []) {
      const entry = entryTime(enc, g, m);
      const starts = (enc.emitters || [])
        .filter(e => e.source.group === g.id && e.source.member === m.id)
        .map(e => e.start_s + (e.phase_offset_s || 0));
      const first = starts.length ? Math.min(...starts) : null;
      out[memberKey(g.id, m.id)] = { entry_s: entry, first_fire_s: first,
        exposed_s: (entry !== null && first !== null) ? first - entry : null, hp: m.hp };
    }
    return out;
  }
  // Editor helper: author start relative to entry, store absolute start_s.
  function startAfterEntry(enc, emitter, afterEntryS) {
    const g = enc.groups.find(g => g.id === emitter.source.group);
    const m = g && g.members.find(m => m.id === emitter.source.member);
    if (!m) return null;
    const entry = entryTime(enc, g, m);
    if (entry === null) return null;
    emitter.start_s = Math.round((entry + afterEntryS) * 1000) / 1000;
    return emitter.start_s;
  }

  const api = { validate, memberPos, phaseAt, bulletsAt, entryTime, firstFire, startAfterEntry, COMPAT, PATTERNS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.GraftEncounter = api;
})(typeof window !== "undefined" ? window : globalThis);
