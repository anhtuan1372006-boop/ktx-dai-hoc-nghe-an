/* Hi\u1ec7u \u1ee9ng CSS v\u00e0 th\u1ecb sai nh\u1eb9 cho \u1ea3nh 3D. Kh\u00f4ng t\u1ea1o canvas hay v\u00f2ng l\u1eb7p v\u1ebd n\u1ec1n. */
(function () {
  const REAL = /\/(ev_fair|ev_volley|ev_opening|mo_sport|mo_booth|mo_court|community_big)\.jpg/;
  const SKIP = /\/qr\.jpg/;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.target.isConnected) { io.unobserve(entry.target); return; }
      entry.target.classList.toggle('mx-vis', entry.isIntersecting);
    });
  }, { rootMargin: '120px' });

  // ---------- \u1ea3nh ----------
  const classify = (img) => {
    if (img.dataset.mx || img.closest('.modal-bg')) return;
    const src = img.getAttribute('src') || '';
    if (REAL.test(src) || SKIP.test(src)) { img.dataset.mx = 'real'; return; }
    const w = img.offsetWidth, h = img.offsetHeight;
    if (!w || !h) { if (!img.complete) img.addEventListener('load', () => classify(img), { once: true }); return; }
    const cs = getComputedStyle(img);
    const round = parseFloat(cs.borderTopLeftRadius) >= Math.min(w, h) / 2 - 1;
    let k = /\/(logo\.jpg|brand\/nau-)/.test(src) ? 'logo' : (/\/(av_|photo_)/.test(src) || round) ? 'av' : (Math.max(w, h) < 170 || (Math.max(w, h) < 280 && !img.closest('.hcard, .pbanner, .phead, .hcta, .ready-art, .rooms-grid, .room-card, .gallery'))) ? 'ico' : 'scene';
    img.dataset.mx = k;
    img.classList.add('mx', 'mx-' + k);
    img.style.setProperty('--mx-d', (-Math.random() * 9).toFixed(2) + 's');
    io.observe(img);
  };

  // ---------- g\u1eafn l\u1edbp hi\u1ec7u \u1ee9ng v\u00e0o c\u00e1c khung \u1ea3nh l\u1edbn ----------
  const HOSTS = [
    ['.hero', { mode: 'bg', parallax: 1 }],
    ['.auth-art', { mode: 'bg', parallax: 1 }],
    ['.auth-reg .right', { mode: 'bg', parallax: 1 }],
    ['.auth-forgot .art', { mode: 'bg' }],
    ['.welcome', { mode: 'bg' }],
    ['.pbanner', { mode: 'art', art: '.art' }],
    ['.phead', { mode: 'art', art: '.art' }],
    ['.hcta', { mode: 'art', art: ':scope > img' }],
    ['.ready-art', { mode: 'art', art: 'img' }],
    ['.hcard', { mode: 'card', art: ':scope > img' }],
    ['.nfoot', { mode: 'top' }],
  ];
  const attach = (el, o) => {
    if (el.__mxDone) return;
    let art = null;
    if (o.mode === 'art' || o.mode === 'card') {
      art = el.querySelector(o.art);
      if (!art || (art.tagName === 'IMG' && REAL.test(art.getAttribute('src') || ''))) return;
    }
    el.__mxDone = 1;
    const layer = document.createElement('div');
    layer.className = 'mx-fx mx-fx-' + o.mode;
    layer.setAttribute('aria-hidden', 'true');
    if (o.mode === 'bg') {
      el.classList.add('mx-host-bg');
      const bg = document.createElement('div'); bg.className = 'mx-bg'; bg.setAttribute('aria-hidden', 'true');
      el.prepend(bg, layer);
      if (o.parallax && matchMedia('(hover: hover)').matches) {
        el.addEventListener('pointermove', (e) => { if (motion.matches) return; const r = el.getBoundingClientRect(); bg.style.setProperty('--mx-tx', ((e.clientX - r.left) / r.width - 0.5) * -16 + 'px'); bg.style.setProperty('--mx-ty', ((e.clientY - r.top) / r.height - 0.5) * -10 + 'px'); });
        el.addEventListener('pointerleave', () => { bg.style.setProperty('--mx-tx', '0px'); bg.style.setProperty('--mx-ty', '0px'); });
      }
    } else if (o.mode === 'top') {
      el.classList.add('mx-host-top'); el.prepend(layer);
    } else {
      if (getComputedStyle(el).position === 'static') el.classList.add('mx-host-rel');
      art.after(layer);
    }
    if (o.mode === 'bg') io.observe(el);
  };

  let queued = false;
  const scan = () => {
    queued = false;
    const app = document.getElementById('app'); if (!app) return;
    app.querySelectorAll('img:not([data-mx])').forEach(classify);
    for (const [sel, o] of HOSTS) app.querySelectorAll(sel).forEach((el) => attach(el, o));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(scan); } };
  const start = () => {
    const app = document.getElementById('app'); if (!app) return;
    new MutationObserver(queue).observe(app, { childList: true, subtree: true });
    queue();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
