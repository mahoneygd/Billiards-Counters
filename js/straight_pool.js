// ── STATE ────────────────────────────────────────────────────
let TARGETS = [50, 50];
let BALLS = 15;
let scores = [0, 0];
let runs = [0, 0];
let bestRuns = [0, 0];
let ballsLeft = BALLS;
let rackNum = 1;
let turn = 0;          // 0 or 1
let gameOver = false;

// ── INIT ─────────────────────────────────────────────────────
function buildBallGrid() {
    const grid = document.getElementById('balls-grid');
    grid.innerHTML = '';
    for (let i = 1; i <= BALLS; i++) {
        const b = document.createElement('div');
        b.className = `ball b${i <= 15 ? i : ((i - 1) % 15) + 1}`;
        b.textContent = i <= 15 ? i : '';
        b.id = `ball-${i}`;
        b.title = `Ball ${i}`;
        b.onclick = () => toggleBall(i);
        grid.appendChild(b);
    }
}

function toggleBall(i) {
    if (gameOver) return;
    const el = document.getElementById(`ball-${i}`);
    const wasPotted = el.classList.contains('potted');
    el.classList.toggle('potted');
    ballsLeft += wasPotted ? 1 : -1;
    updateBallsLabel();

    if (!wasPotted) {
        // ball was just potted — award point to active player
        addPoints(turn, 1, true);  // silent (no history from here)
    }
}

function updateBallsLabel() {
    document.getElementById('balls-left-label').textContent = `${ballsLeft} left`;
    if (ballsLeft === 0) {
        // auto re-rack prompt
        setTimeout(() => {
            logHistory(`Rack ${rackNum} cleared! Re-racking…`);
            doReRack();
        }, 400);
    }
}

// ── SCORING ──────────────────────────────────────────────────
function addPoints(p, pts, silent = false) {
    if (gameOver) return;
    scores[p] = Math.max(0, scores[p] + pts);
    if (pts > 0) {
        runs[p] += pts;
        if (runs[p] > bestRuns[p]) bestRuns[p] = runs[p];
    } else {
        runs[p] = 0;
    }
    if (!silent) logHistory(`${getName(p)}: ${pts > 0 ? '+' : ''}${pts} → ${scores[p]} pts`);
    updateUI();
    checkWin(p);
}

function foul(p) {
    if (gameOver) return;
    scores[p] = Math.max(0, scores[p] - 1);
    runs[p] = 0;
    logHistory(`⚠ FOUL — ${getName(p)}: −1 → ${scores[p]} pts`);
    updateUI();
}

function switchTurn() {
    if (gameOver) return;
    runs[turn] = 0;
    turn = turn === 0 ? 1 : 0;
    updateUI();
    logHistory(`Turn → ${getName(turn)}`);
}

function reRack() {
    logHistory(`Re-rack (Rack ${rackNum})`);
    doReRack();
}

function doReRack() {
    rackNum++;
    ballsLeft = BALLS;
    buildBallGrid();
    document.getElementById('rack-num').textContent = rackNum;
    updateBallsLabel();
}

function newGame() {
    scores = [0, 0];
    runs = [0, 0];
    bestRuns = [0, 0];
    rackNum = 1;
    turn = 0;
    gameOver = false;
    ballsLeft = BALLS;
    document.getElementById('win-overlay').classList.remove('show');
    document.getElementById('history-box').innerHTML =
        `<div class="history-entry">New game — first to <span id="hist-target-0">${TARGETS[0]}</span>/<span id="hist-target-1">${TARGETS[1]}</span> pts</div>`;
    buildBallGrid();
    updateUI();
}

function checkWin(p) {
    if (scores[p] >= TARGETS[p]) {
        gameOver = true;
        document.getElementById('win-msg').textContent = `🎱 ${getName(p)} WINS!`;
        document.getElementById('win-target').textContent = TARGETS[p];
        document.getElementById('win-overlay').classList.add('show');
        logHistory(`🏆 ${getName(p)} wins with ${scores[p]} points! Best run: ${bestRuns[p]}`);
    }
}

// ── UI ───────────────────────────────────────────────────────
function updateUI() {
    for (let i = 0; i < 2; i++) {
        const el = document.getElementById(`score-${i}`);
        el.textContent = scores[i];
        el.classList.add('bump');
        setTimeout(() => el.classList.remove('bump'), 120);

        document.getElementById(`run-${i}`).textContent = runs[i];

        const pct = Math.min(100, (scores[i] / TARGETS[i]) * 100).toFixed(1);
        document.getElementById(`pbar-${i}`).style.width = pct + '%';
        document.getElementById(`pbar-num-${i}`).textContent = scores[i];

        const n = getName(i);
        document.getElementById(`pbar-name-${i}`).textContent = n;

        const card = document.getElementById(`card-${i}`);
        card.classList.toggle('active-turn', i === turn);
    }
    document.getElementById('rack-num').textContent = rackNum;
}

function getName(i) {
    return document.getElementById(`name-${i}`).value.trim() || `Player ${i + 1}`;
}

function logHistory(msg) {
    const box = document.getElementById('history-box');
    const d = document.createElement('div');
    d.className = 'history-entry';
    const now = new Date();
    const t = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    d.textContent = `[${t}] ${msg}`;
    box.prepend(d);
}

// ── SETTINGS ─────────────────────────────────────────────────
function applySettings() {
    const t0 = parseInt(document.getElementById('cfg-target-0').value) || 50;
    const t1 = parseInt(document.getElementById('cfg-target-1').value) || 50;
    const b = parseInt(document.getElementById('cfg-balls').value) || 15;

    TARGETS = [Math.max(1, t0), Math.max(1, t1)];
    BALLS = Math.max(1, Math.min(30, b));

    document.getElementById('target-label-0').textContent = TARGETS[0];
    document.getElementById('target-label-1').textContent = TARGETS[1];
    document.getElementById('hist-target-0').textContent = TARGETS[0];
    document.getElementById('hist-target-1').textContent = TARGETS[1];

    newGame();
}

// ── BOOT ─────────────────────────────────────────────────────
buildBallGrid();
updateUI();
