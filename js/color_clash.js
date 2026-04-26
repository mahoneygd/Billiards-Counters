// ── BALL DEFINITIONS ──────────────────────────────────────────
const SOLID_DEFS = [
  { id:'s1', num:1, cls:'solid-yellow', pts:1, solid:true,  colorKey:'yellow' },
  { id:'s2', num:2, cls:'solid-blue',   pts:2, solid:true,  colorKey:'blue'   },
  { id:'s3', num:3, cls:'solid-red',    pts:3, solid:true,  colorKey:'red'    },
];
const STRIPE_DEFS = [
  { id:'t9',  num:9,  cls:'stripe-yellow', pts:1, solid:false, colorKey:'yellow' },
  { id:'t10', num:10, cls:'stripe-blue',   pts:2, solid:false, colorKey:'blue'   },
  { id:'t11', num:11, cls:'stripe-red',    pts:3, solid:false, colorKey:'red'    },
];
const EIGHT_DEF = { id:'e8', num:8, cls:'eight', pts:0, isEight:true };

// ── STATE ─────────────────────────────────────────────────────
let NUM_PLAYERS = 2;
let playerNames = [];
let playerGoals = []; // NEW: store target goal for each player
let hardMode    = false;

let scores = [];
let turn   = 0;
let rack   = 1;
let gameOver = false;

let ballState = {};
let lastPts   = 0;
let solidPottedThisRack = {};

const PLAYER_COLORS = ['pc0','pc1','pc2','pc3'];

// ── SETUP ─────────────────────────────────────────────────────
let selectedCount = 2;
function selectCount(n) {
  selectedCount = n;
  document.querySelectorAll('.cnt-btn').forEach(b => {
    b.classList.toggle('sel', parseInt(b.dataset.n) === n);
  });
  renderPlayerInputs();
}
function renderPlayerInputs() {
  const box = document.getElementById('player-inputs');
  box.innerHTML = '';
  const cols = ['#f5c518','#2e9d6e','#2e6fd4','#c060c0'];
  for (let i = 0; i < selectedCount; i++) {
    const row = document.createElement('div');
    row.className = 'player-input-row';
    row.innerHTML = `
      <div class="pip-dot" style="background:${cols[i]}"></div>
      <input id="setup-name-${i}" placeholder="Player ${i+1}" maxlength="14" value="${playerNames[i]||''}">
      <input id="setup-goal-${i}" type="number" min="1" max="99" value="${playerGoals[i]||21}" style="width:52px;text-align:center;" title="Set each player's winning point total">
      <span style="color:var(--dim);font-size:.85em;">pts</span>
    `;
    box.appendChild(row);
  }
}
renderPlayerInputs();

function startGame() {
  NUM_PLAYERS = selectedCount;
  playerNames = [];
  playerGoals = [];
  for (let i = 0; i < NUM_PLAYERS; i++) {
    const v = document.getElementById(`setup-name-${i}`).value.trim();
    playerNames.push(v || `Player ${i+1}`);
    let g = parseInt(document.getElementById(`setup-goal-${i}`).value, 10);
    playerGoals.push((g && g > 0) ? g : 21);
  }
  hardMode = document.getElementById('hard-mode-chk').checked;
  scores   = Array(NUM_PLAYERS).fill(0);
  turn     = 0; rack = 1; gameOver = false; lastPts = 0;
  resetBallStates();
  solidPottedThisRack = {};

  // Update the first-to label and log target for info strip/log header:
  let maxGoal = Math.max(...playerGoals);
  let sameGoal = playerGoals.every(g => g === playerGoals[0]);
  document.getElementById('first-to-label').textContent = sameGoal ? playerGoals[0] : 'Custom';
  document.getElementById('first-to-desc').textContent =
    sameGoal
      ? `First to ${playerGoals[0]} pts · Over ${playerGoals[0]} = −6`
      : `Custom goals · Over your goal = −6`;

  document.getElementById('log-box').innerHTML = `<div class="log-entry">Game started — first to <span id="log-target-goal">${sameGoal ? playerGoals[0] : 'custom'}</span>!</div>`;

  document.getElementById('setup-screen').style.display = 'none';
  document.getElementById('game-screen').style.display  = 'flex';
  document.getElementById('hard-badge').innerHTML =
    hardMode ? '<span class="hard-badge">HARD MODE</span>' : '';

  buildPlayerCards();
  buildBallPanel();
  updateUI();
  log(`${playerNames[turn]}'s turn — go!`);
}

// ── BALL STATE ────────────────────────────────────────────────
function allBallDefs() {
  return [...SOLID_DEFS, ...STRIPE_DEFS, EIGHT_DEF];
}
function resetBallStates() {
  allBallDefs().forEach(b => { ballState[b.id] = 'table'; });
}

// ── BUILD UI ──────────────────────────────────────────────────
function buildPlayerCards() {
  const grid = document.getElementById('players-grid');
  grid.innerHTML = '';
  playerNames.forEach((name, i) => {
    const goal = playerGoals[i] || 21;
    const card = document.createElement('div');
    card.className = `pcard ${PLAYER_COLORS[i]}`;
    card.id = `pcard-${i}`;
    card.innerHTML = `
      <div class="pcard-name">${name} <span style="font-size:.8em;color:var(--dim);">(${goal} pts)</span></div>
      <div class="pcard-score" id="pscore-${i}">0</div>
      <div class="pcard-goal">
        <div class="goal-bar"><div class="goal-fill" id="pbar-${i}" style="width:0%"></div></div>
        <div class="goal-label" id="plabel-${i}">0 / ${goal}</div>
      </div>
    `;
    grid.appendChild(card);
  });
}

function buildBallPanel() {
  renderBallRow('solids-row',  SOLID_DEFS);
  renderBallRow('stripes-row', STRIPE_DEFS);
  renderBallRow('eight-row',   [EIGHT_DEF]);
}

function renderBallRow(containerId, defs) {
  const row = document.getElementById(containerId);
  row.innerHTML = '';
  defs.forEach(def => {
    const el = document.createElement('div');
    el.className = `ball ${def.cls}`;
    el.id = `ball-${def.id}`;
    el.title = `Ball ${def.num}`;
    el.innerHTML = `<span class="ball-num">${def.num}</span>`;
    if (!def.isEight) {
      const badge = document.createElement('span');
      badge.className = 'pts-badge';
      badge.textContent = def.pts;
      el.appendChild(badge);
    }
    el.onclick = () => sinkBall(def);
    row.appendChild(el);
  });
}

// ── SINK BALL ─────────────────────────────────────────────────
function sinkBall(def) {
  if (gameOver) return;
  const st = ballState[def.id];
  if (st === 'potted') return;

  if (def.isEight) {
    handleEight();
    return;
  }

  // Hard mode: check solid-first rule for stripes
  if (hardMode && !def.solid) {
    const matchSolid = SOLID_DEFS.find(s => s.colorKey === def.colorKey);
    if (matchSolid && !solidPottedThisRack[def.colorKey]) {
      log(`⚠ HARD MODE: ${def.colorKey} stripe before solid — spotted & turn ends`, 'bad');
      ballState[def.id] = 'spotted';
      renderBallVisual(def.id);
      nextTurn();
      return;
    }
  }

  // Award points
  const pts = def.pts;
  lastPts   = pts;
  scores[turn] = handleOvershoot(scores[turn] + pts, turn);

  if (def.solid) solidPottedThisRack[def.colorKey] = true;

  ballState[def.id] = 'potted';
  renderBallVisual(def.id);

  log(`${playerNames[turn]} pockets ball ${def.num} (+${pts} pts) → ${scores[turn]}`, 'good');

  checkColorPairReset(def.colorKey);
  checkAllGone();

  updateUI();
  checkWin(turn);
}

function handleEight() {
  const penalty = lastPts;
  const msg = penalty > 0
    ? `8-ball! Other players lose ${penalty} pts (last ball was ${penalty}pts)`
    : `8-ball pocketed (no last ball pts)`;
  log(msg, 'bad');

  for (let i = 0; i < NUM_PLAYERS; i++) {
    if (i !== turn) {
      scores[i] = Math.max(0, scores[i] - penalty);
    }
  }
  ballState['e8'] = 'spotted';
  renderBallVisual('e8');
  lastPts = 0;
  updateUI();
}

function handleOvershoot(newScore, p) {
  const goal = playerGoals[p] || 21;
  if (newScore > goal) {
    const over = newScore - goal;
    newScore = (goal - 6) + over; // 21-6=15 + overage
    log(`⚡ ${playerNames[p]} went over ${goal}! Score resets to ${newScore}`, 'bad');
  }
  return Math.max(0, newScore);
}

function checkColorPairReset(colorKey) {
  const solid  = SOLID_DEFS.find(s => s.colorKey === colorKey);
  const stripe = STRIPE_DEFS.find(s => s.colorKey === colorKey);
  if (!solid || !stripe) return;
  if (ballState[solid.id] === 'potted' && ballState[stripe.id] === 'potted') {
    ballState[solid.id]  = 'table';
    ballState[stripe.id] = 'table';
    delete solidPottedThisRack[colorKey];
    renderBallVisual(solid.id);
    renderBallVisual(stripe.id);
    log(`↺ Both ${colorKey} balls sunk — spotted back!`);
  }
}

function checkAllGone() {
  const allOnTable = allBallDefs().every(b => ballState[b.id] !== 'table');
  if (allOnTable) {
    log('All balls cleared — re-racking!');
    doReRack();
  }
}

// ── SCRATCH ───────────────────────────────────────────────────
const SCRATCH_PEN = { pocket: -3, table: -1, off_table: -2 };
const SCRATCH_LBL = { pocket: 'Pocket scratch −3', table: 'Table scratch −1', off_table: 'Cue off table −2' };
function scratch(type) {
  if (gameOver) return;
  const pen = SCRATCH_PEN[type];
  scores[turn] = Math.max(0, scores[turn] + pen);
  log(`⚠ ${SCRATCH_LBL[type]} — ${playerNames[turn]} → ${scores[turn]}`, 'bad');
  lastPts = 0;
  updateUI();
  if (type === 'pocket') nextTurn();
}

// ── TURN ──────────────────────────────────────────────────────
function nextTurn() {
  if (gameOver) return;
  lastPts = 0;
  turn = (turn + 1) % NUM_PLAYERS;
  updateUI();
  log(`${playerNames[turn]}'s turn`);
}

// ── RERACK ────────────────────────────────────────────────────
function reRack() {
  log(`Manual re-rack (rack ${rack})`);
  doReRack();
}
function doReRack() {
  rack++;
  resetBallStates();
  solidPottedThisRack = {};
  document.getElementById('rack-disp').textContent = rack;
  buildBallPanel();
  updateUI();
}

// ── UI UPDATE ─────────────────────────────────────────────────
function updateUI() {
  for (let i = 0; i < NUM_PLAYERS; i++) {
    const el = document.getElementById(`pscore-${i}`);
    el.textContent = scores[i];
    el.className = `pcard-score${scores[i] < 0 ? ' neg' : ''}`;

    const goal = playerGoals[i] || 21;
    const pct = Math.min(100, Math.max(0, (scores[i] / goal) * 100)).toFixed(1);
    document.getElementById(`pbar-${i}`).style.width = pct + '%';
    document.getElementById(`plabel-${i}`).textContent = `${scores[i]} / ${goal}`;

    const card = document.getElementById(`pcard-${i}`);
    card.classList.toggle('active-turn', i === turn);
    let tag = card.querySelector('.turn-tag');
    if (i === turn) {
      if (!tag) { tag = document.createElement('div'); tag.className='turn-tag'; tag.textContent='YOUR TURN'; card.appendChild(tag); }
    } else { tag && tag.remove(); }
  }
}

function renderBallVisual(ballId) {
  const el = document.getElementById(`ball-${ballId}`);
  if (!el) return;
  const st = ballState[ballId];
  el.classList.toggle('potted',  st === 'potted');
}

// ── WIN ───────────────────────────────────────────────────────
function checkWin(p) {
  const goal = playerGoals[p] || 21;
  if (scores[p] >= goal) {
    gameOver = true;
    document.getElementById('win-name').textContent = `${playerNames[p]} WINS!`;
    document.getElementById('win-overlay').classList.add('show');
    log(`🏆 ${playerNames[p]} wins with ${scores[p]} points!`, 'good');
  }
}

// ── LOG ───────────────────────────────────────────────────────
function log(msg, cls = '') {
  const box = document.getElementById('log-box');
  const d = document.createElement('div');
  d.className = `log-entry ${cls}`;
  const t = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  d.textContent = `[${t}] ${msg}`;
  box.prepend(d);
}

// ── END / RESTART ─────────────────────────────────────────────
function endGame() {
  document.getElementById('win-overlay').classList.remove('show');
  document.getElementById('game-screen').style.display  = 'none';
  document.getElementById('setup-screen').style.display = 'flex';
  renderPlayerInputs();
  playerNames.forEach((n,i) => {
    const el = document.getElementById(`setup-name-${i}`);
    if (el) el.value = n;
    const elg = document.getElementById(`setup-goal-${i}`);
    if (elg) elg.value = playerGoals[i] || 21;
  });
}
