// Theme toggle (light mode by default, tactile animated Sun/Moon switch)
const themeBtn = document.getElementById('themeBtn');
const siteFavicon = document.getElementById('siteFavicon');
const getTheme = () => document.documentElement.getAttribute('data-theme') || 'light';

const faviconDataUri = (isDark) => {
  const bg = isDark ? '%230f1219' : '%23f7f6f2';
  const fg = isDark ? '%23f4f5f7' : '%23111318';
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Crect width='256' height='256' rx='56' fill='${bg}'/%3E%3Cg transform='translate(-4,0)'%3E%3Crect x='65' y='111' width='60' height='78' rx='30' fill='none' stroke='${fg}' stroke-width='24'/%3E%3Crect x='112' y='48' width='26' height='154' rx='5' fill='${fg}'/%3E%3Cpath d='M176 99L198 99Q204 99 201 104L173 150L202 197Q205 202 199 202L177 202Q173 202 171 198L147 154Q145 150 147 146L171 103Q173 99 176 99Z' fill='${fg}'/%3E%3C/g%3E%3C/svg%3E`;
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

// =========================================================================
// Cmd+K Quick Navigation
// =========================================================================
const cmdBackdrop = document.getElementById('cmdBackdrop');
const cmdInput = document.getElementById('cmdInput');
const cmdList = document.getElementById('cmdList');

const go = (hash) => () => (location.hash = hash);
const visit = (url) => () => window.open(url, '_blank', 'noopener');
const actions = [
  { label: 'Work', hint: 'Section', run: go('#work') },
  { label: 'Projects', hint: 'Section', run: go('#projects') },
  { label: 'Career', hint: 'Section', run: go('#career') },
  { label: 'Play handball', hint: 'Game', run: go('#play') },
  { label: 'From Ballydesmond to Sydney', hint: 'Map', run: go('#about') },
  { label: 'Dialed on Google Play', hint: 'Link', run: visit('https://play.google.com/store/apps/details?id=com.dkmedia.dialed') },
  { label: 'HealthInf 2022 paper', hint: 'Link', run: visit('https://www.researchgate.net/publication/366235176_mHealth_use_in_healthcare_facilities_a_review_under_the_People-Policy-Technology_PPT_framework') },
  { label: 'CV', hint: 'PDF', run: visit('./CV-Dylan-Kearney.pdf') },
  { label: 'Email Dylan', hint: 'Email', run: () => (location.href = 'mailto:dylank09@gmail.com') },
  { label: 'Switch light or dark', hint: 'Theme', run: () => themeBtn.click() }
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
    cmdBackdrop.classList.remove('open');
  }
});

// Mark the current section in the nav
const current = new IntersectionObserver((entries) => entries.forEach((entry) => {
  const link = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
  if (link) link.classList.toggle('active', entry.isIntersecting);
}), { rootMargin: '-38% 0px -61% 0px' });
document.querySelectorAll('main section').forEach((el) => current.observe(el));

// Dialed demo: tap to play or pause. It never starts on its own, so it can't compete with the video above it.
const demo = document.getElementById('dialedDemo');
const demoVideo = demo.querySelector('video');
const showDemoState = () => {
  demo.classList.toggle('playing', !demoVideo.paused);
  demo.setAttribute('aria-label', demoVideo.paused ? 'Play the Dialed demo' : 'Pause the Dialed demo');
};
demoVideo.addEventListener('play', showDemoState);
demoVideo.addEventListener('pause', showDemoState);
demo.addEventListener('click', () => {
  if (demoVideo.paused) demoVideo.play().catch(() => {});
  else demoVideo.pause();
});
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) demoVideo.pause();
}).observe(demo);

// Only one video plays at a time
const films = document.querySelectorAll('#projects video');
films.forEach((film) => film.addEventListener('play', () => films.forEach((other) => other !== film && other.pause())));

// Show a clean thumbnail with one play button. The browser's controls appear once the video starts.
document.querySelectorAll('.film').forEach((box) => {
  const film = box.querySelector('video');
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'film-play';
  play.setAttribute('aria-label', `Play the ${box.closest('.project').querySelector('h3').textContent} video`);
  film.controls = false;
  play.addEventListener('click', () => {
    film.controls = true;
    play.remove();
    film.focus();
    film.play().catch(() => {});
  });
  box.append(play);
});
