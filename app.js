/* ============ GILDED v2 — app.js ============ */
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
     LANDING — visible Three.js centerpiece: gilded frame + shards
     ================================================================ */
  function initLanding() {
    const canvas = $('#stage');
    if (!canvas || !window.WebGLRenderingContext) return;

    // Graceful static fallback: CSS gradient stays even if WebGL/three fails.
    import('https://unpkg.com/three@0.160.0/build/three.module.js').then((THREE) => {
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      } catch (e) { return; }
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.set(0, 0.8, 10);

      // Lights: warm gallery key + cool teal rim for the mid-vibrant aura
      scene.add(new THREE.AmbientLight(0x9a8a68, 0.7));
      const key = new THREE.PointLight(0xd4a94e, 60, 40);
      key.position.set(5, 5, 7);
      scene.add(key);
      const rim = new THREE.PointLight(0x2dd4bf, 22, 40);
      rim.position.set(-7, -3, 4);
      scene.add(rim);

      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.9, roughness: 0.32 });
      const goldDark = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, metalness: 0.85, roughness: 0.45 });

      // --- Gilded picture frame group ---
      const frameG = new THREE.Group();
      const ART_W = 3.1, ART_H = 3.9, BAR = 0.22, DEPTH = 0.34;
      function bar(w, h, x, y, mat) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, DEPTH), mat || goldMat);
        m.position.set(x, y, 0);
        frameG.add(m);
      }
      bar(ART_W + BAR * 2, BAR, 0, ART_H / 2 + BAR / 2);
      bar(ART_W + BAR * 2, BAR, 0, -ART_H / 2 - BAR / 2);
      bar(BAR, ART_H + BAR * 2, -ART_W / 2 - BAR / 2, 0);
      bar(BAR, ART_H + BAR * 2, ART_W / 2 + BAR / 2, 0);
      // inner liner (darker gold)
      bar(ART_W + 0.1, 0.06, 0, ART_H / 2 + 0.03, goldDark);
      bar(ART_W + 0.1, 0.06, 0, -ART_H / 2 - 0.03, goldDark);
      bar(0.06, ART_H + 0.1, -ART_W / 2 - 0.03, 0, goldDark);
      bar(0.06, ART_H + 0.1, ART_W / 2 + 0.03, 0, goldDark);

      // Painting texture inside the frame
      new THREE.TextureLoader().load('assets/paintings/portrait.jpg', (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        const art = new THREE.Mesh(
          new THREE.PlaneGeometry(ART_W, ART_H),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 })
        );
        art.position.z = -0.06;
        frameG.add(art);
      });

      frameG.position.y = 1.55;
      frameG.scale.setScalar(1.35);
      scene.add(frameG);

      // --- Floating golden shards ---
      const shards = new THREE.Group();
      const shardGeo = new THREE.TetrahedronGeometry(0.11);
      const shardMats = [
        new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.9, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x2dd4bf, metalness: 0.7, roughness: 0.4 }),
      ];
      const shardData = [];
      for (let i = 0; i < 42; i++) {
        const m = new THREE.Mesh(shardGeo, shardMats[i % 5 === 0 ? 1 : 0]);
        const a = Math.random() * Math.PI * 2;
        const r = 3.4 + Math.random() * 3.4;
        m.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 7, Math.sin(a) * r * 0.6 - 1);
        m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        const s = 0.5 + Math.random() * 1.1;
        m.scale.setScalar(s);
        shards.add(m);
        shardData.push({ m: m, sp: 0.2 + Math.random() * 0.5, ph: Math.random() * 6.28, y0: m.position.y });
      }
      scene.add(shards);

      function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        renderer.setSize(w, h, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      resize();
      window.addEventListener('resize', resize);

      let visible = true;
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);

      const mouse = { x: 0, y: 0 };
      window.addEventListener('pointermove', (e) => {
        mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });

      const clock = new THREE.Clock();
      (function animate() {
        requestAnimationFrame(animate);
        if (!visible) return;
        const t = clock.getElapsedTime();
        // Slow, stately rotation — clearly alive, never frantic
        frameG.rotation.y = Math.sin(t * 0.28) * 0.32;
        frameG.rotation.x = Math.sin(t * 0.2) * 0.06;
        frameG.position.y = 1.55 + Math.sin(t * 0.5) * 0.12;
        shardData.forEach((s) => {
          s.m.rotation.x += 0.004 * s.sp;
          s.m.rotation.y += 0.006 * s.sp;
          s.m.position.y = s.y0 + Math.sin(t * s.sp + s.ph) * 0.5;
        });
        // gentle camera parallax toward the cursor
        camera.position.x += (mouse.x * 1.1 - camera.position.x) * 0.04;
        camera.position.y += (0.8 - mouse.y * 0.7 - camera.position.y) * 0.04;
        camera.lookAt(0, 0.8, 0);
        renderer.render(scene, camera);
      })();
    }).catch(() => { /* CSS backdrop carries the landing on its own */ });
  }

  /* ================================================================
     GALLERY
     ================================================================ */
  // Painting metadata + adaptive palettes for the detail modal
  const META = {
    portrait: {
      lot: '1', title: 'Gilded Reverie', artist: 'Elena Vasquez', medium: 'Oil on canvas · 120 × 150 cm',
      desc: 'A chiaroscuro portrait that seems lit from within. Vasquez paints her sitter emerging from deep shadow, the champagne-gold shawl catching a light that isn\u2019t in the room \u2014 only in the painting.',
      palette: { accent: '#E8A87C', deep: '#C97B4A', glow: 'rgba(232,168,124,0.45)', tint: 'rgba(120,60,30,0.16)' },
    },
    landscape: {
      lot: '2', title: 'Emerald Dawn', artist: 'Marcus Chen', medium: 'Oil on linen · 90 × 120 cm',
      desc: 'Mist lifts off a green valley at first light. Chen\u2019s layered glazes give the sunrise a physical warmth \u2014 collectors describe standing in front of it as stepping outside.',
      palette: { accent: '#3DD598', deep: '#1E9E6A', glow: 'rgba(61,213,152,0.40)', tint: 'rgba(20,90,60,0.16)' },
    },
    abstract: {
      lot: '3', title: 'Auric Tides', artist: 'Yuki Tanaka', medium: 'Mixed media · 150 × 150 cm',
      desc: 'Gold and emerald strokes surge across black like a tide that never recedes. Tanaka works the canvas flat, pouring and dragging pigment until the surface holds light like water.',
      palette: { accent: '#C084FC', deep: '#9333EA', glow: 'rgba(192,132,252,0.45)', tint: 'rgba(90,40,140,0.18)' },
    },
    stilllife: {
      lot: '4', title: 'Harvest of Shadows', artist: 'Isabelle Moreau', medium: 'Oil on panel · 80 × 100 cm',
      desc: 'Peonies and figs arranged like a held breath. Moreau\u2019s still lifes are quiet dramas \u2014 every petal placed, every shadow deliberate, nothing accidental on the panel.',
      palette: { accent: '#E0655F', deep: '#B23A3A', glow: 'rgba(224,101,95,0.40)', tint: 'rgba(120,35,35,0.16)' },
    },
    seascape: {
      lot: '5', title: 'Moonlit Crossing', artist: 'James Okafor', medium: 'Oil on canvas · 100 × 140 cm',
      desc: 'A lone vessel crosses a moonlit sea. Okafor paints night water the way others paint fire \u2014 it moves. Stand close and the waves keep a rhythm you can almost hear.',
      palette: { accent: '#38BDF8', deep: '#0E7FB8', glow: 'rgba(56,189,248,0.40)', tint: 'rgba(20,70,110,0.18)' },
    },
    botanical: {
      lot: '6', title: 'Nocturne in Bloom', artist: 'Sofia Lindqvist', medium: 'Watercolor & ink · 70 × 90 cm',
      desc: 'A dark botanical study where night-blooming flowers open against ink-black paper. Lindqvist\u2019s linework is surgical; her washes are weather.',
      palette: { accent: '#A3D65C', deep: '#6FA32E', glow: 'rgba(163,214,92,0.40)', tint: 'rgba(60,100,40,0.16)' },
    },
  };

  function initGallery() {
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
    function pad(n) { return String(n).padStart(2, '0'); }
    function fmtShort(ms) {
      const s = Math.max(0, Math.floor(ms / 1000));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      return h > 0 ? h + 'h ' + pad(m) + 'm' : m + 'm ' + pad(sec) + 's';
    }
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

    /* ---------- 3D tilt on cards (the spark) ---------- */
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
      });
    });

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
          dBid = $('#detailBid'), detailTimeEl0 = $('#detailTime'),
          dBidBtn = $('#detailBidBtn'), dClose = $('#detailClose');
    let detailTimeEl = detailTimeEl0;
    let detailOpenFor = null, lastFocus = null;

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
      detailTimeEl.textContent = fmtShort(lot.timeEnd - Date.now());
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
