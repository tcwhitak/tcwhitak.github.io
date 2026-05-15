---
---
(function () {
  const card = document.getElementById('card');
  const qrMount = document.getElementById('qr');
  const frontFace = document.querySelector('.card__face--front');
  const backFace = document.querySelector('.card__face--back');
  if (!card) return;

  // ---- QR code: switches between the vCard contents and the page URL ----
  const vcfUrl = {{ '/' | append: site.vcard.filename | relative_url | jsonify }};
  const scanLabel = document.getElementById('scan-label');
  const modeButtons = document.querySelectorAll('[data-qr-mode]');

  const LABELS = {
    vcard: 'Scan to save my contact',
    url:   'Scan to visit my site',
  };

  function getStoredMode() {
    try { return localStorage.getItem('qr-mode') || 'vcard'; }
    catch (e) { return 'vcard'; }
  }
  function setStoredMode(m) {
    try { localStorage.setItem('qr-mode', m); } catch (e) { /* ignore */ }
  }

  let qrMode = getStoredMode();
  let vcardText = null;

  function renderQR(payload) {
    if (typeof qrcode !== 'function' || !qrMount) return;
    const qr = qrcode(0, 'L');
    qr.addData(payload);
    qr.make();
    qrMount.innerHTML = qr.createSvgTag({ scalable: true, margin: 4 });
  }

  function siteUrl() {
    return window.location.origin + window.location.pathname;
  }

  function applyQRMode() {
    modeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.qrMode === qrMode)));
    if (scanLabel) scanLabel.textContent = LABELS[qrMode] || LABELS.vcard;

    if (qrMode === 'url') {
      renderQR(siteUrl());
      return;
    }
    if (vcardText) {
      renderQR(vcardText);
    } else {
      fetch(vcfUrl, { cache: 'no-store' })
        .then(r => r.ok ? r.text() : Promise.reject(r.status))
        .then(t => { vcardText = t; if (qrMode === 'vcard') renderQR(t); })
        .catch(() => renderQR(siteUrl()));
    }
  }

  if (qrMount) applyQRMode();

  modeButtons.forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const m = btn.dataset.qrMode;
    if (m === qrMode) return;
    qrMode = m;
    setStoredMode(m);
    applyQRMode();
  }));

  // ---- Flip ------------------------------------------------------------------
  const flipBtns = card.querySelectorAll('[data-flip]');
  const flipper = card.querySelector('.card__flipper');

  // We measure both faces and pin the flipper's min-height to the visible face's
  // height (front or back). Pinning to an explicit numeric value — rather than
  // letting min-height start at 0 and "catch up" — means every pixel of the
  // transition is visible and stays synchronized with the rotation.
  const heights = { front: 0, back: 0 };

  function measureHeights() {
    if (frontFace) heights.front = frontFace.offsetHeight;
    if (backFace) {
      const s = backFace.style;
      const saved = { position: s.position, inset: s.inset, transform: s.transform, visibility: s.visibility };
      s.position = 'static';
      s.inset = 'auto';
      s.transform = 'none';
      s.visibility = 'hidden';
      heights.back = backFace.offsetHeight;
      s.position = saved.position;
      s.inset = saved.inset;
      s.transform = saved.transform;
      s.visibility = saved.visibility;
    }
  }

  function applyHeight(skipTransition) {
    if (!flipper) return;
    const target = card.classList.contains('is-flipped') ? heights.back : heights.front;
    if (!target) return;
    if (skipTransition) {
      flipper.classList.add('no-transition');
      flipper.style.minHeight = target + 'px';
      // Force reflow so the no-transition class actually takes effect before we remove it.
      flipper.offsetHeight; // eslint-disable-line no-unused-expressions
      flipper.classList.remove('no-transition');
    } else {
      flipper.style.minHeight = target + 'px';
    }
  }

  // Re-measure when the layout might have shifted.
  window.addEventListener('resize', () => {
    measureHeights();
    applyHeight(true);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureHeights();
      applyHeight(true);
    });
  }

  function setFlipped(flipped) {
    card.classList.toggle('is-flipped', flipped);
    flipBtns.forEach(b => b.setAttribute('aria-pressed', String(flipped)));
    if (frontFace) frontFace.toggleAttribute('inert', flipped);
    if (backFace)  backFace.toggleAttribute('inert', !flipped);
    applyHeight();
  }

  // Initial state: measure + pin to front height with no animation.
  measureHeights();
  applyHeight(true);
  setFlipped(false);

  flipBtns.forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setFlipped(!card.classList.contains('is-flipped'));
  }));

  // Click on empty area of the FRONT face flips to back. Background taps on the
  // back face do nothing — the user must use the X button. This avoids
  // touch-target ambiguity around the QR-mode toggle on the back.
  if (frontFace) {
    frontFace.addEventListener('click', (e) => {
      if (e.target.closest('a, button, [role="group"], input, textarea, select, label')) return;
      setFlipped(true);
    });
  }

  // Escape returns to the front.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && card.classList.contains('is-flipped')) setFlipped(false);
  });

  // ---- Pointer tilt (desktop only, subtle) ----------------------------------
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduced) return;

  const MAX_TILT = 4; // degrees
  let raf = 0;

  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width  - 0.5;
    const py = (e.clientY - r.top)  / r.height - 0.5;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      card.style.transform =
        `rotateY(${px * MAX_TILT}deg) rotateX(${-py * MAX_TILT}deg)`;
    });
  });

  card.addEventListener('pointerleave', () => {
    if (raf) cancelAnimationFrame(raf);
    card.style.transform = '';
  });
})();
