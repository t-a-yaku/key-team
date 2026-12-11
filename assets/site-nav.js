/* Хлібні крихти «Головна › Роль › Сторінка».
   Роль береться з того, через яку картку ролі на головній людина прийшла
   (пам'ятається лише в цій вкладці); якщо сторінки немає в маршруті ролі –
   ланка ролі не показується. */
(function () {
  var KEY = 'kt-role';
  var file = location.pathname.split('/').pop() || 'index.html';

  function onIndex() {
    // Запам'ятати роль, з картки якої відкрито модуль чи довідник
    document.querySelectorAll('.role-card[id]').forEach(function (card) {
      var title = card.querySelector('.role-title');
      var pages = Array.prototype.map.call(card.querySelectorAll('a[href]'), function (a) {
        return a.getAttribute('href').split('#')[0];
      });
      card.addEventListener('click', function (e) {
        if (!e.target.closest('a[href]')) return;
        try {
          sessionStorage.setItem(KEY, JSON.stringify({ id: card.id, name: title ? title.textContent.trim() : '', pages: pages }));
        } catch (err) {}
      });
    });

    // Підсвітити в рядку ролей ту роль, картку якої зараз видно
    var links = document.querySelectorAll('.role-switch a[href^="#role-"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-current'); a.removeAttribute('aria-current'); });
        var a = byId[en.target.id];
        if (a) { a.classList.add('is-current'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  function crumbs() {
    var title = document.title.replace(/\s+–\s+Майстерня КЛЮЧ\s*$/, '').trim();
    var role = null;
    try { role = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (err) {}
    if (role && (!role.pages || role.pages.indexOf(file) === -1)) role = null;

    // div з роллю navigation, а не <nav>: стилі сторінок задають «nav a» (великі літери, золото)
    var nav = document.createElement('div');
    nav.className = 'crumbs';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Де ви зараз');
    var ol = document.createElement('ol');
    function item(text, href) {
      var li = document.createElement('li');
      if (href) {
        var a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        li.appendChild(a);
      } else {
        li.textContent = text;
        li.setAttribute('aria-current', 'page');
      }
      ol.appendChild(li);
    }
    item('Головна', 'index.html');
    if (role && role.name) item(role.name, 'index.html#' + role.id);
    item(title);
    nav.appendChild(ol);

    var top = document.querySelector('body > nav');
    if (top) top.insertAdjacentElement('afterend', nav);
    else document.body.insertAdjacentElement('afterbegin', nav);
  }

  function start() {
    if (file === 'index.html') onIndex();
    else crumbs();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
