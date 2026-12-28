// =========================================================================
// 3D Perspective GAA Handball Alley (40x20 court, gloved hand, in-wall reveals)
// =========================================================================
(() => {
  const hbCanvas = document.getElementById('handballCanvas');
  if (!hbCanvas) return;
  const hctx = hbCanvas.getContext('2d');
  const stage = hbCanvas.parentElement;
  const overlay = document.getElementById('hbOverlay');
  const winOverlay = document.getElementById('hbWin');
  const winStatsEl = document.getElementById('hbWinStats');
  const rallyEl = document.getElementById('hbRally');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const bestEl = document.getElementById('hbBest');
  const statusEl = document.getElementById('hbStatus');
  const soundBtn = document.getElementById('hbSound');
  const modePracticeBtn = document.getElementById('hbModePractice');
  const modeMatchBtn = document.getElementById('hbModeMatch');
  const modeTargetsBtn = document.getElementById('hbModeTargets');
  const targetHud = document.getElementById('hbTargetHud');
  const timeEl = document.getElementById('hbTime');
  const pointsEl = document.getElementById('hbPoints');
  const comboEl = document.getElementById('hbCombo');
  const recordEl = document.getElementById('hbRecord');
  const startBtn = document.getElementById('hbStartBtn');
  const replayBtn = document.getElementById('hbPlayAgain');
  const practiceBtn = document.getElementById('hbBackPractice');
  const scorePill = document.getElementById('hbScorePill');
  const scoreEl = document.getElementById('hbScore');
  const startCopyEl = document.getElementById('hbStartCopy');
  const challengeModal = document.getElementById('hbChallengeModal');
  const winKickerEl = document.getElementById('hbWinKicker');
  const winTitleEl = document.getElementById('hbWinTitle');
  const achGridEl = document.getElementById('hbAchGrid');
  const achSummaryEl = document.getElementById('hbAchSummary');
  const drillBarEl = document.getElementById('hbDrillBar');
  const drillStepEl = document.getElementById('hbDrillStep');
  const drillTextEl = document.getElementById('hbDrillText');
  const drillSkipBtn = document.getElementById('hbDrillSkip');
  const drillProgressEl = document.getElementById('hbDrillProgress');
  const controlsGridEl = document.getElementById('hbControlsGrid');

  const DRILLS = [
    { id: 'return', prompt: 'Move your glove to the target ring to return' },
    { id: 'low_kill', prompt: 'Click when the ring turns green to add power & drive a low kill' },
    { id: 'side_bank', prompt: 'Swipe left or right through contact to bank off a side wall' },
    { id: 'roof_shot', prompt: 'Flick upward (or strike high) to lob off the ceiling' }
  ];

  const ACHIEVEMENTS = [
    {
      id: 'first_rally',
      name: 'First rally',
      hint: 'Keep a 3-shot rally alive',
      unlock: 'Grew up in Ballydesmond, Co. Cork, working in my dad\'s store from as soon as I could.'
    },
    {
      id: 'low_kill',
      name: 'Low kill',
      hint: 'Hit the bottom 18% of the front wall',
      unlock: 'Operated a sub-5ms p99 hot-tier metric datastore at AWS CloudWatch.'
    },
    {
      id: 'corner_nick',
      name: 'Corner nick',
      hint: 'Pinch the far left or right front corner',
      unlock: 'Led BECS Direct Debit AU from design doc to live pilot in ~9 months.'
    },
    {
      id: 'side_bank',
      name: 'Off the wall',
      hint: 'Bank off a side wall into the front wall',
      unlock: 'Rebuilt host replacement across 35k+ stateful hosts (-60% high-sev tickets).'
    },
    {
      id: 'roof_shot',
      name: 'Roof shot',
      hint: 'Flick upward or strike from the top third to lob off the ceiling',
      unlock: 'Delivered >100PB/day Encryption in Transit at AWS CloudWatch.'
    },
    {
      id: 'both_hands',
      name: 'Both hands',
      hint: 'Use left and right glove in one rally',
      unlock: 'Shipped agentic acceptance-test & security-audit workflows at Adyen plus Herdl for macOS.'
    },
    {
      id: 'power_drive',
      name: 'Power strike',
      hint: 'Click on contact to drive a fast shot',
      unlock: 'Cut core CloudWatch service CPU 30%, saving over $2M/yr in fleet costs.'
    },
    {
      id: 'hot_streak',
      name: 'Alley streak',
      hint: 'Reach a 6-shot rally without missing',
      unlock: 'Shipped a minimalist Android phone app (2,000+ Play Store installs, 4.8/5).'
    },
    {
      id: 'first_point',
      name: 'First point',
      hint: 'Win a rally point in vs. AI match mode',
      unlock: 'Took over PayTo, finished the 10-merchant pilot and brought it to general availability.'
    },
    {
      id: 'match_winner',
      name: 'Match winner',
      hint: 'Beat the AI opponent first to 5',
      unlock: 'Outside code: GAA handball, Japanese & German cars, gym, and Sydney surf.'
    }
  ];

  // Subtle Web Audio synthesizer for realistic 40x20 alley acoustics (zero audio assets needed)
  let audioCtx = null;
  let noiseBuf = null;
  let soundOn = true;
  function ensureAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (audioCtx && !noiseBuf) {
      const len = Math.floor(audioCtx.sampleRate * 0.08);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
    }
    return audioCtx;
  }

  function playNoiseBurst(ac, t, freq, q, vol, dur) {
    if (!noiseBuf) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t);
    src.stop(t + dur + 0.005);
  }

  function playHit(type, pitch = 1) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;

    if (type === 'glove' || type === 'power') {
      const power = type === 'power';
      playNoiseBurst(ac, now, power ? 1250 : 880, 1.3, power ? 0.22 : 0.13, power ? 0.055 : 0.042);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(power ? 230 : 185, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.068);
      gain.gain.setValueAtTime(power ? 0.2 : 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'wall' || type === 'kill' || type === 'backwall') {
      const isKill = type === 'kill';
      const isBack = type === 'backwall';
      const baseFreq = isKill ? 340 : isBack ? 205 : 255;
      const crackFreq = isKill ? 2100 : isBack ? 1100 : 1650;
      const echoes = isBack ? [0, 0.048] : [0, 0.042, 0.092];
      echoes.forEach((delay, idx) => {
        const att = idx === 0 ? 1 : idx === 1 ? 0.34 : 0.14;
        if (idx < 2) {
          playNoiseBurst(ac, now + delay, crackFreq, 1.6, (isKill ? 0.22 : 0.15) * att, 0.036);
        }
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now + delay);
        osc.frequency.exponentialRampToValueAtTime(86, now + delay + 0.072);
        gain.gain.setValueAtTime((isKill ? 0.2 : 0.15) * att, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.082);
        osc.connect(gain).connect(ac.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.088);
      });
    } else if (type === 'floor' || type === 'sidewall') {
      const side = type === 'sidewall';
      playNoiseBurst(ac, now, side ? 1350 : 620, 1.8, side ? 0.09 : 0.06, 0.03);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(side ? 195 : 138, now);
      osc.frequency.exponentialRampToValueAtTime(side ? 78 : 54, now + 0.052);
      gain.gain.setValueAtTime(side ? 0.1 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.058);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.064);
    } else if (type === 'fault') {
      [210, 155].forEach((f, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + idx * 0.075);
        gain.gain.setValueAtTime(0.055, now + idx * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.12);
        osc.connect(gain).connect(ac.destination);
        osc.start(now + idx * 0.075);
        osc.stop(now + idx * 0.075 + 0.13);
      });
    } else if (type === 'unlock' || type === 'point') {
      [523.25, 659.25].forEach((f, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * pitch, now + idx * 0.06);
        gain.gain.setValueAtTime(0.08, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
        osc.connect(gain).connect(ac.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.24);
      });
    } else if (type === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        gain.gain.setValueAtTime(0.09, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.32);
        osc.connect(gain).connect(ac.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.35);
      });
    }
  }

  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
  });

  const unlocked = new Set();
  const completedDrills = new Set();
  let drillsSkipped = false;
  let focusedDrillId = null;
  let cW = 0;
  let cH = 0;
  let cDpr = Math.min(window.devicePixelRatio || 1, 2);

  // Court space: x in [-1, 1], y in [0, 1], z in [0, 1] (0 = back wall, 1 = front wall)
  const GRAVITY = -1.18;
  const view = new URLSearchParams(location.search).get('view');
  stage.classList.toggle('gallery-view', view === 'gallery');
  const [baseCamX, baseCamY, camZ, zoom] = view === 'gallery' ? [0, 0.93, -0.75, 0.95]
    : view === 'corner' ? [0.72, 0.27, -0.95, 0.86]
    : [0, 0.7, -1.0, 1];
  let camX = baseCamX;
  let camY = baseCamY;
  const gloveZ = 0.14;
  const TALL = 2; // 20ft wide is 2 units of x, 20ft high is 1 unit of y
  const GOLD_LIFE = 4.2; // seconds a gold target stays up
  const LONG = 4; // and 40ft long is 1 unit of z
  const BALL_R = 0.062;
  let shakeX = 0;
  let shakeY = 0;
  let shakeAmp = 0;

  function lens() {
    // Shift the lens so the glove plane stays put (and the pointer stays true) from every camera.
    const near = zoom * Math.min(cW * 0.55, cH * 0.56);
    return {
      focal: near * (gloveZ - camZ),
      x: cW * 0.5 + camX * near + shakeX,
      y: cH * 0.54 - (camY - 0.45) * near * TALL + shakeY
    };
  }

  function proj(x, y, z) {
    const l = lens();
    const scale = l.focal / Math.max(0.08, z - camZ);
    return {
      sx: l.x + (x - camX) * scale,
      sy: l.y - (y - camY) * scale * TALL,
      scale
    };
  }

  // Timed target shooting, practice, or a first-to-five match.
  let mode = 'targets';
  let matchResultTimer;
  let record = Number(localStorage.getItem('dk-handball-targets-v2')) || 0;
  let targets = [];
  let shot, deadline, points, hits, attempts, streak, bestStreak, clock, goldAt;
  let challengePromptShown = false;
  let playerScore = 0;
  let aiScore = 0;
  const MATCH_TARGET = 5;
  let turn = 'player'; // 'player' or 'ai' in match mode
  let server = 'player'; // rally winner serves next in match mode
  let aiServeTimer = 0;

  let running = false;
  let rally = 0;
  let bestRally = 0;
  let killShots = 0;
  let passiveReturns = 0;
  let clickTipShown = false;
  let rallyUsedLeft = false;
  let rallyUsedRight = false;
  let shotHitSideWall = false;
  let shotHitCeiling = false;
  let lastHitter = 'player';

  // Input buffering for forgiving timed clicks (pure mouse/touch)
  let clickBuffer = 0;

  const impacts = []; // { x, y, z, alpha }: rings spreading from wherever the ball lands
  let flash = null;   // { x, y, alpha }: light kicked off the front wall by a hard hit
  let activeToast = null;
  let callout = null; // { text, x, y, timer }
  const scuffs = [];
  const sparks = [];
  const trail = [];

  const hand = {
    x: 0.12,
    y: 0.34,
    targetX: 0.12,
    targetY: 0.34,
    vx: 0,
    vy: 0,
    side: 1,
    swing: 0,
    tilt: 0
  };

  // Translucent AI opponent glove with full 3D court movement (front/back + lateral)
  const aiHand = {
    x: -0.22,
    y: 0.38,
    z: 0.28,
    swing: 0,
    side: -1,
    reactDelay: 0
  };

  const ball = {
    x: 0,
    y: 0.46,
    z: 0.24,
    vx: 0,
    vy: 0,
    vz: 0,
    phase: 'returning', // 'to_front' | 'returning'
    shotStyle: 'normal', // 'normal' | 'power' | 'kill' | 'lob'
    bounces: 0,
    hitBackWall: false,
    squash: 0,
    active: false
  };

  function renderAchievements(justUnlockedId = null) {
    if (!achGridEl) return;
    achGridEl.innerHTML = ACHIEVEMENTS.map((a) => {
      const done = unlocked.has(a.id);
      const cls = `hb-ach-card${done ? ' unlocked' : ''}${justUnlockedId === a.id ? ' just-unlocked' : ''}`;
      return `<div class="${cls}">
        <div class="hb-ach-top">
          <span class="hb-ach-name">${a.name}</span>
          <span class="hb-ach-dot" aria-hidden="true"></span>
        </div>
        <div class="hb-ach-desc">${done ? a.unlock : a.hint}</div>
      </div>`;
    }).join('');
    if (achSummaryEl) {
      achSummaryEl.textContent = unlocked.size === ACHIEVEMENTS.length
        ? 'All 10 achievements unlocked!'
        : `${unlocked.size} of ${ACHIEVEMENTS.length} unlocked`;
    }
  }

  function updateHud() {
    rallyEl.textContent = String(rally);
    bestEl.textContent = String(bestRally);
    if (scoreEl) scoreEl.textContent = `You ${playerScore}, AI ${aiScore}`;
    if (scorePill) scorePill.hidden = mode !== 'match';
    if (modePracticeBtn) {
      modePracticeBtn.classList.toggle('active', mode === 'practice');
      modePracticeBtn.setAttribute('aria-selected', String(mode === 'practice'));
    }
    if (modeMatchBtn) {
      modeMatchBtn.classList.toggle('active', mode === 'match');
      modeMatchBtn.setAttribute('aria-selected', String(mode === 'match'));
    }
  }

  function getActiveDrill() {
    if (mode !== 'practice' || drillsSkipped || completedDrills.size >= DRILLS.length) return null;
    if (focusedDrillId && !completedDrills.has(focusedDrillId)) {
      return DRILLS.find((d) => d.id === focusedDrillId) || null;
    }
    return DRILLS.find((d) => !completedDrills.has(d.id)) || null;
  }

  function renderDrills() {
    const active = getActiveDrill();
    if (drillProgressEl) {
      drillProgressEl.textContent = completedDrills.size >= DRILLS.length
        ? 'All 4 mastered!'
        : `${completedDrills.size} / ${DRILLS.length} mastered`;
    }
    if (controlsGridEl) {
      controlsGridEl.querySelectorAll('.hb-ctrl-card').forEach((card) => {
        const id = card.dataset.drill;
        card.classList.toggle('done', completedDrills.has(id));
        card.classList.toggle('active', Boolean(active && active.id === id));
      });
    }
    if (drillBarEl) {
      const showBar = Boolean(active && running);
      drillBarEl.hidden = !showBar;
      if (showBar && drillStepEl && drillTextEl) {
        const stepNum = Math.min(DRILLS.length, completedDrills.size + 1);
        drillStepEl.textContent = `Drill ${stepNum}/${DRILLS.length}`;
        drillTextEl.textContent = active.prompt;
      }
    }
  }

  // Once a decent rally is over, offer a match.
  function offerMatch() {
    if (challengePromptShown || (rally < 5 && completedDrills.size < DRILLS.length)) return;
    challengePromptShown = true;
    setTimeout(() => {
      if (mode !== 'practice' || ball.active) {
        challengePromptShown = false;
        return;
      }
      challengeModal.hidden = false;
    }, 950);
  }

  function completeDrill(id) {
    if (completedDrills.has(id)) return;
    completedDrills.add(id);
    if (focusedDrillId === id) focusedDrillId = null;
    renderDrills();
  }

  function unlockAchievement(id) {
    if (unlocked.has(id)) return;
    const item = ACHIEVEMENTS.find((a) => a.id === id);
    if (!item) return;
    unlocked.add(id);
    updateHud();
    renderAchievements(id);
    activeToast = { title: `Unlocked · ${item.name}`, text: item.unlock, timer: 4.5 };
    spawnSparks(ball.x, ball.y, 0.96, '#047857', 14);
    playHit('unlock');

    if (id === 'low_kill' || id === 'side_bank' || id === 'roof_shot') {
      completeDrill(id);
    }
  }

  function setCallout(text, x = 0, y = 0.5) {
    callout = { text, x, y, timer: 1.35 };
  }

  const multiplier = () => Math.min(4, 1 + Math.floor(streak / 3));

  function showTargetScore() {
    pointsEl.textContent = `${points} ${points === 1 ? 'pt' : 'pts'}`;
    comboEl.textContent = `×${multiplier()}`;
    comboEl.hidden = multiplier() === 1;
  }

  function resetTargets() {
    targets = [{ x: -0.38, y: 0.5, vx: 0, vy: 0, age: 1, turnIn: 0, heading: 0 }];
    points = hits = attempts = streak = bestStreak = clock = 0;
    goldAt = Infinity;
    shot = null;
    timeEl.textContent = '30s';
    timeEl.classList.remove('urgent');
    recordEl.textContent = `Best ${record}`;
    showTargetScore();
    statusEl.textContent = 'Hit 1 · Bullseye 3 · Gold 5 and 5 more seconds';
    hand.targetY = 0.1;
  }

  function spawnTarget(gold = false) {
    // Come in on whichever side has more room.
    const side = targets.reduce((sum, t) => sum + t.x, 0) > 0 ? -1 : 1;
    targets.push({
      x: side * (0.2 + Math.random() * 0.5), y: 0.25 + Math.random() * 0.42, vx: 0, vy: 0,
      age: 0, turnIn: 0, heading: side > 0 ? Math.PI : 0, gold
    });
  }

  function moveTargets(dt) {
    clock += dt;
    const most = targetRadius() > 0.17 ? 2 : 3; // small screens need bigger targets, so fewer fit
    const wanted = Math.min(most, clock < 6 ? 1 : clock < 15 ? 2 : 3);
    if (targets.filter((t) => !t.gold).length < wanted) spawnTarget();
    if (clock > goldAt) {
      spawnTarget(true);
      goldAt = clock + 7 + clock * 0.12 + Math.random() * 2; // rarer over time, so rounds still end
    }
    targets = targets.filter((t) => !t.gold || t.age < GOLD_LIFE);

    const pace = Math.min(1, clock / 28);
    for (const t of targets) {
      t.age += dt;
      t.turnIn -= dt;
      if (t.turnIn <= 0) {
        // Start out side to side, then roam more freely as the round goes on.
        const flip = Math.random() < 0.55 ? Math.PI : 0;
        t.heading = (Math.cos(t.heading) < 0 ? Math.PI : 0) + flip + (Math.random() - 0.5) * (0.5 + pace * 1.9);
        t.turnIn = (t.gold ? 0.65 : 1.05 - pace * 0.35) + Math.random() * 0.6;
      }
      if (Math.abs(t.x) > 0.74 && t.x * Math.cos(t.heading) > 0) t.heading = Math.PI - t.heading;
      if ((t.y > 0.7 && Math.sin(t.heading) > 0) || (t.y < 0.2 && Math.sin(t.heading) < 0)) t.heading = -t.heading;
      // Ease into each turn so a well-read target can still be hit.
      const speed = t.gold ? 0.9 : 0.48 + pace * 0.45;
      const grip = 1 - Math.exp(-dt * 7);
      t.vx += (Math.cos(t.heading) * speed - t.vx) * grip;
      t.vy += (Math.sin(t.heading) * speed / TALL - t.vy) * grip;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
    }
    targets.forEach((a, i) => targets.slice(i + 1).forEach((b) => {
      const dx = b.x - a.x || 0.01, dy = (b.y - a.y) * TALL, gap = Math.hypot(dx, dy);
      const push = Math.max(0, targetRadius(a) + targetRadius(b) - gap) * Math.min(1, dt * 16) / gap / 2;
      a.x -= dx * push; b.x += dx * push;
      a.y -= dy * push / TALL; b.y += dy * push / TALL;
    }));
    for (const t of targets) {
      t.x = Math.max(-0.8, Math.min(0.8, t.x));
      t.y = Math.max(0.17, Math.min(0.73, t.y));
    }
  }

  function shootTarget(e) {
    const now = performance.now();
    if (shot || now >= deadline) return;
    const box = hbCanvas.getBoundingClientRect();
    const origin = proj(0, 0, 1);
    shot = {
      start: now, from: hand.x,
      x: (e.clientX - box.left - origin.sx) / origin.scale,
      y: (origin.sy - e.clientY + box.top) / (origin.scale * TALL)
    };
    attempts++;
    trail.length = 0;
    hand.swing = 1;
    Object.assign(ball, { active: true, phase: 'to_front', shotStyle: 'power', x: hand.x, y: 0.1, z: 0.16 });
    playHit('glove');
  }

  function stepTargets(ts, dt) {
    const seconds = Math.max(0, Math.ceil((deadline - ts) / 1000));
    if (timeEl.textContent !== `${seconds}s`) {
      timeEl.textContent = `${seconds}s`;
      timeEl.classList.toggle('urgent', seconds <= 5);
      if (seconds <= 5 && seconds) playHit('floor');
    }
    // Let a final shot launched before the buzzer land.
    if (!seconds && !shot) {
      running = false;
      const newBest = points > record;
      if (newBest) {
        record = points;
        localStorage.setItem('dk-handball-targets-v2', String(record));
        recordEl.textContent = `Best ${record}`;
        playHit('win');
      }
      winKickerEl.textContent = newBest ? 'New personal best' : 'Time’s up';
      winKickerEl.style.color = 'var(--accent)';
      winTitleEl.textContent = pointsEl.textContent;
      winStatsEl.textContent = `${hits} of ${attempts} shots on target · Longest streak ${bestStreak}${newBest ? '' : ` · Best ${record}`}`;
      winOverlay.hidden = false;
      return;
    }
    moveTargets(dt);
    if (!shot) return;
    const t = Math.min(1, Math.max(0, (ts - shot.start) / 200));
    ball.x = shot.from + (shot.x - shot.from) * t;
    ball.y = 0.1 + (shot.y - 0.1) * t + 0.18 * t * (1 - t);
    ball.z = 0.16 + 0.84 * t;
    trail.push({ x: ball.x, y: ball.y, z: ball.z, style: 'power' });
    if (t < 1) return;
    shot = null;
    ball.active = false;
    addImpact(ball.x, ball.y, 1);
    markWall();
    const reach = (t) => Math.hypot(ball.x - t.x, (ball.y - t.y) * TALL) / targetRadius(t);
    const target = targets.reduce((a, b) => (reach(b) < reach(a) ? b : a));
    const off = reach(target);
    if (off > 1) {
      playHit('wall');
      setCallout(multiplier() > 1 ? 'Streak lost' : 'Miss', 0, 0.95);
      streak = 0;
      showTargetScore();
      return;
    }
    const bull = !target.gold && off <= 0.45;
    const worth = (target.gold ? 5 : bull ? 3 : 1) * multiplier();
    points += worth;
    hits++;
    streak++;
    bestStreak = Math.max(bestStreak, streak);
    if (target.gold) deadline = Math.max(deadline, ts) + 5000;
    showTargetScore();
    playHit(target.gold ? 'win' : bull ? 'unlock' : 'point', 2 ** (Math.min(streak, 12) / 12));
    spawnSparks(ball.x, ball.y, 1, target.gold || bull ? '#ffbc18' : '#3679db', target.gold ? 34 : bull ? 22 : 12);
    if (target.gold || bull) flash = { x: ball.x, y: ball.y, alpha: target.gold ? 1 : 0.6 };
    setCallout(target.gold ? `Gold +${worth}, 5 more seconds` : `${bull ? 'Bullseye' : 'Hit'} +${worth}`, 0, 0.93);
    targets.splice(targets.indexOf(target), 1);
    if (!target.gold) spawnTarget();
  }

  function setMode(nextMode, autoServe = false) {
    clearTimeout(matchResultTimer);
    mode = nextMode;
    const shooting = mode === 'targets';
    stage.closest('#play').classList.toggle('targets', shooting);
    modeTargetsBtn.classList.toggle('active', shooting);
    modeTargetsBtn.setAttribute('aria-selected', String(shooting));
    targetHud.hidden = !shooting;
    startBtn.textContent = shooting ? 'Start 30s' : 'Serve ball';
    replayBtn.textContent = shooting ? 'Play again' : 'Rematch';
    practiceBtn.textContent = shooting ? 'Try a real rally' : 'Back to practice';
    activeToast = callout = flash = null;
    impacts.length = 0;
    sparks.length = 0;
    playerScore = 0;
    aiScore = 0;
    turn = 'player';
    server = 'player';
    aiServeTimer = 0;
    rally = 0;
    ball.active = false;
    running = false;
    clickBuffer = 0;
    trail.length = 0;
    hand.targetY = 0.34;
    aiHand.x = -0.22;
    aiHand.y = 0.36;
    aiHand.z = 0.28;
    challengeModal.hidden = true;
    winOverlay.hidden = true;
    overlay.hidden = autoServe;
    if (startCopyEl) {
      startCopyEl.textContent = mode === 'match'
        ? 'First to 5. Aim for the corners to move the AI.'
        : 'Move your glove to the ring to return the ball.';
    }
    statusEl.textContent = mode === 'match' ? 'Match ready · click court to serve' : 'Click court to serve';
    if (shooting) {
      startCopyEl.textContent = 'Aim just ahead of the targets. Every three hits in a row raises your multiplier.';
      resetTargets();
    }
    updateHud();
    renderDrills();
    if (autoServe) startRound();
  }

  function startRound() {
    if (mode !== 'targets') return serveBall(0, 0.42);
    ensureAudio();
    overlay.hidden = true;
    running = true;
    clock = 0;
    goldAt = 5;
    deadline = performance.now() + 30000;
  }

  const courtCanvas = document.createElement('canvas');
  courtCanvas.id = 'hbCourt';
  courtCanvas.setAttribute('aria-hidden', 'true');
  hbCanvas.before(courtCanvas);
  let court = { state: 'loading' };
  let courtDpr = Math.min(window.devicePixelRatio || 1, stage.clientWidth < 600 ? 2 : 1.5);
  let lastBall = null;
  let aiAlpha = 1;

  function sizeCourt() {
    courtCanvas.width = Math.round(cW * courtDpr);
    courtCanvas.height = Math.round(cH * courtDpr);
  }

  function resizeAlley() {
    const rect = stage.getBoundingClientRect();
    cW = rect.width;
    cH = rect.height;
    cDpr = Math.min(window.devicePixelRatio || 1, 2);
    hbCanvas.width = Math.floor(cW * cDpr);
    hbCanvas.height = Math.floor(cH * cDpr);
    hctx.setTransform(cDpr, 0, 0, cDpr, 0, 0);
    sizeCourt();
  }

  function addImpact(x, y, z) {
    impacts.push({ x, y, z, alpha: 1 });
    if (impacts.length > 5) impacts.shift();
  }

  // Leave a subtle authentic rubber scuff mark on the clean white front wall
  function markWall() {
    scuffs.push({ x: ball.x, y: ball.y, alpha: 0.36 });
    if (scuffs.length > 26) scuffs.shift();
  }

  function spawnSparks(x, y, z, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.15 + Math.random() * 0.55;
      sparks.push({
        x, y, z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 0.15,
        vz: -0.15 - Math.random() * 0.35,
        alpha: 1,
        color
      });
    }
  }

  function serveBall(aimX = hand.x, aimY = hand.y) {
    ensureAudio();
    running = true;
    aiServeTimer = 0;
    overlay.hidden = true;
    challengeModal.hidden = true;
    winOverlay.hidden = true;
    rally = 1;
    rallyUsedLeft = hand.side === -1;
    rallyUsedRight = hand.side === 1;
    shotHitSideWall = false;
    shotHitCeiling = false;
    lastHitter = 'player';
    turn = 'player';
    bestRally = Math.max(bestRally, rally);
    updateHud();
    renderDrills();
    statusEl.textContent = mode === 'match' ? `Rally live · YOU ${playerScore} - ${aiScore} AI` : 'Practice rally live';
    trail.length = 0;

    ball.x = Math.max(-0.78, Math.min(0.78, aimX * 0.72));
    ball.y = Math.max(0.24, Math.min(0.72, aimY));
    ball.z = 0.16;
    ball.vz = 1.08;
    const flightT = (0.98 - ball.z) / ball.vz;
    const targetWallX = Math.max(-0.88, Math.min(0.88, aimX * 1.05));
    const targetWallY = Math.max(0.32, Math.min(0.84, aimY * 0.92 + 0.12));
    ball.vx = (targetWallX - ball.x) / flightT;
    ball.vy = (targetWallY - ball.y - 0.5 * GRAVITY * flightT * flightT) / flightT;
    ball.phase = 'to_front';
    ball.shotStyle = 'normal';
    ball.bounces = 0;
    ball.hitBackWall = false;
    ball.squash = 0.5;
    ball.active = true;
    hand.swing = 1;
    playHit('glove');
  }

  function aiServeBall() {
    ensureAudio();
    running = true;
    rally = 1;
    rallyUsedLeft = false;
    rallyUsedRight = false;
    shotHitSideWall = false;
    shotHitCeiling = false;
    lastHitter = 'ai';
    turn = 'ai';
    updateHud();
    trail.length = 0;

    const serveSide = Math.random() < 0.5 ? -0.34 : 0.34;
    aiHand.x = serveSide;
    aiHand.y = 0.4;
    aiHand.z = 0.42;
    aiHand.side = serveSide < 0 ? -1 : 1;
    aiHand.swing = 1;

    ball.x = serveSide;
    ball.y = 0.42;
    ball.z = 0.42;
    ball.vz = 1.04;
    const flightT = (0.98 - ball.z) / ball.vz;
    const targetWallX = -serveSide * (0.65 + Math.random() * 0.55);
    const targetWallY = 0.4 + Math.random() * 0.26;
    ball.vx = (targetWallX - ball.x) / flightT;
    ball.vy = (targetWallY - ball.y - 0.5 * GRAVITY * flightT * flightT) / flightT;
    ball.phase = 'to_front';
    ball.shotStyle = 'normal';
    ball.bounces = 0;
    ball.hitBackWall = false;
    ball.squash = 0.55;
    ball.active = true;
    spawnSparks(ball.x, ball.y, ball.z, '#e11d48', 7);
    playHit('glove');
    setCallout('AI serve', targetWallX * 0.4, 0.64);
    statusEl.textContent = `AI served · return it! (YOU ${playerScore} - ${aiScore} AI)`;
  }

  function awardPoint(winner, reason) {
    ball.active = false;
    clickBuffer = 0;
    server = winner;
    if (winner === 'player') {
      playerScore++;
      playHit('point');
      unlockAchievement('first_point');
      setCallout(`Your point · ${reason}`, 0, 0.58);
      statusEl.textContent = `Point to you (${reason}) · click court to serve`;
    } else {
      aiScore++;
      playHit('fault');
      setCallout(`AI point · ${reason}`, 0, 0.58);
      statusEl.textContent = `Point to AI (${reason}) · AI serving next…`;
    }
    updateHud();

    if (playerScore >= MATCH_TARGET || aiScore >= MATCH_TARGET) {
      aiServeTimer = 0;
      const playerWon = playerScore >= MATCH_TARGET;
      if (playerWon) {
        unlockAchievement('match_winner');
        playHit('win');
        spawnSparks(0, 0.55, 0.96, '#047857', 28);
      }
      if (winKickerEl) {
        winKickerEl.textContent = playerWon
          ? `Match won · ${playerScore} - ${aiScore}`
          : `Match over · ${playerScore} - ${aiScore}`;
        winKickerEl.style.color = playerWon ? 'var(--emerald)' : 'var(--accent)';
      }
      if (winTitleEl) {
        winTitleEl.textContent = playerWon ? 'You beat the alley AI.' : 'AI took this match.';
      }
      winStatsEl.textContent = playerWon
        ? `Final score ${playerScore} - ${aiScore} (best rally ${bestRally}, ${unlocked.size}/${ACHIEVEMENTS.length} achievements unlocked). Always down for a real game or a chat.`
        : `Final score ${playerScore} - ${aiScore}. Push the AI back with deep drives, then snap low kills or tight corner nicks.`;
      matchResultTimer = setTimeout(() => { winOverlay.hidden = false; }, 650);
    } else if (server === 'ai') {
      aiServeTimer = 1.05;
    }
  }

  function resetAlley() {
    clearTimeout(matchResultTimer);
    if (mode === 'targets') return setMode(mode);
    playerScore = 0;
    aiScore = 0;
    turn = 'player';
    server = 'player';
    aiServeTimer = 0;
    rally = 0;
    killShots = 0;
    running = false;
    ball.active = false;
    clickBuffer = 0;
    activeToast = null;
    callout = null;
    scuffs.length = 0;
    trail.length = 0;
    aiHand.x = -0.22;
    aiHand.y = 0.36;
    aiHand.z = 0.28;
    if (mode === 'practice') {
      unlocked.clear();
      completedDrills.clear();
      drillsSkipped = false;
      focusedDrillId = null;
      challengePromptShown = false;
      passiveReturns = 0;
      clickTipShown = false;
      renderAchievements();
    }
    updateHud();
    renderDrills();
    statusEl.textContent = mode === 'match' ? 'Match reset · click court to serve' : 'Click court to serve';
    overlay.hidden = false;
    challengeModal.hidden = true;
    winOverlay.hidden = true;
  }

  function updateHandFromClient(clientX, clientY) {
    const r = hbCanvas.getBoundingClientRect();
    const mx = clientX - r.left;
    const my = clientY - r.top;
    const origin = proj(0, 0, gloveZ);
    hand.targetX = Math.max(-0.92, Math.min(0.92, (mx - origin.sx) / origin.scale));
    hand.targetY = mode === 'targets' ? 0.1 : Math.max(0.08, Math.min(0.9, (origin.sy - my) / (origin.scale * TALL)));
    if (Math.abs(hand.targetX) > 0.08) {
      hand.side = hand.targetX < 0 ? -1 : 1;
    }
  }

  stage.addEventListener('pointermove', (e) => updateHandFromClient(e.clientX, e.clientY));
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, .alley-prompt')) return;
    if (!challengeModal.hidden || !winOverlay.hidden) return;
    ensureAudio();
    updateHandFromClient(e.clientX, e.clientY);
    if (mode === 'targets') {
      if (!running) startRound();
      shootTarget(e);
      return;
    }
    hand.swing = 1;

    if (!ball.active) {
      if (mode === 'practice' || (server === 'player' && aiServeTimer <= 0)) {
        serveBall(hand.targetX, hand.targetY);
      }
      return;
    }

    // Generous click buffer so slightly early clicks still connect crisply
    clickBuffer = 0.24;
  });

  function strikeBall(isClick, sweetSpot = false) {
    const isFly = ball.bounces === 0 && !ball.hitBackWall;
    // Pure mouse roof shot: upward scoop/flick through contact OR strike from the top third of the alley
    const isLob = hand.vy > 1.05 || (hand.targetY - hand.y > 0.09 && hand.vy > 0.2) || hand.y > 0.64;
    const isPower = isClick && !isLob;

    rally++;
    bestRally = Math.max(bestRally, rally);
    if (hand.side === -1) rallyUsedLeft = true;
    if (hand.side === 1) rallyUsedRight = true;
    shotHitSideWall = false;
    shotHitCeiling = false;
    lastHitter = 'player';
    updateHud();

    if (rally >= 2) completeDrill('return');
    if (rally >= 3) unlockAchievement('first_rally');
    if (rally >= 6) unlockAchievement('hot_streak');
    if (rallyUsedLeft && rallyUsedRight) unlockAchievement('both_hands');
    if (isPower) {
      clickTipShown = true;
      unlockAchievement('power_drive');
    } else if (!isClick) {
      passiveReturns++;
      if (passiveReturns >= 2 && !clickTipShown && !activeToast) {
        clickTipShown = true;
        activeToast = {
          title: 'Tip',
          text: 'Click on contact to add power and drive a low kill!',
          timer: 4.5
        };
      }
    }

    // Decoupled aiming: contact offset + swipe velocity steer direction independently of court position
    const offX = Math.max(-0.34, Math.min(0.34, ball.x - hand.x));
    const offY = Math.max(-0.34, Math.min(0.34, ball.y - hand.y));

    const flyBonus = isFly ? 0.08 : 0;
    const pace = isLob
      ? 0.84
      : isPower
        ? (sweetSpot ? 1.42 : 1.28) + flyBonus
        : 1.04 + flyBonus;
    ball.vz = pace;
    ball.phase = 'to_front';
    ball.bounces = 0;
    ball.hitBackWall = false;
    ball.squash = isPower ? 0.8 : 0.65;
    ball.shotStyle = isLob ? 'lob' : isPower ? 'power' : 'normal';

    const flightT = Math.max(0.36, (0.98 - ball.z) / ball.vz);

    // Horizontal target: stationary contact-offset angles cleanly; active swipe whips into side walls without follow-through canceling it
    const swipeX = hand.vx * 0.44;
    const offsetX = Math.abs(hand.vx) > 0.75 ? offX * 0.45 : offX * 1.85;
    const aimWallX = Math.max(-1.65, Math.min(1.65, ball.x * 0.55 + offsetX + swipeX));

    // Vertical target: pure-mouse roof lob (high / upward flick), low power kill (click), or steady rally
    let aimWallY;
    if (isLob) {
      aimWallY = 1.48;
    } else if (isPower) {
      const rawY = 0.14 + (hand.y - 0.30) * 0.36 + offY * 0.65 + hand.vy * 0.07 - (sweetSpot ? 0.03 : 0);
      const allowSkip = hand.vy < -1.9 && hand.y < 0.15;
      aimWallY = Math.max(allowSkip ? 0.008 : 0.078, Math.min(0.68, rawY));
    } else {
      aimWallY = Math.max(0.24, Math.min(0.86, 0.42 + (hand.y - 0.40) * 0.54 + offY * 0.62 + hand.vy * 0.08));
    }

    ball.vx = Math.max(-2.65, Math.min(2.65, (aimWallX - ball.x) / flightT));
    ball.vy = Math.max(-0.35, Math.min(1.78, (aimWallY - ball.y - 0.5 * GRAVITY * flightT * flightT) / flightT));

    hand.swing = 1;
    if (isPower) shakeAmp = sweetSpot ? 4.4 : 3.2;
    const sparkCol = isLob ? '#d97706' : sweetSpot ? '#047857' : '#0284c7';
    spawnSparks(ball.x, ball.y, ball.z, sparkCol, isPower ? 12 : 6);
    playHit(isPower ? 'power' : 'glove');

    if (isLob) {
      setCallout('Roof lob', hand.x * 0.45, 0.74);
      statusEl.textContent = `Roof lob · rally ${rally}`;
    } else if (isPower && sweetSpot) {
      setCallout(isFly ? 'Fly drive' : 'Sweet spot', hand.x * 0.45, 0.68);
      statusEl.textContent = `Sweet-spot drive · rally ${rally}`;
    } else if (isPower) {
      setCallout(isFly ? 'Fly strike' : 'Power strike', hand.x * 0.45, 0.7);
      statusEl.textContent = `Power strike · rally ${rally}`;
    } else if (isFly) {
      setCallout('Fly shot', hand.x * 0.45, 0.68);
      statusEl.textContent = `Fly shot · rally ${rally}`;
    } else {
      statusEl.textContent = `Rally ${rally}`;
    }
  }

  function aiStrikeBall() {
    rally++;
    bestRally = Math.max(bestRally, rally);
    shotHitSideWall = false;
    shotHitCeiling = false;
    lastHitter = 'ai';
    updateHud();

    const stretch = Math.hypot(ball.x - aiHand.x, ball.y - aiHand.y);
    const pressured = ball.hitBackWall || stretch > 0.11 || ball.shotStyle === 'power' || ball.shotStyle === 'kill' || aiHand.z < 0.24;
    const r = Math.random();

    let targetX;
    let targetY;
    let pace;
    let shotTag = null;

    // All AI returns stay >= 0.24 on the front wall so they reach the player's hitting zone fairly
    if (pressured) {
      if (r < 0.45) {
        // Defensive roof shot when pushed deep or stretched
        targetX = (Math.random() - 0.5) * 0.75;
        targetY = 1.24;
        pace = 0.90;
        ball.shotStyle = 'lob';
        shotTag = 'AI roof shot';
      } else {
        // High, slightly central sitter that rewards stepping in with a kill or corner angle
        targetX = (Math.random() - 0.5) * 0.72;
        targetY = 0.48 + Math.random() * 0.24;
        pace = 0.92;
        ball.shotStyle = 'normal';
      }
    } else if (r < 0.30) {
      // Angled side-wall bank away from player
      targetX = hand.x > 0 ? (-1.04 - Math.random() * 0.22) : (1.04 + Math.random() * 0.22);
      targetY = 0.32 + Math.random() * 0.24;
      pace = 1.02;
      ball.shotStyle = 'normal';
    } else {
      // Fair cross-court rally pass that keeps you moving without cheap unreturnable drops
      targetX = hand.x > 0 ? (-0.20 - Math.random() * 0.52) : (0.20 + Math.random() * 0.52);
      targetY = 0.28 + Math.random() * 0.34;
      pace = 0.96 + Math.random() * 0.12;
      ball.shotStyle = 'normal';
    }

    ball.phase = 'to_front';
    ball.bounces = 0;
    ball.hitBackWall = false;
    ball.squash = 0.68;
    ball.vz = pace;
    const flightT = Math.max(0.40, (0.98 - ball.z) / ball.vz);
    ball.vx = Math.max(-1.35, Math.min(1.35, (targetX - ball.x) / flightT));
    ball.vy = Math.max(0.12, Math.min(1.56, (targetY - ball.y - 0.5 * GRAVITY * flightT * flightT) / flightT));

    aiHand.swing = 1;
    aiHand.side = ball.x < 0 ? -1 : 1;
    spawnSparks(ball.x, ball.y, ball.z, '#e11d48', 8);
    playHit('glove');
    if (shotTag) setCallout(shotTag, targetX * 0.45, 0.66);
    statusEl.textContent = pressured ? 'AI popped it up · step in for a kill!' : 'AI returned · your shot!';
  }

  startBtn.addEventListener('click', () => startRound());
  modeTargetsBtn.addEventListener('click', () => setMode('targets'));
  document.getElementById('hbReset').addEventListener('click', resetAlley);
  if (modePracticeBtn) modePracticeBtn.addEventListener('click', () => setMode('practice', false));
  if (modeMatchBtn) modeMatchBtn.addEventListener('click', () => setMode('match', false));
  document.getElementById('hbAcceptMatch').addEventListener('click', () => setMode('match', true));
  document.getElementById('hbKeepPractice').addEventListener('click', () => {
    challengeModal.hidden = true;
    statusEl.textContent = 'Practice · click court to keep hunting badges';
  });
  replayBtn.addEventListener('click', () => setMode(mode, true));
  practiceBtn.addEventListener('click', () => setMode('practice', false));
  if (drillSkipBtn) {
    drillSkipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      drillsSkipped = true;
      renderDrills();
    });
  }
  if (controlsGridEl) {
    controlsGridEl.querySelectorAll('.hb-ctrl-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.drill;
        if (!id) return;
        drillsSkipped = false;
        completedDrills.delete(id);
        focusedDrillId = id;
        if (mode !== 'practice') {
          setMode('practice', true);
        } else {
          renderDrills();
          if (!ball.active) serveBall(0, 0.42);
        }
      });
    });
  }

  // Simulate returning ball trajectory: returns next floor bounce, player-plane intercept, and AI 3D intercept
  function predictTrajectory(playerPlaneZ = 0.16) {
    if (!ball.active || ball.phase !== 'returning') return null;
    let px = ball.x;
    let py = ball.y;
    let pz = ball.z;
    let pvx = ball.vx;
    let pvy = ball.vy;
    let pvz = ball.vz;
    let pbounces = ball.bounces;
    let phitBack = ball.hitBackWall;

    let firstBounce = null;
    let playerPt = null;
    let aiPt = null;
    const stepDt = 0.012;

    for (let i = 0; i < 180; i++) {
      const prevZ = pz;
      pvy += GRAVITY * stepDt;
      px += pvx * stepDt;
      py += pvy * stepDt;
      pz += pvz * stepDt;

      if (px < -0.95) { px = -0.95; pvx = Math.abs(pvx) * 0.88; }
      if (px > 0.95) { px = 0.95; pvx = -Math.abs(pvx) * 0.88; }
      if (py > 0.96) { py = 0.96; pvy = -Math.abs(pvy) * 0.78; }

      if (py < 0.04) {
        py = 0.04;
        pvy = Math.abs(pvy) * 0.76;
        if (!firstBounce && pbounces === 0) {
          firstBounce = { x: px, z: pz };
        }
        pbounces++;
        if (pbounces >= 2) {
          // Ball will die here: cap AI forward reach so crisp low kills genuinely win the point
          if (!aiPt) {
            aiPt = { x: px, y: 0.14, z: Math.max(0.18, Math.min(0.44, pz + 0.04)) };
          }
          if (!playerPt) {
            playerPt = { x: px, y: 0.14, z: Math.max(playerPlaneZ, pz), t: i * stepDt, dyingShort: pz > 0.24, offBackWall: phitBack };
          }
          break;
        }
      }

      if (pz <= 0.02 && pvz < 0) {
        pz = 0.02;
        pvz = Math.abs(pvz) * 0.62;
        pvx *= 0.88;
        phitBack = true;
      }

      // Fair AI intercept zone [0.20..0.44]: AI moves in 3D, but low front-court kills & sharp corners beat it
      if (!aiPt && pz <= 0.44 && pz >= 0.2 && ((pvz < 0 && pz <= 0.30) || (pbounces === 1 && pvy < 0 && py < 0.38))) {
        aiPt = { x: px, y: Math.max(0.12, Math.min(0.78, py)), z: pz };
      }

      // Player crossing plane (either incoming or rebounding off back wall)
      if (!playerPt) {
        const crossedIn = pvz < 0 && prevZ >= playerPlaneZ && pz <= playerPlaneZ;
        const crossedOut = phitBack && pvz > 0 && prevZ <= playerPlaneZ && pz >= playerPlaneZ;
        if (crossedIn || crossedOut) {
          playerPt = { x: px, y: Math.max(0.08, Math.min(0.88, py)), z: playerPlaneZ, t: i * stepDt, dyingShort: false, offBackWall: phitBack };
        }
      }

      if (playerPt && aiPt && (firstBounce || ball.bounces > 0)) break;
    }

    return { firstBounce, playerPt, aiPt };
  }

  let lastTs = performance.now();
  function step(ts) {
    const dt = Math.max(0, Math.min(0.032, (ts - lastTs) / 1000));
    adaptResolution(ts - lastTs);
    lastTs = ts;

    // Frame-rate independent smooth player glove tracking & velocity
    const prevX = hand.x;
    const prevY = hand.y;
    const trackAlpha = Math.min(1, dt * 28);
    hand.x += (hand.targetX - hand.x) * trackAlpha;
    hand.y += (hand.targetY - hand.y) * trackAlpha;
    const safeDt = Math.max(0.004, dt);
    const instVx = (hand.x - prevX) / safeDt;
    const instVy = (hand.y - prevY) / safeDt;
    const vxAlpha = Math.sign(instVx) !== Math.sign(hand.vx) ? Math.min(1, dt * 42) : Math.min(1, dt * 22);
    const vyAlpha = Math.sign(instVy) !== Math.sign(hand.vy) ? Math.min(1, dt * 42) : Math.min(1, dt * 22);
    hand.vx += (instVx - hand.vx) * vxAlpha;
    hand.vy += (instVy - hand.vy) * vyAlpha;
    hand.tilt += (Math.max(-0.36, Math.min(0.36, hand.vx * 0.11)) - hand.tilt) * Math.min(1, dt * 16);

    if (clickBuffer > 0) clickBuffer = Math.max(0, clickBuffer - dt);
    if (hand.swing > 0) hand.swing = Math.max(0, hand.swing - dt * 5.2);
    if (aiHand.swing > 0) aiHand.swing = Math.max(0, aiHand.swing - dt * 5.0);
    if (ball.squash > 0) ball.squash = Math.max(0, ball.squash - dt * 6);
    if (callout) {
      callout.timer -= dt;
      if (callout.timer <= 0) callout = null;
    }
    if (activeToast) {
      activeToast.timer -= dt;
      if (activeToast.timer <= 0) activeToast = null;
    }

    // Scheduled AI serve after AI wins a rally point
    if (mode === 'match' && aiServeTimer > 0 && winOverlay.hidden) {
      aiServeTimer -= dt;
      if (aiServeTimer <= 0 && !ball.active) {
        aiServeBall();
      }
    }

    // Dynamic 3D AI opponent positioning in Match mode (moves front/back & left/right!)
    if (mode === 'match') {
      let aiGoalX = hand.x > 0 ? -0.22 : 0.22;
      let aiGoalY = 0.36;
      let aiGoalZ = 0.30;
      if (ball.active && turn === 'ai' && ball.phase === 'returning') {
        if (aiHand.reactDelay > 0) {
          aiHand.reactDelay = Math.max(0, aiHand.reactDelay - dt);
        } else {
          const traj = predictTrajectory(0.16);
          if (traj && traj.aiPt) {
            aiGoalX = traj.aiPt.x;
            aiGoalY = traj.aiPt.y;
            aiGoalZ = traj.aiPt.z;
          }
        }
      }
      const xySpeed = (turn === 'ai' ? 0.86 : 0.56) * dt;
      const zSpeed = (turn === 'ai' ? 0.40 : 0.30) * dt;
      const dx = aiGoalX - aiHand.x;
      const dy = aiGoalY - aiHand.y;
      const dxy = Math.hypot(dx, dy);
      if (dxy > 0.001) {
        const mv = Math.min(dxy, xySpeed);
        aiHand.x += (dx / dxy) * mv;
        aiHand.y += (dy / dxy) * mv;
      }
      const dz = aiGoalZ - aiHand.z;
      if (Math.abs(dz) > 0.001) {
        aiHand.z += Math.sign(dz) * Math.min(Math.abs(dz), zSpeed);
      }
      if (Math.abs(aiHand.x) > 0.08) aiHand.side = aiHand.x < 0 ? -1 : 1;
    }

    shakeAmp = shakeAmp > 0.1 && !reducedMotion.matches ? shakeAmp * Math.exp(-dt * 9) : 0;
    shakeX = Math.sin(ts * 0.11) * shakeAmp;
    shakeY = Math.cos(ts * 0.083) * shakeAmp;

    // Lean with the hand: parallax only, because the lens shift pins the glove plane.
    if (!reducedMotion.matches) {
      const ease = Math.min(1, dt * 4);
      camX += (baseCamX + hand.x * 0.13 + Math.sin(ts * 0.0005) * 0.02 - camX) * ease;
      camY += (baseCamY + (hand.y - 0.4) * 0.05 - camY) * ease;
    }

    for (let i = impacts.length - 1; i >= 0; i--) {
      impacts[i].alpha -= dt * 1.9;
      if (impacts[i].alpha <= 0) impacts.splice(i, 1);
    }
    if (flash) {
      flash.alpha -= dt * 5;
      if (flash.alpha <= 0) flash = null;
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.vy -= 1.2 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      sp.alpha -= dt * 1.8;
      if (sp.alpha <= 0) sparks.splice(i, 1);
    }

    if (mode === 'targets') {
      if (running) stepTargets(ts, dt);
      else if (winOverlay.hidden && !reducedMotion.matches) {
        clock = 7; // keep a couple of targets drifting until the round starts
        moveTargets(dt);
      }
    } else if (ball.active) {
      ball.vy += GRAVITY * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;

      trail.push({ x: ball.x, y: ball.y, z: ball.z, style: ball.shotStyle });
      if (trail.length > 16) trail.shift();

      // Side walls
      if (ball.x < -0.95) {
        ball.x = -0.95;
        addImpact(-1, ball.y, ball.z);
        ball.vx = Math.abs(ball.vx) * 0.88;
        if (ball.phase === 'to_front' && lastHitter === 'player') shotHitSideWall = true;
        playHit('sidewall');
      } else if (ball.x > 0.95) {
        ball.x = 0.95;
        addImpact(1, ball.y, ball.z);
        ball.vx = -Math.abs(ball.vx) * 0.88;
        if (ball.phase === 'to_front' && lastHitter === 'player') shotHitSideWall = true;
        playHit('sidewall');
      }

      // Ceiling (real GAA Roof Shot!)
      if (ball.y > 0.96) {
        ball.y = 0.96;
        addImpact(ball.x, 1, ball.z);
        ball.vy = -Math.abs(ball.vy) * 0.78;
        if (ball.phase === 'to_front' && lastHitter === 'player') shotHitCeiling = true;
        playHit('sidewall');
      }

      // Floor bounce (skip fault if heading to front wall, two-bounce check if returning)
      if (ball.y < 0.04) {
        ball.y = 0.04;
        ball.squash = 0.55;
        addImpact(ball.x, 0, ball.z);
        playHit('floor');

        if (ball.phase === 'to_front') {
          ball.vy = Math.abs(ball.vy) * 0.55;
          if (mode === 'match') {
            awardPoint(lastHitter === 'player' ? 'ai' : 'player', lastHitter === 'player' ? 'Skip fault' : 'AI skipped');
          } else {
            ball.active = false;
            playHit('fault');
            setCallout('Skip fault', ball.x * 0.5, 0.24);
            statusEl.textContent = 'Skip! Hit floor before front wall · click to serve';
          }
        } else {
          ball.vy = Math.abs(ball.vy) * 0.76;
          ball.bounces++;
          if (ball.bounces >= 2) {
            if (mode === 'match') {
              const reason = ball.z > 0.44 ? 'Rollout kill' : 'Two bounces';
              awardPoint(turn === 'ai' ? 'player' : 'ai', reason);
            } else {
              ball.active = false;
              if (ball.shotStyle === 'kill' && ball.z > 0.34) {
                setCallout('Rollout kill', ball.x * 0.5, 0.26);
                statusEl.textContent = 'Unreturnable rollout kill! · click court to serve';
              } else {
                statusEl.textContent = 'Two bounces · click court to serve again';
              }
            }
          }
        }
      }

      // Front wall strike
      if (ball.active && ball.z >= 0.98 && ball.vz > 0) {
        if (ball.phase === 'returning') {
          // Live back-wall rebound drifted all the way to front wall untouched
          if (mode === 'match') {
            awardPoint(turn === 'ai' ? 'player' : 'ai', 'Missed return');
          } else {
            ball.active = false;
            statusEl.textContent = 'Missed return · click court to serve again';
          }
        } else {
          ball.z = 0.98;
          const isRollout = ball.y < 0.095;
          const isKill = ball.y < 0.19;
          const isCorner = Math.abs(ball.x) > 0.72;

          // Real kill damping: low front-wall hits flatten out and die shorter in the front court
          let vzDamp = 0.84;
          if (isRollout) {
            vzDamp = mode === 'match' ? 0.64 : 0.73;
            ball.vy = Math.min(ball.vy, 0.06) * 0.35;
          } else if (isKill) {
            vzDamp = mode === 'match' ? 0.72 : 0.78;
            ball.vy = Math.min(ball.vy, 0.16) * 0.55;
          }
          ball.vz = -Math.abs(ball.vz) * vzDamp;
          ball.phase = 'returning';
          ball.bounces = 0;
          ball.hitBackWall = false;
          ball.squash = 0.78;
          if (isKill) ball.shotStyle = 'kill';
          if (isKill || ball.shotStyle === 'power') {
            shakeAmp = isKill ? 5.2 : 3.4;
            flash = { x: ball.x, y: ball.y, alpha: isKill ? 1.6 : 1 };
          }

          markWall();
          addImpact(ball.x, ball.y, 1);

          if (lastHitter === 'player') {
            if (isKill) {
              killShots++;
              playHit('kill');
              setCallout(isRollout ? 'Rollout kill' : 'Low kill', ball.x * 0.5, 0.22);
              unlockAchievement('low_kill');
            } else {
              playHit('wall');
            }
            if (isCorner) {
              setCallout('Corner nick', ball.x * 0.65, ball.y);
              unlockAchievement('corner_nick');
            }
            if (shotHitSideWall) {
              setCallout('Off the wall', ball.x * 0.5, ball.y);
              unlockAchievement('side_bank');
            }
            if (shotHitCeiling) {
              setCallout('Roof shot', ball.x * 0.5, 0.78);
              unlockAchievement('roof_shot');
            }
          } else {
            playHit(isKill ? 'kill' : 'wall');
          }

          // In Match mode, hitting the front wall hands the return turn to the other player
          if (mode === 'match') {
            turn = lastHitter === 'player' ? 'ai' : 'player';
            if (turn === 'ai') {
              aiHand.reactDelay = isRollout ? 0.38 : isKill ? 0.30 : (isCorner || shotHitSideWall) ? 0.22 : 0.15;
            }
          }
        }
      }

      // Live 40x20 back wall rebound! Ball stays alive until its 2nd floor bounce
      if (ball.active && ball.phase === 'returning' && ball.vz < 0 && ball.z <= 0.02) {
        ball.z = 0.02;
        ball.vz = Math.abs(ball.vz) * 0.62;
        ball.vx *= 0.88;
        ball.hitBackWall = true;
        ball.squash = 0.55;
        playHit('backwall');
        if (mode === 'practice' || turn === 'player') {
          setCallout('Off the back wall', ball.x * 0.5, 0.52);
          statusEl.textContent = 'Off the back wall · step in and hit before 2nd bounce!';
        }
      }

      // AI interception on AI's turn in Match mode
      if (ball.active && mode === 'match' && turn === 'ai' && ball.phase === 'returning') {
        const dzAi = Math.abs(ball.z - aiHand.z);
        if (dzAi < 0.08) {
          const distAi = Math.hypot(ball.x - aiHand.x, ball.y - aiHand.y);
          if (distAi < 0.21) {
            aiStrikeBall();
          }
        }
      }

      // Player strike check (buffered click takes priority over passive return)
      const playerTurn = mode === 'practice' || turn === 'player';
      if (ball.active && playerTurn && ball.phase === 'returning') {
        const inActiveZone = (ball.vz < 0 && ball.z <= 0.38 && ball.z >= 0.01)
          || (ball.hitBackWall && ball.vz > 0 && ball.z <= 0.46 && ball.z >= 0.01);
        const dist = Math.hypot(ball.x - hand.x, ball.y - hand.y);

        if (clickBuffer > 0 && inActiveZone && dist < 0.48) {
          const sweetSpot = Math.abs(ball.z - 0.18) < 0.095 && dist < 0.34;
          clickBuffer = 0;
          strikeBall(true, sweetSpot);
        } else {
          const inPassiveZone = (ball.vz < 0 && ball.z <= 0.19 && ball.z >= 0.01)
            || (ball.hitBackWall && ball.vz > 0 && ball.z >= 0.11 && ball.z <= 0.25);
          if (inPassiveZone && dist < 0.32) {
            strikeBall(false, false);
          }
        }
      }
    }

    if (mode === 'practice' && running && !ball.active) offerMatch();

    draw(dt);
    gameFrame = requestAnimationFrame(step);
  }

  function quad(p1, p2, p3, p4, fill, stroke) {
    hctx.beginPath();
    hctx.moveTo(p1.sx, p1.sy);
    hctx.lineTo(p2.sx, p2.sy);
    hctx.lineTo(p3.sx, p3.sy);
    hctx.lineTo(p4.sx, p4.sy);
    hctx.closePath();
    if (fill) {
      hctx.fillStyle = fill;
      hctx.fill();
    }
    if (stroke) {
      hctx.strokeStyle = stroke;
      hctx.stroke();
    }
  }

  // Draw an authentic Owen-style GAA handball glove (back-of-hand view) with
  // grey perforated leather fingers, Ballydesmond yellow mesh back, royal-blue velcro strap,
  // and a stitched "KEARNEY GLOVES" patch with striped handball emblem.
  function drawGlovedHand(dark) {
    const zPos = gloveZ + hand.swing * 0.06;
    const hp = proj(hand.x, hand.y, zPos);
    const s = Math.max(0.95, Math.min(1.48, cW / 760)) * (1 + hand.swing * 0.16);

    // Hand shadow cast onto the maple floor directly underneath
    const hShad = proj(hand.x, 0.002, zPos);
    const shR = Math.max(14, 28 * s * (1 - hand.y * 0.45));
    hctx.fillStyle = `rgba(15,23,42,${Math.max(0.06, 0.22 * (1 - hand.y * 0.55)).toFixed(3)})`;
    hctx.beginPath();
    hctx.ellipse(hShad.sx, hShad.sy, shR, shR * 0.34, 0, 0, Math.PI * 2);
    hctx.fill();

    hctx.save();
    hctx.translate(hp.sx, hp.sy);
    hctx.rotate(hand.tilt);
    hctx.scale(hand.side * s, s);

    // Impact shockwave when striking
    if (hand.swing > 0.1) {
      hctx.strokeStyle = `rgba(29,78,216,${(hand.swing * 0.5).toFixed(2)})`;
      hctx.lineWidth = 2;
      hctx.beginPath();
      hctx.arc(0, -4, 42 + (1 - hand.swing) * 26, 0, Math.PI * 2);
      hctx.stroke();
    }

    const leatherLight = '#e5e7eb';
    const leatherMid = '#d1d5db';
    const leatherDark = '#9ca3af';
    const outline = dark ? '#94a3b8' : '#334155';
    const ballyYellow = '#facc15';
    const ballyYellowMesh = '#eab308';
    const ballyBlue = '#1d4ed8';
    const ballyNavy = '#172554';

    // 1. Full anatomical deerskin leather base silhouette (grey leather fingers + thumb + wrist)
    const lGrad = hctx.createLinearGradient(-24, -38, 24, 38);
    lGrad.addColorStop(0, '#f3f4f6');
    lGrad.addColorStop(0.55, leatherLight);
    lGrad.addColorStop(1, leatherMid);

    hctx.fillStyle = lGrad;
    hctx.strokeStyle = outline;
    hctx.lineWidth = 1.4;
    hctx.lineJoin = 'round';
    hctx.lineCap = 'round';

    hctx.beginPath();
    // Cuff bottom-right
    hctx.moveTo(16, 35);
    hctx.lineTo(18, 12);
    // Pinky
    hctx.quadraticCurveTo(22.5, 1, 23, -15);
    hctx.quadraticCurveTo(23, -22, 18, -22);
    hctx.quadraticCurveTo(13.5, -22, 13, -14);
    hctx.lineTo(12, -3);
    // Ring finger
    hctx.lineTo(12, -26);
    hctx.quadraticCurveTo(12, -33, 6.5, -33);
    hctx.quadraticCurveTo(1.5, -33, 1.5, -26);
    hctx.lineTo(1, -5);
    // Middle finger
    hctx.lineTo(0.8, -30);
    hctx.quadraticCurveTo(0.5, -37, -5, -37);
    hctx.quadraticCurveTo(-10.5, -37, -10.5, -29);
    hctx.lineTo(-10, -5);
    // Index finger
    hctx.lineTo(-11.5, -25);
    hctx.quadraticCurveTo(-12, -32, -17.5, -31);
    hctx.quadraticCurveTo(-22.5, -30, -21.5, -21);
    hctx.lineTo(-19, 1);
    // Thumb (grey leather)
    hctx.quadraticCurveTo(-24, -4, -30, -7);
    hctx.quadraticCurveTo(-36, -9, -35.5, -3);
    hctx.quadraticCurveTo(-35, 3, -26, 11);
    hctx.quadraticCurveTo(-20, 17, -16, 24);
    hctx.lineTo(-16, 35);
    hctx.closePath();
    hctx.fill();
    hctx.stroke();

    // Subtle shading lines between leather fingers
    hctx.strokeStyle = leatherDark;
    hctx.lineWidth = 1;
    [
      [12, -3, 11.5, -10],
      [1.2, -5, 1.2, -12],
      [-10, -5, -10, -12]
    ].forEach(([x1, y1, x2, y2]) => {
      hctx.beginPath();
      hctx.moveTo(x1, y1);
      hctx.lineTo(x2, y2);
      hctx.stroke();
    });

    // Signature Owen-style double ventilation punch holes down each leather finger
    hctx.fillStyle = '#1f2937';
    const ventHoles = [
      // Index
      [-16.5, -12], [-17.5, -23],
      // Middle
      [-5.2, -14], [-5.2, -27],
      // Ring
      [6.6, -13], [6.8, -24],
      // Pinky
      [17.6, -8], [18.2, -16.5]
    ];
    ventHoles.forEach(([vx, vy]) => {
      hctx.beginPath();
      hctx.arc(vx, vy, 1.15, 0, Math.PI * 2);
      hctx.fill();
    });

    // 2. Ballydesmond yellow woven mesh back-of-hand panel (leaving grey leather strip along thumb side)
    hctx.save();
    hctx.beginPath();
    hctx.moveTo(-12.5, -3);
    hctx.quadraticCurveTo(2, -5.5, 16.5, -2.5);
    hctx.lineTo(15.5, 34);
    hctx.lineTo(-13.5, 34);
    hctx.quadraticCurveTo(-15.5, 14, -12.5, -3);
    hctx.closePath();
    hctx.fillStyle = ballyYellow;
    hctx.fill();

    // Subtle horizontal mesh weave lines clipped inside the yellow panel
    hctx.clip();
    hctx.strokeStyle = ballyYellowMesh;
    hctx.lineWidth = 0.8;
    for (let my = -4; my <= 34; my += 2.6) {
      hctx.beginPath();
      hctx.moveTo(-17, my);
      hctx.lineTo(18, my);
      hctx.stroke();
    }
    hctx.restore();

    // Stitched leather border seam separating grey leather fingers/side from yellow mesh
    hctx.strokeStyle = leatherDark;
    hctx.lineWidth = 1.1;
    hctx.beginPath();
    hctx.moveTo(-12.5, -3);
    hctx.quadraticCurveTo(2, -5.5, 16.5, -2.5);
    hctx.moveTo(-12.5, -3);
    hctx.quadraticCurveTo(-15.5, 14, -13.5, 34);
    hctx.stroke();

    // 3. Ballydesmond royal-blue cuff trim & velcro wrist strap + silver D-ring
    hctx.fillStyle = ballyNavy;
    hctx.beginPath();
    hctx.roundRect(-16.5, 31.5, 33, 4.5, 2);
    hctx.fill();

    hctx.fillStyle = ballyBlue;
    hctx.strokeStyle = ballyNavy;
    hctx.lineWidth = 1.1;
    hctx.beginPath();
    hctx.roundRect(-18, 22.5, 36, 8.5, 2.2);
    hctx.fill();
    hctx.stroke();

    // Velcro strap center stitch & metal D-ring on the outer side
    hctx.strokeStyle = 'rgba(255,255,255,0.28)';
    hctx.lineWidth = 0.9;
    hctx.beginPath();
    hctx.moveTo(-3, 23.5);
    hctx.lineTo(-3, 30);
    hctx.stroke();

    hctx.strokeStyle = '#cbd5e1';
    hctx.lineWidth = 1.4;
    hctx.beginPath();
    hctx.roundRect(14.5, 24.5, 4.5, 4.8, 1.5);
    hctx.stroke();

    // 4. Stitched navy "KEARNEY GLOVES" back-of-hand brand patch (un-mirrored so always legible)
    hctx.save();
    hctx.translate(1.5, 9.5);
    hctx.scale(hand.side, 1);

    // Patch background
    hctx.fillStyle = ballyNavy;
    hctx.beginPath();
    hctx.roundRect(-11.5, -10.5, 23, 21, 2);
    hctx.fill();

    // Dashed white border stitch inside patch (exact Owen patch style)
    hctx.strokeStyle = 'rgba(255,255,255,0.72)';
    hctx.lineWidth = 0.7;
    hctx.setLineDash([1.6, 1.3]);
    hctx.strokeRect(-10.1, -9.1, 20.2, 18.2);
    hctx.setLineDash([]);

    // Striped flying handball emblem in top half of patch
    hctx.strokeStyle = 'rgba(255,255,255,0.85)';
    hctx.lineWidth = 0.8;
    for (let ly = -7; ly <= -1.2; ly += 1.4) {
      hctx.beginPath();
      hctx.moveTo(-7.5, ly);
      hctx.lineTo(6.5, ly);
      hctx.stroke();
    }
    // Ballydesmond yellow speed-ball inside the stripe emblem
    hctx.fillStyle = ballyYellow;
    hctx.beginPath();
    hctx.arc(2.6, -4.1, 2.3, 0, Math.PI * 2);
    hctx.fill();

    // "KEARNEY" & "GLOVES" wordmark
    hctx.fillStyle = '#ffffff';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.font = '800 4.8px "SF Mono", ui-monospace, Menlo, monospace';
    hctx.fillText('KEARNEY', 0, 3.3);
    hctx.fillStyle = ballyYellow;
    hctx.font = '600 3.2px "SF Mono", ui-monospace, Menlo, monospace';
    hctx.fillText('GLOVES', 0, 7.1);

    hctx.restore();
    hctx.restore();
  }

  function drawAiGlove(dark) {
    const ap = proj(aiHand.x, aiHand.y, aiHand.z);
    // Perspective-accurate glove sizing as the AI moves front-to-back across the 40x20 alley
    const depthRatio = (0.28 - camZ) / Math.max(0.25, aiHand.z - camZ);
    const as = Math.max(0.46, Math.min(1.2, (cW / 860) * depthRatio)) * (1 + aiHand.swing * 0.16);
    const aShad = proj(aiHand.x, 0.002, aiHand.z);
    hctx.fillStyle = dark ? 'rgba(0,0,0,0.28)' : 'rgba(15,23,42,0.16)';
    hctx.beginPath();
    hctx.ellipse(aShad.sx, aShad.sy, 22 * as, 7 * as, 0, 0, Math.PI * 2);
    hctx.fill();

    hctx.save();
    hctx.translate(ap.sx, ap.sy);
    hctx.scale(aiHand.side * as, as);
    hctx.globalAlpha = turn === 'ai' ? 0.9 : 0.48;

    // Anatomical opponent handball glove outline (slate leather fingers + crimson mesh back + wrist strap)
    hctx.fillStyle = dark ? '#475569' : '#64748b';
    hctx.strokeStyle = dark ? '#cbd5e1' : '#1e293b';
    hctx.lineWidth = 1.4;
    hctx.lineJoin = 'round';
    hctx.beginPath();
    hctx.moveTo(15, 33);
    hctx.lineTo(17, 11);
    hctx.quadraticCurveTo(21.5, 1, 22, -14);
    hctx.quadraticCurveTo(22, -21, 17, -21);
    hctx.quadraticCurveTo(13, -21, 12.5, -13);
    hctx.lineTo(11.5, -3);
    hctx.lineTo(11.5, -24);
    hctx.quadraticCurveTo(11.5, -31, 6.2, -31);
    hctx.quadraticCurveTo(1.5, -31, 1.5, -24);
    hctx.lineTo(1, -5);
    hctx.lineTo(0.8, -28);
    hctx.quadraticCurveTo(0.5, -35, -4.8, -35);
    hctx.quadraticCurveTo(-10, -35, -10, -27);
    hctx.lineTo(-9.5, -5);
    hctx.lineTo(-11, -23);
    hctx.quadraticCurveTo(-11.5, -30, -16.8, -29);
    hctx.quadraticCurveTo(-21.5, -28, -20.5, -19);
    hctx.lineTo(-18, 1);
    hctx.quadraticCurveTo(-23, -4, -28.5, -6.5);
    hctx.quadraticCurveTo(-34, -8.5, -33.5, -2.5);
    hctx.quadraticCurveTo(-33, 3, -24.5, 10.5);
    hctx.quadraticCurveTo(-19, 16, -15, 23);
    hctx.lineTo(-15, 33);
    hctx.closePath();
    hctx.fill();
    hctx.stroke();

    // Crimson opponent back-of-hand panel & dark strap
    hctx.fillStyle = '#e11d48';
    hctx.beginPath();
    hctx.roundRect(-12, -2, 26, 26, 5);
    hctx.fill();
    hctx.fillStyle = '#881337';
    hctx.beginPath();
    hctx.roundRect(-16.5, 22, 33, 8, 2);
    hctx.fill();

    // Un-mirrored "AI" tag on back of opponent glove
    hctx.save();
    hctx.translate(1, 10);
    hctx.scale(aiHand.side, 1);
    hctx.fillStyle = '#ffffff';
    hctx.font = '800 8px "SF Mono", ui-monospace, Menlo, monospace';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.fillText('AI', 0, 0);
    hctx.restore();

    hctx.restore();
  }

  function drawBallAndTrail(dark) {
    const bx = ball.active ? ball.x : -0.22;
    const by = ball.active ? ball.y : 0.42 + Math.sin(performance.now() * 0.0032) * 0.04;
    const bz = ball.active ? ball.z : 0.54;

    // Tapered motion ribbon tinted by shot type
    if (ball.active && trail.length > 1) {
      const styleRgb = ball.shotStyle === 'kill'
        ? (dark ? '52,211,153' : '4,120,87')
        : ball.shotStyle === 'lob'
          ? (dark ? '251,191,36' : '217,119,6')
          : ball.shotStyle === 'power'
            ? (dark ? '56,189,248' : '3,105,161')
            : '2,132,199';

      hctx.save();
      hctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const p0 = proj(trail[i - 1].x, trail[i - 1].y, trail[i - 1].z);
        const p1 = proj(trail[i].x, trail[i].y, trail[i].z);
        const ratio = i / trail.length;
        const w = Math.max(1.2, 0.072 * p1.scale * ratio * ratio);
        hctx.strokeStyle = `rgba(${styleRgb},${(ratio * ratio * 0.36).toFixed(3)})`;
        hctx.lineWidth = w;
        hctx.beginPath();
        hctx.moveTo(p0.sx, p0.sy);
        hctx.lineTo(p1.sx, p1.sy);
        hctx.stroke();
      }
      hctx.restore();
    }

    // Floor shadow
    const fShad = proj(bx, 0.002, bz);
    const floorR = Math.max(4, 0.064 * fShad.scale * (1 - by * 0.45));
    hctx.fillStyle = `rgba(15,23,42,${Math.max(0.08, 0.34 * (1 - by * 0.65)).toFixed(3)})`;
    hctx.beginPath();
    hctx.ellipse(fShad.sx, fShad.sy, floorR * 1.25, floorR * 0.44, 0, 0, Math.PI * 2);
    hctx.fill();

    // Front wall shadow
    const wShad = proj(bx, by, 0.998);
    const distWall = Math.max(0, 1 - bz);
    hctx.fillStyle = `rgba(15,23,42,${Math.max(0.03, 0.28 * (1 - distWall * 0.85)).toFixed(3)})`;
    hctx.beginPath();
    hctx.arc(wShad.sx, wShad.sy, Math.max(3, (0.046 + distWall * 0.038) * wShad.scale), 0, Math.PI * 2);
    hctx.fill();

    // Side-wall shadow when ball tracks close to left or right wall
    if (Math.abs(bx) > 0.52) {
      const sideX = bx < 0 ? -0.996 : 0.996;
      const distSide = Math.max(0, 1 - Math.abs(bx));
      const sShad = proj(sideX, by, bz);
      const sR = Math.max(3, (0.044 + distSide * 0.03) * sShad.scale);
      hctx.fillStyle = `rgba(15,23,42,${Math.max(0.03, 0.24 * (1 - distSide * 2)).toFixed(3)})`;
      hctx.beginPath();
      hctx.ellipse(sShad.sx, sShad.sy, sR * 0.42, sR * 0.95, 0, 0, Math.PI * 2);
      hctx.fill();
    }

    // Blue 40x20 handball with impact squash
    const bp = proj(bx, by, bz);
    const br = Math.max(5.5, BALL_R * bp.scale);
    const sx = br * (1 + ball.squash * 0.22);
    const sy = br * (1 - ball.squash * 0.16);
    const grad = hctx.createRadialGradient(
      bp.sx - br * 0.32,
      bp.sy - br * 0.32,
      br * 0.1,
      bp.sx,
      bp.sy,
      br
    );
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.45, '#0284c7');
    grad.addColorStop(1, '#0c4a6e');
    hctx.fillStyle = grad;
    hctx.beginPath();
    hctx.ellipse(bp.sx, bp.sy, sx, sy, 0, 0, Math.PI * 2);
    hctx.fill();
  }

  function targetRadius(t) {
    const full = Math.max(0.145, 23 / proj(0, 0, 1).scale);
    if (!t) return full;
    const grow = Math.min(1, t.age / 0.2);
    return full * (t.gold ? 0.95 * Math.min(1, (GOLD_LIFE - t.age) / 0.5 + 0.35) : 1) * (0.3 + 0.7 * grow);
  }

  function drawTarget(target) {
    const p = proj(target.x, target.y, 1);
    const r = targetRadius(target) * p.scale;
    hctx.save();
    hctx.shadowColor = '#1263ce88';
    hctx.shadowBlur = 15;
    for (const [size, color] of target.gold ? [[1, '#fff'], [0.92, '#ffc432']] : [[1, '#fff'], [0.92, '#164595'], [0.68, '#3679db'], [0.49, '#fff'], [0.45, '#ffc432']]) {
      hctx.fillStyle = color;
      hctx.beginPath();
      hctx.arc(p.sx, p.sy, r * size, 0, Math.PI * 2);
      hctx.fill();
      hctx.shadowBlur = 0;
    }
    hctx.restore();
  }

  // Canvas 2D fallback, used without WebGL2 and while its context is lost.
  function drawCourt2D(dark, activeDrill) {
    const seamCol = dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';
    const redLine = dark ? 'rgba(248,113,113,0.62)' : 'rgba(185,28,28,0.58)';

    // Extend the foreground beyond the camera frame on tall phone screens.
    const near = Math.min(-0.24, camZ + cW * 0.35 / cH);
    const bBL = proj(-1, 0, near);
    const bBR = proj(1, 0, near);
    const bTL = proj(-1, 1, near);
    const bTR = proj(1, 1, near);
    const fBL = proj(-1, 0, 1);
    const fBR = proj(1, 0, 1);
    const fTL = proj(-1, 1, 1);
    const fTR = proj(1, 1, 1);

    // Depth-shaded 40x20 court lighting gradients (overhead LED fixtures brighten mid/front court)
    const floorGrad = hctx.createLinearGradient(0, bBL.sy, 0, fBL.sy);
    if (dark) {
      floorGrad.addColorStop(0, '#101520');
      floorGrad.addColorStop(0.55, '#192131');
      floorGrad.addColorStop(1, '#1d2738');
    } else {
      floorGrad.addColorStop(0, '#cfc2a6');
      floorGrad.addColorStop(0.5, '#e3d9c3');
      floorGrad.addColorStop(1, '#ece4d2');
    }

    const ceilGrad = hctx.createLinearGradient(0, bTL.sy, 0, fTL.sy);
    if (dark) {
      ceilGrad.addColorStop(0, '#080b12');
      ceilGrad.addColorStop(1, '#131a29');
    } else {
      ceilGrad.addColorStop(0, '#e5e2d9');
      ceilGrad.addColorStop(1, '#f7f5ef');
    }

    const sideLGrad = hctx.createLinearGradient(bBL.sx, 0, fBL.sx, 0);
    if (dark) {
      sideLGrad.addColorStop(0, '#0c101a');
      sideLGrad.addColorStop(1, '#171f30');
    } else {
      sideLGrad.addColorStop(0, '#dad7cd');
      sideLGrad.addColorStop(1, '#efede6');
    }

    const sideRGrad = hctx.createLinearGradient(bBR.sx, 0, fBR.sx, 0);
    if (dark) {
      sideRGrad.addColorStop(0, '#0a0e17');
      sideRGrad.addColorStop(1, '#141b2a');
    } else {
      sideRGrad.addColorStop(0, '#d2cfc5');
      sideRGrad.addColorStop(1, '#e8e6de');
    }

    const frontGrad = hctx.createLinearGradient(0, fTL.sy, 0, fBL.sy);
    if (dark) {
      frontGrad.addColorStop(0, '#1e273a');
      frontGrad.addColorStop(0.75, '#182030');
      frontGrad.addColorStop(1, '#141b29');
    } else {
      frontGrad.addColorStop(0, '#ffffff');
      frontGrad.addColorStop(0.78, '#f8f7f2');
      frontGrad.addColorStop(1, '#efede6');
    }

    hctx.lineWidth = 1;
    quad(bBL, bBR, fBR, fBL, floorGrad, seamCol);
    quad(bTL, bTR, fTR, fTL, ceilGrad, seamCol);
    quad(bBL, bTL, fTL, fBL, sideLGrad, seamCol);
    quad(bBR, bTR, fTR, fBR, sideRGrad, seamCol);
    quad(fBL, fBR, fTR, fTL, frontGrad, seamCol);

    // Pools of light under the ceiling strips and a soft sheen on the maple.
    for (const y of [fTL.sy, fBL.sy]) {
      const light = hctx.createRadialGradient(cW / 2, y, 0, cW / 2, y, fTL.scale * 1.12);
      light.addColorStop(0, dark ? 'rgba(145,190,255,0.14)' : 'rgba(255,255,245,0.45)');
      light.addColorStop(1, dark ? 'rgba(145,190,255,0)' : 'rgba(255,255,245,0)');
      hctx.fillStyle = light;
      hctx.fillRect(0, 0, cW, cH);
    }

    for (const [y, height, color] of [[0.85, 0.035, '#164595'], [0.823, 0.015, '#ffc432']]) {
      quad(proj(-1, y, 1), proj(1, y, 1), proj(1, y + height, 1), proj(-1, y + height, 1), color);
      for (const x of [-1, 1]) {
        quad(proj(x, y, near), proj(x, y, 1), proj(x, y + height, 1), proj(x, y + height, near), color);
      }
    }

    // Subtle overhead 40x20 court LED fixture panels on the ceiling
    hctx.save();
    hctx.shadowColor = dark ? '#88baff' : '#ffffff';
    hctx.shadowBlur = 14;
    [0.28, 0.56, 0.82].forEach((lz) => {
      const l1 = proj(-0.46, 0.998, lz - 0.035);
      const l2 = proj(0.46, 0.998, lz - 0.035);
      const l3 = proj(0.46, 0.998, lz + 0.035);
      const l4 = proj(-0.46, 0.998, lz + 0.035);
      quad(
        l1, l2, l3, l4,
        dark ? 'rgba(220,237,255,0.72)' : '#ffffff',
        dark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)'
      );
    });
    hctx.restore();

    // Floor maple plank depth lines
    for (let i = -3; i <= 3; i++) {
      const a = proj(i * 0.25, 0, near);
      const b = proj(i * 0.25, 0, 1);
      hctx.strokeStyle = dark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.055)';
      hctx.beginPath();
      hctx.moveTo(a.sx, a.sy);
      hctx.lineTo(b.sx, b.sy);
      hctx.stroke();
    }

    // Authentic 40x20 red court lines (short line, service line, service boxes, side wall ticks)
    hctx.strokeStyle = redLine;
    hctx.lineWidth = 1.6;
    const drawCourtLine = (x1, y1, z1, x2, y2, z2) => {
      const a = proj(x1, y1, z1);
      const b = proj(x2, y2, z2);
      hctx.beginPath();
      hctx.moveTo(a.sx, a.sy);
      hctx.lineTo(b.sx, b.sy);
      hctx.stroke();
    };
    drawCourtLine(-1, 0, 0.5, 1, 0, 0.5);
    drawCourtLine(-1, 0, 0.64, 1, 0, 0.64);
    drawCourtLine(-0.76, 0, 0.5, -0.76, 0, 0.64);
    drawCourtLine(0.76, 0, 0.5, 0.76, 0, 0.64);
    drawCourtLine(-1, 0, 0.5, -1, 0.42, 0.5);
    drawCourtLine(1, 0, 0.5, 1, 0.42, 0.5);

    // Depth-tracking court ring at ball.z: makes 3D ball depth immediately readable
    if (ball.active) {
      const dz = Math.max(0.02, Math.min(0.98, ball.z));
      const rBL = proj(-1, 0, dz);
      const rBR = proj(1, 0, dz);
      const rTR = proj(1, 1, dz);
      const rTL = proj(-1, 1, dz);
      const playerTurn = mode === 'practice' || turn === 'player';
      const inStrikeWindow = ball.phase === 'returning' && playerTurn && dz <= 0.34;

      let ringCol;
      if (ball.phase === 'to_front') {
        ringCol = ball.shotStyle === 'lob'
          ? (dark ? 'rgba(251,191,36,0.24)' : 'rgba(217,119,6,0.24)')
          : (dark ? 'rgba(56,189,248,0.22)' : 'rgba(2,132,199,0.22)');
      } else if (!playerTurn) {
        ringCol = dark ? 'rgba(244,63,94,0.24)' : 'rgba(225,29,72,0.22)';
      } else if (inStrikeWindow) {
        ringCol = dark ? 'rgba(52,211,153,0.42)' : 'rgba(4,120,87,0.36)';
      } else {
        ringCol = dark ? 'rgba(56,189,248,0.26)' : 'rgba(3,105,161,0.24)';
      }

      hctx.save();
      hctx.strokeStyle = ringCol;
      hctx.lineWidth = inStrikeWindow ? 1.8 : 1.15;
      hctx.beginPath();
      hctx.moveTo(rBL.sx, rBL.sy);
      hctx.lineTo(rBR.sx, rBR.sy);
      hctx.lineTo(rTR.sx, rTR.sy);
      hctx.lineTo(rTL.sx, rTL.sy);
      hctx.closePath();
      hctx.stroke();
      hctx.restore();
    }

    const drillPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0055);

    // Spatial on-court highlights during the 4-step Practice warmup drill
    if (activeDrill) {
      if (activeDrill.id === 'side_bank') {
        const bankFill = dark
          ? `rgba(56,189,248,${(0.06 + drillPulse * 0.08).toFixed(3)})`
          : `rgba(2,132,199,${(0.05 + drillPulse * 0.07).toFixed(3)})`;
        const bankStroke = dark
          ? `rgba(56,189,248,${(0.24 + drillPulse * 0.2).toFixed(3)})`
          : `rgba(2,132,199,${(0.22 + drillPulse * 0.18).toFixed(3)})`;
        hctx.lineWidth = 1.2;
        quad(proj(-0.998, 0.14, 0.44), proj(-0.998, 0.82, 0.44), proj(-0.998, 0.82, 0.96), proj(-0.998, 0.14, 0.96), bankFill, bankStroke);
        quad(proj(0.998, 0.14, 0.44), proj(0.998, 0.82, 0.44), proj(0.998, 0.82, 0.96), proj(0.998, 0.14, 0.96), bankFill, bankStroke);
      } else if (activeDrill.id === 'roof_shot') {
        const roofFill = dark
          ? `rgba(251,191,36,${(0.07 + drillPulse * 0.08).toFixed(3)})`
          : `rgba(217,119,6,${(0.06 + drillPulse * 0.07).toFixed(3)})`;
        const roofStroke = dark
          ? `rgba(251,191,36,${(0.26 + drillPulse * 0.22).toFixed(3)})`
          : `rgba(217,119,6,${(0.24 + drillPulse * 0.2).toFixed(3)})`;
        hctx.lineWidth = 1.2;
        quad(proj(-0.88, 0.997, 0.36), proj(0.88, 0.997, 0.36), proj(0.88, 0.997, 0.95), proj(-0.88, 0.997, 0.95), roofFill, roofStroke);
      }
    }

    const killL = proj(-1, 0.18, 1);
    const killR = proj(1, 0.18, 1);
    if (activeDrill && activeDrill.id === 'low_kill') {
      const killFill = dark
        ? `rgba(52,211,153,${(0.09 + drillPulse * 0.11).toFixed(3)})`
        : `rgba(4,120,87,${(0.08 + drillPulse * 0.09).toFixed(3)})`;
      quad(fBL, fBR, killR, killL, killFill, null);
    }
    hctx.strokeStyle = (activeDrill && activeDrill.id === 'low_kill')
      ? (dark ? `rgba(52,211,153,${(0.45 + drillPulse * 0.35).toFixed(2)})` : `rgba(4,120,87,${(0.4 + drillPulse * 0.35).toFixed(2)})`)
      : (dark ? 'rgba(52,211,153,0.24)' : 'rgba(4,120,87,0.2)');
    hctx.lineWidth = (activeDrill && activeDrill.id === 'low_kill') ? 1.5 : 1;
    hctx.setLineDash([5, 5]);
    hctx.beginPath();
    hctx.moveTo(killL.sx, killL.sy);
    hctx.lineTo(killR.sx, killR.sy);
    hctx.stroke();
    hctx.setLineDash([]);

    // Subtle front-wall center architectural seam
    const midTop = proj(0, 1, 1);
    const midBot = proj(0, 0, 1);
    hctx.strokeStyle = dark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.055)';
    hctx.lineWidth = 1;
    hctx.beginPath();
    hctx.moveTo(midTop.sx, midTop.sy);
    hctx.lineTo(midBot.sx, midBot.sy);
    hctx.stroke();

    // Authentic blue handball rubber scuff marks left where shots hit the front wall
    for (let i = 0; i < scuffs.length; i++) {
      const sc = scuffs[i];
      const sp = proj(sc.x, sc.y, 1);
      const ageAlpha = sc.alpha * ((i + 1) / scuffs.length);
      hctx.fillStyle = dark
        ? `rgba(56,189,248,${(ageAlpha * 0.55).toFixed(3)})`
        : `rgba(2,132,199,${(ageAlpha * 0.45).toFixed(3)})`;
      hctx.beginPath();
      hctx.arc(sp.sx, sp.sy, Math.max(2.2, 0.015 * sp.scale), 0, Math.PI * 2);
      hctx.fill();
    }

    if (mode === 'targets') targets.forEach(drawTarget);

    // Impact ripples on the front wall and floor
    for (const hit of impacts) {
      const floor = hit.y === 0;
      if (!floor && hit.z !== 1) continue;
      const p = proj(hit.x, hit.y, hit.z);
      const r = (0.05 + 0.5 * (1 - hit.alpha)) * p.scale;
      hctx.strokeStyle = dark ? `rgba(56,189,248,${hit.alpha.toFixed(2)})` : `rgba(3,105,161,${hit.alpha.toFixed(2)})`;
      hctx.lineWidth = 2;
      hctx.beginPath();
      hctx.ellipse(p.sx, p.sy, r, floor ? r * 0.34 : r, 0, 0, Math.PI * 2);
      hctx.stroke();
    }

    // Depth-sorted 3D actors: farthest z drawn first so ball, AI glove, and player glove overlap accurately
    const actors = [];
    const drawBall = ball.active || (!running && mode !== 'targets');
    if (mode === 'match') {
      actors.push({ z: aiHand.z, draw: () => drawAiGlove(dark) });
    }
    if (drawBall) {
      actors.push({ z: ball.active ? ball.z : 0.54, draw: () => drawBallAndTrail(dark) });
    }
    if (mode !== 'targets' || running) {
      actors.push({ z: gloveZ + hand.swing * 0.06, draw: () => drawGlovedHand(dark) });
    }
    actors.sort((a, b) => b.z - a.z);
    for (const actor of actors) actor.draw();
  }

  const HUD_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif';

  // Text and aiming cues that sit over the court, whichever renderer drew it.
  function drawHud(dark, activeDrill, traj) {
    const ink = dark ? '244,241,233' : '22,35,63';
    const ready = dark ? '110,231,183' : '4,120,87';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';

    // Motion trail: one tapered ribbon that dies out behind the ball
    if (ball.active && trail.length > 4) {
      const pts = trail.slice(-11, -1).map((p) => proj(p.x, p.y, p.z));
      const tint = dark ? '150,190,255' : '40,90,170';
      for (let i = 1; i < pts.length; i++) {
        const k = i / pts.length;
        hctx.strokeStyle = `rgba(${tint},${(k * k * 0.2).toFixed(3)})`;
        hctx.lineWidth = Math.max(1, BALL_R * 1.7 * pts[i].scale * k);
        hctx.beginPath();
        hctx.moveTo(pts[i - 1].sx, pts[i - 1].sy);
        hctx.lineTo(pts[i].sx, pts[i].sy);
        hctx.stroke();
      }
    }

    // Where to meet the ball, with an outer ring that closes in as it arrives
    if (traj && traj.playerPt) {
      const pt = traj.playerPt;
      const p = proj(pt.x, pt.y, pt.z);
      const closeness = Math.max(0, Math.min(1, 1 - pt.t / 0.85));
      const inWindow = ball.z <= 0.34 && (ball.vz < 0 || ball.hitBackWall);
      const tint = inWindow ? ready : ink;
      const inner = 14;
      const ring = (r, width, alpha) => {
        hctx.strokeStyle = `rgba(${tint},${alpha.toFixed(2)})`;
        hctx.lineWidth = width;
        hctx.beginPath();
        hctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        hctx.stroke();
      };
      ring(inner, inWindow ? 2.4 : 1.5, inWindow ? 0.95 : 0.3 + closeness * 0.45);
      if (closeness > 0.05) ring(inner + (1 - closeness) * 30, 1, 0.12 + closeness * 0.35);

      let hint = '';
      if (pt.offBackWall) hint = 'Off the back wall';
      else if (activeDrill?.id === 'return') hint = 'Move here';
      else if (activeDrill?.id === 'low_kill') hint = inWindow ? 'Click now' : '';
      else if (activeDrill && closeness > 0.35) hint = activeDrill.id === 'side_bank' ? 'Swipe left or right' : 'Flick up';
      else if (!activeDrill && inWindow && passiveReturns >= 2 && !unlocked.has('power_drive')) hint = 'Click for power';
      if (hint && !callout) {
        hctx.font = `600 13px ${HUD_FONT}`;
        const w = hctx.measureText(hint).width + 20;
        const y = p.sy - inner - 24;
        hctx.fillStyle = dark ? 'rgba(12,14,20,0.72)' : 'rgba(255,255,255,0.86)';
        hctx.beginPath();
        hctx.roundRect(p.sx - w / 2, y - 12, w, 24, 12);
        hctx.fill();
        hctx.fillStyle = `rgb(${tint})`;
        hctx.fillText(hint, p.sx, y + 0.5);
      }
    }

    // Dust knocked loose by an impact
    for (const sp of sparks) {
      const p = proj(sp.x, sp.y, sp.z);
      hctx.globalAlpha = Math.max(0, sp.alpha) * 0.6;
      hctx.fillStyle = sp.color;
      hctx.beginPath();
      hctx.arc(p.sx, p.sy, 0.6 + sp.alpha * 1.3, 0, Math.PI * 2);
      hctx.fill();
    }

    if (callout) {
      const p = proj(callout.x, callout.y, 0.99);
      const age = 1.35 - callout.timer;
      hctx.globalAlpha = Math.min(1, callout.timer * 2, age * 10);
      hctx.font = `650 ${Math.round(Math.max(19, Math.min(28, cW * 0.025)))}px ${HUD_FONT}`;
      hctx.shadowColor = dark ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.9)';
      hctx.shadowBlur = 14;
      hctx.fillStyle = `rgb(${ink})`;
      hctx.fillText(callout.text, p.sx, p.sy - 8 * (1 - Math.exp(-age * 5)));
      hctx.shadowBlur = 0;
    }

    // In-court floating unlock banner (cleanly inside the alley, zero external cards)
    if (activeToast) {
      hctx.globalAlpha = Math.min(1, activeToast.timer * 1.6);
      hctx.font = `500 12.5px ${HUD_FONT}`;
      const lines = [''];
      for (const word of `${activeToast.title} · ${activeToast.text}`.split(' ')) {
        const next = `${lines.at(-1)} ${word}`.trim();
        if (hctx.measureText(next).width > cW - 56) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      const tw = Math.max(...lines.map((l) => hctx.measureText(l).width)) + 32;
      const ty = (drillBarEl && !drillBarEl.hidden) ? drillBarEl.offsetTop + drillBarEl.offsetHeight + 8 : 16;
      hctx.fillStyle = dark ? 'rgba(15,17,23,0.88)' : 'rgba(255,255,255,0.94)';
      hctx.beginPath();
      hctx.roundRect((cW - tw) / 2, ty, tw, 16 + lines.length * 18, 17);
      hctx.fill();
      hctx.fillStyle = `rgb(${ink})`;
      lines.forEach((l, i) => hctx.fillText(l, cW / 2, ty + 17 + i * 18));
    }
    hctx.globalAlpha = 1;
  }

  // Hand the current state to the WebGL court, converting to its 10ft world units.
  function renderCourt(dark, activeDrill, traj, dt) {
    const l = lens();
    const showBall = ball.active || (!running && mode !== 'targets');
    const now = performance.now();
    const p = ball.active ? { x: ball.x, y: ball.y * TALL, z: ball.z * LONG }
      : { x: -0.22, y: (0.42 + Math.sin(now * 0.0016) * 0.02) * TALL, z: 0.54 * LONG };
    // Shutter is open for 1/50s, whatever the display's refresh rate
    const back = lastBall && Math.hypot(p.x - lastBall.x, p.y - lastBall.y, p.z - lastBall.z) < 0.6 ? 0.02 / Math.max(dt, 0.004) : 0;
    const tail = ['x', 'y', 'z'].map((k) => back ? p[k] + (lastBall[k] - p[k]) * back : p[k]);
    lastBall = p;

    // Let the ball show through the opponent's glove when it is on its way to you
    const ai = proj(aiHand.x, aiHand.y, aiHand.z);
    const b = proj(ball.x, ball.y, ball.z);
    const masked = ball.active && ball.z > aiHand.z && turn === 'player' && Math.hypot(ai.sx - b.sx, ai.sy - b.sy) < ai.scale * 0.28;
    aiAlpha += ((masked ? 0.35 : 1) - aiAlpha) * Math.min(1, dt * 12);

    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0045);
    const zone = {
      low_kill: { face: 3, rect: [-1.1, 1.1, -1, 0.36], color: [0.32, 0.86, 0.55] },
      side_bank: { face: 2, rect: [0.44 * LONG, 0.96 * LONG, 0.14 * TALL, 0.8 * TALL], color: [0.42, 0.68, 1.05] },
      roof_shot: { face: 1, rect: [-0.88, 0.88, 0.36 * LONG, 0.95 * LONG], color: [1.05, 0.78, 0.36] }
    }[activeDrill?.id];
    if (zone) zone.strength = 0.22 + pulse * 0.22;

    const playerTurn = mode === 'practice' || turn === 'player';
    const inWindow = ball.phase === 'returning' && playerTurn && ball.z <= 0.34;
    const cue = inWindow ? [0.12, 0.75, 0.42] : ball.phase === 'returning' && !playerTurn ? [0.9, 0.16, 0.2] : [0.18, 0.42, 0.95];

    court.render({
      theme: dark ? 'dark' : 'light',
      scale: courtCanvas.width / cW,
      still: reducedMotion.matches,
      dt,
      lens: l,
      cam: { x: camX, y: camY * TALL, z: camZ * LONG },
      ball: { ...p, r: BALL_R, tail, squash: ball.squash, show: showBall },
      hands: [
        {
          x: hand.x, y: hand.y * TALL, z: (gloveZ + hand.swing * 0.07) * LONG, size: 0.235, side: hand.side,
          roll: hand.tilt, pitch: 0.1 + Math.sin(hand.swing * Math.PI) * 0.55, yaw: -hand.x * 0.3,
          alpha: mode !== 'targets' || running ? 1 : 0
        },
        {
          x: aiHand.x, y: aiHand.y * TALL, z: aiHand.z * LONG, size: 0.235, side: aiHand.side,
          roll: 0, pitch: 0.1 + Math.sin(aiHand.swing * Math.PI) * 0.55, yaw: -aiHand.x * 0.3,
          alpha: mode === 'match' ? aiAlpha : 0
        }
      ],
      hits: impacts.map((h) => ({ x: h.x, y: h.y * TALL, z: h.z * LONG, alpha: h.alpha })),
      flash: flash ? [flash.x, flash.y * TALL, 0, flash.alpha] : [0, 0, 0, 0],
      targets: mode === 'targets' ? targets.map((t) => [t.x, t.y * TALL, targetRadius(t), t.gold ? 2 : 1]) : [],
      zone,
      depth: ball.active && mode !== 'targets' ? [...cue, ball.z * LONG] : null,
      landing: traj?.firstBounce && ball.bounces === 0 ? [traj.firstBounce.x, traj.firstBounce.z * LONG, 0.1, 0.7] : null,
      scuffs
    });
  }

  function draw(dt) {
    const dark = getTheme() === 'dark';
    const activeDrill = running ? getActiveDrill() : null;
    const playerTurn = mode === 'practice' || turn === 'player';
    const traj = (mode !== 'targets' && ball.active && ball.phase === 'returning' && playerTurn) ? predictTrajectory(0.16) : null;
    hctx.clearRect(0, 0, cW, cH);
    if (court.state === 'ready') renderCourt(dark, activeDrill, traj, dt);
    else if (court.state !== 'loading' || running) drawCourt2D(dark, activeDrill);
    drawHud(dark, activeDrill, traj);
  }

  // Trade resolution for frame rate. Two slow windows in a row step it down, unless the last step
  // didn't help (a throttled display); a long smooth spell earns a couple of tries back up.
  const maxCourtDpr = courtDpr;
  const load = { sum: 0, frames: 0, slow: 0, smooth: 0, before: 0, retries: 2, settled: false };
  function adaptResolution(ms) {
    if (load.settled || court.state !== 'ready' || ms > 250) return;
    load.sum += ms;
    if (++load.frames < 45) return;
    const mean = load.sum / load.frames;
    load.sum = load.frames = 0;
    if (mean > 19) {
      load.smooth = 0;
      if (++load.slow < 2) return;
      load.slow = 0;
      if (load.before && mean > load.before * 0.92) {
        courtDpr /= 0.8;
        load.settled = true;
      } else if (courtDpr > 0.6) {
        load.before = mean;
        courtDpr *= 0.8;
      } else return;
    } else {
      load.slow = load.before = 0;
      if (courtDpr >= maxCourtDpr || !load.retries || ++load.smooth < 10) return;
      load.smooth = 0;
      load.retries--;
      courtDpr = Math.min(maxCourtDpr, courtDpr / 0.8);
    }
    sizeCourt();
  }

  renderAchievements();
  setMode('targets');
  resizeAlley();
  window.addEventListener('resize', resizeAlley);
  let gameFrame;
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(gameFrame);
    if (entry.isIntersecting) {
      lastTs = performance.now();
      gameFrame = requestAnimationFrame(step);
    }
  }).observe(stage);

  // Load, compile and light the court shortly before it scrolls into view.
  function warmCourt() {
    if (court.state === 'loading') setTimeout(warmCourt, 50);
    else draw(0.016);
  }
  function startCourt() {
    court = window.createCourt?.(courtCanvas) || { state: 'failed' };
    warmCourt();
  }
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (window.createCourt) return startCourt();
    const script = document.createElement('script');
    script.src = 'court.js';
    script.onload = script.onerror = startCourt;
    document.head.append(script);
  }, { rootMargin: '1500px' }).observe(stage);
})();
