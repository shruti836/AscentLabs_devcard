const searchForm = document.getElementById('search-form');
const usernameInput = document.getElementById('username-input');
const compareInput = document.getElementById('compare-input');
const compareGroup = document.getElementById('compare-group');
const toggleCompareBtn = document.getElementById('toggle-compare-btn');
const fetchBtn = document.getElementById('fetch-btn');

const loadingPanel = document.getElementById('loading-panel');
const errorPanel = document.getElementById('error-panel');
const errorCodeEl = document.getElementById('error-code');
const errorTitleEl = document.getElementById('error-title');
const errorDescEl = document.getElementById('error-desc');
const dossierBox = document.getElementById('dossier-box');
const workspace = document.getElementById('workspace');

let currentUser = null;
let currentRepos = [];
let currentEvents = [];
let currentSort = 'stars';
let compareMode = false;

const CACHE_TTL_MS = 10 * 60 * 1000;

const LANG_PALETTE = {
  JavaScript: '#facc15',
  TypeScript: '#3b82f6',
  Python: '#14b8a6',
  HTML: '#ef4444',
  CSS: '#a855f7',
  Java: '#f97316',
  'C++': '#f43f5e',
  C: '#94a3b8',
  Go: '#22d3ee',
  Rust: '#fb923c',
  Ruby: '#e11d48',
  PHP: '#818cf8',
  Shell: '#4ade80'
};

const COMPANY_CATALOG = [
  {
    name: 'Vercel',
    role: 'Frontend & Edge Infrastructure',
    languages: ['JavaScript', 'TypeScript', 'HTML', 'CSS'],
    keywords: ['react', 'next', 'frontend', 'web', 'ui', 'landing', 'vite', 'app'],
    why: 'Builds developer-first web deployment workflows and modern React/JS tooling aligned with shipped web apps.',
    tags: ['React / Next.js', 'Edge Runtime', 'DX Tooling']
  },
  {
    name: 'Stripe',
    role: 'API & Financial Platform Engineering',
    languages: ['JavaScript', 'TypeScript', 'Python', 'Go', 'Ruby'],
    keywords: ['api', 'pay', 'upi', 'expense', 'split', 'rest', 'backend', 'node', 'express'],
    why: 'Strong match for builders shipping reliable REST APIs, transactional logic, and user-facing web interfaces.',
    tags: ['REST APIs', 'Node.js / Python', 'Fintech Core']
  },
  {
    name: 'Postman',
    role: 'API Ecosystem & Developer Tools',
    languages: ['JavaScript', 'TypeScript', 'HTML'],
    keywords: ['api', 'rest', 'express', 'server', 'url', 'shortener', 'http', 'json'],
    why: 'Hands-on API design, backend routing, and full-stack testing projects map directly to Postman’s engineering culture.',
    tags: ['API Testing', 'Node.js', 'Developer Platforms']
  },
  {
    name: 'Razorpay',
    role: 'Full-Stack Fintech & Payments',
    languages: ['JavaScript', 'TypeScript', 'Python', 'Go', 'PHP'],
    keywords: ['upi', 'pay', 'split', 'hisaab', 'fintech', 'api', 'dashboard', 'web'],
    why: 'Ideal fit for engineers building practical payment flows, crisp UI dashboards, and resilient backend services.',
    tags: ['Payments', 'Full-Stack JS', 'High-Scale APIs']
  },
  {
    name: 'Hugging Face',
    role: 'Applied AI & Open-Source ML',
    languages: ['Python', 'Jupyter Notebook', 'C++', 'JavaScript'],
    keywords: ['ai', 'ml', 'machine', 'learning', 'climate', 'predict', 'model', 'data', 'vision'],
    why: 'Matches Python and predictive modeling builders turning ML prototypes into accessible open-source web demos.',
    tags: ['Python ML', 'Open Source', 'AI Demos']
  },
  {
    name: 'Cloudflare',
    role: 'Distributed Systems & Edge Security',
    languages: ['JavaScript', 'TypeScript', 'C', 'C++', 'Rust', 'Go', 'Python'],
    keywords: ['url', 'shortener', 'redirect', 'security', 'pin', 'hash', 'sqlite', 'worker', 'network'],
    why: 'Projects involving low-latency URL redirection, cryptographic hashing, and edge databases align with Cloudflare Workers.',
    tags: ['Edge Workers', 'Security / Crypto', 'SQLite / D1']
  },
  {
    name: 'Linear',
    role: 'Product Engineering & Craft UI',
    languages: ['TypeScript', 'JavaScript', 'CSS', 'HTML'],
    keywords: ['task', 'tracker', 'focus', 'timer', 'pomodoro', 'flow', 'ui', 'ux', 'design'],
    why: 'Suited for developers focused on fast task trackers, clean typography, and responsive micro-interactions.',
    tags: ['TypeScript', 'Product Craft', 'Local-First']
  },
  {
    name: 'JPMorgan Chase',
    role: 'Software Engineering & FinTech Systems',
    languages: ['Java', 'Python', 'JavaScript', 'TypeScript', 'C++'],
    keywords: ['fintech', 'bank', 'data', 'climate', 'sustainability', 'dashboard', 'full-stack'],
    why: 'Combines enterprise backend engineering with applied data visualization and user-centric product prototyping.',
    tags: ['Enterprise SWE', 'Python / JS', 'Applied FinTech']
  }
];

function getColor(lang) {
  return LANG_PALETTE[lang] || '#ef4444';
}

function formatCompact(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function timeAgo(isoDate) {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function computeArchetype(user, repos) {
  const originalRepos = repos.filter((r) => !r.fork);
  const languages = new Set(originalRepos.map((r) => r.language).filter(Boolean));
  const totalStars = originalRepos.reduce((sum, r) => sum + r.stargazers_count, 0);

  if (totalStars >= 500) return 'OPEN-SOURCE ARCHITECT';
  if (languages.size >= 4) return 'POLYGLOT BUILDER';
  if (user.public_repos >= 20) return 'PROLIFIC SHIPPER';
  if (user.followers >= 100) return 'COMMUNITY CATALYST';
  return 'FULL-STACK CRAFTER';
}

function showLoading() {
  loadingPanel.classList.remove('hidden');
  errorPanel.classList.add('hidden');
  workspace.classList.add('hidden');
  fetchBtn.disabled = true;
}

function showError(code, title, desc) {
  loadingPanel.classList.add('hidden');
  workspace.classList.add('hidden');
  dossierBox.classList.add('hidden');
  errorCodeEl.textContent = code;
  errorTitleEl.textContent = title;
  errorDescEl.textContent = desc;
  errorPanel.classList.remove('hidden');
  fetchBtn.disabled = false;
}

async function fetchUserBundle(rawHandle) {
  const handle = rawHandle.trim().replace(/^@/, '').toLowerCase();
  const cacheKey = `devcard_v2_${handle}`;

  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        return parsed.data;
      }
    }
  } catch {
    // Ignore storage access errors
  }

  const [userRes, reposRes, eventsRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`),
    fetch(`https://api.github.com/users/${encodeURIComponent(handle)}/repos?per_page=100&sort=updated`),
    fetch(`https://api.github.com/users/${encodeURIComponent(handle)}/events/public?per_page=15`)
  ]);

  if (userRes.status === 404) {
    throw {
      code: 'ERR_404',
      title: `User "@${handle}" Not Found`,
      desc: 'No GitHub profile matches that username. Check spelling and try again.'
    };
  }

  if (userRes.status === 403 || reposRes.status === 403) {
    const reset = userRes.headers.get('X-RateLimit-Reset');
    const timeStr = reset
      ? new Date(Number(reset) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'shortly';
    throw {
      code: 'ERR_403_RATE_LIMIT',
      title: 'GitHub API Rate Limit Reached',
      desc: `Unauthenticated GitHub requests are capped at 60/hour. Rate limit resets around ${timeStr}.`
    };
  }

  if (!userRes.ok || !reposRes.ok) {
    throw {
      code: `ERR_${userRes.status}`,
      title: 'GitHub Upstream Error',
      desc: 'GitHub returned an unexpected response. Please try again in a moment.'
    };
  }

  const [user, repos, events] = await Promise.all([
    userRes.json(),
    reposRes.json(),
    eventsRes.ok ? eventsRes.json() : Promise.resolve([])
  ]);

  const bundle = { user, repos, events };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: bundle }));
  } catch {
    // Ignore quota errors
  }

  return bundle;
}

function renderDossier(user, repos) {
  const originalRepos = repos.filter((r) => !r.fork);
  const totalStars = originalRepos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const starsPerRepo = originalRepos.length ? (totalStars / originalRepos.length).toFixed(1) : '0.0';

  document.getElementById('archetype-badge').textContent = computeArchetype(user, repos);
  document.getElementById('member-since').textContent = `EST. ${new Date(user.created_at).getFullYear()}`;
  document.getElementById('avatar').src = user.avatar_url;
  document.getElementById('display-name').textContent = user.name || user.login;

  const link = document.getElementById('github-link');
  link.textContent = `@${user.login}`;
  link.href = user.html_url;

  const parts = [user.location, user.company].filter(Boolean);
  document.getElementById('location-line').textContent = parts.join(' • ') || 'Public GitHub Contributor';
  document.getElementById('bio-text').textContent = user.bio || 'Building software in public on GitHub.';

  document.getElementById('stat-repos').textContent = formatCompact(user.public_repos);
  document.getElementById('stat-followers').textContent = formatCompact(user.followers);
  document.getElementById('stat-stars').textContent = formatCompact(totalStars);
  document.getElementById('stat-impact').textContent = starsPerRepo;

  dossierBox.classList.remove('hidden');
}

function renderActivityPulse(events) {
  const summaryEl = document.getElementById('pulse-summary');
  const feedEl = document.getElementById('activity-feed');
  feedEl.innerHTML = '';

  if (!Array.isArray(events) || events.length === 0) {
    summaryEl.textContent = 'No public repository events recorded in the last 30 days.';
    feedEl.innerHTML = '<li class="activity-item"><span class="mono">Quiet public event stream.</span></li>';
    return;
  }

  const pushCount = events.filter((e) => e.type === 'PushEvent').length;
  const createCount = events.filter((e) => e.type === 'CreateEvent').length;
  summaryEl.textContent = `${events.length} recent public events (${pushCount} pushes, ${createCount} creations) • Last active ${timeAgo(events[0].created_at)}`;

  const labels = {
    PushEvent: 'PUSH',
    CreateEvent: 'CREATE',
    PullRequestEvent: 'PR',
    IssuesEvent: 'ISSUE',
    WatchEvent: 'STAR',
    ForkEvent: 'FORK',
    ReleaseEvent: 'RELEASE'
  };

  for (const ev of events.slice(0, 5)) {
    const tag = labels[ev.type] || ev.type.replace('Event', '').toUpperCase();
    const repoShort = ev.repo ? ev.repo.name.split('/')[1] || ev.repo.name : 'repository';
    const li = document.createElement('li');
    li.className = 'activity-item';
    li.innerHTML = `
      <span><span class="event-type">[${tag}]</span>${repoShort}</span>
      <span class="event-time">${timeAgo(ev.created_at)}</span>
    `;
    feedEl.appendChild(li);
  }
}

function renderTopology(repos) {
  const originalCount = repos.filter((r) => !r.fork).length;
  const forkCount = repos.filter((r) => r.fork).length;
  const totalRepoCount = originalCount + forkCount;
  const origPct = totalRepoCount ? Math.round((originalCount / totalRepoCount) * 100) : 100;

  document.getElementById('orig-count-lbl').textContent = `ORIGINAL: ${originalCount} (${origPct}%)`;
  document.getElementById('fork-count-lbl').textContent = `FORKS: ${forkCount}`;
  document.getElementById('orig-fill').style.width = `${origPct}%`;

  const svg = document.getElementById('lang-donut');
  const list = document.getElementById('lang-list');
  const summary = document.getElementById('lang-summary');
  const topLabel = document.getElementById('top-lang-label');

  svg.innerHTML = '';
  list.innerHTML = '';

  const counts = {};
  for (const repo of repos) {
    if (!repo.fork && repo.language) {
      counts[repo.language] = (counts[repo.language] || 0) + 1;
    }
  }

  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  summary.textContent = `${Object.keys(counts).length} LANGUAGES`;

  if (entries.length === 0) {
    topLabel.textContent = 'NONE';
    list.innerHTML = '<li class="mono">No language metadata found.</li>';
    return;
  }

  topLabel.textContent = entries[0][0].toUpperCase();

  const displayedSum = entries.reduce((s, [, c]) => s + c, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  for (const [lang, count] of entries) {
    const fraction = count / displayedSum;
    const pct = (fraction * 100).toFixed(1);
    const dash = fraction * circumference;
    const color = getColor(lang);

    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '80');
    circle.setAttribute('cy', '80');
    circle.setAttribute('r', String(radius));
    circle.setAttribute('fill', 'transparent');
    circle.setAttribute('stroke', color);
    circle.setAttribute('stroke-width', '22');
    circle.setAttribute('stroke-dasharray', `${dash} ${circumference - dash}`);
    circle.setAttribute('stroke-dashoffset', String(-offset));
    svg.appendChild(circle);

    offset += dash;

    const li = document.createElement('li');
    li.innerHTML = `
      <span class="lang-tag"><span class="swatch" style="background:${color}"></span>${lang}</span>
      <span class="mono">${pct}%</span>
    `;
    list.appendChild(li);
  }
}

function renderCompanyRecommendations(user, repos) {
  const grid = document.getElementById('company-grid');
  const pitchEl = document.getElementById('pitch-banner');
  const trackEl = document.getElementById('recommended-track');
  grid.innerHTML = '';

  const userLangs = new Set();
  const corpusTokens = `${user.bio || ''} ${repos
    .map((r) => `${r.name} ${r.description || ''} ${(r.topics || []).join(' ')}`)
    .join(' ')}`.toLowerCase();

  for (const repo of repos) {
    if (!repo.fork && repo.language) {
      userLangs.add(repo.language);
    }
  }

  const scored = COMPANY_CATALOG.map((company) => {
    let score = 45;
    for (const lang of company.languages) {
      if (userLangs.has(lang)) score += 14;
    }
    for (const kw of company.keywords) {
      if (corpusTokens.includes(kw)) score += 6;
    }
    return { ...company, matchPct: Math.min(98, score) };
  })
    .sort((a, b) => b.matchPct - a.matchPct)
    .slice(0, 3);

  const primaryLangList = [...userLangs].slice(0, 3);
  const stackSummary = primaryLangList.length ? primaryLangList.join(', ') : 'multi-language web';

  trackEl.textContent = scored[0].role.toUpperCase();
  pitchEl.textContent = `Stack Signal for @${user.login}: Repositories built with ${stackSummary} align strongly with ${scored[0].role} teams shipping user-facing web apps and APIs.`;

  for (const item of scored) {
    const card = document.createElement('div');
    card.className = 'company-card';
    card.innerHTML = `
      <div>
        <div class="company-top">
          <span class="company-name">${item.name}</span>
          <span class="fit-pill">${item.matchPct}% STACK FIT</span>
        </div>
        <div class="company-role">${item.role}</div>
      </div>
      <p class="company-why">${item.why}</p>
      <div class="company-tags">
        ${item.tags.map((t) => `<span class="stack-tag">${t}</span>`).join('')}
      </div>
    `;
    grid.appendChild(card);
  }
}

function renderRepos(repos) {
  const grid = document.getElementById('repos-grid');
  grid.innerHTML = '';

  let list = [...repos];

  if (currentSort === 'live') {
    list = list.filter((r) => r.homepage && r.homepage.trim().length > 0);
  } else if (currentSort === 'recent') {
    list.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  } else {
    list.sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.updated_at) - new Date(a.updated_at));
  }

  const topSix = list.slice(0, 6);
  if (topSix.length === 0) {
    grid.innerHTML =
      currentSort === 'live'
        ? '<p class="mono">No repositories have a live homepage URL set in GitHub repo settings.</p>'
        : '<p class="mono">No public repositories available.</p>';
    return;
  }

  for (const repo of topSix) {
    const card = document.createElement('div');
    card.className = 'repo-card';

    const cleanHome = repo.homepage ? repo.homepage.trim() : '';
    const validHome = cleanHome && /^https?:\/\//i.test(cleanHome) ? cleanHome : cleanHome ? `https://${cleanHome}` : '';

    const liveButton = validHome
      ? `<a href="${validHome}" target="_blank" rel="noopener noreferrer" class="live-pill">↗ LIVE</a>`
      : '';

    const topicsHtml =
      Array.isArray(repo.topics) && repo.topics.length > 0
        ? `<div class="topic-row">${repo.topics
            .slice(0, 4)
            .map((t) => `<span class="topic-chip">#${t}</span>`)
            .join('')}</div>`
        : '';

    const langBadge = repo.language
      ? `<span><span class="swatch" style="background:${getColor(repo.language)}"></span> ${repo.language}</span>`
      : `<span>DOCS / CONFIG</span>`;

    card.innerHTML = `
      <div>
        <div class="repo-head">
          <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" class="repo-title">${repo.name}</a>
          ${liveButton}
        </div>
        <p class="repo-desc">${repo.description || 'No repository summary provided.'}</p>
      </div>
      ${topicsHtml}
      <div class="repo-meta">
        ${langBadge}
        <span>★ ${formatCompact(repo.stargazers_count)} · ⑂ ${formatCompact(repo.forks_count)}</span>
      </div>
    `;
    grid.appendChild(card);
  }
}

function renderVersus(primary, challenger) {
  const panel = document.getElementById('versus-panel');
  const grid = document.getElementById('versus-grid');

  if (!challenger) {
    panel.classList.add('hidden');
    return;
  }

  panel.classList.remove('hidden');
  grid.innerHTML = '';

  const pStars = primary.repos.reduce((s, r) => s + r.stargazers_count, 0);
  const cStars = challenger.repos.reduce((s, r) => s + r.stargazers_count, 0);

  const metrics = [
    { label: 'PUBLIC REPOS', a: primary.user.public_repos, b: challenger.user.public_repos },
    { label: 'FOLLOWERS', a: primary.user.followers, b: challenger.user.followers },
    { label: 'TOTAL STARS', a: pStars, b: cStars },
    {
      label: 'ACCOUNT AGE (YRS)',
      a: new Date().getFullYear() - new Date(primary.user.created_at).getFullYear(),
      b: new Date().getFullYear() - new Date(challenger.user.created_at).getFullYear()
    }
  ];

  for (const m of metrics) {
    const box = document.createElement('div');
    box.className = 'vs-metric';
    box.innerHTML = `
      <span class="vs-title">${m.label}</span>
      <div class="vs-row ${m.a >= m.b ? 'vs-winner' : ''}">
        <span>@${primary.user.login}</span>
        <span>${formatCompact(m.a)}</span>
      </div>
      <div class="vs-row ${m.b > m.a ? 'vs-winner' : ''}">
        <span>@${challenger.user.login}</span>
        <span>${formatCompact(m.b)}</span>
      </div>
    `;
    grid.appendChild(box);
  }
}

async function runInspection() {
  const primaryHandle = usernameInput.value.trim();
  const challengerHandle = compareMode ? compareInput.value.trim() : '';
  if (!primaryHandle) return;

  showLoading();

  try {
    const primaryBundle = await fetchUserBundle(primaryHandle);
    const challengerBundle = challengerHandle ? await fetchUserBundle(challengerHandle) : null;

    currentUser = primaryBundle.user;
    currentRepos = primaryBundle.repos;
    currentEvents = primaryBundle.events;

    renderDossier(currentUser, currentRepos);
    renderActivityPulse(currentEvents);
    renderTopology(currentRepos);
    renderCompanyRecommendations(currentUser, currentRepos);
    renderRepos(currentRepos);
    renderVersus(primaryBundle, challengerBundle);

    const url = new URL(window.location);
    url.searchParams.set('user', currentUser.login);
    window.history.replaceState({}, '', url);

    loadingPanel.classList.add('hidden');
    errorPanel.classList.add('hidden');
    workspace.classList.remove('hidden');
  } catch (err) {
    if (err && err.code) {
      showError(err.code, err.title, err.desc);
    } else {
      showError('ERR_NETWORK', 'Network Failure', 'Could not reach api.github.com. Check your internet connection.');
    }
  } finally {
    fetchBtn.disabled = false;
  }
}

// Copy Markdown Snippet for GitHub Profile README
document.getElementById('copy-md-btn').addEventListener('click', async (e) => {
  if (!currentUser) return;
  const btn = e.currentTarget;
  const totalStars = currentRepos.reduce((s, r) => s + r.stargazers_count, 0);
  const topRepos = [...currentRepos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 3)
    .map((r) => `[${r.name}](${r.html_url})`)
    .join(' • ');

  const markdown = `### DEV/CARD — [@${currentUser.login}](${currentUser.html_url})
| Archetype | Public Repos | Followers | Total Stars |
| :--- | :---: | :---: | :---: |
| **${computeArchetype(currentUser, currentRepos)}** | ${currentUser.public_repos} | ${currentUser.followers} | ${totalStars} |

**Featured Projects:** ${topRepos || 'N/A'}`;

  try {
    await navigator.clipboard.writeText(markdown);
    btn.textContent = 'COPIED!';
    setTimeout(() => (btn.textContent = 'COPY MD'), 1600);
  } catch {
    btn.textContent = 'ERR';
  }
});

// Download PNG Card (Red & Black Theme)
document.getElementById('download-card-btn').addEventListener('click', () => {
  if (!currentUser) return;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(46, 46, 275, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(computeArchetype(currentUser, currentRepos), 58, 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px sans-serif';
  ctx.fillText(currentUser.name || currentUser.login, 46, 138);

  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`@${currentUser.login}`, 46, 174);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '20px sans-serif';
  const bioLine = (currentUser.bio || 'Building software in public on GitHub.').slice(0, 68);
  ctx.fillText(bioLine, 46, 224);

  const totalStars = currentRepos.reduce((s, r) => s + r.stargazers_count, 0);
  const stats = [
    ['REPOS', formatCompact(currentUser.public_repos)],
    ['FOLLOWERS', formatCompact(currentUser.followers)],
    ['STARS', formatCompact(totalStars)]
  ];

  stats.forEach(([label, val], idx) => {
    const x = 46 + idx * 270;
    ctx.fillStyle = '#18181d';
    ctx.fillRect(x, 275, 245, 120);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 275, 245, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px sans-serif';
    ctx.fillText(val, x + 20, 332);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(label, x + 20, 368);
  });

  const link = document.createElement('a');
  link.download = `devcard-${currentUser.login}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

toggleCompareBtn.addEventListener('click', () => {
  compareMode = !compareMode;
  compareGroup.classList.toggle('hidden', !compareMode);
  toggleCompareBtn.textContent = compareMode ? '− SINGLE' : '+ VS MODE';
  if (!compareMode) compareInput.value = '';
});

document.querySelectorAll('.sort-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentSort = btn.dataset.sort;
    renderRepos(currentRepos);
  });
});

document.querySelectorAll('.preset-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    usernameInput.value = chip.dataset.user;
    runInspection();
  });
});

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  runInspection();
});

window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const initialUser = params.get('user') || 'shruti836';
  usernameInput.value = initialUser;
  runInspection();
});
