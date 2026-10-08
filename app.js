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

    /* ---------- 3D tilt on the focused deck card ---------- */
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
        refreshDeck();
      });
    });

    /* ---------- Card deck: shuffle-through experience ----------
       One focused card front and center; the rest fan behind it like a
       held deck of cards. Advancing flicks the top card off (deal-out)
       while the next springs forward. Swipe/drag with flick velocity,
       arrows, dots, counter, keyboard. Only the focused card is
       interactive. Wrap-around: the deck cycles endlessly.            */
    const deckStage = $('#deckStage'), deckStack = $('#lotGrid'),
          deckPrev = $('#deckPrev'), deckNext = $('#deckNext'),
          deckDots = $('#deckDots'), deckCount = $('#deckCount');
    let deckCards = [];
    let deckIndex = 0;
    let deckAnimating = false;
    let deckTimeout = 0;

    // fan positions for cards behind the focus (rel = 1..5)
    const BEHIND_SPOTS = [
      { x: 16,  y: 12, rot: 3.5,  scale: 0.965, dim: 0.10, op: 1 },
      { x: -14, y: 24, rot: -4.5, scale: 0.93,  dim: 0.20, op: 1 },
      { x: 22,  y: 36, rot: 6,    scale: 0.895, dim: 0.30, op: 1 },
      { x: -20, y: 48, rot: -7,   scale: 0.86,  dim: 0.38, op: 0.9 },
      { x: 10,  y: 60, rot: 2.5,  scale: 0.83,  dim: 0.45, op: 0 },
    ];
    const deckSpread = () => (window.innerWidth < 720 ? 0.55 : 1);

    function setDeckProps(card, s) {
      card.style.setProperty('--dx', s.x + 'px');
      card.style.setProperty('--dy', s.y + 'px');
      card.style.setProperty('--drot', s.rot + 'deg');
      card.style.setProperty('--dscale', s.scale);
      card.style.setProperty('--ddim', s.dim);
      card.style.setProperty('--dop', s.op);
    }
    function visibleLotCards() {
      return Object.values(lots)
        .filter((l) => !l.card.classList.contains('is-hidden'))
        .map((l) => l.card);
    }
    function layoutDeck() {
      const n = deckCards.length;
      const spread = deckSpread();
      deckCards.forEach((card, i) => {
        const rel = (i - deckIndex + n) % n;
        const focus = rel === 0;
        card.classList.toggle('is-focus', focus);
        card.classList.toggle('is-behind', !focus);
        try { card.inert = !focus; } catch (err) { /* older browsers */ }
        card.setAttribute('aria-hidden', focus ? 'false' : 'true');
        card.style.zIndex = focus ? 50 : 50 - rel;
        if (focus) {
          setDeckProps(card, { x: 0, y: 0, rot: 0, scale: 1, dim: 0, op: 1 });
        } else {
          const spot = BEHIND_SPOTS[Math.min(rel - 1, BEHIND_SPOTS.length - 1)];
          const hide = rel > BEHIND_SPOTS.length;
          setDeckProps(card, {
            x: +(spot.x * spread).toFixed(1),
            y: +(spot.y * spread).toFixed(1),
            rot: +(spot.rot * (spread < 1 ? 0.7 : 1)).toFixed(2),
            scale: spot.scale,
            dim: spot.dim,
            op: (reduceMotion || hide) ? 0 : spot.op,
          });
        }
      });
      buildDeckDots();
      updateDeckChrome();
    }
    function buildDeckDots() {
      if (!deckDots) return;
      deckDots.innerHTML = '';
      deckCards.forEach((card, i) => {
        const lot = lots[card.dataset.lot];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'deck-dot';
        b.setAttribute('aria-label', 'Go to Lot ' + card.dataset.lot + ': ' + (lot ? lot.title : ''));
        b.innerHTML = '<i aria-hidden="true"></i>';
        b.addEventListener('click', () => goToDeck(i));
        deckDots.appendChild(b);
      });
    }
    function updateDeckChrome() {
      const n = deckCards.length;
      if (deckCount) deckCount.innerHTML = n ? '<strong>' + (deckIndex + 1) + '</strong> / ' + n : '';
      if (deckDots) Array.from(deckDots.children).forEach((d, i) => {
        d.classList.toggle('is-active', i === deckIndex);
        if (i === deckIndex) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      const few = n < 2;
      if (deckPrev) deckPrev.disabled = few;
      if (deckNext) deckNext.disabled = few;
    }
    function goToDeck(i, dir) {
      const n = deckCards.length;
      if (!n || deckAnimating) return;
      const next = ((i % n) + n) % n;
      if (next === deckIndex) return;
      if (typeof dir === 'undefined') dir = next > deckIndex ? 1 : -1;

      if (reduceMotion) { deckIndex = next; layoutDeck(); return; }

      deckAnimating = true;
      const oldCard = deckCards[deckIndex];
      deckIndex = next;
      // flick the old top card off in the direction of travel…
      oldCard.classList.add(dir > 0 ? 'deal-out-next' : 'deal-out-prev');
      layoutDeck(); // …while the next card springs forward and the rest settle
      oldCard.style.zIndex = 60; // stay above while exiting

      clearTimeout(deckTimeout);
      deckTimeout = setTimeout(() => {
        // snap the exited card to its new back-of-deck spot while invisible
        const rel = (deckCards.indexOf(oldCard) - deckIndex + n) % n;
        oldCard.classList.add('no-trans');
        oldCard.classList.remove('deal-out-next', 'deal-out-prev');
        oldCard.style.zIndex = 50 - rel;
        void oldCard.offsetWidth;
        oldCard.classList.remove('no-trans');
        deckAnimating = false;
      }, 400);
    }
    function refreshDeck() {
      clearTimeout(deckTimeout);
      deckAnimating = false;
      deckCards = visibleLotCards();
      deckIndex = 0;
      deckStack.classList.add('no-trans');
      deckCards.forEach((c) => c.classList.remove('deal-out-next', 'deal-out-prev', 'is-dragging', 'no-trans'));
      layoutDeck();
      void deckStack.offsetWidth;
      deckStack.classList.remove('no-trans');
      if (gridEmpty) gridEmpty.hidden = deckCards.length !== 0;
    }

    if (deckStage) {
      /* swipe / drag with flick velocity (touch + mouse) */
      let dgX = null, dgY = null, dgMoved = false, lastX = 0, lastT = 0, vel = 0;
      let suppressClick = false;
      const focusCard = () => deckCards[deckIndex];
      deckStage.addEventListener('pointerdown', (e) => {
        if (deckAnimating || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const card = focusCard();
        if (!card) return;
        dgX = e.clientX; dgY = e.clientY; lastX = e.clientX;
        lastT = performance.now(); dgMoved = false; vel = 0;
        try { deckStage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      });
      deckStage.addEventListener('pointermove', (e) => {
        if (dgX === null) return;
        const dx = e.clientX - dgX, dy = e.clientY - dgY;
        const now = performance.now();
        vel = (e.clientX - lastX) / Math.max(1, now - lastT);
        lastX = e.clientX; lastT = now;
        if (!dgMoved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          dgMoved = true;
          const card = focusCard();
          if (card) card.classList.add('is-dragging');
        }
        if (dgMoved) {
          const card = focusCard();
          if (card) {
            card.style.setProperty('--dx', dx.toFixed(1) + 'px');
            card.style.setProperty('--drot', (dx * 0.045).toFixed(2) + 'deg');
          }
        }
      });
      const endDeckDrag = (e) => {
        if (dgX === null) return;
        const dx = e.clientX - dgX;
        const wasMoved = dgMoved;
        if (performance.now() - lastT > 120) vel = 0; // stale flick
        const card = focusCard();
        if (card) card.classList.remove('is-dragging');
        dgX = null; dgMoved = false;
        if (wasMoved) {
          suppressClick = true;
          setTimeout(() => { suppressClick = false; }, 80);
          if (card) {
            if (Math.abs(dx) > 90 || Math.abs(vel) > 0.45) {
              goToDeck(deckIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
            } else {
              // snap back into the deck
              card.style.setProperty('--dx', '0px');
              card.style.setProperty('--drot', '0deg');
            }
          }
        }
      };
      deckStage.addEventListener('pointerup', endDeckDrag);
      deckStage.addEventListener('pointercancel', endDeckDrag);
      // swallow the click that follows a drag so cards/buttons don't misfire
      deckStage.addEventListener('click', (e) => {
        if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
      }, true);

      /* keyboard shuffle */
      deckStage.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); goToDeck(deckIndex + 1, 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); goToDeck(deckIndex - 1, -1); }
        else if (e.key === 'Home') { e.preventDefault(); goToDeck(0, -1); }
        else if (e.key === 'End') { e.preventDefault(); goToDeck(deckCards.length - 1, 1); }
      });

      window.addEventListener('resize', () => layoutDeck());
    }
    if (deckPrev) deckPrev.addEventListener('click', () => goToDeck(deckIndex - 1, -1));
    if (deckNext) deckNext.addEventListener('click', () => goToDeck(deckIndex + 1, 1));
    refreshDeck();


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
