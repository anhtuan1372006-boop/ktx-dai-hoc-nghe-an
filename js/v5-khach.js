/* v5 \u2013 Giao di\u1ec7n kh\u00e1ch: trang ch\u1ee7 m\u1edbi theo thi\u1ebft k\u1ebf, Ti\u1ec7n \u00edch, S\u1ef1 ki\u1ec7n (album), H\u01b0\u1edbng d\u1eabn, Tra c\u1ee9u h\u1ed3 s\u01a1, ch\u00e2n trang m\u1edbi */
(function () {
  const K = window.KTX, { esc, ic, im, av, spark, badge, sel } = App;
  const P = App.pages;
  const money = K.money, b2 = K.pad2;
  const CREDIT = '<p class="h-credit">Ngu\u1ed3n \u1ea3nh: website Tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An</p>';

  // ---------- d\u1eef li\u1ec7u s\u1ef1 ki\u1ec7n ----------
  const seedEvents = () => [
    { id: 'EV-01', title: 'H\u1ed9i ch\u1ee3 ch\u00e0o t\u00e2n sinh vi\u00ean 2026', desc: 'Kh\u00f4ng kh\u00ed s\u00f4i \u0111\u1ed9ng, r\u1ed9n r\u00e0ng t\u1ea1i gian h\u00e0ng c\u1ee7a c\u00e1c c\u00e2u l\u1ea1c b\u1ed9 v\u00e0 khoa.', date: '2026-09-20', cat: 'V\u0103n h\u00f3a', place: 'S\u00e2n tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An', cover: 'ev_fair', photos: [['ev_fair', 'Gian h\u00e0ng \u201cN\u00f4ng L\u00e2m Ng\u01b0 \u2013 V\u1eefng ch\u1ea5t th\u00e9p, tr\u1ecdn s\u1eafc xanh\u201d'], ['mo_booth', 'Gian h\u00e0ng sinh vi\u00ean t\u1ea1i ng\u00e0y h\u1ed9i'], ['mo_sport', 'Tinh th\u1ea7n th\u1ec3 thao, g\u1eafn k\u1ebft sinh vi\u00ean']] },
    { id: 'EV-02', title: 'Gi\u1ea3i b\u00f3ng chuy\u1ec1n sinh vi\u00ean 2026', desc: 'Nh\u1eefng tr\u1eadn \u0111\u1ea5u h\u1ea5p d\u1eabn, lan t\u1ecfa tinh th\u1ea7n th\u1ec3 thao v\u00e0 \u0111o\u00e0n k\u1ebft sinh vi\u00ean.', date: '2026-10-05', cat: 'Th\u1ec3 thao', place: 'S\u00e2n b\u00f3ng chuy\u1ec1n khu A', cover: 'ev_volley', photos: [['ev_volley', 'Tr\u1eadn chung k\u1ebft gi\u1ea3i b\u00f3ng chuy\u1ec1n nam'], ['mo_court', 'Gi\u1ea3i b\u00f3ng chuy\u1ec1n \u2013 s\u00e2n ch\u01a1i n\u0103ng \u0111\u1ed9ng'], ['mo_sport', 'C\u1ed5 \u0111\u1ed9ng vi\u00ean c\u00e1c \u0111\u1ed9i']] },
    { id: 'EV-03', title: 'L\u1ec5 khai gi\u1ea3ng 2026 \u2013 2027', desc: 'Ch\u00e0o \u0111\u00f3n t\u00e2n sinh vi\u00ean, m\u1edf ra h\u00e0nh tr\u00ecnh h\u1ecdc t\u1eadp v\u00e0 tr\u01b0\u1edfng th\u00e0nh t\u1ea1i NAU.', date: '2026-09-08', cat: 'H\u1ecdc t\u1eadp', place: 'H\u1ed9i tr\u01b0\u1eddng l\u1edbn', cover: 'ev_opening', photos: [['ev_opening', 'L\u1ec5 khai gi\u1ea3ng n\u0103m h\u1ecdc 2026 \u2013 2027'], ['community_big', 'T\u00e2n sinh vi\u00ean giao l\u01b0u sau l\u1ec5 khai gi\u1ea3ng']] },
  ];
  const seedUpcoming = () => [
    { id: 'UP-01', title: 'Sinh ho\u1ea1t c\u1ed9ng \u0111\u1ed3ng k\u00fd t\u00fac x\u00e1', date: '2026-10-31', time: '18:00 \u2013 20:30', place: 'S\u00e2n sinh ho\u1ea1t chung t\u1ea7ng 1', cat: 'V\u0103n h\u00f3a', desc: 'Giao l\u01b0u v\u0103n ngh\u1ec7, tr\u00f2 ch\u01a1i t\u1eadp th\u1ec3, chia s\u1ebb kinh nghi\u1ec7m h\u1ecdc t\u1eadp v\u00e0 \u0111\u1eddi s\u1ed1ng.', cap: 150 },
    { id: 'UP-02', title: '\u0110\u00eam nh\u1ea1c \u201cThanh xu\u00e2n NAU\u201d', date: '2026-11-15', time: '19:00 \u2013 21:30', place: 'S\u00e2n tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An', cat: 'V\u0103n h\u00f3a', desc: '\u0110\u00eam nh\u1ea1c do c\u00e1c c\u00e2u l\u1ea1c b\u1ed9 sinh vi\u00ean bi\u1ec3u di\u1ec5n, ch\u00e0o m\u1eebng ng\u00e0y Nh\u00e0 gi\u00e1o Vi\u1ec7t Nam.', cap: 400 },
    { id: 'UP-03', title: 'Gi\u1ea3i c\u1ea7u l\u00f4ng k\u00fd t\u00fac x\u00e1 m\u1edf r\u1ed9ng', date: '2026-11-22', time: '07:30 \u2013 11:30', place: 'Nh\u00e0 thi \u0111\u1ea5u \u0111a n\u0103ng', cat: 'Th\u1ec3 thao', desc: 'N\u1ed9i dung \u0111\u01a1n nam, \u0111\u01a1n n\u1eef v\u00e0 \u0111\u00f4i nam n\u1eef d\u00e0nh cho sinh vi\u00ean \u0111ang l\u01b0u tr\u00fa.', cap: 64 },
  ];
  const ensure = () => { let ch = false; if (!K.db.events) { K.db.events = seedEvents(); ch = true; } if (!K.db.upcoming) { K.db.upcoming = seedUpcoming(); ch = true; } if (!K.db.eventRegs) { K.db.eventRegs = {}; ch = true; } if (ch) K.save(); };
  ensure();
  const origReset = K.reset; K.reset = () => { origReset(); ensure(); };
  const dmy = (iso) => iso.split('-').reverse().join('/');
  const MOMENTS = [['mo_sport', 'Tinh th\u1ea7n th\u1ec3 thao, g\u1eafn k\u1ebft sinh vi\u00ean'], ['mo_booth', 'Gian h\u00e0ng sinh vi\u00ean t\u1ea1i ng\u00e0y h\u1ed9i'], ['mo_court', 'Gi\u1ea3i b\u00f3ng chuy\u1ec1n \u2013 S\u00e2n ch\u01a1i n\u0103ng \u0111\u1ed9ng'], ['h_common', 'Kh\u00f4ng gian sinh ho\u1ea1t chung'], ['community_big', 'Sinh ho\u1ea1t c\u1ed9ng \u0111\u1ed3ng k\u00fd t\u00fac x\u00e1']];

  // ---------- FAQ ----------
  const FAQ = [
    ['\u0110\u0103ng k\u00fd k\u00fd t\u00fac x\u00e1 nh\u01b0 th\u1ebf n\u00e0o?', 'B\u1ea1n ch\u1ecdn ph\u00f2ng c\u00f2n ch\u1ed7 t\u1ea1i m\u1ee5c <b>Ph\u00f2ng \u1edf</b>, k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n sinh vi\u00ean b\u1eb1ng m\u00e3 g\u1eedi t\u1edbi email tr\u01b0\u1eddng, \u0111i\u1ec1n th\u00f4ng tin \u0111\u0103ng k\u00fd v\u00e0 g\u1eedi h\u1ed3 s\u01a1. Khi nh\u1eadn ph\u00f2ng, mang CCCD g\u1eafn chip \u0111\u1ec3 c\u00e1n b\u1ed9 \u0111\u1ed1i chi\u1ebfu. Ban qu\u1ea3n l\u00fd x\u00e9t duy\u1ec7t trong 3 \u2013 5 ng\u00e0y l\u00e0m vi\u1ec7c v\u00e0 th\u00f4ng b\u00e1o k\u1ebft qu\u1ea3 tr\u00ean c\u1ed5ng sinh vi\u00ean.', 'dang-ky'],
    ['C\u1ea7n chu\u1ea9n b\u1ecb gi\u1ea5y t\u1edd g\u00ec?', 'Gi\u1ea5y x\u00e1c nh\u1eadn sinh vi\u00ean (ho\u1eb7c gi\u1ea5y b\u00e1o nh\u1eadp h\u1ecdc), b\u1ea3n sao CCCD, 01 \u1ea3nh th\u1ebb 3x4 v\u00e0 \u0111\u01a1n \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa (\u0111i\u1ec1n tr\u1ef1c tuy\u1ebfn). Sinh vi\u00ean thu\u1ed9c di\u1ec7n \u01b0u ti\u00ean n\u1ed9p th\u00eam gi\u1ea5y x\u00e1c nh\u1eadn di\u1ec7n ch\u00ednh s\u00e1ch.', 'huong-dan'],
    ['Theo d\u00f5i h\u1ed3 s\u01a1 \u1edf \u0111\u00e2u?', 'V\u00e0o m\u1ee5c <b>Tra c\u1ee9u h\u1ed3 s\u01a1</b> v\u00e0 nh\u1eadp m\u00e3 sinh vi\u00ean c\u00f9ng 4 s\u1ed1 cu\u1ed1i \u0111i\u1ec7n tho\u1ea1i \u0111\u00e3 \u0111\u0103ng k\u00fd. N\u1ebfu \u0111\u00e3 c\u00f3 t\u00e0i kho\u1ea3n, b\u1ea1n xem chi ti\u1ebft t\u1ea1i C\u1ed5ng sinh vi\u00ean \u203a L\u01b0u tr\u00fa \u203a H\u1ed3 s\u01a1.', 'tra-cuu'],
    ['Ai \u0111\u01b0\u1ee3c \u01b0u ti\u00ean x\u1ebfp ph\u00f2ng?', 'T\u00e2n sinh vi\u00ean, sinh vi\u00ean \u1edf xa (tr\u00ean 50 km), con gia \u0111\u00ecnh ch\u00ednh s\u00e1ch, h\u1ed9 ngh\u00e8o \u2013 c\u1eadn ngh\u00e8o v\u00e0 sinh vi\u00ean khuy\u1ebft t\u1eadt \u0111\u01b0\u1ee3c \u01b0u ti\u00ean khi s\u1ed1 gi\u01b0\u1eddng c\u00f3 h\u1ea1n.'],
    ['Chi ph\u00ed \u1edf k\u00fd t\u00fac x\u00e1 g\u1ed3m nh\u1eefng g\u00ec?', 'Ti\u1ec1n ph\u00f2ng theo lo\u1ea1i ph\u00f2ng (t\u1eeb ' + money(Math.min(...K.db.rooms.map((r) => r.price))) + '/th\u00e1ng), ti\u1ec1n \u0111i\u1ec7n n\u01b0\u1edbc t\u00ednh theo ch\u1ec9 s\u1ed1 th\u1ef1c t\u1ebf chia cho s\u1ed1 ng\u01b0\u1eddi trong ph\u00f2ng, v\u00e0 ti\u1ec1n c\u1ecdc ' + money(500000) + ' ho\u00e0n l\u1ea1i khi tr\u1ea3 ph\u00f2ng.'],
    ['Thanh to\u00e1n b\u1eb1ng c\u00e1ch n\u00e0o?', 'Chuy\u1ec3n kho\u1ea3n qua m\u00e3 QR, v\u00ed \u0111i\u1ec7n t\u1eed (MoMo, ZaloPay, VNPay) ho\u1eb7c n\u1ed9p ti\u1ec1n m\u1eb7t t\u1ea1i qu\u1ea7y ti\u1ebfp nh\u1eadn t\u1ea7ng 1. H\u00f3a \u0111\u01a1n \u0111\u01b0\u1ee3c ph\u00e1t h\u00e0nh h\u1eb1ng th\u00e1ng tr\u00ean c\u1ed5ng sinh vi\u00ean.'],
    ['Kh\u00e1ch \u0111\u1ebfn th\u0103m c\u00f3 \u0111\u01b0\u1ee3c \u1edf l\u1ea1i kh\u00f4ng?', 'Kh\u00e1ch \u0111\u01b0\u1ee3c th\u0103m trong khung 7:00 \u2013 22:00 v\u00e0 \u0111\u0103ng k\u00fd t\u1ea1i qu\u1ea7y b\u1ea3o v\u1ec7. Kh\u00f4ng \u0111\u01b0\u1ee3c \u1edf l\u1ea1i qua \u0111\u00eam khi ch\u01b0a \u0111\u01b0\u1ee3c Ban qu\u1ea3n l\u00fd cho ph\u00e9p.'],
    ['C\u00f3 th\u1ec3 chuy\u1ec3n ph\u00f2ng ho\u1eb7c gia h\u1ea1n kh\u00f4ng?', 'C\u00f3. Sinh vi\u00ean g\u1eedi y\u00eau c\u1ea7u chuy\u1ec3n ph\u00f2ng ho\u1eb7c gia h\u1ea1n tr\u00ean c\u1ed5ng sinh vi\u00ean. Ban qu\u1ea3n l\u00fd x\u00e9t duy\u1ec7t v\u00e0 h\u1eb9n l\u1ecbch b\u00e0n giao n\u1ebfu \u0111\u01b0\u1ee3c ch\u1ea5p thu\u1eadn.'],
  ];
  App.guestFAQ = FAQ;
  const faqList = (list, open) => `<div class="hfaq">${list.map(([q, a, go], i) => `<details ${i === open ? 'open' : ''}><summary>${q}<span class="hfaq-ic">${ic('plus')}</span></summary><p>${a}${go ? ` <a href="#" class="link link-red" data-go="${go}">${{ 'dang-ky': 'K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n', 'huong-dan': 'Xem h\u01b0\u1edbng d\u1eabn', 'tra-cuu': 'Tra c\u1ee9u ngay' }[go]} ${ic('arrow-right')}</a>` : ''}</p></details>`).join('')}</div>`;

  // ---------- \u0111\u1ea7u trang ----------
  const NAV = [['trang-chu', 'Trang ch\u1ee7'], ['phong-o', 'Ph\u00f2ng \u1edf'], ['tien-ich', 'Ti\u1ec7n \u00edch'], ['su-kien', 'S\u1ef1 ki\u1ec7n'], ['huong-dan', 'H\u01b0\u1edbng d\u1eabn']];
  // v13: \u0111\u1ea7u trang theo \u1ea3nh thi\u1ebft k\u1ebf "\u0110\u1ea7u trang ch\u1ee7 m\u1edbi" (logo, menu g\u1ea1ch ch\u00e2n, n\u00fat C\u1ed5ng sinh vi\u00ean)
  const H13 = 'assets/home/';
  const mk = (name, cls) => `<i class="m13 ${cls || ''}" style="-webkit-mask-image:url(${H13}${name}.png);mask-image:url(${H13}${name}.png)" aria-hidden="true"></i>`;
  const onScroll13 = () => document.documentElement.classList.toggle('h13-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll13, { passive: true }); onScroll13();
  App.portalGo = () => { const s = K.db.session; return s ? (s.role === 'admin' ? 'ql-tong-quan' : 'sv-tong-quan') : 'dang-nhap'; };
  App.pubHeader = (active) => {
    const s = K.db.session;
    const portal = s && s.role === 'admin' ? 'Trang qu\u1ea3n l\u00fd' : 'C\u1ed5ng sinh vi\u00ean';
    const act = active === 'phong-detail' ? 'phong-o' : active;
    return `<header class="pub-h pub-h13"><div class="ph13">
      <a href="#" class="brand13" data-go="trang-chu" aria-label="K\u00fd t\u00fac x\u00e1 \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An \u2013 Trang ch\u1ee7"><img class="pos13 logo-nau" data-mx="1" data-v8i="1" src="assets/brand/nau-mark.png" width="957" height="455" alt="Logo Tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An"><span class="b13-bar" aria-hidden="true"></span><span class="b13-txt"><b class="t13">\u0110\u1ea0I H\u1eccC NGH\u1ec6 AN</b><small class="t13">K\u00dd T\u00daC X\u00c1 SINH VI\u00caN</small></span></a>
      <nav class="pub-nav pub-nav13" aria-label="\u0110i\u1ec1u h\u01b0\u1edbng ch\u00ednh">${NAV.map(([k, t]) => `<a href="#" class="t13${k === act ? ' on' : ''}" data-go="${k}"${k === act ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
      <div class="pub-act pub-act13"><a href="#" class="portal13" data-go="${App.portalGo()}">${mk('ic-user')}<span class="t13">${portal}</span></a>${s ? `<button class="logout13" data-logout title="\u0110\u0103ng xu\u1ea5t" aria-label="\u0110\u0103ng xu\u1ea5t">${ic('log-out')}</button>` : ''}</div>
      <button class="burger" aria-label="M\u1edf menu">${ic('menu')}</button></div></header>`;
  };
  App.bindPubNav = (root) => root.querySelectorAll('[data-nav]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const k = a.dataset.nav; const map = { 'gioi-thieu': 'trang-chu', 'lien-he': 'huong-dan', 'tien-ich': 'tien-ich', 'huong-dan': 'huong-dan' }; App.go(map[k] || 'trang-chu'); }));
  const goAnchor = (route, id) => { App.go(route); let n = 0; const f = () => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else if (n++ < 40) setTimeout(f, 30); }; setTimeout(f, 60); };
  App.goAnchor = goAnchor;
  const bindAnchors = (root) => root.querySelectorAll('[data-anchor]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const [r, id] = a.dataset.anchor.split('#'); goAnchor(r, id); }));

  // ---------- ch\u00e2n trang ----------
  App.pubFooter = () => { const g = K.db.general; return `<footer class="nfoot"><div class="nfoot-in">
      <div class="nf-brand"><a href="#" class="brand" data-go="trang-chu"><span class="nf-logo"><img class="logo-nau" src="${K.A('logo')}" alt="Logo Tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An"></span><span><b>\u0110\u1ea0I H\u1eccC NGH\u1ec6 AN</b><small>K\u00dd T\u00daC X\u00c1 SINH VI\u00caN</small></span></a><p>N\u01a1i \u1edf an to\u00e0n, ti\u1ec7n nghi cho ${K.db.rooms.reduce((s, r) => s + r.beds, 0)} sinh vi\u00ean trong t\u00f2a nh\u00e0 ${K.khus().length} t\u1ea7ng. Ban qu\u1ea3n l\u00fd tr\u1ef1c 24/7 v\u00e0 h\u1ed7 tr\u1ee3 sinh vi\u00ean trong su\u1ed1t n\u0103m h\u1ecdc.</p>
        <div class="nf-badges"><span>${ic('shield-check')}An ninh 24/7</span><span>${ic('wifi')}Wi-Fi mi\u1ec5n ph\u00ed</span><span>${ic('leaf')}M\u00f4i tr\u01b0\u1eddng xanh</span></div></div>
      <div><h4>K\u00fd t\u00fac x\u00e1</h4><a href="#" data-go="trang-chu">Gi\u1edbi thi\u1ec7u</a><a href="#" data-go="phong-o">Ph\u00f2ng \u1edf &amp; gi\u00e1</a><a href="#" data-go="tien-ich">Ti\u1ec7n \u00edch</a><a href="#" data-go="su-kien">S\u1ef1 ki\u1ec7n</a><a href="#" data-anchor="trang-chu#sec-huong-dan">H\u01b0\u1edbng d\u1eabn \u0111\u0103ng k\u00fd</a><a href="#" data-anchor="huong-dan#hd-faq">C\u00e2u h\u1ecfi th\u01b0\u1eddng g\u1eb7p</a></div>
      <div><h4>Sinh vi\u00ean</h4><a href="#" data-go="dang-ky">K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n</a><a href="#" data-go="dang-nhap">\u0110\u0103ng nh\u1eadp c\u1ed5ng sinh vi\u00ean</a><a href="#" data-go="quen-mat-khau">Qu\u00ean m\u1eadt kh\u1ea9u</a><a href="#" data-go="tra-cuu">Tra c\u1ee9u h\u1ed3 s\u01a1</a><a href="#" data-go="sv-hoa-don">Thanh to\u00e1n</a><a href="#" data-go="sv-sua-chua">Y\u00eau c\u1ea7u s\u1eeda ch\u1eefa</a><a href="#" data-go="so-do">Danh s\u00e1ch 35 m\u00e0n h\u00ecnh</a></div>
      <div class="nf-contact"><h4>Li\u00ean h\u1ec7</h4><p>${ic('phone')}<a href="tel:${esc(g.hotline).replace(/\s/g, '')}">${esc(g.hotline)}</a></p><p>${ic('mail')}<a href="mailto:${esc(g.email)}">${esc(g.email)}</a></p><p>${ic('map-pin')}${esc(g.address)}</p><p>${ic('clock')}7:30 \u2013 17:00, Th\u1ee9 Hai \u2013 Th\u1ee9 B\u1ea3y</p>
        <div class="nf-social"><button type="button" data-soc="Facebook" aria-label="Facebook">${ic('facebook')}</button><button type="button" data-soc="YouTube" aria-label="YouTube">${ic('youtube')}</button><button type="button" data-soc="TikTok" aria-label="TikTok"><svg viewBox="0 0 24 24" class="lc" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.6 2.2 4.2 5 4.5"/></svg></button><a href="https://nau.edu.vn" target="_blank" rel="noopener" class="nf-site">nau.edu.vn</a></div></div>
      <img class="nf-art" src="${K.A('h_foot')}" alt=""></div>
    <div class="nfoot-bot"><span>\u00a9 2026 K\u00fd t\u00fac x\u00e1 \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An</span><span class="sep">|</span><a href="#" data-policy="privacy">Ch\u00ednh s\u00e1ch quy\u1ec1n ri\u00eang t\u01b0</a><span class="sep">|</span><a href="#" data-policy="terms">\u0110i\u1ec1u kho\u1ea3n s\u1eed d\u1ee5ng</a><span class="sep">|</span><span class="nf-motto">H\u1ecdc t\u1eadp \u00b7 S\u1ed1ng \u0111\u1eb9p \u00b7 C\u00f9ng nhau</span></div></footer>`; };
  const POLICY = {
    privacy: ['Ch\u00ednh s\u00e1ch quy\u1ec1n ri\u00eang t\u01b0', ['H\u1ec7 th\u1ed1ng ch\u1ec9 thu th\u1eadp th\u00f4ng tin c\u1ea7n thi\u1ebft cho vi\u1ec7c qu\u1ea3n l\u00fd l\u01b0u tr\u00fa: h\u1ecd t\u00ean, m\u00e3 sinh vi\u00ean, s\u1ed1 \u0111i\u1ec7n tho\u1ea1i, email, ng\u01b0\u1eddi li\u00ean h\u1ec7 kh\u1ea9n c\u1ea5p v\u00e0 gi\u1ea5y t\u1edd \u0111\u0103ng k\u00fd.', 'S\u1ed1 \u0111i\u1ec7n tho\u1ea1i v\u00e0 th\u00f4ng tin li\u00ean h\u1ec7 \u0111\u01b0\u1ee3c che m\u1ed9t ph\u1ea7n khi hi\u1ec3n th\u1ecb; ch\u1ec9 c\u00e1n b\u1ed9 qu\u1ea3n l\u00fd \u0111\u01b0\u1ee3c ph\u00e2n quy\u1ec1n m\u1edbi xem \u0111\u1ea7y \u0111\u1ee7.', 'D\u1eef li\u1ec7u kh\u00f4ng \u0111\u01b0\u1ee3c chia s\u1ebb cho b\u00ean th\u1ee9 ba ngo\u00e0i Nh\u00e0 tr\u01b0\u1eddng, tr\u1eeb khi ph\u00e1p lu\u1eadt y\u00eau c\u1ea7u.', 'Sinh vi\u00ean c\u00f3 th\u1ec3 \u0111\u1ec1 ngh\u1ecb ch\u1ec9nh s\u1eeda th\u00f4ng tin c\u00e1 nh\u00e2n t\u1ea1i m\u1ee5c T\u00e0i kho\u1ea3n tr\u00ean c\u1ed5ng sinh vi\u00ean.']],
    terms: ['\u0110i\u1ec1u kho\u1ea3n s\u1eed d\u1ee5ng', ['T\u00e0i kho\u1ea3n sinh vi\u00ean ch\u1ec9 d\u00f9ng cho ch\u00ednh ch\u1ee7; sinh vi\u00ean ch\u1ecbu tr\u00e1ch nhi\u1ec7m b\u1ea3o m\u1eadt m\u1eadt kh\u1ea9u.', 'Th\u00f4ng tin khai b\u00e1o khi \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa ph\u1ea3i ch\u00ednh x\u00e1c; h\u1ed3 s\u01a1 khai sai c\u00f3 th\u1ec3 b\u1ecb t\u1eeb ch\u1ed1i ho\u1eb7c ch\u1ea5m d\u1ee9t l\u01b0u tr\u00fa.', 'C\u00e1c kho\u1ea3n ph\u00ed ph\u00e1t h\u00e0nh tr\u00ean h\u1ec7 th\u1ed1ng c\u00f3 gi\u00e1 tr\u1ecb nh\u01b0 th\u00f4ng b\u00e1o ch\u00ednh th\u1ee9c c\u1ee7a Ban qu\u1ea3n l\u00fd k\u00fd t\u00fac x\u00e1.', 'Sinh vi\u00ean tu\u00e2n th\u1ee7 n\u1ed9i quy k\u00fd t\u00fac x\u00e1 \u0111\u01b0\u1ee3c c\u00f4ng b\u1ed1 t\u1ea1i m\u1ee5c H\u01b0\u1edbng d\u1eabn v\u00e0 C\u1ed5ng sinh vi\u00ean.']],
  };
  const bindFooter = (root) => {
    root.querySelectorAll('[data-soc]').forEach((b) => b.onclick = () => App.toast('K\u00eanh ' + b.dataset.soc + ' ch\u00ednh th\u1ee9c c\u1ee7a k\u00fd t\u00fac x\u00e1 s\u1ebd \u0111\u01b0\u1ee3c c\u1eadp nh\u1eadt. Hi\u1ec7n b\u1ea1n c\u00f3 th\u1ec3 xem tin t\u1ea1i nau.edu.vn'));
    root.querySelectorAll('[data-policy]').forEach((a) => a.onclick = (e) => { e.preventDefault(); const [t, l] = POLICY[a.dataset.policy]; App.modal({ title: t, body: `<ol style="padding-left:20px;line-height:1.8;color:var(--ink);margin:0">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`, foot: '<button class="btn btn-red" data-x>\u0110\u00e3 hi\u1ec3u</button>' }); });
    bindAnchors(root);
  };
  App.bindFooter = bindFooter;

  // ---------- album \u1ea3nh ----------
  App.lightbox = (photos, start) => {
    let i = start || 0;
    App.modal({ title: '', wide: true, body: `<div class="lb"><img id="lb-img" alt=""><button class="lb-nav prev" aria-label="\u1ea2nh tr\u01b0\u1edbc">${ic('chevron-left')}</button><button class="lb-nav next" aria-label="\u1ea2nh sau">${ic('chevron-right')}</button></div><div class="lb-cap"><b id="lb-cap"></b><small id="lb-n"></small></div><div class="lb-thumbs">${photos.map(([p], k) => `<img src="${K.A(p)}" data-k="${k}" alt="">`).join('')}</div><p class="h-credit" style="text-align:left">Ngu\u1ed3n \u1ea3nh: website Tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An</p>`,
      onMount: (el) => {
        el.querySelector('.modal').classList.add('lb-modal');
        const show = () => { el.querySelector('#lb-img').src = K.A(photos[i][0]); el.querySelector('#lb-cap').textContent = photos[i][1]; el.querySelector('#lb-n').textContent = (i + 1) + ' / ' + photos.length; el.querySelectorAll('.lb-thumbs img').forEach((t, k) => t.classList.toggle('on', k === i)); };
        const mv = (d) => { i = (i + d + photos.length) % photos.length; show(); };
        el.querySelector('.prev').onclick = () => mv(-1); el.querySelector('.next').onclick = () => mv(1);
        el.querySelectorAll('.lb-thumbs img').forEach((t) => t.onclick = () => { i = +t.dataset.k; show(); });
        const key = (e) => { if (!document.body.contains(el)) return document.removeEventListener('keydown', key); if (e.key === 'ArrowLeft') mv(-1); if (e.key === 'ArrowRight') mv(1); };
        document.addEventListener('keydown', key); show();
      } });
  };

  // ---------- ti\u00eau \u0111\u1ec1 m\u1ee5c ----------
  const head = (num, title, sub, link, extra) => `<div class="hs-head">${num ? `<span class="hs-num ${num === 'cam' || num === 'q' ? 'ic' : ''}">${num === 'cam' ? ic('camera') : num === 'q' ? '?' : num}</span>` : ''}<div><h2>${title}</h2><p>${sub}</p></div>${link ? `<a href="#" class="hs-link" ${link[1].includes('#') ? `data-anchor="${link[1]}"` : `data-go="${link[1]}"`}>${link[0]} ${ic('arrow-right')}</a>` : ''}${extra || ''}</div>`;
  const typeInfo = (b) => { const rs = K.db.rooms.filter((r) => r.beds === b && !r.maint); return { free: rs.reduce((s, r) => s + K.freeBeds(r.code), 0), price: rs.length ? Math.min(...rs.map((r) => r.price)) : 0 }; };

  // ============ Trang ch\u1ee7 ============
  P['trang-chu'] = {
    title: 'H\u1ec7 th\u1ed1ng k\u00fd t\u00fac x\u00e1 tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An',
    render: () => {
      const t4 = typeInfo(4), t6 = typeInfo(6);
      const evs = K.db.events.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      const order = ['EV-01', 'EV-02', 'EV-03']; evs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      const s = K.db.session;
      return `${App.pubHeader('trang-chu')}
      <section class="h13" aria-labelledby="h13-title"><div class="h13-stage">
        <picture class="h13-art">
          <source media="(max-width: 1099px)" srcset="${H13}hero-art-1x.webp 1226w, ${H13}hero-art-2x.webp 2452w" sizes="100vw" width="1226" height="686">
          <img data-mx="1" data-v8i="1" src="${H13}hero-2x.webp" srcset="${H13}hero-1x.webp 1774w, ${H13}hero-2x.webp 3548w, ${H13}hero-4x.webp 7096w" sizes="100vw" width="1774" height="686" fetchpriority="high" decoding="async" alt="Sinh vi\u00ean \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An \u0111\u1ecdc s\u00e1ch, h\u1ecdc nh\u00f3m \u1edf th\u01b0 vi\u1ec7n v\u00e0 ph\u00f2ng \u1edf k\u00fd t\u00fac x\u00e1">
        </picture>
        <div class="h13-copy">
          <p class="h13-kicker t13"><img class="h13-gl" data-mx="1" data-v8i="1" src="${H13}gold-line.png" width="252" height="40" alt="">K\u00fd t\u00fac x\u00e1 \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An</p>
          <h1 id="h13-title"><span class="h13-l1 t13">\u1ede ti\u1ec7n nghi</span><span class="h13-l2 t13">H\u1ecdc h\u1ebft m\u00ecnh</span></h1>
          <img class="h13-swoosh pos13" data-mx="1" data-v8i="1" src="${H13}swoosh.png" width="1288" height="188" alt="">
          <div class="h13-cta"><a href="#" class="h13-btn h13-red" data-go="phong-o">${mk('ic-btn-bed', 'm13-bed')}<span class="t13">Kh\u00e1m ph\u00e1 ph\u00f2ng \u1edf</span>${mk('ic-btn-arrow', 'm13-arrow')}</a><a href="#" class="h13-btn h13-line" data-go="${App.portalGo()}">${mk('ic-user', 'm13-user')}<span class="t13">${s && s.role === 'admin' ? 'Trang qu\u1ea3n l\u00fd' : 'C\u1ed5ng sinh vi\u00ean'}</span></a></div>
        </div></div></section>
      <section class="s13" aria-label="K\u00fd t\u00fac x\u00e1 trong s\u1ed1 li\u1ec7u"><div class="s13-in">
        ${[['ic-building', b2(K.khus().length), 'T\u1ea7ng nh\u00e0'], ['ic-bed', b2(K.db.rooms.length), 'Ph\u00f2ng \u1edf'], ['ic-users', b2(K.db.session?.role !== 'admin' && K.db.publicStats ? K.db.publicStats.residents : K.db.students.filter((x) => x.status === 'dang-o').length), 'Sinh vi\u00ean'], ['ic-bed-check', b2(K.db.rooms.reduce((n, r) => n + K.freeBeds(r.code), 0)), 'Ch\u1ed7 tr\u1ed1ng'], ['ic-database', '', 'S\u1ed1 li\u1ec7u h\u1ec7 th\u1ed1ng']].map(([i, n, t], k) => `<div class="s13-it s13-${k + 1}">${mk(i, 's13-ic')}${n ? `<b class="t13">${n}</b>` : ''}<span class="t13">${t}</span></div>`).join('')}
      </div></section>
      <div class="home-flow">
        <section class="hs">${head('01', 'H\u1ec7 th\u1ed1ng k\u00fd t\u00fac x\u00e1 tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An', 'T\u00ecm ph\u00f2ng, \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa, tra c\u1ee9u h\u1ed3 s\u01a1, theo d\u00f5i h\u00f3a \u0111\u01a1n v\u00e0 g\u1eedi y\u00eau c\u1ea7u s\u1eeda ch\u1eefa tr\u00ean c\u1ed5ng sinh vi\u00ean.', ['Xem t\u1ea5t c\u1ea3 ph\u00f2ng \u1edf', 'phong-o'])}
          <div class="hcards">${[['h_room4', 'Ph\u00f2ng 4 ng\u01b0\u1eddi', 'Kh\u00f4ng gian r\u1ed9ng r\u00e3i, tho\u00e1ng m\u00e1t d\u00e0nh cho nh\u00f3m b\u1ea1n th\u00e2n.', 'users', 'cap4', t4], ['h_room6', 'Ph\u00f2ng 6 ng\u01b0\u1eddi', 'Ph\u00f9 h\u1ee3p v\u1edbi sinh vi\u00ean y\u00eau th\u00edch s\u1ef1 s\u1ebb chia v\u00e0 k\u1ebft n\u1ed1i.', 'house', 'cap6', t6], ['h_common', 'Kh\u00f4ng gian sinh ho\u1ea1t', 'Ph\u00f2ng sinh ho\u1ea1t chung, khu t\u1ef1 h\u1ecdc, th\u01b0 vi\u1ec7n mini v\u00e0 nhi\u1ec1u ti\u1ec7n \u00edch kh\u00e1c.', 'sofa', 'tien-ich', null]].map(([img, t, d, i, go, info]) => `<article class="hcard"><img src="${K.A(img)}" alt="${t}"><div class="hcard-b"><h3>${t}</h3><p>${ic(i)}<span>${d}</span></p>${info ? `<div class="hcard-meta"><span>${info.free ? 'C\u00f2n ' + info.free + ' gi\u01b0\u1eddng' : 'T\u1ea1m h\u1ebft gi\u01b0\u1eddng'}</span><span>T\u1eeb ${money(info.price)}/th\u00e1ng</span></div>` : '<div class="hcard-meta"><span>M\u1edf c\u1eeda 6:00 \u2013 23:00</span><span>Mi\u1ec5n ph\u00ed</span></div>'}<a href="#" class="hs-link" data-room="${go}">Xem chi ti\u1ebft ${ic('arrow-right')}</a></div></article>`).join('')}</div></section>
        <section class="hs hs-ready">${head('02', 'S\u1eb5n s\u00e0ng ng\u00e0y nh\u1eadp h\u1ecdc', '\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa tr\u1ef1c tuy\u1ebfn v\u00e0 chu\u1ea9n b\u1ecb h\u00e0nh trang th\u1eadt d\u1ec5 d\u00e0ng.')}
          <div class="ready"><div class="rtiles">${[['file-search', 'Tra c\u1ee9u h\u1ed3 s\u01a1', 'Xem tr\u1ea1ng th\u00e1i \u0111\u0103ng k\u00fd c\u1ee7a b\u1ea1n.', 'tra-cuu'], ['credit-card', 'Thanh to\u00e1n', 'Thanh to\u00e1n ph\u00ed l\u01b0u tr\u00fa tr\u1ef1c tuy\u1ebfn.', 'sv-hoa-don'], ['wrench', 'Y\u00eau c\u1ea7u s\u1eeda ch\u1eefa', 'G\u1eedi y\u00eau c\u1ea7u h\u1ed7 tr\u1ee3 khi c\u1ea7n thi\u1ebft.', 'sv-sua-chua'], ['book-open-check', 'H\u01b0\u1edbng d\u1eabn', 'Xem h\u01b0\u1edbng d\u1eabn t\u1eebng b\u01b0\u1edbc chi ti\u1ebft.', 'huong-dan']].map(([i, t, d, g]) => `<a href="#" class="rtile" data-go="${g}"><span class="rt-ic">${ic(i)}</span><b>${t}</b><small>${d}</small></a>`).join('')}</div>
            <div class="ready-art"><img src="${K.A('h_ready')}" alt=""><div class="rcheck">${['Ho\u00e0n thi\u1ec7n h\u1ed3 s\u01a1', 'Chu\u1ea9n b\u1ecb gi\u1ea5y t\u1edd', 'Thanh to\u00e1n ph\u00ed', 'S\u1eb5n s\u00e0ng nh\u1eadp h\u1ecdc'].map((t) => `<span>${ic('check')}${t}</span>`).join('')}</div></div></div></section>
        <section class="hs">${head('03', 'Vi\u1ebft ti\u1ebfp thanh xu\u00e2n t\u1ea1i NAU', 'C\u00f9ng nhau t\u1ea1o n\u00ean nh\u1eefng k\u1ef7 ni\u1ec7m \u0111\u00e1ng nh\u1edb trong qu\u00e3ng \u0111\u1eddi sinh vi\u00ean.', ['Xem t\u1ea5t c\u1ea3 s\u1ef1 ki\u1ec7n', 'su-kien'])}
          <div class="hcards ev">${evs.map((e) => `<article class="hcard"><button class="hcard-ph" data-album="${e.id}" aria-label="Xem album ${esc(e.title)}"><img src="${K.A(e.cover)}" alt=""></button><div class="hcard-b"><h3>${esc(e.title)}</h3><p class="plain">${esc(e.desc)}</p><a href="#" class="hs-link" data-album="${e.id}">Xem album ${ic('arrow-right')}</a></div></article>`).join('')}</div>${CREDIT}</section>
        <section class="hs hs-life"><div class="life-txt">${head('', 'H\u1ecdc t\u1eadp, ngh\u1ec9 ng\u01a1i v\u00e0 k\u1ebft n\u1ed1i', 'Nhi\u1ec1u ti\u1ec7n \u00edch \u0111\u1ed3ng h\u00e0nh c\u00f9ng cu\u1ed9c s\u1ed1ng sinh vi\u00ean n\u0103ng \u0111\u1ed9ng.')}
          <div class="life-ic">${[['book-open', 'Kh\u00f4ng gian h\u1ecdc t\u1eadp', 'Ph\u00f2ng h\u1ecdc chung, th\u01b0 vi\u1ec7n mini, kh\u00f4ng gian y\u00ean t\u0129nh.'], ['users', 'K\u1ebft n\u1ed1i b\u1ea1n b\u00e8', 'Giao l\u01b0u, sinh ho\u1ea1t c\u00e2u l\u1ea1c b\u1ed9, tham gia ho\u1ea1t \u0111\u1ed9ng v\u0103n h\u00f3a.'], ['trophy', 'Th\u1ec3 thao', 'S\u00e2n b\u00f3ng, s\u00e2n th\u1ec3 thao, n\u00e2ng cao s\u1ee9c kh\u1ecfe.'], ['heart', 'H\u1ed7 tr\u1ee3 sinh vi\u00ean', '\u0110\u1ed9i ng\u0169 h\u1ed7 tr\u1ee3 lu\u00f4n s\u1eb5n s\u00e0ng gi\u1ea3i \u0111\u00e1p v\u00e0 \u0111\u1ed3ng h\u00e0nh.']].map(([i, t, d]) => `<a href="#" data-go="tien-ich"><span>${ic(i)}</span><b>${t}</b><small>${d}</small></a>`).join('')}</div></div><img class="life-art" src="${K.A('h_guitar')}" alt="Sinh vi\u00ean ca h\u00e1t c\u00f9ng nhau"></section>
        <section class="hs">${head('cam', 'Kho\u1ea3nh kh\u1eafc sinh vi\u00ean', 'Nh\u1eefng n\u1ee5 c\u01b0\u1eddi, ho\u1ea1t \u0111\u1ed9ng v\u00e0 k\u1ef7 ni\u1ec7m \u0111\u1eb9p t\u1ea1i K\u00fd t\u00fac x\u00e1 \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An.', ['Xem th\u00eam ho\u1ea1t \u0111\u1ed9ng', 'su-kien#sk-moments'])}
          <div class="hcards mo">${MOMENTS.slice(0, 3).map(([p, t], k) => `<button class="momcard" data-moment="${k}"><img src="${K.A(p)}" alt=""><span>${t}</span><i>${ic('chevron-right')}</i></button>`).join('')}</div>${CREDIT}</section>
      </div>
      ${App.homeGuide()}
      ${App.homeContact()}
      <section class="hcta"><img src="${K.A('h_cta')}" width="2172" height="724" decoding="async" alt=""><div class="hcta-in"><h2>S\u1eb5n s\u00e0ng cho h\u00e0nh tr\u00ecnh m\u1edbi?</h2><p>M\u1ed9t n\u01a1i \u1edf t\u1ed1t l\u00e0 kh\u1edfi \u0111\u1ea7u cho nh\u1eefng tr\u1ea3i nghi\u1ec7m tuy\u1ec7t v\u1eddi t\u1ea1i \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An.<br>H\u00e3y \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa ngay h\u00f4m nay!</p><a href="#" class="btn btn-red" data-go="${K.db.session && K.db.session.role === 'student' ? 'sv-dang-ky-luu-tru' : 'dang-ky'}">\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa ${ic('arrow-right')}</a></div></section>
      ${App.pubFooter()}`;
    },
    mount: (root) => {
      root.querySelectorAll('[data-room]').forEach((a) => a.onclick = (e) => { e.preventDefault(); const g = a.dataset.room; if (g === 'tien-ich') return App.go('tien-ich'); App.st.rooms = { khu: '', cap: g === 'cap4' ? 4 : 6, avail: true, desk: false, balcony: false, q: '', sort: 'free', page: 1 }; App.go('phong-o'); });
      root.querySelectorAll('[data-album]').forEach((a) => a.onclick = (e) => { e.preventDefault(); const ev = K.db.events.find((x) => x.id === a.dataset.album); App.lightbox(ev.photos, 0); });
      root.querySelectorAll('[data-moment]').forEach((b) => b.onclick = () => App.lightbox(MOMENTS, +b.dataset.moment));
      App.bindHomeContact(root);
      bindFooter(root);
    },
  };

  // khung trang kh\u00e1ch c\u00f3 ti\u00eau \u0111\u1ec1
  const page = (active, art, crumb, title, desc, body) => `${App.pubHeader(active)}<section class="pbanner"><img class="art" src="${K.A(art)}" alt=""><div class="pbanner-in">${App.crumb([['Trang ch\u1ee7', 'trang-chu'], crumb])}<h1>${title}${spark}</h1><p>${desc}</p></div></section><div class="gpage">${body}</div>${App.pubFooter()}`;

  // ============ Ti\u1ec7n \u00edch ============
  const AMEN = [['wifi', 'Wi-Fi t\u1ed1c \u0111\u1ed9 cao', 'Ph\u1ee7 s\u00f3ng to\u00e0n b\u1ed9 ph\u00f2ng \u1edf v\u00e0 khu sinh ho\u1ea1t chung.', 'blue'], ['book-open', 'Ph\u00f2ng t\u1ef1 h\u1ecdc', 'M\u1edf c\u1eeda 6:00 \u2013 23:00, y\u00ean t\u0129nh, \u0111\u1ee7 \u00e1nh s\u00e1ng.', 'red'], ['shirt', 'Gi\u1eb7t s\u1ea5y', 'M\u00e1y gi\u1eb7t, m\u00e1y s\u1ea5y t\u1ef1 ph\u1ee5c v\u1ee5 t\u1ea1i m\u1ed7i t\u1ea7ng.', 'green'], ['utensils', 'Nh\u00e0 \u0103n \u2013 c\u0103ng tin', 'Su\u1ea5t \u0103n sinh vi\u00ean gi\u00e1 h\u1ee3p l\u00fd, m\u1edf c\u1ea3 ng\u00e0y.', 'amber'], ['shield-check', 'An ninh 24/7', 'B\u1ea3o v\u1ec7 tr\u1ef1c, camera v\u00e0 th\u1ebb ra v\u00e0o.', 'blue'], ['dumbbell', 'S\u00e2n th\u1ec3 thao', 'S\u00e2n b\u00f3ng chuy\u1ec1n, c\u1ea7u l\u00f4ng v\u00e0 ph\u00f2ng gym mini.', 'red'], ['zap', '\u0110i\u1ec7n n\u01b0\u1edbc \u1ed5n \u0111\u1ecbnh', 'Ghi ch\u1ec9 s\u1ed1 minh b\u1ea1ch, t\u00ednh \u0111\u00fang theo s\u1eed d\u1ee5ng.', 'green'], ['heart-pulse', 'Y t\u1ebf', 'Ph\u00f2ng y t\u1ebf c\u01a1 b\u1ea3n, li\u00ean k\u1ebft tr\u1ea1m y t\u1ebf ph\u01b0\u1eddng.', 'amber']];
  P['tien-ich'] = {
    title: 'Ti\u1ec7n \u00edch',
    render: () => page('tien-ich', 'bn_dien', 'Ti\u1ec7n \u00edch', 'H\u1ecdc t\u1eadp, ngh\u1ec9 ng\u01a1i v\u00e0 k\u1ebft n\u1ed1i', 'M\u1ecdi th\u1ee9 b\u1ea1n c\u1ea7n cho m\u1ed9t n\u0103m h\u1ecdc tr\u1ecdn v\u1eb9n \u0111\u1ec1u c\u00f3 trong khu\u00f4n vi\u00ean k\u00fd t\u00fac x\u00e1.', `
      <section class="hs">${head('', 'Kh\u00f4ng gian chung', 'Nh\u1eefng n\u01a1i b\u1ea1n s\u1ebd h\u1ecdc t\u1eadp, g\u1eb7p g\u1ee1 v\u00e0 th\u01b0 gi\u00e3n m\u1ed7i ng\u00e0y.')}
        <div class="spaces">${[['h_common', 'Ph\u00f2ng sinh ho\u1ea1t chung', 'Sofa, b\u00e0n nh\u00f3m, TV v\u00e0 g\u00f3c \u0111\u1ecdc s\u00e1ch. \u0110\u1eb7t ch\u1ed7 cho ho\u1ea1t \u0111\u1ed9ng c\u00e2u l\u1ea1c b\u1ed9 t\u1ea1i qu\u1ea7y t\u1ea7ng 1.', 'T\u1ea7ng 1 \u00b7 6:00 \u2013 23:00'], ['study', 'Th\u01b0 vi\u1ec7n mini & ph\u00f2ng t\u1ef1 h\u1ecdc', 'H\u01a1n 2.000 \u0111\u1ea7u s\u00e1ch, b\u00e0n h\u1ecdc ri\u00eang c\u00f3 \u0111\u00e8n v\u00e0 \u1ed5 c\u1eafm, gi\u1eef y\u00ean l\u1eb7ng tuy\u1ec7t \u0111\u1ed1i.', 'T\u1ea7ng 2 \u00b7 6:00 \u2013 23:00'], ['h_room6', 'Ph\u00f2ng \u1edf ti\u00eau chu\u1ea9n', 'M\u1ed7i gi\u01b0\u1eddng c\u00f3 b\u00e0n h\u1ecdc, t\u1ee7 c\u00e1 nh\u00e2n c\u00f3 kh\u00f3a; ph\u00f2ng c\u00f3 khu v\u1ec7 sinh ri\u00eang.', 'T\u1ea7ng 1 \u2013 4'], ['community_big', 'S\u00e2n sinh ho\u1ea1t ngo\u00e0i tr\u1eddi', 'N\u01a1i t\u1ed5 ch\u1ee9c sinh ho\u1ea1t c\u1ed9ng \u0111\u1ed3ng, v\u0103n ngh\u1ec7 v\u00e0 c\u00e1c gi\u1ea3i th\u1ec3 thao.', 'Tr\u01b0\u1edbc t\u00f2a nh\u00e0']].map(([img, t, d, m]) => `<article class="space"><img src="${K.A(img)}" alt="${t}"><div><span class="badge b-blue b-sm">${m}</span><h3>${t}</h3><p>${d}</p></div></article>`).join('')}</div></section>
      <section class="hs">${head('', 'Ti\u1ec7n \u00edch \u0111i k\u00e8m', '\u0110\u00e3 bao g\u1ed3m trong ti\u1ec1n ph\u00f2ng, tr\u1eeb \u0111i\u1ec7n n\u01b0\u1edbc v\u00e0 gi\u1eb7t s\u1ea5y t\u00ednh theo s\u1eed d\u1ee5ng.')}<div class="amen-grid">${AMEN.map(([i, t, d, c]) => `<div class="amen-card"><span class="amen-ic ${c}">${ic(i)}</span><b>${t}</b><p>${d}</p></div>`).join('')}</div></section>
      <section class="hs two-col"><div class="card pad"><h3 class="card-t" style="font-size:20px">${ic('clock')}Gi\u1edd ho\u1ea1t \u0111\u1ed9ng</h3><div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><tbody>${[['C\u1ed5ng k\u00fd t\u00fac x\u00e1', '5:00 \u2013 23:00'], ['Qu\u1ea7y ti\u1ebfp nh\u1eadn', '7:30 \u2013 17:00 (Th\u1ee9 Hai \u2013 Th\u1ee9 B\u1ea3y)'], ['Ph\u00f2ng t\u1ef1 h\u1ecdc, th\u01b0 vi\u1ec7n', '6:00 \u2013 23:00'], ['Khu gi\u1eb7t s\u1ea5y', '6:00 \u2013 22:00'], ['Kh\u00e1ch \u0111\u1ebfn th\u0103m', '7:00 \u2013 22:00'], ['B\u1ea3o v\u1ec7, y t\u1ebf kh\u1ea9n c\u1ea5p', '24/7']].map(([a, b]) => `<tr><td>${a}</td><td class="r"><b>${b}</b></td></tr>`).join('')}</tbody></table></div></div>
        <div class="card pad"><h3 class="card-t" style="font-size:20px">${ic('book-open-check')}N\u1ed9i quy ch\u00ednh</h3><ol class="rules-ol">${App.RULES.map((r) => `<li>${r}</li>`).join('')}</ol><a href="#" class="btn btn-outline" data-go="huong-dan">${ic('book-open')}Xem h\u01b0\u1edbng d\u1eabn \u0111\u1ea7y \u0111\u1ee7</a></div></section>`),
    mount: (root) => bindFooter(root),
  };

  // ============ S\u1ef1 ki\u1ec7n ============
  P['su-kien'] = {
    title: 'S\u1ef1 ki\u1ec7n',
    render: () => {
      const st = App.state('sk', { cat: '' });
      const me = K.me();
      const cats = ['', 'V\u0103n h\u00f3a', 'Th\u1ec3 thao', 'H\u1ecdc t\u1eadp'];
      const evs = K.db.events.filter((e) => !st.cat || e.cat === st.cat).sort((a, b) => b.date.localeCompare(a.date));
      const ups = K.db.upcoming.filter((e) => !st.cat || e.cat === st.cat).sort((a, b) => a.date.localeCompare(b.date));
      return page('su-kien', 'bn_tamvang', 'S\u1ef1 ki\u1ec7n', 'Vi\u1ebft ti\u1ebfp thanh xu\u00e2n t\u1ea1i NAU', 'S\u1ef1 ki\u1ec7n, ho\u1ea1t \u0111\u1ed9ng v\u00e0 nh\u1eefng kho\u1ea3nh kh\u1eafc \u0111\u00e1ng nh\u1edb c\u1ee7a sinh vi\u00ean k\u00fd t\u00fac x\u00e1.', `
        <div class="seg sk-cats">${cats.map((c) => `<button class="pill ${st.cat === c ? 'on' : ''}" data-cat="${c}">${c || 'T\u1ea5t c\u1ea3'}</button>`).join('')}</div>
        <section class="hs">${head('', 'S\u1eafp di\u1ec5n ra', '\u0110\u0103ng k\u00fd tham gia \u0111\u1ec3 nh\u1eadn nh\u1eafc l\u1ecbch tr\u00ean c\u1ed5ng sinh vi\u00ean.')}
          <div class="ups">${ups.map((e) => { const regs = K.db.eventRegs[e.id] || []; const joined = me && regs.includes(me.id); const [y, m, d] = e.date.split('-'); return `<article class="up"><div class="up-date"><b>${d}</b><small>Th\u00e1ng ${+m}</small><small>${y}</small></div><div class="up-b"><span class="badge b-blue b-sm">${e.cat}</span><h3>${esc(e.title)}</h3><p>${esc(e.desc)}</p><div class="up-meta"><span>${ic('clock')}${e.time}</span><span>${ic('map-pin')}${esc(e.place)}</span><span>${ic('users')}${regs.length}/${e.cap} \u0111\u0103ng k\u00fd</span></div></div><button class="btn ${joined ? 'btn-outline' : 'btn-red'}" data-join="${e.id}">${joined ? ic('check') + '\u0110\u00e3 \u0111\u0103ng k\u00fd' : '\u0110\u0103ng k\u00fd tham gia'}</button></article>`; }).join('') || '<p class="muted">Kh\u00f4ng c\u00f3 s\u1ef1 ki\u1ec7n s\u1eafp di\u1ec5n ra.</p>'}</div></section>
        <section class="hs">${head('', 'Album s\u1ef1 ki\u1ec7n', 'B\u1ea5m v\u00e0o \u1ea3nh \u0111\u1ec3 xem to\u00e0n b\u1ed9 album.')}<div class="hcards ev">${evs.map((e) => `<article class="hcard"><button class="hcard-ph" data-album="${e.id}" aria-label="Xem album"><img src="${K.A(e.cover)}" alt=""><span class="ph-count">${ic('images')}${e.photos.length} \u1ea3nh</span></button><div class="hcard-b"><div class="row small muted" style="gap:8px">${ic('calendar-days')}${dmy(e.date)} \u00b7 ${esc(e.place)}</div><h3>${esc(e.title)}</h3><p class="plain">${esc(e.desc)}</p><a href="#" class="hs-link" data-album="${e.id}">Xem album ${ic('arrow-right')}</a></div></article>`).join('') || '<p class="muted">Ch\u01b0a c\u00f3 album trong m\u1ee5c n\u00e0y.</p>'}</div>${CREDIT}</section>
        <section class="hs" id="sk-moments">${head('cam', 'Kho\u1ea3nh kh\u1eafc sinh vi\u00ean', 'Nh\u1eefng n\u1ee5 c\u01b0\u1eddi, ho\u1ea1t \u0111\u1ed9ng v\u00e0 k\u1ef7 ni\u1ec7m \u0111\u1eb9p t\u1ea1i K\u00fd t\u00fac x\u00e1 \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An.')}<div class="moments">${MOMENTS.map(([p, t], k) => `<button class="momcard" data-moment="${k}"><img src="${K.A(p)}" alt=""><span>${t}</span><i>${ic('chevron-right')}</i></button>`).join('')}</div>${CREDIT}</section>`);
    },
    mount: (root) => {
      const st = App.st.sk;
      root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { st.cat = b.dataset.cat; App.refresh(); });
      root.querySelectorAll('[data-album]').forEach((a) => a.onclick = (e) => { e.preventDefault(); App.lightbox(K.db.events.find((x) => x.id === a.dataset.album).photos, 0); });
      root.querySelectorAll('[data-moment]').forEach((b) => b.onclick = () => App.lightbox(MOMENTS, +b.dataset.moment));
      root.querySelectorAll('[data-join]').forEach((b) => b.onclick = () => {
        const s = K.db.session; const ev = K.db.upcoming.find((x) => x.id === b.dataset.join);
        if (!s || s.role !== 'student') { App.pendingRoute = null; App.st.login = { role: 'student', msg: '\u0110\u0103ng nh\u1eadp t\u00e0i kho\u1ea3n sinh vi\u00ean \u0111\u1ec3 \u0111\u0103ng k\u00fd tham gia \u201c' + ev.title + '\u201d.' }; return App.go('dang-nhap'); }
        const regs = (K.db.eventRegs[ev.id] = K.db.eventRegs[ev.id] || []);
        if (regs.includes(s.id)) { K.db.eventRegs[ev.id] = regs.filter((x) => x !== s.id); App.toast('\u0110\u00e3 h\u1ee7y \u0111\u0103ng k\u00fd \u201c' + ev.title + '\u201d'); }
        else { if (regs.length >= ev.cap) return App.toast('S\u1ef1 ki\u1ec7n \u0111\u00e3 \u0111\u1ee7 s\u1ed1 l\u01b0\u1ee3ng \u0111\u0103ng k\u00fd', 'err'); regs.push(s.id); K.db.notifications.unshift({ id: 'N' + Date.now(), to: s.id, title: '\u0110\u00e3 \u0111\u0103ng k\u00fd: ' + ev.title, summary: dmy(ev.date) + ' \u00b7 ' + ev.time + ' \u00b7 ' + ev.place, cat: 'Ho\u1ea1t \u0111\u1ed9ng', icon: 'ni_megaphone', time: 'V\u1eeba xong', author: 'Ban qu\u1ea3n l\u00fd k\u00fd t\u00fac x\u00e1', month: 'Th\u00e1ng 10/2026', read: false, body: ['B\u1ea1n \u0111\u00e3 \u0111\u0103ng k\u00fd tham gia \u201c' + ev.title + '\u201d.', 'Th\u1eddi gian: ' + dmy(ev.date) + ', ' + ev.time + '. \u0110\u1ecba \u0111i\u1ec3m: ' + ev.place + '.'] }); App.toast('\u0110\u00e3 \u0111\u0103ng k\u00fd tham gia. L\u1ecbch \u0111\u01b0\u1ee3c g\u1eedi v\u00e0o m\u1ee5c Th\u00f4ng b\u00e1o c\u1ee7a b\u1ea1n.'); }
        K.save(); App.refresh();
      });
      bindFooter(root);
    },
  };

  // ============ H\u01b0\u1edbng d\u1eabn ============
  P['huong-dan'] = {
    title: 'H\u01b0\u1edbng d\u1eabn',
    render: () => {
      const types = [2, 4, 6, 8].map((b) => { const rs = K.db.rooms.filter((r) => r.beds === b && !r.maint); return rs.length ? { b, n: rs.length, price: Math.min(...rs.map((r) => r.price)), free: rs.reduce((s, r) => s + K.freeBeds(r.code), 0) } : null; }).filter(Boolean);
      return page('huong-dan', 'bn_vipham', 'H\u01b0\u1edbng d\u1eabn', 'H\u01b0\u1edbng d\u1eabn \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa', 'C\u00e1c b\u01b0\u1edbc, gi\u1ea5y t\u1edd, chi ph\u00ed v\u00e0 c\u00e2u tr\u1ea3 l\u1eddi cho nh\u1eefng th\u1eafc m\u1eafc th\u01b0\u1eddng g\u1eb7p.', `
        <section class="hs">${head('01', 'Quy tr\u00ecnh \u0111\u0103ng k\u00fd', 'T\u1eeb l\u00fac ch\u1ecdn ph\u00f2ng \u0111\u1ebfn ng\u00e0y nh\u1eadn ch\u00eca kh\u00f3a.')}
          <div class="hd-steps">${[['search', 'Ch\u1ecdn ph\u00f2ng', 'Xem ph\u00f2ng c\u00f2n ch\u1ed7, ch\u1ecdn gi\u01b0\u1eddng tr\u1ed1ng ph\u00f9 h\u1ee3p.', 'phong-o', 'T\u00ecm ph\u00f2ng'], ['user-check', 'K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n', 'Nh\u1eadp m\u00e3 sinh vi\u00ean, nh\u1eadn m\u00e3 k\u00edch ho\u1ea1t qua email tr\u01b0\u1eddng ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1.', 'dang-ky', 'K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n'], ['file-pen-line', 'G\u1eedi h\u1ed3 s\u01a1', '\u0110i\u1ec1n th\u00f4ng tin, t\u1ea3i gi\u1ea5y t\u1edd v\u00e0 g\u1eedi h\u1ed3 s\u01a1 tr\u1ef1c tuy\u1ebfn.', 'sv-dang-ky-luu-tru', '\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa'], ['badge-check', 'Nh\u1eadn k\u1ebft qu\u1ea3', 'Ban qu\u1ea3n l\u00fd duy\u1ec7t trong 3 \u2013 5 ng\u00e0y l\u00e0m vi\u1ec7c.', 'tra-cuu', 'Tra c\u1ee9u h\u1ed3 s\u01a1'], ['key-round', 'Nh\u1eadn ph\u00f2ng', 'X\u00e1c nh\u1eadn th\u1ecfa thu\u1eadn, \u0111\u00f3ng ph\u00ed v\u00e0 nh\u1eadn ch\u00eca kh\u00f3a.', '', '']].map(([i, t, d, g, l], k) => `<div class="hd-step"><span class="hd-n">${k + 1}</span><span class="amen-ic blue">${ic(i)}</span><b>${t}</b><p>${d}</p>${g ? `<a href="#" class="hs-link" data-go="${g}">${l} ${ic('arrow-right')}</a>` : ''}</div>`).join('')}</div></section>
        <section class="hs two-col"><div class="card pad"><h3 class="card-t" style="font-size:20px">${ic('folder-check')}Gi\u1ea5y t\u1edd c\u1ea7n chu\u1ea9n b\u1ecb</h3><ul class="doc-list">${[['Gi\u1ea5y x\u00e1c nh\u1eadn sinh vi\u00ean', 'Ho\u1eb7c gi\u1ea5y b\u00e1o nh\u1eadp h\u1ecdc v\u1edbi t\u00e2n sinh vi\u00ean.'], ['B\u1ea3n sao CCCD', 'Ch\u1ee5p r\u00f5 hai m\u1eb7t.'], ['\u1ea2nh th\u1ebb 3x4', '\u1ea2nh ch\u1ee5p trong 6 th\u00e1ng g\u1ea7n nh\u1ea5t.'], ['\u0110\u01a1n \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa', '\u0110i\u1ec1n tr\u1ef1c tuy\u1ebfn khi g\u1eedi h\u1ed3 s\u01a1.'], ['Gi\u1ea5y x\u00e1c nh\u1eadn di\u1ec7n \u01b0u ti\u00ean', 'N\u1ebfu thu\u1ed9c di\u1ec7n ch\u00ednh s\u00e1ch, h\u1ed9 ngh\u00e8o, c\u1eadn ngh\u00e8o.']].map(([t, d]) => `<li>${ic('circle-check')}<span><b>${t}</b><small>${d}</small></span></li>`).join('')}</ul></div>
          <div class="card pad"><h3 class="card-t" style="font-size:20px">${ic('receipt-text')}B\u1ea3ng gi\u00e1 n\u0103m h\u1ecdc 2026 \u2013 2027</h3><div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Lo\u1ea1i ph\u00f2ng</th><th class="c">Gi\u01b0\u1eddng tr\u1ed1ng</th><th class="r">Gi\u00e1 / th\u00e1ng</th></tr></thead><tbody>${types.map((t) => `<tr><td>Ph\u00f2ng ${t.b} ng\u01b0\u1eddi</td><td class="c num">${t.free || '<span class="muted">H\u1ebft</span>'}</td><td class="r num"><b style="color:var(--red)">${money(t.price)}</b></td></tr>`).join('')}<tr><td>Ti\u1ec1n c\u1ecdc (ho\u00e0n l\u1ea1i khi tr\u1ea3 ph\u00f2ng)</td><td></td><td class="r num"><b>${money(500000)}</b></td></tr></tbody></table></div><p class="muted small" style="margin-top:10px">\u0110i\u1ec7n ${money(K.db.prices.e)}/kWh, n\u01b0\u1edbc ${money(K.db.prices.w)}/m\u00b3, chia theo s\u1ed1 ng\u01b0\u1eddi trong ph\u00f2ng (b\u00ecnh qu\u00e2n 50.000\u0111/ng\u01b0\u1eddi/th\u00e1ng).</p></div></section>
        <section class="hs" id="hd-faq">${head('q', 'C\u00e2u h\u1ecfi th\u01b0\u1eddng g\u1eb7p', 'Kh\u00f4ng t\u00ecm th\u1ea5y c\u00e2u tr\u1ea3 l\u1eddi? G\u1eedi c\u00e2u h\u1ecfi cho Ban qu\u1ea3n l\u00fd \u1edf cu\u1ed1i trang.')}${faqList(FAQ, 0)}</section>
        <section class="hs two-col" id="hd-contact"><div><h3 class="card-t" style="font-size:22px">${ic('headphones')}C\u1ea7n t\u01b0 v\u1ea5n th\u00eam?</h3><p class="muted" style="margin:8px 0 16px;line-height:1.6">Ban qu\u1ea3n l\u00fd ph\u1ea3n h\u1ed3i trong gi\u1edd h\u00e0nh ch\u00ednh. Tr\u01b0\u1eddng h\u1ee3p kh\u1ea9n c\u1ea5p ngo\u00e0i gi\u1edd, g\u1ecdi hotline tr\u1ef1c 24/7.</p><div class="contact-list">${[['phone', 'Hotline', K.db.general.hotline], ['mail', 'Email', K.db.general.email], ['map-pin', '\u0110\u1ecba ch\u1ec9', K.db.general.address], ['clock', 'Gi\u1edd l\u00e0m vi\u1ec7c', '7:30 \u2013 17:00, Th\u1ee9 Hai \u2013 Th\u1ee9 B\u1ea3y']].map(([i, t, v]) => `<div><span class="amen-ic blue">${ic(i)}</span><span><small>${t}</small><b>${esc(v)}</b></span></div>`).join('')}</div></div>
          <form class="card pad" id="hc-form" novalidate><h3 style="font-size:20px">G\u1eedi c\u00e2u h\u1ecfi</h3><div class="grid g2" style="gap:14px;margin-top:14px"><div class="field"><label for="hc-name">H\u1ecd v\u00e0 t\u00ean <span class="req">*</span></label><input id="hc-name" class="input" autocomplete="name"></div><div class="field"><label for="hc-contact">Email ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i <span class="req">*</span></label><input id="hc-contact" class="input"></div></div><div class="field" style="margin-top:14px"><label for="hc-topic">Ch\u1ee7 \u0111\u1ec1</label>${sel('hc-topic', ['T\u01b0 v\u1ea5n ch\u1ecdn ph\u00f2ng', 'Th\u1ee7 t\u1ee5c \u0111\u0103ng k\u00fd', 'Chi ph\u00ed, thanh to\u00e1n', 'Kh\u00e1c'], 'T\u01b0 v\u1ea5n ch\u1ecdn ph\u00f2ng')}</div><div class="field" style="margin-top:14px"><label for="hc-msg">N\u1ed9i dung <span class="req">*</span></label><textarea id="hc-msg" class="textarea"></textarea></div><p class="err" id="hc-err" hidden style="margin-top:8px"></p><button class="btn btn-red btn-block" style="margin-top:16px">${ic('send')}G\u1eedi c\u00e2u h\u1ecfi</button></form></section>`);
    },
    mount: (root) => {
      const f = root.querySelector('#hc-form');
      f.onsubmit = async (e) => {
        e.preventDefault(); const v = (id) => f.querySelector(id).value.trim(); const err = f.querySelector('#hc-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
        if (!v('#hc-name')) return fail('Vui l\u00f2ng nh\u1eadp h\u1ecd v\u00e0 t\u00ean.');
        if (!/^\S+@\S+\.\S+$/.test(v('#hc-contact')) && !/^0\d{9}$/.test(v('#hc-contact').replace(/\s/g, ''))) return fail('Nh\u1eadp email h\u1ee3p l\u1ec7 ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i 10 ch\u1eef s\u1ed1.');
        if (v('#hc-msg').length < 10) return fail('N\u1ed9i dung c\u1ea7n t\u1ed1i thi\u1ec3u 10 k\u00fd t\u1ef1.');
        if (K.connected) {
          try { await K.sendContact({name:v('#hc-name'),contact:v('#hc-contact'),msg:v('#hc-msg')}); }
          catch (e) { return fail(e.message); }
          f.reset(); err.hidden = true; App.toast('\u0110\u00e3 g\u1eedi c\u00e2u h\u1ecfi \u0111\u1ebfn Ban qu\u1ea3n l\u00fd.'); return;
        }
        K.db.contacts.unshift({ id: 'LH-' + Date.now(), name: v('#hc-name'), contact: v('#hc-contact'), topic: v('#hc-topic'), msg: v('#hc-msg'), at: K.now(), done: false });
        K.save(); f.reset(); err.hidden = true; App.toast('\u0110\u00e3 g\u1eedi c\u00e2u h\u1ecfi. Ban qu\u1ea3n l\u00fd s\u1ebd li\u00ean h\u1ec7 l\u1ea1i v\u1edbi b\u1ea1n s\u1edbm.');
      };
      bindFooter(root);
    },
  };

  // ============ Tra c\u1ee9u h\u1ed3 s\u01a1 ============
  const APP_ST = { 'cho-duyet': ['Ch\u1edd duy\u1ec7t', 'orange'], 'can-bo-sung': ['C\u1ea7n b\u1ed5 sung', 'blue'], 'da-duyet': ['\u0110\u00e3 duy\u1ec7t', 'green'], 'tu-choi': ['T\u1eeb ch\u1ed1i', 'red'] };
  P['tra-cuu'] = {
    title: 'Tra c\u1ee9u h\u1ed3 s\u01a1',
    render: () => {
      const st = App.state('tc', { id: '', phone: '', found: null });
      let result = '';
      if (st.found) {
        const s = K.student(st.found); const apps = K.db.applications.filter((a) => a.student === s.id).slice().reverse();
        const tr = (K.db.transfers || []).filter((t) => t.student === s.id).slice(-1)[0];
        result = `<div class="card pad tc-res"><div class="row" style="gap:14px;flex-wrap:wrap">${av(s.avatar, 56)}<span style="flex:1"><b style="font-size:20px;color:var(--navy);display:block">${esc(s.name)}</b><small class="muted">${s.id}${s.faculty ? ' \u00b7 Khoa ' + esc(s.faculty) : ''}</small></span>${s.room ? `<span class="badge b-green pill-lg">${ic('bed-double')}\u0110ang \u1edf ${s.room} \u00b7 Gi\u01b0\u1eddng ${b2(s.bed)} \u00b7 T\u1ea7ng ${K.fl(s.room)}</span>` : s.status === 'da-tra' ? badge('\u0110\u00e3 tr\u1ea3 ph\u00f2ng', 'gray') : badge('Ch\u01b0a c\u00f3 ph\u00f2ng', 'orange')}</div>
          ${apps.length ? apps.map((a) => `<div class="tc-app"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="color:var(--navy)">${a.id} \u00b7 ${esc(a.type)}</b><span class="badge b-${APP_ST[a.status][1]}">${APP_ST[a.status][0]}</span></div><div class="small muted" style="margin-top:4px">N\u1ed9p ${a.date.slice(0, 10)} \u00b7 Ph\u00f2ng ${a.room} \u00b7 Gi\u01b0\u1eddng ${b2(a.bed)} \u00b7 ${esc(a.term)}</div>${App.v4.vline(a.history.map((h, i) => ({ t: h.t, d: h.d, s: h.s, st: i === a.history.length - 1 && a.status === 'cho-duyet' ? 'cur' : 'done' })))}${a.status === 'can-bo-sung' ? `<div class="warn-bar">${ic('file-pen-line')}<span><b>H\u1ed3 s\u01a1 c\u1ea7n b\u1ed5 sung gi\u1ea5y t\u1edd</b><small>${a.docs.filter((d) => !d.ok).map((d) => d.name).join(', ')}. \u0110\u0103ng nh\u1eadp c\u1ed5ng sinh vi\u00ean \u0111\u1ec3 b\u1ed5 sung.</small></span></div>` : ''}</div>`).join('') : '<p class="muted" style="margin-top:14px">Ch\u01b0a c\u00f3 h\u1ed3 s\u01a1 \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa.</p>'}
          ${tr ? `<div class="tc-app"><b style="color:var(--navy)">${tr.id} \u00b7 Chuy\u1ec3n ph\u00f2ng ${tr.from.room} \u2192 ${tr.to.room}</b><div class="small muted" style="margin-top:4px">G\u1eedi ${tr.at.slice(0, 10)} \u00b7 Tr\u1ea1ng th\u00e1i: ${{ 'cho-duyet': 'Ch\u1edd duy\u1ec7t', 'bo-sung': 'C\u1ea7n b\u1ed5 sung', 'cho-ban-giao': '\u0110\u00e3 duy\u1ec7t \u00b7 Ch\u1edd b\u00e0n giao', 'hoan-tat': 'Ho\u00e0n t\u1ea5t', 'tu-choi': 'T\u1eeb ch\u1ed1i', 'da-huy': '\u0110\u00e3 h\u1ee7y' }[tr.status]}</div></div>` : ''}
          <div class="row" style="margin-top:16px;flex-wrap:wrap"><a href="#" class="btn btn-red" data-go="dang-nhap">${ic('log-in')}\u0110\u0103ng nh\u1eadp \u0111\u1ec3 xem chi ti\u1ebft</a><button class="btn btn-outline" id="tc-clear">${ic('rotate-ccw')}Tra c\u1ee9u h\u1ed3 s\u01a1 kh\u00e1c</button></div></div>`;
      }
      return page('tra-cuu', 'bn_giaitrinh', 'Tra c\u1ee9u h\u1ed3 s\u01a1', 'Tra c\u1ee9u h\u1ed3 s\u01a1 l\u01b0u tr\u00fa', 'Xem nhanh tr\u1ea1ng th\u00e1i h\u1ed3 s\u01a1 \u0111\u0103ng k\u00fd, chuy\u1ec3n ph\u00f2ng m\u00e0 kh\u00f4ng c\u1ea7n \u0111\u0103ng nh\u1eadp.', `
        <div class="grid resp-1" style="grid-template-columns:420px 1fr;gap:18px;align-items:start">
          <form class="card pad" id="tc-f" novalidate><h3 class="card-t" style="font-size:20px">${ic('file-search')}Th\u00f4ng tin tra c\u1ee9u</h3>
            <div class="field" style="margin-top:14px"><label for="tc-id">M\u00e3 sinh vi\u00ean ho\u1eb7c m\u00e3 h\u1ed3 s\u01a1 <span class="req">*</span></label><div class="iwrap">${ic('id-card')}<input id="tc-id" class="input" placeholder="V\u00ed d\u1ee5: SV260001 ho\u1eb7c HS2026-0008" value="${esc(st.id)}"></div></div>
            <div class="field" style="margin-top:12px"><label for="tc-ph">4 s\u1ed1 cu\u1ed1i \u0111i\u1ec7n tho\u1ea1i \u0111\u00e3 \u0111\u0103ng k\u00fd <span class="req">*</span></label><div class="iwrap">${ic('phone')}<input id="tc-ph" class="input" inputmode="numeric" maxlength="4" placeholder="V\u00ed d\u1ee5: 1234" value="${esc(st.phone)}"></div></div>
            <p class="err" id="tc-err" hidden style="margin-top:8px"></p><button class="btn btn-red btn-block btn-lg" style="margin-top:16px">${ic('search')}Tra c\u1ee9u</button>
            <p class="muted small row" style="margin-top:12px;gap:8px;align-items:flex-start">${ic('shield-check')}<span>S\u1ed1 \u0111i\u1ec7n tho\u1ea1i d\u00f9ng \u0111\u1ec3 x\u00e1c minh, gi\u00fap b\u1ea3o v\u1ec7 th\u00f4ng tin c\u00e1 nh\u00e2n c\u1ee7a b\u1ea1n.</span></p></form>
          ${result || `<div class="card pad empty"><span class="amen-ic blue">${ic('file-search')}</span><p>Nh\u1eadp m\u00e3 sinh vi\u00ean v\u00e0 4 s\u1ed1 cu\u1ed1i \u0111i\u1ec7n tho\u1ea1i \u0111\u1ec3 xem tr\u1ea1ng th\u00e1i h\u1ed3 s\u01a1.</p><p class="small">D\u00f9ng th\u1eed: <b>SV260012</b> / <b>0034</b> (h\u1ed3 s\u01a1 ch\u1edd duy\u1ec7t) ho\u1eb7c <b>SV260001</b> / <b>1234</b>.</p></div>`}</div>`);
    },
    mount: (root) => {
      const st = App.st.tc;
      root.querySelector('#tc-f').onsubmit = (e) => {
        e.preventDefault(); const id = root.querySelector('#tc-id').value.trim().toUpperCase(), ph = root.querySelector('#tc-ph').value.trim();
        const err = root.querySelector('#tc-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
        if (!id) return fail('Nh\u1eadp m\u00e3 sinh vi\u00ean ho\u1eb7c m\u00e3 h\u1ed3 s\u01a1.'); if (!/^\d{4}$/.test(ph)) return fail('Nh\u1eadp \u0111\u00fang 4 ch\u1eef s\u1ed1 cu\u1ed1i \u0111i\u1ec7n tho\u1ea1i.');
        // ch\u1ed1ng d\u00f2 th\u00f4ng tin: m\u1ed7i m\u00e3 b\u1ecb kh\u00f3a 15 ph\u00fat sau 5 l\u1ea7n sai, m\u1ed7i thi\u1ebft b\u1ecb t\u1ed1i \u0111a 20 l\u01b0\u1ee3t / 15 ph\u00fat
        const guard = App.XM ? App.XM.lookupCheck(id) : { ok: true };
        if (!guard.ok) return fail('B\u1ea1n \u0111\u00e3 tra c\u1ee9u qu\u00e1 nhi\u1ec1u l\u1ea7n. Vui l\u00f2ng th\u1eed l\u1ea1i sau ' + Math.ceil(guard.retryIn / 60) + ' ph\u00fat.');
        const app = K.db.applications.find((a) => a.id.toUpperCase() === id); const s = K.student(app ? app.student : id);
        if (!s || String(s.phone || '').replace(/\D/g, '').slice(-4) !== ph) { if (App.XM) App.XM.lookupFail(id); st.found = null; st.id = id; st.phone = ''; return fail('Kh\u00f4ng t\u00ecm th\u1ea5y h\u1ed3 s\u01a1 kh\u1edbp v\u1edbi th\u00f4ng tin \u0111\u00e3 nh\u1eadp. Ki\u1ec3m tra l\u1ea1i m\u00e3 v\u00e0 s\u1ed1 \u0111i\u1ec7n tho\u1ea1i.'); }
        if (App.XM) App.XM.lookupOk(id);
        Object.assign(st, { id, phone: ph, found: s.id }); App.refresh();
      };
      const c = root.querySelector('#tc-clear'); if (c) c.onclick = () => { App.st.tc = null; App.refresh(); };
      bindFooter(root);
    },
  };

  // footer cho c\u00e1c trang kh\u00e1ch c\u0169
  ['phong-o', 'phong-detail', 'so-do'].forEach((k) => { const p = P[k]; const m = p.mount; p.mount = (root, x) => { if (m) m(root, x); bindFooter(root); }; });
  // danh s\u00e1ch m\u00e0n h\u00ecnh: th\u00eam nh\u00f3m giao di\u1ec7n kh\u00e1ch
  const sd = P['so-do']; const sdR = sd.render, sdM = sd.mount;
  const G = [[48, 'Trang ch\u1ee7 (thi\u1ebft k\u1ebf m\u1edbi)', 'trang-chu'], [49, 'Ti\u1ec7n \u00edch', 'tien-ich'], [50, 'S\u1ef1 ki\u1ec7n & album', 'su-kien'], [51, 'H\u01b0\u1edbng d\u1eabn & c\u00e2u h\u1ecfi th\u01b0\u1eddng g\u1eb7p', 'huong-dan'], [52, 'Tra c\u1ee9u h\u1ed3 s\u01a1', 'tra-cuu']];
  sd.render = () => sdR().replace('</div>' + App.pubFooter(), `<h2 style="font-size:24px;margin:26px 0 14px">Giao di\u1ec7n kh\u00e1ch (c\u1eadp nh\u1eadt)</h2><div class="grid g3">${G.map((s) => `<button class="card" data-go="${s[2]}" style="text-align:left;padding:16px 18px;display:flex;gap:14px;align-items:center;cursor:pointer;border:1px solid #e6eef8"><span class="stepnum">${s[0]}</span><span style="min-width:0"><b style="color:var(--navy);display:block">${s[1]}</b><small class="muted">#${s[2]}</small></span>${ic('arrow-right')}</button>`).join('')}</div></div>${App.pubFooter()}`);
  sd.mount = (root) => sdM(root);
})();
