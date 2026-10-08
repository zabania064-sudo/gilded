/* ============ GILDED v3 — app.js ============ */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const fmt$ = (n) => '$' + n.toLocaleString('en-US');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.body.dataset.page || 'gallery';

  /* ---------- Toast (shared) ---------- */
  const toast = $('#toast');
  let toastTimer = null;
  function showToast(html) {
    if (!toast) return;
    toast.innerHTML = html;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => { toast.hidden = true; }, 400);
    }, 3200);
  }

  /* ---------- Mobile nav (shared) ---------- */
  const navToggle = $('#navToggle'), navMobile = $('#navMobile');
  if (navToggle && navMobile) {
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
  }

  /* ---------- Back to top (shared) ---------- */
  const toTop = $('#toTop');
  if (toTop) {
    window.addEventListener('scroll', () => {
      toTop.hidden = window.scrollY < 600;
    }, { passive: true });
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  }

  /* ================================================================
     LANDING — static elegant welcome (no 3D; background picture + CSS)
     ================================================================ */
  function initLanding() {
    // The landing page is fully static: gallery-hall.jpg hero, featured
    // strips, quote, stats. Toast + shared chrome above are all it needs.
  }

  /* ================================================================
     GALLERY
     ================================================================ */
  // Painting metadata + adaptive palettes for the detail modal
  const META = {
    portrait: {
      lot: '1', title: 'Gilded Reverie', artist: 'Elena Vasquez', medium: 'Oil on canvas · 120 × 150 cm',
      desc: 'A chiaroscuro portrait that seems lit from within. Vasquez paints her sitter emerging from deep shadow, the champagne-gold shawl catching a light that isn\u2019t in the room \u2014 only in the painting.',
      palette: { accent: '#E8A87C', deep: '#C97B4A', glow: 'rgba(232,168,124,0.45)', tint: 'rgba(232,168,124,0.14)' },
    },
    landscape: {
      lot: '2', title: 'Emerald Dawn', artist: 'Marcus Chen', medium: 'Oil on linen · 90 × 120 cm',
      desc: 'Mist lifts off a green valley at first light. Chen\u2019s layered glazes give the sunrise a physical warmth \u2014 collectors describe standing in front of it as stepping outside.',
      palette: { accent: '#14B8A6', deep: '#0E8A7F', glow: 'rgba(20,184,166,0.40)', tint: 'rgba(20,184,166,0.12)' },
    },
    abstract: {
      lot: '3', title: 'Auric Tides', artist: 'Yuki Tanaka', medium: 'Mixed media · 150 × 150 cm',
      desc: 'Gold and emerald strokes surge across black like a tide that never recedes. Tanaka works the canvas flat, pouring and dragging pigment until the surface holds light like water.',
      palette: { accent: '#A855F7', deep: '#7E22CE', glow: 'rgba(168,85,247,0.40)', tint: 'rgba(168,85,247,0.12)' },
    },
    stilllife: {
      lot: '4', title: 'Harvest of Shadows', artist: 'Isabelle Moreau', medium: 'Oil on panel · 80 × 100 cm',
      desc: 'Peonies and figs arranged like a held breath. Moreau\u2019s still lifes are quiet dramas \u2014 every petal placed, every shadow deliberate, nothing accidental on the panel.',
      palette: { accent: '#E0655F', deep: '#B23A3A', glow: 'rgba(224,101,95,0.40)', tint: 'rgba(224,101,95,0.12)' },
    },
    seascape: {
      lot: '5', title: 'Moonlit Crossing', artist: 'James Okafor', medium: 'Oil on canvas · 100 × 140 cm',
      desc: 'A lone vessel crosses a moonlit sea. Okafor paints night water the way others paint fire \u2014 it moves. Stand close and the waves keep a rhythm you can almost hear.',
      palette: { accent: '#0EA5E9', deep: '#0369A1', glow: 'rgba(14,165,233,0.40)', tint: 'rgba(14,165,233,0.12)' },
    },
    botanical: {
      lot: '6', title: 'Nocturne in Bloom', artist: 'Sofia Lindqvist', medium: 'Watercolor & ink · 70 × 90 cm',
      desc: 'A dark botanical study where night-blooming flowers open against ink-black paper. Lindqvist\u2019s linework is surgical; her washes are weather.',
      palette: { accent: '#84CC16', deep: '#4D7C0F', glow: 'rgba(132,204,22,0.40)', tint: 'rgba(132,204,22,0.12)' },
    },
  };

  function initGallery() {
    /* ---------- Detail modal state (declared FIRST — tick() reads these) ---------- */
    let detailOpenFor = null;
    let detailTimeEl = $('#detailTime');

    /* ---------- Lot state ---------- */
    const lots = {};
    $$('.lot').forEach((card) => {
      const id = card.dataset.lot;
      lots[id] = {
        bid: parseInt(card.dataset.bid, 10),
        increment: parseInt(card.dataset.increment, 10),
        title: $('.lot-body h3', card).textContent.trim(),
        painting: card.dataset.painting,
        bids: 8 + (parseInt(id, 10) * 3),
        card: card,
        valEl: $('.bid-val', card),
        timeEl: $('.time-val', card),
      };
    });
    const lotByPainting = {};
    Object.keys(lots).forEach((id) => { lotByPainting[lots[id].painting] = id; });

    const spotBidEl = $('#spotBid'), spotBidsEl = $('#spotBids'),
          spotBtn = $('#spotBidBtn'), historyEl = $('#bidHistory'),
          heroBidCount = $('#heroBidCount');
    let heroBids = 148;
    const PADDLES = ['Paddle 214', 'Paddle 087', 'Paddle 156', 'Paddle 302', 'Paddle 119', 'Paddle 268'];
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    /* ---------- Countdown helpers (needed by tick + modal) ---------- */
    function pad(n) { return String(n).padStart(2, '0'); }
    function fmtShort(ms) {
      const s = Math.max(0, Math.floor(ms / 1000));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      return h > 0 ? h + 'h ' + pad(m) + 'm' : m + 'm ' + pad(sec) + 's';
    }

    /* ---------- Bidding ---------- */
    function renderLot(id) {
      const lot = lots[id];
      lot.valEl.textContent = fmt$(lot.bid);
      lot.valEl.classList.remove('bump');
      void lot.valEl.offsetWidth;
      lot.valEl.classList.add('bump');
      if (detailOpenFor === id) renderDetail(id);
      if (id === '1' && spotBidEl) {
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
      if (heroBidCount) heroBidCount.textContent = heroBids;
      renderLot(id);
      if (id === '1' && historyEl) {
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
    if (spotBtn) spotBtn.addEventListener('click', () => placeBid('1'));

    /* ---------- Countdown timers ---------- */
    const timers = [];
    $$('.time-val[data-duration-min]').forEach((el) => {
      timers.push({ el: el, end: Date.now() + parseInt(el.dataset.durationMin, 10) * 60000 });
    });
    const spotEnd = Date.now() + 134 * 60000;
    const cdH = $('#cdH'), cdM = $('#cdM'), cdS = $('#cdS');
    function tick() {
      const now = Date.now();
      timers.forEach((t) => { t.el.textContent = fmtShort(t.end - now); });
      if (cdH) {
        const s = Math.max(0, Math.floor((spotEnd - now) / 1000));
        cdH.textContent = pad(Math.floor(s / 3600));
        cdM.textContent = pad(Math.floor((s % 3600) / 60));
        cdS.textContent = pad(s % 60);
      }
      if (detailOpenFor && detailTimeEl) {
        detailTimeEl.textContent = fmtShort(lots[detailOpenFor].timeEnd - now);
      }
    }
    // stash absolute end times for the detail modal
    Object.keys(lots).forEach((id) => {
      const lot = lots[id];
      const t = timers.find((x) => x.el === lot.timeEl);
      lot.timeEnd = t ? t.end : Date.now() + 3600000;
    });
    tick();
    setInterval(tick, 1000);

    /* ---------- 3D tilt on the focused ring card ---------- */
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine && !reduceMotion) {
      $$('.lot').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
          if (!card.classList.contains('is-focus')) return;
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          card.style.setProperty('--ry', (px * 11).toFixed(2) + 'deg');
          card.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        });
      });
      // Gallery hero frame reacts to the mouse too
      const heroArt = $('#gHeroArt'), tiltFrame = $('#tiltFrame');
      if (heroArt && tiltFrame) {
        heroArt.addEventListener('pointermove', (e) => {
          const r = heroArt.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          tiltFrame.style.transform =
            'rotateY(' + (-9 + px * 14).toFixed(2) + 'deg) rotateX(' + (4 - py * 10).toFixed(2) + 'deg) rotateZ(1.5deg)';
        });
        heroArt.addEventListener('pointerleave', () => { tiltFrame.style.transform = ''; });
      }
    }

    /* ---------- Watchlist hearts ---------- */
    $$('.heart').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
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
        refreshRing();
      });
    });

    /* ---------- Lot ring: circular carousel ----------
       Cards sit on a horizontal ellipse in 3D. Dragging, arrows, dots
       and keyboard rotate the ring with momentum + snap — infinite wrap,
       like spinning a carousel. Only the focused card is interactive. */
    const ringStage = $('#ringStage'), ringStack = $('#lotGrid'),
          ringPrev = $('#ringPrev'), ringNext = $('#ringNext'),
          ringDots = $('#ringDots'), ringCount = $('#ringCount');
    let ringCards = [];
    let ringIndex = 0;
    let ringOffset = 0;          // fractional offset in card units (animated live)
    let ringAnim = 0;            // rAF id for snap tweens
    let ringTweening = false;
    const TAU = Math.PI * 2;

    const wrapRel = (rel, n) => {
      let r = rel % n;
      if (r > n / 2) r -= n;
      if (r < -n / 2) r += n;
      return r;
    };
    // ring geometry follows the card width so side cards peek symmetrically
    // (wide ellipse: generous spacing, depth read via blur/dim/rotation).
    // Large screens: card caps at 600px and the stage caps at 1400px so the
    // ring stays composed on a big monitor instead of stretching wide.
    const ringGeom = () => {
      const w = window.innerWidth;
      const cardW = w < 1100 ? Math.min(w * 0.86, 460)
                  : w < 1600 ? Math.min(560, w * 0.58) : 600;
      return { A: cardW * 1.02, B: cardW * 0.78, cardW };
    };

    function setRingProps(card, s) {
      card.style.setProperty('--dx', s.x + 'px');
      card.style.setProperty('--dy', s.y + 'px');
      card.style.setProperty('--dz', s.z + 'px');
      card.style.setProperty('--rry', s.ry + 'deg');
      card.style.setProperty('--drot', '0deg');
      card.style.setProperty('--dscale', s.scale);
      card.style.setProperty('--ddim', s.dim);
      card.style.setProperty('--dop', s.op);
      card.style.setProperty('--dblur', s.blur + 'px');
    }
    function visibleLotCards() {
      return Object.values(lots)
        .filter((l) => !l.card.classList.contains('is-hidden'))
        .map((l) => l.card);
    }
    function renderRing(syncChrome) {
      const n = ringCards.length;
      if (!n) return;
      const g = ringGeom();
      ringCards.forEach((card, i) => {
        const rel = wrapRel(i - ringIndex - ringOffset, n);
        const focus = Math.abs(rel) < 0.5;
        const ang = (rel / n) * TAU;
        const x = g.A * Math.sin(ang);
        const z = -g.B * (1 - Math.cos(ang));
        const y = 30 * (1 - Math.cos(ang));          // gentle arc dip as cards recede
        const ry = (rel / n) * 360 * 0.85;           // face outward along the ring
        const depth = Math.min(1, Math.abs(rel) / (n / 2));
        const scale = 1 - 0.21 * depth;              // shallow falloff: side cards stay large
        const dim = 0.62 * depth;                    // depth read via veil…
        const blur = Math.min(6, 1.8 * Math.abs(rel)); // …and depth-of-field blur (cap 6px)
        const backHidden = Math.abs(rel) > n / 2 - 0.55;
        const op = reduceMotion ? (focus ? 1 : 0) : (backHidden ? 0 : 1);
        card.classList.toggle('is-focus', focus);
        try { card.inert = !focus; } catch (err) { /* older browsers */ }
        card.setAttribute('aria-hidden', focus ? 'false' : 'true');
        card.style.zIndex = 50 - Math.round(Math.abs(rel) * 4);
        setRingProps(card, {
          x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1),
          ry: +ry.toFixed(2), scale: +scale.toFixed(3),
          dim: +dim.toFixed(2), op, blur: +blur.toFixed(1)
        });
      });
      if (syncChrome !== false) {
        buildRingDots();
        updateRingChrome();
      }
    }
    // per-frame positioning during drag/tween (skips DOM chrome rebuilds)
    function positionRing() { renderRing(false); }
    function syncRing() { renderRing(true); }
    function buildRingDots() {
      if (!ringDots) return;
      ringDots.innerHTML = '';
      ringCards.forEach((card, i) => {
        const lot = lots[card.dataset.lot];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ring-dot';
        b.setAttribute('aria-label', 'Go to Lot ' + card.dataset.lot + ': ' + (lot ? lot.title : ''));
        b.innerHTML = '<i aria-hidden="true"></i>';
        b.addEventListener('click', () => goToRing(i));
        ringDots.appendChild(b);
      });
    }
    function updateRingChrome() {
      const n = ringCards.length;
      if (ringCount) ringCount.innerHTML = n ? '<strong>' + (ringIndex + 1) + '</strong> / ' + n : '';
      if (ringDots) Array.from(ringDots.children).forEach((d, i) => {
        d.classList.toggle('is-active', i === ringIndex);
        if (i === ringIndex) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      const few = n < 2;
      if (ringPrev) ringPrev.disabled = few;
      if (ringNext) ringNext.disabled = few;
    }
    // tween ringOffset -> target (in card units), then commit.
    // Smooth premium glide: easeOutQuint — fast start, gentle settle,
    // zero oscillation (the old easeOutBack overshoot read as wobble).
    function animateOffset(target, dur, done) {
      cancelAnimationFrame(ringAnim);
      const from = ringOffset;
      const t0 = performance.now();
      ringStack.classList.add('no-trans');
      ringTweening = true;
      const easeGlide = (t) => 1 - Math.pow(1 - t, 5);
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        ringOffset = from + (target - from) * easeGlide(t);
        positionRing();
        if (t < 1) { ringAnim = requestAnimationFrame(step); }
        else {
          ringOffset = target;
          ringStack.classList.remove('no-trans');
          ringTweening = false;
          syncRing();
          if (done) done();
        }
      };
      ringAnim = requestAnimationFrame(step);
    }
    function commitIndex(delta) {
      const n = ringCards.length;
      if (!n) return;
      ringIndex = (((ringIndex + delta) % n) + n) % n;
      ringOffset = 0;
      syncRing();
    }
    function goToRing(i) {
      const n = ringCards.length;
      if (!n) return;
      if (ringTweening) {
        // A tap during a tween must never be dropped (felt "broken" on
        // Android): settle the in-flight animation instantly, then navigate.
        cancelAnimationFrame(ringAnim);
        ringTweening = false;
        ringStack.classList.remove('no-trans');
        commitIndex(Math.round(ringOffset));
      }
      const next = (((i % n) + n) % n);
      if (next === ringIndex && ringOffset === 0) return;
      let delta = next - ringIndex;               // shortest path around the ring
      if (delta > n / 2) delta -= n;
      if (delta < -n / 2) delta += n;
      if (reduceMotion || n < 2) { commitIndex(delta); return; }
      animateOffset(delta, 460, () => commitIndex(delta));
    }
    function refreshRing() {
      cancelAnimationFrame(ringAnim);
      ringTweening = false;
      ringCards = visibleLotCards();
      ringIndex = 0;
      ringOffset = 0;
      ringStack.classList.add('no-trans');
      syncRing();
      void ringStack.offsetWidth;
      ringStack.classList.remove('no-trans');
      if (gridEmpty) gridEmpty.hidden = ringCards.length !== 0;
    }

    if (ringStage) {
      /* drag / swipe with flick velocity (touch + mouse) */
      let px0 = null, py0 = null, moved = false, lastX = 0, lastT = 0, vel = 0;
      let suppressClick = false;
      const pxPerCard = () => ringGeom().cardW * 0.75;
      ringStage.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (ringCards.length < 2) return;
        // allow interrupting a running tween: a new swipe always wins
        cancelAnimationFrame(ringAnim);
        ringTweening = false;
        ringStack.classList.add('no-trans');
        px0 = e.clientX; py0 = e.clientY; lastX = e.clientX;
        lastT = performance.now(); moved = false; vel = 0;
        try { ringStage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      });
      ringStage.addEventListener('pointermove', (e) => {
        if (px0 === null) return;
        const dx = e.clientX - px0, dy = e.clientY - py0;
        const now = performance.now();
        vel = (e.clientX - lastX) / Math.max(1, now - lastT);
        lastX = e.clientX; lastT = now;
        if (!moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.15) moved = true;
        if (moved) { ringOffset = -(dx / pxPerCard()); positionRing(); }
      });
      const endRingDrag = (e) => {
        if (px0 === null) return;
        const wasMoved = moved;
        if (performance.now() - lastT > 120) vel = 0; // stale flick
        px0 = null; moved = false;
        ringStack.classList.remove('no-trans');
        if (!wasMoved) { syncRing(); return; }
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 80);
        const ppc = pxPerCard();
        // Effortless swipe: commit at 0.25 slots (~60-70px deliberate drag),
        // strong flick projection (340) so even short quick flicks carry the
        // ring. Symmetric for both directions; taps still disambiguated.
        const raw = ringOffset + (vel * 340) / ppc;
        const target = raw >= 0 ? Math.floor(raw + 0.75) : -Math.floor(-raw + 0.75);
        if (reduceMotion) { commitIndex(target); return; }
        animateOffset(target, 420, () => commitIndex(target));
      };
      ringStage.addEventListener('pointerup', endRingDrag);
      ringStage.addEventListener('pointercancel', endRingDrag);
      // swallow the click that follows a drag so buttons don't misfire
      ringStage.addEventListener('click', (e) => {
        if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
      }, true);

      /* keyboard spin */
      ringStage.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); goToRing(ringIndex + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); goToRing(ringIndex - 1); }
        else if (e.key === 'Home') { e.preventDefault(); goToRing(0); }
        else if (e.key === 'End') { e.preventDefault(); goToRing(ringCards.length - 1); }
      });

      window.addEventListener('resize', () => syncRing());
    }
    if (ringPrev) ringPrev.addEventListener('click', () => goToRing(ringIndex - 1));
    if (ringNext) ringNext.addEventListener('click', () => goToRing(ringIndex + 1));
    refreshRing();


    /* ---------- Scroll entrance ---------- */
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add('in-view');
      });
    }, { threshold: 0.25 });
    $$('.lot').forEach((card) => io.observe(card));

    /* ---------- Painting-adaptive detail modal (signature) ---------- */
    const dBackdrop = $('#detailBackdrop'), dModal = $('#detailModal'),
          dImg = $('#detailImg'), dLotNo = $('#detailLotNo'), dTitle = $('#detailTitle'),
          dArtist = $('#detailArtist'), dDesc = $('#detailDesc'),
          dBid = $('#detailBid'),
          dBidBtn = $('#detailBidBtn'), dClose = $('#detailClose');
    let lastFocus = null;

    function renderDetail(id) {
      const lot = lots[id];
      dBid.textContent = fmt$(lot.bid);
      dBid.classList.remove('bump');
      void dBid.offsetWidth;
      dBid.classList.add('bump');
      dBidBtn.textContent = 'Place bid — ' + fmt$(lot.bid + lot.increment);
    }
    function openDetail(paintingKey) {
      const meta = META[paintingKey];
      if (!meta) return;
      const id = lotByPainting[paintingKey];
      const lot = lots[id];
      // Adaptive theme: accent colors shift to this painting's palette
      const p = meta.palette;
      dModal.style.setProperty('--pa-accent', p.accent);
      dModal.style.setProperty('--pa-deep', p.deep);
      dModal.style.setProperty('--pa-glow', p.glow);
      dModal.style.setProperty('--pa-tint', p.tint);
      dImg.src = 'assets/paintings/' + paintingKey + '.jpg';
      dImg.alt = meta.title + ' — ' + meta.artist;
      dLotNo.textContent = 'Lot ' + meta.lot + ' · ' + lot.card.dataset.category;
      dTitle.innerHTML = meta.title.replace(/ (.+)$/, ' <em>$1</em>');
      dArtist.textContent = meta.artist + ' · ' + meta.medium;
      dDesc.textContent = meta.desc;
      detailOpenFor = id;
      renderDetail(id);
      if (detailTimeEl) detailTimeEl.textContent = fmtShort(lot.timeEnd - Date.now());
      lastFocus = document.activeElement;
      dBackdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      dClose.focus();
    }
    function closeDetail() {
      dBackdrop.hidden = true;
      document.body.style.overflow = '';
      detailOpenFor = null;
      // theme reverts automatically: vars were scoped to the modal element
      if (lastFocus) lastFocus.focus();
    }
    $$('[data-detail]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openDetail(el.dataset.detail);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(el.dataset.detail); }
      });
    });
    dClose.addEventListener('click', closeDetail);
    dBackdrop.addEventListener('click', (e) => { if (e.target === dBackdrop) closeDetail(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && detailOpenFor) closeDetail();
    });
    dBidBtn.addEventListener('click', () => { if (detailOpenFor) placeBid(detailOpenFor); });

    /* ---------- Sign-in modal ---------- */
    const backdrop = $('#modalBackdrop'), demoNote = $('#demoNote');
    let sLastFocus = null;
    function openModal() {
      sLastFocus = document.activeElement;
      if (demoNote) demoNote.hidden = true;
      backdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      const email = $('#signInForm input[type="email"]');
      if (email) email.focus();
    }
    function closeModal() {
      backdrop.hidden = true;
      document.body.style.overflow = '';
      if (sLastFocus) sLastFocus.focus();
    }
    const signInBtn = $('#signInBtn'), signInBtnMobile = $('#signInBtnMobile');
    if (signInBtn) signInBtn.addEventListener('click', openModal);
    if (signInBtnMobile) signInBtnMobile.addEventListener('click', () => {
      if (navMobile) navMobile.hidden = true;
      openModal();
    });
    const modalClose = $('#modalClose');
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !backdrop.hidden) closeModal(); });
      const form = $('#signInForm');
      if (form) form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (demoNote) demoNote.hidden = false;
      });
      const browse = $('#modalBrowse');
      if (browse) browse.addEventListener('click', closeModal);
    }

    /* ---------- Ticker: duplicate for seamless loop ---------- */
    const track = $('#tickerTrack');
    if (track) track.innerHTML += track.innerHTML;
  }

  /* ============ BOOT ============ */
  if (page === 'landing') initLanding();
  else initGallery();
})();
