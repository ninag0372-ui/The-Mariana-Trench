// Fade in on scroll & fade out when scrolling past
function setupIntersectionObserver() {
  const sections = document.querySelectorAll('.part-section');

  const observerOptions = {
    root: null,
    rootMargin: '-10% 0px -10% 0px',
    threshold: 0.2
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      } else {
        entry.target.classList.remove('is-visible');
      }
    });
  }, observerOptions);

  sections.forEach((sec) => observer.observe(sec));
}

// Load creature details from local JSON and wire up the popup modal
function setupCreatureModal() {
  const modal = document.getElementById('creature-modal');
  const closeBtn = document.getElementById('modal-close');
  const nameEl = document.getElementById('modal-name');
  const sciEl = document.getElementById('modal-scientific');
  const descEl = document.getElementById('modal-desc');
  const factEl = document.getElementById('modal-fact');

  if (!modal) return;

  const creatureMap = {};

  fetch('./data/content.json')
    .then((response) => response.json())
    .then((data) => {
      if (Array.isArray(data.parts)) {
        data.parts.forEach((part) => {
          part.creatures.forEach((creature) => {
            creatureMap[creature.name] = creature;
          });
        });
      }
    })
    .catch((error) => {
      console.error('Error loading creature details:', error);
    });

  function openModal(creatureName) {
    const info = creatureMap[creatureName];
    if (!info) return;

    nameEl.textContent = info.name;
    sciEl.textContent = info.scientificName || '';
    descEl.textContent = info.info || '';
    factEl.textContent = info.funFact || '';

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  // Open modal when clicking any creature model box
  document.querySelectorAll('.creature-row').forEach((row) => {
    const modelBox = row.querySelector('.creature-model-box');
    const nameHeading = row.querySelector('.creature-name');
    if (modelBox && nameHeading) {
      modelBox.addEventListener('click', () => {
        openModal(nameHeading.textContent.trim());
      });
    }
  });

  // Close on X button, backdrop click, or Escape key
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

// Cursor glow that follows the mouse and grows brighter with scroll depth
function setupCursorGlow() {
  const glow = document.getElementById('cursor-glow');
  if (!glow) return;

  function updateGlowOpacity() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
    // Subtle near the surface (0.15), more prominent in the deep (1.0)
    glow.style.opacity = (0.15 + progress * 0.85).toFixed(2);
  }

  document.addEventListener('mousemove', (e) => {
    glow.style.left = `${e.clientX}px`;
    glow.style.top = `${e.clientY}px`;
  });

  window.addEventListener('scroll', updateGlowOpacity, { passive: true });
  updateGlowOpacity();
}

// Hide the continuous vertical spine behind each .part-header with a smooth fade
function updateSpineMask() {
  const container = document.getElementById('parts-container');
  const spine = container ? container.querySelector('.timeline-spine') : null;
  if (!container || !spine) return;

  const containerRect = container.getBoundingClientRect();
  const totalHeight = container.offsetHeight;
  if (totalHeight === 0) return;

  const stops = ['black 0px'];
  const fade = 24;

  container.querySelectorAll('.part-header').forEach((header) => {
    const rect = header.getBoundingClientRect();
    const top = rect.top - containerRect.top;
    const bottom = rect.bottom - containerRect.top;

    stops.push(`black ${Math.max(0, top - fade)}px`);
    stops.push(`transparent ${Math.max(0, top)}px`);
    stops.push(`transparent ${Math.min(totalHeight, bottom)}px`);
    stops.push(`black ${Math.min(totalHeight, bottom + fade)}px`);
  });

  stops.push(`black ${totalHeight}px`);
  const mask = `linear-gradient(to bottom, ${stops.join(', ')})`;
  spine.style.webkitMaskImage = mask;
  spine.style.maskImage = mask;
}

// Initialize scroll observer, modal, cursor glow, spine mask, and smooth scroll button
document.addEventListener('DOMContentLoaded', () => {
  setupIntersectionObserver();
  setupCreatureModal();
  setupCursorGlow();
  updateSpineMask();
  window.addEventListener('resize', updateSpineMask);

  const scrollBtn = document.getElementById('scroll-down-btn');
  if (scrollBtn) {
    scrollBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById('part-1');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }
});
