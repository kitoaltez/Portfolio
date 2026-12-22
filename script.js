const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- Mobile Navigation ---------- */
const menuButton = document.querySelector('.menu-btn');
const header = document.querySelector('.site-header');
const nav = document.querySelector('.site-nav');
const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));

const setMenuOpen = (open) => {
  if (!menuButton || !nav) {
    return;
  }

  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
};

if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    setMenuOpen(!nav.classList.contains('open'));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('click', (event) => {
    if (nav.classList.contains('open') && header && !header.contains(event.target) && !nav.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenuOpen(false);
      menuButton.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 820 && nav.classList.contains('open')) {
      setMenuOpen(false);
    }
  }, { passive: true });
}

/* ---------- Active Nav, Progress Bar & Tagline (rAF-throttled) ---------- */
const progressBar = document.querySelector('.scroll-progress-bar');
const trackedSections = Array.from(document.querySelectorAll('main section[id]'));
const parallaxNodes = Array.from(document.querySelectorAll('[data-parallax]'));
const accentWords = new Set(['maintainable', 'accessible', 'interactive']);

let scrollTicking = false;
let taglineWordNodes = [];

const setActiveNavLink = (sectionId) => {
  navLinks.forEach((link) => {
    const isActive = Boolean(sectionId) && link.getAttribute('href') === `#${sectionId}`;
    if (isActive) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  });
};

const runScrollFrame = () => {
  scrollTicking = false;

  const scrollY = window.scrollY || window.pageYOffset;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

  if (progressBar) {
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  if (trackedSections.length > 0) {
    const anchorY = window.innerHeight * 0.35;
    let activeId = null;

    trackedSections.forEach((section) => {
      if (section.id === 'top') {
        return;
      }
      if (section.getBoundingClientRect().top <= anchorY) {
        activeId = section.id;
      }
    });

    setActiveNavLink(activeId);
  }

  if (!prefersReducedMotion.matches && window.innerWidth >= 960) {
    parallaxNodes.forEach((node) => {
      const speed = Number.parseFloat(node.getAttribute('data-parallax') || '0');
      const offset = Math.min(48, Math.max(-32, scrollY * speed));
      node.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  } else {
    parallaxNodes.forEach((node) => {
      node.style.transform = '';
    });
  }

  if (taglineWordNodes.length > 0) {
    if (prefersReducedMotion.matches) {
      taglineWordNodes.forEach((word) => word.classList.add('is-lit'));
    } else {
      const taglineEl = taglineWordNodes[0].parentElement;
      if (taglineEl) {
        const rect = taglineEl.getBoundingClientRect();
        const start = window.innerHeight * 0.88;
        const end = window.innerHeight * 0.36;
        const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
        const litCount = Math.round(progress * taglineWordNodes.length);

        taglineWordNodes.forEach((word, index) => {
          word.classList.toggle('is-lit', index < litCount);
        });
      }
    }
  }
};

const requestScrollUpdate = () => {
  if (!scrollTicking) {
    scrollTicking = true;
    window.requestAnimationFrame(runScrollFrame);
  }
};

/* ---------- Tagline Word Setup ---------- */
const taglineElement = document.querySelector('[data-tagline-reveal]');
if (taglineElement) {
  const rawText = taglineElement.textContent.trim().replace(/\s+/g, ' ');
  const words = rawText.split(' ');
  taglineElement.textContent = '';

  taglineWordNodes = words.map((word, index) => {
    const span = document.createElement('span');
    span.className = 'word';
    const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '');
    if (accentWords.has(cleanWord)) {
      span.classList.add('is-accent');
    }
    if (prefersReducedMotion.matches) {
      span.classList.add('is-lit');
    }
    span.textContent = word;
    taglineElement.appendChild(span);
    if (index < words.length - 1) {
      taglineElement.appendChild(document.createTextNode(' '));
    }
    return span;
  });
}

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate, { passive: true });
if (typeof prefersReducedMotion.addEventListener === 'function') {
  prefersReducedMotion.addEventListener('change', requestScrollUpdate);
}
runScrollFrame();

/* ---------- Stagger Fade-Up Reveals ---------- */
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !prefersReducedMotion.matches) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('show');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -28px 0px' }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('show'));
}

/* ---------- 3D Subtle Tilt (desktop fine pointer only) ---------- */
const tiltTargets = Array.from(document.querySelectorAll('[data-tilt]'));
tiltTargets.forEach((el) => {
  const isHero = el.getAttribute('data-tilt') === 'hero';
  const maxAngle = isHero ? 6 : 2.5;

  el.addEventListener('pointermove', (event) => {
    if (prefersReducedMotion.matches || !finePointerQuery.matches) {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }

    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 2 * maxAngle;
    const rotateX = (0.5 - py) * 2 * maxAngle;

    el.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    if (isHero) {
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    }
  });

  el.addEventListener('pointerleave', () => {
    el.style.transform = '';
  });
});

/* ---------- Project Filter ---------- */
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
const projectCards = Array.from(document.querySelectorAll('.project-row'));
const filterStatus = document.querySelector('#filter-status');
const emptyState = document.querySelector('.project-empty');
const resetFilterBtn = document.querySelector('[data-reset-filter]');

const applyFilter = (category) => {
  let visibleCount = 0;

  projectCards.forEach((card) => {
    const categories = (card.getAttribute('data-category') || '').split(/\s+/);
    const shouldShow = category === 'all' || categories.includes(category);
    card.hidden = !shouldShow;
    if (shouldShow) {
      visibleCount += 1;
    }
  });

  filterButtons.forEach((btn) => {
    const isActive = btn.getAttribute('data-filter') === category;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  if (emptyState) {
    emptyState.hidden = visibleCount > 0;
  }

  if (filterStatus) {
    filterStatus.textContent =
      visibleCount === 1
        ? 'Showing 1 project.'
        : `Showing ${visibleCount} projects.`;
  }
};

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyFilter(btn.getAttribute('data-filter') || 'all');
  });
});

if (resetFilterBtn) {
  resetFilterBtn.addEventListener('click', () => applyFilter('all'));
}

/* ---------- Live GitHub Stats & Top Repos ---------- */
const GITHUB_USER = 'kitoaltez';
const ghStarsEl = document.querySelector('#gh-stars');
const ghReposEl = document.querySelector('#gh-repos');
const ghFollowersEl = document.querySelector('#gh-followers');
const ghRepoGrid = document.querySelector('#gh-repo-grid');

const renderRepoFallback = () => {
  if (!ghRepoGrid) {
    return;
  }

  ghRepoGrid.textContent = '';
  const card = document.createElement('a');
  card.className = 'repo-card glow-card repo-loading';
  card.href = `https://github.com/${GITHUB_USER}?tab=repositories`;
  card.target = '_blank';
  card.rel = 'noopener noreferrer';

  const msg = document.createElement('p');
  msg.className = 'mono-muted';
  msg.textContent = `GitHub live stats are currently unavailable. View public repositories on github.com/${GITHUB_USER} ->`;
  card.appendChild(msg);
  ghRepoGrid.appendChild(card);
};

const loadGitHubData = async () => {
  if (!ghRepoGrid) {
    return;
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USER}`),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`)
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error('GitHub API request failed');
    }

    const user = await userRes.json();
    const repos = await reposRes.json();

    if (!Array.isArray(repos)) {
      throw new Error('Unexpected GitHub response');
    }

    const totalStars = repos.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);

    if (ghStarsEl) {
      ghStarsEl.textContent = String(totalStars);
    }
    if (ghReposEl) {
      ghReposEl.textContent = String(user.public_repos ?? repos.length);
    }
    if (ghFollowersEl) {
      ghFollowersEl.textContent = String(user.followers ?? 0);
    }

    const topRepos = repos
      .filter((repo) => !repo.fork)
      .sort((a, b) => {
        const starDiff = (b.stargazers_count || 0) - (a.stargazers_count || 0);
        if (starDiff !== 0) {
          return starDiff;
        }
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      })
      .slice(0, 3);

    ghRepoGrid.textContent = '';
    if (topRepos.length === 0) {
      renderRepoFallback();
      return;
    }

    topRepos.forEach((repo) => {
      const link = document.createElement('a');
      link.className = 'repo-card glow-card';
      link.href = repo.html_url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      const top = document.createElement('div');
      top.className = 'repo-card-top';

      const name = document.createElement('span');
      name.className = 'repo-name';
      name.textContent = repo.name;

      const stars = document.createElement('span');
      stars.className = 'repo-stars';
      stars.textContent = `* ${repo.stargazers_count || 0}`;

      top.appendChild(name);
      top.appendChild(stars);

      const desc = document.createElement('p');
      desc.className = 'repo-desc';
      desc.textContent = repo.description || 'Public repository on GitHub.';

      const lang = document.createElement('span');
      lang.className = 'repo-lang';
      lang.textContent = repo.language || 'Code';

      link.appendChild(top);
      link.appendChild(desc);
      link.appendChild(lang);
      ghRepoGrid.appendChild(link);
    });
  } catch {
    renderRepoFallback();
  }
};

loadGitHubData();

/* ---------- Interactive Case Study Dialog ---------- */
const caseStudies = {
  'verif-ai': {
    eyebrow: '// FEATURED CAPSTONE',
    title: 'Verif-AI: AI Powered Scam Detection Platform',
    images: [
      {
        src: 'assets/verif_admin.png',
        alt: 'Verif-AI admin dashboard showing CPU, memory, disk metrics and loaded verif-ai-bert model',
        caption: 'Admin console — real-time model health & system metrics'
      },
      {
        src: 'assets/verif_detection.png',
        alt: 'Verif-AI detection interface where users paste messages or upload screenshots for analysis',
        caption: 'Detection view — message & image scam submission flow'
      },
      {
        src: 'assets/verif_landing.png',
        alt: 'Verif-AI public landing page hero section',
        caption: 'Public landing page — user onboarding & overview'
      }
    ],
    overview: 'A multi model NLP platform designed to classify more than 15 scam categories in real time while returning clear confidence scoring for users and administrators.',
    role: 'Systems Analyst & Frontend Developer',
    timeline: '2025 to Present',
    status: 'Capstone project (demo on request)',
    challenge: 'Users encounter rapidly shifting scam messages across platforms and need fast, understandable classification paired with strong authentication and administrative oversight.',
    contributions: [
      'Designed system workflows and frontend interfaces for real time scam analysis across 15+ categories',
      'Implemented JWT and MFA authentication flows with role based access control (RBAC)',
      'Integrated BCrypt password hashing, rate limiting, and audit logging considerations',
      'Built an admin dashboard to monitor detections and system activity'
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Vite', 'Python', 'Node.js', 'MongoDB'],
    github: 'https://github.com/kitoaltez'
  },
  echoes: {
    eyebrow: '// UNITY 3D & WEB3',
    title: 'Echoes of the Lighthouse',
    images: [
      {
        src: 'assets/echo_landing.png',
        alt: 'Echoes of the Lighthouse title screen showing the glowing lighthouse and menu',
        caption: 'Title screen & main menu'
      },
      {
        src: 'assets/echo_playing.png',
        alt: 'Echoes of the Lighthouse first-person gameplay with stamina bar, battery indicator, and interaction prompt',
        caption: 'First-person exploration & interaction gameplay'
      }
    ],
    overview: 'A 3D open world exploration and puzzle game combining sound based navigation, event driven storytelling, and optional Web3 digital asset ownership.',
    role: 'Unity Game Developer',
    timeline: '2025 to 2026 (3rd Year, 2nd Sem)',
    status: 'Academic project',
    challenge: 'Guiding players organically across a 3D environment without relying heavily on UI clutter while integrating inventory, shop, and wallet flows smoothly.',
    contributions: [
      'Implemented sound based navigation cues to support atmospheric exploration and puzzle solving',
      'Built custom inventory and shop systems driven by player progression',
      'Structured event driven storytelling beats across open world areas',
      'Connected MetaMask Web3 tooling for digital asset ownership concepts'
    ],
    stack: ['Unity C#', 'MetaMask', 'Web3'],
    github: 'https://github.com/kitoaltez'
  },
  registrar: {
    eyebrow: '// INSTITUTIONAL WEB PORTAL',
    title: 'RegistrarConnect',
    images: [
      {
        src: 'assets/register_web_admin_1.png',
        alt: 'RegistrarConnect web admin console showing overview stats, recent requests, and activity feed',
        caption: 'Web Admin Console — request tracking & activity feed'
      },
      {
        src: 'assets/register_web_admin_2.png',
        alt: 'RegistrarConnect web student portal showing academic profile, request statuses, and upcoming appointment',
        caption: 'Web Student Portal — document status & appointments'
      },
      {
        src: 'assets/register_mobile_1.png',
        alt: 'RegistrarConnect mobile app onboarding screen',
        caption: 'Mobile app — onboarding screen'
      },
      {
        src: 'assets/register_mobile_2.png',
        alt: 'RegistrarConnect mobile app home dashboard showing pending requests, appointments, and recent activity',
        caption: 'Mobile app — student home & recent activity'
      }
    ],
    overview: 'An institutional school portal streamlining digital registrar transactions, document claiming requests, student profiles, and real time approval tracking.',
    role: 'Web & System Developer',
    timeline: '2024 to 2025 (3rd Year)',
    status: 'Academic project',
    challenge: 'Replacing manual, hard to track document requests with a transparent workflow usable by both students and registrar staff.',
    contributions: [
      'Designed student facing document request and status tracking interfaces',
      'Built admin approval dashboard views for reviewing and updating requests',
      'Organized student profile data and digital transaction workflows',
      'Paired a Vite frontend stack with Kotlin based application logic'
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Vite', 'Kotlin'],
    github: 'https://github.com/kitoaltez'
  },
  arcane: {
    eyebrow: '// 2D PIXEL RPG',
    title: 'Arcane Conquest',
    images: [
      {
        src: 'assets/arcane_title_2.png',
        alt: 'Arcane Conquest in-game pixel art title screen with Start Game, Settings, and Exit buttons',
        caption: 'In-game title screen'
      },
      {
        src: 'assets/arcane_playing.png',
        alt: 'Arcane Conquest 2D RPG gameplay scene showing a cottage, NPC, objective panel, and touch controls',
        caption: 'Gameplay — exploration, NPCs & objectives'
      },
      {
        src: 'assets/arcane_playing_2.png',
        alt: 'Arcane Conquest 2D RPG combat scene facing an enemy monster',
        caption: 'Gameplay — combat encounter'
      },
      {
        src: 'assets/arcane_map.png',
        alt: 'Arcane Conquest world map showing Adventurers Rest, Greenleaf Grove, Shadowmire, and Drakefall Keep',
        caption: 'World map — explorable regions'
      },
      {
        src: 'assets/arcane_title.png',
        alt: 'Arcane Conquest promotional key art banner',
        caption: 'Key art & promotional banner'
      }
    ],
    overview: 'A 2D pixel RPG built around world exploration, enemy and boss encounters, storyline progression, and PHP backed game data management.',
    role: 'Game & Backend Developer',
    timeline: '2022 to 2023 (2nd Year, 1st Sem)',
    status: 'Academic project',
    challenge: 'Coordinating combat mechanics, level progression, and persistent backend data inside an early multi system student game project.',
    contributions: [
      'Developed core 2D exploration, enemy behavior, and boss battle sequences in Unity C#',
      'Implemented storyline progression triggers across pixel art game scenes',
      'Connected PHP backend scripts to handle structured game data management'
    ],
    stack: ['Unity C#', 'PHP'],
    github: 'https://github.com/kitoaltez'
  }
};

const dialog = document.querySelector('#case-study-dialog');
const caseTriggers = Array.from(document.querySelectorAll('[data-case-study]'));
const closeDialogBtn = document.querySelector('.dialog-close');
const discussBtn = document.querySelector('[data-close-dialog]');
let lastFocusedElement = null;

const setActiveGalleryImage = (images, index) => {
  const item = images[index];
  if (!item) {
    return;
  }

  const img = document.querySelector('#case-image');
  const caption = document.querySelector('#case-caption');
  img.src = item.src;
  img.alt = item.alt;
  if (caption) {
    caption.textContent = `${index + 1} / ${images.length} — ${item.caption}`;
  }

  document.querySelectorAll('.case-thumb').forEach((btn, btnIndex) => {
    const isActive = btnIndex === index;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
};

const populateCaseStudy = (data) => {
  if (!data) {
    return;
  }

  document.querySelector('#case-eyebrow').textContent = data.eyebrow;
  document.querySelector('#case-title').textContent = data.title;
  document.querySelector('#case-overview').textContent = data.overview;
  document.querySelector('#case-role').textContent = data.role;
  document.querySelector('#case-timeline').textContent = data.timeline;
  document.querySelector('#case-status').textContent = data.status;
  document.querySelector('#case-challenge').textContent = data.challenge;
  document.querySelector('#case-github').href = data.github;

  const thumbs = document.querySelector('#case-thumbs');
  if (thumbs) {
    thumbs.textContent = '';
    data.images.forEach((item, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'case-thumb';
      btn.setAttribute('aria-label', `View screenshot ${index + 1}: ${item.caption}`);
      btn.setAttribute('aria-pressed', String(index === 0));

      const thumbImg = document.createElement('img');
      thumbImg.src = item.src;
      thumbImg.alt = '';
      thumbImg.loading = 'lazy';
      btn.appendChild(thumbImg);

      btn.addEventListener('click', () => setActiveGalleryImage(data.images, index));
      thumbs.appendChild(btn);
    });
  }

  setActiveGalleryImage(data.images, 0);

  const list = document.querySelector('#case-contributions');
  list.textContent = '';
  data.contributions.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    list.appendChild(li);
  });

  const stack = document.querySelector('#case-stack');
  stack.textContent = '';
  data.stack.forEach((tech) => {
    const li = document.createElement('li');
    li.textContent = tech;
    stack.appendChild(li);
  });
};

if (dialog && typeof dialog.showModal === 'function') {
  caseTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const id = trigger.getAttribute('data-case-study');
      const data = caseStudies[id];
      if (!data) {
        return;
      }

      lastFocusedElement = trigger;
      populateCaseStudy(data);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });

  if (closeDialogBtn) {
    closeDialogBtn.addEventListener('click', () => dialog.close());
  }

  if (discussBtn) {
    discussBtn.addEventListener('click', () => dialog.close());
  }

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  });
}

/* ---------- Copy Email ---------- */
const copyEmailBtn = document.querySelector('#copy-email-btn');
const copyStatus = document.querySelector('#copy-status');
let copyResetTimer = null;

if (copyEmailBtn) {
  copyEmailBtn.addEventListener('click', async () => {
    const email = copyEmailBtn.getAttribute('data-email') || '';
    if (!email) {
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const helper = document.createElement('textarea');
        helper.value = email;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }

      if (copyStatus) {
        copyStatus.textContent = `Copied ${email} to clipboard.`;
      }
      copyEmailBtn.textContent = 'Email copied';
    } catch {
      if (copyStatus) {
        copyStatus.textContent = `Could not copy automatically. Email: ${email}`;
      }
    }

    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      copyEmailBtn.textContent = 'Copy email';
    }, 2600);
  });
}

/* ---------- Footer Year ---------- */
const yearNode = document.querySelector('#year');
if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}
