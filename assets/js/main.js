/* ============================================================
   SIEZZZTA STREAM — Interacciones
   ============================================================ */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {

    /* ---------- Año dinámico ---------- */
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    /* ---------- Header al hacer scroll ---------- */
    var header = document.getElementById('header');
    var toTop = document.getElementById('toTop');

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle('scrolled', y > 24);
      if (toTop) toTop.classList.toggle('show', y > 600);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- Menú móvil ---------- */
    var nav = document.getElementById('nav');
    var toggle = document.getElementById('navToggle');

    function closeNav() {
      if (!nav || !toggle) return;
      nav.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
      });

      nav.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', closeNav);
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeNav();
      });
    }

    /* ---------- Reveal on scroll ---------- */
    var revealEls = document.querySelectorAll('.reveal');

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var delay = parseInt(el.getAttribute('data-delay') || '0', 10);
          setTimeout(function () { el.classList.add('visible'); }, delay);
          io.unobserve(el);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('visible'); });
    }

    /* ---------- Contadores animados ---------- */
    var counters = document.querySelectorAll('[data-count]');
    var subsEl = document.getElementById('statSubs');
    var subsValue = 0;

    /* Suscriptores en vivo: el endpoint lee el canal de YouTube y cachea 30 min.
       Si se obtiene el dato después de la animación, se actualiza el número final. */
    if (subsEl && 'fetch' in window) {
      fetch('api/suscriptores.php', { headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !(d.subscribers > 0)) return;
          subsValue = d.subscribers;
          subsEl.setAttribute('data-count', String(subsValue));
          if (subsEl.getAttribute('data-animated') === '1') {
            subsEl.textContent = subsValue.toLocaleString('es-AR') + '+';
          }
        })
        .catch(function () {});
    }

    function animateCounter(el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      var duration = 1500;
      var start = performance.now();

      function step(now) {
        var p = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = Math.round(target * eased).toLocaleString('es-AR');
        if (p < 1) requestAnimationFrame(step);
        else {
          el.textContent = target.toLocaleString('es-AR') + '+';
          el.setAttribute('data-animated', '1');
        }
      }
      requestAnimationFrame(step);
    }

    if (counters.length && 'IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          cio.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      counters.forEach(function (c) { cio.observe(c); });
    } else {
      counters.forEach(function (c) {
        c.textContent = (parseInt(c.getAttribute('data-count'), 10) || 0).toLocaleString('es-AR') + '+';
      });
    }

    /* ---------- Radio en vivo ---------- */
    var radioBtn = document.getElementById('radioBtn');
    var radioAudio = document.getElementById('radioAudio');

    if (radioBtn && radioAudio) {
      var radioLabel = radioBtn.querySelector('.radio-label');

      function setRadioState(playing) {
        radioBtn.classList.toggle('playing', playing);
        radioBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        if (radioLabel) radioLabel.textContent = playing ? 'Escuchando en vivo' : 'Escuchar la radio';
      }

      radioBtn.addEventListener('click', function () {
        if (radioAudio.paused) {
          radioAudio.play().then(function () {
            setRadioState(true);
          }).catch(function () {
            setRadioState(false);
          });
        } else {
          radioAudio.pause();
          setRadioState(false);
        }
      });

      radioAudio.addEventListener('playing', function () { setRadioState(true); });
      radioAudio.addEventListener('pause', function () { setRadioState(false); });
      radioAudio.addEventListener('error', function () { setRadioState(false); });
    }

  });
})();
