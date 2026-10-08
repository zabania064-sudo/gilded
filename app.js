/* ============ GILDED — app.js ============ */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const fmt$ = (n) => '$' + n.toLocaleString('en-US');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Lot state (single source of truth) ---------- */
  const lots = {};
  $$('.lot').forEach((card) => {
    const id = card.dataset.lot;
    lots[id] = {
      bid: parseInt(card.dataset.bid, 10),
      increment: parseInt(card.dataset.increment, 10),
      title: $('.lot-body h3', card).textContent.trim(),
      bids: 8 + (parseInt(id, 10) * 3),
      card: card,
      valEl: $('.bid-val', card),
    };
  });
  // Spotlight mirrors lot 1
  const spotBidEl = $('#spotBid');
  const spotBidsEl = $('#spotBids');
  const spotBtn = $('#spotBidBtn');
  const historyEl = $('#bidHistory');
  const heroBidCount = $('#heroBidCount');
  let heroBids = 148;

  const PADDLES = ['Paddle 214', 'Paddle 087', 'Paddle 156', 'Paddle 302', 'Paddle 119', 'Paddle 268'];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- Toast ---------- */
  const toast = $('#toast');
  let toastTimer = null;
  function showToast(html) {
    toast.innerHTML = html;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => { toast.hidden = true; }, 400);
    }, 3200);
  }

  /* ---------- Bidding ---------- */
  function renderLot(id) {
    const lot = lots[id];
    lot.valEl.textContent = fmt$(lot.bid);
    lot.valEl.classList.remove('bump');
    void lot.valEl.offsetWidth; // restart animation
    lot.valEl.classList.add('bump');
    if (id === '1') {
      spotBidEl.textContent = fmt$(lot.bid);
      spotBidEl.classList.remove('bump');
      void spotBidEl.offsetWidth;
      spotBidEl.classList.add('bump');
      spotBidsEl.textContent = lot.bids + ' bids placed';
      spotBtn.textContent = 'Place bid — ' + fmt$(lot.bid + lot.increment);
    }
  }

  function placeBid(id) {
    const lot = lots[id];
    lot.bid += lot.increment;
    lot.bids += 1;
    heroBids += 1;
    heroBidCount.textContent = heroBids;
    renderLot(id);
    if (id === '1') {
      const li = document.createElement('li');
      li.innerHTML = '<strong>' + fmt$(lot.bid) + '</strong><span>' + pick(PADDLES) + ' · You</span><time>just now</time>';
      historyEl.prepend(li);
      while (historyEl.children.length > 6) historyEl.lastChild.remove();
    }
    showToast('Bid placed on <strong>' + lot.title + '</strong> — ' + fmt$(lot.bid) + '. You are the highest bidder.');
  }

  $$('.place-bid').forEach((btn) => {
    btn.addEventListener('click', () => placeBid(btn.closest('.lot').dataset.lot));
  });
  spotBtn.addEventListener('click', () => placeBid('1'));

  /* ---------- Countdown timers ---------- */
  const timers = [];
  $$('.time-val[data-duration-min]').forEach((el) => {
    timers.push({ el: el, end: Date.now() + parseInt(el.dataset.durationMin, 10) * 60000, kind: 'short' });
  });
  const spotEnd = Date.now() + 134 * 60000; // matches Lot 1
  const cdH = $('#cdH'), cdM = $('#cdM'), cdS = $('#cdS');

  function pad(n) { return String(n).padStart(2, '0'); }
  function tick() {
    const now = Date.now();
    timers.forEach((t) => {
      let s = Math.max(0, Math.floor((t.end - now) / 1000));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      t.el.textContent = h > 0 ? h + 'h ' + pad(m) + 'm' : m + 'm ' + pad(sec) + 's';
    });
    let s = Math.max(0, Math.floor((spotEnd - now) / 1000));
    cdH.textContent = pad(Math.floor(s / 3600));
    cdM.textContent = pad(Math.floor((s % 3600) / 60));
    cdS.textContent = pad(s % 60);
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Watchlist hearts ---------- */
  $$('.heart').forEach((btn) => {
    btn.addEventListener('click', () => {
      const active = btn.classList.toggle('is-active');
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const title = btn.closest('.lot').querySelector('h3').textContent.trim();
      showToast(active
        ? '<strong>' + title + '</strong> added to your watchlist.'
        : '<strong>' + title + '</strong> removed from your watchlist.');
    });
  });

  /* ---------- Category filter ---------- */
  const chips = $$('.chip');
  const gridEmpty = $('#gridEmpty');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      const f = chip.dataset.filter;
      let visible = 0;
      Object.values(lots).forEach((lot) => {
        const show = f === 'all' || lot.card.dataset.category === f;
        lot.card.classList.toggle('is-hidden', !show);
        if (show) visible++;
      });
      gridEmpty.hidden = visible !== 0;
    });
  });

  /* ---------- Scroll spotlight (IntersectionObserver) ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        // Warm glow highlight while the card is meaningfully in view
        e.target.classList.add('spotlit');
      } else {
        e.target.classList.remove('spotlit');
      }
    });
  }, { threshold: 0.35 });
  $$('.lot').forEach((card) => io.observe(card));

  /* ---------- Ticker: duplicate for seamless loop ---------- */
  const track = $('#tickerTrack');
  track.innerHTML += track.innerHTML;

  /* ---------- Mobile nav ---------- */
  const navToggle = $('#navToggle');
  const navMobile = $('#navMobile');
  navToggle.addEventListener('click', () => {
    const open = navMobile.hidden;
    navMobile.hidden = !open;
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('#navMobile a').forEach((a) => a.addEventListener('click', () => {
    navMobile.hidden = true;
    navToggle.setAttribute('aria-expanded', 'false');
  }));

  /* ---------- Sign-in modal ---------- */
  const backdrop = $('#modalBackdrop');
  const demoNote = $('#demoNote');
  let lastFocus = null;
  function openModal() {
    lastFocus = document.activeElement;
    demoNote.hidden = true;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    const email = $('#signInForm input[type="email"]');
    if (email) email.focus();
  }
  function closeModal() {
    backdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  $('#signInBtn').addEventListener('click', openModal);
  $('#signInBtnMobile').addEventListener('click', () => {
    navMobile.hidden = true;
    navToggle.setAttribute('aria-expanded', 'false');
    openModal();
  });
  $('#modalClose').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !backdrop.hidden) closeModal(); });
  $('#signInForm').addEventListener('submit', (e) => {
    e.preventDefault();
    demoNote.hidden = false; // honest: concept demo, no real auth
  });
  $('#modalBrowse').addEventListener('click', closeModal);

  /* ---------- Back to top ---------- */
  const toTop = $('#toTop');
  window.addEventListener('scroll', () => {
    toTop.hidden = window.scrollY < 600;
  }, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  /* ---------- Golden dust (Three.js, lazy) ---------- */
  function initDust() {
    const canvas = $('#dust');
    if (!canvas || !window.WebGLRenderingContext) return;
    import('https://unpkg.com/three@0.160.0/build/three.module.js').then((THREE) => {
      const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false });
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      camera.position.z = 8;

      const COUNT = 220;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(COUNT * 3);
      const seed = new Float32Array(COUNT);
      for (let i = 0; i < COUNT; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 22;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
        seed[i] = Math.random() * 100;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xc8a25e, size: 0.055, transparent: true, opacity: 0.65,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
      });
      const points = new THREE.Points(geo, mat);
      scene.add(points);

      function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        renderer.setSize(w, h, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      resize();
      window.addEventListener('resize', resize);

      let visible = true;
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);

      const clock = new THREE.Clock();
      (function animate() {
        requestAnimationFrame(animate);
        if (!visible) return;
        const t = clock.getElapsedTime();
        const p = geo.attributes.position.array;
        for (let i = 0; i < COUNT; i++) {
          p[i * 3 + 1] += 0.0035;                       // slow rise
          p[i * 3] += Math.sin(t * 0.4 + seed[i]) * 0.0022; // gentle sway
          if (p[i * 3 + 1] > 7) p[i * 3 + 1] = -7;      // recycle
        }
        geo.attributes.position.needsUpdate = true;
        renderer.render(scene, camera);
      })();
    }).catch(() => { /* hero stands on its own without the dust */ });
  }
  if (!reduceMotion) {
    window.addEventListener('load', () => setTimeout(initDust, 1500));
  }
})();
