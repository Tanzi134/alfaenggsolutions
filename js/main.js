/* ==========================================================================
   Alfa Engineering Solutions — Interactions (Vanilla JS, no dependencies)
   Modules: header · nav · scroll effects · reveal · counters · hero slider ·
            marquee · modals/lightbox · contact form
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktopMq = window.matchMedia('(min-width: 992px)');

  /* ---------- Header: sticky state, progress, floating buttons, parallax, scrollspy ---------- */
  var header = $('#header');
  var progress = $('#progress');
  var whatsapp = $('#whatsapp');
  var toTop = $('#toTop');
  var heroBg = $('#heroBg');
  var hero = $('#home');

  // Active menu item = current page (set via <body data-page>)
  var currentPage = document.body.getAttribute('data-page');
  $$('[data-spy]').forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('data-spy') === currentPage); });

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      var max = document.documentElement.scrollHeight - window.innerHeight;

      header.classList.toggle('is-scrolled', y > 24);
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      whatsapp.classList.toggle('is-visible', y > 100);
      toTop.classList.toggle('is-visible', y > 700);

      if (!reduceMotion && heroBg && hero && y < hero.offsetHeight) {
        heroBg.style.transform = 'translate3d(0,' + (y * 0.2).toFixed(1) + 'px,0)';
      }

      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Navigation: mobile menu + dropdowns ---------- */
  var burger = $('#burger');
  var nav = $('#nav');
  var dropdownItems = $$('.has-dropdown');

  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    if (!open) dropdownItems.forEach(function (d) { setDropdown(d, false); });
  }
  function setDropdown(item, open) {
    item.classList.toggle('is-open', open);
    var btn = $('.nav__toggle', item);
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });

  dropdownItems.forEach(function (item) {
    var btn = $('.nav__toggle', item);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !item.classList.contains('is-open');
      dropdownItems.forEach(function (d) { setDropdown(d, false); });
      setDropdown(item, willOpen);
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.has-dropdown')) dropdownItems.forEach(function (d) { setDropdown(d, false); });
    if (!desktopMq.matches && !e.target.closest('.nav') && !e.target.closest('#burger')) setMenu(false);
  });
  // Close the mobile menu after choosing any link inside it
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) { setMenu(false); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setMenu(false); dropdownItems.forEach(function (d) { setDropdown(d, false); }); }
  });
  desktopMq.addEventListener('change', function () { setMenu(false); });

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-visible');
        revealIO.unobserve(el);
        var delay = parseFloat(getComputedStyle(el).transitionDelay) || 0;
        window.setTimeout(function () { el.classList.add('is-done'); }, (delay + 0.95) * 1000);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible', 'is-done'); });
  }

  /* ---------- Animated counters ---------- */
  var counters = $$('[data-count]');
  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var duration = 1800;
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { runCounter(entry.target); countIO.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { el.textContent = '0'; countIO.observe(el); });
  }

  /* ---------- Hero slider (cross-fade, captions from the original slides) ---------- */
  var slides = $$('.hero__slide');
  var dotsWrap = $('#heroDots');
  var cards = $$('.hero__card');
  var SLIDE_MS = 6500;
  var slideIndex = 0;
  var slideTimer = null;
  var dots = [];

  if (slides.length) {
    dotsWrap.style.setProperty('--slide-ms', SLIDE_MS + 'ms');
    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero__dot';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', 'Show slide ' + (i + 1));
      b.addEventListener('click', function () { goTo(i); restart(); });
      dotsWrap.appendChild(b);
      dots.push(b);
    });

    var goTo = function (i) {
      slideIndex = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle('is-active', n === slideIndex); });
      dots.forEach(function (d, n) {
        d.classList.remove('is-active');
        d.setAttribute('aria-selected', String(n === slideIndex));
        if (n === slideIndex) { void d.offsetWidth; d.classList.add('is-active'); } // restart fill animation
      });
      cards.forEach(function (card) { card.classList.toggle('is-active', Number(card.getAttribute('data-slide')) === slideIndex); });
    };
    var restart = function () {
      window.clearInterval(slideTimer);
      if (!reduceMotion) slideTimer = window.setInterval(function () { goTo(slideIndex + 1); }, SLIDE_MS);
    };
    cards.forEach(function (card) { card.addEventListener('click', function () { goTo(Number(card.getAttribute('data-slide'))); restart(); }); });
    goTo(0);
    restart();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) window.clearInterval(slideTimer); else restart();
    });
  }

  /* ---------- Brand marquee: duplicate the track for a seamless loop ---------- */
  $$('[data-marquee]').forEach(function (m) {
    var track = $('.marquee__track', m);
    if (reduceMotion) return;
    $$('.logo', track).forEach(function (logo) {
      var clone = logo.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      $('img', clone).setAttribute('alt', '');
      track.appendChild(clone);
    });
  });

  /* ---------- Modals: product details, video, lightbox ---------- */
  var openCount = 0;
  function lockScroll(lock) { document.documentElement.style.overflow = lock ? 'hidden' : ''; }

  function openDialog(dlg) {
    if (!dlg || dlg.open) return;
    // Lazy-load embedded iframes only when the dialog is opened
    $$('iframe[data-src]', dlg).forEach(function (f) { if (!f.getAttribute('src')) f.setAttribute('src', f.getAttribute('data-src')); });
    dlg.showModal();
    var body = $('.modal__body', dlg);
    if (body) body.scrollTop = 0;
    openCount++; lockScroll(true);
  }
  function closeDialog(dlg) { if (dlg && dlg.open) dlg.close(); }

  $$('dialog.modal').forEach(function (dlg) {
    dlg.addEventListener('close', function () {
      openCount = Math.max(0, openCount - 1);
      if (!openCount) lockScroll(false);
      // Stop any playing media
      $$('video', dlg).forEach(function (v) { v.pause(); });
      $$('iframe[src]', dlg).forEach(function (f) { f.removeAttribute('src'); });
    });
    // Click on the backdrop (the dialog itself, outside the panel) closes it
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  });

  document.addEventListener('click', function (e) {
    var openBtn = e.target.closest('[data-modal-open]');
    if (openBtn) {
      e.preventDefault();
      setMenu(false);
      openDialog(document.getElementById(openBtn.getAttribute('data-modal-open')));
      return;
    }
    var closeBtn = e.target.closest('[data-close]');
    if (closeBtn) { closeDialog(closeBtn.closest('dialog')); return; }

    var closeLink = e.target.closest('[data-close-link]');
    if (closeLink) {
      e.preventDefault();
      closeDialog(closeLink.closest('dialog'));
      var target = document.querySelector(closeLink.getAttribute('href'));
      if (target) window.setTimeout(function () { target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); }, 60);
      return;
    }

    var lb = e.target.closest('[data-lightbox]');
    if (lb) {
      var img = $('#lightboxImg');
      var thumb = $('img', lb);
      img.src = lb.getAttribute('data-lightbox');
      img.alt = thumb ? thumb.alt : '';
      openDialog($('#lightbox'));
    }
  });

  // Video modal: set the source only on demand so the page stays fast
  var videoModal = $('#videoModal');
  var introVideo = $('#introVideo');
  $$('[data-video-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!introVideo.getAttribute('src')) introVideo.setAttribute('src', introVideo.getAttribute('data-src'));
      openDialog(videoModal);
      var p = introVideo.play();
      if (p && p.catch) p.catch(function () { /* autoplay blocked: user can press play */ });
    });
  });

  /* ---------- Contact form: validation + mailto hand-off ---------- */
  var form = $('#contactForm');
  var statusEl = $('#formStatus');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = String(data.get('name') || '').trim();
      var email = String(data.get('email') || '').trim();
      var phone = String(data.get('phone') || '').trim();
      var subject = String(data.get('subject') || '').trim();
      var message = String(data.get('message') || '').trim();

      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      var phoneOk = /^[+()\-\s\d]{7,}$/.test(phone);
      $$('input', form).forEach(function (i) { i.classList.remove('is-invalid'); });
      var firstBad = null;
      function flag(id) { var el = $(id); el.classList.add('is-invalid'); if (!firstBad) firstBad = el; }
      if (!name) flag('#f-name');
      if (!emailOk) flag('#f-email');
      if (!phoneOk) flag('#f-phone');

      if (firstBad) {
        statusEl.className = 'form__status is-error';
        statusEl.textContent = 'Please complete the highlighted fields with valid details.';
        firstBad.focus();
        return;
      }
      var body = 'Name: ' + name + '\nEmail: ' + email + '\nPhone: ' + phone + '\n\n' + message;
      var href = 'mailto:sales@alfaenggsolutions.com?subject=' + encodeURIComponent(subject || 'Enquiry from website') + '&body=' + encodeURIComponent(body);
      statusEl.className = 'form__status is-ok';
      statusEl.textContent = 'Thank you, ' + name + '. Your email app will open to send this message.';
      window.location.href = href;
      form.reset();
    });
    form.addEventListener('input', function (e) { if (e.target.classList) e.target.classList.remove('is-invalid'); });
  }
})();
