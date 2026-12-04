// C & J site behaviour: mobile menu, mobile action bar, ZIP check, inquiry steps.
// No framework; every feature degrades to working HTML without this file.
(function () {
  'use strict';

  // ZIP codes served.
  var ZIPS = {
    '76247': 'Northlake and Justin', '76226': 'Northlake and Argyle', '76262': 'Roanoke, Trophy Club and Westlake',
    '75022': 'Flower Mound', '75028': 'Flower Mound', '75077': 'Flower Mound and Highland Village', '75067': 'Lewisville',
    '76092': 'Southlake', '76034': 'Colleyville', '76051': 'Grapevine', '76248': 'Keller', '76244': 'Keller and north Fort Worth',
    '76052': 'Haslet', '76259': 'Ponder'
  };

  // Mobile menu
  var menuBtn = document.querySelector('[data-menu-btn]');
  var mobileNav = document.querySelector('[data-mobile-nav]');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var open = mobileNav.getAttribute('data-open') === 'true';
      mobileNav.setAttribute('data-open', String(!open));
      menuBtn.setAttribute('aria-expanded', String(!open));
    });
  }

  // Services dropdown: click to open, Escape or a click outside closes it.
  document.querySelectorAll('[data-drop]').forEach(function (drop) {
    var btn = drop.querySelector('button');
    var set = function (open) { drop.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!drop.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!drop.contains(e.target)) set(false); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
    drop.addEventListener('focusout', function (e) { if (!drop.contains(e.relatedTarget)) set(false); });
  });

  // Mobile action bar: shown once the hero actions scroll out of view.
  var bar = document.querySelector('[data-action-bar]');
  var heroActions = document.querySelector('[data-hero-actions]');
  if (bar) {
    if (heroActions && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        bar.setAttribute('data-show', String(!entries[0].isIntersecting));
      }).observe(heroActions);
    } else {
      bar.setAttribute('data-show', 'true');
    }
  }

  // ZIP check
  document.querySelectorAll('[data-zip-form]').forEach(function (form) {
    var input = form.querySelector('input');
    var out = form.querySelector('[data-zip-result]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var zip = (input.value || '').replace(/\D/g, '').slice(0, 5);
      if (zip.length !== 5) {
        out.setAttribute('data-state', 'no');
        out.innerHTML = '<span class="dot" aria-hidden="true"></span><span>Enter a 5-digit ZIP code.</span>';
        return;
      }
      var town = ZIPS[zip];
      if (town) {
        out.setAttribute('data-state', 'yes');
        out.innerHTML = '<span class="dot" aria-hidden="true"></span><span><strong>Yes, we work in ' + town + ' (' + zip + ').</strong> ' +
          '<a href="' + (form.getAttribute('data-contact') || '/contact/') + '?zip=' + zip + '">Request a consultation</a> and we will pick up from here.</span>';
      } else {
        out.setAttribute('data-state', 'no');
        out.innerHTML = '<span class="dot" aria-hidden="true"></span><span><strong>' + zip + ' is outside our usual area.</strong> ' +
          'Call us anyway and we will tell you honestly whether we can help.</span>';
      }
    });
  });

  // Inquiry: three steps, contact details last, ZIP carried over from the checker.
  var inq = document.querySelector('[data-inquiry]');
  if (inq) {
    var steps = Array.prototype.slice.call(inq.querySelectorAll('[data-step]'));
    var bar2 = inq.querySelector('[data-progress]');
    var label = inq.querySelector('[data-step-label]');
    var back = inq.querySelector('[data-back]');
    var next = inq.querySelector('[data-next]');
    var submit = inq.querySelector('[data-submit]');
    var err = inq.querySelector('[data-error]');
    var done = document.querySelector('[data-done]');
    var i = 0;
    var params = new URLSearchParams(location.search);
    var zipParam = params.get('zip');
    if (zipParam && /^\d{5}$/.test(zipParam)) { var z = inq.querySelector('#zip'); if (z) z.value = zipParam; }
    // Project picked on the homepage card (or a project link): preselect it.
    var projParam = params.get('project');
    var picked = false;
    if (projParam) {
      inq.querySelectorAll('input[name="project"]').forEach(function (r) { if (r.value === projParam) { r.checked = true; picked = true; } });
    }

    function show(n) {
      i = n;
      steps.forEach(function (s, k) { s.hidden = k !== n; });
      bar2.style.width = ((n + 1) / steps.length * 100) + '%';
      label.textContent = 'Step ' + (n + 1) + ' of ' + steps.length;
      back.hidden = n === 0;
      next.hidden = n === steps.length - 1;
      submit.hidden = n !== steps.length - 1;
      err.textContent = '';
      var first = steps[n].querySelector('legend, h2');
      if (first && n > 0) { first.setAttribute('tabindex', '-1'); first.focus(); }
    }
    function valid(n) {
      var fields = steps[n].querySelectorAll('[required]');
      for (var k = 0; k < fields.length; k++) {
        var f = fields[k];
        if (f.type === 'radio') {
          if (!steps[n].querySelector('input[name="' + f.name + '"]:checked')) { err.textContent = 'Choose one option to continue.'; return false; }
        } else if (!f.checkValidity()) {
          err.textContent = f.getAttribute('data-msg') || 'Please complete this field.';
          f.focus();
          return false;
        }
      }
      return true;
    }
    next.addEventListener('click', function () { if (valid(i)) show(i + 1); });
    back.addEventListener('click', function () { show(i - 1); });
    inq.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valid(i)) return;
      // Sends the request to the form service.
      inq.hidden = true;
      if (done) { done.hidden = false; done.focus(); }
    });
    // Step 2: say plainly when a ZIP is outside the usual area (it can still be sent).
    var zipField = inq.querySelector('#zip'), zipNote = inq.querySelector('[data-zip-note]');
    var checkZip = function () {
      if (!zipField || !zipNote) return;
      var v = zipField.value.replace(/\D/g, '');
      zipNote.textContent = v.length === 5 && !ZIPS[v] ? v + ' is outside our usual area. Send the request anyway and we will tell you honestly whether we can help.' : '';
    };
    if (zipField) { zipField.addEventListener('input', checkZip); checkZip(); }
    // Both answers from the homepage card: open on step 2 so nothing is asked twice.
    show(picked && zipParam && /^\d{5}$/.test(zipParam) ? 1 : 0);
  }

  // Homepage v2: the consultation card answers "do you come to me?" as the ZIP is typed.
  var card = document.querySelector('[data-consult]');
  if (card) {
    var cz = card.querySelector('input[name="zip"]');
    var where = card.querySelector('[data-consult-where]');
    var whereText = card.querySelector('[data-consult-where-text]');
    var idle = whereText.textContent;
    cz.addEventListener('input', function () {
      var v = cz.value.replace(/\D/g, '').slice(0, 5);
      if (v !== cz.value) cz.value = v;
      if (v.length < 5) { where.setAttribute('data-state', 'idle'); whereText.textContent = idle; return; }
      if (ZIPS[v]) { where.setAttribute('data-state', 'yes'); whereText.textContent = 'Yes, we work in ' + ZIPS[v] + ' (' + v + ')'; }
      else { where.setAttribute('data-state', 'no'); whereText.textContent = v + ' is outside our usual area. Call and we will tell you honestly.'; }
    });
    whereText.setAttribute('aria-live', 'polite');
  }

  // Review rail arrows
  var rail = document.querySelector('[data-rail]');
  if (rail) {
    var step = function (dir) { var c = rail.querySelector('figure'); rail.scrollBy({ left: dir * (c ? c.offsetWidth + 20 : 300), behavior: 'smooth' }); };
    var p = document.querySelector('[data-rail-prev]'), n = document.querySelector('[data-rail-next]');
    if (p) p.addEventListener('click', function () { step(-1); });
    if (n) n.addEventListener('click', function () { step(1); });
  }

  // Announcement bar: dismiss for this visit
  var ann = document.querySelector('[data-announce]');
  if (ann) {
    var hide = function () { ann.remove(); document.body.classList.add('no-announce'); };
    try { if (sessionStorage.getItem('cj-announce') === 'off') hide(); } catch (e) {}
    var x = ann.querySelector('[data-announce-close]');
    if (x) x.addEventListener('click', function () { hide(); try { sessionStorage.setItem('cj-announce', 'off'); } catch (e) {} });
  }
})();

// Header: transparent over the hero photo, solid paper once the page scrolls.
(function () {
  var header = document.querySelector('.header');
  if (!header || document.body.classList.contains('page-inner')) return;
  var set = function () { header.classList.toggle('is-solid', window.scrollY > 60); };
  set();
  window.addEventListener('scroll', set, { passive: true });
  var btn = document.querySelector('[data-menu-btn]');
  if (btn) btn.addEventListener('click', function () { if (btn.getAttribute('aria-expanded') === 'true') header.classList.add('is-solid'); else set(); });
})();

// Google reviews: fetched live from Google (Places API) when the section nears the screen.
// Nothing is stored on our side. Without JS, or if Google is unavailable, the static summary and links stay.
(function () {
  var sec = document.querySelector('[data-g-reviews]');
  if (!sec) return;
  var key = sec.getAttribute('data-key'), id = sec.getAttribute('data-place'), started = false;
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function link(href, text) { var a = el('a', null, text); a.href = href; a.rel = 'noopener'; a.target = '_blank'; return a; }
  function stars(n) { var s = el('span', 'stars'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n + ' out of 5 stars'); s.innerHTML = new Array(Math.round(n) + 1).join(STAR); return s; }

  function render(place) {
    if (typeof place.rating === 'number') {
      var r = place.rating.toFixed(1);
      sec.querySelectorAll('[data-rev-rating]').forEach(function (n) { n.textContent = r; });
      var st = sec.querySelector('[data-rev-stars]');
      if (st) { st.setAttribute('aria-label', 'Rated ' + r + ' out of 5'); st.innerHTML = new Array(Math.round(place.rating) + 1).join(STAR); }
    }
    if (place.userRatingCount) sec.querySelectorAll('[data-rev-count]').forEach(function (n) { n.textContent = place.userRatingCount; });
    var revs = place.reviews || [], list = sec.querySelector('[data-rev-list]');
    if (!revs.length || !list) return;
    revs.forEach(function (rv) {
      var a = rv.authorAttribution || {}, li = el('li', 'g-rev__card'), head = el('div', 'g-rev__head'), who = el('div', 'g-rev__who');
      if (a.photoURI) {
        var im = el('img', 'g-rev__avatar'); im.src = a.photoURI; im.alt = ''; im.width = 40; im.height = 40; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer';
        head.appendChild(im);
      }
      who.appendChild(a.uri ? link(a.uri, a.displayName || 'Google user') : el('span', 'g-rev__name', a.displayName || 'Google user'));
      var meta = el('span', 'g-rev__meta');
      if (rv.rating) meta.appendChild(stars(rv.rating));
      if (rv.relativePublishTimeDescription) meta.appendChild(el('span', null, rv.relativePublishTimeDescription));
      who.appendChild(meta); head.appendChild(who); li.appendChild(head);
      if (rv.text) {
        var t = el('p', 'g-rev__text', rv.text); li.appendChild(t);
        requestAnimationFrame(function () {
          if (t.scrollHeight > t.clientHeight + 2) {
            var more = el('button', 'g-rev__more', 'Read more'); more.type = 'button'; more.setAttribute('aria-expanded', 'false');
            more.addEventListener('click', function () { var o = t.classList.toggle('is-open'); more.textContent = o ? 'Show less' : 'Read more'; more.setAttribute('aria-expanded', String(o)); });
            t.after(more);
          }
        });
      }
      var foot = el('p', 'g-rev__links');
      if (rv.googleMapsURI) foot.appendChild(link(rv.googleMapsURI, 'See on Google'));
      if (rv.flagContentURI) foot.appendChild(link(rv.flagContentURI, 'Report review'));
      if (foot.childNodes.length) li.appendChild(foot);
      list.appendChild(li);
    });
    list.hidden = false;
    var note = sec.querySelector('[data-rev-note]'); if (note) note.hidden = false;
    var nav = sec.querySelector('[data-rev-nav]');
    if (nav) {
      var step = function (d) { var c = list.querySelector('.g-rev__card'); list.scrollBy({ left: d * (c ? c.getBoundingClientRect().width + 20 : 320), behavior: 'smooth' }); };
      var sync = function () { nav.hidden = list.scrollWidth <= list.clientWidth + 4; };
      nav.querySelector('[data-rev-prev]').addEventListener('click', function () { step(-1); });
      nav.querySelector('[data-rev-next]').addEventListener('click', function () { step(1); });
      sync(); window.addEventListener('resize', sync, { passive: true });
    }
    sec.classList.add('is-live');
  }

  function go() {
    if (started || !key || !id) return; started = true;
    window.__cjReviews = function () {
      google.maps.importLibrary('places').then(function (lib) {
        var place = new lib.Place({ id: id });
        return place.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'] }).then(function () { render(place); });
      }).catch(function () { /* quota reached or blocked: keep the static summary */ });
    };
    var s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&v=weekly&loading=async&callback=__cjReviews';
    s.async = true;
    document.head.appendChild(s);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: '600px 0px' });
    io.observe(sec);
  } else go();
})();

// Photo hotspots: one open at a time; Escape or a second tap closes.
(function () {
  var btns = document.querySelectorAll('[data-hs]');
  if (!btns.length) return;
  function close(except) { btns.forEach(function (b) { if (b !== except) { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; } }); }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') === 'true';
      close(b); b.setAttribute('aria-expanded', String(!open)); document.getElementById(b.getAttribute('aria-controls')).hidden = open;
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();

// Videos play only while on screen, and never on their own under reduced motion.
(function () {
  var vids = document.querySelectorAll('video[data-autoplay-view]');
  if (!vids.length) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach(function (v) {
    if (still || !('IntersectionObserver' in window)) { v.controls = true; v.preload = 'metadata'; return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { threshold: 0.35 }).observe(v);
  });
})();
