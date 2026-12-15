// ---------- goals and stars (Dec 4, Pat) ----------
// Five goals a stage and one for each ship, from the challenges page Pat picked ("We'll start with all of them and
// then alter them as needed"). Each goal met is a star, kept in the browser for good. Every 5 stars opens a lore card
// in the gallery, on a guardian's page. Casual mode and the attract demo don't count.
// where a goal counts:
//   stage: a run, or a stage practice from the start (it needs the whole stage, or what comes before the guardian)
//   boss:  those, and a guardian practice or the boss rush (it is only about the guardian fight)
//   run:   only a run from stage 1
const GOALS = {
  1: [
    { id: 's1_bloom', name: 'FULL BLOOM', desc: 'Full graft before the Dreadnought arrives', where: 'stage' },
    { id: 's1_cash', name: 'CASH IN', desc: 'Release 24 plates or more at once', where: 'stage' },
    { id: 's1_break', name: 'SHIPBREAKER', desc: 'Break all six Dreadnought locks inside 20 seconds', where: 'boss' },
    { id: 's1_og', name: 'OVERGROWTH', desc: 'Set off an Overgrowth', where: 'stage' },
    { id: 's1_clean', name: 'UNTOUCHED', desc: 'Clear the stage without a hit', where: 'stage' },
  ],
  2: [
    { id: 's2_sap', name: 'SAP THIEF', desc: 'Pull 30 plates off laser beams', where: 'stage', need: 30, key: 'sap' },
    { id: 's2_leech', name: 'LEECH HUNTER', desc: 'Kill 15 leeches before they latch on', where: 'stage', need: 15, key: 'leech' },
    { id: 's2_chain', name: 'CHAIN FIVE', desc: 'Chain 5 before the Matriarch', where: 'stage' },
    { id: 's2_gold', name: 'GOLD STANDARD', desc: 'Gold medals still dropping at the Matriarch', where: 'stage' },
    { id: 's2_hive', name: 'CLEAN HIVE', desc: 'Beat the Matriarch inside 40 seconds without a hit', where: 'boss' },
  ],
  3: [
    { id: 's3_hot', name: 'HOT PLATES', desc: 'Release 12 burning plates at once', where: 'stage' },
    { id: 's3_sun', name: 'SUNSTROKE', desc: 'Let a solar flare kill the Rival', where: 'stage' },
    { id: 's3_chain', name: 'MAX CHAIN', desc: 'Chain 10', where: 'stage' },
    { id: 's3_mirror', name: 'MIRROR BREAKER', desc: 'Beat the Heliostat inside 40 seconds', where: 'boss' },
    { id: 's3_clean', name: 'UNTOUCHED', desc: 'Clear the stage without a hit', where: 'stage' },
  ],
  4: [
    { id: 's4_shed', name: 'SHAKE IT OFF', desc: 'Shed 10 flukes with releases', where: 'stage', need: 10, key: 'shed' },
    { id: 's4_buzz', name: 'BUZZ SAW', desc: 'Buzz 100 bullets at full graft', where: 'stage', need: 100, key: 'buzz' },
    { id: 's4_og', name: 'DOUBLE GROWTH', desc: 'Two Overgrowths in the stage', where: 'stage', need: 2, key: 'og' },
    { id: 's4_free', name: 'NEVER SLOWED', desc: 'No fluke latches on all stage', where: 'stage' },
    { id: 's4_mirror', name: 'CLEAN MIRROR', desc: 'Beat the First Graft inside 55 seconds without a hit', where: 'boss' },
  ],
  5: [
    { id: 's5_cut', name: 'CLEAN CUT', desc: 'Release a full shell with no vine plates', where: 'stage' },
    { id: 's5_chain', name: 'ROOTED CHAIN', desc: 'Chain 10 before the Root appears', where: 'stage' },
    { id: 's5_gold', name: 'GOLD TO THE END', desc: 'Gold medals still dropping at stage clear', where: 'stage' },
    { id: 's5_root', name: 'ROOT OUT', desc: 'Beat the Root inside 2 minutes', where: 'boss' },
    { id: 's5_credit', name: 'ONE CREDIT', desc: 'Clear all five stages without continuing', where: 'run' },
  ],
};
const SHIP_GOALS = [
  { id: 'sh_lancer', ship: 0, name: 'STEADY HAND', desc: 'Lancer: hold chain 10 through a whole guardian fight' },
  { id: 'sh_gull', ship: 1, name: 'ARMOUR PIERCER', desc: 'Pike: break 10 armoured foes with the spear in a run', need: 10, key: 'spear' },
  { id: 'sh_halo', ship: 2, name: 'LOCK AND LOAD', desc: 'Halo: 5 lock-on kills in one hold of focus', need: 5, key: 'lock' },
  { id: 'sh_mantis', ship: 3, name: 'POINT BLANK', desc: 'Mantis: 50 point-blank kills in one stage', need: 50, key: 'pb' },
];
const GOAL_COUNT = 25 + SHIP_GOALS.length;
// Dec 15 overnight (idea C): the bio Stage 2 test flies its own five, framed as bounties on Wren's contract.
// Limits from 10 bot runs (Dec 15): the bot meets the Warden, Ossuary and squadron ones about half the time and
// the clean run about 4 in 10; the supply pod is the easy one. They sit apart from the 25 (not counted toward GOAL_COUNT or the lore cards) while the bio stage is a test.
const BIO_GOALS = [
  { id: 'b2_arms', name: 'DISARMED', desc: 'Tear both arms off the Bone Warden inside 9 seconds', where: 'stage' },
  { id: 'b2_pod', name: 'SUPPLY RUN', desc: 'Crack the supply pod on the edge before it drifts past', where: 'stage' },
  { id: 'b2_oss', name: 'OSSUARY RUN', desc: 'Bring down the Ossuary inside 36 seconds', where: 'stage' },
  { id: 'b2_sweep', name: 'CLEAN SWEEP', desc: 'Wipe 38 squadrons whole', where: 'stage', need: 38, key: 'sweep' },
  { id: 'b2_clean', name: 'UNTOUCHED', desc: 'Clear the stage without losing a ship', where: 'stage' },
];
function bioGoals(n) { return bioLook && n === 2; }
function goalList(n) { return bioGoals(n) ? BIO_GOALS : GOALS[n]; }
// the lore cards: one on each guardian's gallery page, opened every 5 stars (Pat may rewrite these)
const LORE = [
  { at: 5, type: 'warship', lines: ["The city's last warship. When the growth reached", 'the airfield, the crew sealed the hatches and flew.', 'The hive was already aboard.'] },
  { at: 10, type: 'matriarch', lines: ['Every swarm Wren has shot was born in her.', 'She does not command them. They are her,', 'spread thin across the sky.'] },
  { at: 15, type: 'helio', lines: ['A station built to catch sunlight for the city.', 'The hive grew mirrors over its panels', 'and learned to throw the sun.'] },
  { at: 20, type: 'firstgraft', lines: ['The first ship the hive ever took. It still flies', 'the way its pilot flew, and it knows the GRAFT', 'the way a mirror knows a face.'] },
  { at: 25, type: 'root', lines: ['Maro grew the GRAFT from a cutting of the Root.', 'Whatever the Root feels, the ship feels too.', 'That is why only it could reach the heart.'] },
];

let goalsDone = null;
function goalSet() { if (!goalsDone) { try { goalsDone = new Set(JSON.parse(store('graft.goals') || '[]')); } catch (e) { goalsDone = new Set(); } } return goalsDone; }
function goalHas(id) { return goalSet().has(id); }
function starCount() { let k = 0; for (const id of goalSet()) if (!id.startsWith('b2_')) k++; return k; }
function stageStars(n) { return (goalList(n) || []).filter(g => goalHas(g.id)).length; }
function loreOpen(type) { const l = LORE.find(o => o.type === type); return l && (TEST_BUILD || starCount() >= l.at) ? l : null; }

// this stage's tally (reset as each stage begins), this run's (reset by startGame), and the focus hold for the Halo
let gs = {}, grun = {}, gHold = 0, gHoldK = 0, gPrevF = false;
function goalStageReset() { gHoldK = 0; gs = { boss: false, sap: 0, leech: 0, shed: 0, buzz: 0, og: 0, slowed: false, pb: 0, steady: null, fresh: [] }; }
function goalRunReset() { grun = { spear: 0 }; }
goalStageReset(); goalRunReset();

// is this play one the goals count? A demo, the attract loop and casual mode are not
function goalLive() { return state === 'play' && !attract && MODE.key !== 'casual' && !(practice && practice.kind === 'demo'); }
function goalWhere(g) {
  const k = practice ? practice.kind : 'run';
  if (g.where === 'run') return k === 'run';
  if (g.where === 'boss') return k === 'run' || k === 'stage' || k === 'boss' || k === 'rush';
  return k === 'run' || k === 'stage';
}
function goalMeet(id) {
  if (!goalLive() || goalHas(id)) return;
  const g = (goalList(stageN) || []).find(o => o.id === id) || SHIP_GOALS.find(o => o.id === id);
  if (!g || (g.where && !goalWhere(g)) || (g.ship !== undefined && g.ship !== SHIP)) return;
  const before = starCount();
  goalSet().add(id); try { store('graft.goals', JSON.stringify([...goalsDone])); } catch (e) {}
  gs.fresh.push(id);
  // Dec 15: no mid-fight text in the bio stage (Pat, "I dont want chat spam"); the pause and clear screens list it
  if (bioGoals(stageN)) { sfx.oneup(); return; }
  showToast('GOAL  ·  ' + g.name, '#ffe48a'); sfx.oneup();
  const lore = LORE.find(l => before < l.at && starCount() >= l.at);
  if (lore) later(2.6, () => showToast('LORE CARD OPENED IN THE GALLERY', '#c9a8ff'));
}
// a counted goal: add to its tally and meet it once the tally is full
function goalAdd(id, n) {
  const g = (goalList(stageN) || []).find(o => o.id === id) || SHIP_GOALS.find(o => o.id === id);
  if (!g || !goalLive()) return;
  const bag = g.id === 'sh_gull' ? grun : gs;
  bag[g.key] = (bag[g.key] || 0) + (n || 1);
  if (bag[g.key] >= g.need) goalMeet(id);
}

// each frame of play
function goalTick() {
  if (state !== 'play') return;
  const b = bossRef && bossRef.guardian && !bossRef.dead ? bossRef : null;
  if (b) gs.boss = true;
  if (!gs.boss) {
    if (stageN === 2 && chain >= 5) goalMeet('s2_chain');
    if (stageN === 5 && chain >= 10) goalMeet('s5_chain');
  }
  if (stageN === 3 && chain >= 10) goalMeet('s3_chain');
  if (b && stageN === 2 && !gs.goldAt) { gs.goldAt = true; if (budLv >= 8) goalMeet('s2_gold'); }
  // the Lancer's steady hand: chain 10 when the guardian's fight starts, and never below it until it dies
  if (b && !b.dying && b.phase !== 'enter') {
    if (gs.steady === null) gs.steady = chain >= 10;
    else if (chain < 10) gs.steady = false;
  }
  if (focusing && !gPrevF) { gHold++; gHoldK = 0; }
  gPrevF = focusing;
}
function goalFullGraft() { if (stageN === 1 && !gs.boss) goalMeet('s1_bloom'); }
function goalRelease(N, hot, cut, og) {
  if (stageN === 1 && N >= 24) goalMeet('s1_cash');
  if (og && stageN === 1) goalMeet('s1_og');
  if (og && stageN === 4) goalAdd('s4_og');
  if (stageN === 3 && hot >= 12) goalMeet('s3_hot');
  if (stageN === 4 && cut) goalAdd('s4_shed', cut);
  if (stageN === 5 && N === 36 && !cut) goalMeet('s5_cut');
}
function goalKill(e, pb) {
  if (stageN === 2 && e.type === 'leech' && e.mode !== 'latched') goalAdd('s2_leech');
  if (SHIP === MANTIS && pb > 1) goalAdd('sh_mantis');
}
function goalSpearKill(e) { if (SHIP === 1 && e.armor && e.dead) goalAdd('sh_gull'); }
function goalLockKill(s, e) {
  if (SHIP !== 2 || !e.dead || !s.hold || s.hold !== gHold) return;
  if (++gHoldK >= 5) goalMeet('sh_halo');
}
function goalSap() { if (stageN === 2) goalAdd('s2_sap'); }
function goalBuzz() { if (stageN === 4) goalAdd('s4_buzz'); }
function goalSlowed() { if (stageN === 4 && state === 'play') gs.slowed = true; }
function goalLocksBroken(e) { if (stageN === 1 && (e.p1t || 0) < 20) goalMeet('s1_break'); }
function goalSunstroke() { if (stageN === 3) goalMeet('s3_sun'); }
// the stage is clear: the goals that need the whole stage, or the guardian's whole fight
function goalClear() {
  const s = stageStats || {}, whole = !practice || practice.kind === 'stage';
  const cleanAll = (type) => { const want = (ATK_NAMES[type] || []).length, l = atkLog.filter(a => a.type === type); return want > 0 && l.length >= want && l.every(a => a.clean); };
  if (whole && !s.lost) { if (stageN === 1) goalMeet('s1_clean'); if (stageN === 3) goalMeet('s3_clean'); }
  // Dec 4 (Pat: bots met these every run, "if they are too easy adjust accordingly"): limits set from 12 bot runs,
  // so the bot meets the medium ones about half the time and the hard ones about a third
  const quick = (lim) => s.bossT > 0 && s.bossT < lim;
  if (stageN === 2 && cleanAll('matriarch') && quick(40)) goalMeet('s2_hive');
  if (stageN === 4 && cleanAll('firstgraft') && quick(55)) goalMeet('s4_mirror');
  if (stageN === 3 && quick(40)) goalMeet('s3_mirror');
  if (stageN === 5 && quick(120)) goalMeet('s5_root');
  if (stageN === 4 && whole && !gs.slowed) goalMeet('s4_free');
  if (stageN === 5 && budLv >= 8) goalMeet('s5_gold');
  if (stageN === 5 && !practice && continues === 0) goalMeet('s5_credit');
  if (SHIP === 0 && gs.steady === true && s.bossT > 0) goalMeet('sh_lancer');
  if (bioGoals(stageN)) {
    if (s.ossDown && s.ossT > 0 && s.ossT < 36) goalMeet('b2_oss');
    if (whole && !s.lost) goalMeet('b2_clean');
  }
}

// ---------- drawing ----------
// a five-point star: gold when the goal is met, a dim shape when it isn't
function drawStar(x, y, r, on, col) {
  // filled by half-pixel rows, like diamond(), so it stays crisp in pixel mode
  const P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  ctx.fillStyle = on ? (col || '#ffd76a') : UI.mute;
  const a0 = ctx.globalAlpha; if (!on) ctx.globalAlpha = a0 * 0.55;
  for (let yy = y - r; yy < y + r; yy += 0.5) {
    const c = yy + 0.25, xs = [];
    for (let i = 0; i < 10; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 10]; if ((y1 <= c) !== (y2 <= c)) xs.push(x1 + (c - y1) / (y2 - y1) * (x2 - x1)); }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) ctx.fillRect(xs[i], yy, xs[i + 1] - xs[i], 0.5);
  }
  ctx.globalAlpha = a0;
}
function drawStageStars(n, cx, y, r) {
  const L = goalList(n) || [], gap = r * 2.6;
  L.forEach((g, i) => drawStar(cx + (i - (L.length - 1) / 2) * gap, y, r, goalHas(g.id)));
}
// the goal list: this stage's five and the ship's own, each with a star, the name and what it asks
function drawGoalList(x, y, w, fresh, list, gap) {
  const own = !list, L = list || [...(goalList(stageN) || []), SHIP_GOALS[SHIP]].filter(Boolean), dy = gap || 22;
  L.forEach((g, i) => {
    const yy = y + i * dy, on = goalHas(g.id), nu = fresh && fresh.includes(g.id);
    if (own && i === L.length - 1) { ctx.fillStyle = UI.vein; ctx.fillRect(x, yy - 12, w, 0.5); }
    if (nu) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 6);
    drawStar(x + 6, yy - 3, 4.5, on, nu ? '#ffffff' : '#ffd76a');
    ctx.globalAlpha = 1;
    txt(g.name + (nu ? '  NEW' : ''), x + 16, yy, 9, on ? UI.amber : UI.soft, 'left', FD, 600);
    const bag = g.id === 'sh_gull' ? grun : gs, got = own && g.key && !on ? bag[g.key] || 0 : null;
    txt((own ? g.desc.replace(/^[A-Za-z]+: /, '') : g.desc) + (got !== null && got > 0 ? '  (' + Math.min(got, g.need) + ' / ' + g.need + ')' : ''), x + 16, yy + 9, 6.5, UI.mute, 'left', FM, 500);
  });
}

// ---------- the goals screen (Dec 4, Pat): every goal and star, a page a stage and one for the ships ----------
// Opened from the title (T, a bumper, or the GOALS box). Left and right turn the pages; the foot of each page shows
// the lore cards and how many stars open each.
let gpage = 0;
function openGoals() { state = 'goals'; stateT = 0; gpage = 0; tone(720, 0.05, 'triangle', 0.05); }
function closeGoals() { state = 'title'; stateT = 0; tone(520, 0.05, 'triangle', 0.05); }
function goalsPage(d) { gpage = (gpage + d + 6) % 6; tone(640, 0.04, 'triangle', 0.04); }
function goalsKey(e) {
  e.preventDefault(); if (e.repeat) return;
  const a = KEYMAP[e.code];
  if (a === 'left') goalsPage(-1); else if (a === 'right') goalsPage(1);
  else if (stateT > 0.3 && a !== 'up' && a !== 'down') closeGoals();
}
function goalsTap(gx, gy) { if (gy > 140 && gy < 200 && (gx < 110 || gx > W - 110)) goalsPage(gx < W / 2 ? -1 : 1); else if (stateT > 0.3) closeGoals(); }
function drawGoals() {
  dim(0.78);
  card(84, 470);
  steelText('GOALS', W / 2, 120, 26, '#eef1f5', '#7f8a98', UI.red);
  drawStar(W / 2 - 34, 135, 4.5, true); txt(starCount() + ' / ' + GOAL_COUNT + ' STARS', W / 2 - 25, 138, 9, UI.amber, 'left', FM, 600);
  const ships = gpage === 5, n = gpage + 1;
  txt(ships ? 'SHIPS' : 'STAGE ' + n + '  ·  ' + STAGE_NAMES[n], W / 2, 166, 10, UI.txt, 'center', FD, 600);
  for (let i = 0; i < 2; i++) { chevron(54 - i * 4, 162, -1, i ? UI.vein : UI.red); chevron(W - 54 + i * 4, 162, 1, i ? UI.vein : UI.red); }
  if (!ships) drawStageStars(n, W / 2, 180, 4);
  ctx.fillStyle = UI.vein; ctx.fillRect(48, 192, W - 96, 0.5);
  drawGoalList(52, 214, W - 104, null, ships ? SHIP_GOALS : GOALS[n], 30);
  // the lore cards
  const ly = 372;
  ctx.fillStyle = UI.vein; ctx.fillRect(48, ly - 14, W - 96, 0.5);
  txt('LORE CARDS  ·  IN THE GALLERY', W / 2, ly, 8, UI.sub, 'center', FM, 500);
  const GN = { warship: 'HOLLOW DREADNOUGHT', matriarch: 'HIVE MATRIARCH', helio: 'THE HELIOSTAT', firstgraft: 'THE FIRST GRAFT', root: 'THE ROOT' };
  LORE.forEach((l, i) => {
    const y = ly + 20 + i * 18, on = starCount() >= l.at;
    drawStar(64, y - 3, 4, on, '#c9a8ff');
    txt(String(l.at), 76, y, 9, on ? '#c9a8ff' : UI.mute, 'left', FD, 600);
    txt(GN[l.type], 100, y, 9, on ? UI.txt : UI.mute, 'left', FD, 600);
    txt(on ? 'OPEN' : (l.at - starCount()) + ' MORE', W - 60, y, 8, on ? '#c9a8ff' : UI.mute, 'right', FM, 500);
  });
  txt(MODE.key === 'casual' ? 'Casual mode plays for fun: its goals do not count.' : padMode ? 'D-PAD LEFT / RIGHT: TURN THE PAGE' : touchMode ? 'Tap an arrow to turn the page.' : 'LEFT / RIGHT: TURN THE PAGE', W / 2, 500, 7, UI.mute, 'center', FM, 500);
  if (stateT > 0.6) blinkPrompt(prompt2('TO GO BACK'), 526);
}
