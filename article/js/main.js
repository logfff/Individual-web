/* =========================================================
   MIRROR / interaction
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealEls = document.querySelectorAll('.reveal');

  // Scroll reveal: each element is revealed once when it enters the viewport.
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  // Reading progress + active chapter indicator.
  var bar = document.getElementById('progressBar');
  var railItems = Array.prototype.slice.call(document.querySelectorAll('.rail-item'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var ticking = false;

  function updateScrollState() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var progress = max > 0 ? window.scrollY / max : 0;
    if (bar) bar.style.width = (progress * 100).toFixed(2) + '%';

    var viewportMid = window.scrollY + window.innerHeight * 0.48;
    var activeIndex = 0;
    panels.forEach(function (panel, index) {
      if (viewportMid >= panel.offsetTop) activeIndex = index;
    });
    railItems.forEach(function (item, index) {
      var active = index === activeIndex;
      item.classList.toggle('is-active', active);
      if (active) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    });
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollState);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });
  updateScrollState();

  // Gentle parallax for the orbit graphics.
  if (!reduceMotion) {
    var rings = document.querySelectorAll('.ring');
    var parallaxTicking = false;
    window.addEventListener('scroll', function () {
      if (parallaxTicking) return;
      parallaxTicking = true;
      window.requestAnimationFrame(function () {
        rings.forEach(function (ring) {
          var rect = ring.parentElement.getBoundingClientRect();
          var offset = (rect.top / Math.max(window.innerHeight, 1)) * 24;
          ring.style.setProperty('--parallax-y', offset.toFixed(1) + 'px');
          ring.style.transform = 'translate(-50%, calc(-50% + var(--parallax-y)))';
        });
        parallaxTicking = false;
      });
    }, { passive: true });
  }

  // Quiet particle field. The canvas scales for high-DPI screens.
  var canvas = document.getElementById('particles');
  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    if (ctx) {
      var width = 0, height = 0, points = [], mouseX = 0, mouseY = 0;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);

      function resizeCanvas() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var count = Math.min(105, Math.floor(width * height / 14500));
        points = [];
        for (var i = 0; i < count; i++) {
          points.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: Math.random() * 1.05 + .25,
            vx: (Math.random() - .5) * .105,
            vy: (Math.random() - .5) * .105,
            alpha: Math.random() * .28 + .1
          });
        }
      }

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas, { passive: true });
      window.addEventListener('mousemove', function (event) {
        mouseX = (event.clientX / Math.max(width, 1) - .5) * 9;
        mouseY = (event.clientY / Math.max(height, 1) - .5) * 9;
      }, { passive: true });

      var animationId = null;
      function drawParticles() {
        ctx.clearRect(0, 0, width, height);
        for (var i = 0; i < points.length; i++) {
          var point = points[i];
          point.x += point.vx;
          point.y += point.vy;
          if (point.x < 0) point.x = width;
          if (point.x > width) point.x = 0;
          if (point.y < 0) point.y = height;
          if (point.y > height) point.y = 0;
          ctx.beginPath();
          ctx.arc(point.x + mouseX * point.radius, point.y + mouseY * point.radius, point.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(217,189,114,' + point.alpha.toFixed(3) + ')';
          ctx.fill();
        }
        for (var a = 0; a < points.length; a++) {
          for (var b = a + 1; b < points.length; b++) {
            var dx = points[a].x - points[b].x;
            var dy = points[a].y - points[b].y;
            var distanceSquared = dx * dx + dy * dy;
            if (distanceSquared < 8500) {
              ctx.beginPath();
              ctx.moveTo(points[a].x, points[a].y);
              ctx.lineTo(points[b].x, points[b].y);
              ctx.strokeStyle = 'rgba(190,205,203,' + (0.045 * (1 - distanceSquared / 8500)).toFixed(3) + ')';
              ctx.stroke();
            }
          }
        }
        animationId = window.requestAnimationFrame(drawParticles);
      }

      // Stop drawing in background tabs to avoid wasting resources.
      document.addEventListener('visibilitychange', function () {
        if (document.hidden && animationId !== null) {
          window.cancelAnimationFrame(animationId);
          animationId = null;
        } else if (!document.hidden && animationId === null) {
          animationId = window.requestAnimationFrame(drawParticles);
        }
      });
      drawParticles();
    }
  }

  // Background music: try audible autoplay first (works on frequently-visited
  // sites), fall back to muted autoplay + unmute on first gesture if blocked.
  var bgm = document.getElementById('bgm');
  var audioToggle = document.getElementById('audioToggle');
  if (bgm && audioToggle) {
    var unmuted = false;
    function armUnmuteOnGesture() {
      function unmuteOnGesture(e) {
        if (!bgm.muted) { document.removeEventListener('pointerdown', unmuteOnGesture); return; }
        // Clicking the toggle is handled by its own click listener.
        if (e && e.target && audioToggle.contains(e.target)) return;
        bgm.muted = false;
        document.removeEventListener('pointerdown', unmuteOnGesture);
        document.removeEventListener('keydown', unmuteOnGesture);
        document.removeEventListener('wheel', unmuteOnGesture);
      }
      document.addEventListener('pointerdown', unmuteOnGesture, { passive: true });
      document.addEventListener('keydown', unmuteOnGesture);
      document.addEventListener('wheel', unmuteOnGesture, { passive: true });
    }

    var auto = bgm.play();
    if (auto && auto.then) {
      auto.then(function () { unmuted = true; }).catch(function () {
        // Audible autoplay blocked: keep it playing muted, reveal on gesture.
        bgm.muted = true;
        var retry = bgm.play();
        if (retry && retry.catch) retry.catch(function () {});
        armUnmuteOnGesture();
      });
    } else {
      unmuted = true; // older browsers: play() returned undefined, assume started.
    }

    // Manual toggle.
    audioToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (bgm.paused) {
        bgm.muted = false; unmuted = true;
        var pr = bgm.play();
        if (pr && pr.catch) pr.catch(function () {});
      } else {
        bgm.pause();
      }
    });
    bgm.addEventListener('play', function () {
      audioToggle.classList.add('playing');
      audioToggle.setAttribute('aria-pressed', 'true');
      audioToggle.setAttribute('aria-label', '暂停背景音乐');
      var lb = audioToggle.querySelector('.audio-label');
      if (lb) lb.textContent = 'MUSIC';
    });
    bgm.addEventListener('pause', function () {
      audioToggle.classList.remove('playing');
      audioToggle.setAttribute('aria-pressed', 'false');
      audioToggle.setAttribute('aria-label', '播放背景音乐');
      var lb = audioToggle.querySelector('.audio-label');
      if (lb) lb.textContent = 'SOUND';
    });
  }

  // Native anchor navigation, with reduced-motion preference respected.
  railItems.forEach(function (item) {
    item.addEventListener('click', function (event) {
      var target = document.querySelector(item.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', item.getAttribute('href'));
      }
    });
  });
})();
