/* Giao di\u1ec7n s\u00e1ng/t\u1ed1i v\u1edbi n\u1ec1n t\u0129nh, hi\u1ec7u \u1ee9ng xu\u1ea5t hi\u1ec7n khi cu\u1ed9n v\u00e0 chuy\u1ec3n trang nh\u1eb9. */
(function () {
  const root = document.documentElement;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ch\u1ebf \u0111\u1ed9 ri\u00eang t\u01b0 */ } } };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = motion.matches;
  const dark = () => root.dataset.theme === 'dark';
  const REAL = /\/(ev_fair|ev_volley|ev_opening|mo_sport|mo_booth|mo_court)\.jpg/;

  root.dataset.theme = store.get('ktx-theme') === 'dark' ? 'dark' : 'light';
  // B\u1ecf l\u1ef1a ch\u1ecdn Ultra \u0111\u00e3 l\u01b0u m\u00e0 kh\u00f4ng t\u00e1c \u0111\u1ed9ng d\u1eef li\u1ec7u h\u1ed3 s\u01a1 hay phi\u00ean \u0111\u0103ng nh\u1eadp.
  try { localStorage.removeItem('ktx-ultra'); } catch (e) { /* b\u1ed9 nh\u1edb b\u1ecb ch\u1eb7n */ }
  delete root.dataset.ultra;
  root.classList.remove('v9-clear');
  const setFx = () => root.classList.toggle('fx', dark());
  setFx(); new MutationObserver(setFx).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const bg = document.createElement('div'); bg.id = 'v8-bg'; bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<div class="v8-fb"></div>';

  // ================= chuy\u1ec3n trang =================
  let navigation = null, navigationVersion = 0;
  const wrapGo = () => {
    if (!window.App || App.__v8) return; App.__v8 = 1;
    const go0 = App.go;
    App.go = (tok, opts) => {
      const version = ++navigationVersion;
      if (navigation) {
        navigation.skipTransition();
        navigation = null;
        root.classList.remove('v8-nav');
        return go0(tok, opts);
      }
      if (!document.startViewTransition || motion.matches || opts?.keepScroll || tok === App.route) return go0(tok, opts);
      root.classList.add('v8-nav'); freshNav = true;
      let vt;
      try {
        vt = document.startViewTransition(() => {
          if (version === navigationVersion) go0(tok, opts);
        });
      } catch (e) {
        root.classList.remove('v8-nav');
        return go0(tok, opts);
      }
      navigation = vt;
      const finish = () => {
        if (navigation !== vt) return;
        navigation = null;
        root.classList.remove('v8-nav');
      };
      vt.ready.catch(() => {}); vt.updateCallbackDone.catch(() => {});
      vt.finished.then(finish, finish);
    };
  };

  // ================= cu\u1ed9n: ch\u1eef, kh\u1ed1i, \u1ea3nh =================
  const SPLIT = '.hero h1, .pbanner h1, .phead h1, .welcome h1, .hs-head h2, .psec-t, .content > h1, .v4-title, .hcta h2, .auth-art h1, .auth-form h1, .gpage h2';
  const UP = ['.content > *', '.grid > *', '.hcards > *', '.amen-grid > *', '.rtiles > *', '.ups > *', '.spaces > *', '.faq > details', '.hfaq > details', '.psec-in > *', '.ready-art', '.life-ic > *', '.steps-band > .stepc', '.nfoot-in > *', '.kpis > *', '.contact-list > *', '.steps-mini > *', '.sim-grid > *', '.hero-cta > *', '.hs-head > p', '.card'];
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('v8-in'); io.unobserve(el); countUp(el);
    if (el.classList.contains('v8-img')) setTimeout(() => el.classList.add('v8-done'), 2400);
  }), { rootMargin: '0px 0px 10% 0px', threshold: 0 });
  // \u1ea3nh \u0111ang b\u1ecb clip-path che k\u00edn kh\u00f4ng \u0111\u01b0\u1ee3c IntersectionObserver b\u00e1o l\u00e0 hi\u1ec7n ra -> theo d\u00f5i khung ch\u1ee9a c\u1ee7a \u1ea3nh
  const imgMap = new WeakMap();
  const imgIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    (imgMap.get(e.target) || []).forEach((im) => { im.classList.add('v8-in'); setTimeout(() => im.classList.add('v8-done'), 2400); });
    imgIO.unobserve(e.target);
  }), { rootMargin: '0px 0px 10% 0px', threshold: 0 });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { e.isIntersecting ? vis.add(e.target) : vis.delete(e.target); }), { rootMargin: '200px' });
  const vis = new Set();

  const split = (hd) => {
    if (hd.dataset.v8s) return; hd.dataset.v8s = 1;
    let wi = 0;
    [...hd.childNodes].forEach((nd) => {
      if (nd.nodeType !== 3 || !nd.textContent.trim()) return;
      const box = document.createElement('span'); box.className = 'v8-ws';
      nd.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { box.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'v8-w'; w.innerHTML = '<i></i>'; w.firstChild.textContent = part; w.style.setProperty('--wi', wi++); box.appendChild(w);
      });
      nd.replaceWith(box);
    });
    hd.classList.add('v8-split');
  };
  const countUp = (el) => {
    if (reduce) return;
    el.querySelectorAll('.stat .val, .kpis .num').forEach((nm) => {
      if (nm.dataset.v8c) return; nm.dataset.v8c = 1;
      const txt = nm.textContent.trim(), m = txt.match(/^(\d[\d.]*)(\s*\/\s*\d[\d.]*)?(.*)$/);
      if (!m || m[3].length > 3) return;
      const end = +m[1].replace(/\./g, ''); if (!end || end > 1e7) return;
      const dots = m[1].includes('.'), t0 = performance.now(), dur = 1400;
      const step = (t) => { const u = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - u, 4))); nm.textContent = (dots ? v.toLocaleString('vi-VN') : v) + (m[2] || '') + m[3]; if (u < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };
  const clipped = (el) => { for (let p = el.parentElement, i = 0; p && i < 2; p = p.parentElement, i++) { const o = getComputedStyle(p).overflow; if (/hidden|clip/.test(o)) return true; } return false; };

  let route = null, freshNav = false;
  const scan = () => {
    const app = document.getElementById('app'); if (!app) return;
    const r = (location.hash || '#').split('?')[0], fresh = r !== route;
    const viaVT = fresh && freshNav; freshNav = false;
    if (fresh && route !== null && !viaVT && !reduce) { app.classList.remove('v8-enter'); void app.offsetWidth; app.classList.add('v8-enter'); setTimeout(() => app.classList.remove('v8-enter'), 1000); }
    route = r;
    const base = viaVT ? 0.32 : 0.08;
    let k = 0;
    const delayFor = (el) => { const b = el.getBoundingClientRect(); if (b.top < innerHeight) return base + Math.min(k++, 7) * 0.06; const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0; return (sib % 4) * 0.08; };
    // ti\u00eau \u0111\u1ec1
    app.querySelectorAll(SPLIT).forEach((hd) => {
      if (hd.dataset.v8s) return;
      if (!fresh || reduce) { hd.dataset.v8s = 1; return; }
      split(hd); hd.style.setProperty('--rd', delayFor(hd) + 's'); io.observe(hd);
    });
    // kh\u1ed1i
    const cands = new Set(); UP.forEach((s) => app.querySelectorAll(s).forEach((el) => { if (!el.dataset.v8u) cands.add(el); }));
    cands.forEach((el) => {
      el.dataset.v8u = 1;
      if (!fresh || reduce || el.closest('.modal-bg') || el.offsetHeight > innerHeight * 1.5 || el.matches(SPLIT)) return;
      for (let p = el.parentElement; p && p !== app; p = p.parentElement) if (p.classList.contains('v8-up')) return;
      el.classList.add('v8-up'); el.style.setProperty('--rd', delayFor(el) + 's'); io.observe(el);
    });
    // \u1ea3nh
    app.querySelectorAll('img:not([data-v8i])').forEach((im) => {
      im.dataset.v8i = 1;
      const src = im.getAttribute('src') || '', w = im.offsetWidth, h = im.offsetHeight;
      if (REAL.test(src) || w < 150 || h < 90 || im.closest('.side, .pub-h, .top, .brand, .modal-bg, .lb')) return;
      if (parseFloat(getComputedStyle(im).borderTopLeftRadius) >= Math.min(w, h) / 2 - 1) return;
      const cl = clipped(im);
      if (cl && im.closest('.hcard, .momcard, .space, .hcard-ph, .room-card, .rcard')) { im.classList.add('v8-par'); seen.observe(im); }
      if (!fresh || reduce) return;
      im.classList.add('v8-img'); if (cl) im.classList.add('v8-sc');
      const pb = im.getBoundingClientRect(); im.style.setProperty('--rd', (pb.top < innerHeight ? base + 0.12 : 0.05) + 's');
      const host = im.parentElement; imgMap.set(host, (imgMap.get(host) || []).concat(im)); imgIO.observe(host);
    });
    // \u1ea3nh n\u1ec1n banner (v6 t\u1ea1o .mx-bg), ch\u1eef hero
    hero = app.querySelector('.hero, .auth-art'); heroBg = hero && hero.querySelector('.mx-bg'); heroTxt = hero && hero.querySelector('.hero-in, .txt');
    onScroll();
  };
  let queued = false, hero = null, heroBg = null, heroTxt = null;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; scan(); }); } };

  // cu\u1ed9n: th\u1ecb sai + ti\u1ebfn \u0111\u1ed9
  const progress = document.createElement('div'); progress.id = 'v8-progress';
  let sQueued = false;
  const onScroll = () => {
    if (sQueued) return; sQueued = true;
    requestAnimationFrame(() => {
      sQueued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
      if (reduce) return;
      vis.forEach((el) => {
        if (!el.classList.contains('v8-par')) return;
        const b = el.getBoundingClientRect(); const c = (b.top + b.height / 2 - innerHeight / 2) / innerHeight;
        el.style.setProperty('--py', (Math.max(-1, Math.min(1, c)) * -22).toFixed(1) + 'px');
      });
      if (hero && heroBg) { const y = Math.min(scrollY, innerHeight); heroBg.style.setProperty('--hy', (y * 0.32).toFixed(1) + 'px'); if (heroTxt) { heroTxt.style.setProperty('--ty', (y * 0.16).toFixed(1) + 'px'); heroTxt.style.setProperty('--to', Math.max(0, 1 - y / 520).toFixed(3)); } }
    });
  };
  addEventListener('scroll', onScroll, { passive: true });

  // ================= n\u00fat \u0111\u1ed5i giao di\u1ec7n s\u00e1ng/t\u1ed1i =================
  const ICON = {
    sun: '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
    moon: '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>',
  };
  const dock = document.createElement('div'); dock.id = 'v8-dock';
  dock.innerHTML = `<button type="button" class="v8-theme">${ICON.sun}${ICON.moon}</button>`;
  const tb = dock.querySelector('.v8-theme');
  const label = () => {
    tb.title = dark() ? 'Chuy\u1ec3n sang giao di\u1ec7n s\u00e1ng' : 'Chuy\u1ec3n sang giao di\u1ec7n t\u1ed1i'; tb.setAttribute('aria-label', tb.title); tb.setAttribute('aria-pressed', dark());
  };
  tb.addEventListener('click', () => {
    root.dataset.theme = dark() ? 'light' : 'dark';
    store.set('ktx-theme', root.dataset.theme);
    label();
  });
  label();

  const start = () => {
    document.body.prepend(bg); document.body.appendChild(progress); document.body.appendChild(dock);
    wrapGo();
    root.classList.add('v8-rv');
    const app = document.getElementById('app');
    if (app) new MutationObserver(queue).observe(app, { childList: true, subtree: true });
    queue();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
