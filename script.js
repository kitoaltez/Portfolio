const menuButton = document.querySelector('.menu-btn');
const header = document.querySelector('.site-header');
const nav = document.querySelector('.site-nav');
const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
const revealItems = document.querySelectorAll('.reveal');
const trackedSections = Array.from(document.querySelectorAll('main section[id]'));

const setMenuOpen = (open) => {
  if (!menuButton || !nav) {
    return;
  }

  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
};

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

if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    setMenuOpen(!nav.classList.contains('open'));
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('click', (event) => {
    if (nav.classList.contains('open') && header && !header.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
}

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('show');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('show'));
}

const updateActiveSection = () => {
  if (trackedSections.length === 0) {
    return;
  }

  const firstSectionTop = trackedSections[0].getBoundingClientRect().top;
  if (firstSectionTop > window.innerHeight * 0.45) {
    setActiveNavLink(null);
    return;
  }

  const anchorY = window.innerHeight * 0.35;
  let activeId = trackedSections[0].id;

  trackedSections.forEach((section) => {
    if (section.getBoundingClientRect().top <= anchorY) {
      activeId = section.id;
    }
  });

  setActiveNavLink(activeId);
};

window.addEventListener('scroll', updateActiveSection, { passive: true });
window.addEventListener('resize', updateActiveSection, { passive: true });
updateActiveSection();

const yearNode = document.querySelector('#year');
if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}

const carousel = document.querySelector('.carousel');
const track = document.querySelector('.carousel-track');
const slides = track ? Array.from(track.children) : [];
const nextButton = document.querySelector('.next');
const prevButton = document.querySelector('.prev');
const dots = Array.from(document.querySelectorAll('.carousel-dot'));
const statusNode = document.querySelector('#carousel-status');
let currentIndex = 0;

const renderSlide = () => {
  if (!track || slides.length === 0) {
    return;
  }

  track.style.transform = `translateX(-${currentIndex * 100}%)`;

  slides.forEach((slide, index) => {
    const isActive = index === currentIndex;
    slide.classList.toggle('current-slide', isActive);
    slide.setAttribute('aria-hidden', String(!isActive));
    slide.inert = !isActive;
  });

  dots.forEach((dot, index) => {
    const isActive = index === currentIndex;
    dot.classList.toggle('active', isActive);
    dot.setAttribute('aria-selected', String(isActive));
  });

  if (statusNode) {
    statusNode.textContent = `Project ${currentIndex + 1} of ${slides.length}`;
  }
};

const goToSlide = (nextIndex) => {
  if (slides.length === 0) {
    return;
  }

  currentIndex = (nextIndex + slides.length) % slides.length;
  renderSlide();
};

if (nextButton && prevButton && slides.length > 0) {
  nextButton.addEventListener('click', () => goToSlide(currentIndex + 1));
  prevButton.addEventListener('click', () => goToSlide(currentIndex - 1));

  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => goToSlide(index));
  });

  if (carousel) {
    carousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goToSlide(currentIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goToSlide(currentIndex - 1);
      }
    });

    let touchStartX = 0;
    carousel.addEventListener(
      'touchstart',
      (event) => {
        touchStartX = event.changedTouches[0].clientX;
      },
      { passive: true }
    );

    carousel.addEventListener(
      'touchend',
      (event) => {
        const deltaX = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 45) {
          goToSlide(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      },
      { passive: true }
    );
  }

  renderSlide();
}
