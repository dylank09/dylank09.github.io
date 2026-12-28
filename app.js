// Theme toggle (light mode by default, tactile animated Sun/Moon switch)
const themeBtn = document.getElementById('themeBtn');
const siteFavicon = document.getElementById('siteFavicon');
const getTheme = () => document.documentElement.getAttribute('data-theme') || 'light';

const faviconDataUri = (isDark) => {
  const bg = isDark ? '%230f1219' : '%23f7f6f2';
  const fg = isDark ? '%23f4f5f7' : '%23111318';
  const ac = isDark ? '%2338bdf8' : '%230369a1';
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Crect width='256' height='256' rx='56' fill='${bg}'/%3E%3Cg transform='translate(-4,0)'%3E%3Crect x='65' y='111' width='60' height='78' rx='30' fill='none' stroke='${fg}' stroke-width='24'/%3E%3Crect x='112' y='48' width='26' height='154' rx='5' fill='${fg}'/%3E%3Cpath d='M176 99L198 99Q204 99 201 104L173 150L202 197Q205 202 199 202L177 202Q173 202 171 198L147 154Q145 150 147 146L171 103Q173 99 176 99Z' fill='${ac}'/%3E%3C/g%3E%3C/svg%3E`;
};

const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('dk-site-theme', theme);
  const isDark = theme === 'dark';
  themeBtn.setAttribute('aria-checked', String(isDark));
  themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  if (siteFavicon) siteFavicon.href = faviconDataUri(isDark);
  window.dispatchEvent(new CustomEvent('dk-theme-change'));
};

applyTheme(localStorage.getItem('dk-site-theme') || 'light');
themeBtn.addEventListener('click', () => {
  applyTheme(getTheme() === 'light' ? 'dark' : 'light');
});

// Hidden shortcut to personal logo vault: 5 rapid clicks on the topbar dk mark
const brandMark = document.getElementById('brandMark');
if (brandMark) {
  let markClicks = 0;
  let markTimer = null;
  brandMark.addEventListener('click', (e) => {
    markClicks++;
    clearTimeout(markTimer);
    if (markClicks >= 5) {
      e.preventDefault();
      markClicks = 0;
      window.location.href = './logos.html';
      return;
    }
    markTimer = setTimeout(() => { markClicks = 0; }, 1800);
  });
}

// Topbar scroll state
const topbar = document.getElementById('topbar');
window.addEventListener('scroll', () => {
  topbar.classList.toggle('scrolled', window.scrollY > 32);
}, { passive: true });

// Live Sydney time
const clockEl = document.getElementById('sydClock');
const tickClock = () => {
  try {
    const s = new Intl.DateTimeFormat('en-AU', {
      timeZone: 'Australia/Sydney',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(new Date());
    clockEl.textContent = `SYD ${s}`;
  } catch {
    clockEl.textContent = 'SYD';
  }
};
tickClock();
setInterval(tickClock, 30000);

// Optional copy email button (if present)
const copyBtn = document.getElementById('copyEmail');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('dylank09@gmail.com');
    } catch {}
    copyBtn.textContent = 'Copied email';
    setTimeout(() => {
      copyBtn.textContent = 'dylank09@gmail.com';
    }, 1800);
  });
}

// =========================================================================
// Strictly factual Telemetry Strip (all figures from CV / Dylan directly)
// =========================================================================
const telemetryData = [
  {
    text: 'Three and a half years on AWS CloudWatch Tier-0 metric datastore services handling 70M+ TPS.',
    tag: 'AWS CloudWatch'
  },
  {
    text: '1.3 quadrillion datapoints ingested, aggregated, and served per day across CloudWatch metric datastores.',
    tag: 'AWS CloudWatch'
  },
  {
    text: 'Designed and delivered Encryption in Transit for a stateful microservice aggregating >100PB of data per day. Design passed security review.',
    tag: 'AWS · Security'
  },
  {
    text: 'Rebuilt the host-replacement system for a stateful fleet of 35k+ hosts, cutting high-severity tickets by 60%.',
    tag: 'AWS · Reliability'
  },
  {
    text: 'Cut average CPU usage by 30% on a core CloudWatch service through low-level thread-contention analysis, saving over $2M a year in fleet costs.',
    tag: 'AWS · Performance'
  },
  {
    text: 'Took Australian BECS Direct Debit from design doc to live pilot in ~7 months, half the delivery time of the comparable PayTo build.',
    tag: 'Adyen · Payments'
  }
];

const cells = document.querySelectorAll('.metric-cell');
const setMetric = (i) => {
  cells.forEach((c) => c.classList.remove('active'));
  cells[i].classList.add('active');
  document.getElementById('readoutText').textContent = telemetryData[i].text;
  document.getElementById('readoutTag').textContent = telemetryData[i].tag;
};
cells.forEach((c) => {
  c.addEventListener('mouseenter', () => setMetric(+c.dataset.idx));
  c.addEventListener('click', () => setMetric(+c.dataset.idx));
});
setMetric(0);

// =========================================================================
// Factual Large-Scale Systems Inspector (zero invented charts/bars)
// =========================================================================
const scaleConfigs = {
  becs: {
    label: 'Adyen · Australia payment methods & EU/APAC standards',
    badge: '~7 mo to live pilot',
    company: 'Adyen · Technical Lead',
    title: 'Led BECS Direct Debit & influenced commercial payment flows',
    desc: 'As technical lead for Australian BECS Direct Debit, I worked across engineering, regulation, product, and commercial: bringing regulatory constraints into product discussions early and digging into how merchant billing engines work with commercial teams to make pragmatic calls on payment flows. Earlier I took over PayTo to finish the 10-merchant pilot and ready it for GA, and defined Adyen\'s shopper validation standard across Europe and APAC by challenging where validation should live in the customer experience and what value it actually added.',
    chips: ['BECS Direct Debit', 'PayTo GA', 'Product & commercial', 'Shopper validation'],
    rows: [
      { k: 'Commercial & product', v: 'Brought regulatory constraints into Product early and worked with commercial teams on merchant billing engines to shape AU payment flows' },
      { k: 'UX & value call', v: 'Questioned flow placement and customer-experience value before defining Adyen\'s shopper validation standard across Europe and APAC' },
      { k: 'Delivery outcome', v: 'BECS from design doc to live pilot in ~7 months (half the PayTo build); took over PayTo to finish the 10-merchant pilot and ready it for GA' },
      { k: 'Compliance trade-off', v: 'Designed forward-compatible Direct Debit Request (DDR) archiving for 7+ year retention so future schema changes stay isolated' }
    ]
  },
  cpu: {
    label: 'AWS CloudWatch · Hot-tier datastore',
    badge: '-30% CPU · >$2M/yr',
    company: 'AWS CloudWatch · SDE1',
    title: 'Cut average CPU usage 30% on a core metric service',
    desc: 'I worked on a zero-dependency service holding hot metric data in memory at sub-5ms p99 get latency. Rather than throwing hardware at growth or layering extra caches that would add latency jitter, I dug into low-level JVM thread contention and cut average CPU usage by 30%, saving over $2M a year in fleet spend.',
    chips: ['Java / JVM', 'Concurrency', 'Sub-5ms p99', 'Zero-dependency'],
    rows: [
      { k: 'Constraint', v: 'Zero-dependency in-memory hot metric datastore holding sub-5ms p99 get latency' },
      { k: 'Technical trade-off', v: 'Eliminated low-level thread contention in place instead of scaling fleet hardware or introducing extra cache hops that risk tail latency' },
      { k: 'Measured result', v: '30% lower average CPU usage, saving over $2M/yr in fleet costs' }
    ]
  },
  fleet: {
    label: 'AWS CloudWatch · Stateful fleet',
    badge: '-60% high-sev tickets',
    company: 'AWS CloudWatch · SDE2',
    title: 'Rebuilt host replacement across 35k+ stateful hosts',
    desc: 'Replacing hosts in a huge stateful telemetry fleet was generating recurring high-severity operational load. Instead of continuing to patch fragile runbooks, I rebuilt the host-replacement system cleanly across 35k+ hosts, cutting high-severity tickets by 60%.',
    chips: ['35k+ hosts', 'Stateful systems', 'Fault tolerance', 'Oncall reduction'],
    rows: [
      { k: 'Scale', v: '35k+ stateful hosts serving Tier-0 telemetry traffic' },
      { k: 'Engineering call', v: 'Rebuilt the host-replacement workflow from first principles rather than layering more reactive runbook patches' },
      { k: 'Measured result', v: '60% reduction in high-severity operational tickets' },
      { k: 'Incident prevention', v: 'Drove root-cause analysis after a network event duplicated 20% of a region\'s metric data; prevention design approved by Senior & Principal Engineers' }
    ]
  },
  eit: {
    label: 'AWS CloudWatch · Security engineering',
    badge: '>100PB/day Encryption',
    company: 'AWS CloudWatch · SDE2',
    title: 'Encryption in Transit across >100PB/day & zero-impact migrations',
    desc: 'Designed and delivered Encryption in Transit (EiT) for a stateful microservice aggregating over 100PB of data per day, passing AWS security review. Also led a zero-impact credentials delivery migration across seven microservices on deadline and automated detection of authn, authz, and EiT gaps.',
    chips: ['>100PB/day', 'Encryption in Transit', '7 microservices', 'Automated detection'],
    rows: [
      { k: 'Scale & bar', v: 'Stateful microservice aggregating >100PB/day; Encryption in Transit design passed AWS security review' },
      { k: 'Migration trade-off', v: 'Sequenced credentials delivery migration across 7 microservices on deadline with zero service impact instead of taking maintenance downtime' },
      { k: 'Long-term leverage', v: 'Built automated detection of authn, authz, and Encryption in Transit vulnerabilities so regressions surface continuously' }
    ]
  },
  leadership: {
    label: 'AWS CloudWatch · Team & process leverage',
    badge: '3 mentees · 18 mo Scrum',
    company: 'AWS CloudWatch · SDE1 / SDE2',
    title: 'Mentoring, design-doc gatekeeping, and leaner Agile processes',
    desc: 'Alongside core systems delivery at AWS, I mentored three engineers, acted as the team\'s doc gatekeeper to challenge trade-offs and uplevel technical design docs before wider review, and served as Scrum Master for 18 months. By tightening ceremonies, moving routine status updates async, and iteratively refining how the team worked, I cut Agile meeting time by 30% and later trained a teammate to take over the role.',
    chips: ['3 mentees', 'Doc gatekeeper', '18 mo Scrum Master', '-30% meeting time'],
    rows: [
      { k: 'Mentoring', v: 'Mentored 3 engineers at AWS, onboarded a mid-level engineer, and trained the next Scrum Master' },
      { k: 'Doc bar', v: 'Team design-doc gatekeeper responsible for challenging assumptions and upleveling docs before wider engineering review' },
      { k: 'Process trade-off', v: 'Replaced synchronous status ceremonies with async updates over 18 months as Scrum Master, cutting Agile meeting time 30% without losing visibility' }
    ]
  }
};

const renderScale = (key) => {
  const cfg = scaleConfigs[key];
  document.getElementById('specLabel').textContent = cfg.label;
  document.getElementById('specBadge').textContent = cfg.badge;
  document.getElementById('scaleCompany').textContent = cfg.company;
  document.getElementById('scaleTitle').textContent = cfg.title;
  document.getElementById('scaleDesc').textContent = cfg.desc;
  document.getElementById('scaleChips').innerHTML = cfg.chips
    .map((c) => `<span class="chip">${c}</span>`)
    .join('');
  document.getElementById('specRows').innerHTML = cfg.rows
    .map(
      (r) => `
      <div class="spec-row">
        <div class="spec-key">${r.k}</div>
        <div class="spec-val">${r.v}</div>
      </div>`
    )
    .join('');
};

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderScale(btn.dataset.scale);
  });
});
renderScale('becs');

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
  const bestEl = document.getElementById('hbBest');
  const statusEl = document.getElementById('hbStatus');
  const soundBtn = document.getElementById('hbSound');
  const modePracticeBtn = document.getElementById('hbModePractice');
  const modeMatchBtn = document.getElementById('hbModeMatch');
  const modeTargetsBtn = document.getElementById('hbModeTargets');
  const targetHud = document.getElementById('hbTargetHud');
  const timeEl = document.getElementById('hbTime');
  const pointsEl = document.getElementById('hbPoints');
  const recordEl = document.getElementById('hbRecord');
  const startBtn = document.getElementById('hbStartBtn');
  const replayBtn = document.getElementById('hbPlayAgain');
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
      unlock: 'Led BECS Direct Debit AU from design doc to live pilot in ~7 months.'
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
      unlock: 'Shipped a minimalist Android phone app (~2,000 Play Store installs, 4.6/5).'
    },
    {
      id: 'first_point',
      name: 'First point',
      hint: 'Win a rally point in vs. AI match mode',
      unlock: 'Took over PayTo, finished the 10-merchant pilot, readied it for GA, and defined EU/APAC validation.'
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

  function playHit(type) {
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
        osc.frequency.setValueAtTime(f, now + idx * 0.06);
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
  const [camX, camY, camZ, fov] = view === 'gallery' ? [0, 0.93, -0.63, 0.86]
    : view === 'corner' ? [0.72, 0.27, -0.8, 0.93]
    : [0, 0.45, -0.82, 1.12];
  const gloveZ = 0.14;
  let shakeX = 0;
  let shakeY = 0;
  let shakeAmp = 0;

  function proj(x, y, z) {
    // Shift the lens so the glove plane stays centred from every camera.
    const focal = fov * Math.min(cW * 0.62, cH * 0.96);
    const scale = focal / Math.max(0.08, z - camZ);
    const shift = focal / (gloveZ - camZ) - scale;
    return {
      sx: cW * 0.5 + x * scale + camX * shift + shakeX,
      sy: cH * 0.54 - (y - 0.45) * scale - (camY - 0.45) * shift + shakeY,
      scale
    };
  }

  // Practice, first-to-five match, or timed target shooting.
  let mode = 'practice';
  let matchResultTimer;
  let record = Number(localStorage.getItem('dk-handball-targets')) || 0;
  let target, shot, deadline, points, hits, attempts;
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

  let wallRipple = null;
  let activeToast = null;
  let callout = null; // { text, color, x, y, timer }
  const scuffs = [];
  const floorRings = [];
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
    if (scoreEl) scoreEl.textContent = `YOU ${playerScore} - ${aiScore} AI`;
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
        drillStepEl.textContent = `DRILL ${stepNum}/${DRILLS.length}`;
        drillTextEl.textContent = active.prompt;
      }
    }
  }

  function maybeShowWarmupComplete() {
    if (mode !== 'practice' || challengePromptShown) return;
    const ready = completedDrills.size >= DRILLS.length || (drillsSkipped && unlocked.size >= 3);
    if (!ready) return;
    challengePromptShown = true;
    setTimeout(() => {
      if (mode === 'practice' && challengeModal && winOverlay.hidden) {
        ball.active = false;
        challengeModal.hidden = false;
        renderDrills();
      }
    }, 950);
  }

  function completeDrill(id) {
    if (completedDrills.has(id)) return;
    completedDrills.add(id);
    if (focusedDrillId === id) focusedDrillId = null;
    renderDrills();
    maybeShowWarmupComplete();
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
    } else {
      maybeShowWarmupComplete();
    }
  }

  function setCallout(text, color, x = 0, y = 0.5) {
    callout = { text, color, x, y, timer: 1.35 };
  }

  function resetTargets() {
    target = { x: -0.38, y: 0.5, vx: 0.24 };
    points = hits = attempts = 0;
    shot = null;
    timeEl.textContent = '30s';
    timeEl.classList.remove('urgent');
    pointsEl.textContent = '0 pts';
    recordEl.textContent = `Best ${record}`;
    statusEl.textContent = 'Hit +1 · Bullseye +3';
    hand.targetY = 0.1;
  }

  function shootTarget(e) {
    const now = performance.now();
    if (shot || now >= deadline) return;
    const box = hbCanvas.getBoundingClientRect();
    const origin = proj(0, 0, 1);
    shot = {
      start: now, from: hand.x,
      x: (e.clientX - box.left - origin.sx) / origin.scale,
      y: (origin.sy - e.clientY + box.top) / origin.scale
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
    }
    // Let a final shot launched before the buzzer land.
    if (!seconds && !shot) {
      running = false;
      const newBest = points > record;
      if (newBest) {
        record = points;
        localStorage.setItem('dk-handball-targets', String(record));
        recordEl.textContent = `Best ${record}`;
        playHit('win');
      }
      winKickerEl.textContent = newBest ? 'New personal best' : 'Time’s up';
      winKickerEl.style.color = 'var(--accent)';
      winTitleEl.textContent = pointsEl.textContent;
      winStatsEl.textContent = `${hits} of ${attempts} shots on target · Best ${record}`;
      winOverlay.hidden = false;
      return;
    }
    target.x += target.vx * dt;
    if (Math.abs(target.x) >= 0.73) target.vx = -Math.sign(target.x) * Math.abs(target.vx);
    if (!shot) return;
    const t = Math.min(1, Math.max(0, (ts - shot.start) / 250));
    ball.x = shot.from + (shot.x - shot.from) * t;
    ball.y = 0.1 + (shot.y - 0.1) * t + 0.18 * t * (1 - t);
    ball.z = 0.16 + 0.84 * t;
    trail.push({ x: ball.x, y: ball.y, z: ball.z, style: 'power' });
    if (t < 1) return;
    shot = null;
    ball.active = false;
    wallRipple = { x: ball.x, y: ball.y, r: 0, alpha: 1 };
    const distance = Math.hypot(ball.x - target.x, ball.y - target.y);
    const radius = targetRadius();
    if (distance > radius) {
      playHit('wall');
      setCallout('MISS', getTheme() === 'dark' ? '#ff968d' : '#b42318', 0, 0.95);
      return;
    }
    const bull = distance <= radius * 0.45;
    points += bull ? 3 : 1;
    hits++;
    pointsEl.textContent = `${points} ${points === 1 ? 'pt' : 'pts'}`;
    playHit(bull ? 'unlock' : 'point');
    spawnSparks(ball.x, ball.y, 1, bull ? '#ffbc18' : '#10b981', bull ? 22 : 12);
    setCallout(bull ? 'BULLSEYE +3' : 'HIT +1', getTheme() === 'dark' ? '#69f5bf' : '#046448', 0, 0.93);
    const side = target.x < 0 ? 1 : -1;
    target.x = side * (0.25 + Math.random() * 0.4);
    target.y = 0.23 + Math.random() * 0.45;
    target.vx = -side * Math.min(0.55, 0.24 + hits * 0.014);
  }

  function setMode(nextMode, autoServe = false) {
    clearTimeout(matchResultTimer);
    mode = nextMode;
    const targets = mode === 'targets';
    stage.closest('#play').classList.toggle('targets', targets);
    modeTargetsBtn.classList.toggle('active', targets);
    modeTargetsBtn.setAttribute('aria-selected', String(targets));
    targetHud.hidden = !targets;
    startBtn.textContent = targets ? 'Start 30s' : 'Serve ball';
    replayBtn.textContent = targets ? 'Play again' : 'Rematch';
    activeToast = callout = wallRipple = null;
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
    if (targets) {
      startCopyEl.textContent = 'Tap just ahead of the moving target. Aim for gold!';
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
    deadline = performance.now() + 30000;
  }

  function resizeAlley() {
    const rect = stage.getBoundingClientRect();
    cW = rect.width;
    cH = rect.height;
    cDpr = Math.min(window.devicePixelRatio || 1, 2);
    hbCanvas.width = Math.floor(cW * cDpr);
    hbCanvas.height = Math.floor(cH * cDpr);
    hctx.setTransform(cDpr, 0, 0, cDpr, 0, 0);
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
    setCallout('AI SERVE', '#e11d48', targetWallX * 0.4, 0.64);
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
      setCallout(`POINT YOU · ${reason}`, '#047857', 0, 0.58);
      statusEl.textContent = `Point to you (${reason}) · click court to serve`;
    } else {
      aiScore++;
      playHit('fault');
      setCallout(`POINT AI · ${reason}`, '#dc2626', 0, 0.58);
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
    hand.targetY = mode === 'targets' ? 0.1 : Math.max(0.08, Math.min(0.9, (origin.sy - my) / origin.scale));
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
    shakeAmp = Math.max(shakeAmp, isPower ? (sweetSpot ? 4.4 : 3.2) : 1.5);
    const sparkCol = isLob ? '#d97706' : sweetSpot ? '#047857' : '#0284c7';
    spawnSparks(ball.x, ball.y, ball.z, sparkCol, isPower ? 12 : 6);
    playHit(isPower ? 'power' : 'glove');

    if (isLob) {
      setCallout('ROOF LOB', '#d97706', hand.x * 0.45, 0.74);
      statusEl.textContent = `Roof lob · rally ${rally}`;
    } else if (isPower && sweetSpot) {
      setCallout(isFly ? 'FLY DRIVE!' : 'SWEET SPOT!', '#047857', hand.x * 0.45, 0.68);
      statusEl.textContent = `Sweet-spot drive · rally ${rally}`;
    } else if (isPower) {
      setCallout(isFly ? 'FLY STRIKE!' : 'POWER STRIKE', '#0369a1', hand.x * 0.45, 0.7);
      statusEl.textContent = `Power strike · rally ${rally}`;
    } else if (isFly) {
      setCallout('FLY SHOT', '#0369a1', hand.x * 0.45, 0.68);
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
        shotTag = 'AI ROOF SHOT';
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
    if (shotTag) setCallout(shotTag, '#e11d48', targetX * 0.45, 0.66);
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
  document.getElementById('hbBackPractice').addEventListener('click', () => setMode('practice', false));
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
    const dt = Math.min(0.032, (ts - lastTs) / 1000);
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

    if (shakeAmp > 0.1) {
      shakeX = (Math.random() - 0.5) * shakeAmp * 2;
      shakeY = (Math.random() - 0.5) * shakeAmp * 2;
      shakeAmp *= 0.84;
    } else {
      shakeX = 0;
      shakeY = 0;
      shakeAmp = 0;
    }

    if (wallRipple) {
      wallRipple.r += dt * 1.45;
      wallRipple.alpha -= dt * 1.9;
      if (wallRipple.alpha <= 0) wallRipple = null;
    }

    for (let i = floorRings.length - 1; i >= 0; i--) {
      floorRings[i].r += dt * 0.55;
      floorRings[i].alpha -= dt * 1.6;
      if (floorRings[i].alpha <= 0) floorRings.splice(i, 1);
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
        ball.vx = Math.abs(ball.vx) * 0.88;
        if (ball.phase === 'to_front' && lastHitter === 'player') shotHitSideWall = true;
        playHit('sidewall');
      } else if (ball.x > 0.95) {
        ball.x = 0.95;
        ball.vx = -Math.abs(ball.vx) * 0.88;
        if (ball.phase === 'to_front' && lastHitter === 'player') shotHitSideWall = true;
        playHit('sidewall');
      }

      // Ceiling (real GAA Roof Shot!)
      if (ball.y > 0.96) {
        ball.y = 0.96;
        ball.vy = -Math.abs(ball.vy) * 0.78;
        if (ball.phase === 'to_front' && lastHitter === 'player') shotHitCeiling = true;
        playHit('sidewall');
      }

      // Floor bounce (skip fault if heading to front wall, two-bounce check if returning)
      if (ball.y < 0.04) {
        ball.y = 0.04;
        ball.squash = 0.55;
        floorRings.push({ x: ball.x, z: ball.z, r: 0.03, alpha: 0.7 });
        playHit('floor');

        if (ball.phase === 'to_front') {
          ball.vy = Math.abs(ball.vy) * 0.55;
          if (mode === 'match') {
            awardPoint(lastHitter === 'player' ? 'ai' : 'player', lastHitter === 'player' ? 'Skip fault' : 'AI skipped');
          } else {
            ball.active = false;
            playHit('fault');
            setCallout('SKIP FAULT', '#dc2626', ball.x * 0.5, 0.24);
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
                setCallout('ROLLOUT KILL!', '#047857', ball.x * 0.5, 0.26);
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
          shakeAmp = Math.max(shakeAmp, isKill ? 5.2 : 3.0);

          // Leave a subtle authentic rubber scuff mark on the clean white front wall
          scuffs.push({ x: ball.x, y: ball.y, alpha: 0.36 });
          if (scuffs.length > 26) scuffs.shift();

          wallRipple = { x: ball.x, y: ball.y, r: 0.04, alpha: 0.9 };

          if (lastHitter === 'player') {
            if (isKill) {
              killShots++;
              playHit('kill');
              setCallout(isRollout ? 'ROLLOUT KILL!' : 'LOW KILL!', '#047857', ball.x * 0.5, 0.22);
              unlockAchievement('low_kill');
            } else {
              playHit('wall');
            }
            if (isCorner) {
              setCallout('CORNER NICK!', '#0369a1', ball.x * 0.65, ball.y);
              unlockAchievement('corner_nick');
            }
            if (shotHitSideWall) {
              setCallout('OFF THE WALL!', '#0369a1', ball.x * 0.5, ball.y);
              unlockAchievement('side_bank');
            }
            if (shotHitCeiling) {
              setCallout('ROOF SHOT!', '#d97706', ball.x * 0.5, 0.78);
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
          setCallout('BACK WALL!', '#0369a1', ball.x * 0.5, 0.52);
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

    drawCourt();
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
    const bx = ball.active ? ball.x : 0;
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
    const br = Math.max(5.5, 0.048 * bp.scale);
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

  function targetRadius() {
    return Math.max(0.145, 23 / proj(0, 0, 1).scale);
  }

  function drawTarget() {
    const p = proj(target.x, target.y, 1);
    const r = targetRadius() * p.scale;
    hctx.save();
    hctx.shadowColor = '#1263ce88';
    hctx.shadowBlur = 15;
    for (const [size, color] of [[1, '#fff'], [0.92, '#164595'], [0.68, '#3679db'], [0.49, '#fff'], [0.45, '#ffc432']]) {
      hctx.fillStyle = color;
      hctx.beginPath();
      hctx.arc(p.sx, p.sy, r * size, 0, Math.PI * 2);
      hctx.fill();
      hctx.shadowBlur = 0;
    }
    hctx.restore();
  }

  function drawCourt() {
    const dark = getTheme() === 'dark';
    hctx.clearRect(0, 0, cW, cH);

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
        quad(proj(x, y, 0), proj(x, y, 1), proj(x, y + height, 1), proj(x, y + height, 0), color);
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

    // Floor bounce ripples
    for (const fr of floorRings) {
      const fp = proj(fr.x, 0.002, fr.z);
      hctx.strokeStyle = `rgba(3,105,161,${fr.alpha.toFixed(2)})`;
      hctx.lineWidth = 1.5;
      hctx.beginPath();
      hctx.ellipse(fp.sx, fp.sy, fr.r * fp.scale, fr.r * fp.scale * 0.34, 0, 0, Math.PI * 2);
      hctx.stroke();
    }

    // Clean authentic white 40x20 front wall (subtle architectural joints + low kill-zone guide + rubber scuffs)
    const activeDrill = running ? getActiveDrill() : null;
    const drillPulse = activeDrill ? (0.5 + 0.5 * Math.sin(performance.now() * 0.0055)) : 0;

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
        const rLbl = proj(0, 0.996, 0.72);
        hctx.font = '700 9.5px "SF Mono", ui-monospace, Menlo, monospace';
        hctx.textAlign = 'center';
        hctx.textBaseline = 'middle';
        hctx.fillStyle = dark ? 'rgba(251,191,36,0.75)' : 'rgba(180,83,9,0.72)';
        hctx.fillText('AIM CEILING · FLICK ↑', rLbl.sx, rLbl.sy);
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

    const kLbl = proj(0, 0.09, 1);
    hctx.font = '600 9.5px "SF Mono", ui-monospace, Menlo, monospace';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.fillStyle = (activeDrill && activeDrill.id === 'low_kill')
      ? (dark ? 'rgba(52,211,153,0.88)' : 'rgba(4,120,87,0.82)')
      : (dark ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.25)');
    hctx.fillText('LOW KILL ZONE', kLbl.sx, kLbl.sy);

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

    if (mode === 'targets') drawTarget();

    // Impact ripple on front wall
    if (wallRipple) {
      const rp = proj(wallRipple.x, wallRipple.y, 1);
      hctx.strokeStyle = dark
        ? `rgba(56,189,248,${wallRipple.alpha.toFixed(2)})`
        : `rgba(3,105,161,${wallRipple.alpha.toFixed(2)})`;
      hctx.lineWidth = 2;
      hctx.beginPath();
      hctx.arc(rp.sx, rp.sy, wallRipple.r * rp.scale * 0.52, 0, Math.PI * 2);
      hctx.stroke();
    }

    // Real-time shot callout ("LOW KILL!", "CORNER NICK!", "OFF THE WALL!", "ROOF SHOT!", "BACK WALL!")
    if (callout) {
      const cp = proj(callout.x, callout.y, 0.99);
      hctx.save();
      hctx.globalAlpha = Math.min(1, callout.timer * 1.4);
      hctx.font = '700 14px "SF Mono", ui-monospace, Menlo, monospace';
      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';
      hctx.fillStyle = callout.color;
      hctx.fillText(callout.text, cp.sx, cp.sy - (1.35 - callout.timer) * 18);
      hctx.restore();
    }

    // Incoming trajectory cues: floor bounce marker + converging click-timing reticle (on player's turn)
    const playerTurn = mode === 'practice' || turn === 'player';
    const traj = (ball.active && ball.phase === 'returning' && playerTurn) ? predictTrajectory(0.16) : null;
    if (traj) {
      if (traj.firstBounce && ball.bounces === 0) {
        const fb = proj(traj.firstBounce.x, 0.003, traj.firstBounce.z);
        const br = Math.max(5, 0.055 * fb.scale);
        hctx.save();
        hctx.strokeStyle = dark ? 'rgba(56,189,248,0.42)' : 'rgba(3,105,161,0.38)';
        hctx.lineWidth = 1.4;
        hctx.setLineDash([3, 3]);
        hctx.beginPath();
        hctx.ellipse(fb.sx, fb.sy, br * 1.3, br * 0.44, 0, 0, Math.PI * 2);
        hctx.stroke();
        hctx.setLineDash([]);
        hctx.restore();
      }

      if (traj.playerPt) {
        const pt = traj.playerPt;
        const pp = proj(pt.x, pt.y, pt.z);
        const closeness = Math.max(0, Math.min(1, 1 - pt.t / 0.85));
        const inWindow = ball.z <= 0.34 && (ball.vz < 0 || ball.hitBackWall);
        const outerR = 13 + (1 - closeness) * 28;
        const innerR = 13;

        hctx.save();
        // Inner strike target circle
        hctx.strokeStyle = inWindow
          ? (dark ? 'rgba(52,211,153,0.9)' : 'rgba(4,120,87,0.88)')
          : (dark ? `rgba(56,189,248,${(0.24 + closeness * 0.5).toFixed(2)})` : `rgba(3,105,161,${(0.22 + closeness * 0.5).toFixed(2)})`);
        hctx.lineWidth = inWindow ? 2 : 1.3;
        hctx.setLineDash(inWindow ? [] : [4, 4]);
        hctx.beginPath();
        hctx.arc(pp.sx, pp.sy, innerR, 0, Math.PI * 2);
        hctx.stroke();
        hctx.setLineDash([]);

        // Outer converging timing ring
        if (closeness > 0.05) {
          hctx.strokeStyle = inWindow
            ? (dark ? 'rgba(52,211,153,0.5)' : 'rgba(4,120,87,0.42)')
            : (dark ? `rgba(56,189,248,${(0.16 + closeness * 0.35).toFixed(2)})` : `rgba(3,105,161,${(0.15 + closeness * 0.35).toFixed(2)})`);
          hctx.lineWidth = 1.25;
          hctx.beginPath();
          hctx.arc(pp.sx, pp.sy, outerR, 0, Math.PI * 2);
          hctx.stroke();
        }

        if (pt.offBackWall) {
          hctx.font = '700 9.5px "SF Mono", ui-monospace, Menlo, monospace';
          hctx.textAlign = 'center';
          hctx.fillStyle = dark ? '#38bdf8' : '#0369a1';
          hctx.fillText('OFF BACK WALL', pp.sx, pp.sy - innerR - 8);
        } else if (activeDrill) {
          hctx.font = '700 9.5px "SF Mono", ui-monospace, Menlo, monospace';
          hctx.textAlign = 'center';
          if (activeDrill.id === 'return') {
            hctx.fillStyle = dark ? '#38bdf8' : '#0369a1';
            hctx.fillText('MOVE HERE', pp.sx, pp.sy + innerR + 12);
          } else if (activeDrill.id === 'low_kill' && inWindow) {
            hctx.fillStyle = dark ? '#34d399' : '#047857';
            hctx.fillText('CLICK NOW!', pp.sx, pp.sy + innerR + 12);
          } else if (activeDrill.id === 'side_bank' && closeness > 0.35) {
            hctx.fillStyle = dark ? '#38bdf8' : '#0369a1';
            hctx.fillText('SWIPE ← →', pp.sx, pp.sy + innerR + 12);
          } else if (activeDrill.id === 'roof_shot' && closeness > 0.35) {
            hctx.fillStyle = dark ? '#fbbf24' : '#b45309';
            hctx.fillText('FLICK ↑', pp.sx, pp.sy + innerR + 12);
          }
        } else if (inWindow && passiveReturns >= 2 && !unlocked.has('power_drive')) {
          hctx.font = '700 9.5px "SF Mono", ui-monospace, Menlo, monospace';
          hctx.textAlign = 'center';
          hctx.fillStyle = dark ? '#34d399' : '#047857';
          hctx.fillText('CLICK TO KILL', pp.sx, pp.sy + innerR + 12);
        }
        hctx.restore();
      }
    }

    // Sparks
    for (const sp of sparks) {
      const spp = proj(sp.x, sp.y, sp.z);
      hctx.fillStyle = sp.color;
      hctx.globalAlpha = Math.max(0, sp.alpha);
      hctx.beginPath();
      hctx.arc(spp.sx, spp.sy, 2.4, 0, Math.PI * 2);
      hctx.fill();
      hctx.globalAlpha = 1;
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

    // In-court floating unlock banner (cleanly inside the alley, zero external cards)
    if (activeToast) {
      const alpha = Math.min(1, activeToast.timer * 1.6);
      hctx.save();
      hctx.globalAlpha = alpha;
      const msg = `${activeToast.title} · ${activeToast.text}`;
      hctx.font = '500 12px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      const tw = Math.min(cW - 48, hctx.measureText(msg).width + 32);
      const tx = (cW - tw) * 0.5;
      const ty = (drillBarEl && !drillBarEl.hidden) ? 54 : 16;
      hctx.fillStyle = dark ? 'rgba(15,17,23,0.9)' : 'rgba(255,255,255,0.94)';
      hctx.strokeStyle = dark ? 'rgba(52,211,153,0.45)' : 'rgba(4,120,87,0.35)';
      hctx.lineWidth = 1.2;
      hctx.beginPath();
      hctx.roundRect(tx, ty, tw, 34, 999);
      hctx.fill();
      hctx.stroke();
      hctx.fillStyle = dark ? '#f8fafc' : '#111827';
      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';
      hctx.fillText(msg, cW * 0.5, ty + 17, tw - 24);
      hctx.restore();
    }
  }

  renderAchievements();
  renderDrills();
  updateHud();
  resizeAlley();
  window.addEventListener('resize', resizeAlley);
  let gameFrame;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      lastTs = performance.now();
      gameFrame = requestAnimationFrame(step);
    } else {
      cancelAnimationFrame(gameFrame);
    }
  }).observe(stage);
})();

// =========================================================================
// Career timeline accordion
// =========================================================================
document.querySelectorAll('.tl-trigger').forEach((btn) => {
  btn.addEventListener('click', () => {
    btn.closest('.tl-item').classList.toggle('open');
  });
});

// =========================================================================
// Scroll-Driven Storytelling Map (Real Natural Earth Coastlines + Flight)
// =========================================================================
(() => {
  const mapCanvas = document.getElementById('storyMapCanvas');
  if (!mapCanvas) return;
  const mctx = mapCanvas.getContext('2d');
  const stage = mapCanvas.parentElement;
  const cards = [...document.querySelectorAll('#scrollyChapters .story-card')];
  const jumpBtns = [...document.querySelectorAll('.map-jump')];
  const hudPlace = document.getElementById('mapHudPlace');
  const hudCoords = document.getElementById('mapHudCoords');
  const STOPS = [
    { name: 'Ballydesmond', full: 'Ballydesmond, Co. Cork', coords: '52.1778° N, 9.2422° W', lon: -9.2422, lat: 52.1778, span: 3.4 },
    { name: 'Cork City', full: 'Cork City, Ireland', coords: '51.8985° N, 8.4756° W', lon: -8.4756, lat: 51.8985, span: 3.8 },
    { name: 'UL (Limerick)', full: 'University of Limerick', coords: '52.6738° N, 8.5719° W', lon: -8.5719, lat: 52.6738, span: 4.4 },
    { name: 'Dublin', full: 'Dublin, Ireland', coords: '53.3498° N, 6.2603° W', lon: -6.2603, lat: 53.3498, span: 5.8 },
    { name: 'Sydney', full: 'Sydney, Australia', coords: '33.8688° S, 151.2093° E', lon: 151.2093, lat: -33.8688, span: 26.0 }
  ];

  // Mercator projection helpers (lon in deg -> x in deg, lat in deg -> Mercator y in deg)
  const DEG = Math.PI / 180;
  function mercY(lat) {
    const clamped = Math.max(-75, Math.min(75, lat));
    return (Math.log(Math.tan(Math.PI / 4 + (clamped * DEG) / 2)) / DEG);
  }

  // Pre-project Natural Earth coastline polygons into Mercator space once for 60fps pan/zoom
  const countries = (window.WORLD_MAP_DATA || []).map((c) => ({
    name: c.n,
    highlight: c.h === 1,
    rings: c.r.map((ring) => ring.map(([lon, lat]) => [lon, mercY(lat)]))
  }));

  const stopPts = STOPS.map((s) => ({ ...s, x: s.lon, y: mercY(s.lat) }));

  // Build smooth curved Dublin -> Sydney flight spline (arcs north over Europe, Middle East, India, SE Asia, Australia)
  const DUB = { x: stopPts[3].x, y: stopPts[3].y };
  const CTRL = { x: 80.0, y: mercY(38.0) };
  const SYD = { x: stopPts[4].x, y: stopPts[4].y };

  function flightPoint(t) {
    const u = 1 - t;
    const x = u * u * DUB.x + 2 * u * t * CTRL.x + t * t * SYD.x;
    const y = u * u * DUB.y + 2 * u * t * CTRL.y + t * t * SYD.y;
    // Derivative for accurate airplane heading rotation
    const dx = 2 * u * (CTRL.x - DUB.x) + 2 * t * (SYD.x - CTRL.x);
    const dy = 2 * u * (CTRL.y - DUB.y) + 2 * t * (SYD.y - CTRL.y);
    return { x, y, dx, dy };
  }

  // Pre-sample Irish road segments (Ballydesmond -> Cork -> UL -> Dublin) with slight curves
  function sampleQuad(a, b, bendX, bendY, steps = 28) {
    const cx = (a.x + b.x) * 0.5 + bendX;
    const cy = (a.y + b.y) * 0.5 + bendY;
    const arr = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      arr.push({
        x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
        y: u * u * a.y + 2 * u * t * cy + t * t * b.y
      });
    }
    return arr;
  }

  const irelandLegs = [
    sampleQuad(stopPts[0], stopPts[1], 0.08, -0.14), // Ballydesmond -> Cork
    sampleQuad(stopPts[1], stopPts[2], -0.18, 0.05), // Cork -> UL
    sampleQuad(stopPts[2], stopPts[3], 0.22, -0.18)  // UL -> Dublin
  ];

  const flightSamples = [];
  for (let i = 0; i <= 120; i++) flightSamples.push(flightPoint(i / 120));

  let mW = 0;
  let mH = 0;
  let mDpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeMap() {
    const r = stage.getBoundingClientRect();
    mW = r.width;
    mH = r.height;
    mDpr = Math.min(window.devicePixelRatio || 1, 2);
    mapCanvas.width = Math.floor(mW * mDpr);
    mapCanvas.height = Math.floor(mH * mDpr);
    mctx.setTransform(mDpr, 0, 0, mDpr, 0, 0);
  }

  // Continuous scroll progress p in [0, 5] computed directly from story card positions
  let targetP = 0;
  let smoothP = 0;

  function computeScrollProgress() {
    if (!cards.length) return 0;
    const anchorY = window.innerHeight * 0.44;
    const centers = cards.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height * 0.42;
    });
    if (anchorY <= centers[0]) return 0;
    if (anchorY >= centers[centers.length - 1]) return cards.length - 1;
    for (let i = 0; i < centers.length - 1; i++) {
      if (anchorY >= centers[i] && anchorY <= centers[i + 1]) {
        const span = Math.max(1, centers[i + 1] - centers[i]);
        return i + (anchorY - centers[i]) / span;
      }
    }
    return 0;
  }

  window.addEventListener('scroll', () => {
    targetP = computeScrollProgress();
  }, { passive: true });

  jumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = +btn.dataset.step;
      const card = cards[idx];
      if (!card) return;
      const r = card.getBoundingClientRect();
      const targetY = window.scrollY + r.top - window.innerHeight * 0.28;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    });
  });

  // Logarithmic interpolation for natural camera zoom
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }
  function logLerp(a, b, t) {
    return Math.exp(lerp(Math.log(a), Math.log(b), t));
  }

  // Camera state derived from continuous progress p in [0, 4] across the 5 real locations
  function cameraForProgress(p) {
    if (p <= 3) {
      // Smoothly pan & subtly zoom across Ireland (Ballydesmond -> Cork -> UL -> Dublin)
      const i = Math.min(2, Math.floor(p));
      const t = smoothstep(p - i);
      const a = stopPts[i];
      const b = stopPts[i + 1];
      return {
        x: lerp(a.x, b.x, t),
        y: lerp(a.y, b.y, t),
        span: logLerp(a.span, b.span, t),
        flightT: 0
      };
    }

    // p in (3, 4]: Transition between Dublin and Sydney: zoom out, fly plane across the globe, land in Sydney
    const segT = Math.max(0, Math.min(1, p - 3));
    const flightT = smoothstep(Math.max(0, Math.min(1, (segT - 0.04) / 0.90)));
    const plane = flightPoint(flightT);

    // Camera zoom arch: tight on Dublin (5.8°) -> wide continental overview (~210°) mid-flight -> zoom into Sydney (26°)
    let span;
    if (segT < 0.5) {
      span = logLerp(stopPts[3].span, 210, smoothstep(segT / 0.5));
    } else {
      span = logLerp(210, 26, smoothstep((segT - 0.5) / 0.5));
    }

    const overviewX = 72;
    const overviewY = mercY(14);
    const midWeight = Math.sin(segT * Math.PI);
    const endX = lerp(plane.x, 149.5, smoothstep((segT - 0.75) / 0.25));
    const endY = lerp(plane.y, mercY(-32.2), smoothstep((segT - 0.75) / 0.25));
    const trackX = lerp(endX, overviewX, midWeight * 0.55);
    const trackY = lerp(endY, overviewY, midWeight * 0.55);

    return { x: trackX, y: trackY, span, flightT };
  }

  function drawAirplane(sx, sy, angleRad, scale, altitude, dark) {
    mctx.save();
    // Soft ground shadow offset proportional to altitude so the plane looks genuinely airborne!
    if (altitude > 0.02) {
      mctx.save();
      mctx.translate(sx + altitude * 14, sy + altitude * 20);
      mctx.rotate(angleRad);
      mctx.scale(scale * (0.95 - altitude * 0.12), scale * (0.95 - altitude * 0.12));
      mctx.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.18)';
      drawPlanePath();
      mctx.fill();
      mctx.restore();
    }

    mctx.translate(sx, sy);
    mctx.rotate(angleRad);
    mctx.scale(scale, scale);

    mctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    mctx.strokeStyle = dark ? '#38bdf8' : '#ffffff';
    mctx.lineWidth = 1.2;
    drawPlanePath();
    mctx.fill();
    mctx.stroke();
    mctx.restore();
  }

  function drawPlanePath() {
    // Sleek airliner silhouette pointing along +X
    mctx.beginPath();
    mctx.moveTo(15, 0);          // Nose
    mctx.lineTo(5, -2.2);
    mctx.lineTo(-2, -13.5);      // Left wingtip
    mctx.lineTo(-5.5, -13.5);
    mctx.lineTo(-2.5, -2.2);
    mctx.lineTo(-10.5, -1.7);
    mctx.lineTo(-14, -6.2);      // Left tailfin
    mctx.lineTo(-16, -6.2);
    mctx.lineTo(-13.5, 0);       // Tail center
    mctx.lineTo(-16, 6.2);       // Right tailfin
    mctx.lineTo(-14, 6.2);
    mctx.lineTo(-10.5, 1.7);
    mctx.lineTo(-2.5, 2.2);
    mctx.lineTo(-5.5, 13.5);     // Right wingtip
    mctx.lineTo(-2, 13.5);
    mctx.lineTo(5, 2.2);
    mctx.closePath();
  }

  let landingPulse = 0;
  let lastActiveStep = -1;

  function renderMap() {
    targetP = computeScrollProgress();
    const diff = targetP - smoothP;
    const rate = Math.abs(diff) > 1.0 ? 0.22 : 0.12;
    smoothP += diff * rate;
    if (Math.abs(targetP - smoothP) < 0.0005) smoothP = targetP;

    const cam = cameraForProgress(smoothP);
    const pxPerDeg = mW / cam.span;
    const toScreen = (mx, my) => ({
      sx: mW * 0.5 + (mx - cam.x) * pxPerDeg,
      sy: mH * 0.5 - (my - cam.y) * pxPerDeg
    });

    const dark = getTheme() === 'dark';
    const seaBg = dark ? '#0b1019' : '#edf2f7';
    const gridStroke = dark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.055)';
    const landFill = dark ? '#161f2e' : '#ffffff';
    const landStroke = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.16)';
    const hiFill = dark ? '#1b2c40' : '#f4f7f2';
    const hiStroke = dark ? 'rgba(56,189,248,0.45)' : 'rgba(3,105,161,0.36)';
    const routeAccent = dark ? '#38bdf8' : '#0369a1';
    const emerald = dark ? '#34d399' : '#047857';

    mctx.fillStyle = seaBg;
    mctx.fillRect(0, 0, mW, mH);

    // Subtle adaptive lat/lon graticule
    const gridStep = cam.span > 50 ? 20 : (cam.span > 12 ? 5 : 1);
    const minLon = Math.floor((cam.x - cam.span * 0.6) / gridStep) * gridStep;
    const maxLon = Math.ceil((cam.x + cam.span * 0.6) / gridStep) * gridStep;
    mctx.strokeStyle = gridStroke;
    mctx.lineWidth = 1;
    for (let lon = minLon; lon <= maxLon; lon += gridStep) {
      const sx = mW * 0.5 + (lon - cam.x) * pxPerDeg;
      mctx.beginPath();
      mctx.moveTo(sx, 0);
      mctx.lineTo(sx, mH);
      mctx.stroke();
    }
    for (let lat = -60; lat <= 70; lat += gridStep) {
      const sy = mH * 0.5 - (mercY(lat) - cam.y) * pxPerDeg;
      if (sy >= -10 && sy <= mH + 10) {
        mctx.beginPath();
        mctx.moveTo(0, sy);
        mctx.lineTo(mW, sy);
        mctx.stroke();
      }
    }

    // Draw real Natural Earth country polygons
    for (const c of countries) {
      mctx.fillStyle = c.highlight ? hiFill : landFill;
      mctx.strokeStyle = c.highlight ? hiStroke : landStroke;
      mctx.lineWidth = c.highlight ? 1.25 : 0.85;
      mctx.beginPath();
      for (const ring of c.rings) {
        let started = false;
        for (let i = 0; i < ring.length; i++) {
          const sx = mW * 0.5 + (ring[i][0] - cam.x) * pxPerDeg;
          const sy = mH * 0.5 - (ring[i][1] - cam.y) * pxPerDeg;
          if (!started) {
            mctx.moveTo(sx, sy);
            started = true;
          } else {
            mctx.lineTo(sx, sy);
          }
        }
        mctx.closePath();
      }
      mctx.fill();
      mctx.stroke();
    }

    // Draw Ireland road legs (progressive drawing as you scroll 0 -> 3)
    irelandLegs.forEach((pts, legIdx) => {
      const legProgress = Math.max(0, Math.min(1, smoothP - legIdx));
      // Faint guide path when zoomed on Ireland
      if (cam.span < 30) {
        mctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.14)';
        mctx.lineWidth = 1.6;
        mctx.setLineDash([4, 4]);
        mctx.beginPath();
        pts.forEach((pt, idx) => {
          const p2 = toScreen(pt.x, pt.y);
          if (idx === 0) mctx.moveTo(p2.sx, p2.sy);
          else mctx.lineTo(p2.sx, p2.sy);
        });
        mctx.stroke();
        mctx.setLineDash([]);
      }

      if (legProgress > 0.005) {
        const count = Math.max(2, Math.floor(legProgress * (pts.length - 1)) + 1);
        mctx.strokeStyle = routeAccent;
        mctx.lineWidth = 2.6;
        mctx.lineCap = 'round';
        mctx.beginPath();
        for (let i = 0; i < count; i++) {
          const p2 = toScreen(pts[i].x, pts[i].y);
          if (i === 0) mctx.moveTo(p2.sx, p2.sy);
          else mctx.lineTo(p2.sx, p2.sy);
        }
        mctx.stroke();
      }
    });

    // Draw Dublin -> Sydney long-haul flight path + animated contrail + airplane!
    if (smoothP > 2.85) {
      // Faint planned flight arc
      mctx.strokeStyle = dark ? 'rgba(148,163,184,0.24)' : 'rgba(15,23,42,0.15)';
      mctx.lineWidth = 1.4;
      mctx.setLineDash([5, 6]);
      mctx.beginPath();
      flightSamples.forEach((pt, idx) => {
        const s = toScreen(pt.x, pt.y);
        if (idx === 0) mctx.moveTo(s.sx, s.sy);
        else mctx.lineTo(s.sx, s.sy);
      });
      mctx.stroke();
      mctx.setLineDash([]);

      // Active flown contrail up to flightT
      if (cam.flightT > 0.005) {
        const endIdx = Math.floor(cam.flightT * (flightSamples.length - 1));
        mctx.strokeStyle = routeAccent;
        mctx.lineWidth = 2.6;
        mctx.lineCap = 'round';
        mctx.beginPath();
        for (let i = 0; i <= endIdx; i++) {
          const s = toScreen(flightSamples[i].x, flightSamples[i].y);
          if (i === 0) mctx.moveTo(s.sx, s.sy);
          else mctx.lineTo(s.sx, s.sy);
        }
        const cur = flightPoint(cam.flightT);
        const curS = toScreen(cur.x, cur.y);
        mctx.lineTo(curS.sx, curS.sy);
        mctx.stroke();

        // Airplane climbing -> cruising -> descending & landing in Sydney!
        const altitude = Math.sin(cam.flightT * Math.PI); // 0 at Dublin takeoff, 1 mid-flight, 0 at Sydney touchdown
        const planeScale = 0.72 + altitude * 0.58;
        // Screen-space heading angle (note canvas Y is inverted relative to Mercator Y)
        const angleRad = Math.atan2(-cur.dy, cur.dx);

        if (cam.flightT < 0.992) {
          drawAirplane(curS.sx, curS.sy, angleRad, planeScale, altitude, dark);
        } else {
          // Touchdown pulse in Sydney!
          landingPulse = (landingPulse + 0.025) % 1;
          const sydS = toScreen(SYD.x, SYD.y);
          mctx.strokeStyle = `rgba(${dark ? '52,211,153' : '4,120,87'},${(1 - landingPulse).toFixed(2)})`;
          mctx.lineWidth = 2;
          mctx.beginPath();
          mctx.arc(sydS.sx, sydS.sy, 8 + landingPulse * 28, 0, Math.PI * 2);
          mctx.stroke();
          // Parked plane nose at Sydney airport pin
          drawAirplane(sydS.sx, sydS.sy, angleRad, 0.72, 0, dark);
        }
      }
    }

    // Draw the 5 real location pins & labels
    const activeIdx = Math.max(0, Math.min(STOPS.length - 1, Math.round(smoothP)));
    stopPts.forEach((st, idx) => {
      // Hide crowded Irish sub-labels when zoomed all the way out mid-flight (keep Dublin & Sydney clear!)
      if (cam.span > 45 && idx < 3) return;
      const p2 = toScreen(st.x, st.y);
      if (p2.sx < -40 || p2.sx > mW + 40 || p2.sy < -40 || p2.sy > mH + 40) return;

      const isCurrent = activeIdx === idx;
      const isVisited = smoothP >= idx - 0.15;

      if (isCurrent) {
        mctx.fillStyle = dark ? 'rgba(52,211,153,0.22)' : 'rgba(4,120,87,0.18)';
        mctx.beginPath();
        mctx.arc(p2.sx, p2.sy, 13, 0, Math.PI * 2);
        mctx.fill();
      }

      mctx.fillStyle = isCurrent ? emerald : (isVisited ? routeAccent : (dark ? '#0f172a' : '#ffffff'));
      mctx.strokeStyle = isCurrent ? (dark ? '#0f172a' : '#ffffff') : (isVisited ? routeAccent : (dark ? '#94a3b8' : '#475569'));
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.arc(p2.sx, p2.sy, isCurrent ? 5.5 : 4.2, 0, Math.PI * 2);
      mctx.fill();
      mctx.stroke();

      // Clean pill label beside pin
      mctx.font = `${isCurrent ? '600' : '500'} 11.5px "SF Mono", ui-monospace, Menlo, monospace`;
      const lbl = st.name;
      const tw = mctx.measureText(lbl).width;
      const offsetLeft = idx === 0 || idx === 2 || (idx === 4 && cam.span < 45);
      const rawLx = offsetLeft ? p2.sx - tw - 16 : p2.sx + 10;
      const lx = Math.max(12, Math.min(mW - tw - 16, rawLx));
      const ly = p2.sy - 11;

      mctx.fillStyle = dark ? 'rgba(15,17,23,0.86)' : 'rgba(255,255,255,0.9)';
      mctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';
      mctx.lineWidth = 1;
      mctx.beginPath();
      mctx.roundRect(lx - 4, ly, tw + 10, 20, 6);
      mctx.fill();
      mctx.stroke();

      mctx.fillStyle = isCurrent ? (dark ? '#f8fafc' : '#0f172a') : (dark ? '#cbd5e1' : '#334155');
      mctx.textAlign = 'left';
      mctx.textBaseline = 'middle';
      mctx.fillText(lbl, lx + 1, ly + 10.5);
    });

    // Update HUD cleanly (show live DUB -> SYD transition between Dublin and Sydney without a Flight stop)
    const inFlightTransition = smoothP > 3.12 && smoothP < 3.88;
    if (inFlightTransition) {
      const pct = Math.round(cam.flightT * 100);
      if (hudPlace) hudPlace.textContent = 'Dublin → Sydney';
      if (hudCoords) hudCoords.textContent = `DUB → SYD · ${pct}%`;
    } else {
      const curStop = STOPS[activeIdx];
      if (hudPlace) hudPlace.textContent = curStop.full;
      if (hudCoords) hudCoords.textContent = curStop.coords;
    }

    if (activeIdx !== lastActiveStep) {
      lastActiveStep = activeIdx;
      cards.forEach((c, i) => c.classList.toggle('active', i === activeIdx));
      jumpBtns.forEach((b, i) => b.classList.toggle('active', i === activeIdx));
    }

    requestAnimationFrame(renderMap);
  }

  resizeMap();
  window.addEventListener('resize', resizeMap);
  targetP = computeScrollProgress();
  smoothP = targetP;
  requestAnimationFrame(renderMap);
})();

// =========================================================================
// Project detail & optional video modal (plays real <video> when attached)
// =========================================================================
const projects = {
  dumbphone: {
    title: 'Dialed · Minimalist Android phone',
    videoSrc: null,
    desc: 'A distraction-free minimalist Android launcher and dialer I designed, built, and published on Google Play, one of two Android apps I have built alongside a personal tracker app.',
    facts: [
      '~2,000 installs on the Google Play Store with a 4.6/5 rating.',
      'Audience growing around 100% per month organically.',
      'Designed, built, and shipped end to end as a solo Android build.'
    ],
    links: [
      { label: 'View on Google Play ↗', href: 'https://play.google.com/store/apps/details?id=com.dkmedia.dialed', primary: true }
    ],
    fallback: `<div style="display:flex;gap:28px;align-items:center;flex-wrap:wrap;justify-content:center;">
      <div class="phone-preview" style="transform:scale(1.08);">
        <div><div style="font-size:9px;color:#64748b;">DIALED · SYD</div><div style="font-size:20px;font-weight:500;">09:41</div></div>
        <div style="display:grid;gap:5px;font-size:10.5px;color:#94a3b8;"><span style="color:#f8fafc;">&gt; Phone</span><span>Messages</span><span>Maps</span><span>Calendar</span></div>
        <div style="font-size:9px;color:#34d399;border-top:1px solid #1f2937;padding-top:6px;">4.6/5 · ~2,000 installs</div>
      </div>
      <div style="max-width:270px;font-family:var(--mono);font-size:12px;color:#cbd5e1;display:grid;gap:8px;">
        <div style="color:#34d399;font-size:11px;letter-spacing:0.06em;">LIVE ON GOOGLE PLAY</div>
        <div style="font-family:var(--sans);color:#f8fafc;font-size:18px;font-weight:600;line-height:1.25;">Built to make a smartphone feel calm again.</div>
        <div style="color:#94a3b8;line-height:1.55;">Text-first launcher, intentional friction, and fast access to essentials.</div>
      </div>
    </div>`
  },
  herdr: {
    title: 'Herdl · Native macOS Multi-Agent Workspace',
    videoSrc: null,
    desc: 'My personal macOS multi-agent desktop workspace built as 17 native Rust GPU-rendered (GPUI) modules for running parallel coding agents, inspecting diffs, editing code safely, and triaging merge requests without leaving keyboard flow.',
    facts: [
      'Git worktree & session orchestration: spawn parallel coding agents across isolated checkouts without switching branches, with live session, background-agent, and attention tracking.',
      'Local code editor & split diff viewer: Cmd+Shift+E / Cmd+Alt+E side-by-side editing with original-disk save preconditions so manual saves never silently overwrite an agent\'s edit.',
      'Fast keyboard navigation: fuzzy session/file/text search (Cmd+P, Cmd+O, Cmd+Shift+F via Spotlight, rg, and fzf) plus symbol outlines, F12 jump-to-definition, and Shift+F12 usages.',
      'MR review inbox & system utilities: side-by-side GitLab review queues with pipeline status, approval rules, and one-click read-only AI reviews, plus live Docker health, service port launcher, Spotify integration, and automatic macOS keep-awake assertions while agents run.'
    ],
    links: [],
    fallback: `<div style="width:100%;max-width:540px;display:grid;gap:12px;font-family:var(--mono);">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#64748b;border-bottom:1px solid rgba(255,255,255,0.09);padding-bottom:8px;">
        <span style="color:#38bdf8;">HERDL · 17 RUST GPUI MODULES</span>
        <span style="color:#34d399;">MACOS DESKTOP</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;font-size:11px;">
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);display:grid;gap:4px;">
          <span style="color:#f8fafc;font-weight:600;">Worktrees</span>
          <span style="color:#94a3b8;">Isolated branches &amp; parallel agents</span>
        </div>
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);display:grid;gap:4px;">
          <span style="color:#f8fafc;font-weight:600;">Code &amp; Diffs</span>
          <span style="color:#94a3b8;">F12 symbols &amp; safe disk saves</span>
        </div>
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);display:grid;gap:4px;">
          <span style="color:#f8fafc;font-weight:600;">MR Inbox</span>
          <span style="color:#94a3b8;">CI status, rules &amp; AI review</span>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:10.5px;color:#64748b;padding-top:2px;">
        <span>Cmd+P sessions · Cmd+Shift+F search · Cmd+Alt+E split code</span>
        <span style="color:#34d399;">Keep-awake · Docker health</span>
      </div>
    </div>`
  },
  agentic: {
    title: 'Agentic AI dev workflows',
    videoSrc: null,
    desc: 'Production agentic AI workflows I designed and shipped at Adyen: moving AI beyond ad-hoc prompting into repeatable, evidence-backed engineering workflows now being picked up beyond my own team.',
    facts: [
      'Payment acceptance-test runner: designed an agentic workflow to set up, run, and verify payment-method acceptance tests across environments with structured, evidence-backed checks.',
      'Distributed security auditing: built a structured payment-method security-audit workflow, scoped which architectural slices to focus on, and distributed audit work across colleagues per payment method.',
      'Reusable skills & review loops: encoded team conventions, verification gates, and human-in-the-loop review practices into shared skills now adopted by teams beyond my own.'
    ],
    links: [],
    fallback: `<div style="width:100%;max-width:480px;display:grid;gap:14px;text-align:center;font-family:var(--mono);">
      <div style="color:#34d399;font-size:11px;letter-spacing:0.06em;">ACCEPTANCE RUNNER · SECURITY AUDITS · TEAM SKILLS</div>
      <div style="font-family:var(--sans);color:#f8fafc;font-size:20px;font-weight:600;">Production agentic workflows at Adyen</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;font-size:11px;text-align:left;">
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);"><strong style="display:block;color:#f8fafc;margin-bottom:3px;">Acceptance tests</strong><span style="color:#94a3b8;">Evidence-backed runner</span></div>
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);"><strong style="display:block;color:#f8fafc;margin-bottom:3px;">Security audits</strong><span style="color:#94a3b8;">Scoped &amp; split per method</span></div>
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);"><strong style="display:block;color:#f8fafc;margin-bottom:3px;">Team skills</strong><span style="color:#94a3b8;">Adopted cross-team</span></div>
      </div>
    </div>`
  },
  freelance: {
    title: 'Upwork client automations & apps (2021 - 2022)',
    videoSrc: null,
    desc: 'Software built directly for small-business clients while completing my Computer Systems degree before joining AWS.',
    facts: [
      'Order-packing and shipping automation for a jewellery retailer.',
      'Software work for a shipping logistics firm and an accounting revision tutor.',
      'Shipped a Node.js JSON-to-PDF email service and a React Native app querying barcoded products in PostgreSQL.'
    ],
    links: [],
    fallback: `<div style="width:100%;max-width:480px;display:grid;gap:14px;text-align:center;font-family:var(--mono);">
      <div style="color:#34d399;font-size:11px;letter-spacing:0.06em;">REACT NATIVE · NODE.JS · POSTGRESQL</div>
      <div style="font-family:var(--sans);font-size:20px;font-weight:600;color:#f8fafc;">Direct client builds on Upwork</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;font-size:11px;text-align:left;">
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);"><strong style="display:block;color:#f8fafc;margin-bottom:3px;">Jewellery ops</strong><span style="color:#94a3b8;">Packing &amp; shipping automation</span></div>
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);"><strong style="display:block;color:#f8fafc;margin-bottom:3px;">Barcode app</strong><span style="color:#94a3b8;">React Native + Postgres</span></div>
        <div style="padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);"><strong style="display:block;color:#f8fafc;margin-bottom:3px;">PDF service</strong><span style="color:#94a3b8;">Node.js JSON-to-PDF mail</span></div>
      </div>
    </div>`
  }
};

const videoBackdrop = document.getElementById('videoBackdrop');
const modalStage = document.getElementById('modalStage');
const modalLinks = document.getElementById('modalLinks');

const openProject = (key) => {
  const p = projects[key];
  if (!p) return;
  document.getElementById('modalTitle').textContent = p.title;
  document.getElementById('modalDesc').textContent = p.desc;
  document.getElementById('modalFacts').innerHTML = p.facts.map((f) => `<li>${f}</li>`).join('');
  if (modalLinks) {
    if (p.links && p.links.length) {
      modalLinks.innerHTML = p.links
        .map((l) => `<a class="btn ${l.primary ? 'btn-primary' : 'btn-ghost'}" href="${l.href}" target="_blank" rel="noopener">${l.label}</a>`)
        .join('');
      modalLinks.hidden = false;
    } else {
      modalLinks.innerHTML = '';
      modalLinks.hidden = true;
    }
  }
  if (p.videoSrc) {
    modalStage.innerHTML = `<video controls playsinline autoplay src="${p.videoSrc}"></video>`;
  } else {
    modalStage.innerHTML = p.fallback;
  }
  videoBackdrop.classList.add('open');
};

const closeVideo = () => {
  videoBackdrop.classList.remove('open');
  modalStage.innerHTML = '';
};

document.querySelectorAll('.project-card').forEach((card) => {
  card.addEventListener('click', () => openProject(card.dataset.project));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openProject(card.dataset.project);
    }
  });
});

document.getElementById('closeVideo').addEventListener('click', closeVideo);
videoBackdrop.addEventListener('click', (e) => {
  if (e.target === videoBackdrop) closeVideo();
});

// =========================================================================
// Cmd+K Quick Navigation
// =========================================================================
const cmdBackdrop = document.getElementById('cmdBackdrop');
const cmdInput = document.getElementById('cmdInput');
const cmdList = document.getElementById('cmdList');

const actions = [
  { label: 'Overview & highlights', hint: '#work', run: () => (location.hash = '#work') },
  { label: 'Large-scale systems & leadership', hint: '#scale', run: () => (location.hash = '#scale') },
  { label: 'Projects & AI tooling', hint: '#projects', run: () => (location.hash = '#projects') },
  { label: 'Career timeline', hint: '#timeline', run: () => (location.hash = '#timeline') },
  { label: 'Play GAA Handball (40x20 alley)', hint: '#play', run: () => (location.hash = '#play') },
  { label: 'Storytelling Map & About me', hint: '#about', run: () => (location.hash = '#about') },
  { label: 'Inspect Dialed (Android app)', hint: 'Project', run: () => openProject('dumbphone') },
  { label: 'Open Dialed on Google Play', hint: 'Link', run: () => window.open('https://play.google.com/store/apps/details?id=com.dkmedia.dialed', '_blank') },
  { label: 'Inspect Herdl (17 GPUI mods)', hint: 'Project', run: () => openProject('herdr') },
  { label: 'Read HealthInf 2022 paper', hint: 'Paper', run: () => window.open('https://www.researchgate.net/publication/366235176_mHealth_use_in_healthcare_facilities_a_review_under_the_People-Policy-Technology_PPT_framework', '_blank') },
  { label: 'Open CV (PDF)', hint: 'PDF', run: () => window.open('./CV-Dylan-Kearney.pdf', '_blank') },
  { label: 'Toggle Light / Dark mode', hint: 'Theme', run: () => themeBtn.click() }
];

const renderCmd = (q = '') => {
  const filtered = actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));
  cmdList.innerHTML = filtered
    .map((a, idx) => `<button class="cmd-item" data-idx="${idx}" type="button"><span>${a.label}</span><span class="cmd-hint">${a.hint}</span></button>`)
    .join('');
  cmdList.querySelectorAll('.cmd-item').forEach((el, idx) => {
    el.addEventListener('click', () => {
      cmdBackdrop.classList.remove('open');
      filtered[idx].run();
    });
  });
};

const openCmd = () => {
  cmdBackdrop.classList.add('open');
  cmdInput.value = '';
  renderCmd('');
  setTimeout(() => cmdInput.focus(), 20);
};

document.getElementById('cmdBtn').addEventListener('click', openCmd);
cmdInput.addEventListener('input', () => renderCmd(cmdInput.value));
cmdBackdrop.addEventListener('click', (e) => {
  if (e.target === cmdBackdrop) cmdBackdrop.classList.remove('open');
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openCmd();
  }
  if (e.key === 'Escape') {
    closeVideo();
    cmdBackdrop.classList.remove('open');
  }
});

// =========================================================================
// Scroll Choreography Engine (Hero Curtain, Ink Reveal, Kinetic Marquee,
// Chapter Rail, Column Depth Parallax, Timeline Spine, Count-Up & Spotlight)
// =========================================================================
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Tag cards for staggered entrance reveals
  const staggerSelectors = [
    '.impact-strip .impact-card',
    '.factory-grid .factory-card',
    '.project-grid .project-card',
    '.timeline .tl-item'
  ];
  staggerSelectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, idx) => {
      el.classList.add('stagger-item');
      el.style.setProperty('--stagger-d', `${idx * 75}ms`);
    });
  });

  // 2. Scroll reveal observer + settle class so hover/parallax stays instantaneous
  const revealEls = [...document.querySelectorAll('.reveal')];
  const markVisible = (el) => {
    if (el.classList.contains('visible')) return;
    el.classList.add('visible');
    setTimeout(() => {
      el.querySelectorAll('.stagger-item').forEach((item) => item.classList.add('settled'));
    }, 900);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) markVisible(en.target);
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px -20px 0px' }
  );
  revealEls.forEach((el) => io.observe(el));

  // 3. Pointer spotlight glow on cards
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.impact-card, .factory-card, .project-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
      });
    });
  }

  // 4. Split 01 headline into words for scroll-scrubbed ink reveal
  const overviewTitle = document.querySelector('.overview-title');
  let inkWords = [];
  if (overviewTitle) {
    const rawWords = overviewTitle.textContent.trim().split(/\s+/);
    overviewTitle.innerHTML = rawWords
      .map((w) => `<span class="ink-word${reduced ? ' lit' : ''}">${w}</span>`)
      .join(' ');
    inkWords = [...overviewTitle.querySelectorAll('.ink-word')];
  }

  // 5. Kinetic metric count-up when telemetry strip enters view
  const metricConfigs = [
    { prefix: '', target: 70, decimals: 0, suffix: 'M+ TPS' },
    { prefix: '', target: 1.3, decimals: 1, suffix: 'Q / day' },
    { prefix: '>', target: 100, decimals: 0, suffix: 'PB / day' },
    { prefix: '', target: 35, decimals: 0, suffix: 'k+ hosts' },
    { prefix: '>$', target: 2, decimals: 0, suffix: 'M / yr' },
    { prefix: '~', target: 7, decimals: 0, suffix: ' mo' }
  ];
  const telemetryEl = document.querySelector('.telemetry-shell');
  let metricsCounted = reduced;
  if (telemetryEl && !reduced) {
    const mIo = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || metricsCounted) return;
        metricsCounted = true;
        mIo.disconnect();
        const vals = telemetryEl.querySelectorAll('.metric-val');
        const t0 = performance.now();
        const dur = 880;
        const animMetrics = (now) => {
          const t = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - t, 3);
          vals.forEach((el, i) => {
            const cfg = metricConfigs[i];
            if (!cfg) return;
            const cur = cfg.target * ease;
            const numStr = cfg.decimals
              ? cur.toFixed(cfg.decimals)
              : cfg.comma
                ? Math.round(cur).toLocaleString('en-US')
                : String(Math.round(cur));
            el.textContent = `${cfg.prefix}${numStr}${cfg.suffix}`;
          });
          if (t < 1) requestAnimationFrame(animMetrics);
        };
        requestAnimationFrame(animMetrics);
      },
      { threshold: 0.25 }
    );
    mIo.observe(telemetryEl);
  }

  // 6. Continuous scroll choreography loop (hero exit, progress bar, chapter rail,
  //    word ink scrub, alley zoom-in, velocity marquee, parallax columns, timeline spine)
  const progressBar = document.getElementById('scrollProgressBar');
  const chapterRail = document.getElementById('chapterRail');
  const chapterLinks = [...document.querySelectorAll('.chapter-link')];
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const chapterSections = ['work', 'scale', 'projects', 'timeline', 'handball', 'about']
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((s) => s.el);

  const heroStage = document.getElementById('top');
  const heroCenter = heroStage ? heroStage.querySelector('.hero-center') : null;
  const marqueeTrack = document.getElementById('marqueeTrack');
  const timelineEl = document.getElementById('careerTimeline');
  const timelineFill = document.getElementById('timelineSpineFill');
  const timelineItems = timelineEl ? [...timelineEl.querySelectorAll('.tl-item')] : [];
  const projectCards = [...document.querySelectorAll('.project-grid .project-card')];

  let lastScrollY = window.scrollY;
  let scrollVel = 0;
  let marqueeX = 0;
  let lastFrameTs = performance.now();

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function updateScrollChoreography(ts) {
    const dt = Math.min(0.05, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;

    const sy = window.scrollY;
    const vh = window.innerHeight || 800;
    const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const pageProgress = clamp01(sy / docMax);

    // Smooth scroll velocity for velocity-reactive marquee & skew
    const rawVel = (sy - lastScrollY) / Math.max(0.008, dt);
    lastScrollY = sy;
    scrollVel += (rawVel - scrollVel) * Math.min(1, dt * 10);

    // Top hairline scroll progress bar
    if (progressBar) {
      progressBar.style.transform = `scaleX(${pageProgress.toFixed(4)})`;
    }

    // Active section detection for top nav & floating right chapter rail
    if (chapterRail && heroStage) {
      chapterRail.classList.toggle('visible', sy > heroStage.offsetHeight * 0.55);
    }
    let activeId = chapterSections[0] ? chapterSections[0].id : 'work';
    const probeY = vh * 0.38;
    for (const sec of chapterSections) {
      if (sec.el.getBoundingClientRect().top <= probeY) {
        activeId = sec.id;
      }
    }
    chapterLinks.forEach((a) => a.classList.toggle('active', a.dataset.chapter === activeId));
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`));

    // Ensure sections in or above the viewport are never stuck hidden after fast/anchor jumps
    for (const el of revealEls) {
      if (!el.classList.contains('visible') && el.getBoundingClientRect().top <= vh * 0.96) {
        markVisible(el);
      }
    }

    if (!reduced) {
      // Hero depth exit curtain
      if (heroStage && heroCenter) {
        const heroH = Math.max(1, heroStage.offsetHeight);
        const hp = clamp01(sy / (heroH * 0.92));
        if (sy <= heroH * 1.2) {
          heroCenter.style.transform = `translate3d(0, ${(-hp * 72).toFixed(1)}px, 0) scale(${(1 - hp * 0.06).toFixed(4)})`;
          heroCenter.style.opacity = String(Math.max(0, 1 - hp * 1.25).toFixed(3));
        }
      }

      // Scroll-scrubbed word-by-word ink reveal on 01 headline
      if (overviewTitle && inkWords.length) {
        const r = overviewTitle.getBoundingClientRect();
        const p = clamp01((vh * 1.02 - r.top) / (vh * 0.34));
        const litCount = Math.round(p * inkWords.length);
        for (let i = 0; i < inkWords.length; i++) {
          if (i < litCount) inkWords[i].classList.add('lit');
        }
      }

      // Velocity-reactive kinetic marquee ribbon
      if (marqueeTrack) {
        const halfW = marqueeTrack.scrollWidth * 0.5;
        if (halfW > 10) {
          const baseSpeed = 42; // gentle editorial drift (px/sec)
          const velBoost = Math.max(-720, Math.min(720, scrollVel * 0.34));
          marqueeX -= (baseSpeed + velBoost) * dt;
          if (marqueeX <= -halfW) marqueeX += halfW;
          if (marqueeX > 0) marqueeX -= halfW;
          const skew = Math.max(-6, Math.min(6, -scrollVel * 0.0028));
          marqueeTrack.style.transform = `translate3d(${marqueeX.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
        }
      }

      // Subtle alternating column depth parallax on 2-column project grid (desktop)
      if (projectCards.length && window.innerWidth > 760) {
        projectCards.forEach((card, idx) => {
          const r = card.getBoundingClientRect();
          if (r.bottom < -60 || r.top > vh + 60) return;
          const centerDelta = (r.top + r.height * 0.5 - vh * 0.5) / vh;
          const dir = idx % 2 === 0 ? -1 : 1;
          const py = Math.max(-14, Math.min(14, centerDelta * 20 * dir));
          card.style.setProperty('--py', `${py.toFixed(1)}px`);
        });
      }

      // Scroll-drawn career timeline spine
      if (timelineEl && timelineFill) {
        const tr = timelineEl.getBoundingClientRect();
        const spineP = clamp01((vh * 0.62 - tr.top) / Math.max(1, tr.height));
        timelineFill.style.transform = `scaleY(${spineP.toFixed(4)})`;
        const fillBottomY = tr.top + 10 + spineP * (tr.height - 20);
        timelineItems.forEach((item) => {
          const ir = item.getBoundingClientRect();
          item.classList.toggle('lit', ir.top + 28 <= fillBottomY);
        });
      }
    }

    requestAnimationFrame(updateScrollChoreography);
  }

  requestAnimationFrame(updateScrollChoreography);
})();
