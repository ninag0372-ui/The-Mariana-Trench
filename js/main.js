const DEPTH_INFO = {
  'part-1': {
    zone: 'Depth: ~1,000 ft (300 m)',
    landmark: 'About the height of the Eiffel Tower underwater.'
  },
  'part-2': {
    zone: 'Depth: ~13,000 ft (4,000 m)',
    landmark: 'Deeper than the wreck of the Titanic.'
  },
  'part-3': {
    zone: 'Depth: ~36,000 ft (11,000 m)',
    landmark: 'Deeper than Mount Everest is tall.'
  }
};

// Fade in on scroll & fade out when scrolling past, plus update depth notification & active video
function setupIntersectionObserver() {
  const sections = document.querySelectorAll('.part-section');
  const depthBox = document.getElementById('depth-notification');
  const depthZone = document.getElementById('depth-zone');
  const depthLandmark = document.getElementById('depth-landmark');
  let activeSection = null;
  let scrollStopTimer = null;

  function pauseAllVideos(exceptVideo) {
    document.querySelectorAll('.part-bg-video').forEach((vid) => {
      if (vid !== exceptVideo && !vid.paused) {
        vid.pause();
      }
    });
  }

  const observerOptions = {
    root: null,
    rootMargin: '-10% 0px -10% 0px',
    threshold: 0.2
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        activeSection = entry.target;
        const info = DEPTH_INFO[entry.target.id];
        if (depthBox && info) {
          depthZone.textContent = info.zone;
          depthLandmark.textContent = info.landmark;
          depthBox.classList.add('is-visible');
        }
      } else {
        entry.target.classList.remove('is-visible');
        const vid = entry.target.querySelector('.part-bg-video');
        if (vid && !vid.paused) {
          vid.pause();
        }
        if (activeSection === entry.target) {
          activeSection = null;
        }
      }
    });

    // Hide notification if no part section is currently visible (e.g. back at hero)
    const visibleSection = Array.from(sections).find((sec) => sec.classList.contains('is-visible'));
    if (visibleSection) {
      activeSection = visibleSection;
    } else {
      activeSection = null;
      pauseAllVideos(null);
      if (depthBox) {
        depthBox.classList.remove('is-visible');
      }
    }
  }, observerOptions);

  sections.forEach((sec) => observer.observe(sec));

  // Ensure all section videos preload metadata and stay paused for smooth scroll scrubbing
  document.querySelectorAll('.part-bg-video').forEach((vid) => {
    vid.pause();
    if (vid.readyState === 0) {
      vid.load();
    }
  });

  let ticking = false;

  // Scrub each section's video from start (0%) to end (100%) based on scroll position
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        sections.forEach((sec) => {
          const vid = sec.querySelector('.part-bg-video');
          if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;

          const rect = sec.getBoundingClientRect();
          const total = sec.offsetHeight;
          const progress = Math.min(Math.max((window.innerHeight * 0.5 - rect.top) / total, 0), 1);
          vid.currentTime = progress * vid.duration;
        });
        ticking = false;
      });
    },
    { passive: true }
  );
}

// Load creature details from local JSON and wire up inline expanding info panels
function setupCreatureModal() {
  const creatureMap = {};
  let activeRow = null;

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

  function closeActiveRow() {
    if (activeRow) {
      activeRow.classList.remove('is-expanded');
      activeRow = null;
    }
  }

  function toggleRow(row, creatureName, modelBox) {
    if (activeRow === row) {
      closeActiveRow();
      return;
    }

    closeActiveRow();

    const fallbackDesc = row.querySelector('.creature-desc')?.textContent.trim() || '';
    const info = creatureMap[creatureName] || {
      name: creatureName,
      scientificName: '',
      info: fallbackDesc,
      funFact: ''
    };

    let panel = modelBox.querySelector('.inline-info-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'inline-info-panel';
      panel.innerHTML = `
        <button type="button" class="inline-panel-close" aria-label="Close details">&times;</button>
        <h3 class="inline-panel-title"></h3>
        <p class="inline-panel-scientific"></p>
        <p class="inline-panel-desc"></p>
        <p class="inline-panel-fact"></p>
      `;
      panel.querySelector('.inline-panel-close').addEventListener('click', (e) => {
        e.stopPropagation();
        closeActiveRow();
      });
      panel.addEventListener('click', (e) => e.stopPropagation());
      modelBox.appendChild(panel);
    }

    panel.querySelector('.inline-panel-title').textContent = info.name;
    panel.querySelector('.inline-panel-scientific').textContent = info.scientificName || '';
    panel.querySelector('.inline-panel-desc').textContent = info.info || '';
    panel.querySelector('.inline-panel-fact').textContent = info.funFact ? `Fun Fact: ${info.funFact}` : '';

    // Force reflow before adding .is-expanded so newly created panels animate smoothly
    void panel.offsetWidth;
    row.classList.add('is-expanded');
    activeRow = row;
  }

  // Wrap each creature's description in a bubble info box and expand inline on model click
  document.querySelectorAll('.creature-row').forEach((row) => {
    const modelBox = row.querySelector('.creature-model-box');
    const nameHeading = row.querySelector('.creature-name');
    const descEl = row.querySelector('.creature-desc');

    if (nameHeading) {
      const creatureName = nameHeading.textContent.trim();

      if (descEl && !descEl.parentElement.classList.contains('creature-info-box')) {
        const infoBox = document.createElement('div');
        infoBox.className = 'creature-info-box';
        descEl.parentNode.insertBefore(infoBox, descEl);
        infoBox.appendChild(descEl);
      }

      if (modelBox) {
        modelBox.addEventListener('click', () => toggleRow(row, creatureName, modelBox));
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeActiveRow();
    }
  });
}

// Cursor glow that follows the pointer and grows stronger in deeper water
function setupCursorGlow() {
  const glow = document.getElementById('cursor-glow');
  if (!glow) return;

  function updateGlowIntensity() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
    // Subtle near the surface (0.12), more prominent in the deep (0.75)
    glow.style.opacity = (0.12 + progress * 0.63).toFixed(2);
  }

  document.addEventListener('mousemove', (e) => {
    glow.style.left = `${e.clientX}px`;
    glow.style.top = `${e.clientY}px`;
  });

  window.addEventListener('scroll', updateGlowIntensity, { passive: true });
  updateGlowIntensity();
}

// Bubble trail on mouse move; water ripple on click or when mouse is idle
function setupWaterRipples() {
  let lastBubbleTime = 0;
  let idleTimeout = null;
  let idleInterval = null;
  let lastX = window.innerWidth / 2;
  let lastY = window.innerHeight / 2;

  function spawnRipple(x, y) {
    const ripple = document.createElement('span');
    ripple.className = 'water-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  }

  function spawnBubble(x, y) {
    const bubble = document.createElement('span');
    bubble.className = 'bubble-trail';
    const size = 6 + Math.random() * 8;
    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubble.style.left = `${x + (Math.random() - 0.5) * 10}px`;
    bubble.style.top = `${y + (Math.random() - 0.5) * 10}px`;
    document.body.appendChild(bubble);
    bubble.addEventListener('animationend', () => bubble.remove(), { once: true });
  }

  function resetIdleTimers() {
    clearTimeout(idleTimeout);
    clearInterval(idleInterval);
    idleTimeout = setTimeout(() => {
      spawnRipple(lastX, lastY);
      idleInterval = setInterval(() => {
        spawnRipple(lastX, lastY);
      }, 1800);
    }, 600);
  }

  document.addEventListener('click', (e) => {
    spawnRipple(e.clientX, e.clientY);
  });

  document.addEventListener('mousemove', (e) => {
    lastX = e.clientX;
    lastY = e.clientY;
    resetIdleTimers();

    const now = Date.now();
    if (now - lastBubbleTime > 50) {
      lastBubbleTime = now;
      spawnBubble(e.clientX, e.clientY);
    }
  });
}

// Initialize scroll observer, modal, cursor glow, water ripples, and smooth scroll button
document.addEventListener('DOMContentLoaded', () => {
  setupIntersectionObserver();
  setupCreatureModal();
  setupCursorGlow();
  setupWaterRipples();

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
