/*
 Space Explorer — script.js
 A single-file enhancement script that adds interactivity to your HTML/CSS site.

 Features implemented (step-by-step):
 1) Countdown Timer (reads #countdown[data-launch] or falls back to a default)
 2) Responsive Navbar Toggle (injects a hamburger button if missing)
 3) Theme Toggle (dark / light, remembers choice in localStorage)
 4) Mission Card expand/reveal (click / keyboard-accessible)
 5) Services Price Calculator (inserted dynamically into #services)
 6) Contact Form validation + localStorage "inbox"
 7) Dynamic Team Profiles generation (inserted into #about)
 8) Scroll-reveal (IntersectionObserver friendly)
 9) Random Space Fact Generator (class-based)
 10) Footer year auto-update + Konami-code easter-egg (alien mode)
 11) Planet Explorer Section (dynamic planet preview + info)
*/

document.addEventListener('DOMContentLoaded', () => {

  /* -------------------------
     Utility helpers
     ------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function createEl(tag = 'div', opts = {}) {
    const el = document.createElement(tag);
    if (opts.id) el.id = opts.id;
    if (opts.class) el.className = opts.class;
    if (opts.html) el.innerHTML = opts.html;
    if (opts.text) el.textContent = opts.text;
    if (opts.attrs) {
      Object.entries(opts.attrs).forEach(([k, v]) => el.setAttribute(k, v));
    }
    return el;
  }

  function showToast(message, {timeout = 4000} = {}) {
    const containerId = 'se-toast-container';
    let container = document.getElementById(containerId);
    if (!container) {
      container = createEl('div', {id: containerId, class: 'se-toast-container'});
      document.body.appendChild(container);
    }
    const t = createEl('div', {class: 'se-toast', text: message});
    container.appendChild(t);
    setTimeout(() => {
      t.classList.add('se-toast--hide');
      setTimeout(() => t.remove(), 400);
    }, timeout);
  }

  /* -------------------------
     1) Countdown Timer
     ------------------------- */
  (function initCountdown() {
    const timerEl = $('#timer');
    const countdownWrapper = $('#countdown');
    if (!timerEl || !countdownWrapper) return;

    const dataLaunch = countdownWrapper.dataset.launch;
    let launchDate = dataLaunch ? new Date(dataLaunch) : new Date('2025-12-01T10:00:00');

    if (isNaN(launchDate)) {
      const now = Date.now();
      launchDate = new Date(now + 1000 * 60 * 60 * 24 * 30);
    }

    function formatTime(ms) {
      const total = Math.max(0, Math.floor(ms / 1000));
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      return {days, hours, minutes, seconds};
    }

    function pad(n) { return String(n).padStart(2, '0'); }

    function update() {
      const diff = launchDate - new Date();
      if (diff <= 0) {
        timerEl.innerHTML = '<strong>Mission Launched 🚀</strong>';
        clearInterval(interval);
        return;
      }
      const t = formatTime(diff);
      timerEl.textContent = `${t.days}d ${pad(t.hours)}h ${pad(t.minutes)}m ${pad(t.seconds)}s`;
    }

    update();
    const interval = setInterval(update, 1000);
  })();

  /* -------------------------
     2) Navbar Toggle
     ------------------------- */
  (function initNavbarToggle() {
    const header = $('header');
    const nav = $('header nav');
    if (!header || !nav) return;

    let menuToggle = $('#menu-toggle');
    if (!menuToggle) {
      menuToggle = createEl('button', {
        id: 'menu-toggle',
        class: 'menu-toggle',
        attrs: {'aria-label': 'Toggle navigation', 'aria-expanded': 'false', 'type': 'button'},
        html: '&#9776;'
      });
      header.insertBefore(menuToggle, nav);
    }

    function setNavOpen(open) {
      document.body.classList.toggle('nav-open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    menuToggle.addEventListener('click', () => setNavOpen(!document.body.classList.contains('nav-open')));
    document.addEventListener('click', (e) => {
      if (!document.body.classList.contains('nav-open')) return;
      if (!nav.contains(e.target) && e.target !== menuToggle) setNavOpen(false);
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') setNavOpen(false); });
  })();

  /* -------------------------
     3) Theme toggle (dark / light)
     ------------------------- */
  (function initThemeToggle() {
    const header = $('header');
    if (!header) return;

    let themeBtn = $('#theme-toggle');
    if (!themeBtn) {
      themeBtn = createEl('button', {
        id: 'theme-toggle',
        class: 'theme-toggle',
        attrs: {'aria-label': 'Toggle theme', 'type': 'button'},
        text: '🌗'
      });
      header.appendChild(themeBtn);
    }

    const LS_KEY = 'spaceExplorerTheme';

    function applyTheme(theme) {
      if (theme === 'light') {
        document.documentElement.classList.add('light-mode');
        document.documentElement.classList.remove('dark-mode');
        themeBtn.textContent = '🌞';
        localStorage.setItem(LS_KEY, 'light');
      } else {
        document.documentElement.classList.add('dark-mode');
        document.documentElement.classList.remove('light-mode');
        themeBtn.textContent = '🌗';
        localStorage.setItem(LS_KEY, 'dark');
      }
    }

    const saved = localStorage.getItem(LS_KEY);
    if (saved) applyTheme(saved);
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) applyTheme('light');
    else applyTheme('dark');

    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.classList.contains('light-mode') ? 'light' : 'dark';
      applyTheme(current === 'light' ? 'dark' : 'light');
      showToast(`Theme switched to ${localStorage.getItem(LS_KEY)}`);
    });
  })();

  /* -------------------------
     4) Mission Cards
     ------------------------- */
  (function initMissionCards() {
    const cards = $$('.mission-card');
    if (!cards.length) return;

    cards.forEach((card) => {
      card.setAttribute('tabindex', '0');
      const detailsText = card.dataset.detail || card.querySelector('p')?.textContent || 'Mission details will appear here.';
      let details = card.querySelector('.mission-details');
      if (!details) {
        details = createEl('div', {class: 'mission-details', html: `<p>${detailsText}</p>`});
        details.style.display = 'none';
        card.appendChild(details);
      }

      function toggleCard(open) {
        const isOpen = card.classList.toggle('mission-open', open === undefined ? !card.classList.contains('mission-open') : !!open);
        details.style.display = isOpen ? 'block' : 'none';
      }

      card.addEventListener('click', () => toggleCard());
      card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggleCard(); } });
    });
  })();

  /* -------------------------
     5) Services Price Calculator
     ------------------------- */
  (function initServicesCalculator() {
    const servicesSection = $('#services');
    if (!servicesSection) return;

    const calc = createEl('div', {class: 'services-calculator', html: `
      <h3>Quick Price Calculator</h3>
      <div class="calc-row">
        <label>Package</label>
        <select id="se-package">
          <option value="economy">Economy (Basic)</option>
          <option value="premium">Premium (More comfort)</option>
          <option value="vip">VIP (Top-tier)</option>
        </select>
      </div>
      <div class="calc-row">
        <label>Travelers</label>
        <input id="se-travelers" type="number" min="1" value="1">
      </div>
      <div class="calc-row">
        <button id="se-calc-btn" type="button">Calculate Price</button>
      </div>
      <p id="se-calc-result" aria-live="polite"></p>
    `});

    servicesSection.insertBefore(calc, servicesSection.firstElementChild?.nextSibling || servicesSection.firstChild);

    const btn = $('#se-calc-btn');
    const pkgSel = $('#se-package');
    const trav = $('#se-travelers');
    const result = $('#se-calc-result');

    btn.addEventListener('click', () => {
      const packageType = pkgSel.value;
      const travelers = Math.max(1, Number(trav.value) || 1);
      let basePrice;
      switch (packageType) {
        case 'economy': basePrice = 50000; break;
        case 'premium': basePrice = 150000; break;
        case 'vip': basePrice = 1000000; break;
        default: basePrice = 0;
      }
      const total = basePrice * travelers;
      result.textContent = `Package: ${packageType.toUpperCase()} — ${travelers} traveler(s). Estimated total: ₹${total.toLocaleString()}`;
    });
  })();

  /* -------------------------
     6) Contact Form
     ------------------------- */
  (function initContactForm() {
    const form = $('#contact form');
    if (!form) return;

    const LS_MESSAGES = 'spaceExplorerMessages';

    function validate(name, email, message) {
      const errors = [];
      if (!name || name.trim().length < 2) errors.push('Please enter your name (2+ characters).');
      if (!email || !email.includes('@') || email.length < 6) errors.push('Please enter a valid email.');
      if (!message || message.trim().length < 10) errors.push('Message should be at least 10 characters.');
      return errors;
    }

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = form.querySelector('input[type=text]')?.value || '';
      const email = form.querySelector('input[type=email]')?.value || '';
      const message = form.querySelector('textarea')?.value || '';
      const errors = validate(name, email, message);
      form.querySelectorAll('.se-field-error').forEach(n => n.remove());

      if (errors.length) {
        errors.forEach(err => {
          const errEl = createEl('div', {class: 'se-field-error', text: err});
          form.insertBefore(errEl, form.lastElementChild);
        });
        showToast('Please fix form errors.');
        return;
      }

      const existing = JSON.parse(localStorage.getItem(LS_MESSAGES) || '[]');
      existing.push({name, email, message, date: new Date().toISOString()});
      localStorage.setItem(LS_MESSAGES, JSON.stringify(existing));

      showToast('Message saved locally. Thank you!');
      form.reset();
    });
  })();

  /* -------------------------
     7) Dynamic Team Profiles
     ------------------------- */
  (function initTeamProfiles() {
    const about = $('#about');
    if (!about) return;

    const team = [
      {name: 'Dr. Aarya Rao', role: 'Mission Commander', bio: 'Veteran astronaut & mission specialist with leadership experience.'},
      {name: 'Raj Patel', role: 'Propulsion Engineer', bio: 'Rockets, thrust curves and practical math. Loves coffee.'},
      {name: 'Meera Iyer', role: 'Life Support Lead', bio: 'Designs habitats that keep humans comfortable and alive.'}
    ];

    const container = createEl('div', {class: 'team-container', attrs: {'aria-label': 'Team members'}});
    team.forEach(member => {
      const card = createEl('article', {class: 'team-card'});
      card.innerHTML = `
        <h4 class="team-name">${member.name}</h4>
        <p class="team-role">${member.role}</p>
        <p class="team-bio">${member.bio}</p>
      `;
      container.appendChild(card);
    });
    about.appendChild(container);
  })();

  /* -------------------------
     8) Scroll reveal
     ------------------------- */
  (function initScrollReveal() {
    const revealTargets = document.querySelectorAll('[data-reveal], section, .mission-card, .service-card');
    if (!revealTargets.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('revealed');
          io.unobserve(en.target);
        }
      });
    }, {threshold: 0.12});
    revealTargets.forEach(t => io.observe(t));
  })();

  /* -------------------------
     9) Space Fact Generator
     ------------------------- */
  (function initFactGenerator() {
    const header = $('header');
    if (!header) return;

    class SpaceFactGenerator {
      constructor(facts = []) { this.facts = facts; }
      random() { return this.facts[Math.floor(Math.random() * this.facts.length)]; }
      add(fact) { this.facts.push(fact); }
    }

    const facts = new SpaceFactGenerator([
      'A day on Venus is longer than a year on Venus.',
      'There are more trees on Earth than stars in the Milky Way.',
      'Neutron stars can spin at a rate of 600 rotations per second.',
      'One spoonful of a neutron star would weigh about a billion tons on Earth.',
      'The footprints on the Moon will likely be there for 100 million years.'
    ]);

    let factBtn = $('#fact-btn');
    if (!factBtn) {
      factBtn = createEl('button', {id: 'fact-btn', class: 'fact-btn', text: 'Space Fact'});
      header.appendChild(factBtn);
    }

    factBtn.addEventListener('click', () => {
      const f = facts.random();
      showToast(f, {timeout: 7000});
    });
  })();

  /* -------------------------
     10) Footer year + Konami code
     ------------------------- */
  (function initFooterAndEasterEgg() {
    const footer = $('footer');
    if (!footer) return;

    const p = footer.querySelector('p');
    if (p) {
      const year = new Date().getFullYear();
      if (!/\d{4}/.test(p.textContent)) p.textContent = `${p.textContent} ${year}`;
      else p.textContent = p.textContent.replace(/\d{4}/, String(year));
    }

    const konami = [38,38,40,40,37,39,37,39,66,65];
    let konamiPos = 0;

    function triggerAlienMode() {
      document.body.classList.toggle('alien-mode');
      if (document.body.classList.contains('alien-mode')) {
        let overlay = document.getElementById('alien-overlay');
        if (!overlay) {
          overlay = createEl('div', {id: 'alien-overlay', class: 'alien-overlay', html: '<div class="alien-banner">👽 Alien Mode Activated!</div>'});
          document.body.appendChild(overlay);
        }
        showToast('Alien mode activated — beware the space vibes 👽');
      } else {
        const o = document.getElementById('alien-overlay'); if (o) o.remove();
        showToast('Alien mode deactivated');
      }
    }

    document.addEventListener('keydown', (ev) => {
      if (ev.keyCode === konami[konamiPos]) konamiPos++;
      else konamiPos = (ev.keyCode === konami[0]) ? 1 : 0;
      if (konamiPos === konami.length) { konamiPos = 0; triggerAlienMode(); }
    });
  })();

  /* -------------------------
     11) Planet Explorer Section
     ------------------------- */
  (function initPlanetExplorer() {
    const planetSection = document.getElementById('planets');
    if (!planetSection) return;

    const planets = [
      {name: 'Mercury', info: 'Smallest planet, closest to the Sun. A year lasts only 88 days!', img: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Mercury_in_true_color.jpg'},
      {name: 'Venus', info: 'Hottest planet with thick clouds of sulfuric acid. A day is longer than a year!', img: 'https://upload.wikimedia.org/wikipedia/commons/e/e5/Venus-real_color.jpg'},
      {name: 'Earth', info: 'Our home — the only known planet with life and liquid water on its surface.', img: 'https://upload.wikimedia.org/wikipedia/commons/9/97/The_Earth_seen_from_Apollo_17.jpg'},
      {name: 'Mars', info: 'Known as the Red Planet. Home to Olympus Mons, the tallest volcano in the Solar System.', img: 'https://upload.wikimedia.org/wikipedia/commons/0/02/OSIRIS_Mars_true_color.jpg'},
      {name: 'Jupiter', info: 'Largest planet. Its Great Red Spot is a massive storm lasting for centuries.', img: 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Jupiter.jpg'},
      {name: 'Saturn', info: 'Famous for its beautiful rings made of ice and rock particles.', img: 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Saturn_during_Equinox.jpg'},
      {name: 'Uranus', info: 'Rotates on its side — unique among all planets!', img: 'https://upload.wikimedia.org/wikipedia/commons/3/3d/Uranus2.jpg'},
      {name: 'Neptune', info: 'Farthest planet from the Sun. Has the fastest winds in the Solar System.', img: 'https://upload.wikimedia.org/wikipedia/commons/5/56/Neptune_Full.jpg'}
    ];

    const container = document.createElement('div');
    container.className = 'planet-container';

    planets.forEach(p => {
      const card = document.createElement('div');
      card.className = 'planet-card';
      card.innerHTML = `
        <img src="${p.img}" alt="${p.name}" class="planet-img">
        <h4 class="planet-name">${p.name}</h4>
        <p class="planet-info" style="display:none;">${p.info}</p>
      `;
      card.addEventListener('click', () => {
        const info = card.querySelector('.planet-info');
        const visible = info.style.display === 'block';
        info.style.display = visible ? 'none' : 'block';
        card.classList.toggle('planet-open', !visible);
      });
      container.appendChild(card);
    });

    planetSection.appendChild(container);
  })();

  /* -------------------------
     End of script
     ------------------------- */

});
