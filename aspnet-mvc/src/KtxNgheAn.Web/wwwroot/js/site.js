// Ký túc xá Đại học Nghệ An — tương tác nhỏ phía trình duyệt (không chứa nghiệp vụ; mọi kiểm tra đều ở máy chủ).
(function () {
  'use strict';

  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  }

  document.addEventListener('DOMContentLoaded', function () {
    icons();

    // Xác nhận trước các thao tác khó hoàn tác (kết thúc hợp đồng, từ chối hồ sơ…).
    document.addEventListener('submit', function (e) {
      var form = e.target;
      var msg = form.getAttribute('data-confirm');
      if (msg && !window.confirm(msg)) { e.preventDefault(); return; }
      if (!e.defaultPrevented && form.checkValidity && form.checkValidity()) {
        form.querySelectorAll('button[type=submit]').forEach(function (b) {
          window.setTimeout(function () { b.disabled = true; }, 0);
        });
      }
    });

    // Bộ lọc tự gửi khi đổi lựa chọn.
    document.querySelectorAll('[data-autosubmit]').forEach(function (el) {
      el.addEventListener('change', function () { el.form && el.form.submit(); });
    });

    // Mở / đóng thanh điều hướng trên điện thoại.
    var sidebar = document.querySelector('.sidebar');
    document.querySelectorAll('[data-toggle-sidebar]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        sidebar && sidebar.classList.toggle('open');
        btn.setAttribute('aria-expanded', sidebar && sidebar.classList.contains('open') ? 'true' : 'false');
      });
    });
    document.addEventListener('click', function (e) {
      if (sidebar && sidebar.classList.contains('open') && !sidebar.contains(e.target)) sidebar.classList.remove('open');
    });

    // Hiện/ẩn các trường theo nhóm nhận thông báo.
    var audience = document.querySelector('[data-audience]');
    function syncAudience() {
      if (!audience) return;
      document.querySelectorAll('[data-audience-for]').forEach(function (el) {
        el.hidden = el.getAttribute('data-audience-for') !== audience.value;
      });
    }
    if (audience) { audience.addEventListener('change', syncAudience); syncAudience(); }

    // Hạn tạm trú chỉ dùng cho lưu học sinh.
    var nat = document.querySelector('[data-nationality]');
    function syncNat() {
      var box = document.querySelector('[data-foreign-only]');
      if (nat && box) box.hidden = nat.value === '1';
    }
    if (nat) { nat.addEventListener('change', syncNat); syncNat(); }

    // In trang (hóa đơn, báo cáo).
    document.querySelectorAll('[data-print]').forEach(function (b) {
      b.addEventListener('click', function () { window.print(); });
    });
  });
})();
