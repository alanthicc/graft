// ---------- state ----------
let state = 'title', t = 0, stageT = 0, stateT = 0, score = 0, lives = 3, nextExtra = 1e6;
const EXTRA_AT = [1e6, 3e6, 6e6];   // Dec 4 (Pat): the score marks that give an extra ship, and no more after
let scroll = 0, scrollV = 60, shake = 0, flash = 0, hitStop = 0, bossRef = null, holdTimeline = false, evIdx = 0;
let chain = 0, chainT = 0, bestChain = 0, bonus = 0, banner = null, toast = null, bestRelease = 0;
let streak = 0, streakT = 0, stats = { grafts: 0, releases: 0, overgrowths: 0, bestStreak: 0 };
const STREAK_TIME = 1.1;
const streakMult = () => 1 + Math.min(streak, 30) / 10;
let hvK = 0;   // Dec 12 (Pat): the hunter ship v3's one Focus move, 0 open .. 1 Focus (17-draw-ship.js drawHunter)
let infShip = false;   // Dec 11 (Pat, "Wire it in"): the test-only INFECTED SHIP pick: the v9 prong ship, infected as you graft (17-draw-ship.js drawInfected)
let newLook = false;   // Dec 11: the test-only NEW LOOK Stage 1 (11a-newlook.js)
let shots = [], shards = [], eBullets = [], enemies = [], parts = [], delayed = [];
const player = { x: 180, y: 560, alive: true, inv: 0, respawn: 0, fireCd: 0, enter: 0, nearD: 99 };
const chainMult = () => 1 + chain * 0.5;
const CHAIN_TIME = 6;   // Dec 10 (Pat): chain decay — the chain leaks if you don't graft or release for this long
// stages: which one is running, which the title will start, the victory roll after a stage boss, and this stage's tally
let stageN = 1, startStage = 1, victory = null, stageStats = null;
let optFrom = 'title';   // where the options screen was opened from
const onTitle = () => state === 'title' || (state === 'options' && optFrom === 'title');
const menuBg = () => onTitle() || state === 'names' || state === 'scores' || state === 'goals';
const frozen = () => state === 'paused' || (state === 'options' && optFrom === 'paused');
const STAGE_NAMES = { 1: 'FIRST LIGHT', 2: 'HIGH ORBIT', 3: 'THE CORONA', 4: 'THE FIRST GRAFT', 5: 'THE ROOT' }, LAST_STAGE = 5;

