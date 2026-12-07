// התנהגות האתר: תפריט, כרטיסים בתלת־מימד, כרטיס ביקור, טופס יצירת קשר ונגישות.
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;

  /* האתר לא אמור להופיע בתוך מסגרת של אתר אחר. אם זה קורה, הדף מוסתר ומנסה לצאת מהמסגרת */
  if (window.top !== window.self && location.hostname.replace(/^www\./, '') === __SITE_HOST__) {
    var sameSite = false;
    try { sameSite = window.top.location.hostname === location.hostname; } catch (e) {}
    if (!sameSite) {
      root.hidden = true;
      try { window.top.location = window.self.location.href; } catch (e) {}
      return;
    }
  }
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function still() { return reduced.matches || root.classList.contains('a11y-still'); }

  /* ההדמיה התלת־ממדית נטענת אחרי שהדף עצמו מוכן, ורק במכשיר עם האצה גרפית אמיתית */
  var heroCanvas = $('[data-hero-src]');
  if (heroCanvas) {
    var hasGpu = function () {
      try {
        var c = doc.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return false;
        var dbg = gl.getExtension('WEBGL_debug_renderer_info');
        var name = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
        return !/swiftshader|llvmpipe|software|basic render/i.test(name);
      } catch (e) { return false; }
    };
    var loadHero = function () {
      if (!hasGpu()) { root.classList.add('no-webgl'); return; }
      var sc = doc.createElement('script'); sc.src = heroCanvas.getAttribute('data-hero-src'); sc.async = true; doc.body.appendChild(sc);
    };
    var whenIdle = function () { if ('requestIdleCallback' in window) requestIdleCallback(loadHero, { timeout: 1500 }); else setTimeout(loadHero, 300); };
    if (doc.readyState === 'complete') whenIdle(); else window.addEventListener('load', whenIdle);
  }

  /* כניסה רכה של אלמנטים בזמן גלילה */
  if ('IntersectionObserver' in window && !still()) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el);
        el.classList.add('is-in');
        setTimeout(function () { el.classList.remove('rv', 'is-in'); el.style.transitionDelay = ''; }, 1400);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.section__head, .photo, .tag, .track, .post, .steps li, .faq details, .check__list li, .check__result, .about__text, .bcard-wrap, .contact__info, .form, .service, .cta-band__row').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return; // מה שכבר על המסך נשאר גלוי
      var sibs = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.transitionDelay = Math.min(sibs, 5) * 70 + 'ms';
      el.classList.add('rv');
      io.observe(el);
    });
  }

  /* פס התקדמות בגלילה וצל לכותרת העליונה */
  var headerEl = $('.site-header'), ticking = false;
  var onScroll = function () {
    ticking = false;
    var max = doc.documentElement.scrollHeight - window.innerHeight;
    root.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    if (headerEl) headerEl.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* תפריט נייד */
  var toggle = $('.nav-toggle'), nav = $('#site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus();
      }
    });
  }

  /* הטיה בתלת־מימד לפי מיקום העכבר */
  function tilt(el, target, max) {
    el.addEventListener('pointermove', function (e) {
      if (still() || e.pointerType === 'touch') return;
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      target.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
      target.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
      target.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
      target.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () {
      target.style.setProperty('--ry', '0deg'); target.style.setProperty('--rx', '0deg');
    });
  }
  $$('.tag').forEach(function (el) { tilt(el, $('.tag__body', el), 14); });
  $$('.photo, .track').forEach(function (el) { tilt(el, el, 5); });

  /* כרטיס ביקור מתהפך */
  $$('.bcard').forEach(function (card) {
    tilt(card, $('.bcard__inner', card), 16);
    card.addEventListener('click', function () {
      card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });

  /* העתקה ללוח */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy'), label = btn.textContent;
      var done = function () { btn.textContent = 'הועתק'; setTimeout(function () { btn.textContent = label; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(); });
      } else { fallback(); }
      function fallback() {
        var v = btn.parentNode.querySelector('.v');
        if (!v) return;
        var range = doc.createRange(); range.selectNodeContents(v);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      }
    });
  });

  /* בלוג: חיפוש וסינון לפי נושא */
  var bar = $('[data-blog-filter]');
  if (bar) {
    var q = $('#blog-q'), pills = $$('.pill', bar), cards = $$('[data-blog-list] .post'), empty = $('[data-blog-empty]'), count = $('[data-blog-count]'), cat = '';
    var norm = function (t) { return (t || '').toLowerCase().replace(/["'״׳־-]/g, ' ').replace(/\s+/g, ' ').trim(); };
    var texts = cards.map(function (c) { return norm(c.textContent); });
    var applyFilter = function () {
      var words = norm(q.value).split(' ').filter(Boolean), shown = 0;
      cards.forEach(function (c, i) {
        var ok = (!cat || c.getAttribute('data-cat') === cat) && words.every(function (w) { return texts[i].indexOf(w) !== -1; });
        c.hidden = !ok; if (ok) shown += 1;
      });
      empty.hidden = shown !== 0;
      count.textContent = shown === cards.length ? cards.length + ' מאמרים' : 'מוצגים ' + shown + ' מתוך ' + cards.length + ' מאמרים';
    };
    q.addEventListener('input', applyFilter);
    pills.forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.getAttribute('data-cat');
        pills.forEach(function (o) { var on = o === b; o.classList.toggle('is-on', on); o.setAttribute('aria-pressed', String(on)); });
        applyFilter();
      });
    });
    applyFilter();
  }

  /* בדיקה עצמית */
  var check = $('[data-check]');
  if (check) {
    var boxes = $$('input[type="checkbox"]', check), score = $('[data-check-score]', check), title = $('[data-check-title]', check), text = $('[data-check-text]', check);
    var update = function () {
      var n = boxes.filter(function (b) { return b.checked; }).length, total = boxes.length;
      score.textContent = n + '/' + total;
      var ring = $('[data-check-ring]', check);
      if (ring) ring.style.strokeDashoffset = String(100 - (n / total) * 100);
      if (n === total) {
        title.textContent = 'נראה שהבסיס מכוסה';
        text.textContent = 'סימנתם את כל הסעיפים. ביקורת חיצונית אחת לשנה עוזרת לוודא שגם בשטח הדברים נראים כמו על הנייר.';
      } else if (n >= total - 2) {
        title.textContent = 'כמעט שם, נשארו פערים';
        text.textContent = 'כל סעיף שלא סומן הוא נקודה שכדאי לבדוק. בשיחה קצרה נמפה מה חסר ומה דחוף.';
      } else {
        title.textContent = 'יש פערים שכדאי לסגור';
        text.textContent = 'הסעיפים שלא סומנו עלולים להיות חשיפה בטיחותית ומשפטית. אפשר להתחיל מסיור במקום ומיפוי מסודר.';
      }
    };
    boxes.forEach(function (b) { b.addEventListener('change', update); });
    update();
  }

  /* טופס יצירת קשר */
  var form = $('#contact-form');
  if (form) {
    var wa = $('[data-send="whatsapp"]', form), mail = $('[data-send="email"]', form), submit = $('[data-send="form"]', form), status = $('#form-status');
    var endpoint = form.getAttribute('data-endpoint') || '';
    var fields = {
      name: $('#cf-name'), phone: $('#cf-phone'), email: $('#cf-email'),
      company: $('#cf-company'), topic: $('#cf-topic'), message: $('#cf-message')
    };
    var rules = {
      name: function (v) { return v.trim().length >= 2 ? '' : 'נא למלא שם מלא'; },
      phone: function (v) { return /^[0-9+\-\s()]{9,15}$/.test(v.trim()) ? '' : 'נא למלא מספר טלפון תקין, לדוגמה 050-1234567'; },
      email: function (v) { return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'כתובת המייל אינה תקינה'; }
    };
    var compose = function () {
      var lines = ['שלום ' + form.getAttribute('data-owner') + ', פנייה מהאתר:'];
      lines.push('שם: ' + fields.name.value.trim());
      lines.push('טלפון: ' + fields.phone.value.trim());
      if (fields.email.value.trim()) lines.push('מייל: ' + fields.email.value.trim());
      if (fields.company.value.trim()) lines.push('חברה: ' + fields.company.value.trim());
      if (fields.topic.value) lines.push('נושא: ' + fields.topic.value);
      if (fields.message.value.trim()) lines.push('', fields.message.value.trim());
      return lines.join('\n');
    };
    var refresh = function () {
      var body = compose();
      if (wa) wa.href = 'https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(body);
      if (mail) mail.href = 'mailto:' + form.getAttribute('data-email') + '?subject=' + encodeURIComponent('פנייה מהאתר: ' + (fields.topic.value || 'ייעוץ בטיחות')) + '&body=' + encodeURIComponent(body);
    };
    var validate = function () {
      var first = null;
      Object.keys(rules).forEach(function (k) {
        var msg = rules[k](fields[k].value), err = $('#cf-' + k + '-err');
        fields[k].setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (err) err.textContent = msg;
        if (msg && !first) first = fields[k];
      });
      if (first) first.focus();
      return !first;
    };
    form.addEventListener('input', refresh);
    form.addEventListener('change', refresh);
    [wa, mail].forEach(function (a) {
      if (!a) return;
      a.addEventListener('click', function (e) {
        refresh();
        if (!validate()) { e.preventDefault(); return; }
        status.hidden = false; status.classList.remove('is-error');
        status.textContent = a === wa
          ? 'הפנייה נפתחת בוואטסאפ. נשאר רק ללחוץ שם על "שליחה".'
          : 'הפנייה נפתחת בתוכנת המייל שלכם. נשאר רק ללחוץ שם על "שליחה".';
      });
    });
    if (endpoint && submit) {
      submit.hidden = false;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validate()) return;
        submit.disabled = true;
        fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
          .then(function (r) { if (!r.ok) throw new Error(String(r.status)); })
          .then(function () {
            status.hidden = false; status.classList.remove('is-error');
            status.textContent = 'הפנייה נשלחה. נחזור אליכם בהקדם.';
            form.reset(); refresh();
          })
          .catch(function () {
            status.hidden = false; status.classList.add('is-error');
            status.textContent = 'השליחה לא הצליחה. אפשר לשלוח את הפנייה בוואטסאפ או להתקשר.';
          })
          .then(function () { submit.disabled = false; });
      });
    } else {
      form.addEventListener('submit', function (e) { e.preventDefault(); if (wa) wa.click(); });
    }
    refresh();
  }

  /* תפריט נגישות */
  var fab = $('#a11y-toggle'), panel = $('#a11y-panel');
  var prefs = { font: 0, contrast: false, still: false, links: false };
  try { var saved = JSON.parse(store.get('a11y') || 'null'); if (saved) prefs = Object.assign(prefs, saved); } catch (e) {}
  function apply() {
    root.classList.toggle('a11y-font-1', prefs.font === 1);
    root.classList.toggle('a11y-font-2', prefs.font === 2);
    root.classList.toggle('a11y-contrast', !!prefs.contrast);
    root.classList.toggle('a11y-still', !!prefs.still);
    root.classList.toggle('a11y-links', !!prefs.links);
    if (panel) {
      $$('[data-a11y]', panel).forEach(function (b) {
        var k = b.getAttribute('data-a11y');
        if (k === 'font') { b.setAttribute('aria-pressed', String(prefs.font > 0)); b.textContent = ['הגדלת טקסט', 'טקסט מוגדל (לחצו להגדלה נוספת)', 'טקסט גדול מאוד (לחצו לאיפוס)'][prefs.font]; }
        else if (k !== 'reset') b.setAttribute('aria-pressed', String(!!prefs[k]));
      });
    }
    store.set('a11y', JSON.stringify(prefs));
    window.dispatchEvent(new Event('a11y:change'));
  }
  if (fab && panel) {
    fab.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      fab.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) { var b = $('button', panel); if (b) b.focus(); }
    });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a11y]'); if (!b) return;
      var k = b.getAttribute('data-a11y');
      if (k === 'font') prefs.font = (prefs.font + 1) % 3;
      else if (k === 'reset') prefs = { font: 0, contrast: false, still: false, links: false };
      else prefs[k] = !prefs[k];
      apply();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.focus(); }
    });
  }
  apply();
})();
