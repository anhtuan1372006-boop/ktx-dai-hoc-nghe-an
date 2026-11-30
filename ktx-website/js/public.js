/* Màn hình công khai: trang chủ, tìm phòng, chi tiết phòng, đăng nhập, đăng ký, quên mật khẩu, sơ đồ màn hình */
(function () {
  const K = window.KTX, { esc, ic, im, av, spark, badge, sel } = App;
  const P = App.pages;

  const RULES = ['Chấp hành nội quy, quy định của ký túc xá và Đại học Nghệ An.', 'Giữ gìn vệ sinh, tài sản chung; sử dụng điện, nước tiết kiệm, đúng quy định.', 'Không tự ý thay đổi phòng, giường khi chưa được phép.', 'Đảm bảo an ninh, trật tự, phòng cháy chữa cháy trong khu ký túc xá.', 'Có trách nhiệm thanh toán đầy đủ các khoản phí lưu trú theo quy định.', 'Giờ đóng cửa ký túc xá: 23:00 hằng ngày. Khách đến thăm đăng ký tại quầy tiếp nhận.'];
  App.RULES = RULES;
  App.showRules = () => App.modal({ title: 'Nội quy lưu trú', body: `<ol style="padding-left:20px;line-height:1.8;margin:0;color:var(--ink)">${RULES.map((r) => `<li>${r}</li>`).join('')}</ol>`, foot: `<button class="btn btn-red" data-x>Tôi đã hiểu</button>` });
  App.contact = () => App.modal({ title: 'Liên hệ Ban quản lý ký túc xá', body: `<div class="info-list lined">
      <div>${ic('phone')}<span>Hotline</span><b>${K.db.general.hotline}</b></div>
      <div>${ic('mail')}<span>Email</span><b>${K.db.general.email}</b></div>
      <div>${ic('map-pin')}<span>Địa chỉ</span><b style="text-align:right">${K.db.general.address}</b></div>
      <div>${ic('clock')}<span>Giờ làm việc</span><b>7:30 – 17:00, Thứ Hai – Thứ Bảy</b></div></div>
      <div class="field" style="margin-top:16px"><label for="ct-msg">Để lại lời nhắn</label><textarea id="ct-msg" class="textarea" placeholder="Bạn cần tư vấn về phòng nào, thời gian nào..."></textarea></div>`,
    foot: `<button class="btn btn-outline" data-x>Đóng</button><button class="btn btn-red" data-send>${ic('send')}Gửi lời nhắn</button>`,
    onMount: (el, close) => el.querySelector('[data-send]').onclick = async () => { const m = el.querySelector('#ct-msg').value.trim(); if (!m) return App.toast('Vui lòng nhập nội dung lời nhắn', 'err'); const me = K.me(); if (K.connected) { try { await K.sendContact({name:me ? me.name : 'Khách truy cập',contact:me ? me.email : 'Không để lại',msg:m}); close(); App.toast('Đã gửi lời nhắn.'); } catch(e) { App.toast(e.message,'err'); } return; } K.db.contacts.unshift({ id: 'LH-' + Date.now(), name: me ? me.name + ' (' + me.id + ')' : 'Khách truy cập', contact: me ? me.email : 'Không để lại', msg: m, at: K.now(), done: false }); K.save(); close(); App.toast('Đã gửi lời nhắn. Ban quản lý sẽ liên hệ lại với bạn.'); } });

  // ============ 1. Trang chủ ============
  P['trang-chu'] = {
    title: 'Trang chủ',
    render: () => `${App.pubHeader('trang-chu')}
    <section class="hero" id="sec-trang-chu"><div class="hero-in">
      <h1>Khởi đầu hành trình,<br>từ một nơi ở tốt.${spark}</h1>
      <h2>Ký túc xá Đại học Nghệ An</h2>
      <p>Không chỉ là nơi ở, mà là không gian học tập, kết nối và trưởng thành cùng những người bạn đồng hành.</p>
      <div class="hero-cta"><a href="#" class="btn btn-red" data-go="phong-o">Khám phá phòng ở ${ic('arrow-right')}</a><a href="#" class="btn btn-outline" data-go="dang-nhap">${ic('user-round')}Đăng nhập cổng sinh viên</a></div>
    </div></section>
    <section class="steps-band">
      <div class="stepc"><img src="${K.A('step1')}" alt=""><div><h3><span class="num-c">1</span>Chọn phòng</h3><p>Xem thông tin các tầng ký túc xá, phòng ở và tiện ích đi kèm.</p></div></div>
      ${ic('chevron-right')}
      <div class="stepc"><img src="${K.A('step2')}" alt=""><div><h3><span class="num-c">2</span>Đăng ký lưu trú</h3><p>Điền thông tin và gửi hồ sơ trực tuyến nhanh chóng.</p></div></div>
      ${ic('chevron-right')}
      <div class="stepc"><img src="${K.A('step3')}" alt="" style="width:194px"><div><h3><span class="num-c">3</span>Nhận phòng</h3><p>Hoàn tất thủ tục và bắt đầu hành trình học tập tại KTX.</p></div></div>
    </section>
    <section class="feat2">
      <div class="featc"><div class="tx"><h3><img src="${K.A('ic_cap')}" class="blend" alt="">Không gian học tập</h3><p>Phòng học chung, thư viện mini, không gian yên tĩnh giúp bạn tập trung và phát triển bản thân mỗi ngày.</p><button class="link" data-feat="study">Xem tiện ích ${ic('arrow-right')}</button></div><img src="${K.A('study')}" alt="Sinh viên học tập tại thư viện ký túc xá"></div>
      <div class="featc"><div class="tx"><h3><img src="${K.A('ic_people')}" class="blend" alt="">Cuộc sống sinh viên</h3><p>Giao lưu, kết bạn, tham gia nhiều hoạt động văn hóa – thể thao – tình nguyện sôi nổi.</p><button class="link" data-feat="life">Xem tiện ích ${ic('arrow-right')}</button></div><img src="${K.A('community')}" alt="Sinh viên sinh hoạt cộng đồng"></div>
    </section>
    ${App.homeSections()}
    ${App.pubFooter()}`,
    mount: (root) => {
      App.bindPubNav(root);
      root.querySelectorAll('[data-feat]').forEach((b) => b.onclick = () => {
        const study = b.dataset.feat === 'study';
        App.modal({ title: study ? 'Tiện ích học tập' : 'Tiện ích sinh hoạt', body: `<img src="${K.A(study ? 'study' : 'community')}" style="border-radius:12px;margin-bottom:14px" alt=""><ul style="line-height:1.9;padding-left:20px;margin:0;color:var(--ink)">${(study ? ['Phòng học chung mở cửa 6:00 – 23:00', 'Thư viện mini với hơn 2.000 đầu sách', 'Wi-Fi tốc độ cao phủ sóng toàn khu', 'Mỗi giường có bàn học riêng, đèn và ổ cắm điện'] : ['Sân sinh hoạt chung tại mỗi khu nhà', 'Câu lạc bộ văn nghệ, thể thao, tình nguyện', 'Nhà ăn, căng tin, khu giặt sấy', 'Bảo vệ 24/7, camera an ninh']).map((x) => `<li>${x}</li>`).join('')}</ul>`, foot: `<a href="#" class="btn btn-red" data-x data-go2="phong-o">Xem phòng ở</a>`, onMount: (el, close) => el.querySelector('[data-go2]').onclick = (e) => { e.preventDefault(); close(); App.go('phong-o'); } });
      });
    },
  };

  // ============ 2 / 33. Tìm phòng ============
  const ORDER = ['A302', 'B204', 'C101', 'B201'];
  const amenIcons = (r) => `<div class="amen4"><div><i class="ab">${ic('bed-single')}</i>${r.beds} giường</div><div><i class="ab">${ic('lamp-desk')}</i>Bàn học</div><div><i class="ab">${ic('wifi')}</i>Wifi</div><div><i class="ab">${ic('sprout')}</i>Ban công</div></div>`;
  App.freeBadge = (code) => { const f = K.freeBeds(code); const r = K.room(code); if (r.maint) return badge('Đang bảo trì', 'orange', { icon: 'wrench' }); return f > 0 ? badge('Còn ' + f + ' chỗ', 'green', { icon: 'users' }) : badge('Đã đủ chỗ', 'red', { icon: 'users' }); };
  P['phong-o'] = {
    title: 'Tìm phòng',
    render: () => {
      const st = App.state('rooms', { khu: '', cap: 0, avail: false, desk: false, balcony: false, q: '', sort: 'default', page: 1 });
      let list = K.db.rooms.slice();
      if (st.khu) list = list.filter((r) => r.khu === st.khu);
      if (st.cap) list = list.filter((r) => r.beds === st.cap);
      if (st.avail) list = list.filter((r) => K.freeBeds(r.code) > 0 && !r.maint);
      if (st.desk) list = list.filter((r) => r.amen.includes('desk'));
      if (st.balcony) list = list.filter((r) => r.amen.includes('balcony'));
      if (st.q) { const q = st.q.toLowerCase(); list = list.filter((r) => ('phòng ' + r.code + ' tầng ' + r.khu + ' ' + r.beds + ' người wifi bàn học ban công').toLowerCase().includes(q)); }
      const rank = (c) => { const i = ORDER.indexOf(c); return i < 0 ? 99 : i; };
      const sorts = { default: (a, b) => rank(a.code) - rank(b.code) || a.code.localeCompare(b.code), free: (a, b) => K.freeBeds(b.code) - K.freeBeds(a.code) || rank(a.code) - rank(b.code), asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, code: (a, b) => a.code.localeCompare(b.code) };
      list.sort(sorts[st.sort]);
      const per = 4, pages = Math.max(1, Math.ceil(list.length / per));
      if (st.page > pages) st.page = pages;
      const cur = list.slice((st.page - 1) * per, st.page * per);
      const startP = Math.max(1, Math.min(st.page - 1, pages - 2));
      const nums = []; for (let i = startP; i <= Math.min(pages, startP + 2); i++) nums.push(i);
      return `${App.pubHeader('phong-o')}
      <section class="pbanner"><img class="art" src="${K.A('banner_rooms')}" alt=""><div class="pbanner-in">${App.crumb([['Trang chủ', 'trang-chu'], 'Phòng ở'])}<h1>Tìm phòng phù hợp với bạn${spark}</h1><p>Không gian học tập và sinh hoạt tiện nghi, an toàn, thân thiện cùng cộng đồng sinh viên Đại học Nghệ An.</p></div></section>
      <div class="rooms-wrap">
        <aside class="filter"><div class="filter-h">${ic('list-filter')}Bộ lọc tìm phòng</div><div class="filter-b">
          <div class="field"><label class="lbl" for="f-khu">Tầng</label>${sel('f-khu', [['', 'Tất cả tầng'], ...App.khuOpts()], st.khu)}</div>
          <div class="field"><span class="lbl">Sức chứa phòng</span><div class="cap-btns">${[2, 4, 6].map((c) => `<button type="button" data-cap="${c}" class="${st.cap === c ? 'on' : ''}">${c} người</button>`).join('')}</div></div>
          <div class="field"><span class="lbl">Tiện ích</span><div class="amen-list">
            <label class="check"><input type="checkbox" id="f-avail" ${st.avail ? 'checked' : ''}>${ic('bed-double')}Còn chỗ</label>
            <label class="check"><input type="checkbox" id="f-desk" ${st.desk ? 'checked' : ''}>${ic('lamp-desk')}Bàn học</label>
            <label class="check"><input type="checkbox" id="f-bal" ${st.balcony ? 'checked' : ''}>${ic('sprout')}Ban công</label></div></div>
          <button class="btn btn-red btn-block" id="f-apply" style="margin-top:14px;height:48px;font-size:16px">Áp dụng</button>
          <button class="btn btn-outline btn-block" id="f-clear" style="height:48px;font-weight:500">Xóa bộ lọc</button>
        </div></aside>
        <section style="min-width:0">
          <div class="rl-top"><form class="searchbar" id="f-search">${ic('search')}<input id="f-q" placeholder="Tìm theo mã phòng, tầng, tiện ích..." value="${esc(st.q)}"><button class="go" aria-label="Tìm kiếm">${ic('search')}</button></form>
            <div class="sortbox">${ic('arrow-down-up')}<span>Sắp xếp</span>${sel('f-sort', [['default', 'Mặc định'], ['free', 'Còn chỗ trước'], ['asc', 'Giá thấp → cao'], ['desc', 'Giá cao → thấp'], ['code', 'Mã phòng A → Z']], st.sort)}</div></div>
          ${cur.length ? `<div class="room-grid">${cur.map((r) => {
            const full = K.freeBeds(r.code) <= 0 || r.maint;
            return `<article class="rcard"><div class="ph"><img src="${K.A(K.roomArt(r))}" alt="Minh họa phòng ${r.code}" loading="lazy" decoding="async"><span class="khu-tag">TẦNG ${r.khu}</span></div><div class="bd"><h3>Phòng ${r.code}</h3><div class="sub">Phòng ${r.beds} người · Tầng ${r.khu}</div>${App.freeBadge(r.code)}${amenIcons(r)}
              ${full ? `<button class="btn btn-disabled btn-block" data-go="phong-${r.code}" style="cursor:pointer">${r.maint ? 'Đang bảo trì' : 'Đã đủ chỗ'}</button>` : `<button class="btn btn-red btn-block" data-go="phong-${r.code}">Xem phòng ${ic('arrow-right')}</button>`}</div></article>`;
          }).join('')}</div>` : `<div class="card pad" style="text-align:center;padding:50px"><h3>Không tìm thấy phòng phù hợp</h3><p class="muted" style="margin-top:8px">Thử bỏ bớt điều kiện lọc hoặc tìm theo mã phòng khác.</p></div>`}
          <div class="pager"><button data-pg="${st.page - 1}" ${st.page <= 1 ? 'disabled' : ''} aria-label="Trang trước">${ic('chevron-left')}</button>${nums.map((n) => `<button data-pg="${n}" class="${n === st.page ? 'on' : ''}">${n}</button>`).join('')}<button data-pg="${st.page + 1}" ${st.page >= pages ? 'disabled' : ''} aria-label="Trang sau">${ic('chevron-right')}</button></div>
          <p class="muted small" style="text-align:center;margin-top:10px">Tìm thấy ${list.length} phòng phù hợp</p>
        </section>
      </div>${App.pubFooter()}`;
    },
    mount: (root) => {
      App.bindPubNav(root);
      const st = App.st.rooms;
      root.querySelectorAll('[data-cap]').forEach((b) => b.onclick = () => { const c = +b.dataset.cap; root.querySelectorAll('[data-cap]').forEach((x) => x.classList.toggle('on', x === b && st._cap !== c)); st._cap = st._cap === c ? 0 : c; });
      st._cap = st.cap;
      root.querySelector('#f-apply').onclick = () => { st.khu = root.querySelector('#f-khu').value; st.cap = st._cap || 0; st.avail = root.querySelector('#f-avail').checked; st.desk = root.querySelector('#f-desk').checked; st.balcony = root.querySelector('#f-bal').checked; st.page = 1; App.refresh(); };
      root.querySelector('#f-clear').onclick = () => { App.st.rooms = null; App.refresh(); };
      root.querySelector('#f-search').onsubmit = (e) => { e.preventDefault(); st.q = root.querySelector('#f-q').value.trim(); st.page = 1; App.refresh(); };
      root.querySelector('#f-sort').onchange = (e) => { st.sort = e.target.value; st.page = 1; App.refresh(); };
      root.querySelectorAll('[data-pg]').forEach((b) => b.onclick = () => { st.page = +b.dataset.pg; App.refresh(); });
    },
  };

  // ============ 4. Chi tiết phòng ============
  P['phong-detail'] = {
    title: 'Chi tiết phòng',
    render: (code) => {
      const r = K.room(code) || K.room('B204');
      code = r.code;
      const map = K.bedMap(code);
      const st = App.state('detail-' + code, () => ({ bed: (map.filter((b) => b.free).pop() || {}).bed || null, img: 0 }));
      const free = K.freeBeds(code);
      if (!map.some((b) => b.free && b.bed === st.bed)) st.bed = map.find((b) => b.free)?.bed || null;
      const imgs = [K.roomArt(r), 'thumb_desk', 'thumb_wardrobe', 'thumb_bath'];
      const labels = ['Toàn cảnh phòng', 'Bàn học', 'Tủ cá nhân', 'Khu vệ sinh'];
      const area = { 2: 14, 4: 20, 6: 28, 8: 32 }[r.beds] || 20;
      const b2 = (n) => K.pad2(n);
      return `${App.pubHeader('phong-o', 'under')}
      <div class="rd-wrap">
        <div class="crumb">${ic('house', 'home')}${ic('chevron-right')}<a href="#" data-go="trang-chu" style="color:var(--ink)">Trang chủ</a><span>/</span><a href="#" data-go="phong-o" style="color:var(--ink)">Phòng ở</a><span>/</span><b>${r.code}</b></div>
        <div class="rd-grid">
          <div class="card gallery"><img class="main" id="rd-main" src="${K.A(imgs[st.img])}" alt="Minh họa ${labels[st.img].toLowerCase()}"><div class="thumbs">${imgs.map((t, i) => `<button type="button" class="gallery-thumb" data-img="${i}" aria-label="${labels[i]}" aria-pressed="${i === st.img}"><img src="${K.A(t)}" class="${i === st.img ? 'on' : ''}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div>
          <div class="card rd-info">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><h1>Phòng ${r.code}</h1>${r.maint ? badge('Bảo trì', 'orange') : free > 0 ? `<span class="badge b-green" style="font-size:16px;padding:9px 18px"><i class="dot" style="width:12px;height:12px;background:#22b24c"></i>Còn ${free} chỗ</span>` : badge('Đã đủ chỗ', 'red')}</div>
            <div class="rd-meta"><span>${ic('building')}<b style="color:var(--navy)">Tầng ${r.khu}</b></span><span>${ic('users')}${r.beds} giường</span><span>${ic('scan')}Diện tích ~ ${area} m²</span></div>
            <div class="price">${ic('coins')}<div><b>Giá phòng</b><div class="amt">${K.money(r.price)} <small>/ tháng</small></div><div style="color:var(--text);font-size:16px">Điện, nước tính theo sử dụng</div></div></div>
            <h3 style="font-size:21px;margin-top:16px">Chọn giường</h3>
            <div class="beds" style="grid-template-columns:repeat(${Math.min(4, r.beds)},1fr)">${map.map((b) => `<div class="bed"><button type="button" ${b.free ? `class="free ${st.bed === b.bed ? 'sel' : ''}" data-bed="${b.bed}" aria-pressed="${st.bed === b.bed}"` : 'disabled'}>${ic('bed-single')}${b2(b.bed)}</button><small>${b.free ? 'Đang trống' : b.held ? 'Giữ chỗ' : b.maintenance ? 'Bảo trì' : 'Đã có người'}</small></div>`).join('')}</div>
            <div class="legend"><span><i class="d" style="background:#8d94a3"></i>Đã có người ở</span><span style="color:var(--red)"><i class="d" style="background:var(--red)"></i>${free > 0 ? (st.bed ? 'Giường ' + b2(st.bed) + ' đang trống' : 'Giường trống') : 'Không còn giường trống'}</span></div>
            ${free > 0 && !r.maint ? `<button class="btn btn-red btn-block btn-lg" id="rd-reg" style="font-size:19px;height:52px">Đăng ký giường ${st.bed ? b2(st.bed) : ''} ${ic('arrow-right')}</button>` : `<button class="btn btn-disabled btn-block btn-lg" disabled>${r.maint ? 'Phòng đang bảo trì' : 'Không còn giường trống'}</button>`}
            <div style="text-align:center;margin-top:16px"><button class="link" id="rd-rules" style="color:var(--navy);font-weight:500">${ic('file-text')}<u>Xem nội quy lưu trú</u> ${ic('arrow-right')}</button></div>
          </div>
        </div>
        <div class="rd-low">
          <div class="card" style="padding:14px 24px 16px"><h3 style="font-size:17px">Tiện ích phòng</h3><div class="amen-row">
            <div>${im('am_wifi', 'blend')}<b>Wi-Fi</b><small>Tốc độ cao,<br>phủ sóng toàn phòng</small></div>
            <div>${im('am_desk', 'blend')}<b>Bàn học</b><small>Có đèn, ổ cắm điện</small></div>
            <div>${im('am_wardrobe', 'blend')}<b>Tủ cá nhân</b><small>Mỗi sinh viên 1 tủ,<br>khóa an toàn</small></div>
            <div>${im('am_wc', 'blend')}<b>Khu vệ sinh</b><small>Trong phòng,<br>đầy đủ tiện nghi</small></div></div></div>
          <div class="card advisor"><img src="${K.A('advisor')}" alt="Minh họa tư vấn lưu trú"><div><h3>Cần tư vấn chọn phòng?</h3><p>Đội ngũ hỗ trợ KTX luôn sẵn sàng giải đáp thắc mắc và giúp bạn chọn phòng phù hợp.</p><button class="btn btn-outline-red" id="rd-contact" style="height:42px">${ic('message-circle-more')}Liên hệ tư vấn ${ic('arrow-right')}</button></div></div>
        </div>
        ${App.similarRooms(r)}
      </div>${App.pubFooter()}`;
    },
    mount: (root, code) => {
      App.bindPubNav(root);
      const r = K.room(code) || K.room('B204');
      const st = App.st['detail-' + r.code];
      root.querySelectorAll('[data-img]').forEach((t) => t.onclick = () => {
        st.img = +t.dataset.img;
        App.refresh();
        root.querySelector(`[data-img="${st.img}"]`)?.focus({ preventScroll: true });
      });
      root.querySelectorAll('[data-bed]').forEach((b) => b.onclick = () => { st.bed = +b.dataset.bed; App.refresh(); });
      root.querySelector('#rd-rules').onclick = App.showRules;
      root.querySelector('#rd-contact').onclick = App.contact;
      const reg = root.querySelector('#rd-reg');
      if (reg) reg.onclick = () => {
        if (!K.bedMap(r.code).some((b) => b.bed === st.bed && b.free)) {
          App.toast('Giường đã chọn không còn trống. Vui lòng chọn lại.', 'err');
          return App.refresh();
        }
        App.st.booking = { room: r.code, bed: st.bed };
        const s = K.db.session;
        if (s && s.role === 'admin') return App.toast('Tài khoản quản lý không thể đăng ký giường. Vui lòng dùng tài khoản sinh viên.', 'err');
        if (!s) { App.pendingRoute = 'sv-dang-ky-luu-tru'; App.st.login = { role: 'student', msg: 'Đăng nhập để đăng ký giường ' + K.pad2(st.bed) + ' phòng ' + r.code + '.' }; return App.go('dang-nhap'); }
        const me = K.me();
        if (me && me.room) { if (me.room === r.code) return App.toast('Bạn đang ở phòng ' + r.code + ' rồi.'); App.st.transfer = null; App.st.transferPick = r.code; App.toast('Bạn đang ở phòng ' + me.room + '. Chuyển sang yêu cầu chuyển phòng tới ' + r.code + '.'); return App.go('sv-chuyen-phong'); }
        App.st.reg = null; App.go('sv-dang-ky-luu-tru');
      };
    },
  };

  // ============ 3. Đăng nhập ============
  P['dang-nhap'] = {
    title: 'Đăng nhập',
    render: () => {
      const st = App.state('login', { role: 'student' });
      const adm = st.role === 'admin';
      return `<div class="auth auth-login">
        <div class="auth-art">${App.brand(false)}<div class="txt"><h1>Chào mừng<br>bạn trở lại!${spark}</h1><p>Cùng tiếp tục hành trình học tập và trải nghiệm tại Ký túc xá Đại học Nghệ An.</p></div></div>
        <div class="auth-side"><a href="#" class="back-link" data-go="trang-chu">${ic('arrow-left')}Về trang giới thiệu</a>
          <form class="auth-card" id="lg-form" novalidate><h2>Đăng nhập</h2><p class="sub">Truy cập hệ thống ký túc xá</p>
            <div class="role-sw"><button type="button" data-role="student" class="${adm ? '' : 'on'}">Sinh viên</button><button type="button" data-role="admin" class="${adm ? 'on' : ''}">Ban quản lý</button></div>
            ${st.msg ? `<p class="err" style="margin:-10px 0 14px">${esc(st.msg)}</p>` : ''}
            <div class="field"><label for="lg-id">${adm ? 'Tên đăng nhập hoặc email' : 'Mã sinh viên hoặc email'}</label><div class="iwrap">${ic('user-round')}<input id="lg-id" class="input" autocomplete="username" placeholder="${adm ? 'Nhập tên đăng nhập hoặc email' : 'Nhập mã sinh viên hoặc email'}" value="${esc(st.id || '')}"></div></div>
            <div class="field" style="margin-top:20px"><label for="lg-pw">Mật khẩu</label><div class="iwrap">${ic('lock-keyhole')}<input id="lg-pw" type="password" class="input" autocomplete="current-password" placeholder="Nhập mật khẩu"><button type="button" class="eye" data-closed="eye-off" data-open="eye" aria-label="Hiện mật khẩu">${ic('eye-off')}</button></div></div>
            <p class="err" id="lg-err" style="margin-top:8px" hidden></p>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px"><label class="check"><input type="checkbox" id="lg-rem" checked>Ghi nhớ đăng nhập</label><a href="#" data-go="quen-mat-khau" style="color:var(--blue-700);text-decoration:underline;font-weight:500">Quên mật khẩu?</a></div>
            <button class="btn btn-red btn-block btn-lg" style="margin-top:28px;height:58px;font-size:20px">Đăng nhập ${ic('arrow-right')}</button>
            <div class="or">hoặc</div>
            <p style="text-align:center;font-size:17px;color:var(--navy)">Chưa kích hoạt tài khoản? <a href="#" data-go="dang-ky" style="color:var(--red);font-weight:700;margin-left:8px">Kích hoạt ${ic('arrow-right')}</a></p>
            <button type="button" class="help-box" id="lg-help">${ic('circle-help')}<span><b>Cần hỗ trợ đăng nhập?</b><small>Liên hệ Ban quản lý ký túc xá để được hỗ trợ.</small></span>${ic('arrow-right')}</button>
          </form></div></div>`;
    },
    mount: (root) => {
      const st = App.st.login;
      root.querySelectorAll('[data-role]').forEach((b) => b.onclick = () => { st.role = b.dataset.role; st.msg = ''; App.refresh(); });
      root.querySelector('#lg-help').onclick = () => K.connected ? App.toast('Liên hệ Ban quản lý để được cấp tài khoản. Tài khoản dùng thử không truy cập được dữ liệu SQL.') : App.modal({ title: 'Hỗ trợ đăng nhập', body: `<p style="line-height:1.6">Liên hệ Ban quản lý ký túc xá qua hotline <b>${K.db.general.hotline}</b> hoặc email <b>${K.db.general.email}</b>.</p>
        <div class="card" style="box-shadow:none;background:var(--blue-50);padding:16px 18px;margin-top:16px"><b style="color:var(--navy)">Tài khoản dùng thử</b>
        <div class="info-list" style="margin-top:8px"><div>${ic('graduation-cap')}<span>Sinh viên: <b>SV260001</b> / <b>12345678</b></span><button class="btn btn-sm btn-red" data-fill="student">Dùng</button></div>
        <div>${ic('shield-check')}<span>Ban quản lý: <b>admin</b> / <b>admin123</b></span><button class="btn btn-sm btn-red" data-fill="admin">Dùng</button></div></div>
        <p class="small muted" style="margin-top:10px;line-height:1.6">Muốn thử luồng kích hoạt tài khoản mới: vào <a href="#" data-go="dang-ky">Kích hoạt tài khoản</a> với mã <b>SV260401</b>, rồi xem mã trong <a href="#" data-go="hop-thu-demo">Hộp thư mô phỏng</a>.</p></div>`,
        onMount: (el, close) => {
          el.querySelectorAll('[data-fill]').forEach((b) => b.onclick = () => { close(); doLogin(b.dataset.fill, b.dataset.fill === 'admin' ? 'admin' : 'SV260001', b.dataset.fill === 'admin' ? 'admin123' : '12345678'); });
          el.querySelectorAll('[data-go]').forEach((a) => a.onclick = (e) => { e.preventDefault(); close(); App.go(a.dataset.go); });
        } });
      // mật khẩu được kiểm tra bằng giá trị băm PBKDF2; sai nhiều lần sẽ bị tạm khóa (v15-xacminh-core.js)
      let pending = false;
      async function doLogin(role, id, pw) {
        const err = root.querySelector('#lg-err');
        const fail = (m) => { if (err) { err.textContent = m; err.hidden = false; } };
        if (pending) return;
        if (err) err.hidden = true;
        const btn = root.querySelector('#lg-form button.btn-red');
        pending = true; if (btn) btn.disabled = true;
        let r;
        try { if(K.connected) { await K.login(role,id,pw);r={ok:true,session:K.db.session}; } else r = await App.XM.login(role, id, pw); } catch (e) { r = { ok: false, message: 'Không đăng nhập được: ' + e.message }; } finally { pending = false; if (btn) btn.disabled = false; }
        if (!r.ok) { if (App.key === 'dang-nhap') fail(r.message); return; }
        const rem = root.querySelector('#lg-rem');
        K.db.session = Object.assign({}, r.session, { temp: rem ? !rem.checked : true });
        try { sessionStorage.setItem('ktx-alive', '1'); } catch (e) { /* ignore */ }
        K.save(); App.st.login = null;
        const next = App.pendingRoute; App.pendingRoute = null;
        App.toast('Đăng nhập thành công');
        const ok = next && ((role === 'admin' && next.startsWith('ql-')) || (role === 'student' && next.startsWith('sv-')));
        App.go(ok ? next : (role === 'admin' ? 'ql-tong-quan' : 'sv-tong-quan'));
      }
      root.querySelector('#lg-form').onsubmit = (e) => { e.preventDefault(); st.id = root.querySelector('#lg-id').value.trim(); doLogin(st.role, st.id, root.querySelector('#lg-pw').value); };
    },
  };

  // ============ 5–6. Kích hoạt tài khoản, quên mật khẩu ============
  // Định nghĩa trong v15-xacminh.js: sinh viên không tự khai danh tính, chỉ kích hoạt tài khoản có sẵn trong danh sách của trường
  // bằng mã gửi tới email trường hoặc số điện thoại trong hồ sơ.

  // ============ Sơ đồ 35 màn hình ============
  const SCREENS = [
    [1, 'Chào đón bạn tại ký túc xá', 'trang-chu', null], [2, 'Tìm phòng ký túc xá phù hợp', 'phong-o', null], [3, 'Đăng nhập ký túc xá', 'dang-nhap', null], [4, 'Phòng B204 · Chọn giường trống', 'phong-B204', null], [5, 'Đăng ký tài khoản sinh viên', 'dang-ky', null], [6, 'Khôi phục mật khẩu', 'quen-mat-khau', null],
    [7, 'Tổng quan sinh viên ký túc xá', 'sv-tong-quan', 'student'], [8, 'Đăng ký lưu trú ký túc xá', 'sv-dang-ky-luu-tru', 'student'], [9, 'Phòng A302 · Bạn cùng phòng', 'sv-phong', 'student'], [10, 'Hồ sơ lưu trú và thỏa thuận', 'sv-ho-so', 'student'], [11, 'Hóa đơn và công nợ của tôi', 'sv-hoa-don', 'student'], [12, 'Thanh toán hóa đơn phòng A302', 'sv-thanh-toan-HĐ1026-001', 'student'], [13, 'Theo dõi sửa chữa đèn bàn', 'sv-yeu-cau-SC-026', 'student'], [14, 'Trung tâm yêu cầu sửa chữa', 'sv-sua-chua', 'student'], [15, 'Đăng ký gia hạn lưu trú', 'sv-gia-han', 'student'], [16, 'Yêu cầu chuyển phòng sang B204', 'sv-chuyen-phong', 'student'], [17, 'Trả phòng và bàn giao', 'sv-tra-phong', 'student'], [18, 'Hỗ trợ và gửi phản ánh', 'sv-ho-tro', 'student'], [19, 'Sinh hoạt cộng đồng ký túc xá', 'sv-thong-bao', 'student'], [20, 'Tài khoản cá nhân và bảo mật', 'sv-tai-khoan', 'student'],
    [21, 'Tổng quan ký túc xá', 'ql-tong-quan', 'admin'], [22, 'Quản lý tầng và phòng A302', 'ql-khu-nha', 'admin'], [23, 'Phân giường phòng B204', 'ql-phan-giuong-B204', 'admin'], [24, 'Quản lý sinh viên lưu trú', 'ql-sinh-vien', 'admin'], [25, 'Duyệt hồ sơ lưu trú', 'ql-ho-so', 'admin'], [26, 'Ghi điện nước, lập hóa đơn', 'ql-dien-nuoc', 'admin'], [27, 'Quản lý hợp đồng & bàn giao', 'ql-hop-dong', 'admin'], [28, 'Đối soát thu phí ký túc xá', 'ql-doi-soat', 'admin'], [29, 'Bảng điều phối bảo trì ký túc xá', 'ql-bao-tri', 'admin'], [30, 'Soạn thông báo ký túc xá', 'ql-thong-bao', 'admin'], [31, 'Cài đặt hệ thống và phân quyền', 'ql-cai-dat', 'admin'], [32, 'Báo cáo lưu trú, xuất file', 'ql-bao-cao', 'admin'],
    [33, 'Giao diện đặt phòng hoàn thiện', 'phong-o', null], [34, 'Cập nhật số sinh viên phòng B204', 'sv-dang-ky-luu-tru', 'student'], [35, 'Cập nhật tên hồ sơ lưu trú', 'sv-tong-quan', 'student'],
  ];
  P['so-do'] = {
    title: 'Danh sách màn hình',
    render: () => {
      const grp = (t, a, b) => `<h2 style="font-size:24px;margin:26px 0 14px">${t}</h2><div class="grid g3">${SCREENS.filter((s) => s[0] >= a && s[0] <= b).map((s) => `<button class="card" data-scr="${s[0]}" style="text-align:left;padding:16px 18px;display:flex;gap:14px;align-items:center;cursor:pointer;border:1px solid #e6eef8"><span class="stepnum ${s[3] === 'admin' ? 'done' : s[3] ? 'on' : ''}">${s[0]}</span><span style="min-width:0"><b style="color:var(--navy);display:block">${s[1]}</b><small class="muted">#${s[2]}</small></span>${ic('arrow-right')}</button>`).join('')}</div>`;
      return `${App.pubHeader('so-do')}<div style="padding:30px max(16px,4vw) 50px"><h1 style="font-size:40px;font-weight:800">Danh sách 35 màn hình</h1><p class="muted" style="margin-top:8px;max-width:760px;line-height:1.6">Bấm vào một màn hình để mở. Màn hình sinh viên và quản lý cần đăng nhập trước (${K.connected ? 'dùng tài khoản đã được Ban quản lý cấp và đối chiếu' : 'tài khoản dùng thử: <b>SV260001</b> / <b>12345678</b>, <b>admin</b> / <b>admin123</b>'}). Ảnh 33, 34, 35 là bản cập nhật của ảnh 2, 8, 7 nên dùng chung màn hình đã chỉnh.</p>
        ${grp('Trang công khai', 1, 6)}${grp('Cổng sinh viên', 7, 20)}${grp('Ban quản lý', 21, 32)}${grp('Bản cập nhật', 33, 35)}</div>${App.pubFooter()}`;
    },
    mount: (root) => {
      App.bindPubNav(root);
      root.querySelectorAll('[data-scr]').forEach((b) => b.onclick = () => {
        const s = SCREENS.find((x) => x[0] === +b.dataset.scr);
        // không tự đăng nhập: màn hình cần quyền sẽ chuyển sang trang đăng nhập rồi quay lại
        if (s[0] === 4) App.st['detail-B204'] = null;
        App.go(s[2]);
      });
    },
  };
})();
