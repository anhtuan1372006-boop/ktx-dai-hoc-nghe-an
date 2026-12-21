// Tương tác nhỏ của đầu trang kiểu cũ: vẽ biểu tượng Lucide và mở / đóng menu trên điện thoại.
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    var header = document.querySelector('.pub-h');
    var burger = header && header.querySelector('.burger');
    if (burger) {
      burger.addEventListener('click', function () {
        var open = header.classList.toggle('open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      header.querySelectorAll('.pub-nav a').forEach(function (a) {
        a.addEventListener('click', function () { header.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); });
      });
    }
    // Chặn gửi biểu mẫu liên hệ hai lần.
    var form = document.getElementById('hc-form');
    if (form) form.addEventListener('submit', function () {
      if (!form.checkValidity()) return;
      var b = form.querySelector('button[type=submit]');
      if (b) window.setTimeout(function () { b.disabled = true; }, 0);
    });
  });
})();
