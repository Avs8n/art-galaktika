(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Шапка при скролле ---------- */
  const header = $('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Мобильное меню ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const toggleMenu = (open) => {
    const isOpen = open ?? !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };
  burger.addEventListener('click', () => toggleMenu());
  $$('a, button', nav).forEach((el) => el.addEventListener('click', () => toggleMenu(false)));

  /* ---------- Активный пункт меню ---------- */
  const links = $$('.nav a[href^="#"]');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));

  /* ---------- Появление при скролле ---------- */
  const groups = new Map();
  $$('.reveal').forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    groups.set(parent, i + 1);
    el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---------- Фильтр номеров ---------- */
  $$('.filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.filter').forEach((b) => b.classList.toggle('is-active', b === btn));
      const f = btn.dataset.filter;
      $$('.room').forEach((room) => {
        const show = f === 'all' || room.dataset.cat.split(' ').includes(f);
        room.classList.toggle('is-hidden', !show);
        if (show) room.classList.add('is-in');
      });
    });
  });

  /* ---------- Даты по умолчанию ---------- */
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 864e5);
  $$('input[type="date"]').forEach((inp) => {
    inp.min = iso(today);
    if (inp.name === 'in') inp.value = iso(today);
    if (inp.name === 'out') inp.value = iso(tomorrow);
  });
  // выезд не раньше заезда
  $$('form').forEach((form) => {
    const din = $('input[name="in"]', form);
    const dout = $('input[name="out"]', form);
    if (!din || !dout) return;
    din.addEventListener('change', () => {
      const next = new Date(new Date(din.value).getTime() + 864e5);
      dout.min = iso(next);
      if (!dout.value || dout.value <= din.value) dout.value = iso(next);
    });
  });

  /* ---------- Модалка бронирования ---------- */
  const modal = $('#bookModal');
  const roomSelect = $('#roomSelect');
  let lastFocus = null;
  const show = (m) => {
    lastFocus = document.activeElement;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const openModal = (room) => {
    const opt = room && [...roomSelect.options].find((o) => o.text === room);
    roomSelect.value = opt ? opt.value : '';
    show(modal);
    setTimeout(() => $('input[name="name"]', modal).focus({ preventScroll: true }), 300);
  };
  const closeModal = () => {
    const open = $$('.modal.is-open');
    if (!open.length) return;
    open.forEach((m) => { m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); });
    document.body.style.overflow = '';
    lastFocus && lastFocus.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-book]');
    if (b) { e.preventDefault(); openModal(b.dataset.book); }
    if (e.target.closest('[data-close]')) closeModal();
  });

  /* ---------- Лайтбокс ---------- */
  const lb = $('#lightbox');
  const lbImg = $('img', lb);
  const lbCount = $('.lightbox__count', lb);
  let gallery = [], gi = 0;
  const showLb = () => {
    lbImg.src = gallery[gi];
    lbCount.textContent = gallery.length > 1 ? `${gi + 1} / ${gallery.length}` : '';
    $$('.lightbox__nav', lb).forEach((n) => (n.hidden = gallery.length < 2));
  };
  $$('[data-gallery]').forEach((el) => {
    el.addEventListener('click', () => {
      gallery = el.dataset.gallery.split(',');
      gi = 0;
      lbImg.alt = $('img', el).alt;
      showLb();
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
    });
  });
  const closeLb = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); };
  const step = (d) => { gi = (gi + d + gallery.length) % gallery.length; showLb(); };
  lb.addEventListener('click', (e) => {
    if (e.target.closest('[data-lb-prev]')) return step(-1);
    if (e.target.closest('[data-lb-next]')) return step(1);
    if (e.target === lb || e.target.closest('[data-lb-close]')) closeLb();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeLb(); if (nav.classList.contains('is-open')) toggleMenu(false); }
    if (lb.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    }
  });

  /* ---------- Маска телефона ---------- */
  $$('input[type="tel"]').forEach((inp) => {
    const fmt = (v) => {
      let d = v.replace(/\D/g, '');
      if (!d) return '';
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      let out = '+7';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 4) out += ')';
      if (d.length > 4) out += ' ' + d.slice(4, 7);
      if (d.length > 7) out += '-' + d.slice(7, 9);
      if (d.length > 9) out += '-' + d.slice(9, 11);
      return out;
    };
    inp.addEventListener('input', () => { inp.value = fmt(inp.value); inp.classList.remove('is-invalid'); });
    inp.addEventListener('focus', () => { if (!inp.value) inp.value = '+7 '; });
    inp.addEventListener('blur', () => { if (inp.value.replace(/\D/g, '').length <= 1) inp.value = ''; });
  });

  /* ---------- Уведомление ---------- */
  const toast = $('#toast');
  let tt;
  const notify = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-show');
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove('is-show'), 4500);
  };

  /* ---------- Отправка форм ----------
     ВНИМАНИЕ: сейчас заявки никуда не отправляются.
     Подключите обработчик (PHP-скрипт, Telegram-бот, CRM) в функции send(). */
  const send = async (type, data) => {
    // пример: await fetch('/send.php', { method: 'POST', body: JSON.stringify({ type, ...data }) });
    console.info('[Заявка]', type, data);
    return true;
  };

  $$('form[data-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = form.dataset.form;

      // быстрый поиск без TravelLine → открываем модалку с выбранными датами
      if (type === 'quick') {
        const fin = $('input[name="in"]', form).value;
        const fout = $('input[name="out"]', form).value;
        openModal();
        $('input[name="in"]', modal).value = fin;
        $('input[name="out"]', modal).value = fout;
        $('input[name="comment"]', modal).value = 'Гостей: ' + $('select[name="guests"]', form).value;
        return;
      }

      const tel = $('input[type="tel"]', form);
      if (tel && tel.value.replace(/\D/g, '').length < 11) {
        tel.classList.add('is-invalid');
        tel.focus();
        notify('Пожалуйста, укажите телефон полностью');
        return;
      }
      const data = Object.fromEntries(new FormData(form).entries());
      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      await send(type, data);
      btn.disabled = false;
      form.reset();
      if (type === 'booking') closeModal();
      notify(type === 'job'
        ? 'Спасибо! Мы свяжемся с вами, как только появится подходящая вакансия.'
        : 'Спасибо! Заявка принята — мы перезвоним вам в ближайшее время.');
    });
  });

  /* ---------- TravelLine: скрыть запасную форму, если модуль загрузился ---------- */
  const tlBox = $('#tl-search-form');
  if (tlBox) {
    new MutationObserver(() => {
      if (tlBox.children.length) $('#booking').classList.add('tl-loaded');
    }).observe(tlBox, { childList: true });
  }

  /* ---------- Год ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
