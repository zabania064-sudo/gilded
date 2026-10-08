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

    /* ---------- 3D tilt on cards ---------- */
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine && !reduceMotion) {
      $$('.lot').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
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
        if (gridEmpty) gridEmpty.hidden = visible !== 0;
        refreshRail(true);
      });
    });

    /* ---------- Gallery rail: horizontal scroll experience ----------
       Drag / swipe with momentum, snap-to-card, edge peek, hanging-wire
       progress, brass marker, dots, arrows, keyboard. Side cards get a
       subtle 3D perspective (rotateY away from center + scale + daylight
       veil); the centered card is straight-on and fully lit.            */
    const railViewport = $('#railViewport'), railTrack = $('#lotGrid'),
          railPrev = $('#railPrev'), railNext = $('#railNext'),
          railWire = $('#railWire'), railMarker = $('#railMarker'),
          railDots = $('#railDots');
    let railCards = [];
    function visibleLotCards() {
      return Object.values(lots)
        .filter((l) => !l.card.classList.contains('is-hidden'))
        .map((l) => l.card);
    }
    function nearestRailIndex() {
      if (!railCards.length || !railViewport) return 0;
      const mid = railViewport.scrollLeft + railViewport.clientWidth / 2;
      let best = 0, bestD = Infinity;
      railCards.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    }
    function scrollToRailCard(i, instant) {
      const card = railCards[Math.max(0, Math.min(railCards.length - 1, i))];
      if (!card || !railViewport) return;
      const left = card.offsetLeft - (railViewport.clientWidth - card.offsetWidth) / 2;
      railViewport.scrollTo({ left: left, behavior: (instant || reduceMotion) ? 'auto' : 'smooth' });
    }
    function buildRailDots() {
      if (!railDots) return;
      railDots.innerHTML = '';
      railCards.forEach((card, i) => {
        const lot = lots[card.dataset.lot];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rail-dot';
        b.setAttribute('aria-label', 'Go to Lot ' + card.dataset.lot + ': ' + (lot ? lot.title : ''));
        b.innerHTML = '<i aria-hidden="true"></i>';
        b.addEventListener('click', () => scrollToRailCard(i));
        railDots.appendChild(b);
      });
    }
    let railRaf = 0;
    function updateRail() {
      if (!railViewport) return;
      const max = Math.max(0, railViewport.scrollWidth - railViewport.clientWidth);
      const p = max > 0 ? Math.min(1, Math.max(0, railViewport.scrollLeft / max)) : 0;
      if (railWire && railMarker) {
        const x = p * (railWire.clientWidth - railMarker.offsetWidth);
        railMarker.style.transform = 'translateX(' + x.toFixed(1) + 'px) translateY(-50%)';
      }
      const atStart = railViewport.scrollLeft <= 4;
      const atEnd = railViewport.scrollLeft >= max - 4;
      if (railPrev) railPrev.disabled = atStart || !railCards.length;
      if (railNext) railNext.disabled = atEnd || !railCards.length;
      const ni = nearestRailIndex();
      if (railDots) Array.from(railDots.children).forEach((d, i) => {
        d.classList.toggle('is-active', i === ni);
        if (i === ni) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      // 3D perspective pass (skipped entirely under prefers-reduced-motion)
      if (!reduceMotion) {
        const vMid = railViewport.scrollLeft + railViewport.clientWidth / 2;
        const vW = Math.max(1, railViewport.clientWidth);
        railCards.forEach((card, i) => {
          const cMid = card.offsetLeft + card.offsetWidth / 2;
          const off = (cMid - vMid) / vW;
          const clamped = Math.max(-1.4, Math.min(1.4, off));
          const mag = Math.min(Math.abs(clamped), 1);
          card.style.setProperty('--rail-ry', (clamped * 16).toFixed(2) + 'deg');
          card.style.setProperty('--rail-scale', (1 - mag * 0.055).toFixed(3));
          card.style.setProperty('--rail-dim', (mag * 0.32).toFixed(2));
          card.classList.toggle('is-center', i === ni);
        });
      } else {
        railCards.forEach((card) => card.classList.remove('is-center'));
      }
    }
    function queueRailUpdate() {
      if (railRaf) return;
      railRaf = requestAnimationFrame(() => { railRaf = 0; updateRail(); });
    }
    function refreshRail(resetScroll) {
      railCards = visibleLotCards();
      buildRailDots();
      if (resetScroll && railViewport) railViewport.scrollTo({ left: 0, behavior: 'auto' });
      updateRail();
    }

    if (railViewport) {
      /* mouse / pen drag-to-scroll (touch uses native momentum scrolling) */
      let dStartX = null, dStartScroll = 0, dMoved = false;
      railViewport.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        dStartX = e.clientX; dStartScroll = railViewport.scrollLeft; dMoved = false;
        try { railViewport.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      });
      railViewport.addEventListener('pointermove', (e) => {
        if (dStartX === null) return;
        const dx = e.clientX - dStartX;
        if (!dMoved && Math.abs(dx) > 8) { dMoved = true; railViewport.classList.add('is-dragging'); }
        if (dMoved) railViewport.scrollLeft = dStartScroll - dx;
      });
      const endRailDrag = () => {
        dStartX = null;
        if (dMoved) {
          // hold the flag one tick so the capture-phase click guard below can suppress it
          setTimeout(() => { dMoved = false; railViewport.classList.remove('is-dragging'); }, 60);
        }
      };
      railViewport.addEventListener('pointerup', endRailDrag);
      railViewport.addEventListener('pointercancel', endRailDrag);
      railViewport.addEventListener('click', (e) => {
        if (dMoved) { e.preventDefault(); e.stopPropagation(); }
      }, true);

      /* wheel: horizontal intent scrolls the rail; vertical passes through to the page */
      railViewport.addEventListener('wheel', (e) => {
        const horiz = (e.shiftKey && e.deltaX === 0) ? e.deltaY : e.deltaX;
        if (horiz !== 0 && Math.abs(horiz) >= Math.abs(e.deltaY)) {
          e.preventDefault();
          railViewport.scrollLeft += horiz;
        }
      }, { passive: false });

      /* keyboard browsing */
      railViewport.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          scrollToRailCard(nearestRailIndex() + (e.key === 'ArrowRight' ? 1 : -1));
        } else if (e.key === 'Home') { e.preventDefault(); scrollToRailCard(0, true); }
        else if (e.key === 'End') { e.preventDefault(); scrollToRailCard(railCards.length - 1, true); }
      });

      railViewport.addEventListener('scroll', queueRailUpdate, { passive: true });
      window.addEventListener('resize', queueRailUpdate);
    }
    if (railPrev) railPrev.addEventListener('click', () => scrollToRailCard(nearestRailIndex() - 1));
    if (railNext) railNext.addEventListener('click', () => scrollToRailCard(nearestRailIndex() + 1));
    refreshRail(false);

    /* ---------- Scroll spotlight ---------- */
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in-view');
          e.target.classList.add('spotlit');
        } else {
          e.target.classList.remove('spotlit');
        }
      });
    }, { threshold: 0.35 });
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
