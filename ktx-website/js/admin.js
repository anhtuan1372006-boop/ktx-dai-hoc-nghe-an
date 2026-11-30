/* Ban quản lý: ảnh 21–32 */
(function () {
  const K = window.KTX, { esc, ic, im, av, spark, badge, sel } = App;
  const P = App.pages;
  const b2 = K.pad2, money = K.money;
  const shell = (o, body) => App.shell(Object.assign({ role: 'admin', logo: 'inline' }, o), body);
  const SNAME = (sid, c) => { const s = K.student(sid); return s ? s.name : (c && c.name) || sid; };
  const SAV = (sid, c) => { const s = K.student(sid); return s ? s.avatar : (c && c.avatar) || 'av_hoanganh'; };
  const log = (act, text, icon) => { K.db.activity.unshift({ at: K.now(), by: 'Quản trị viên', av: 'av_admin', act, icon: icon || 'ok', text }); K.db.sysLog.unshift({ at: K.now(), by: 'Quản trị viên', t: text }); };
  const invStatus = (i) => (i.status === 'chua-tt' && i.recv ? 'cho-doi-soat' : i.status);
  const actIcon = { ok: `<span style="color:var(--green)">${ic('circle-check')}</span>`, wrench: `<span style="color:var(--blue)">${ic('wrench')}</span>`, doc: `<span style="color:var(--red)">${ic('file-text')}</span>` };
  App.invStatus = invStatus;
  const FIN_STATE = { tab: 'recon', period: '10/2026', khu: '', status: '', q: '', sel: 'HĐ1026-001', checked: [], filter: '' };

  // ============ 21. Tổng quan ============
  P['ql-tong-quan'] = {
    role: 'admin', title: 'Tổng quan ký túc xá',
    render: () => {
      const st = App.state('dash', { tab: 'apps', year: '2026 – 2027' });
      const ks = K.khuStats();
      const tot = ks.reduce((a, k) => ({ beds: a.beds + k.beds, used: a.used + k.used }), { beds: 0, used: 0 });
      const rate = Math.round(tot.used * 100 / tot.beds);
      const pend = K.db.applications.filter((a) => a.status === 'cho-duyet');
      const openRep = K.db.repairs.filter((r) => r.status !== 'hoan-tat');
      const unpaid = K.db.invoices.filter((i) => i.status !== 'da-tt');
      const openFb = K.db.feedback.filter((f) => f.status !== 'da-phan-hoi');
      const nPend = pend.length, nUnpaid = unpaid.filter((i) => i.status === 'chua-tt').length;
      let table;
      if (st.tab === 'apps') table = `<thead><tr><th>Ngày nộp</th><th>Sinh viên</th><th>Mã SV</th><th>Nội dung</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${pend.slice().sort((a, b) => b.date.split(' ')[0].split('/').reverse().join('').localeCompare(a.date.split(' ')[0].split('/').reverse().join(''))).slice(0, 3).map((a) => `<tr><td>${a.date.slice(0, 10)}</td><td>${esc(SNAME(a.student))}</td><td>${a.student}</td><td style="max-width:160px">${esc(a.type)}</td><td><span class="badge b-orange" style="border-radius:8px">${ic('clock')}Chờ duyệt</span></td><td><button class="btn btn-sm btn-outline-red" data-app="${a.id}">Xem hồ sơ ${ic('arrow-right')}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">Không có hồ sơ chờ duyệt.</td></tr>'}</tbody>`;
      else if (st.tab === 'rep') table = `<thead><tr><th>Ngày</th><th>Mã phiếu</th><th>Vị trí</th><th>Nội dung</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${openRep.slice(0, 4).map((r) => `<tr><td>${r.kdate}</td><td>${r.id}</td><td>${esc(r.loc)}</td><td>${esc(r.short || r.title)}</td><td>${App.statusBadge(r.status)}</td><td><button class="btn btn-sm btn-outline-red" data-rep="${r.id}">Xem phiếu ${ic('arrow-right')}</button></td></tr>`).join('')}</tbody>`;
      else table = `<thead><tr><th>Kỳ</th><th>Mã hóa đơn</th><th>Sinh viên</th><th>Số tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${unpaid.slice().sort((a, b) => b.period.split('/').reverse().join('').localeCompare(a.period.split('/').reverse().join(''))).slice(0, 6).map((i) => `<tr><td>${i.period}</td><td>${i.id}</td><td>${esc(SNAME(i.student))}</td><td>${money(i.total)}</td><td>${App.statusBadge(invStatus(i))}</td><td><button class="btn btn-sm btn-outline-red" data-inv="${i.id}">Đối soát ${ic('arrow-right')}</button></td></tr>`).join('')}</tbody>`;
      if (st.tab === 'fb') table = `<thead><tr><th>Ngày gửi</th><th>Sinh viên</th><th>Loại</th><th>Chủ đề</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${openFb.slice(0, 4).map((f) => `<tr><td>${f.date}</td><td>${esc(SNAME(f.student))}</td><td>${f.type}</td><td style="max-width:220px">${esc(f.title)}</td><td>${badge('Đang tiếp nhận', 'orange', { icon: 'clock', sm: true })}</td><td><button class="btn btn-sm btn-outline-red" data-fbk="${f.id}">Phản hồi ${ic('arrow-right')}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">Không có phản ánh chờ xử lý.</td></tr>'}</tbody>`;
      return shell({ active: 'ql-tong-quan', search: 'Tìm sinh viên, phòng, tầng, hóa đơn...', sbw: 288 }, `
        <div class="phead" style="min-height:130px;margin-bottom:-6px"><img class="art" src="${K.A('banner_admin')}" alt="" style="max-width:360px;right:-30px;top:-10px;height:150px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 20%);mask-image:linear-gradient(90deg,transparent,#000 20%)">
          <div style="display:flex;align-items:center;gap:46px;flex-wrap:wrap"><div><h1 style="font-size:44px">Tổng quan ký túc xá</h1><p class="desc" style="margin-top:2px">Quản lý lưu trú an toàn · Tiện nghi · Văn minh</p></div>
          <div class="row" style="gap:14px"><div class="iwrap" style="width:270px">${ic('calendar-days')}${sel('d-year', ['2026 – 2027', '2025 – 2026'].map((y) => [y, 'Năm học ' + y]), st.year, '', 'style="height:46px"')}</div><span class="input row" style="width:210px;height:46px;gap:10px;color:var(--ink)">${ic('calendar-days')}<span style="font-size:14px">Hôm nay: ${K.today()}</span></span></div></div></div>
        <div class="grid g4" style="gap:12px;position:relative;z-index:1">
          <a href="#" class="stat" data-go="ql-khu-nha" style="padding:12px 18px">${im('as_bed', 'blend')}<div style="flex:1"><div class="lbl2" style="font-size:15px">Giường đang sử dụng</div><div class="val stat-capacity">${tot.used}<small>/${tot.beds}</small></div><div class="row" style="gap:8px"><div class="bar" style="flex:1;height:8px"><i style="width:${rate}%"></i></div><small class="muted">${rate}%</small></div></div></a>
          <a href="#" class="stat" data-go="ql-ho-so" style="padding:12px 18px">${im('as_doc', 'blend')}<div><div class="lbl2" style="font-size:15px">Hồ sơ chờ duyệt</div><div class="val">${nPend}</div></div></a>
          <a href="#" class="stat" data-go="ql-bao-tri" style="padding:12px 18px">${im('as_wrench', 'blend')}<div><div class="lbl2" style="font-size:15px">Yêu cầu sửa chữa</div><div class="val">${openRep.length}</div></div></a>
          <a href="#" class="stat" data-go="ql-doi-soat" style="padding:12px 18px">${im('as_invoice', 'blend')}<div><div class="lbl2" style="font-size:15px">Hóa đơn chưa thanh toán</div><div class="val">${nUnpaid}</div></div></a></div>
        <div class="grid resp-1" style="grid-template-columns:1.88fr 1fr;gap:14px;align-items:start">
          <div class="card pad" style="padding:18px 16px"><div class="card-h" style="padding:0 6px"><h2 style="font-size:24px">Việc cần xử lý</h2><a href="#" class="link small" data-go="${st.tab === 'apps' ? 'ql-ho-so' : st.tab === 'rep' ? 'ql-bao-tri' : st.tab === 'fb' ? 'ql-phan-anh' : 'ql-doi-soat'}">Xem tất cả ${ic('arrow-right')}</a></div>
            <div class="utabs plain" style="border-bottom:1px solid var(--line);margin-bottom:14px">${[['apps', 'Hồ sơ lưu trú (' + nPend + ')'], ['rep', 'Bảo trì (' + openRep.length + ')'], ['pay', 'Thanh toán (' + nUnpaid + ')'], ['fb', 'Phản ánh (' + openFb.length + ')']].map(([k, t]) => `<button class="utab ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="${st.tab === k ? 'background:#fdecee;border-radius:8px 8px 0 0' : ''}">${t}</button>`).join('')}</div>
            <div class="tbl-wrap"><table class="tbl" style="font-size:14px">${table}</table></div></div>
          <div class="card pad" style="padding:18px 18px"><div class="card-h"><h2 style="font-size:24px">Tình trạng các tầng</h2><a href="#" class="link small" data-go="ql-bao-cao">Xem chi tiết ${ic('arrow-right')}</a></div>
            ${ks.map((k) => `<a href="#" data-khu="${k.khu}" style="display:grid;grid-template-columns:110px 1fr;gap:16px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line-2);color:var(--ink)">${im('bldg', '')}<div><div style="display:flex;justify-content:space-between"><b style="color:var(--navy);font-size:17px">Tầng ${k.khu}</b><b style="color:var(--navy);font-size:17px">${k.used}/${k.beds}</b></div><div class="bar" style="margin:6px 0 4px"><i style="width:${k.rate}%"></i></div><small class="muted">Tỷ lệ lấp đầy: ${k.rate}%</small></div></a>`).join('')}
            <div style="background:#eaf2fd;border-radius:10px;padding:12px 14px;margin-top:10px"><div style="display:flex;justify-content:space-between"><b style="color:var(--navy);font-size:17px">Tổng cộng</b><b style="color:var(--navy);font-size:19px">${tot.used}/${tot.beds}</b></div><div class="bar" style="margin:6px 0 4px"><i style="width:${rate}%"></i></div><small class="muted">Tỷ lệ lấp đầy: ${rate}%</small></div></div></div>
        <div class="card pad" style="padding:16px 16px"><div class="card-h" style="padding:0 6px"><h2 style="font-size:23px">Hoạt động gần đây</h2><button class="link small" id="act-all">Xem tất cả ${ic('arrow-right')}</button></div>
          <div class="tbl-wrap"><table class="tbl compact" style="font-size:14px"><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Nội dung</th></tr></thead><tbody>${K.db.activity.slice(0, 3).map((a) => `<tr><td>${a.at}</td><td><span class="who">${av(a.av, 30)}${esc(a.by)}</span></td><td><span class="row" style="gap:10px">${actIcon[a.icon] || actIcon.ok}${esc(a.act)}</span></td><td>${esc(a.text)}</td></tr>`).join('')}</tbody></table></div></div>`);
    },
    mount: (root) => {
      const st = App.st.dash;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; App.refresh(); });
      root.querySelector('#d-year').onchange = (e) => { st.year = e.target.value; App.toast('Đang xem số liệu năm học ' + st.year); };
      root.querySelectorAll('[data-app]').forEach((b) => b.onclick = () => { App.st.apps = { tab: 'cho-duyet', sel: b.dataset.app }; App.go('ql-ho-so'); });
      root.querySelectorAll('[data-rep]').forEach((b) => b.onclick = () => { App.st.maint = Object.assign(App.st.maint || {}, { sel: b.dataset.rep }); App.go('ql-bao-tri'); });
      root.querySelectorAll('[data-fbk]').forEach((b) => b.onclick = () => { App.st.inbox = { kind: 'fb', sel: b.dataset.fbk }; App.go('ql-phan-anh'); });
      root.querySelectorAll('[data-inv]').forEach((b) => b.onclick = () => {
        const invoice = K.db.invoices.find((item) => item.id === b.dataset.inv);
        if (!invoice) return;
        App.st.fin = { ...FIN_STATE, period: invoice.period, sel: invoice.id };
        App.go('ql-doi-soat');
      });
      root.querySelectorAll('[data-khu]').forEach((a) => a.onclick = (e) => { e.preventDefault(); App.st.rooms_admin = { khu: a.dataset.khu, floor: '', type: '', status: '', q: '' }; App.go('ql-khu-nha'); });
      root.querySelector('#act-all').onclick = () => App.modal({ title: 'Hoạt động gần đây', wide: true, body: `<div class="tbl-wrap" style="max-height:60vh;overflow:auto"><table class="tbl compact"><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Nội dung</th></tr></thead><tbody>${K.db.activity.map((a) => `<tr><td>${a.at}</td><td>${esc(a.by)}</td><td>${esc(a.act)}</td><td>${esc(a.text)}</td></tr>`).join('')}</tbody></table></div>` });
    },
  };

  // ============ 22. Tầng & phòng ============
  const BED_IMG = { day: 'bed_blue', con: 'bed_green', trong: 'bed_gray', 'bao-tri': 'bed_yellow' };
  const ST_BADGE = { day: ['Đầy phòng', 'b-blue'], con: ['Còn trống', 'b-green'], trong: ['Trống phòng', 'b-gray'], 'bao-tri': ['Bảo trì', 'b-orange'] };
  const AMEN = { wifi: ['wifi', 'WiFi'], ac: ['air-vent', 'Điều hòa'], fan: ['fan', 'Quạt'], wardrobe: ['columns-2', 'Tủ đồ'], desk: ['lamp-desk', 'Bàn học'], balcony: ['sprout', 'Ban công'], wc: ['bath', 'Vệ sinh'] };
  P['ql-khu-nha'] = {
    role: 'admin', title: 'Tầng & phòng',
    render: () => {
      const st = App.state('rooms_admin', { khu: '3', floor: '', type: '', status: '', q: '', sel: 'A302' });
      const counts = {}; K.db.rooms.forEach((r) => { counts[r.khu] = (counts[r.khu] || 0) + 1; });
      let list = K.db.rooms.filter((r) => r.khu === st.khu);
      if (st.floor) list = list.filter((r) => String(r.floor) === st.floor);
      if (st.type) list = list.filter((r) => String(r.beds) === st.type);
      if (st.status) list = list.filter((r) => K.roomStatus(r.code) === st.status);
      if (st.q) list = list.filter((r) => r.code.toLowerCase().includes(st.q.toLowerCase()));
      const cur = K.room(st.sel) && K.room(st.sel).khu === st.khu ? K.room(st.sel) : list[0];
      if (cur) st.sel = cur.code;
      const floors = [...new Set(K.db.rooms.filter((r) => r.khu === st.khu).map((r) => r.floor))];
      const types = [...new Set(K.db.rooms.filter((r) => r.khu === st.khu).map((r) => r.beds))].sort();
      let panel = '';
      if (cur) {
        const occ = K.occupants(cur.code); const rs = K.roomStatus(cur.code);
        const bm = K.bedMap(cur.code);
        panel = `<div class="card pad" style="padding:18px 22px">
          <div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:26px">Phòng ${cur.code}</h2><span class="badge ${rs === 'day' ? 'b-green' : ST_BADGE[rs][1]}">${ST_BADGE[rs][0]}</span></div>
          <div class="row muted" style="margin-top:6px;color:var(--text)">${ic('layers')}Tầng ${cur.floor} · Ký túc xá ĐH Nghệ An</div><div class="row" style="margin-top:4px;color:var(--text)">${ic('users')}${cur.beds} giường · ${K.occCount(cur.code)} sinh viên</div>
          <img src="${K.A(cur.code === 'A302' ? 'room_a302_admin' : cur.img)}" style="width:100%;height:176px;object-fit:cover;border-radius:12px;margin-top:14px" alt="">
          <h3 style="font-size:16px;margin:14px 0 8px">Tiện ích phòng</h3><div class="grid g4" style="gap:8px">${['wifi', 'ac', 'fan', 'wardrobe', 'desk', 'balcony', 'wc'].filter((a) => cur.amen.includes(a)).concat(['wifi', 'fan', 'wardrobe', 'desk']).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4).map((a) => `<div style="background:#eef4fc;border-radius:10px;padding:8px 4px;text-align:center;font-size:12px;color:var(--ink)"><span style="color:var(--blue-700)">${ic(AMEN[a][0], 'ic-md')}</span><div>${AMEN[a][1]}</div></div>`).join('')}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0 6px"><h3 style="font-size:16px">Danh sách sinh viên (${K.occCount(cur.code)}/${cur.beds})</h3><a href="#" class="link link-red small" data-go="ql-sinh-vien">Xem tất cả ${ic('arrow-right')}</a></div>
          <div style="display:flex;flex-direction:column;gap:2px;max-height:210px;overflow:auto">${bm.filter((b) => !b.free).sort((x, y) => (x.student ? x.student.id : 'z').localeCompare(y.student ? y.student.id : 'z')).map((b, i) => b.student ? `<div class="row" style="padding:6px 10px;border-radius:8px;${i === 0 && cur.code === 'A302' ? 'background:#fdecee' : ''}">${av(b.student.avatar, 40)}<div style="flex:1"><b style="color:var(--navy);font-size:14px">${esc(b.student.name)}</b><div class="small muted">${b.student.id}</div></div><span class="badge b-sm ${i === 0 && cur.code === 'A302' ? 'b-red' : 'b-gray'}">Giường ${b2(b.bed)}</span></div>` : `<div class="row" style="padding:6px 10px">${av('av_hoanganh', 40)}<div style="flex:1"><b style="color:var(--navy);font-size:14px">Sinh viên</b><div class="small muted">Đang lưu trú</div></div><span class="badge b-sm b-gray">Giường ${b2(b.bed)}</span></div>`).join('') || '<p class="muted small" style="padding:8px">Phòng chưa có sinh viên.</p>'}</div>
          <button class="btn btn-red btn-block" data-go="ql-phan-giuong-${cur.code}" style="margin-top:12px">${ic('list')}Xem danh sách giường ${ic('arrow-right')}</button>
          <button class="btn btn-outline btn-block" id="rm-edit" style="margin-top:8px">${ic('pencil')}Chỉnh sửa phòng</button>
          <button class="btn btn-outline btn-block" id="rm-maint" style="margin-top:8px">${ic('wrench')}Tạo yêu cầu bảo trì</button></div>`;
      }
      return shell({ active: 'ql-khu-nha', search: 'Tìm sinh viên, phòng, tầng, hóa đơn...', sbw: 248 }, `
        <div class="grid resp-1" style="grid-template-columns:1fr 364px;gap:18px;align-items:start">
          <div style="display:flex;flex-direction:column;gap:12px;min-width:0">
            <div class="phead" style="min-height:130px"><img class="art" src="${K.A('banner_rooms_admin')}" alt="" style="max-width:400px;right:0;top:0;height:140px">
              <h1>Tầng &amp; phòng</h1><p class="desc" style="font-size:17px">Quản lý phòng ở theo từng tầng, tình trạng sử dụng và tiện ích.</p></div>
            <div class="utabs boxed" style="padding:0 20px">${K.khus().map((k) => `<button class="utab ${st.khu === k ? 'on' : ''}" data-khu="${k}" style="font-size:18px">Tầng ${k} (${counts[k]})</button>`).join('')}</div>
            <div class="card pad" style="padding:16px 16px">
              <div style="display:grid;grid-template-columns:200px 190px 1fr;gap:16px;align-items:end" class="resp-1">
                <div class="field"><label style="font-weight:500;font-size:14px" for="rf-type">Loại phòng</label>${sel('rf-type', [['', 'Tất cả'], ...types.map((t) => [String(t), t + ' người'])], st.type)}</div>
                <div class="field"><label style="font-weight:500;font-size:14px" for="rf-st">Trạng thái</label>${sel('rf-st', [['', 'Tất cả'], ['day', 'Đầy phòng'], ['con', 'Còn trống'], ['trong', 'Trống phòng'], ['bao-tri', 'Bảo trì']], st.status)}</div>
                <div class="iwrap">${ic('search')}<input id="rf-q" class="input" placeholder="Tìm theo số phòng..." value="${esc(st.q)}"></div></div>
              <div class="grid g4" style="gap:16px;margin-top:20px">${list.map((r) => { const rs = K.roomStatus(r.code); return `<button class="card" data-room="${r.code}" style="text-align:left;padding:16px 20px 14px;box-shadow:none;cursor:pointer;border:${r.code === st.sel ? '2px solid var(--red);background:#fdf1f3' : '1px solid var(--line)'}"><span style="display:grid;place-items:center;width:70px;height:70px;border-radius:50%;background:${{ day: '#e3eefd', con: '#e2f5e8', trong: '#eceff4', 'bao-tri': '#fff1d6' }[rs]};overflow:hidden">${r.code === st.sel ? im('bed_red', 'blend', '') : im(BED_IMG[rs], 'blend', '')}</span><b style="display:block;color:var(--navy);font-size:23px;margin-top:6px">${r.code}</b><b style="display:block;color:var(--navy);font-size:18px;font-weight:600">${K.occCount(r.code)} / ${r.beds}</b><span class="badge ${ST_BADGE[rs][1]}" style="margin-top:6px;font-size:15px;padding:6px 18px;border-radius:999px">${ST_BADGE[rs][0]}</span><span class="row small muted" style="margin-top:12px;gap:8px;white-space:nowrap">${ic('layers')}Tầng ${r.floor} <span style="color:#d0d8e6">|</span> ${ic('bed-double')}${r.beds} giường</span></button>`; }).join('') || '<p class="muted" style="grid-column:1/-1;text-align:center;padding:30px">Không có phòng phù hợp bộ lọc.</p>'}</div>
              <div style="background:#f3f7fd;border-radius:10px;padding:12px 20px;margin-top:16px;display:flex;gap:30px;flex-wrap:wrap;font-size:14px;color:var(--ink)">${[['#2563eb', 'Đầy phòng'], ['#22a04b', 'Còn trống'], ['#a8b1c2', 'Trống phòng'], ['#f5b324', 'Bảo trì']].map(([c, t]) => `<span class="row" style="gap:8px"><i style="width:16px;height:16px;border-radius:50%;background:${c}"></i>${t}</span>`).join('')}<span class="muted" style="margin-left:auto">Hiển thị ${list.length} phòng · Tầng ${st.khu}</span></div></div></div>
          <div style="display:flex;flex-direction:column;gap:12px"><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-outline btn-lg" id="add-khu" style="font-size:16px">${ic('plus')}Thêm tầng</button><button class="btn btn-red btn-lg" id="add-room" style="font-size:16px">${ic('plus')}Thêm phòng</button></div>${panel}</div></div>`);
    },
    mount: (root) => {
      const st = App.st.rooms_admin;
      root.querySelectorAll('[data-khu]').forEach((b) => b.onclick = () => { st.khu = b.dataset.khu; st.floor = ''; st.type = ''; st.sel = null; App.refresh(); });
      root.querySelector('#rf-type').onchange = (e) => { st.type = e.target.value; App.refresh(); };
      root.querySelector('#rf-st').onchange = (e) => { st.status = e.target.value; App.refresh(); };
      const q = root.querySelector('#rf-q'); q.onchange = () => { st.q = q.value.trim(); App.refresh(); };
      root.querySelectorAll('[data-room]').forEach((b) => b.onclick = () => { st.sel = b.dataset.room; App.refresh(); });
      const roomForm = (r) => `<div class="grid g2" style="gap:14px">
        <div class="field"><label for="f-code">Mã phòng</label><input id="f-code" class="input" value="${r ? r.code : 'A' + st.khu + '09'}" ${r ? 'readonly' : ''}></div>
        <div class="field"><label for="f-floor">Tầng</label><input id="f-floor" type="number" min="1" max="9" class="input" value="${r ? r.floor : st.khu}" ${r ? 'readonly' : ''}></div>
        <div class="field"><label for="f-beds">Số giường</label>${sel('f-beds', ['2', '4', '6', '8'], r ? String(r.beds) : '4')}</div>
        <div class="field"><label for="f-price">Giá phòng / tháng (đ)</label><input id="f-price" type="number" step="10000" class="input" value="${r ? r.price : 500000}"></div>
        <div class="field"><label for="f-maint">Tình trạng</label>${sel('f-maint', [['0', 'Đang sử dụng'], ['1', 'Bảo trì']], r && r.maint ? '1' : '0')}</div></div>
        <div class="field" style="margin-top:14px"><span class="lbl">Tiện ích</span><div class="row" style="flex-wrap:wrap;gap:16px">${Object.entries(AMEN).map(([k, [i, t]]) => `<label class="check"><input type="checkbox" value="${k}" class="f-amen" ${!r || r.amen.includes(k) ? 'checked' : ''}>${t}</label>`).join('')}</div></div>`;
      const readForm = (el) => ({ code: el.querySelector('#f-code').value.trim().toUpperCase(), khu: String(+el.querySelector('#f-floor').value), floor: +el.querySelector('#f-floor').value, beds: +el.querySelector('#f-beds').value, price: +el.querySelector('#f-price').value, maint: el.querySelector('#f-maint').value === '1', amen: [...el.querySelectorAll('.f-amen:checked')].map((x) => x.value) });
      root.querySelector('#add-room').onclick = () => App.modal({ title: 'Thêm phòng mới', body: roomForm(null), foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Thêm phòng</button>`, onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => {
        const f = readForm(el);
        if (!/^[A-Z]\d{3}$/.test(f.code)) return App.toast('Mã phòng gồm một chữ cái và 3 chữ số, ví dụ A309', 'err');
        if (+f.code[1] !== f.floor) return App.toast('Chữ số đầu của số phòng phải là số tầng (' + f.floor + ')', 'err');
        if (K.room(f.code)) return App.toast('Phòng ' + f.code + ' đã tồn tại', 'err');
        K.db.rooms.push({ code: f.code, khu: f.khu, floor: f.floor, beds: f.beds, price: f.price, maint: f.maint, amen: f.amen, extra: 0, img: f.beds === 2 ? 'room_b201' : f.beds === 4 ? 'room_a302' : 'room_c101' });
        log('Thêm phòng', 'Thêm phòng ' + f.code + ' (' + f.beds + ' giường) tại tầng ' + f.khu, 'doc');
        K.save(); close(); st.khu = f.khu; st.sel = f.code; App.toast('Đã thêm phòng ' + f.code); App.refresh(); } });
      root.querySelector('#add-khu').onclick = () => { const nf = Math.max(...K.khus().map(Number)) + 1; App.modal({ title: 'Thêm tầng ' + nf, body: `<p class="muted" style="margin-bottom:12px">Tòa nhà hiện có ${K.khus().length} tầng. Tầng mới sẽ được đánh số phòng ${'A' + nf}01, ${'A' + nf}02…</p><div class="grid g2" style="gap:14px"><div class="field"><label for="k-rooms">Số phòng</label><input id="k-rooms" type="number" class="input" value="6" min="1" max="30"></div><div class="field"><label for="k-beds">Số giường mỗi phòng</label>${sel('k-beds', ['4', '6', '8'], '6')}</div></div>`, foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Tạo tầng ${nf}</button>`,
        onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => {
          const n = +el.querySelector('#k-rooms').value, beds = +el.querySelector('#k-beds').value;
          if (!(n >= 1 && n <= 30)) return App.toast('Số phòng từ 1 đến 30', 'err');
          if (nf > 9) return App.toast('Tòa nhà tối đa 9 tầng', 'err');
          const price = { 4: 500000, 6: 420000, 8: 380000 }[beds];
          for (let i = 1; i <= n; i++) K.db.rooms.push({ code: 'A' + nf + String(i).padStart(2, '0'), khu: String(nf), floor: nf, beds, price, maint: false, amen: ['wifi', 'desk', 'wardrobe', 'fan'], extra: 0, img: beds === 4 ? 'room_a302' : 'room_c101' });
          log('Thêm tầng', 'Thêm tầng ' + nf + ' gồm ' + n + ' phòng (' + n * beds + ' giường)', 'doc'); K.save(); close();
          st.khu = String(nf); st.sel = null; App.toast('Đã tạo tầng ' + nf + ' với ' + n + ' phòng'); App.refresh(); } }); };
      const cur = K.room(st.sel);
      const ed = root.querySelector('#rm-edit');
      if (ed) ed.onclick = () => App.modal({ title: 'Chỉnh sửa phòng ' + cur.code, body: roomForm(cur), foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Lưu thay đổi</button>`, onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => {
        const f = readForm(el);
        if (f.beds < K.occCount(cur.code)) return App.toast('Số giường không được nhỏ hơn số sinh viên đang ở (' + K.occCount(cur.code) + ')', 'err');
        Object.assign(cur, { floor: f.floor, beds: f.beds, price: f.price, maint: f.maint, amen: f.amen });
        log('Cập nhật phòng', 'Chỉnh sửa thông tin phòng ' + cur.code, 'doc'); K.save(); close(); App.toast('Đã cập nhật phòng ' + cur.code); App.refresh(); } });
      const mt = root.querySelector('#rm-maint');
      if (mt) mt.onclick = () => App.newWorkOrder({ room: cur.code });
    },
  };

  App.newWorkOrder = (pre) => App.modal({ title: 'Tạo phiếu công việc', body: `<div class="grid g2" style="gap:14px">
      <div class="field"><label for="w-room">Phòng</label>${sel('w-room', K.db.rooms.map((r) => r.code), (pre && pre.room) || 'A302')}</div>
      <div class="field"><label for="w-spot">Vị trí cụ thể</label>${sel('w-spot', ['Phòng ở', 'Phòng tắm', 'Giường 01', 'Giường 02', 'Giường 03', 'Giường 04', 'Hành lang'], 'Phòng ở')}</div>
      <div class="field"><label for="w-kind">Loại sự cố</label>${sel('w-kind', ['Điện', 'Hệ thống nước', 'Điều hòa', 'Quạt', 'Đồ dùng phòng', 'Khóa cửa'], 'Điện')}</div>
      <div class="field"><label for="w-prio">Mức ưu tiên</label>${sel('w-prio', ['Thấp', 'Trung bình', 'Cao'], 'Trung bình')}</div>
      <div class="field" style="grid-column:1/-1"><label for="w-title">Tiêu đề</label><input id="w-title" class="input" placeholder="Ví dụ: Bóng đèn hành lang không sáng"></div>
      <div class="field" style="grid-column:1/-1"><label for="w-desc">Mô tả</label><textarea id="w-desc" class="textarea" placeholder="Mô tả sự cố..."></textarea></div>
      <div class="field"><label for="w-staff">Nhân viên phụ trách</label>${sel('w-staff', [['', 'Chưa phân công'], ...App.STAFF], '')}</div>
      <div class="field"><label for="w-date">Thời gian dự kiến</label><input id="w-date" type="date" class="input" value="${App.v4.todayIso()}" min="${App.v4.todayIso()}"></div></div>`,
    foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>${ic('plus')}Tạo phiếu</button>`,
    onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => {
      const v = (id) => el.querySelector(id).value;
      if (!v('#w-title').trim()) return App.toast('Vui lòng nhập tiêu đề phiếu', 'err');
      const n = Math.max(...K.db.repairs.map((r) => +r.id.slice(3))) + 1; const room = K.room(v('#w-room'));
      const staff = v('#w-staff');
      K.db.repairs.unshift({ id: 'SC-0' + n, title: v('#w-title').trim(), short: v('#w-title').trim(), desc: v('#w-desc').trim() || v('#w-title').trim(), loc: room.code + ' · ' + v('#w-spot'), place: 'Tầng ' + room.floor, room: room.code, kind: v('#w-kind'), category: v('#w-kind'), prio: v('#w-prio'), status: staff ? 'phan-cong' : 'moi', kdate: K.today(), date: K.now(), staff, dept: 'Bộ phận kỹ thuật', planDate: v('#w-date') });
      log('Tạo yêu cầu bảo trì', 'Tạo phiếu SC-0' + n + ' tại phòng ' + room.code, 'wrench'); K.save(); close(); App.toast('Đã tạo phiếu công việc SC-0' + n);
      App.st.maint = Object.assign(App.st.maint || {}, { sel: 'SC-0' + n, open: true }); App.go('ql-bao-tri');
    },
  });
  App.STAFF = ['Lê Minh Tâm', 'Nguyễn Văn Hùng', 'Trần Quốc Nam', 'Phạm Đức Duy', 'Hoàng Văn Khoa', 'Ngô Anh Tuấn'];

  // ============ 23. Phân giường ============
  P['ql-phan-giuong'] = {
    role: 'admin', title: 'Phân phòng & giường',
    render: (code) => {
      const r = K.room(code) || K.room('B204'); code = r.code;
      const bm = K.bedMap(code);
      const st = App.state('beds-' + code, () => ({ bed: (bm.find((b) => b.free) || {}).bed || null, student: (K.db.students.find((s) => s.status === 'cho-phan-phong' && !s.room && K.db.applications.some((a) => a.student === s.id && a.room === code)) || K.db.students.find((s) => s.status === 'cho-phan-phong' && !s.room) || {}).id || '', term: 'Học kỳ I · 2026 – 2027', date: '2026-10-06', note: '' }));
      if (!bm.some((b) => b.bed === st.bed && b.free)) st.bed = bm.find((b) => b.free)?.bed || null;
      const free = K.freeBeds(code);
      const waiting = K.db.students.filter((s) => !s.room && s.status !== 'da-tra');
      const cand = K.student(st.student);
      const hist = K.db.bedHistory.filter((h) => h.room === code);
      return shell({ active: 'ql-khu-nha', search: 'Tìm phòng, sinh viên, hợp đồng...', sbw: 286 }, `
        <div class="phead" style="min-height:206px;justify-content:flex-start"><img class="art" src="${K.A('banner_beds')}" alt="" style="max-width:640px;right:-30px;top:6px;height:206px">
          ${App.crumb(['home', ['Tầng &amp; phòng', 'ql-khu-nha'], ['Tầng ' + r.khu, 'ql-khu-nha'], r.code])}<h1 style="margin-top:4px">Phân phòng &amp; giường</h1>
          <div class="card" style="display:inline-flex;align-self:flex-start;align-items:center;gap:20px;padding:12px 22px;margin-top:12px;box-shadow:none"><span class="row" style="gap:16px">${im('ic_bldg_blue', 'blend', '')}<span><b style="color:var(--navy);font-size:20px;display:block">Tầng ${r.khu}</b><small class="muted" style="font-size:14px">Ký túc xá<br>Đại học Nghệ An</small></span></span><i style="width:1px;height:60px;background:var(--line)"></i>
            <span class="row" style="gap:16px">${im('ic_bed_blue', 'blend', '')}<span><span class="row"><b style="color:var(--navy);font-size:30px">${r.code}</b>${free > 0 ? badge('Còn ' + free + ' giường', 'green', { dot: true }) : badge('Đã đủ', 'red', { dot: true })}</span><small style="font-size:15px;color:var(--text)">Phòng ${r.beds} người <span style="color:#c9d3e3;margin:0 8px">|</span> Tầng ${r.floor} <span style="color:#c9d3e3;margin:0 8px">|</span> Tầng ${r.khu}</small></span></span></div></div>
        <div class="grid resp-1" style="grid-template-columns:1fr 480px;gap:14px;align-items:start">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
            <div class="card pad" style="padding:20px 20px"><h2 style="font-size:21px">Sơ đồ giường trong phòng</h2>
              <div style="display:grid;grid-template-columns:repeat(${Math.min(4, r.beds)},1fr);gap:12px;margin-top:16px">${bm.map((b) => {
                const on = b.free && st.bed === b.bed;
                if (b.held || b.maintenance) return `<div class="card pad" style="text-align:center"><b>Giường ${b2(b.bed)}</b><div style="margin:12px 0">${im(b.held ? 'bed_yellow' : 'bed_gray', '', '')}</div>${badge(b.held ? 'Đang giữ chỗ' : 'Bảo trì', 'orange', { sm: true })}</div>`;
                if (b.free) return `<button class="card" data-bed="${b.bed}" style="box-shadow:none;cursor:pointer;padding:16px 10px;text-align:center;border:${on ? '2px solid var(--red);background:#fdf1f3' : '1.5px dashed #c9d6ea;background:#fbfcfe'}"><b style="color:${on ? 'var(--red)' : 'var(--navy)'};font-size:16px">Giường ${b2(b.bed)}</b><div style="color:var(--red);margin:6px 0">${ic('bed-double', 'ic-lg')}</div><span style="display:grid;place-items:center;width:96px;height:96px;border-radius:50%;border:2px dashed #f08b95;margin:0 auto;color:var(--red)">${ic('plus', 'ic-lg')}</span><div style="color:var(--red);margin-top:14px;font-size:15px">Chưa có sinh viên</div><span class="badge" style="margin-top:12px;background:${on ? '#fbd5da' : '#eef2f8'};color:${on ? 'var(--red)' : 'var(--muted)'};font-size:15px;padding:7px 28px">${on ? 'Đang chọn' : 'Chọn giường'}</span></button>`;
                const s = b.student;
                return `<button class="card" data-occ="${b.bed}" style="box-shadow:none;cursor:pointer;padding:16px 10px;text-align:center;background:#f3f7fd;border:1px solid #dfe9f7"><b style="color:var(--navy);font-size:16px">Giường ${b2(b.bed)}</b><div style="color:var(--blue-700);margin:6px 0">${ic('bed-double', 'ic-lg')}</div>${av(s ? s.avatar : 'av_hoanganh', 96, '')}<b style="display:block;color:var(--navy);margin-top:10px">${s ? esc(s.name) : 'Sinh viên'}</b><small class="muted">${s ? s.id : '—'}</small><div><span class="badge b-green" style="margin-top:10px;font-size:14px;padding:6px 22px"><i class="dot"></i>Đang ở</span></div></button>`;
              }).join('')}</div></div>
            <div class="card pad" style="padding:18px 20px"><h2 style="font-size:21px;margin-bottom:12px">Lịch sử phân giường</h2>
              <div class="tbl-wrap"><table class="tbl compact" style="font-size:14px"><thead><tr><th>Ngày thực hiện</th><th>Sinh viên</th><th class="c">Giường</th><th>Thao tác</th><th>Người thực hiện</th></tr></thead><tbody>${hist.map((h) => `<tr><td>${h.d}</td><td>${esc(h.s)}</td><td class="c">${h.bed}</td><td>${h.act === 'Trả phòng' ? badge('Trả phòng', 'red', { dot: true, sm: true }) : badge(h.act, 'green', { dot: true, sm: true })}</td><td>${h.by}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:16px">Chưa có lịch sử.</td></tr>'}</tbody></table></div></div></div>
          <form class="card pad" id="bd-f" novalidate style="padding:20px 22px">
            ${st.bed ? `<h2 style="font-size:24px">Phân giường ${b2(st.bed)}</h2><p style="color:var(--text);margin-top:4px">Chọn sinh viên và thiết lập thông tin phân giường.</p>
            <div class="field" style="margin-top:14px"><label for="bd-s">Sinh viên <span class="req">*</span></label><div class="iwrap">${ic('search')}${sel('bd-s', [['', waiting.length ? 'Chọn sinh viên' : 'Không có sinh viên chờ phân phòng'], ...waiting.map((s) => [s.id, s.name + ' · ' + s.id])], st.student)}</div></div>
            ${cand ? `<div class="card" style="box-shadow:none;border:1px solid var(--line);padding:10px 14px;margin-top:10px;display:flex;align-items:center;gap:14px">${av(cand.avatar, 70)}<div style="flex:1"><b style="color:var(--navy);font-size:18px">${esc(cand.name)}</b><div class="muted">${cand.id}</div></div>${badge('Đủ điều kiện lưu trú', 'green', { sm: true })}</div>` : ''}
            <div class="field" style="margin-top:14px"><label for="bd-term">Học kỳ lưu trú <span class="req">*</span></label><div class="iwrap">${ic('calendar-days')}${sel('bd-term', ['Học kỳ I · 2026 – 2027', 'Học kỳ II · 2026 – 2027', 'Cả năm học 2026 – 2027'], st.term)}</div></div>
            <div class="field" style="margin-top:12px"><label for="bd-date">Ngày nhận phòng <span class="req">*</span></label><div class="iwrap">${ic('calendar-days')}<input id="bd-date" type="date" class="input" value="${st.date}"></div></div>
            <div style="background:#eaf2fd;border-radius:10px;padding:12px 16px;margin-top:14px;display:flex;gap:12px"><span style="color:var(--blue)">${ic('info')}</span><div><b style="color:var(--navy);font-size:14.5px">Thông tin phân giường</b><div class="small" style="color:var(--ink);margin-top:2px">Tầng: <b>${r.khu}</b> <span style="color:#b8c6dc;margin:0 6px">|</span> Phòng: <b>${r.code}</b> <span style="color:#b8c6dc;margin:0 6px">|</span> Giường: <b>${b2(st.bed)}</b></div></div></div>
            <div class="field" style="margin-top:12px"><label for="bd-note" style="font-size:14px">Ghi chú <span class="muted" style="font-weight:400">(không bắt buộc)</span></label><input id="bd-note" class="input" placeholder="Nhập ghi chú về việc phân giường..." value="${esc(st.note)}"></div>
            <div class="grid" style="grid-template-columns:1fr 1.6fr;gap:12px;margin-top:16px"><button type="button" class="btn btn-outline btn-lg" id="bd-cancel">Hủy</button><button class="btn btn-red btn-lg">Xác nhận phân giường</button></div>`
            : `<h2 style="font-size:22px">Phòng đã đủ giường</h2><p class="muted" style="margin-top:8px;line-height:1.6">Tất cả giường của phòng ${r.code} đã có sinh viên. Bấm vào một giường đang có người để xem thông tin hoặc trả giường.</p><button type="button" class="btn btn-outline" data-go="ql-khu-nha" style="margin-top:16px">${ic('arrow-left')}Về danh sách phòng</button>`}
          </form></div>`);
    },
    mount: (root, code) => {
      const r = K.room(code) || K.room('B204');
      const st = App.st['beds-' + r.code];
      root.querySelectorAll('[data-bed]').forEach((b) => b.onclick = () => { st.bed = +b.dataset.bed; App.refresh(); });
      root.querySelectorAll('[data-occ]').forEach((b) => b.onclick = () => {
        const bed = +b.dataset.occ; const s = K.occupants(r.code).find((x) => x.bed === bed);
        if (!s) return App.toast('Giường ' + b2(bed) + ' đang có sinh viên lưu trú (dữ liệu tổng hợp).');
        App.modal({ title: 'Giường ' + b2(bed) + ' · ' + r.code, body: `<div class="row" style="gap:18px">${av(s.avatar, 84)}<dl class="kv" style="grid-template-columns:120px 1fr"><dt>Sinh viên</dt><dd>${esc(s.name)}</dd><dt>Mã SV</dt><dd>${s.id}</dd><dt>Khoa</dt><dd>${esc(s.faculty)}</dd><dt>Email</dt><dd>${esc(s.email)}</dd></dl></div>`,
          foot: `<button class="btn btn-outline" data-x>Đóng</button><button class="btn btn-outline-red" data-out>${ic('log-out')}Trả giường</button>`,
          onMount: (el, close) => el.querySelector('[data-out]').onclick = () => { close(); App.confirm('Trả giường', 'Xác nhận sinh viên <b>' + esc(s.name) + '</b> trả giường ' + b2(bed) + ' phòng ' + r.code + '?', 'Xác nhận trả giường', () => { App.checkoutStudent(s); App.refresh(); }, true); } });
      });
      const f = root.querySelector('#bd-f');
      const sSel = root.querySelector('#bd-s'); if (sSel) sSel.onchange = () => { st.student = sSel.value; App.refresh(); };
      const c = root.querySelector('#bd-cancel'); if (c) c.onclick = () => { App.st['beds-' + r.code] = null; App.refresh(); };
      if (f && st.bed) f.onsubmit = (e) => {
        e.preventDefault();
        st.term = f.querySelector('#bd-term').value; st.date = f.querySelector('#bd-date').value; st.note = f.querySelector('#bd-note').value;
        const s = K.student(st.student);
        if (!s) return App.toast('Vui lòng chọn sinh viên', 'err');
        if (!st.date) return App.toast('Vui lòng chọn ngày nhận phòng', 'err');
        if (!App.assignBed(s, r.code, st.bed, st.term, undefined, st.date)) return;
        App.st['beds-' + r.code] = null;
        App.toast('Đã phân ' + s.name + ' vào giường ' + b2(st.bed) + ' phòng ' + r.code);
        App.refresh();
      };
    },
  };
  App.assignBed = (s, code, bed, term, transferId, moveIn) => {
    const r = K.room(code);
    const sameBed = s && s.room === code && Number(s.bed) === Number(bed) && s.status === 'dang-o';
    const target = K.bedMap(code, transferId).find((b) => b.bed === Number(bed));
    if (!r || !s || (!sameBed && !target?.free)) {
      App.toast('Giường đã có người, được giữ chỗ hoặc đang bảo trì.', 'err');
      return false;
    }
    bed = Number(bed);
    if (!sameBed) {
      if (s.room) K.db.bedHistory.unshift({ d: K.today(), s: s.name + ' (' + s.id + ')', bed: b2(s.bed), act: 'Chuyển đi', by: 'Quản trị viên', room: s.room });
      s.room = code; s.bed = bed; s.status = 'dang-o';
      s.since = moveIn ? App.v4.dmy(moveIn) : K.today();
      K.db.bedHistory.unshift({ d: K.today(), s: s.name + ' (' + s.id + ')', bed: b2(bed), act: 'Phân giường', by: 'Quản trị viên', room: code });
    }
    K.db.applications.filter((a) => a.student === s.id && a.status === 'cho-duyet' && (!a.kind || a.kind === 'transfer')).forEach((a) => { a.status = 'da-duyet'; a.room = code; a.bed = bed; a.history.push({ t: 'Đã duyệt', d: K.now(), s: 'Đã phân giường ' + b2(bed) + ' phòng ' + code + '.' }); });
    let c = K.db.contracts.find((x) => x.student === s.id && x.status !== 'ket-thuc');
    if (!c) { const n = K.db.contracts.length + 1; c = { id: 'HD1026-' + String(n).padStart(3, '0'), student: s.id, term: '2026 – 2027', status: 'cho-ban-giao', handover: { done: false, date: '' }, file: '', updated: K.today(), history: [] }; K.db.contracts.unshift(c); c.file = 'Thoa_thuan_luu_tru_' + c.id + '.pdf'; c.history.unshift({ d: K.today(), t: 'Tạo hợp đồng lưu trú' }); }
    Object.assign(c, { room: code, khu: r.khu, bed: b2(bed) + ' / ' + b2(r.beds), fee: r.price, term: term || c.term, updated: K.today() });
    if (!sameBed && c.history[0] && c.history[0].t !== 'Tạo hợp đồng lưu trú') c.history.unshift({ d: K.today(), t: 'Cập nhật thông tin phòng' });
    log('Phân giường', 'Phân giường ' + b2(bed) + ' phòng ' + code + ' cho sinh viên ' + s.name + ' (' + s.id + ')', 'ok');
    K.save();
    return true;
  };
  App.checkoutStudent = (s) => {
    K.db.bedHistory.unshift({ d: K.today(), s: s.name + ' (' + s.id + ')', bed: b2(s.bed), act: 'Trả phòng', by: 'Quản trị viên', room: s.room });
    log('Trả phòng', 'Xác nhận sinh viên ' + s.name + ' (' + s.id + ') trả giường ' + b2(s.bed) + ' phòng ' + s.room, 'doc');
    const c = K.db.contracts.find((x) => x.student === s.id && x.status !== 'ket-thuc'); if (c) { c.status = 'ket-thuc'; c.history.unshift({ d: K.today(), t: 'Kết thúc hợp đồng, trả phòng' }); }
    if (K.db.requests.checkout && K.db.requests.checkout.student === s.id) K.db.requests.checkout.status = 'da-duyet';
    s.room = null; s.bed = null; s.status = 'da-tra'; K.save(); App.toast('Đã xác nhận trả phòng cho ' + s.name);
  };

  // ============ 24. Sinh viên ============
  const SV_ORDER = ['SV260001', 'SV260010', 'SV260012', 'SV260018', 'SV260021'];
  const studentStatus = (student) => student.status === 'moi' ? 'cho-phan-phong' : student.status;
  P['ql-sinh-vien'] = {
    role: 'admin', title: 'Sinh viên lưu trú',
    render: () => {
      const st = App.state('students', { q: '', khu: '', status: '', sel: 'SV260001', page: 1, checked: [], open: true });
      let list = K.db.students.slice().sort((a, b) => { const ia = SV_ORDER.indexOf(a.id), ib = SV_ORDER.indexOf(b.id); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.id.localeCompare(b.id); });
      if (st.q) { const q = st.q.toLowerCase(); list = list.filter((s) => [s.name, s.id, s.room].some((value) => (value || '').toLowerCase().includes(q))); }
      if (st.khu) list = list.filter((s) => s.room && K.fl(s.room) === st.khu);
      if (st.status) list = list.filter((s) => studentStatus(s) === st.status);
      const per = 5, pages = Math.max(1, Math.ceil(list.length / per)); if (st.page > pages) st.page = pages;
      const cur = list.slice((st.page - 1) * per, st.page * per);
      const s = cur.find((student) => student.id === st.sel) || cur[0];
      st.sel = s ? s.id : '';
      const c = s && K.db.contracts.find((x) => x.student === s.id && x.status !== 'ket-thuc');
      const hist = s ? (K.db.stayHistory[s.id] || K.db.bedHistory.filter((h) => h.s.includes(s.id)).map((h) => ({ d: h.d, t: h.act + ' ' + h.room + ' – giường ' + h.bed, s: 'Hoàn thành' }))) : [];
      const panel = s && st.open ? `<div class="card pad student-detail" style="padding:16px;position:relative"><button class="xbtn" id="sv-close" style="position:absolute;right:10px;top:10px" aria-label="Đóng">${ic('x')}</button>
          <div class="student-detail-head">${s.photo ? im(s.photo, '', '') : `<div style="width:150px;height:174px;border-radius:12px;background:#eef4fc;display:grid;place-items:center">${av(s.avatar, 110)}</div>`}<div><div class="row" style="flex-wrap:wrap"><h2 style="font-size:28px">${esc(s.name)}</h2>${App.statusBadge(studentStatus(s))}</div><div style="margin-top:4px;color:var(--text)">Mã sinh viên: <b style="color:var(--navy)">${s.id}</b></div>
            <div class="info-list" style="margin-top:8px;font-size:14.5px"><div style="grid-template-columns:28px 1fr">${ic('graduation-cap')}<span>Khoa ${esc(s.faculty || 'chưa cập nhật')}</span></div><div style="grid-template-columns:28px 1fr">${ic('mail')}<span>${esc(s.email)}</span></div><div style="grid-template-columns:28px 1fr">${ic('phone')}<span>${App.phoneText(s.phone)}</span></div></div></div></div>
          <hr class="hr" style="margin:12px 0"><h3 style="font-size:18px">Thông tin lưu trú</h3>
          <div class="info-list" style="font-size:14.5px;margin-top:6px">${[['layers', 'Tầng', s.room ? 'Tầng ' + K.fl(s.room) : '—'], ['door-closed', 'Phòng', s.room || '—'], ['bed-double', 'Giường', s.bed ? b2(s.bed) : '—']].map(([i, a, v]) => `<div style="grid-template-columns:28px 150px 1fr">${ic(i)}<span>${a}</span><b>${v}</b></div>`).join('')}<div style="grid-template-columns:28px 150px 1fr">${ic('file-text')}<span>Trạng thái hợp đồng</span><span>${c ? App.statusBadge(c.status) : '<span class="muted">Chưa có</span>'}</span></div><div style="grid-template-columns:28px 150px 1fr">${ic('calendar-days')}<span>Năm học</span><b>2026 – 2027</b></div></div>
          <hr class="hr" style="margin:12px 0"><div style="display:flex;justify-content:space-between"><h3 style="font-size:18px">Lịch sử lưu trú</h3><button class="link link-red small" id="sv-hist">Xem tất cả ${ic('arrow-right')}</button></div>
          <div class="tbl-wrap" style="margin-top:8px"><table class="tbl compact" style="font-size:13px"><thead><tr><th>Thời gian</th><th>Nội dung</th><th>Trạng thái</th></tr></thead><tbody>${hist.slice(0, 3).map((h) => `<tr><td>${h.d}</td><td>${esc(h.t)}</td><td style="white-space:nowrap"><span class="row" style="gap:6px;color:var(--green)"><i style="width:8px;height:8px;border-radius:50%;background:var(--green)"></i>${h.s}</span></td></tr>`).join('') || '<tr><td colspan="3" class="muted" style="text-align:center">Chưa có lịch sử.</td></tr>'}</tbody></table></div>
          <div class="grid g2" style="gap:10px;margin-top:14px"><button class="btn btn-outline btn-lg" id="sv-app" style="font-size:16px">${ic('file-text')}Xem hồ sơ lưu trú</button><button class="btn btn-red btn-lg" id="sv-edit" style="font-size:16px">${ic('pencil')}Chỉnh sửa</button></div></div>` : '';
      return shell({ active: 'ql-sinh-vien', search: 'Tìm sinh viên, mã sinh viên, phòng...', sbw: 266, foot: 'art' }, `
        <div class="phead" style="min-height:128px;margin:-10px -30px 0 -24px;padding-left:34px;background:linear-gradient(180deg,#e9f3fd,#eef5fd)"><img class="art" src="${K.A('banner_students')}" alt="" style="right:0;top:0;height:128px;max-width:600px"><h1>Sinh viên lưu trú</h1><p class="desc" style="font-size:19px">Quản lý danh sách sinh viên đang ở, chờ phân phòng và đã trả phòng tại ký túc xá.</p></div>
        <div class="card resp-1" style="padding:14px 16px;display:grid;grid-template-columns:1fr 180px 200px auto auto;gap:12px;margin-top:-6px">
          <div class="iwrap">${ic('search')}<input id="sv-q" class="input" placeholder="Tìm theo họ tên, mã sinh viên, phòng..." value="${esc(st.q)}" style="height:52px"></div>
          ${sel('sv-khu', [['', 'Tất cả tầng'], ...App.khuOpts()], st.khu, '', 'style="height:52px"')}
          ${sel('sv-st', [['', 'Tất cả trạng thái'], ['dang-o', 'Đang ở'], ['cho-phan-phong', 'Chờ phân phòng'], ['da-tra', 'Đã trả phòng']], st.status, '', 'style="height:52px"')}
          <label class="btn btn-outline btn-lg" style="position:relative;font-size:16px">${ic('upload')}Nhập danh sách<input type="file" id="sv-import" accept=".csv,.txt" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
          <button class="btn btn-red btn-lg" id="sv-add" style="font-size:16px">${ic('plus')}Thêm sinh viên</button></div>
        <div class="student-layout ${st.open && s ? 'student-layout-detail' : ''}">
          <div class="card pad" style="padding:16px 16px;min-height:640px;display:flex;flex-direction:column">
            <div style="overflow-x:auto"><table class="tbl" style="font-size:15px;border-collapse:separate;border-spacing:0 6px"><thead><tr><th style="border-radius:10px 0 0 10px"><label class="check blue"><input type="checkbox" id="sv-all" ${cur.length && cur.every((x) => st.checked.includes(x.id)) ? 'checked' : ''}></label></th><th>Họ tên / Mã SV</th><th class="c">Phòng</th><th class="c">Giường</th><th>Trạng thái</th><th style="border-radius:0 10px 10px 0" class="c">Thao tác</th></tr></thead><tbody>
              ${cur.map((x) => `<tr data-row="${x.id}" style="cursor:pointer;${x.id === st.sel ? 'background:#e7f0fd' : ''}"><td style="border:0;${x.id === st.sel ? 'background:#e7f0fd;border-radius:10px 0 0 10px' : ''}"><label class="check blue" data-stop><input type="checkbox" data-chk="${x.id}" ${st.checked.includes(x.id) ? 'checked' : ''}></label></td><td style="border:0;${x.id === st.sel ? 'background:#e7f0fd' : ''}"><span class="who">${av(x.avatar, 66)}<span><b style="font-size:17px">${esc(x.name)}</b><small style="font-size:14px">${x.id}</small></span></span></td><td class="c" style="border:0;${x.id === st.sel ? 'background:#e7f0fd' : ''}">${x.room || '—'}</td><td class="c" style="border:0;${x.id === st.sel ? 'background:#e7f0fd' : ''}">${x.bed ? b2(x.bed) : '—'}</td><td style="border:0;${x.id === st.sel ? 'background:#e7f0fd' : ''}">${App.statusBadge(studentStatus(x)).replace('class="badge', 'style="font-size:15px;padding:7px 16px" class="badge')}</td><td class="c" style="border:0;${x.id === st.sel ? 'background:#e7f0fd;border-radius:0 10px 10px 0' : ''}"><button class="xbtn" data-more="${x.id}" data-stop aria-label="Thao tác">${ic('ellipsis')}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">Không tìm thấy sinh viên phù hợp.</td></tr>'}
            </tbody></table></div>
            <div class="student-list-footer"><small class="muted">Hiển thị ${cur.length ? (st.page - 1) * per + 1 : 0}–${(st.page - 1) * per + cur.length} trong tổng số ${list.length} sinh viên${st.checked.length ? ' · Đã chọn ' + st.checked.length : ''}</small>${pages > 1 ? `<div class="pager student-pager"><button type="button" aria-label="Trang trước" data-pg="${st.page - 1}" ${st.page <= 1 ? 'disabled' : ''}>${ic('chevron-left')}</button><label for="sv-page">Trang</label>${sel('sv-page', Array.from({ length: pages }, (_, i) => i + 1), st.page)}<span>/ ${pages}</span><button type="button" aria-label="Trang sau" data-pg="${st.page + 1}" ${st.page >= pages ? 'disabled' : ''}>${ic('chevron-right')}</button></div>` : ''}</div></div>
          ${panel}</div>`);
    },
    mount: (root) => {
      const st = App.st.students;
      const q = root.querySelector('#sv-q'); q.onchange = () => { st.q = q.value.trim(); st.page = 1; App.refresh(); };
      root.querySelector('#sv-khu').onchange = (e) => { st.khu = e.target.value; st.page = 1; App.refresh(); };
      root.querySelector('#sv-st').onchange = (e) => { st.status = e.target.value; st.page = 1; App.refresh(); };
      root.querySelectorAll('[data-pg]').forEach((b) => b.onclick = () => { st.page = +b.dataset.pg; App.refresh(); });
      const pg = root.querySelector('#sv-page');
      if (pg) pg.onchange = () => { st.page = Number(pg.value); App.refresh(); root.querySelector('#sv-page')?.focus(); };
      root.querySelectorAll('[data-row]').forEach((tr) => tr.onclick = (e) => { if (e.target.closest('[data-stop]')) return; st.sel = tr.dataset.row; st.open = true; App.refresh(); });
      root.querySelectorAll('[data-chk]').forEach((c) => c.onchange = () => { const id = c.dataset.chk; st.checked = c.checked ? [...new Set(st.checked.concat(id))] : st.checked.filter((x) => x !== id); App.refresh(); });
      const all = root.querySelector('#sv-all'); if (all) all.onchange = () => { const ids = [...root.querySelectorAll('[data-chk]')].map((c) => c.dataset.chk); st.checked = all.checked ? [...new Set(st.checked.concat(ids))] : st.checked.filter((x) => !ids.includes(x)); App.refresh(); };
      const cl = root.querySelector('#sv-close'); if (cl) cl.onclick = () => { st.open = false; App.refresh(); };
      const form = (s) => `<div class="grid g2" style="gap:14px"><div class="field"><label for="e-id">Mã sinh viên</label><input id="e-id" class="input" value="${s ? s.id : ''}" ${s ? 'readonly' : ''} placeholder="SV260099"></div><div class="field"><label for="e-name">Họ và tên</label><input id="e-name" class="input" value="${s ? esc(s.name) : ''}"></div><div class="field"><label for="e-mail">Email</label><input id="e-mail" class="input" value="${s ? esc(s.email) : ''}"></div><div class="field"><label for="e-phone">Số điện thoại</label><input id="e-phone" class="input" value="${s ? esc(s.phone) : ''}"></div><div class="field"><label for="e-fac">Khoa</label>${sel('e-fac', ['Công nghệ thông tin', 'Kinh tế', 'Ngoại ngữ', 'Sư phạm', 'Điện – Điện tử', 'Xây dựng'], s ? s.faculty : 'Công nghệ thông tin')}</div><div class="field"><label for="e-cls">Lớp</label><input id="e-cls" class="input" value="${s ? esc(s.cls) : ''}"></div></div>`;
      const read = (el) => ({ id: el.querySelector('#e-id').value.trim().toUpperCase(), name: el.querySelector('#e-name').value.trim(), email: el.querySelector('#e-mail').value.trim(), phone: el.querySelector('#e-phone').value.trim(), faculty: el.querySelector('#e-fac').value, cls: el.querySelector('#e-cls').value.trim() });
      root.querySelector('#sv-add').onclick = () => App.modal({ title: 'Thêm sinh viên', body: form(null), foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Thêm sinh viên</button>`, onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => {
        const f = read(el);
        if (!/^SV\d{6}$/.test(f.id)) return App.toast('Mã sinh viên gồm SV và 6 chữ số', 'err');
        if (!f.name || !/^\S+@\S+\.\S+$/.test(f.email)) return App.toast('Vui lòng nhập họ tên và email hợp lệ', 'err');
        if (K.student(f.id)) return App.toast('Mã sinh viên đã tồn tại', 'err');
        K.db.students.push(Object.assign(f, { password: '12345678', course: '2026 – 2030', room: null, bed: null, status: 'cho-phan-phong', avatar: 'av_hoanganh', emergency: { name: '', relation: '', phone: '' } }));
        log('Thêm sinh viên', 'Thêm sinh viên ' + f.name + ' (' + f.id + ')', 'doc'); K.save(); close(); Object.assign(st, { sel: f.id, q: f.id, khu: '', status: '', page: 1, open: true }); App.toast('Đã thêm sinh viên ' + f.name + ' (mật khẩu mặc định 12345678)');
        App.refresh(); } });
      const s = K.student(st.sel);
      const ed = root.querySelector('#sv-edit');
      const editS = (x) => App.modal({ title: 'Chỉnh sửa sinh viên', body: form(x), foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Lưu thay đổi</button>`, onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => { const f = read(el); if (!f.name) return App.toast('Họ tên không được để trống', 'err'); Object.assign(x, { name: f.name, email: f.email, phone: f.phone, faculty: f.faculty, cls: f.cls }); log('Cập nhật sinh viên', 'Cập nhật thông tin sinh viên ' + x.name + ' (' + x.id + ')', 'doc'); K.save(); close(); App.toast('Đã lưu thông tin ' + x.name); App.refresh(); } });
      if (ed) ed.onclick = () => editS(s);
      const ap = root.querySelector('#sv-app'); if (ap) ap.onclick = () => { const a = K.db.applications.filter((x) => x.student === s.id).slice(-1)[0]; if (!a) return App.toast('Sinh viên chưa có hồ sơ lưu trú', 'err'); App.st.apps = { tab: a.status, sel: a.id }; App.go('ql-ho-so'); };
      const hs = root.querySelector('#sv-hist'); if (hs) hs.onclick = () => { const h = (K.db.stayHistory[s.id] || []).concat(K.db.bedHistory.filter((x) => x.s.includes(s.id)).map((x) => ({ d: x.d, t: x.act + ' ' + x.room + ' – giường ' + x.bed, s: 'Hoàn thành' }))); App.modal({ title: 'Lịch sử lưu trú · ' + s.name, body: `<div class="tbl-wrap"><table class="tbl compact"><thead><tr><th>Thời gian</th><th>Nội dung</th><th>Trạng thái</th></tr></thead><tbody>${h.map((x) => `<tr><td>${x.d}</td><td>${esc(x.t)}</td><td>${x.s}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Chưa có lịch sử.</td></tr>'}</tbody></table></div>` }); };
      root.querySelectorAll('[data-more]').forEach((b) => b.onclick = (e) => {
        e.stopPropagation(); const x = K.student(b.dataset.more);
        App.modal({ title: x.name + ' · ' + x.id, body: `<div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-outline btn-block" data-a="view" style="justify-content:flex-start">${ic('eye')}Xem chi tiết</button>
          <button class="btn btn-outline btn-block" data-a="edit" style="justify-content:flex-start">${ic('pencil')}Chỉnh sửa thông tin</button>
          ${!x.room ? `<button class="btn btn-outline btn-block" data-a="assign" style="justify-content:flex-start">${ic('bed-double')}Phân phòng</button>` : `<button class="btn btn-outline btn-block" data-a="room" style="justify-content:flex-start">${ic('door-closed')}Xem phòng ${x.room}</button><button class="btn btn-outline-red btn-block" data-a="out" style="justify-content:flex-start">${ic('log-out')}Xác nhận trả phòng</button>`}
          <button class="btn btn-outline btn-block" data-a="reset" style="justify-content:flex-start">${ic('key-round')}Đặt lại mật khẩu</button>${!x.room ? `<button class="btn btn-ghost btn-block" data-a="del" style="justify-content:flex-start">${ic('trash-2')}Xóa sinh viên</button>` : ''}</div>`,
          onMount: (el, close) => el.querySelectorAll('[data-a]').forEach((btn) => btn.onclick = () => {
            close(); const a = btn.dataset.a;
            if (a === 'view') { st.sel = x.id; st.open = true; App.refresh(); }
            else if (a === 'edit') editS(x);
            else if (a === 'assign') { const app = K.db.applications.find((y) => y.student === x.id && y.status === 'cho-duyet'); const code = app && K.freeBeds(app.room) > 0 ? app.room : (K.db.rooms.find((r) => K.freeBeds(r.code) > 0 && !r.maint) || {}).code; App.st['beds-' + code] = null; App.go('ql-phan-giuong-' + code); }
            else if (a === 'room') App.go('ql-phan-giuong-' + x.room);
            else if (a === 'out') App.confirm('Xác nhận trả phòng', 'Sinh viên <b>' + esc(x.name) + '</b> sẽ trả giường ' + b2(x.bed) + ' phòng ' + x.room + '. Hợp đồng sẽ chuyển sang “Đã kết thúc”.', 'Xác nhận', () => { App.checkoutStudent(x); App.refresh(); }, true);
            else if (a === 'del') { if (K.db.invoices.some((i) => i.student === x.id && i.status !== 'da-tt')) return App.toast('Sinh viên còn hóa đơn chưa thanh toán, không thể xóa', 'err'); App.confirm('Xóa sinh viên', 'Xóa <b>' + esc(x.name) + '</b> (' + x.id + ') khỏi hệ thống? Lịch sử thao tác vẫn được giữ trong nhật ký.', 'Xóa sinh viên', () => { K.db.students = K.db.students.filter((y) => y.id !== x.id); log('Xóa sinh viên', 'Xóa sinh viên ' + x.name + ' (' + x.id + ')', 'doc'); K.save(); if (st.sel === x.id) st.sel = 'SV260001'; App.toast('Đã xóa sinh viên ' + x.name); App.refresh(); }, true); }
            else if (a === 'reset') { x.password = '12345678'; K.save(); App.toast('Đã đặt lại mật khẩu của ' + x.name + ' về 12345678'); }
          }) });
      });
      root.querySelector('#sv-import').onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const rd = new FileReader(); rd.onload = () => {
          const lines = String(rd.result).split(/\r?\n/).map((l) => l.trim()).filter(Boolean); let added = 0, skipped = 0;
          lines.forEach((l) => { const [id, name, email, phone] = l.split(/[,;\t]/).map((x) => (x || '').trim()); if (!/^SV\d{6}$/i.test(id || '') || !name) { skipped++; return; } if (K.student(id.toUpperCase())) { skipped++; return; } K.db.students.push({ id: id.toUpperCase(), name, email: email || id.toLowerCase() + '@example.com', phone: phone || '', password: '12345678', faculty: '', cls: '', course: '2026 – 2030', room: null, bed: null, status: 'cho-phan-phong', avatar: 'av_hoanganh', emergency: { name: '', relation: '', phone: '' } }); added++; });
          K.save(); App.toast('Đã nhập ' + added + ' sinh viên' + (skipped ? ', bỏ qua ' + skipped + ' dòng không hợp lệ' : '') + '. Định dạng: mã SV, họ tên, email, SĐT.', added ? 'ok' : 'err'); App.refresh();
        }; rd.readAsText(f);
      };
    },
  };

  // ============ 25. Duyệt hồ sơ ============
  const APP_ORDER = ['HS2026-0028', 'HS2026-0031', 'HS2026-0030', 'HS2026-0029'];
  P['ql-ho-so'] = {
    role: 'admin', title: 'Duyệt hồ sơ lưu trú',
    render: () => {
      const st = App.state('apps', { tab: 'cho-duyet', q: '', khu: '', type: '', sel: null });
      const apps = K.db.applications;
      const cnt = (s) => apps.filter((a) => a.status === s).length;
      let list = apps.filter((a) => a.status === st.tab).sort((a, b) => { const ia = APP_ORDER.indexOf(a.id), ib = APP_ORDER.indexOf(b.id); return (ia < 0 ? -1 : ia) - (ib < 0 ? -1 : ib); });
      if (st.q) { const q = st.q.toLowerCase(); list = list.filter((a) => SNAME(a.student).toLowerCase().includes(q) || a.student.toLowerCase().includes(q)); }
      if (st.khu) list = list.filter((a) => K.fl(a.room) === st.khu);
      if (st.type) list = list.filter((a) => String(K.room(a.room).beds) === st.type);
      const a = list.find((x) => x.id === st.sel) || list[0];
      if (a) st.sel = a.id;
      const s = a && K.student(a.student);
      const r = a && K.room(a.room);
      const detail = a ? `<div class="card pad" style="padding:16px 16px;display:flex;flex-direction:column;gap:12px">
          <div style="display:grid;grid-template-columns:1fr 334px;gap:12px" class="resp-1"><div><h2 style="font-size:21px">Thông tin hồ sơ</h2>
            <dl class="kv" style="grid-template-columns:180px 1fr;gap:8px 0;margin-top:12px;font-size:16px;padding-left:6px"><dt>Họ và tên</dt><dd><b>${esc(s.name)}</b></dd><dt>Mã sinh viên</dt><dd>${s.id}</dd><dt>Khoa / Ngành</dt><dd>Khoa ${esc(s.faculty)}</dd><dt>Khóa học</dt><dd>${s.course}</dd><dt>Số điện thoại</dt><dd>${App.phoneText(s.phone)}</dd><dt>Email</dt><dd>${esc(s.email)}</dd></dl></div>
            ${im(s.photo || 'student_art', '', '')}</div>
          <div style="background:#eef4fc;border-radius:12px;padding:14px 20px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px" class="resp-1">${[['bed-double', 'Phòng đăng ký', a.room, 'Tầng ' + r.khu], ['users', 'Giường đăng ký', b2(a.bed), K.bedMap(a.room)[a.bed - 1] && K.bedMap(a.room)[a.bed - 1].free ? 'Còn trống' : (K.student(a.student).room === a.room ? 'Đang ở' : 'Đã có người')], ['calendar-days', 'Thời gian lưu trú', a.term, a.period]].map(([i, t, v, sub], k) => `<div class="row" style="gap:16px;${k ? 'border-left:1px solid #d2deef;padding-left:16px' : ''}"><span class="ic-box" style="background:#dce8fb;width:58px;height:58px">${ic(i, 'ic-lg')}</span><div><small class="muted" style="font-size:14px">${t}</small><b style="display:block;color:var(--navy);font-size:21px">${v}</b><small class="muted" style="font-size:14px">${sub}</small></div></div>`).join('')}</div>
          <div class="grid resp-1" style="grid-template-columns:1.25fr 1fr;gap:12px">
            <div class="card" style="box-shadow:none;padding:14px 0 6px;overflow-x:auto"><h3 style="font-size:19px;padding:0 14px 10px">Danh sách giấy tờ</h3><table class="tbl compact" style="font-size:13px;white-space:nowrap"><thead><tr><th>STT</th><th>Loại giấy tờ</th><th>Trạng thái</th><th>Tệp đính kèm</th><th class="c">Thao tác</th></tr></thead><tbody>${a.docs.map((d, i) => `<tr><td class="c">${i + 1}</td><td>${d.name}</td><td>${d.ok ? badge('Đã nộp', 'green', { icon: 'circle-check', sm: true }) : badge('Thiếu', 'red', { icon: 'circle-x', sm: true })}</td><td>${d.ok ? `<button class="link" data-file="${i}" style="font-size:13.5px;font-weight:500"><span style="color:var(--red)">${ic('file-text')}</span>Xem file</button>` : '<span class="muted">—</span>'}</td><td class="c">${d.ok ? `<button class="xbtn" data-file="${i}" aria-label="Xem">${ic('eye')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
            <div style="display:flex;flex-direction:column;gap:12px"><div class="card" style="box-shadow:none;padding:14px 14px"><h3 style="font-size:19px">Ghi chú xét duyệt</h3><div style="position:relative;margin-top:10px"><textarea id="ap-note" class="textarea" data-max="500" placeholder="Nhập ghi chú (nếu có)..." style="min-height:72px">${esc(a.note || '')}</textarea><span class="counter">0/500</span></div></div>
              <div class="card" style="box-shadow:none;padding:14px 14px"><h3 style="font-size:19px">Lịch sử xử lý</h3><div class="tl" style="margin-top:10px">${a.history.map((h, i) => `<div class="tl-i" style="grid-template-columns:20px 1fr;gap:10px;padding-bottom:10px"><span style="width:16px;height:16px;border-radius:50%;margin-top:3px;${i === 0 ? 'border:4px solid var(--blue);background:#fff' : 'background:#cfd8e6'}"></span><div><div class="row" style="gap:14px"><b style="color:var(--navy);font-size:14.5px">${h.t}</b><small class="muted">${h.d}</small></div><small class="muted">${esc(h.s)}</small></div></div>`).join('')}</div></div></div></div>
          ${a.status === 'cho-duyet' || a.status === 'can-bo-sung' ? `<div class="card ap-actions" style="display:flex;justify-content:flex-end;gap:16px;padding:10px 14px;margin:0 -16px -16px;border-radius:0 0 14px 14px;box-shadow:none;border-top:1px solid var(--line)"><button class="btn btn-red btn-lg" id="ap-ok" style="font-size:16px">${ic('check')}Duyệt hồ sơ</button><button class="btn btn-outline btn-lg" id="ap-more" style="font-size:16px">${ic('file-text')}Yêu cầu bổ sung</button><button class="btn btn-ghost btn-lg" id="ap-no" style="font-size:16px">${ic('x')}Từ chối</button></div>` : `<div class="row" style="justify-content:flex-end">${App.statusBadge(a.status)}</div>`}</div>`
        : `<div class="card pad" style="text-align:center;padding:60px"><h3>Không có hồ sơ</h3><p class="muted" style="margin-top:6px">Không có hồ sơ nào ở mục này.</p></div>`;
      return shell({ active: 'ql-ho-so', search: 'Tìm sinh viên, phòng, hồ sơ...', sbw: 238, foot: 'art2' }, `
        <div><h1 style="font-size:34px;font-weight:800">Duyệt hồ sơ lưu trú</h1><p class="desc" style="font-size:17px;color:#4a5a7e;margin-top:4px">Xem xét và xử lý các hồ sơ đăng ký lưu trú của sinh viên</p></div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center"><div class="card" style="display:inline-flex;padding:0;overflow:hidden">${[['cho-duyet', 'Chờ duyệt (' + cnt('cho-duyet') + ')'], ['can-bo-sung', 'Cần bổ sung (' + cnt('can-bo-sung') + ')'], ['da-duyet', 'Đã duyệt (' + cnt('da-duyet') + ')'], ['tu-choi', 'Từ chối (' + cnt('tu-choi') + ')']].map(([k, t]) => `<button class="pill ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="border:0;border-radius:${st.tab === k ? '10px' : '0'};height:48px;padding:0 20px;${st.tab === k ? '' : 'border-right:1px solid var(--line)'}">${t}</button>`).join('')}</div>
          <div class="iwrap" style="flex:1;min-width:160px">${ic('search')}<input id="ap-q" class="input" placeholder="Tìm theo tên, mã SV..." value="${esc(st.q)}" style="height:48px"></div>
          <div style="width:170px">${sel('ap-khu', [['', 'Tất cả tầng'], ...App.khuOpts()], st.khu, '', 'style="height:48px"')}</div><div style="width:190px">${sel('ap-type', [['', 'Tất cả loại phòng'], ['2', 'Phòng 2 người'], ['4', 'Phòng 4 người'], ['6', 'Phòng 6 người'], ['8', 'Phòng 8 người']], st.type, '', 'style="height:48px"')}</div></div>
        <div class="grid resp-1" style="grid-template-columns:370px 1fr;gap:12px;align-items:start">
          <div class="card" style="padding:8px;min-height:700px">${list.map((x) => `<button data-sel="${x.id}" style="display:grid;grid-template-columns:86px 1fr auto;gap:14px;align-items:center;width:100%;text-align:left;padding:12px 12px;border-radius:12px;cursor:pointer;margin-bottom:6px;border:${x.id === st.sel ? '1.5px solid #f2a4ac;background:#fdeef0' : '1.5px solid transparent;border-bottom-color:var(--line-2);background:#fff'}">${av(SAV(x.student), 80)}<span><span class="row" style="justify-content:space-between"><b style="color:var(--navy);font-size:17px">${esc(SNAME(x.student))}</b>${x.status === 'cho-duyet' ? '<span class="badge b-orange b-sm" style="background:#fdf0cf">Chờ duyệt</span>' : App.statusBadge(x.status).replace('class="badge', 'class="badge b-sm')}</span><span style="display:block;color:var(--text);margin-top:2px">${x.student}</span><small style="display:block;color:var(--text);margin-top:4px">Đăng ký: ${x.room} - Giường ${b2(x.bed)}</small></span>${ic('chevron-right')}</button>`).join('') || '<p class="muted" style="text-align:center;padding:30px">Không có hồ sơ.</p>'}</div>
          ${detail}</div>`);
    },
    mount: (root) => {
      const st = App.st.apps;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; st.sel = null; App.refresh(); });
      root.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { st.sel = b.dataset.sel; App.refresh(); });
      const q = root.querySelector('#ap-q'); q.onchange = () => { st.q = q.value.trim(); App.refresh(); };
      root.querySelector('#ap-khu').onchange = (e) => { st.khu = e.target.value; App.refresh(); };
      root.querySelector('#ap-type').onchange = (e) => { st.type = e.target.value; App.refresh(); };
      const a = K.db.applications.find((x) => x.id === st.sel); if (!a) return;
      const s = K.student(a.student);
      const note = () => (root.querySelector('#ap-note') || {}).value || '';
      root.querySelectorAll('[data-file]').forEach((b) => b.onclick = () => { const d = a.docs[+b.dataset.file]; App.modal({ title: d.name, body: `<div style="border:1px solid var(--line);border-radius:12px;padding:24px;text-align:center;background:#f7faff"><span style="color:var(--red)">${ic('file-text', 'ic-lg')}</span><p style="margin-top:10px"><b>${d.name}</b> – ${esc(s.name)} (${s.id})</p><p class="muted small" style="margin-top:6px">Tệp đã được sinh viên nộp lúc ${a.date}.</p>${d.name.includes('Ảnh') ? av(s.avatar, 120, '') : ''}</div>`, foot: '<button class="btn btn-red" data-x>Đóng</button>' }); });
      const ok = root.querySelector('#ap-ok');
      if (ok) ok.onclick = () => {
        if (a.kind === 'extend') return App.confirm('Duyệt gia hạn', 'Duyệt yêu cầu gia hạn lưu trú của <b>' + esc(s.name) + '</b> (' + esc(a.term) + ')?', 'Duyệt', () => { a.status = 'da-duyet'; a.note = note(); a.history.push({ t: 'Đã duyệt', d: K.now(), s: 'Gia hạn lưu trú được phê duyệt.' }); if (K.db.requests.extend && K.db.requests.extend.student === s.id) K.db.requests.extend.status = 'da-duyet'; const c = K.db.contracts.find((x) => x.student === s.id && x.status === 'hieu-luc'); if (c) c.history.unshift({ d: K.today(), t: 'Gia hạn hợp đồng' }); log('Duyệt hồ sơ', 'Duyệt gia hạn lưu trú cho sinh viên ' + s.name + ' (' + s.id + ')', 'ok'); K.save(); App.toast('Đã duyệt gia hạn cho ' + s.name); App.refresh(); });
        if (a.kind === 'checkout') return App.confirm('Duyệt trả phòng', 'Xác nhận sinh viên <b>' + esc(s.name) + '</b> trả phòng ' + a.room + '?', 'Duyệt', () => { a.status = 'da-duyet'; a.history.push({ t: 'Đã duyệt', d: K.now(), s: 'Đã hoàn tất bàn giao phòng.' }); App.checkoutStudent(s); App.refresh(); });
        const approve = (code, bed) => {
          if (!App.assignBed(s, code, bed, a.term, undefined, a.moveIn)) return false;
          if (a.status !== 'da-duyet') {
            a.status = 'da-duyet';
            a.history.push({ t: 'Đã duyệt', d: K.now(), s: 'Đã phân giường ' + b2(bed) + ' phòng ' + code + '.' });
          }
          Object.assign(a, { room: code, bed, note: note() });
          K.save();
          return true;
        };
        const bm = K.bedMap(a.room); const bed = bm[a.bed - 1] && bm[a.bed - 1].free ? a.bed : (bm.find((b) => b.free) || {}).bed;
        if (!bed) return App.pickRoom({ title: 'Phòng ' + a.room + ' đã hết giường – chọn phòng khác cho ' + s.name, khu: K.fl(a.room), exclude: a.room }, (code, b) => {
          if (!approve(code, b)) return;
          App.toast('Đã duyệt hồ sơ ' + a.id + ' và phân vào giường ' + b2(b) + ' phòng ' + code);
          App.refresh();
        });
        App.confirm('Duyệt hồ sơ', 'Duyệt hồ sơ <b>' + a.id + '</b> và phân <b>' + esc(s.name) + '</b> vào giường ' + b2(bed) + ' phòng ' + a.room + '.', 'Duyệt hồ sơ', () => {
          if (!approve(a.room, bed)) return;
          if (a.kind === 'transfer' && K.db.requests.transfer && K.db.requests.transfer.student === s.id) K.db.requests.transfer.status = 'da-duyet';
          App.toast('Đã duyệt hồ sơ ' + a.id); App.refresh();
        });
      };
      const more = root.querySelector('#ap-more');
      if (more) more.onclick = () => App.modal({ title: 'Yêu cầu bổ sung hồ sơ', body: `<p class="muted" style="margin-bottom:10px">Chọn giấy tờ cần bổ sung:</p>${a.docs.map((d, i) => `<label class="check" style="display:flex;margin-bottom:10px"><input type="checkbox" value="${i}" class="m-doc">${d.name}</label>`).join('')}<div class="field" style="margin-top:8px"><label for="m-note">Lời nhắn cho sinh viên</label><textarea id="m-note" class="textarea">${esc(note())}</textarea></div>`, foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Gửi yêu cầu</button>`,
        onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => { const picked = [...el.querySelectorAll('.m-doc:checked')].map((c) => +c.value); if (!picked.length) return App.toast('Chọn ít nhất một giấy tờ', 'err'); picked.forEach((i) => a.docs[i].ok = false); a.status = 'can-bo-sung'; a.note = el.querySelector('#m-note').value; a.history.push({ t: 'Yêu cầu bổ sung', d: K.now(), s: 'Cần bổ sung: ' + picked.map((i) => a.docs[i].name).join(', ') + '.' }); log('Yêu cầu bổ sung', 'Yêu cầu sinh viên ' + s.name + ' bổ sung hồ sơ ' + a.id, 'doc'); K.save(); close(); App.toast('Đã gửi yêu cầu bổ sung tới ' + s.name); App.refresh(); } });
      const no = root.querySelector('#ap-no');
      if (no) no.onclick = () => App.modal({ title: 'Từ chối hồ sơ ' + a.id, body: `<div class="field"><label for="r-why">Lý do từ chối</label><textarea id="r-why" class="textarea" placeholder="Ví dụ: Không đủ điều kiện ưu tiên lưu trú...">${esc(note())}</textarea></div>`, foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-outline-red" data-ok>Từ chối hồ sơ</button>`,
        onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => { const why = el.querySelector('#r-why').value.trim(); if (!why) return App.toast('Vui lòng nhập lý do', 'err'); a.status = 'tu-choi'; a.note = why; a.history.push({ t: 'Từ chối', d: K.now(), s: why }); log('Từ chối hồ sơ', 'Từ chối hồ sơ ' + a.id + ' của sinh viên ' + s.name, 'doc'); K.save(); close(); App.toast('Đã từ chối hồ sơ ' + a.id); App.refresh(); } });
    },
  };

  // ============ 26. Điện nước & hóa đơn ============
  P['ql-dien-nuoc'] = {
    role: 'admin', title: 'Điện nước & lập hóa đơn',
    render: () => {
      const st = App.state('util', { tab: 'meter', month: '10/2026', khu: '3', floor: '3', sel: 'A302' });
      const rooms = K.db.rooms.filter((r) => r.khu === st.khu);
      if (!rooms.find((r) => r.code === st.sel)) st.sel = rooms[0] && rooms[0].code;
      const M = (K.db.meters[st.month] = K.db.meters[st.month] || {});
      const pr = K.db.prices;
      const cur = K.room(st.sel); const m = M[st.sel] || {};
      const eu = m.en != null && m.eo != null ? Math.max(0, m.en - m.eo) : 0, wu = m.wn != null && m.wo != null ? Math.max(0, m.wn - m.wo) : 0;
      const people = m.people || K.occCount(st.sel) || 1;
      const eT = eu * pr.e, wT = wu * pr.w, tot = eT + wT, per = Math.round(tot / people);
      const occ = K.occupants(st.sel).sort((x, y) => x.id.localeCompare(y.id));
      const months = ['10/2026', '09/2026', '08/2026'];
      let main;
      if (st.tab === 'meter') main = `<div class="card pad" style="padding:16px 14px">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span style="color:var(--ink)">Tháng</span><div class="iwrap" style="width:168px">${ic('calendar-days')}${sel('u-month', months, st.month, '', 'style="height:46px"')}</div><span style="color:var(--ink);margin-left:10px">Tầng</span><div class="iwrap" style="width:170px">${ic('building')}${sel('u-khu', App.khuOpts(), st.khu, '', 'style="height:46px"')}</div>
            <span style="margin-left:auto" class="row"><label class="btn btn-outline" style="position:relative;color:var(--navy);font-weight:500">${ic('upload')}Nhập từ file<input type="file" id="u-file" accept=".csv,.txt" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><button class="btn btn-red" id="u-save">${ic('save')}Lưu chỉ số</button></span></div>
          <div class="tbl-wrap" style="margin-top:16px;max-height:268px;overflow:auto"><table class="tbl" style="font-size:14.5px"><thead><tr style="position:sticky;top:0;z-index:1"><th class="c">Phòng</th><th class="c">Điện cũ<br><small class="muted">(kWh)</small></th><th class="c">Điện mới<br><small class="muted">(kWh)</small></th><th class="c">Nước cũ<br><small class="muted">(m³)</small></th><th class="c">Nước mới<br><small class="muted">(m³)</small></th><th class="c">Số người<br><small class="muted">(hiện tại)</small></th></tr></thead><tbody>
            ${rooms.map((r) => { const x = M[r.code] || {}; const on = r.code === st.sel; return `<tr data-room="${r.code}" style="cursor:pointer;${on ? 'outline:2px solid #6b9be8;outline-offset:-2px;background:#f4f8fe' : ''}"><td class="c"><b style="color:var(--navy)">${r.code}</b></td>${['eo', 'en', 'wo', 'wn'].map((k) => `<td><input class="input mtr" data-k="${k}" data-r="${r.code}" type="number" min="0" value="${x[k] != null ? x[k] : ''}" style="height:40px;text-align:center;font-size:16px"></td>`).join('')}<td><input class="input mtr" data-k="people" data-r="${r.code}" type="number" min="0" max="${r.beds}" value="${x.people != null ? x.people : K.occCount(r.code)}" style="height:40px;text-align:center;font-size:16px"></td></tr>`; }).join('')}</tbody></table></div>
          <div class="row" style="justify-content:space-between;margin-top:12px;flex-wrap:wrap"><small class="muted">${rooms.filter((r) => (M[r.code] || {}).en != null).length}/${rooms.length} phòng đã có chỉ số tháng ${st.month} · Đơn giá ${money(pr.e)}/kWh, ${money(pr.w)}/m³</small><button class="link" id="u-inv-all">${ic('files')}Lập hóa đơn cho cả tầng ${ic('arrow-right')}</button></div></div>
        <div class="card pad" style="padding:14px 14px"><div class="card-h" style="margin-bottom:10px"><h3 class="sec-t" style="font-size:18px">${ic('users')}Danh sách sinh viên phòng ${st.sel} (${K.occCount(st.sel)}/${cur.beds})</h3><span class="row small muted">Tầng ${cur.floor} <span style="color:#c9d3e3">|</span> ${cur.beds} giường <span style="color:#c9d3e3">|</span> ${K.freeBeds(st.sel) ? badge('Còn ' + K.freeBeds(st.sel) + ' chỗ', 'green', { sm: true }) : badge('Đã đủ chỗ', 'green', { sm: true })}</span></div>
          <div class="tbl-wrap"><table class="tbl compact" style="font-size:14px"><thead><tr><th class="c">STT</th><th>Họ và tên</th><th>Mã sinh viên</th><th class="c">Giường</th><th>Trạng thái</th></tr></thead><tbody>${occ.map((s, i) => `<tr class="${i === 0 ? 'sel' : ''}"><td class="c">${i + 1}</td><td>${i === 0 ? `<b>${esc(s.name)}</b>` : esc(s.name)}</td><td>${s.id}</td><td class="c">${b2(s.bed)}</td><td><span class="row" style="gap:8px;color:var(--green)"><i style="width:10px;height:10px;border-radius:50%;background:#22b24c"></i>Đang ở</span></td></tr>`).join('') || `<tr><td colspan="5" class="muted" style="text-align:center">Phòng có ${K.occCount(st.sel)} sinh viên (chưa có tài khoản trên hệ thống).</td></tr>`}</tbody></table></div></div>`;
      else if (st.tab === 'price') main = `<div class="card pad" style="padding:22px 24px"><h2 style="font-size:22px">Đơn giá dịch vụ</h2><p class="muted" style="margin-top:4px">Áp dụng cho kỳ tính tiền tiếp theo.</p>
          <div class="grid g2" style="gap:18px;margin-top:18px;max-width:640px"><div class="field"><label for="p-e">Giá điện (đ / kWh)</label><input id="p-e" type="number" class="input" value="${pr.e}" step="100"></div><div class="field"><label for="p-w">Giá nước (đ / m³)</label><input id="p-w" type="number" class="input" value="${pr.w}" step="500"></div></div>
          <h3 style="font-size:18px;margin-top:24px">Giá phòng theo loại</h3><div class="tbl-wrap" style="margin-top:10px;max-width:640px"><table class="tbl"><thead><tr><th>Loại phòng</th><th>Số phòng</th><th>Giá / tháng (đ)</th></tr></thead><tbody>${[2, 4, 6, 8].map((b) => { const rs = K.db.rooms.filter((r) => r.beds === b); return rs.length ? `<tr><td>Phòng ${b} người</td><td>${rs.length}</td><td><input class="input rp" data-b="${b}" type="number" step="10000" value="${rs[0].price}" style="height:40px;max-width:200px"></td></tr>` : ''; }).join('')}</tbody></table></div>
          <button class="btn btn-red" id="p-save" style="margin-top:20px">${ic('save')}Lưu đơn giá</button></div>`;
      else { const inv = K.db.invoices.filter((i) => i.period === st.month); main = `<div class="card pad" style="padding:18px 18px"><div class="card-h"><h2 style="font-size:22px">Hóa đơn tháng ${st.month}</h2><div style="width:160px">${sel('u-month', months, st.month)}</div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mã hóa đơn</th><th>Sinh viên</th><th>Phòng</th><th>Tiền phòng</th><th>Điện</th><th>Nước</th><th>Tổng</th><th>Trạng thái</th></tr></thead><tbody>${inv.map((i) => `<tr><td>${i.id}</td><td>${esc(SNAME(i.student))}</td><td>${i.room}</td><td>${money(i.items[0].amount)}</td><td>${money(i.items[1].amount)}</td><td>${money(i.items[2].amount)}</td><td><b>${money(i.total)}</b></td><td>${App.statusBadge(invStatus(i))}</td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:20px">Chưa có hóa đơn cho tháng này.</td></tr>'}</tbody></table></div></div>`; }
      return shell({ active: 'ql-doi-soat', search: 'Tìm phòng, sinh viên, hóa đơn...', sbw: 232, icons: { 'ql-doi-soat': 'coins', 'ql-khu-nha': 'building-2', 'ql-thong-bao': 'megaphone', 'ql-hop-dong': 'file-pen-line' } }, `
        <div class="phead" style="min-height:220px;margin-bottom:-8px"><img class="art" src="${K.A('banner_utility')}" alt="" style="max-width:650px;right:-10px;top:10px;height:212px;border-radius:12px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%);mask-image:linear-gradient(90deg,transparent,#000 12%)">${App.crumb([['Trang chủ', 'ql-tong-quan'], ['Tài chính', 'ql-doi-soat'], 'Điện nước &amp; lập hóa đơn'])}<h1 style="font-size:50px;margin-top:8px">Điện nước &amp; lập hóa đơn</h1><p class="desc" style="font-size:17.5px">Ghi chỉ số điện nước theo phòng và tạo hóa đơn tiền phòng, điện, nước cho sinh viên.</p>
          <div class="seg" style="margin-top:14px;align-self:flex-start;background:#f1f6fd;border:0">${[['meter', 'Chỉ số điện nước', 'droplet'], ['price', 'Đơn giá', 'coins'], ['inv', 'Hóa đơn', 'file-text']].map(([k, t, i]) => `<button class="pill ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="height:46px;font-size:17px;${st.tab === k ? '' : 'background:transparent'}">${ic(i)}${t}</button>`).join('')}<button class="pill" data-go="ql-doi-soat" style="height:46px;font-size:17px;background:transparent">${ic('wallet')}Thu phí &amp; đối soát</button></div></div>
        <div class="grid resp-1" style="grid-template-columns:1fr 424px;gap:14px;align-items:start"><div style="display:flex;flex-direction:column;gap:12px;min-width:0">${main}</div>
          <div class="card pad" style="padding:16px 16px"><h2 class="card-t" style="font-size:21px;margin-bottom:12px">${ic('building-2')}Dự tính phòng ${st.sel}</h2>
            <div style="background:#f3f7fd;border-radius:12px;padding:14px 16px"><div style="display:grid;grid-template-columns:32px 1fr auto;gap:12px;align-items:center"><span style="color:var(--red)">${ic('zap', 'ic-lg')}</span><div><b style="color:var(--navy)">Điện:</b><div style="font-size:14px">${eu} kWh × ${money(pr.e)}</div></div><b style="color:var(--navy);font-size:17px">= ${money(eT)}</b></div>
              <div style="display:grid;grid-template-columns:32px 1fr auto;gap:12px;align-items:center;margin-top:14px"><span style="color:var(--blue)">${ic('droplet', 'ic-lg')}</span><div><b style="color:var(--navy)">Nước:</b><div style="font-size:14px">${wu} m³ × ${money(pr.w)}</div></div><b style="color:var(--navy);font-size:17px">= ${money(wT)}</b></div>
              <div style="display:flex;justify-content:space-between;border-top:1px solid #dae4f2;margin-top:14px;padding-top:12px;font-size:16px"><b style="color:var(--navy)">Tổng điện nước:</b><b style="color:var(--navy)">${money(tot)}</b></div><div style="display:flex;justify-content:space-between;border-top:1px solid #dae4f2;margin-top:10px;padding-top:10px;font-size:16px"><span style="color:var(--navy);font-weight:500">Phân bổ ${people} người:</span><b style="color:var(--navy)">${money(per)} / người</b></div></div>
            <div style="background:#fdeef0;border-radius:12px;padding:14px 16px;margin-top:8px"><div style="display:grid;grid-template-columns:32px 1fr auto;gap:12px;align-items:center"><span style="color:var(--red)">${ic('house', 'ic-lg')}</span><b style="color:var(--navy);font-size:17px">Tiền phòng:</b><b style="color:var(--navy);font-size:17px">${money(cur.price)} / người</b></div><div style="display:grid;grid-template-columns:32px 1fr auto;gap:12px;align-items:center;margin-top:14px"><span style="color:var(--navy)">${ic('receipt-text', 'ic-lg')}</span><b style="color:var(--navy);font-size:17px;white-space:nowrap">Tổng dự tính:</b><b style="color:var(--red);font-size:25px;white-space:nowrap">${money(cur.price + per)} <small style="font-size:16px">/ người</small></b></div></div>
            <div style="background:#f3f7fd;border-radius:12px;padding:12px 16px;margin-top:10px;font-size:13px;color:var(--text)"><b class="row" style="color:var(--blue-700);gap:8px;font-size:14px"><span style="color:#f2a10a">${ic('lightbulb')}</span>Lưu ý</b><ul style="margin:6px 0 0;padding-left:18px;line-height:1.6"><li>Chỉ số điện nước được tính theo chênh lệch giữa chỉ số mới và chỉ số cũ của tháng.</li><li>Chi phí điện nước được phân bổ đều cho các sinh viên trong phòng.</li><li>Sau khi lưu chỉ số, bạn có thể tạo hóa đơn để gửi cho sinh viên.</li></ul></div>
            <div class="grid" style="grid-template-columns:1fr 1.5fr;gap:8px;margin-top:12px"><button class="btn btn-outline btn-lg" id="u-save2" style="font-size:15px">${ic('save')}Lưu chỉ số</button><button class="btn btn-red btn-lg" id="u-inv" style="font-size:15px">${ic('file-text')}Tạo hóa đơn tháng ${st.month.slice(0, 2)}</button></div></div></div>`);
    },
    mount: (root) => {
      const st = App.st.util;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; App.refresh(); });
      const mo = root.querySelector('#u-month'); if (mo) mo.onchange = () => { st.month = mo.value; App.refresh(); };
      const kh = root.querySelector('#u-khu'); if (kh) kh.onchange = () => { st.khu = st.floor = kh.value; st.sel = null; App.refresh(); };
      const M = K.db.meters[st.month];
      const collect = () => root.querySelectorAll('.mtr').forEach((i) => { const r = i.dataset.r, k = i.dataset.k; M[r] = M[r] || {}; M[r][k] = i.value === '' ? null : +i.value; });
      root.querySelectorAll('[data-room]').forEach((tr) => tr.addEventListener('click', (e) => { if (st.sel === tr.dataset.room) return; collect(); st.sel = tr.dataset.room; App.refresh(); }));
      root.querySelectorAll('.mtr').forEach((i) => i.addEventListener('change', () => { collect(); if (i.dataset.r === st.sel) { const y = window.scrollY; App.refresh(); window.scrollTo(0, y); } }));
      const validate = () => { const bad = Object.entries(M).filter(([r, x]) => (x.en != null && x.eo != null && x.en < x.eo) || (x.wn != null && x.wo != null && x.wn < x.wo)); if (bad.length) { App.toast('Chỉ số mới nhỏ hơn chỉ số cũ ở phòng ' + bad.map((b) => b[0]).join(', '), 'err'); return false; } return true; };
      const save = () => { collect(); if (!validate()) return; log('Ghi chỉ số', 'Cập nhật chỉ số điện nước tháng ' + st.month + ' tầng ' + st.khu, 'doc'); K.save(); App.toast('Đã lưu chỉ số điện nước tháng ' + st.month); App.refresh(); };
      ['#u-save', '#u-save2'].forEach((id) => { const b = root.querySelector(id); if (b) b.onclick = save; });
      const fi = root.querySelector('#u-file'); if (fi) fi.onchange = () => { const f = fi.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { let n = 0; String(rd.result).split(/\r?\n/).forEach((l) => { const [r, eo, en, wo, wn] = l.split(/[,;\t]/).map((x) => (x || '').trim()); if (K.room((r || '').toUpperCase()) && !isNaN(+en)) { M[r.toUpperCase()] = Object.assign(M[r.toUpperCase()] || {}, { eo: +eo, en: +en, wo: +wo, wn: +wn }); n++; } }); K.save(); App.toast(n ? 'Đã nhập chỉ số cho ' + n + ' phòng' : 'Không đọc được dòng hợp lệ. Định dạng: phòng, điện cũ, điện mới, nước cũ, nước mới', n ? 'ok' : 'err'); App.refresh(); }; rd.readAsText(f); };
      const ps = root.querySelector('#p-save'); if (ps) ps.onclick = () => { const e = +root.querySelector('#p-e').value, w = +root.querySelector('#p-w').value; if (!(e > 0 && w > 0)) return App.toast('Đơn giá phải lớn hơn 0', 'err'); K.db.prices = { e, w }; root.querySelectorAll('.rp').forEach((i) => K.db.rooms.filter((r) => r.beds === +i.dataset.b).forEach((r) => r.price = +i.value)); log('Cập nhật đơn giá', 'Cập nhật đơn giá điện ' + money(e) + '/kWh, nước ' + money(w) + '/m³', 'doc'); K.save(); App.toast('Đã lưu đơn giá'); App.refresh(); };
      const makeFor = (code) => {
        const r = K.room(code); const x = M[code] || {};
        if (x.en == null || x.eo == null || x.wn == null || x.wo == null) return { err: 'thiếu chỉ số' };
        const people = x.people || K.occCount(code) || 1;
        const e = Math.round((x.en - x.eo) * K.db.prices.e / people), w = Math.round((x.wn - x.wo) * K.db.prices.w / people);
        const occ = K.occupants(code); if (!occ.length) return { err: 'chưa có sinh viên có tài khoản' };
        let created = 0, updated = 0;
        occ.forEach((s) => {
          const inv = K.db.invoices.find((i) => i.student === s.id && i.period === st.month && !i.kind);
          const items = [{ name: 'Tiền phòng (tháng ' + st.month + ')', amount: r.price }, { name: 'Tiền điện (' + (x.en - x.eo) + ' kWh / ' + people + ' người)', amount: e }, { name: 'Tiền nước (' + (x.wn - x.wo) + ' m³ / ' + people + ' người)', amount: w }];
          if (inv) { if (inv.status === 'chua-tt' && !inv.recv) { inv.items = items; inv.total = r.price + e + w; updated++; } }
          else { const n = K.db.invoices.filter((i) => i.period === st.month).length + 1; K.db.invoices.unshift({ id: 'HĐ' + st.month.replace('/', '').slice(0, 2) + st.month.slice(-2) + '-' + String(n).padStart(3, '0'), student: s.id, period: st.month, room: r.code, khu: r.khu, items, total: r.price + e + w, status: 'chua-tt', due: '25/' + st.month }); created++; }
        });
        return { created, updated, per: r.price + e + w };
      };
      const iv = root.querySelector('#u-inv'); if (iv) iv.onclick = () => {
        collect(); if (!validate()) return;
        const res = makeFor(st.sel);
        if (res.err) return App.toast('Phòng ' + st.sel + ': ' + res.err + '. Hãy nhập đủ chỉ số điện, nước trước khi tạo hóa đơn.', 'err');
        log('Lập hóa đơn', 'Tạo hóa đơn tháng ' + st.month + ' phòng ' + st.sel, 'doc'); K.save();
        App.toast(res.created || res.updated ? 'Phòng ' + st.sel + ': tạo mới ' + res.created + ', cập nhật ' + res.updated + ' hóa đơn (' + money(res.per) + '/người)' : 'Các hóa đơn tháng ' + st.month + ' của phòng ' + st.sel + ' đã thanh toán hoặc đang đối soát, không thay đổi.');
        App.refresh();
      };
      const ia = root.querySelector('#u-inv-all'); if (ia) ia.onclick = () => {
        collect(); if (!validate()) return;
        const rooms = K.db.rooms.filter((r) => r.khu === st.khu);
        let c = 0, u = 0; const skipped = [];
        rooms.forEach((r) => { const res = makeFor(r.code); if (res.err) skipped.push(r.code); else { c += res.created; u += res.updated; } });
        if (!c && !u) return App.toast('Chưa có phòng nào đủ chỉ số và sinh viên để lập hóa đơn ở tầng ' + st.khu + '.', 'err');
        log('Lập hóa đơn', 'Lập hóa đơn hàng loạt tháng ' + st.month + ' tầng ' + st.khu, 'doc'); K.save();
        App.toast('Đã tạo ' + c + ' và cập nhật ' + u + ' hóa đơn tháng ' + st.month + (skipped.length ? '. Bỏ qua ' + skipped.length + ' phòng thiếu chỉ số hoặc chưa có sinh viên.' : '.'));
        App.refresh();
      };
    },
  };

  // ============ 27. Hợp đồng ============
  P['ql-hop-dong'] = {
    role: 'admin', title: 'Hợp đồng & bàn giao',
    render: () => {
      const st = App.state('contracts', { tab: 'active', q: '', term: '', sel: 'HD1026-001' });
      const C = K.db.contracts;
      const tabs = { active: (c) => c.status === 'hieu-luc' || c.status === 'cho-ban-giao', 'gia-han': (c) => c.status === 'gia-han', 'cho-ban-giao': (c) => c.status === 'cho-ban-giao', 'ket-thuc': (c) => c.status === 'ket-thuc' };
      let list = C.filter(tabs[st.tab]);
      if (st.q) { const q = st.q.toLowerCase(); list = list.filter((c) => (c.id + ' ' + SNAME(c.student, c) + ' ' + c.student + ' ' + c.room).toLowerCase().includes(q)); }
      if (st.term) list = list.filter((c) => c.term.startsWith(st.term));
      const pages = Math.max(1, Math.ceil(list.length / 10));
      st.pg = Math.min(st.pg || 1, pages);
      const current = list.slice((st.pg - 1) * 10, st.pg * 10);
      const c = current.find((x) => x.id === st.sel) || current[0];
      st.sel = c?.id || null;
      const s = c && K.student(c.student);
      const detail = c ? `<div class="card pad" style="padding:18px 20px">
          <div style="display:grid;grid-template-columns:130px 1fr;gap:16px;align-items:center">${im('ic_contract', 'blend', '')}<div><h2 style="font-size:24px">Thỏa thuận lưu trú</h2><div class="row" style="margin-top:6px;color:var(--ink);flex-wrap:wrap">Mã hợp đồng: <b style="font-weight:500">${c.id}</b> ${App.statusBadge(c.status)}</div></div></div>
          <div style="display:grid;grid-template-columns:1fr 182px;gap:10px;margin-top:10px"><div><h3 class="sec-t" style="font-size:15px">${ic('user-round')}Thông tin sinh viên</h3><dl class="kv" style="grid-template-columns:140px 1fr;gap:5px 0;font-size:13.5px;margin-top:8px"><dt>Họ và tên:</dt><dd>${esc(SNAME(c.student, c))}</dd><dt>Mã sinh viên:</dt><dd>${c.student}</dd><dt>Email:</dt><dd>${esc(s ? s.email : c.student.toLowerCase() + '@example.com')}</dd><dt>Số điện thoại:</dt><dd>${App.phoneText(s?.phone)}</dd></dl></div>${s && s.photo ? im(s.photo === 'photo_tuananh' ? 'student_art' : s.photo, '', '') : `<div style="background:#eef4fc;border-radius:12px;display:grid;place-items:center">${av(SAV(c.student, c), 120)}</div>`}</div>
          <h3 class="sec-t" style="font-size:15px;margin-top:10px">${ic('house')}Thông tin lưu trú</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;font-size:13.5px;margin-top:8px"><span class="muted">Phòng:</span><span>${c.room} (Tầng ${c.khu})</span><span class="muted">Giường:</span><span>${c.bed}</span><span class="muted">Số người trong phòng:</span><span>${K.room(c.room) ? K.occCount(c.room) : '—'}</span><span class="muted">Kỳ lưu trú:</span><span>${c.term}</span><span class="muted">Phí phòng tham chiếu:</span><span>${money(c.fee)} / tháng</span></div>
          <hr class="hr" style="margin:12px 0"><h3 class="sec-t" style="font-size:15px">${ic('file-text')}Tệp thỏa thuận (1)</h3>
          <div class="row" style="border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin-top:8px"><span class="badge" style="background:var(--red);color:#fff;border-radius:6px;padding:6px 8px;font-size:11px">PDF</span><div style="flex:1;min-width:0"><div style="font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c.file}</div><small class="muted">Cập nhật: ${c.updated} · 1.2 MB</small></div><button class="xbtn" id="ct-dl" style="border:1px solid var(--line)" aria-label="Tải tệp">${ic('download')}</button></div>
          <hr class="hr" style="margin:12px 0"><button class="row" id="ct-hist" style="width:100%;justify-content:space-between;background:none;border:0;padding:0;cursor:pointer"><h3 class="sec-t" style="font-size:15px">${ic('clock')}Lịch sử thay đổi (${c.history.length})</h3>${ic('chevron-right')}</button>
          <div style="margin-top:6px;font-size:12.5px">${c.history.slice(0, 2).map((h) => `<div style="display:grid;grid-template-columns:16px 90px 1fr auto;gap:8px;padding:3px 0;align-items:center"><i style="width:8px;height:8px;border-radius:50%;background:#8a96ab"></i><span>${h.d}</span><span>${h.t}</span><span class="muted">Bởi Quản trị viên</span></div>`).join('')}</div>
          <hr class="hr" style="margin:12px 0"><button class="row" id="ct-ho" style="width:100%;justify-content:space-between;background:none;border:0;padding:0;cursor:pointer"><span class="row"><h3 class="sec-t" style="font-size:15px">${ic('package')}Bàn giao tài sản</h3>${c.handover.done ? badge('Đã bàn giao', 'green', { dot: true, sm: true }) : badge('Chưa bàn giao', 'orange', { dot: true, sm: true })}</span>${ic('chevron-right')}</button><small class="muted" style="display:block;margin:4px 0 0 30px">${c.handover.done ? 'Ngày bàn giao: ' + c.handover.date : 'Chưa lập biên bản bàn giao'}</small>
          <div class="grid g3" style="gap:8px;margin-top:14px"><button class="btn btn-outline-red" id="ct-view" style="padding:0 10px;color:var(--navy)">${ic('file-text')}Xem văn bản</button><button class="btn btn-red" id="ct-ext" style="padding:0 10px">${ic('refresh-cw')}Tạo gia hạn</button><button class="btn btn-outline-red" id="ct-hand" style="padding:0 10px;color:var(--navy)">${ic('folder-open')}Lập biên bản bàn giao</button></div></div>` : '<div class="card pad">Không có hợp đồng.</div>';
      return shell({ active: 'ql-hop-dong', search: 'Tìm sinh viên, phòng, hợp đồng...', sbw: 224, icons: { 'ql-ho-so': 'square-user', 'ql-hop-dong': 'file-text', 'ql-doi-soat': 'database', 'ql-thong-bao': 'megaphone' } }, `
        <div class="phead" style="min-height:150px;margin-bottom:-14px"><img class="art" src="${K.A('banner_contract')}" alt="" style="max-width:680px;right:-30px;top:-10px;height:156px"><h1 style="font-size:46px">Hợp đồng &amp; bàn giao</h1><p class="desc" style="font-size:19px">Quản lý thỏa thuận lưu trú, gia hạn và bàn giao phòng ở cho sinh viên.</p></div>
        <div class="grid resp-1" style="grid-template-columns:1fr 540px;gap:14px;align-items:start">
          <div style="display:flex;flex-direction:column;gap:10px;min-width:0"><div class="card" style="display:flex;padding:6px 12px;gap:4px;flex-wrap:wrap">${[['active', 'Đang hiệu lực'], ['gia-han', 'Gia hạn'], ['cho-ban-giao', 'Chờ bàn giao'], ['ket-thuc', 'Đã kết thúc']].map(([k, t], i) => `<button class="pill ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="border:0;flex:1;justify-content:center;font-size:15.5px;padding:0 10px;white-space:nowrap;${st.tab === k ? '' : 'background:transparent'}">${t} (${C.filter(tabs[k]).length})</button>${i < 3 ? '<i style="width:1px;background:var(--line);margin:8px 0"></i>' : ''}`).join('')}</div>
            <div class="card pad" style="padding:16px 14px;min-height:680px"><div style="display:grid;grid-template-columns:1fr 136px auto;gap:12px;align-items:end"><div class="iwrap">${ic('search')}<input id="ct-q" class="input" placeholder="Tìm theo mã, tên sinh viên, phòng..." value="${esc(st.q)}" style="height:46px"></div><div class="field" style="gap:4px"><label style="font-size:13px;font-weight:500">Kỳ lưu trú</label>${sel('ct-term', [['', 'Tất cả'], '2026 – 2027', '2025 – 2026'], st.term, '', 'style="height:46px"')}</div><button class="btn btn-red" id="ct-new" style="height:46px">${ic('plus')}Tạo thỏa thuận</button></div>
              <div style="overflow-x:auto;margin-top:16px"><table class="tbl" style="font-size:13.5px;border-collapse:separate;border-spacing:0 6px;white-space:nowrap"><thead><tr><th style="border-radius:10px 0 0 10px">Mã hợp đồng</th><th>Sinh viên</th><th>Phòng</th><th>Kỳ lưu trú</th><th>Trạng thái</th><th style="border-radius:0 10px 10px 0">Thao tác</th></tr></thead><tbody>${current.map((x) => { const on = x.id === st.sel; const bd = on ? 'border-top:1.5px solid #3b82f6;border-bottom:1.5px solid #3b82f6;background:#eef5ff' : 'border-top:1px solid var(--line-2);border-bottom:1px solid var(--line-2)'; return `<tr data-sel="${x.id}" style="cursor:pointer"><td style="${bd};${on ? 'border-left:1.5px solid #3b82f6;' : ''}border-radius:10px 0 0 10px">${x.id}</td><td style="${bd}"><span class="who">${av(SAV(x.student, x), 54)}<span><b>${esc(SNAME(x.student, x))}</b><small>${x.student}</small></span></span></td><td style="${bd}"><b style="color:var(--navy)">${x.room}</b><div class="small muted">Tầng ${x.khu}</div></td><td style="${bd}">${x.term.slice(0, 11)}</td><td style="${bd}">${App.statusBadge(x.status)}</td><td style="${bd};${on ? 'border-right:1.5px solid #3b82f6;' : ''}border-radius:0 10px 10px 0" class="c"><button class="xbtn" data-menu="${x.id}" aria-label="Thao tác">${ic('ellipsis-vertical')}</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">Không có hợp đồng.</td></tr>'}</tbody></table></div><div class="row" style="justify-content:space-between;margin-top:8px"><small class="muted">${list.length} hợp đồng</small>${list.length > 10 ? `<div class="pager" style="margin:0"><button data-cpg="-1" aria-label="Trang trước" ${st.pg <= 1 ? 'disabled' : ''}>${ic('chevron-left')}</button><button class="on">${st.pg} / ${pages}</button><button data-cpg="1" aria-label="Trang sau" ${st.pg >= pages ? 'disabled' : ''}>${ic('chevron-right')}</button></div>` : ''}</div></div></div>
          ${detail}</div>`);
    },
    mount: (root) => {
      const st = App.st.contracts;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; st.sel = null; st.pg = 1; App.refresh(); });
      root.querySelectorAll('[data-sel]').forEach((tr) => tr.onclick = (e) => { if (e.target.closest('[data-menu]')) return; st.sel = tr.dataset.sel; App.refresh(); });
      const q = root.querySelector('#ct-q'); q.onchange = () => { st.q = q.value.trim(); st.pg = 1; App.refresh(); };
      root.querySelectorAll('[data-cpg]').forEach((b) => b.onclick = () => { st.pg = (st.pg || 1) + +b.dataset.cpg; App.refresh(); });
      root.querySelector('#ct-term').onchange = (e) => { st.term = e.target.value; App.refresh(); };
      const c = K.db.contracts.find((x) => x.id === st.sel);
      root.querySelector('#ct-new').onclick = () => {
        const cand = K.db.students.filter((s) => s.room && !K.db.contracts.some((x) => x.student === s.id && x.status !== 'ket-thuc'));
        App.modal({ title: 'Tạo thỏa thuận lưu trú', body: cand.length ? `<div class="field"><label for="n-s">Sinh viên đang ở chưa có hợp đồng</label>${sel('n-s', cand.map((s) => [s.id, s.name + ' · ' + s.id + ' · ' + s.room]), '')}</div><div class="field" style="margin-top:12px"><label for="n-t">Kỳ lưu trú</label>${sel('n-t', ['2026 – 2027'], '2026 – 2027')}</div>` : '<p class="muted">Tất cả sinh viên đang ở đều đã có hợp đồng. Hãy phân giường cho sinh viên mới để hệ thống tự tạo hợp đồng.</p>',
          foot: cand.length ? `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Tạo thỏa thuận</button>` : '<button class="btn btn-red" data-x>Đóng</button>',
          onMount: (el, close) => { const ok = el.querySelector('[data-ok]'); if (ok) ok.onclick = () => { const s = K.student(el.querySelector('#n-s').value); App.assignBed(s, s.room, s.bed); close(); App.toast('Đã tạo thỏa thuận cho ' + s.name); App.refresh(); }; } });
      };
      if (!c) return;
      root.querySelector('#ct-dl').onclick = () => App.showContract(c.student, c.id);
      root.querySelector('#ct-hist').onclick = () => App.modal({ title: 'Lịch sử thay đổi · ' + c.id, body: `<div class="tl">${c.history.map((h) => `<div class="tl-i"><span class="tl-dot">${ic('check')}</span><div><div class="tl-t">${h.t}</div><div class="tl-s">${h.d} · Bởi Quản trị viên</div></div></div>`).join('')}</div>` });
      const hand = () => App.modal({ title: 'Biên bản bàn giao · ' + c.room, body: `<p class="muted" style="margin-bottom:12px">Kiểm tra tình trạng tài sản khi bàn giao cho ${esc(SNAME(c.student, c))}.</p><table class="tbl compact"><thead><tr><th>Tài sản</th><th>SL</th><th>Tình trạng</th></tr></thead><tbody>${['Giường', 'Tủ đồ', 'Bàn học', 'Chìa khóa phòng'].map((t, i) => `<tr><td>${t}</td><td>1</td><td>${sel('h' + i, ['Tốt', 'Hư hỏng nhẹ', 'Cần thay thế'], 'Tốt')}</td></tr>`).join('')}</tbody></table><div class="field" style="margin-top:12px"><label for="h-date">Ngày bàn giao</label><input id="h-date" type="date" class="input" value="2026-10-15"></div>`,
        foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Xác nhận bàn giao</button>`,
        onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => { const d = el.querySelector('#h-date').value.split('-').reverse().join('/'); c.handover = { done: true, date: d }; if (c.status === 'cho-ban-giao') c.status = 'hieu-luc'; c.history.unshift({ d: K.today(), t: 'Lập biên bản bàn giao' }); log('Bàn giao', 'Lập biên bản bàn giao phòng ' + c.room + ' cho ' + SNAME(c.student, c), 'doc'); K.save(); close(); App.toast('Đã lập biên bản bàn giao'); App.refresh(); } });
      root.querySelector('#ct-ho').onclick = hand; root.querySelector('#ct-hand').onclick = hand;
      root.querySelector('#ct-view').onclick = () => App.showContract(c.student, c.id);
      root.querySelector('#ct-ext').onclick = () => App.confirm('Tạo gia hạn', 'Gia hạn hợp đồng <b>' + c.id + '</b> của ' + esc(SNAME(c.student, c)) + ' sang học kỳ II năm học 2026 – 2027?', 'Tạo gia hạn', () => { c.status = 'gia-han'; c.term = '2026 – 2027 (gia hạn HK II)'; c.history.unshift({ d: K.today(), t: 'Tạo gia hạn hợp đồng' }); log('Gia hạn hợp đồng', 'Gia hạn hợp đồng ' + c.id, 'doc'); K.save(); App.toast('Đã tạo gia hạn cho hợp đồng ' + c.id); App.refresh(); });
      root.querySelectorAll('[data-menu]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); const x = K.db.contracts.find((y) => y.id === b.dataset.menu); App.modal({ title: x.id, body: `<div style="display:flex;flex-direction:column;gap:8px"><button class="btn btn-outline" data-a="sel" style="justify-content:flex-start">${ic('eye')}Xem chi tiết</button>${x.status !== 'ket-thuc' ? `<button class="btn btn-outline-red" data-a="end" style="justify-content:flex-start">${ic('circle-x')}Kết thúc hợp đồng</button>` : ''}</div>`, onMount: (el, close) => el.querySelectorAll('[data-a]').forEach((btn) => btn.onclick = () => { close(); if (btn.dataset.a === 'sel') { st.sel = x.id; App.refresh(); } else App.confirm('Kết thúc hợp đồng', 'Kết thúc hợp đồng ' + x.id + '? Nếu sinh viên đang ở, hệ thống sẽ xác nhận trả phòng.', 'Kết thúc', () => { const s = K.student(x.student); if (s && s.room) App.checkoutStudent(s); else { x.status = 'ket-thuc'; x.history.unshift({ d: K.today(), t: 'Kết thúc hợp đồng' }); K.save(); } App.refresh(); }, true); }) }); });
    },
  };

  // ============ 28. Thu phí & đối soát ============
  P['ql-doi-soat'] = {
    role: 'admin', title: 'Thu phí & đối soát',
    render: () => {
      const st = App.state('fin', FIN_STATE);
      const I = K.db.invoices;
      const wait = I.filter((i) => invStatus(i) === 'cho-doi-soat'), okC = I.filter((i) => i.confirmed && i.status === 'da-tt'), chk = I.filter((i) => i.status === 'can-kiem-tra');
      const B = { wait: 0, ok: 0, check: 0 };
      let list = I.filter((i) => i.period === st.period);
      if (st.khu) list = list.filter((i) => i.khu === st.khu);
      if (st.status) list = list.filter((i) => invStatus(i) === st.status);
      if (st.filter) list = list.filter((i) => invStatus(i) === st.filter || (st.filter === 'da-tt' && i.status === 'da-tt'));
      if (st.q) { const q = st.q.toLowerCase(); list = list.filter((i) => (i.id + ' ' + SNAME(i.student) + ' ' + i.student).toLowerCase().includes(q)); }
      list.sort((a, b) => a.id.localeCompare(b.id));
      const pages = Math.max(1, Math.ceil(list.length / 12));
      if (!st.pg) st.pg = Math.floor(Math.max(0, list.findIndex((i) => i.id === st.sel)) / 12) + 1;
      st.pg = Math.min(st.pg, pages);
      const current = list.slice((st.pg - 1) * 12, st.pg * 12);
      const transactions = st.tab === 'tx' ? I.filter((i) => i.recv || i.txn) : [];
      const visible = st.tab === 'tx' ? transactions : current;
      const inv = visible.find((i) => i.id === st.sel) || visible[0];
      st.sel = inv?.id || null;
      const eligible = new Set(list.map((i) => i.id));
      st.checked = st.checked.filter((id) => eligible.has(id));
      const s = inv && K.student(inv.student);
      const rc = inv && (inv.recv || (inv.txn ? { txn: inv.txn, at: inv.paidAt, amount: inv.total, note: inv.note || 'Thanh toán phí KTX tháng ' + inv.period, file: 'Chung_tu_' + inv.txn + '.pdf', size: '0,7 MB' } : null));
      const stB = (i) => { const x = invStatus(i); return x === 'cho-doi-soat' ? `<span class="badge b-orange" style="border:1px solid #fbd9a5">${ic('clock')}Chờ đối soát</span>` : x === 'da-tt' ? `<span class="badge b-green">${ic('circle-check')}Đã xác nhận</span>` : x === 'can-kiem-tra' ? `<span class="badge b-red">${ic('triangle-alert')}Cần kiểm tra</span>` : `<span class="badge b-red" style="background:#fdecee">${ic('circle-x')}Chưa thanh toán</span>`; };
      let mainHtml;
      if (st.tab === 'recon' || st.tab === 'inv') mainHtml = `<div class="card pad" style="padding:18px 16px"><h2 style="font-size:22px">${st.tab === 'recon' ? 'Danh sách đối soát hóa đơn' : 'Danh sách hóa đơn'}</h2>
          <div class="card" style="box-shadow:none;border:1px solid var(--line);display:grid;grid-template-columns:150px 136px 150px 1fr;gap:12px;padding:10px 12px;margin-top:12px;align-items:end">
            <div class="field" style="gap:4px"><label style="font-size:13.5px;font-weight:500">Kỳ thanh toán</label>${sel('f-period', [...new Set(I.map((i) => i.period))], st.period)}</div><div class="field" style="gap:4px"><label style="font-size:13.5px;font-weight:500">Tầng</label>${sel('f-khu', [['', 'Tất cả tầng'], ...App.khuOpts()], st.khu)}</div><div class="field" style="gap:4px"><label style="font-size:13.5px;font-weight:500">Trạng thái</label>${sel('f-st', [['', 'Tất cả'], ['cho-doi-soat', 'Chờ đối soát'], ['da-tt', 'Đã xác nhận'], ['chua-tt', 'Chưa thanh toán'], ['can-kiem-tra', 'Cần kiểm tra']], st.status)}</div><div class="iwrap">${ic('search')}<input id="f-q" class="input" placeholder="Tìm theo mã hóa đơn, sinh viên..." value="${esc(st.q)}"></div></div>
          <div style="overflow-x:auto;margin-top:12px"><table class="tbl" style="font-size:14px;white-space:nowrap"><thead><tr><th style="width:40px"><label class="check"><input type="checkbox" id="f-all" aria-label="Chọn hóa đơn trên trang này" ${current.length && current.every((i) => st.checked.includes(i.id)) ? 'checked' : ''}></label></th><th>Mã hóa đơn</th><th>Sinh viên</th><th>Phòng</th><th>Kỳ</th><th class="r">Số tiền</th><th>Trạng thái</th><th></th></tr></thead><tbody>${current.map((i) => `<tr data-sel="${i.id}" class="${i.id === st.sel ? 'sel-red' : ''}" style="cursor:pointer"><td><label class="check" data-stop><input type="checkbox" data-chk="${i.id}" ${st.checked.includes(i.id) ? 'checked' : ''}></label></td><td><b style="color:var(--navy)">${i.id}</b></td><td><b style="color:var(--navy);font-weight:500">${esc(SNAME(i.student))}</b><div class="small muted">${i.student}</div></td><td>${i.room}</td><td>${i.period}</td><td class="r"><b style="font-weight:500">${money(i.total)}</b></td><td>${stB(i)}</td><td><button class="xbtn" data-more="${i.id}" data-stop aria-label="Thao tác">${ic('ellipsis-vertical')}</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">Không có hóa đơn phù hợp.</td></tr>'}</tbody></table></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><small class="muted">Hiển thị ${list.length ? (st.pg - 1) * 12 + 1 : 0} - ${Math.min(st.pg * 12, list.length)} của ${list.length} hóa đơn${st.checked.length > 1 ? ` · <button class="link small" id="f-bulk">Xác nhận ${st.checked.length} hóa đơn đã chọn</button>` : ''}</small><div class="pager" style="margin:0"><button data-fpg="-1" aria-label="Trang trước" ${st.pg <= 1 ? 'disabled' : ''}>${ic('chevron-left')}</button><button class="on">${st.pg} / ${pages}</button><button data-fpg="1" aria-label="Trang sau" ${st.pg >= pages ? 'disabled' : ''}>${ic('chevron-right')}</button></div></div></div>`;
      else { const tx = transactions.map((i) => ({ i, t: i.recv || { txn: i.txn, at: i.paidAt, amount: i.total, note: i.note || '' } })); mainHtml = `<div class="card pad" style="padding:18px 16px"><h2 style="font-size:22px">Giao dịch ngân hàng / ví</h2><div class="tbl-wrap" style="margin-top:12px"><table class="tbl hover"><thead><tr><th>Mã giao dịch</th><th>Thời gian</th><th>Nội dung</th><th class="r">Số tiền</th><th>Hóa đơn</th><th>Trạng thái</th></tr></thead><tbody>${tx.map(({ i, t }) => `<tr data-sel="${i.id}"><td><b>${t.txn}</b></td><td>${t.at}</td><td>${esc(t.note)}</td><td class="r">${money(t.amount)}</td><td>${i.id}</td><td>${stB(i)}</td></tr>`).join('')}</tbody></table></div></div>`; }
      const det = inv ? `<div class="card pad" style="padding:18px 16px"><div style="display:flex;justify-content:space-between;align-items:flex-start"><h2 style="font-size:24px;margin-top:10px">Chi tiết đối soát</h2>${im('fin_art', 'blend', '')}</div>
          <div class="card" style="box-shadow:none;border:1px solid var(--line);padding:14px 14px;margin-top:-20px">
            <dl class="kv" style="grid-template-columns:138px 1fr;gap:10px 0;font-size:14.5px"><dt>Mã hóa đơn</dt><dd style="font-weight:400">${inv.id}</dd><dt>Sinh viên</dt><dd style="font-weight:400">${esc(SNAME(inv.student))} (${inv.student})</dd><dt>Phòng</dt><dd style="font-weight:400">${inv.room} &nbsp;•&nbsp; Tầng ${inv.khu}</dd><dt>Kỳ thanh toán</dt><dd style="font-weight:400">${inv.period}</dd><dt>Số tiền phải thu</dt><dd><b style="font-size:17px">${money(inv.total)}</b></dd></dl><hr class="hr" style="margin:12px 0">
            ${rc ? `<dl class="kv" style="grid-template-columns:138px 1fr;gap:10px 0;font-size:14.5px"><dt>Số tiền đã ghi nhận</dt><dd><b style="font-size:17px;color:${rc.amount === inv.total ? 'var(--navy)' : 'var(--red)'}">${money(rc.amount)}</b></dd><dt>Mã giao dịch</dt><dd style="font-weight:400">${rc.txn}</dd><dt>Thời gian giao dịch</dt><dd style="font-weight:400">${rc.at}</dd><dt>Nội dung giao dịch</dt><dd style="font-weight:400">${esc(rc.note)}</dd></dl>
            <div style="display:grid;grid-template-columns:138px 1fr;gap:0;margin-top:14px;align-items:start"><span class="muted" style="font-size:14.5px">Chứng từ thanh toán</span><div class="row" style="border:1px solid var(--line);border-radius:10px;padding:10px 14px"><span style="color:var(--red)">${ic('file-text', 'ic-lg')}</span><div style="flex:1"><div style="font-size:13.5px">${rc.file || 'Chung_tu_' + rc.txn + '.pdf'}</div><small class="muted">${rc.size || '0,7 MB'}</small></div><button class="xbtn" id="d-file" aria-label="Xem chứng từ">${ic('download')}</button></div></div>` : `<div style="background:#fdecee;border-radius:10px;padding:14px;color:var(--red)">${ic('circle-x')} Chưa ghi nhận giao dịch thanh toán cho hóa đơn này.</div>`}
            <div class="field" style="margin-top:14px"><label style="font-weight:500;color:var(--text);font-size:14.5px" for="d-note">Ghi chú đối soát</label><div style="position:relative"><textarea id="d-note" class="textarea" data-max="300" placeholder="Nhập ghi chú (nếu có)..." style="min-height:62px">${esc(inv.reconNote || '')}</textarea></div><small class="muted counter" style="position:static;text-align:right">0/300</small></div>
            <div class="grid g2" style="gap:10px;margin-top:12px">${inv.status === 'da-tt' ? `<button class="btn btn-soft btn-lg" disabled style="grid-column:1/-1">${ic('circle-check')}Đã xác nhận thu ${inv.paidAt ? '· ' + inv.paidAt : ''}</button>` : `<button class="btn btn-red btn-lg" id="d-ok" ${rc ? '' : 'disabled'}>${ic('check')}Xác nhận đã thu</button><button class="btn btn-outline-red btn-lg" id="d-flag">${ic('triangle-alert')}Đánh dấu cần kiểm tra</button>`}</div></div></div>` : '';
      return shell({ active: 'ql-doi-soat', search: 'Tìm sinh viên, phòng, hóa đơn, giao dịch...', sbw: 228, icons: { 'ql-khu-nha': 'building', 'ql-ho-so': 'clipboard-list', 'ql-hop-dong': 'file-text', 'ql-doi-soat': 'wallet' } }, `
        <div class="phead" style="min-height:186px;margin-bottom:-10px"><img class="art" src="${K.A('banner_finance')}" alt="" style="max-width:790px;right:-30px;top:-10px;height:196px"><h1 style="font-size:44px">Thu phí &amp; đối soát</h1><p class="desc" style="font-size:18px">Quản lý thu phí ký túc xá và đối soát thanh toán của sinh viên.</p>
          <div class="card" style="display:inline-flex;align-self:flex-start;padding:4px;margin-top:14px;gap:2px">${[['inv', 'Hóa đơn'], ['tx', 'Giao dịch'], ['recon', 'Đối soát']].map(([k, t], i) => `<button class="pill ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="border:0;height:44px;padding:0 26px;font-size:17px;${st.tab === k ? '' : 'background:transparent'}">${t}</button>${i < 2 && st.tab !== k && st.tab !== ['inv', 'tx', 'recon'][i + 1] ? '<i style="width:1px;background:var(--line);margin:10px 0"></i>' : ''}`).join('')}<i style="width:1px;background:var(--line);margin:10px 0"></i><button class="pill" data-go="ql-dien-nuoc" style="border:0;height:44px;padding:0 22px;font-size:17px;background:transparent">Điện nước</button></div></div>
        <div class="grid resp-1" style="grid-template-columns:1fr 478px;gap:14px;align-items:start"><div style="display:flex;flex-direction:column;gap:14px;min-width:0">
          <div class="card grid g3" style="padding:14px;gap:14px">${[['cho-doi-soat', 'Chờ đối soát', B.wait + wait.length, 'fs_wait', 'pink', 'var(--red)'], ['da-tt', 'Đã xác nhận', B.ok + okC.length, 'fs_ok', '', 'var(--navy)'], ['can-kiem-tra', 'Cần kiểm tra', B.check + chk.length, 'fs_warn', '', 'var(--red)']].map(([k, t, n, img, cls, col]) => `<button class="stat ${cls}" data-filter="${k}" style="cursor:pointer;padding:12px 16px;${st.filter === k ? 'outline:2px solid var(--red)' : ''}">${im(img, 'blend', '').replace('<img', '<img style="width:64px;height:64px"')}<div style="text-align:left"><div class="lbl2" style="font-size:15px">${t}</div><div class="val" style="color:${col}">${n}</div></div>${ic('chevron-right', 'chev')}</button>`).join('')}</div>
          ${mainHtml}</div>${det}</div>`);
    },
    mount: (root) => {
      const st = App.st.fin;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { Object.assign(st, { tab: b.dataset.tab, filter: '', pg: 1, checked: [] }); App.refresh(); });
      root.querySelectorAll('[data-filter]').forEach((b) => b.onclick = () => { Object.assign(st, { filter: st.filter === b.dataset.filter ? '' : b.dataset.filter, tab: 'recon', status: '', pg: 1 }); App.refresh(); });
      root.querySelectorAll('[data-sel]').forEach((tr) => tr.onclick = (e) => { if (e.target.closest('[data-stop]')) return; st.sel = tr.dataset.sel; App.refresh(); });
      [['#f-period', 'period'], ['#f-khu', 'khu'], ['#f-st', 'status']].forEach(([id, k]) => { const el = root.querySelector(id); if (el) el.onchange = () => { st[k] = el.value; st.pg = 1; App.refresh(); }; });
      root.querySelectorAll('[data-fpg]').forEach((b) => b.onclick = () => { st.pg = (st.pg || 1) + +b.dataset.fpg; App.refresh(); });
      const q = root.querySelector('#f-q'); if (q) q.onchange = () => { st.q = q.value.trim(); st.pg = 1; App.refresh(); };
      root.querySelectorAll('[data-chk]').forEach((c) => c.onchange = () => { st.checked = c.checked ? [...new Set(st.checked.concat(c.dataset.chk))] : st.checked.filter((x) => x !== c.dataset.chk); App.refresh(); });
      const all = root.querySelector('#f-all'); if (all) all.onchange = () => {
        const ids = [...root.querySelectorAll('[data-chk]')].map((c) => c.dataset.chk);
        st.checked = all.checked ? [...new Set(st.checked.concat(ids))] : st.checked.filter((id) => !ids.includes(id));
        App.refresh();
      };
      const confirmInv = (inv, note) => { const rc = inv.recv || {}; inv.status = 'da-tt'; inv.confirmed = true; inv.txn = inv.txn || rc.txn; inv.paidAt = inv.paidAt || rc.at || K.now(); inv.reconNote = note || inv.reconNote; delete inv.recv; log('Thanh toán hóa đơn', 'Xác nhận đã thu hóa đơn ' + inv.id + ' (' + inv.period + ') của sinh viên ' + SNAME(inv.student), 'doc'); };
      const bulk = root.querySelector('#f-bulk'); if (bulk) bulk.onclick = () => { const xs = st.checked.map((id) => K.db.invoices.find((i) => i.id === id)).filter((i) => i && i.status !== 'da-tt' && (i.recv || i.txn)); if (!xs.length) return App.toast('Không có hóa đơn đã chọn nào có giao dịch để xác nhận', 'err'); App.confirm('Xác nhận hàng loạt', 'Xác nhận đã thu ' + xs.length + ' hóa đơn: ' + xs.map((i) => i.id).join(', ') + '.', 'Xác nhận', () => { xs.forEach((i) => confirmInv(i)); K.save(); App.toast('Đã xác nhận ' + xs.length + ' hóa đơn'); App.refresh(); }); };
      root.querySelectorAll('[data-more]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); const i = K.db.invoices.find((x) => x.id === b.dataset.more); App.modal({ title: i.id, body: `<table class="tbl compact">${i.items.map((x) => `<tr><td>${x.name}</td><td class="r">${money(x.amount)}</td></tr>`).join('')}<tr><td><b>Tổng</b></td><td class="r"><b>${money(i.total)}</b></td></tr></table>`, foot: `${i.status === 'chua-tt' && !i.recv ? '<button class="btn btn-outline" data-rem>Gửi nhắc thanh toán</button>' : ''}<button class="btn btn-red" data-x>Đóng</button>`, onMount: (el, close) => { const r = el.querySelector('[data-rem]'); if (r) r.onclick = () => { K.db.notifications.unshift({ id: 'N' + Date.now(), to: i.student, title: 'Nhắc thanh toán hóa đơn ' + i.id, summary: 'Hóa đơn ' + i.period + ' (' + money(i.total) + ') chưa được thanh toán.', cat: 'Lưu trú', icon: 'ni_invoice', time: 'Vừa xong', author: 'Ban quản lý ký túc xá', month: 'Tháng 10/2026', read: false, body: ['Hóa đơn ' + i.id + ' kỳ ' + i.period + ' số tiền ' + money(i.total) + ' chưa được thanh toán. Vui lòng thanh toán trước hạn để tránh phát sinh phí.'] }); K.save(); close(); App.toast('Đã gửi thông báo nhắc thanh toán tới ' + SNAME(i.student)); }; } }); });
      const inv = K.db.invoices.find((i) => i.id === st.sel); if (!inv) return;
      const note = () => (root.querySelector('#d-note') || {}).value || '';
      const df = root.querySelector('#d-file'); if (df) df.onclick = () => { const rc = inv.recv || { txn: inv.txn, at: inv.paidAt, amount: inv.total, note: inv.note }; App.modal({ title: 'Chứng từ ' + rc.txn, body: `<div style="border:1px dashed #b6cbe8;border-radius:12px;padding:18px"><b>ỦY NHIỆM CHI / BIÊN LAI CHUYỂN KHOẢN</b><dl class="kv" style="margin-top:12px;grid-template-columns:150px 1fr"><dt>Mã giao dịch</dt><dd>${rc.txn}</dd><dt>Thời gian</dt><dd>${rc.at}</dd><dt>Số tiền</dt><dd>${money(rc.amount)}</dd><dt>Nội dung</dt><dd>${esc(rc.note || '')}</dd><dt>Tài khoản nhận</dt><dd>0101 0000 2026 · KTX ĐH Nghệ An</dd></dl></div>` }); };
      const ok = root.querySelector('#d-ok'); if (ok) ok.onclick = () => { const rc = inv.recv || { amount: inv.total }; const run = () => { confirmInv(inv, note()); K.save(); App.toast('Đã xác nhận thu ' + money(inv.total) + ' cho hóa đơn ' + inv.id); App.refresh(); }; if (rc.amount !== inv.total) App.confirm('Số tiền không khớp', 'Số tiền ghi nhận ' + money(rc.amount) + ' khác số tiền phải thu ' + money(inv.total) + '. Vẫn xác nhận?', 'Vẫn xác nhận', run, true); else run(); };
      const fl = root.querySelector('#d-flag'); if (fl) fl.onclick = () => { if (!note().trim()) return App.toast('Nhập ghi chú lý do cần kiểm tra', 'err'); inv.status = 'can-kiem-tra'; inv.reconNote = note(); log('Đánh dấu kiểm tra', 'Đánh dấu cần kiểm tra hóa đơn ' + inv.id, 'doc'); K.save(); App.toast('Đã đánh dấu hóa đơn ' + inv.id + ' cần kiểm tra'); App.refresh(); };
    },
  };

  // ============ 29. Điều phối bảo trì ============
  const KIND_IC = { 'Hệ thống nước': ['droplet', '#2563eb'], 'Đồ dùng phòng': ['wrench', '#1d4ea8'], 'Điều hòa': ['snowflake', '#2563eb'], 'Điện': ['plug', '#dc1f2e'], 'Quạt': ['fan', '#1d4ea8'], 'Khóa cửa': ['lock', '#1c2b57'], 'Thiết bị điện': ['lightbulb', '#f2a10a'] };
  const PRIO = { 'Thấp': 'p-low', 'Trung bình': 'p-mid', 'Cao': 'p-high' };
  P['ql-bao-tri'] = {
    role: 'admin', title: 'Điều phối bảo trì',
    render: () => {
      const st = App.state('maint', { khu: '', prio: '', staff: '', sel: 'SC-026', open: true });
      let R = K.db.repairs.filter((r) => r.kdate);
      if (st.khu) R = R.filter((r) => K.fl(r.room) === st.khu);
      if (st.prio) R = R.filter((r) => r.prio === st.prio);
      if (st.staff) R = R.filter((r) => r.staff === st.staff);
      const order = ['SC-028', 'SC-029', 'SC-027', 'SC-030', 'SC-026', 'SC-031', 'SC-024', 'SC-025', 'SC-023', 'SC-019'];
      R.sort((a, b) => { const ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? -1 : ia) - (ib < 0 ? -1 : ib); });
      const cols = [['moi', 'Mới tiếp nhận', '#e8f1fd', '#d4e4fb', '#2563eb'], ['phan-cong', 'Đã phân công', '#fff3dd', '#fde6b9', '#d97a00'], ['dang-xu-ly', 'Đang xử lý', '#fdeef0', '#fbd9de', '#dc1f2e'], ['hoan-tat', 'Hoàn tất', '#e6f6ec', '#cdeed8', '#1f9a4b']];
      const cur = K.db.repairs.find((r) => r.id === st.sel);
      const kindIc = (r) => { const k = KIND_IC[r.kind] || KIND_IC[r.category] || ['wrench', '#1d4ea8']; return `<span style="color:${k[1]}">${ic(k[0], 'ic-lg')}</span>`; };
      const card = (r) => `<div class="kcard ${r.id === st.sel && st.open ? 'sel' : ''}" data-card="${r.id}" draggable="true"><div class="t"><span>${r.id}</span><small>${r.kdate}</small></div><h4>${esc(r.short && r.id === 'SC-026' ? r.short : r.title)}</h4><div class="m"><span style="color:var(--red)">${ic('map-pin')}</span>${esc(r.loc)}</div><div class="m" style="justify-content:space-between"><span class="row" style="gap:10px">${kindIc(r)}${esc(r.kind)}</span>${r.status === 'moi' ? '' : `<span class="prio ${PRIO[r.prio]}">${r.prio}</span>`}</div>${r.status === 'moi' ? `<div><span class="prio ${PRIO[r.prio]}" style="padding:5px 20px">${r.prio}</span></div>` : `<div class="m" style="justify-content:space-between"><span class="row" style="gap:10px">${ic('user-round')}${esc(r.staff || 'Chưa phân công')}</span>${r.status === 'hoan-tat' ? `<span style="color:#22b24c">${ic('circle-check', 'ic-lg')}</span>` : ''}</div>`}</div>`;
      const panel = cur && st.open ? `<form class="card pad" id="mt-f" novalidate style="padding:18px 16px"><div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:1px solid var(--line)"><h2 style="font-size:20px">Chi tiết phiếu công việc</h2><button type="button" class="xbtn" id="mt-close" aria-label="Đóng">${ic('x')}</button></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><b style="color:var(--navy)">${cur.id}</b>${{ moi: '<span class="badge b-blue">Mới tiếp nhận</span>', 'phan-cong': '<span class="badge b-orange">Đã phân công</span>', 'dang-xu-ly': '<span class="badge b-red" style="background:#fde3e6">Đang xử lý</span>', 'hoan-tat': '<span class="badge b-green">Hoàn tất</span>' }[cur.status]}</div>
          <h3 style="font-size:23px;margin-top:8px">${esc(cur.short || cur.title)}</h3>
          <div class="row" style="margin-top:10px;align-items:flex-start"><span style="color:var(--red)">${ic('map-pin', 'ic-lg')}</span><div><b style="color:var(--navy)">${esc(cur.loc)}</b><div class="muted">${esc(cur.place)}</div></div></div>
          <div class="row" style="margin-top:10px">${kindIc(cur)}<b style="color:var(--navy);font-weight:500">${esc(cur.kind)}</b><span class="prio ${PRIO[cur.prio]}" style="margin-left:20px">${cur.prio}</span></div>
          <div class="lbl row" style="margin-top:14px;font-weight:500;gap:8px">${ic('clipboard-list')}Mô tả sự cố</div><div style="background:#f3f6fa;border-radius:10px;padding:12px 16px;margin-top:6px;font-size:14.5px;line-height:1.55;color:var(--text)">${esc(cur.desc)}</div>
          <div class="field" style="margin-top:12px"><label class="row" style="font-weight:500;gap:8px" for="mt-dept">${ic('users')}Bộ phận phụ trách</label><div class="iwrap">${ic('users')}${sel('mt-dept', ['Bộ phận kỹ thuật', 'Bộ phận điện nước', 'Bộ phận vệ sinh'], cur.dept || 'Bộ phận kỹ thuật')}</div></div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px;margin-top:10px"><div class="field"><label class="row" style="font-weight:500;gap:6px;font-size:14px;white-space:nowrap" for="mt-staff">${ic('user-round')}Nhân viên phụ trách</label>${sel('mt-staff', [['', 'Chưa phân công'], ...App.STAFF], cur.staff, '', 'style="padding-left:10px;padding-right:28px;font-size:14px;background-position:right 8px center"')}</div><div class="field"><label class="row" style="font-weight:500;gap:6px;font-size:14px;white-space:nowrap" for="mt-date">${ic('calendar-days')}Thời gian dự kiến</label><input id="mt-date" type="date" class="input" style="padding:0 8px;font-size:14px" value="${cur.planDate && cur.planDate >= App.v4.todayIso() ? cur.planDate : App.v4.todayIso()}" min="${App.v4.todayIso()}"></div></div>
          <div class="field" style="margin-top:10px"><label class="row" style="font-weight:500;gap:8px" for="mt-st">${ic('wrench')}Trạng thái xử lý</label>${sel('mt-st', [['moi', 'Mới tiếp nhận'], ['phan-cong', 'Đã phân công'], ['dang-xu-ly', 'Đang xử lý'], ['hoan-tat', 'Hoàn tất']], cur.status)}</div>
          <div class="field" style="margin-top:10px"><label class="row" style="font-weight:500;gap:8px" for="mt-note">${ic('message-square-text')}Ghi chú cập nhật</label><textarea id="mt-note" class="textarea" placeholder="Nhập cập nhật tiến độ công việc..." style="min-height:86px"></textarea></div>
          <button class="btn btn-red btn-block btn-lg" style="margin-top:12px;font-size:17px">Cập nhật xử lý</button></form>` : '';
      return shell({ active: 'ql-bao-tri', search: 'Tìm sinh viên, phòng, phiếu công việc...', sbw: 248 }, `
        <div class="grid resp-1" style="grid-template-columns:1fr ${panel ? '346px' : ''};gap:16px;align-items:start;margin-top:-6px">
          <div class="card" style="padding:0 0 18px;background:#f0f6fd;min-width:0">
            <div class="phead" style="min-height:156px;padding-left:34px"><img class="art" src="${K.A('banner_maint')}" alt="" style="right:0;top:0;height:156px;max-width:460px;border-radius:0 14px 0 0"><h1 style="font-size:46px">Điều phối bảo trì</h1><p class="desc" style="font-size:16px">Quản lý và theo dõi các yêu cầu bảo trì, sửa chữa tại ký túc xá.</p></div>
            <div class="card" style="margin:0 24px;padding:14px 16px;display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:16px;align-items:end;box-shadow:none" >
              <div class="field" style="gap:6px"><label style="font-weight:500;font-size:14.5px" for="mf-khu">Tầng</label>${sel('mf-khu', [['', 'Tất cả tầng'], ...App.khuOpts()], st.khu)}</div>
              <div class="field" style="gap:6px"><label style="font-weight:500;font-size:14.5px" for="mf-prio">Mức ưu tiên</label>${sel('mf-prio', [['', 'Tất cả mức ưu tiên'], 'Cao', 'Trung bình', 'Thấp'], st.prio)}</div>
              <div class="field" style="gap:6px"><label style="font-weight:500;font-size:14.5px" for="mf-staff">Nhân viên phụ trách</label>${sel('mf-staff', [['', 'Tất cả nhân viên'], ...App.STAFF], st.staff)}</div>
              <button class="btn btn-red btn-lg" id="mt-new" style="font-size:16px">${ic('plus')}Tạo phiếu công việc</button></div>
            <div class="kb" style="margin:18px 24px 0">${cols.map(([k, t, bg, cbg, col]) => { const items = R.filter((r) => r.status === k); return `<div class="kcol" data-col="${k}"><div class="kcol-h" style="background:${bg}">${t}<span style="background:${cbg};color:${col}">${items.length}</span></div>${items.map(card).join('') || '<p class="muted small" style="text-align:center;padding:16px">Không có phiếu</p>'}</div>`; }).join('')}</div></div>
          ${panel}</div>`);
    },
    mount: (root) => {
      const st = App.st.maint;
      [['#mf-khu', 'khu'], ['#mf-prio', 'prio'], ['#mf-staff', 'staff']].forEach(([id, k]) => root.querySelector(id).onchange = (e) => { st[k] = e.target.value; App.refresh(); });
      root.querySelectorAll('[data-card]').forEach((c) => {
        c.onclick = () => { st.sel = c.dataset.card; st.open = true; App.refresh(); };
        c.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', c.dataset.card));
      });
      root.querySelectorAll('[data-col]').forEach((col) => { col.addEventListener('dragover', (e) => e.preventDefault()); col.addEventListener('drop', (e) => { e.preventDefault(); const r = K.db.repairs.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (!r || r.status === col.dataset.col) return; if (col.dataset.col !== 'moi' && !r.staff) r.staff = App.STAFF[0]; r.status = col.dataset.col; log('Cập nhật bảo trì', 'Chuyển phiếu ' + r.id + ' sang “' + col.querySelector('.kcol-h').firstChild.textContent + '”', 'wrench'); K.save(); App.toast('Đã chuyển ' + r.id); App.refresh(); }); });
      root.querySelector('#mt-new').onclick = () => App.newWorkOrder({});
      const cl = root.querySelector('#mt-close'); if (cl) cl.onclick = () => { st.open = false; App.refresh(); };
      const f = root.querySelector('#mt-f');
      if (f) f.onsubmit = (e) => {
        e.preventDefault(); const r = K.db.repairs.find((x) => x.id === st.sel);
        const staff = f.querySelector('#mt-staff').value, status = f.querySelector('#mt-st').value, note = f.querySelector('#mt-note').value.trim(), date = f.querySelector('#mt-date').value;
        if (status !== 'moi' && !staff) return App.toast('Chọn nhân viên phụ trách trước khi chuyển trạng thái', 'err');
        const changed = r.status !== status;
        Object.assign(r, { staff, status, dept: f.querySelector('#mt-dept').value, planDate: date });
        if (r.steps) { const idx = ['moi', 'phan-cong', 'dang-xu-ly', 'hoan-tat'].indexOf(status); if (r.steps[idx] && !r.steps[idx].d) r.steps[idx].d = K.now(); }
        if (date) r.schedule = date.split('-').reverse().join('/') + ' 14:00 - 16:00';
        if (note && r.student) { r.msgs = r.msgs || []; r.msgs.push({ who: 'Nhân viên kỹ thuật', av: 'av_tech', d: K.now(), m: note }); }
        log('Cập nhật bảo trì', 'Cập nhật phiếu ' + r.id + (changed ? ' – trạng thái mới' : '') + (note ? ': ' + note : ''), 'wrench'); K.save();
        App.toast('Đã cập nhật phiếu ' + r.id); App.refresh();
      };
    },
  };

  // ============ 30. Soạn thông báo ============
  const NOTE_DEFAULT = () => ({ title: 'Sinh hoạt cộng đồng ký túc xá', cat: 'Hoạt động sinh viên', cover: 'cover_comm', target: 'Toàn bộ sinh viên', khu: [], when: 'now', at: '', portal: true,
    html: 'Nhằm tăng cường gắn kết và xây dựng môi trường sống tích cực tại ký túc xá,<br>Ban Quản lý tổ chức chương trình <b>Sinh hoạt cộng đồng ký túc xá</b> với nhiều hoạt động thú vị và ý nghĩa.<div style="margin-top:14px">📅 <b>Thời gian:</b> Thứ Bảy, ngày 18/10/2026, từ 18:00 – 20:30</div><div>📍 <b>Địa điểm:</b> Sân sinh hoạt chung tầng 1</div><div>👥 <b>Nội dung:</b> Giao lưu văn nghệ, trò chơi tập thể, chia sẻ kinh nghiệm học tập và đời sống.</div><div style="margin-top:14px">Rất mong các bạn sinh viên tích cực tham gia để cùng xây dựng một cộng đồng ký túc xá văn minh, thân thiện và tràn đầy năng lượng! 🌿</div>' });
  const noteMarkup = (html) => {
    const template = document.createElement('template');
    template.innerHTML = String(html || '');
    const allowed = new Set(['A', 'B', 'BR', 'DIV', 'EM', 'I', 'LI', 'OL', 'P', 'SPAN', 'STRONG', 'U', 'UL']);
    for (const node of template.content.querySelectorAll('*')) {
      if (!allowed.has(node.tagName)) {
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(node.tagName)) node.remove();
        else node.replaceWith(...node.childNodes);
        continue;
      }
      const href = node.tagName === 'A' ? node.getAttribute('href') : '';
      [...node.attributes].forEach((attr) => node.removeAttribute(attr.name));
      if (href && /^https?:\/\//i.test(href)) {
        node.setAttribute('href', href);
        node.setAttribute('rel', 'noopener noreferrer');
        node.setAttribute('target', '_blank');
      }
    }
    return template.innerHTML;
  };
  P['ql-thong-bao'] = {
    role: 'admin', title: 'Soạn thông báo',
    render: () => {
      const st = App.state('compose', () => Object.assign(NOTE_DEFAULT(), K.db.drafts.note || {}));
      const plain = (h) => { const d = document.createElement('template'); d.innerHTML = h; return d.content.textContent.replace(/\s+/g, ' ').trim(); };
      const cover = K.A(st.coverData || st.cover);
      const markup = noteMarkup(st.html);
      return shell({ active: 'ql-thong-bao', search: 'Tìm sinh viên, phòng, thông báo...', sbw: 282, icons: { 'ql-thong-bao': 'megaphone', 'ql-hop-dong': 'file-pen-line' } }, `
        ${App.noteTabs('ql-thong-bao')}<div class="grid resp-1" style="grid-template-columns:1fr 466px;gap:20px;align-items:start;margin-top:2px">
          <div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div><h1 style="font-size:38px;font-weight:800;display:flex;align-items:center;gap:22px">${st.editId ? 'Sửa thông báo' : 'Soạn thông báo'} ${st.saved ? badge('Đã lưu nháp', 'blue', { dot: true }) : `<span class="badge" style="background:#fff3d6;color:var(--navy);font-weight:500"><i class="dot" style="background:#f2a10a"></i>Bản nháp</span>`}</h1>${App.crumb([['Thông báo', 'ql-thong-bao'], 'Soạn thông báo'])}</div>
          <form class="card pad" id="nt-f" novalidate style="padding:18px 18px">
            <div style="display:grid;grid-template-columns:114px 1fr;gap:14px 0;align-items:center">
              <label class="lbl" for="nt-title">Tiêu đề <span class="req">*</span></label><input id="nt-title" class="input" value="${esc(st.title)}" maxlength="120">
              <label class="lbl" for="nt-cat">Danh mục <span class="req">*</span></label><div style="max-width:336px">${sel('nt-cat', ['Hoạt động sinh viên', 'Lưu trú', 'Thu phí', 'Bảo trì', 'Khẩn cấp'], st.cat)}</div>
              <span class="lbl" style="align-self:start;margin-top:4px">Ảnh bìa</span><div><div class="row" style="align-items:flex-end;gap:12px"><img src="${cover}" id="nt-cover" style="width:470px;max-width:calc(100% - 130px);height:174px;object-fit:cover;border-radius:6px" alt=""><label class="btn btn-soft" style="position:relative;color:var(--navy);font-weight:500">${ic('image')}Thay ảnh<input type="file" id="nt-file" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div><small class="muted" style="display:block;margin-top:8px;font-size:12.5px">Khuyến nghị kích thước 1200 x 400px, dung lượng tối đa 2MB.</small></div></div>
            <div class="lbl" style="margin:14px 0 8px">Nội dung <span class="req">*</span></div>
            <div style="border:1.5px solid var(--line);border-radius:10px;overflow:hidden"><div class="row" style="gap:4px;padding:8px 12px;border-bottom:1px solid var(--line);flex-wrap:wrap">${[['bold', 'bold'], ['italic', 'italic'], ['underline', 'underline'], '|', ['insertUnorderedList', 'list'], ['insertOrderedList', 'list-ordered'], '|', ['createLink', 'link'], 'sp', ['undo', 'undo-2'], ['redo', 'redo-2']].map((x) => x === '|' ? '<i style="width:1px;height:22px;background:var(--line);margin:0 8px"></i>' : x === 'sp' ? '<span style="flex:1"></span>' : `<button type="button" class="xbtn" data-cmd="${x[0]}" aria-label="${x[0]}">${ic(x[1])}</button>`).join('')}</div>
              <div id="nt-ed" contenteditable="true" style="padding:14px 18px;min-height:240px;outline:none;font-size:15.5px;line-height:1.55;color:var(--ink)">${markup}</div></div>
            <p class="err" id="nt-err" hidden style="margin-top:8px"></p>
            <div class="row" style="justify-content:center;gap:20px;margin-top:16px;flex-wrap:wrap"><button type="button" class="btn btn-outline btn-lg" id="nt-draft" style="min-width:168px;font-size:16px">Lưu nháp</button><button type="button" class="btn btn-soft btn-lg" id="nt-prev" style="min-width:168px;font-size:16px;color:var(--navy)">Xem trước</button><button class="btn btn-red btn-lg" style="min-width:226px;font-size:16px">${ic('send')}Đăng thông báo</button></div></form></div>
          <div style="display:flex;flex-direction:column;gap:18px">
            <div class="card pad" style="padding:20px 18px"><h2 style="font-size:23px">Cài đặt phát hành</h2>
              <div class="field" style="margin-top:12px"><label for="nt-target">Đối tượng nhận <span class="req">*</span></label>${sel('nt-target', ['Toàn bộ sinh viên', 'Sinh viên đang lưu trú', 'Sinh viên chờ phân phòng', 'Sinh viên còn công nợ'], st.target)}</div>
              <div class="field" style="margin-top:14px"><span class="lbl" style="font-weight:500">Lọc theo tầng (tùy chọn)</span><div class="row" style="gap:42px;margin-top:4px">${K.khus().map((k) => `<label class="check"><input type="checkbox" class="nt-khu" value="${k}" ${st.khu.includes(k) ? 'checked' : ''}>Tầng ${k}</label>`).join('')}</div></div>
              <div class="field" style="margin-top:14px"><span class="lbl">Thời gian đăng <span class="req">*</span></span><div class="row" style="gap:40px"><label class="radio"><input type="radio" name="when" value="now" ${st.when === 'now' ? 'checked' : ''}>Đăng ngay</label><label class="radio"><input type="radio" name="when" value="later" ${st.when === 'later' ? 'checked' : ''}>Hẹn giờ</label></div>${st.when === 'later' ? `<input id="nt-at" type="datetime-local" class="input" value="${esc(st.at)}" style="margin-top:6px">` : ''}</div>
              <div class="field" style="margin-top:14px"><span class="lbl">Kênh đăng <span class="req">*</span></span><label class="check"><input type="checkbox" id="nt-portal" ${st.portal ? 'checked' : ''}>Cổng thông tin ký túc xá</label><small class="muted" style="margin-left:30px;font-size:13px">Thông báo sẽ hiển thị trong cổng của sinh viên thuộc nhóm được chọn.</small></div></div>
            <div class="card pad" style="padding:16px 18px"><div class="card-h" style="margin-bottom:12px"><h2 style="font-size:23px">Xem trước</h2><a href="#" class="link small" id="nt-portal-view">Xem trên cổng thông tin ${ic('arrow-right')}</a></div>
              <img src="${cover}" style="width:100%;height:130px;object-fit:cover;border-radius:6px" alt="" id="pv-img"><span class="badge b-blue b-sm" style="margin-top:10px;font-weight:500;color:var(--navy)" id="pv-cat">${esc(st.cat)}</span><h3 style="font-size:18px;margin-top:8px" id="pv-title">${esc(st.title)}</h3><p style="font-size:15px;color:var(--text);margin-top:6px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden" id="pv-body">${esc(plain(markup))}</p></div></div></div>`);
    },
    mount: (root) => {
      const st = App.st.compose;
      const ed = root.querySelector('#nt-ed');
      const plain = () => ed.textContent.replace(/\s+/g, ' ').trim();
      const keep = () => { st.title = root.querySelector('#nt-title').value; st.cat = root.querySelector('#nt-cat').value; st.html = noteMarkup(ed.innerHTML); st.target = root.querySelector('#nt-target').value; st.khu = [...root.querySelectorAll('.nt-khu:checked')].map((x) => x.value); st.when = root.querySelector('[name=when]:checked').value; const at = root.querySelector('#nt-at'); if (at) st.at = at.value; st.portal = root.querySelector('#nt-portal').checked; };
      const live = () => { root.querySelector('#pv-title').textContent = root.querySelector('#nt-title').value; root.querySelector('#pv-cat').textContent = root.querySelector('#nt-cat').value; root.querySelector('#pv-body').textContent = plain(); st.saved = false; };
      root.querySelector('#nt-title').addEventListener('input', live); root.querySelector('#nt-cat').addEventListener('change', live); ed.addEventListener('input', live);
      root.querySelectorAll('[name=when]').forEach((r) => r.onchange = () => { keep(); App.refresh(); });
      root.querySelectorAll('[data-cmd]').forEach((b) => b.onmousedown = (e) => { e.preventDefault(); const c = b.dataset.cmd; if (c === 'createLink') { App.modal({ title: 'Chèn liên kết', body: `<input id="lk" class="input" placeholder="https://...">`, foot: '<button class="btn btn-red" data-ok>Chèn</button>', onMount: (el, close) => { const sel2 = window.getSelection(); const range = sel2.rangeCount ? sel2.getRangeAt(0) : null; el.querySelector('[data-ok]').onclick = () => { const u = el.querySelector('#lk').value.trim(); close(); if (!/^https?:\/\//.test(u)) return App.toast('Liên kết cần bắt đầu bằng http:// hoặc https://', 'err'); ed.focus(); if (range) { sel2.removeAllRanges(); sel2.addRange(range); } document.execCommand('createLink', false, u); live(); }; } }); return; } ed.focus(); document.execCommand(c, false, null); live(); });
      root.querySelector('#nt-file').onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) return App.toast('Ảnh bìa cần nhỏ hơn 2MB', 'err');
        try {
          const cover = await App.v4.readImage(file, 1400);
          if (!ed.isConnected) return;
          st.coverData = cover;
          root.querySelector('#nt-cover').src = cover;
          root.querySelector('#pv-img').src = cover;
        } catch (error) { App.toast(error.message, 'err'); }
      };
      root.querySelector('#nt-draft').onclick = () => { keep(); st.saved = true; K.db.drafts.note = { ...st }; K.save(); App.toast('Đã lưu nháp thông báo'); App.refresh(); };
      const preview = () => { keep(); App.modal({ title: 'Xem trước thông báo', wide: true, body: `<span class="badge b-red" style="border-radius:6px">${esc(st.cat)}</span><h2 style="font-size:28px;margin-top:10px">${esc(st.title)}</h2><div class="row muted" style="margin-top:6px">${ic('users')}Ban quản lý ký túc xá · Gửi tới: ${esc(st.target)}${st.khu.length ? ' (tầng ' + st.khu.join(', ') + ')' : ''}</div><img src="${st.coverData || K.A(st.cover)}" style="width:100%;height:240px;object-fit:cover;border-radius:10px;margin-top:14px" alt=""><div style="margin-top:14px;line-height:1.6;color:var(--ink)">${st.html}</div>` }); };
      root.querySelector('#nt-prev').onclick = preview; root.querySelector('#nt-portal-view').onclick = (e) => { e.preventDefault(); preview(); };
      root.querySelector('#nt-f').onsubmit = (e) => {
        e.preventDefault(); keep();
        const err = root.querySelector('#nt-err'); const fail = (m) => { err.textContent = m; err.hidden = false; };
        if (!st.title.trim()) return fail('Vui lòng nhập tiêu đề.');
        if (plain().length < 20) return fail('Nội dung thông báo cần tối thiểu 20 ký tự.');
        if (!st.portal) return fail('Chọn ít nhất một kênh đăng.');
        const publishDate = st.when === 'later' ? new Date(st.at) : new Date();
        if (st.when === 'later' && (!Number.isFinite(+publishDate) || +publishDate <= Date.now())) return fail('Chọn thời gian hẹn đăng trong tương lai.');
        const paras = []; const d = document.createElement('div'); d.innerHTML = st.html.replace(/<br\s*\/?>/g, '\n'); d.querySelectorAll('div,p,li').forEach((x) => { if (!x.querySelector('div,p,li')) { const t = x.textContent.trim(); if (t) paras.push(t); x.textContent = ''; } }); const rest = d.textContent.trim(); if (rest) paras.unshift(...rest.split('\n').map((x) => x.trim()).filter(Boolean));
        const n = { id: 'N' + Date.now(), title: st.title.trim(), summary: plain().slice(0, 90) + (plain().length > 90 ? '...' : ''), cat: st.cat === 'Hoạt động sinh viên' ? 'Hoạt động' : 'Lưu trú', category: st.cat, icon: st.cat === 'Thu phí' ? 'ni_invoice' : st.cat === 'Bảo trì' ? 'ni_wrench' : st.cat === 'Lưu trú' ? 'ni_doc' : 'ni_megaphone', time: st.when === 'later' ? publishDate.toLocaleString('vi-VN') : 'Vừa xong', important: true, author: 'Ban quản lý ký túc xá', month: 'Tháng ' + b2(publishDate.getMonth() + 1) + '/' + publishDate.getFullYear(), img: st.coverData || st.cover, target: st.target, floors: st.khu.slice(), publishAt: publishDate.toISOString(), read: false, body: paras.length ? paras : [plain()] };
        App.confirm(st.when === 'later' ? 'Hẹn giờ đăng thông báo' : 'Đăng thông báo', 'Thông báo “<b>' + esc(n.title) + '</b>” sẽ gửi tới <b>' + esc(st.target) + '</b>' + (st.khu.length ? ' tại tầng ' + st.khu.join(', ') : '') + '.', st.when === 'later' ? 'Hẹn giờ' : 'Đăng ngay', () => {
          if (st.editId) { const ix = K.db.notifications.findIndex((x) => x.id === st.editId); n.id = st.editId; if (ix >= 0) K.db.notifications[ix] = n; else K.db.notifications.unshift(n); } else K.db.notifications.unshift(n); delete K.db.drafts.note; log('Đăng thông báo', 'Đăng thông báo “' + n.title + '”', 'doc'); K.save(); App.st.compose = null;
          App.toast(st.when === 'later' ? 'Đã hẹn giờ đăng thông báo' : 'Đã đăng thông báo. Sinh viên sẽ thấy trong mục Thông báo.'); App.refresh();
        });
      };
    },
  };

  // ============ 31. Cài đặt ============
  const FEATS = [['phong', 'Quản lý phòng', 'house'], ['hoso', 'Duyệt hồ sơ', 'file-text'], ['hopdong', 'Quản lý hợp đồng', 'file-text'], ['taichinh', 'Xem tài chính', 'database'], ['thongbao', 'Đăng thông báo', 'megaphone'], ['taikhoan', 'Quản lý tài khoản', 'users']];
  P['ql-cai-dat'] = {
    role: 'admin', title: 'Cài đặt hệ thống',
    render: () => {
      const st = App.state('settings', () => ({ tab: K.connected ? 'general' : 'perm', role: 'manager', scope: 'Tất cả tầng', draft: JSON.parse(JSON.stringify(K.db.roles)) }));
      if(K.connected && st.tab === 'perm') st.tab='general';
      const role = st.draft.find((r) => r.id === st.role) || st.draft[0];
      const iconOf = { crown: `<span style="color:var(--blue-700)">${ic('crown', 'ic-lg')}</span>`, users: `<span style="color:var(--red)">${ic('users', 'ic-lg')}</span>`, wrench: `<span style="color:var(--blue-700)">${ic('wrench', 'ic-lg')}</span>`, user: `<span style="color:var(--blue-700)">${ic('user-round', 'ic-lg')}</span>` };
      let body;
      if (st.tab === 'perm') body = `<div class="grid resp-1" style="grid-template-columns:360px 1fr;gap:18px;align-items:start">
          <div class="card pad" style="padding:20px 8px 18px"><h2 style="font-size:21px;padding:0 16px">Danh sách vai trò</h2><div style="margin-top:12px">${st.draft.map((r) => `<button data-role="${r.id}" style="display:grid;grid-template-columns:54px 1fr auto;align-items:center;width:100%;text-align:left;padding:12px 16px;border:0;cursor:pointer;border-radius:10px;margin-bottom:4px;${r.id === st.role ? 'background:#fdecee;box-shadow:inset 4px 0 0 var(--red)' : 'background:#fff;border-bottom:1px solid var(--line-2)'}">${iconOf[r.icon] || iconOf.user}<span><b style="color:${r.id === st.role ? 'var(--red)' : 'var(--navy)'};display:block;font-size:17px">${esc(r.name)}</b><small style="color:var(--text);font-size:14.5px">${esc(r.desc)}</small></span>${r.id === st.role ? `<span style="color:var(--red)">${ic('chevron-right')}</span>` : ''}</button>`).join('')}</div>
            <button class="btn btn-outline btn-block btn-lg" id="role-add" style="margin:12px 16px 0;width:calc(100% - 32px);font-size:16px;color:var(--blue-700)">${ic('plus')}Thêm vai trò</button></div>
          <div class="card pad" style="padding:20px 18px"><div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap"><div><h2 style="font-size:25px">Vai trò: ${esc(role.name)}</h2><p style="color:var(--text);margin-top:6px">${esc(role.desc === 'Quản lý vận hành KTX' ? 'Quản lý vận hành ký túc xá, xử lý hồ sơ, hợp đồng và hỗ trợ sinh viên.' : role.desc)}</p></div><div class="field" style="width:266px"><label style="font-weight:500;font-size:14.5px" for="scope">Phạm vi áp dụng</label>${sel('scope', ['Tất cả tầng', 'Tầng 1', 'Tầng 2', 'Tầng 3', 'Tầng 4'], st.scope)}</div></div>
            <div class="tbl-wrap" style="margin-top:16px"><table class="tbl pm" style="font-size:16px"><thead><tr><th style="width:40%">Chức năng</th><th>Xem</th><th>Thêm / Sửa</th><th>Duyệt</th></tr></thead><tbody>${FEATS.map(([k, t, i]) => `<tr><td><span class="row" style="gap:16px">${ic(i, 'ic-md')}${t}</span></td>${[0, 1, 2].map((j) => `<td><label class="check ${j === 2 ? '' : 'blue'}" style="justify-content:center"><input type="checkbox" data-perm="${k}" data-j="${j}" ${role.perms[k][j] ? 'checked' : ''} ${role.id === 'admin' ? 'disabled' : ''} style="width:26px;height:26px"></label></td>`).join('')}</tr>`).join('')}</tbody></table></div></div></div>
        <div class="card resp-1" style="display:grid;grid-template-columns:340px 1fr 250px;gap:20px;align-items:center;padding:6px 20px 6px 10px">${im('shield_key', 'blend', '')}<div><h3 style="font-size:21px">Tóm tắt vai trò</h3><p style="color:var(--text);margin-top:10px;font-size:15px;line-height:1.55">${esc(role.summary)}</p></div><div style="display:flex;flex-direction:column;gap:12px"><button class="btn btn-red btn-lg" id="perm-save" style="font-size:17px">Lưu phân quyền</button><button class="btn btn-outline btn-lg" id="perm-reset" style="font-size:17px">Khôi phục thay đổi</button></div></div>`;
      else if (st.tab === 'general') { const g = K.db.general; body = `<form class="card pad" id="gen-f" style="padding:22px 24px;max-width:900px"><h2 style="font-size:22px">Thông tin chung</h2><div class="grid g2" style="gap:16px;margin-top:16px">${[['g-name', 'Tên đơn vị', g.name], ['g-hot', 'Hotline', g.hotline], ['g-mail', 'Email liên hệ', g.email], ['g-addr', 'Địa chỉ', g.address]].map(([id, t, v]) => `<div class="field"><label for="${id}">${t}</label><input id="${id}" class="input" value="${esc(v)}"></div>`).join('')}<div class="field"><label for="g-year">Năm học hiện tại</label>${sel('g-year', ['2026 – 2027', '2027 – 2028'], '2026 – 2027')}</div><div class="field"><label for="g-close">Giờ đóng cửa KTX</label><input id="g-close" type="time" class="input" value="23:00"></div></div><button class="btn btn-red" style="margin-top:20px">${ic('save')}Lưu thông tin</button></form>`; }
      else if (st.tab === 'security' && K.connected) body = `<form class="card pad" id="sec-f" style="max-width:900px"><h2>Bảo mật tài khoản</h2><p style="margin:12px 0;line-height:1.7">Mật khẩu tối thiểu 12 ký tự; phiên đăng nhập có thời hạn 12 giờ. API kiểm tra quyền truy cập và giới hạn yêu cầu đăng nhập. Xác thực hai lớp chưa được cấu hình.</p><h3>Đổi mật khẩu quản trị</h3><div class="grid g2" style="margin-top:14px"><div class="field"><label for="s-old">Mật khẩu hiện tại</label><input id="s-old" type="password" autocomplete="current-password" class="input" required></div><div class="field"><label for="s-new">Mật khẩu mới</label><input id="s-new" type="password" autocomplete="new-password" minlength="12" class="input" required></div></div><button class="btn btn-red" style="margin-top:16px">Đổi mật khẩu</button></form>`;
      else if (st.tab === 'security') { const s = K.db.security; body = `<form class="card pad" id="sec-f" style="padding:22px 24px;max-width:900px"><h2 style="font-size:22px">Bảo mật</h2><div class="grid g2" style="gap:16px;margin-top:16px"><div class="field"><label for="s-min">Độ dài mật khẩu tối thiểu</label><input id="s-min" type="number" min="6" max="20" class="input" value="${s.minLen}"></div><div class="field"><label for="s-lock">Khóa tài khoản sau số lần đăng nhập sai</label><input id="s-lock" type="number" min="3" max="10" class="input" value="${s.lockAfter}"></div></div><label class="check" style="margin-top:16px"><input type="checkbox" id="s-2fa" ${s.twofa ? 'checked' : ''}>Bắt buộc xác thực 2 lớp cho tài khoản Ban quản lý</label>
          <hr class="hr" style="margin:22px 0"><h3 style="font-size:18px">Đổi mật khẩu quản trị</h3><div class="grid g2" style="gap:16px;margin-top:12px"><div class="field"><label for="s-old">Mật khẩu hiện tại</label><input id="s-old" type="password" class="input"></div><div class="field"><label for="s-new">Mật khẩu mới</label><input id="s-new" type="password" class="input"></div></div><button class="btn btn-red" style="margin-top:20px">${ic('save')}Lưu cài đặt bảo mật</button></form>`; }
      else body = `<div class="card pad" style="padding:20px 22px"><div class="card-h"><h2 style="font-size:22px">Nhật ký hệ thống</h2><div class="iwrap" style="width:300px">${ic('search')}<input id="log-q" class="input" placeholder="Lọc nhật ký..." value="${esc(st.logq || '')}"></div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Nội dung</th></tr></thead><tbody>${K.db.sysLog.filter((l) => !st.logq || (l.t + l.by).toLowerCase().includes(st.logq.toLowerCase())).map((l) => `<tr><td>${l.at}</td><td>${esc(l.by)}</td><td>${esc(l.t)}</td></tr>`).join('')}</tbody></table></div></div>`;
      return shell({ active: 'ql-cai-dat', logo: 'settings', search: 'Tìm sinh viên, phòng, hợp đồng, ...', sbw: 260, icons: { 'ql-khu-nha': 'building', 'ql-sinh-vien': 'users-round', 'ql-hop-dong': 'file-text', 'ql-doi-soat': 'database', 'ql-thong-bao': 'megaphone' } }, `
        <div class="phead" style="min-height:186px;margin-bottom:-6px"><img class="art" src="${K.A('banner_settings')}" alt="" style="max-width:690px;right:-30px;top:0;height:186px"><h1 style="font-size:46px">Cài đặt hệ thống</h1><p class="desc">Quản lý cấu hình hệ thống và phân quyền người dùng</p>
          <div class="utabs plain" style="margin-top:14px;border-bottom:1px solid var(--line);align-self:flex-start;padding-right:30px">${[['general', 'Thông tin chung'], ['perm', 'Phân quyền'], ['security', 'Bảo mật'], ['log', 'Nhật ký']].filter(([k]) => !K.connected || k !== 'perm').map(([k, t]) => `<button class="utab ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="font-size:17px;padding:0 22px">${t}</button>`).join('')}</div></div>
        ${body}`);
    },
    mount: (root) => {
      const st = App.st.settings;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; App.refresh(); });
      root.querySelectorAll('[data-role]').forEach((b) => b.onclick = () => { st.role = b.dataset.role; App.refresh(); });
      const sc = root.querySelector('#scope'); if (sc) sc.onchange = () => { st.scope = sc.value; };
      root.querySelectorAll('[data-perm]').forEach((c) => c.onchange = () => { const r = st.draft.find((x) => x.id === st.role); r.perms[c.dataset.perm][+c.dataset.j] = c.checked ? 1 : 0; if (c.checked && +c.dataset.j > 0) r.perms[c.dataset.perm][0] = 1; if (!c.checked && +c.dataset.j === 0) r.perms[c.dataset.perm] = [0, 0, 0]; App.refresh(); });
      const ps = root.querySelector('#perm-save'); if (ps) ps.onclick = () => { K.db.roles = JSON.parse(JSON.stringify(st.draft)); log('Phân quyền', 'Cập nhật phân quyền vai trò ' + st.draft.find((r) => r.id === st.role).name + ' (' + st.scope + ')', 'doc'); K.save(); App.toast('Đã lưu phân quyền'); };
      const pr = root.querySelector('#perm-reset'); if (pr) pr.onclick = () => { st.draft = JSON.parse(JSON.stringify(K.db.roles)); App.refresh(); App.toast('Đã khôi phục về phân quyền đã lưu'); };
      const ra = root.querySelector('#role-add'); if (ra) ra.onclick = () => App.modal({ title: 'Thêm vai trò', body: `<div class="field"><label for="rn">Tên vai trò</label><input id="rn" class="input" placeholder="Ví dụ: Kế toán"></div><div class="field" style="margin-top:12px"><label for="rd">Mô tả ngắn</label><input id="rd" class="input" placeholder="Ví dụ: Quản lý thu phí, đối soát"></div>`, foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>Thêm vai trò</button>`, onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => { const n = el.querySelector('#rn').value.trim(); if (!n) return App.toast('Nhập tên vai trò', 'err'); const id = 'r' + Date.now(); st.draft.push({ id, name: n, desc: el.querySelector('#rd').value.trim() || 'Vai trò tùy chỉnh', icon: 'user', perms: Object.fromEntries(FEATS.map(([k]) => [k, [1, 0, 0]])), summary: 'Vai trò ' + n + ' có quyền xem các chức năng; chỉnh quyền chi tiết trong bảng bên cạnh rồi bấm Lưu phân quyền.' }); st.role = id; close(); App.refresh(); App.toast('Đã thêm vai trò ' + n + '. Bấm “Lưu phân quyền” để áp dụng.'); } });
      const gf = root.querySelector('#gen-f'); if (gf) gf.onsubmit = (e) => { e.preventDefault(); Object.assign(K.db.general, { name: gf.querySelector('#g-name').value, hotline: gf.querySelector('#g-hot').value, email: gf.querySelector('#g-mail').value, address: gf.querySelector('#g-addr').value }); log('Cài đặt', 'Cập nhật thông tin chung', 'doc'); K.save(); App.toast('Đã lưu thông tin chung'); };
      const sf = root.querySelector('#sec-f'); if (sf && K.connected) { ['#s-min','#s-lock','#s-2fa'].forEach(q => { const el=sf.querySelector(q); if(el) { el.disabled=true; el.title='Cấu hình API được quản lý riêng trên máy chủ'; } }); } if (sf) sf.onsubmit = async (e) => { e.preventDefault(); const o = sf.querySelector('#s-old').value, n = sf.querySelector('#s-new').value; if (K.connected) { if (!o || !n) return App.toast('Nhập mật khẩu hiện tại và mật khẩu mới để đổi mật khẩu tài khoản SQL.', 'err'); try { await K.changePassword(o,n); App.toast('Đã đổi mật khẩu trên máy chủ.'); App.refresh(); } catch(e) { App.toast(e.message,'err'); } return; } if (o || n) { if (o !== (K.db.adminPw || 'admin123')) return App.toast('Mật khẩu hiện tại không đúng', 'err'); if (n.length < 8) return App.toast('Mật khẩu mới cần tối thiểu 8 ký tự', 'err'); K.db.adminPw = n; } Object.assign(K.db.security, { minLen: +sf.querySelector('#s-min').value, lockAfter: +sf.querySelector('#s-lock').value, twofa: sf.querySelector('#s-2fa').checked }); log('Cài đặt', 'Cập nhật cài đặt bảo mật', 'doc'); K.save(); App.toast('Đã lưu cài đặt bảo mật'); App.refresh(); };
      const lq = root.querySelector('#log-q'); if (lq) lq.onchange = () => { st.logq = lq.value; App.refresh(); };
    },
  };

  // ============ 32. Báo cáo ============
  const reportMonth = (value) => {
    const match = String(value || '').match(/^(\d{1,2})\/(\d{4})$/);
    return match ? match[2] + '-' + b2(match[1]) : App.v4.iso(value).slice(0, 7);
  };
  const reportDateFilter = (state) => {
    const year = Number(state.year.slice(0, 4));
    const ranges = {
      'Cả năm học': [year + '-09', (year + 1) + '-08'],
      'Học kỳ I': [year + '-09', (year + 1) + '-01'],
      'Học kỳ II': [(year + 1) + '-02', (year + 1) + '-08'],
      'Tháng 10': [year + '-10', year + '-10'],
    };
    const [from, to] = ranges[state.range] || ranges['Cả năm học'];
    return (value) => {
      const month = reportMonth(value);
      return month >= from && month <= to;
    };
  };
  P['ql-bao-cao'] = {
    role: 'admin', title: 'Báo cáo & thống kê',
    render: () => {
      const st = App.state('report', { tab: 'stay', year: '2026 – 2027', range: 'Cả năm học', khu: '' });
      const inPeriod = reportDateFilter(st);
      const ks = K.khuStats().filter((k) => !st.khu || k.khu === st.khu);
      const tot = ks.reduce((a, k) => ({ beds: a.beds + k.beds, used: a.used + k.used, free: a.free + k.free }), { beds: 0, used: 0, free: 0 });
      const rate = tot.beds ? Math.round(tot.used * 100 / tot.beds) : 0;
      const barC = (r) => (r >= 90 ? '' : 'blue');
      let stats, table, ttl;
      if (st.tab === 'stay') { ttl = 'Số giường hiện tại theo tầng'; stats = [['rs_bed', 'Tổng số giường', tot.beds, 'Giường trong toàn ký túc xá'], ['rs_people', 'Đang sử dụng', tot.used, 'Sinh viên đang lưu trú'], ['rs_door', 'Còn trống', tot.free, 'Giường còn trống']];
        table = `<thead><tr><th>Tầng</th><th class="c">Số giường</th><th class="c">Đang ở</th><th class="c">Còn trống</th><th>Tỷ lệ sử dụng</th></tr></thead><tbody>${ks.map((k) => `<tr><td>Tầng ${k.khu}</td><td class="c">${k.beds}</td><td class="c">${k.used}</td><td class="c">${k.free}</td><td><span class="row" style="gap:20px"><b style="color:${k.rate >= 90 ? 'var(--red)' : 'var(--blue)'};width:40px">${k.rate}%</b><span class="bar ${barC(k.rate)}" style="flex:1;max-width:156px"><i style="width:${k.rate}%"></i></span></span></td></tr>`).join('')}<tr style="background:#eaf2fd"><td><b>Tổng cộng</b></td><td class="c"><b>${tot.beds}</b></td><td class="c"><b>${tot.used}</b></td><td class="c"><b>${tot.free}</b></td><td><span class="row" style="gap:20px"><b style="width:40px">${rate}%</b><span class="bar navy" style="flex:1;max-width:156px"><i style="width:${rate}%"></i></span></span></td></tr></tbody>`; }
      else if (st.tab === 'fee') { const I = K.db.invoices.filter((i) => inPeriod(i.period) && (!st.khu || K.fl(i.room) === st.khu)); const paid = I.filter((i) => i.status === 'da-tt'), due = I.filter((i) => i.status !== 'da-tt'); ttl = 'Tổng hợp thu phí theo kỳ'; stats = [['as_invoice', 'Tổng phải thu', money(I.reduce((s, i) => s + i.total, 0)), I.length + ' hóa đơn'], ['fs_ok', 'Đã thu', money(paid.reduce((s, i) => s + i.total, 0)), paid.length + ' hóa đơn'], ['fs_wait', 'Còn phải thu', money(due.reduce((s, i) => s + i.total, 0)), due.length + ' hóa đơn']];
        const per = [...new Set(I.map((i) => i.period))]; table = `<thead><tr><th>Kỳ</th><th class="c">Số hóa đơn</th><th class="r">Phải thu</th><th class="r">Đã thu</th><th>Tỷ lệ thu</th></tr></thead><tbody>${per.map((p) => { const xs = I.filter((i) => i.period === p), ps = xs.filter((i) => i.status === 'da-tt'); const r = Math.round(ps.reduce((s, i) => s + i.total, 0) * 100 / xs.reduce((s, i) => s + i.total, 0)); return `<tr><td>${p}</td><td class="c">${xs.length}</td><td class="r">${money(xs.reduce((s, i) => s + i.total, 0))}</td><td class="r">${money(ps.reduce((s, i) => s + i.total, 0))}</td><td><span class="row" style="gap:20px"><b style="width:40px">${r}%</b><span class="bar blue" style="flex:1;max-width:156px"><i style="width:${r}%"></i></span></span></td></tr>`; }).join('')}</tbody>`; }
      else if (st.tab === 'util') { const M = K.db.meters; ttl = 'Điện nước theo tầng và kỳ'; const months = Object.keys(M).filter(inPeriod).sort((a, b) => a.split('/').reverse().join('').localeCompare(b.split('/').reverse().join('')));
        const rows = months.flatMap((mo) => K.khus().filter((k) => !st.khu || k === st.khu).map((k) => { const rs = Object.entries(M[mo]).filter(([r, x]) => K.fl(r) === k && x.en != null && x.eo != null && x.wn != null && x.wo != null); return { mo, k, n: rs.length, total: K.db.rooms.filter((r) => r.khu === k).length, eu: rs.reduce((a, [, x]) => a + x.en - x.eo, 0), wu: rs.reduce((a, [, x]) => a + x.wn - x.wo, 0), locked: rs.filter(([, x]) => x.locked).length }; }));
        const cur = rows.filter((x) => x.mo === months[months.length - 1]); const te = cur.reduce((a, x) => a + x.eu, 0), tw = cur.reduce((a, x) => a + x.wu, 0);
        stats = [['rs_bed', 'Phòng đã ghi chỉ số', cur.reduce((a, x) => a + x.n, 0) + '/' + cur.reduce((a, x) => a + x.total, 0), months.length ? 'Kỳ ' + months.at(-1) : 'Chưa có chỉ số trong kỳ'], ['as_wrench', 'Điện tiêu thụ kỳ này', te.toLocaleString('vi-VN').replace(/,/g, '.') + ' kWh', money(te * K.db.prices.e)], ['rs_door', 'Nước tiêu thụ kỳ này', tw + ' m³', money(tw * K.db.prices.w)]];
        table = `<thead><tr><th>Kỳ</th><th>Tầng</th><th class="c">Đã ghi / chốt</th><th class="c">Điện (kWh)</th><th class="c">Nước (m³)</th><th class="r">Chi phí</th></tr></thead><tbody>${rows.map((x) => `<tr><td>${x.mo}</td><td>Tầng ${x.k}</td><td class="c">${x.n}/${x.total} · ${x.locked} chốt</td><td class="c num">${x.eu.toLocaleString('vi-VN').replace(/,/g, '.')}</td><td class="c num">${x.wu}</td><td class="r num">${money(x.eu * K.db.prices.e + x.wu * K.db.prices.w)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center">Chưa có dữ liệu.</td></tr>'}</tbody>`; }
      else if (st.tab === 'rule') { const RA = App.rulesApi; const VS = K.db.violations.filter((v) => v.status !== 'da-huy' && inPeriod(v.date || v.created) && (!st.khu || K.fl(v.room) === st.khu)); const pts = (v) => (v.points != null ? v.points : RA.rule(v.rule).points); ttl = 'Tổng hợp vi phạm theo nhóm nội quy';
        stats = [['as_doc', 'Vi phạm ghi nhận', VS.length, 'Không tính vi phạm đã hủy'], ['fs_ok', 'Đã xử lý', VS.filter((v) => v.status === 'da-xu-ly').length, 'Đã trừ điểm nề nếp'], ['fs_wait', 'Đang mở', VS.filter((v) => v.status !== 'da-xu-ly').length, 'Chờ xử lý hoặc khiếu nại']];
        table = `<thead><tr><th>Nhóm nội quy</th><th class="c">Số vi phạm</th><th class="c">Đã xử lý</th><th class="c">Đang mở</th><th class="c">Tổng điểm trừ</th></tr></thead><tbody>${RA.CATS.map((c) => { const xs = VS.filter((v) => RA.rule(v.rule).cat === c); return xs.length ? `<tr><td>${c}</td><td class="c">${xs.length}</td><td class="c">${xs.filter((v) => v.status === 'da-xu-ly').length}</td><td class="c">${xs.filter((v) => v.status !== 'da-xu-ly').length}</td><td class="c">${xs.filter((v) => v.status === 'da-xu-ly').reduce((s, v) => s + pts(v), 0)}</td></tr>` : ''; }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center">Chưa có vi phạm.</td></tr>'}</tbody>`; }
      else { const R = K.db.repairs.filter((r) => inPeriod(r.date || r.kdate) && (!st.khu || K.fl(r.room) === st.khu)); ttl = 'Tổng hợp bảo trì theo trạng thái'; stats = [['as_wrench', 'Tổng phiếu', R.length, 'Phiếu bảo trì'], ['fs_ok', 'Hoàn tất', R.filter((r) => r.status === 'hoan-tat').length, 'Đã xử lý xong'], ['fs_wait', 'Đang mở', R.filter((r) => r.status !== 'hoan-tat').length, 'Chờ hoặc đang xử lý']];
        table = `<thead><tr><th>Tầng</th><th class="c">Mới</th><th class="c">Đã phân công</th><th class="c">Đang xử lý</th><th class="c">Hoàn tất</th></tr></thead><tbody>${K.khus().filter((k) => !st.khu || k === st.khu).map((k) => { const xs = R.filter((r) => r.room && K.fl(r.room) === k); return `<tr><td>Tầng ${k}</td>${['moi', 'phan-cong', 'dang-xu-ly', 'hoan-tat'].map((s) => `<td class="c">${xs.filter((r) => r.status === s).length}</td>`).join('')}</tr>`; }).join('')}</tbody>`; }
      const kindIcon = (k) => `<span style="display:inline-grid;place-items:center;width:28px;height:32px;border-radius:4px;background:${k === 'PDF' ? '#e0322f' : '#1f9a4b'};color:#fff;font-size:9px;font-weight:700">${k}</span>`;
      return shell({ active: 'ql-bao-cao', logo: 'stack', search: 'Tìm kiếm sinh viên, phòng, tầng...', sbw: 246, icons: { 'ql-khu-nha': 'building', 'ql-hop-dong': 'file-pen-line', 'ql-doi-soat': 'database' } }, `
        <div class="phead" style="min-height:178px;margin-bottom:-10px"><img class="art" src="${K.A('banner_report')}" alt="" style="max-width:700px;right:-30px;top:0;height:188px">${App.crumb([['Trang chủ', 'ql-tong-quan'], 'Báo cáo'])}<h1 style="font-size:46px;margin-top:8px">Báo cáo &amp; thống kê</h1><p class="desc">Theo dõi tình hình lưu trú, thu phí, điện nước, bảo trì và nề nếp ký túc xá</p></div>
        <div class="utabs boxed" style="padding:0 0;align-self:stretch;position:relative;z-index:1">${[['stay', 'Lưu trú', 'bed-double'], ['fee', 'Thu phí', 'database'], ['util', 'Điện nước', 'droplet'], ['maint', 'Bảo trì', 'wrench'], ['rule', 'Nề nếp', 'shield-alert']].map(([k, t, i]) => `<button class="utab ${st.tab === k ? 'on' : ''}" data-tab="${k}" style="font-size:17px;padding:0 32px;${st.tab === k ? 'border-top:3px solid var(--red);border-radius:10px 10px 0 0' : ''}">${ic(i)}${t}</button>`).join('')}</div>
        <div class="card resp-1" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:16px;padding:16px 22px;align-items:end">
          <div class="field"><label style="font-weight:500;font-size:14.5px" for="r-year">Năm học</label><div class="iwrap">${ic('calendar-days')}${sel('r-year', ['2026 – 2027', '2025 – 2026'], st.year, '', st.tab === 'stay' ? 'disabled' : '')}</div></div>
          <div class="field"><label style="font-weight:500;font-size:14.5px" for="r-range">Khoảng thời gian</label><div class="iwrap">${ic('calendar-days')}${sel('r-range', ['Cả năm học', 'Học kỳ I', 'Học kỳ II', ['Tháng 10', 'Tháng 10/' + st.year.slice(0, 4)]], st.range, '', st.tab === 'stay' ? 'disabled' : '')}</div></div>
          <div class="field"><label style="font-weight:500;font-size:14.5px" for="r-khu">Tầng</label><div class="iwrap">${ic('building')}${sel('r-khu', [['', 'Tất cả tầng'], ...App.khuOpts()], st.khu)}</div></div>
          <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-soft btn-lg" id="r-copy" style="font-size:15px;padding:0 14px" title="Sao chép bảng số liệu dạng CSV để dán vào Excel">${ic('copy')}Sao chép</button><button class="btn btn-outline btn-lg" data-exp="CSV" style="font-size:15px;padding:0 14px">${ic('file-spreadsheet')}Tải CSV</button><button class="btn btn-red btn-lg" data-exp="PDF" style="font-size:15px;padding:0 14px">${ic('file-text')}Xuất PDF</button></div></div>
        <div class="grid resp-1" style="grid-template-columns:1fr 416px;gap:14px;align-items:start"><div style="display:flex;flex-direction:column;gap:14px;min-width:0">
          <div class="grid g3" style="gap:10px">${stats.map(([img, t, v, s]) => `<div class="stat" style="padding:18px 18px">${im(img, 'blend', '').replace('<img', '<img style="width:86px;height:90px"')}<div><div class="lbl2" style="font-size:15px">${t}</div><div class="val" style="font-size:38px">${v}</div><small class="muted" style="color:var(--text)">${s}</small></div></div>`).join('')}</div>
          <div class="card pad" style="padding:18px 18px"><h2 class="card-t" style="font-size:20px;margin-bottom:14px">${ic('building-2')}${ttl}</h2><div class="tbl-wrap"><table class="tbl" id="r-table" style="font-size:15.5px">${table}</table></div></div>${App.reportChart(st.tab, st.khu, inPeriod)}</div>
          <div style="display:flex;flex-direction:column;gap:12px"><div class="card pad" style="padding:16px 14px"><h2 class="card-t" style="font-size:20px;margin-bottom:12px">${ic('file-text')}Tải xuống báo cáo</h2>${[['stay', 'Báo cáo lưu trú', 'Thống kê tình hình lưu trú, sử dụng phòng, giường', 'blue'], ['fee', 'Báo cáo thu phí', 'Tổng hợp công nợ, tình hình thu phí theo tháng', 'red'], ['util', 'Báo cáo điện nước', 'Thống kê chỉ số và chi phí điện nước theo kỳ', 'green']].map(([k, t, s, c]) => `<button class="card" data-dl="${k}" style="box-shadow:none;border:1px solid var(--line);display:grid;grid-template-columns:66px 1fr auto;gap:18px;align-items:center;padding:12px 14px;margin-bottom:10px;width:100%;text-align:left;cursor:pointer"><span style="width:66px;height:62px;border-radius:12px;display:grid;place-items:center;background:${c === 'blue' ? '#e4eefc' : c === 'red' ? '#fde6e9' : '#e2f5e8'};color:${c === 'blue' ? 'var(--blue-700)' : c === 'red' ? 'var(--red)' : 'var(--green)'}">${ic('file-text', 'ic-lg')}</span><span><b style="color:var(--navy);display:block">${t}</b><small style="color:var(--text);font-size:13.5px">${s}</small></span>${ic('chevron-right')}</button>`).join('')}</div>
            <div class="card pad" style="padding:16px 14px"><div class="card-h" style="margin-bottom:8px"><h2 class="card-t" style="font-size:18px">${ic('history')}Lịch sử xuất báo cáo</h2><button class="link link-red small" id="exp-all">Xem tất cả ${ic('arrow-right')}</button></div>${K.db.exportsLog.slice(0, 3).map((e, i) => `<div class="row" style="padding:7px 0">${kindIcon(e.kind)}<div style="flex:1"><b style="color:var(--navy);font-size:13.5px;font-weight:500">${esc(e.name)}</b><div class="small muted" style="font-size:12px">Xuất ngày ${e.at}</div></div>${badge('Hoàn thành', 'green', { sm: true })}<button class="xbtn" data-exp-row="${i}" aria-label="Thao tác">${ic('ellipsis-vertical')}</button></div>`).join('')}</div></div></div>`);
    },
    mount: (root) => {
      const st = App.st.report;
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; App.refresh(); });
      [['#r-year', 'year'], ['#r-range', 'range'], ['#r-khu', 'khu']].forEach(([id, k]) => root.querySelector(id).onchange = (e) => { st[k] = e.target.value; App.refresh(); });
      const names = { stay: 'Báo cáo lưu trú', fee: 'Báo cáo thu phí', util: 'Báo cáo điện nước', maint: 'Báo cáo bảo trì', rule: 'Báo cáo nề nếp' };
      const doExport = (kind, tab) => {
        const name = names[tab] + ' ' + (tab === 'stay' ? K.today() : st.range === 'Tháng 10' ? '10/' + st.year.slice(0, 4) : st.range.toLowerCase() + ' ' + st.year) + (st.khu ? ' · Tầng ' + st.khu : '');
        const table = root.querySelector('#r-table');
        if (!table) return;
        if (kind === 'PDF') App.printEl(table.closest('.card'), name);
        else {
          kind = 'CSV';
          const rows = [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent.trim()));
          App.downloadCSV('bao-cao-' + tab + '.csv', rows);
        }
        K.db.exportsLog.unshift({ name, at: K.now(), kind }); log('Xuất báo cáo', 'Xuất ' + name + ' (' + kind + ')', 'doc'); K.save();
        App.refresh();
      };
      root.querySelectorAll('[data-exp]').forEach((b) => b.onclick = () => doExport(b.dataset.exp, st.tab));
      root.querySelector('#r-copy').onclick = () => App.copyTable(root.querySelector('#r-table'));
      App.bindCharts(root);
      root.querySelectorAll('[data-dl]').forEach((b) => b.onclick = () => {
        st.tab = b.dataset.dl;
        App.refresh();
        doExport('CSV', st.tab);
      });
      const all = () => App.modal({ title: 'Lịch sử xuất báo cáo', wide: true, body: `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Báo cáo</th><th>Định dạng</th><th>Thời gian</th></tr></thead><tbody>${K.db.exportsLog.map((e) => `<tr><td>${esc(e.name)}</td><td>${e.kind}</td><td>${e.at}</td></tr>`).join('')}</tbody></table></div>` });
      root.querySelector('#exp-all').onclick = all;
      root.querySelectorAll('[data-exp-row]').forEach((b) => b.onclick = () => { const e = K.db.exportsLog[+b.dataset.expRow]; App.modal({ title: e.name, body: `<p>Định dạng: <b>${e.kind}</b><br>Xuất lúc: ${e.at}</p>`, foot: `<button class="btn btn-outline-red" data-del>Xóa khỏi lịch sử</button><button class="btn btn-red" data-x>Đóng</button>`, onMount: (el, close) => el.querySelector('[data-del]').onclick = () => { K.db.exportsLog.splice(+b.dataset.expRow, 1); K.save(); close(); App.refresh(); App.toast('Đã xóa khỏi lịch sử'); } }); });
    },
  };
})();
