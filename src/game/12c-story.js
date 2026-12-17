// ---------- the story: Wren and Maro ----------
// A few lines in a black bar before each stage and each stage guardian, an ending after the Root, then credits.
// The game holds still while they talk. A press shows the whole line, a second press moves on, the pause button
// skips the scene; left alone, each line moves on by itself once it has been on screen long enough to read.
// Wren flies the GRAFT. Maro guides him from the ground, and grew his ship from a cutting of the Root.
// mood 0 is calm; 1 is Wren set on something, or Maro afraid for him. fx 'static' breaks the picture up.
const STORY = {
  s1: [['maro', 0, 'The growth reached the city overnight. Now the sky is turning red.'],
       ['wren', 1, "Then I'll cut a hole in it."],
       ['maro', 0, 'Let their shots pass close. This ship keeps what it touches.']],
  warden: [['maro', 0, 'Something big is sealing the way up.'],
           ['wren', 1, 'Not for long.']],
  s2: [['wren', 0, 'It followed us all the way up here?'],
       ['maro', 0, 'No. It came from up here.']],
  matriarch: [['maro', 0, "That's a queen. Everything you've shot came out of her."],
              ['wren', 1, 'Then it ends with her.']],
  s3: [['wren', 0, "There's machinery down in those canyons. Pipes, pylons... it's grown right into the rock."],
       ['maro', 0, 'And it is feeding on it. Stay out of the flares.']],
  corona: [['wren', 0, "It's wearing the sun like a crown."],
           ['maro', 0, 'Then take the crown.']],
  s4: [['maro', 0, 'This is where it began. The first thing it ever grafted.'],
       ['wren', 0, "You talk like you've been here before."]],
  firstgraft: [['maro', 1, "Wren, whatever it says to you, don't listen."]],
  s5: [['wren', 0, 'This ship grows the same way they do. Why?'],
       ['maro', 0, 'Because I grew it from a cutting of the Root.'],
       ['wren', 1, "Then it's the only thing that can reach the heart of it."],
       ['maro', 1, "If you graft into the Root, you won't come back out."],
       ['wren', 1, 'I know. Keep the light on for everyone else.']],
  root: [['wren', 0, "It's speaking in your voice."],
         ['maro', 1, 'Please, Wren. There has to be another way.'],
         ['wren', 1, "There isn't. Thank you for the ship, Maro."]],
  end: [['wren', 1, "I'm inside. Everything I grafted is letting go."],
        ['maro', 1, "Wren, your signal's breaking up!"],
        ['wren', 0, "The sky's turning blue. Tell them it's over.", 'static'],
        ['maro', 1, 'Wren? ...Wren.']],
  post: [['wren', 0, '...Maro? I can see the sky.', 'static']],
};
// Dec 14 (Pat: "Rewrite is fine", Wren he/him): the bio-armour Stage 2 tells its own story (test link only).
// The fleet was grown from bone in Maro's yards; the hulls kept growing, took their crews into the armour and climbed
// the Spire to orbit. Wren is a hunter on contract for the flagship, flying his own ship (Pat: the sash and trinkets
// are his); the contract fitted it with Maro's grown heart and its weapons. The heart keeps every shot it touches, so
// the ship grows a little more like them (INFECTION). Shown in the bio practice picks, unless story is off.
STORY.bio_s2 = [['maro', 0, "That's the Spire. The fleet we grew climbed it, and it never came back down."],
                ['wren', 1, 'The contract is for the flagship. Everything else is a bonus.'],
                ['maro', 0, "The heart I put in your ship keeps every shot it touches. Don't let it keep too much."]];
// Dec 14 coherence tidy (Pat: middle scenes fine, a new boss scene could be useful): the orphaned Warden
// scene is cut (wave elite now, no banner, no rescue promised); the Admiral gets the contract payoff.
STORY.admiral = [['maro', 1, 'There she is. The flagship grew into the Spire, and the fleet grew around her.'],
                 ['wren', 1, 'Then the contract ends here.'],
                 ['maro', 1, 'Careful, Wren. Your heart is answering hers.']];
STORY.ossuary = [['wren', 0, 'The entire hull is bone, whose?'],
                 ['maro', 1, 'Everyone who ever crewed this fleet. It keeps them.'],
                 ['wren', 1, 'Not after today.']];
STORY.helio = [['wren', 0, "It's catching the sun in mirrors."], ['maro', 0, 'Then break the mirrors.']];   // v36: the Heliostat, in the Corona's place

const NAMES = { wren: 'WREN', maro: 'MARO' }, VOICE_COL = { wren: '#8fd8ff', maro: '#d6b8ff' };
let storyOn = store('graft.story') !== '0';
let talk = null;
const TALK_CPS = 42;
function talkWrap(s, n) {
  const out = []; let line = '';
  for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) out.push(line);
  return out;
}
// start a scene by its key; done runs when it ends (skipped or not). Returns false when there is nothing to show.
function storyTalk(key, done, force) {
  const lines = STORY[key];
  if (!lines || (!force && (!storyOn || practice))) { if (done) done(); return false; }
  talk = { key, lines, i: 0, n: 0, t: 0, hold: 0, done, wrap: talkWrap(lines[0][2], 40), blip: 0 };
  relHeld = false; for (const k in keys) keys[k] = false;
  return true;
}
function talkLine() { return talk.lines[talk.i]; }
function talkFull() { return talk.n >= talkLine()[2].length; }
function talkNext() {
  if (!talk) return;
  if (!talkFull()) { talk.n = talkLine()[2].length; return; }
  talk.i++; talk.n = 0; talk.t = 0; talk.hold = 0;
  if (talk.i >= talk.lines.length) { talkEnd(); return; }
  talk.wrap = talkWrap(talkLine()[2], 40);
  tone(660, 0.03, 'triangle', 0.03);
}
function talkSkip() { if (talk) talkEnd(); }
function talkEnd() { const d = talk && talk.done; talk = null; if (stageIntro && !stageIntro.done) stageIntro.t = Math.max(stageIntro.t, stageIntro.dur - 0.8); if (d) d(); }   // skip/end: card lifts within 0.8s, never hangs
function updateTalk(dt) {
  if (!talk) return;
  talk.t += dt;
  const L = talkLine(), len = L[2].length;
  if (talk.t > 0.35 && talk.n < len) {
    const was = Math.floor(talk.n); talk.n = Math.min(len, talk.n + TALK_CPS * dt);
    if (Math.floor(talk.n) !== was && L[2][Math.floor(talk.n) - 1] !== ' ' && (talk.blip = (talk.blip + 1) % 2) === 0) sfx.blip && sfx.blip(L[0]);
  } else if (talk.n >= len) {
    talk.hold += dt;
    if (talk.hold > 1.6 + len * 0.045) talkNext();
  }
}

// ---------- practice ----------
// The stage box on the title picks a full run from stage 1, or practice: any stage, played on its own,
// its sentinel alone, its back half (from just after the sentinel), or just its guardian. Practice skips the
// story and the lesson, and keeps no score.
let practice = null, startKind = 'run';
function reachedStage() {
  return LAST_STAGE;   // Dec 9 (Pat): every stage is open from the start, no unlocks
}
function markReached(n) { if (!practice && n > reachedStage()) store('graft.reach', String(n)); }
function stagePicks() {
  const l = [{ st: 1, kind: 'run' }], r = reachedStage();
  if (TEST_BUILD) l.push({ st: 1, kind: 'new' }, { st: 1, kind: 'newboss' }, { st: 1, kind: 'newship' }, { st: 2, kind: 'bio' }, { st: 2, kind: 'bioboss' });   // Dec 11: the new-look Stage 1, test link only; Dec 12: the bio-armour Stage 2 (11a2-bioarmour.js)
  if (rushOpen()) l.push({ st: 1, kind: 'rush' });
  for (let s = 1; s <= r; s++) { l.push({ st: s, kind: 'stage' }); if (s === 3) l.push({ st: 3, kind: 'v2' }); l.push({ st: s, kind: 'mid' }); l.push({ st: s, kind: 'late' }); l.push({ st: s, kind: 'boss' }); l.push({ st: s, kind: 'wave' }); }
  return l;
}
// the boss rush opens once the whole game has been cleared (the test link has it open from the start)
function rushOpen() { if (TEST_BUILD) return true; try { return store('graft.clear') === '1'; } catch (e) { return false; } }
function rushBest() { try { return +store('graft.rush.' + MODE.key) || 0; } catch (e) { return 0; } }
function stagePickLabel() {
  if (startKind === 'run') return 'FULL RUN  ·  STAGE 1';
  if (startKind === 'new') return 'NEW LOOK  ·  STAGE 1';
  if (startKind === 'newboss') return 'NEW LOOK  ·  BATTLESHIP';
  if (startKind === 'newship') return 'NEW LOOK  ·  INFECTED SHIP';
  if (startKind === 'bio') return 'BIO ARMOUR  ·  STAGE 2';
  if (startKind === 'bioboss') return 'BIO ARMOUR  ·  GUARDIAN';
  if (startKind === 'rush') { const b = rushBest(); return b ? 'BOSS RUSH  ·  BEST ' + fmtClock(b) : 'BOSS RUSH  ·  ALL FIVE GUARDIANS'; }
  if (startKind === 'v2') return 'STAGE 3 v2  ·  ' + STAGE_NAMES[startStage];
  return (startKind === 'boss' ? 'GUARDIAN ' : startKind === 'mid' ? 'SENTINEL ' : startKind === 'late' ? 'BACK HALF ' : startKind === 'wave' ? 'WAVE ROOM ' : 'PRACTICE ') + startStage + '  ·  ' + STAGE_NAMES[startStage];
}
// v37: sentinel practice: the stage's mid-boss alone. Once it has come and gone (killed or withdrawn), the results
// come up and the run ends there.
const MID_STARTS = ['startMidboss', 'startBroodline', 'startBioMid', 'startOssuaryMid', 'startLoom', 'startChoir', 'startTesseract'];
function skipToMid() { skipToGuardian(MID_STARTS); }
// Dec 3 (Pat): back-half practice: the stage from the first wave after its sentinel, so the later waves can be
// drilled without replaying the front half
function skipToLate() {
  for (let i = 0; i < TIMELINE.length - 1; i++) {
    const src = String(TIMELINE[i][1]);
    if (MID_STARTS.some(n => src.includes(n + '('))) { evIdx = i + 1; stageT = Math.max(0, TIMELINE[i + 1][0] - 2); bgT = stageT; return; }
  }
}
function practiceMidTick(dt) {
  const b = bossRef, mid = b && MIDBOSS_TYPES.has(b.type);
  if (mid) practice.met = true;
  if (practice.met && !mid && !holdTimeline && !practice.done) { practice.done = true; later(1.6, () => { if (state === 'play') stageClear(); }); }
}
// ---------- wave room (Dec 9, Pat) ----------
// Practice, but one wave at a time: pick a stage's wave, it spawns on its own and loops when the field clears,
// so a pattern can be tuned without playing a whole stage. Q/E step to the previous/next wave. Lives are
// effectively infinite (99) and no grade is saved, like the other practice kinds.
const WAVE_SPAWNERS = ['miteSwarm', 'turret', 'lamprey', 'droneWave', 'bloom', 'bloomLine', 'sower', 'sowerHelix', 'needler', 'needlerSquad', 'leech', 'lancer', 'murmuration', 'feedPair', 'crownFeast', 'leechSchool', 'gravityWell', 'crosshair', 'shedScissors', 'supplyPod', 'vault', 'briarWheel', 'startMidboss', 'startBroodline', 'startLoom', 'startChoir', 'startTesseract', 'startBoss', 'startMatriarch', 'startCorona', 'startHeliostat', 'startFirstGraft', 'startRoot'];
const timelineFor = n => n === 2 ? TL2 : n === 3 ? TL3 : n === 4 ? TL4 : n === 5 ? TL5 : TL1;
// a readable name for a timeline entry: the first spawner call it makes, e.g. "miteSwarm left 8" or "Broodline"
function waveName(fn) {
  const src = String(fn).replace(/^[^{]*?=>\s*/, '').replace(/[{}]/g, ' ');
  const m = src.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)/);
  if (!m) return 'wave';
  let name = m[1].replace(/^start/, '');
  name = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  const args = m[2].replace(/['"]/g, '').replace(/,\s*/g, ' ').trim();
  return (name + (args ? ' ' + args : '')).trim();
}
function waveList(n) {
  return timelineFor(n).filter(([t, fn]) => WAVE_SPAWNERS.some(s => String(fn).includes(s + '(')))
    .map(([t, fn]) => ({ t, fn, name: waveName(fn) }));
}
function waveSetup() {
  practice.waves = waveList(startStage); practice.wave = 0; practice.wait = 0;
  holdTimeline = true; TIMELINE = []; evIdx = 0; lives = 99;
  fireWave(0);
}
function fireWave(i) {
  if (!practice || !practice.waves || !practice.waves.length) return;
  practice.wave = ((i % practice.waves.length) + practice.waves.length) % practice.waves.length;
  const w = practice.waves[practice.wave];
  clearField(true); holdTimeline = true; TIMELINE = []; evIdx = 0;
  showToast('WAVE ' + (practice.wave + 1) + '/' + practice.waves.length + ' · ' + w.name + '  (Q/E OR ' + padBtnName(3) + '/' + padBtnName(1) + ' TO CHANGE)', '#9fd8ff');
  w.fn(); practice.wait = 0;
}
function waveStep(d) { if (practice && practice.kind === 'wave') fireWave(practice.wave + d); }
// when the field is empty the current wave comes round again, so the pattern can be drilled in a loop
function practiceWaveTick(dt) {
  if (!practice || practice.kind !== 'wave') return;
  if (enemies.length || eBullets.length || bossRef) { practice.wait = 0; return; }
  practice.wait = (practice.wait || 0) + dt;
  if (practice.wait > 1.2) { practice.wait = 0; fireWave(practice.wave); }
}
// jump a stage's timeline to just before its guardian arrives
function skipToGuardian(list) {
  const names = list || ['startBoss', 'startBattleship', 'startOssuary', 'startCrown', 'startMatriarch', 'startCorona', 'startHeliostat', 'startFirstGraft', 'startRoot'];
  for (let i = 0; i < TIMELINE.length; i++) {
    const src = String(TIMELINE[i][1]);
    if (names.some(n => src.includes(n + '('))) { evIdx = i; stageT = Math.max(0, TIMELINE[i][0] - 2.5); bgT = stageT; return; }
  }
}

// ---------- the ending ----------
// The Root dies, the results come up, and then: Wren inside the Root as the ship sheds everything it grafted, a white
// flash, a clear blue sky, the credits, and after them one seed coming down onto the grass.
let ending = null;
function startEnding() {
  clearField(true); parts = [];
  if (!practice && !attract) try { store('graft.clear', '1'); } catch (e) {}
  state = 'ending'; stateT = 0;
  ending = { t: 0, phase: 'inside', flashAt: -1, sky: 0, roll: 0, post: 0, seedY: -20, sprout: 0, done: false, talked: false };
  later(1.2, () => storyTalk('end', () => { ending.flashAt = ending.t; }, true));
}
function updateEnding(dt) {
  const e = ending; if (!e) return;
  e.t += dt;
  for (let i = delayed.length - 1; i >= 0; i--) { delayed[i].t -= dt; if (delayed[i].t <= 0) { const fn = delayed[i].fn; delayed.splice(i, 1); fn(); } }
  if (e.phase === 'inside') {
    // the shell lets go: grafts peel off the ship and tumble away into the light
    const n = e.flashAt < 0 ? 3 : 0;
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), r = rand(10, 30); parts.push({ x: 180 + Math.cos(a) * r, y: 380 + Math.sin(a) * r, vx: Math.cos(a) * rand(30, 90), vy: Math.sin(a) * rand(30, 90) + 30, life: rand(0.8, 1.6), max: 1.6, size: rand(1.6, 3), kind: 'spark', color: Math.random() < 0.5 ? '#ff8fbf' : '#ffd79a' }); }
    if (e.flashAt >= 0 && e.t - e.flashAt > 0.5) { e.phase = 'sky'; e.sky = 0; parts = []; flash = 0.6; sfx.boom && sfx.boom(true, W / 2); }
  } else if (e.phase === 'sky') {
    e.sky += dt;
    if (e.sky > 4) { e.phase = 'credits'; state = 'credits'; e.roll = 0; }
  } else if (e.phase === 'credits') {
    e.roll += dt * (keys.down || keys.release ? 90 : 26);
    if (e.roll > creditsLen() + 40) { e.phase = 'post'; e.post = 0; }
  } else if (e.phase === 'post') {
    e.post += dt;
    if (e.seedY < 528) e.seedY = Math.min(528, e.seedY + dt * 34);
    else { e.sprout = Math.min(1, e.sprout + dt * 0.5); if (e.sprout > 0.6 && !e.talked) { e.talked = true; storyTalk('post', () => { e.done = true; e.doneT = e.post; }, true); } }
  }
}
function endingPress() {
  const e = ending; if (!e) return;
  if (talk) { talkNext(); return; }
  if (e.phase === 'credits') { e.roll = creditsLen() + 41; return; }
  if (e.phase === 'post' && e.done && e.post - e.doneT > 1.2) finishRun(true);
}
// after the ending, or a game over: a name for the top ten if the score made it, then the scores
function finishRun(cleared) {
  ending = null; talk = null;
  if (!practice && scoreQualifies(score)) startNames(cleared ? 'ALL' : String(stageN));
  else { clearField(); parts = []; state = 'title'; stateT = 0; }
}
