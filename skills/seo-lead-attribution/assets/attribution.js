/*
 * Lead attribution: where each lead comes from, on which page, after which button.
 * First-party, no dependency, no server, no third party call. MIT, https://sorank.com
 *
 * Install, on every page, in the <head>:
 *   <script src="/attribution.js" defer
 *     data-consent="required"
 *     data-domains="calendly.com,buy.stripe.com"></script>
 *
 * Tag managers and script optimizers may strip data- attributes. Same settings, set before the script:
 *   window.leadAttributionConfig = { consent: 'required', domains: 'calendly.com', addFields: 'yes' }
 *
 * data-consent   "required" (default): nothing is stored until leadAttribution.grant() is called
 *                by the consent banner. Until then only the current page is known.
 *                "not-required": stores at once. The site owner decides this in writing, not the installer.
 * data-domains   outside tools that read UTM parameters (booking, checkout, hosted forms).
 *                Links to them receive the UTM of the visitor's source. Never list your own site.
 * data-days      lifetime of the cookie, 390 by default.
 * data-ignore    extra referrers that are a step of your own funnel, not a source (payment, login).
 * data-add-fields  "no": only fill the fields that exist in the form, never add one.
 *
 * Every lead form (a form with an email field, a phone field or a textarea) receives the fields below.
 * If a field with that name, id or class already exists in the form, it is filled; otherwise it is added.
 * Opt out: <form data-attribution="off">. Force: <form data-attribution="on">.
 *
 * API: leadAttribution.get() returns the fields (for forms sent by fetch), .grant(), .revoke(), .fill()
 */
(function () {
  'use strict';
  if (window.leadAttribution) return;

  var me = document.currentScript || document.querySelector('script[data-lead-attribution]');
  var config = window.leadAttributionConfig || {};
  function opt(name, fallback) {
    var key = name.replace(/-(\w)/g, function (_, c) { return c.toUpperCase(); });
    return String(config[key] || (me && me.getAttribute('data-' + name)) || fallback);
  }
  function list(value) {
    return value.toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  var COOKIE = 'lead_attribution';
  var DAYS = parseInt(opt('days', '390'), 10) || 390;
  var DOMAINS = list(opt('domains', ''));
  var IGNORE = list(opt('ignore', '')).concat([
    'accounts.google.com', 'appleid.apple.com', 'login.microsoftonline.com',
    'checkout.stripe.com', 'buy.stripe.com', 'paypal.com', 'pay.google.com'
  ]);
  var FIELDS = [
    'attr_first_source', 'attr_first_medium', 'attr_first_campaign', 'attr_first_content', 'attr_first_term',
    'attr_first_page', 'attr_first_referrer', 'attr_first_date',
    'attr_last_source', 'attr_last_medium', 'attr_last_campaign', 'attr_last_content', 'attr_last_term',
    'attr_last_page', 'attr_last_date',
    'attr_form_page', 'attr_button', 'attr_button_page', 'attr_pages', 'attr_click_id', 'attr_summary'
  ];
  var ADD = opt('add-fields', 'yes') !== 'no';
  var mayStore = opt('consent', 'required') === 'not-required';

  /* ---------- helpers ---------- */

  function hasEmail(text) {
    for (var i = 0; i < 3; i++) { // also when encoded once or twice
      if (/[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+/.test(text)) return true;
      try { text = decodeURIComponent(text); } catch (e) { return false; }
    }
    return false;
  }
  // Values end up in emails, CRMs and spreadsheets: short, one line, no email address, no formula.
  function clean(value, max) {
    var v = String(value == null ? '' : value).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ')
      .replace(/^[\s=+@-]+/, '').trim();
    return hasEmail(v) ? '' : v.slice(0, max || 100);
  }
  // A path without its private parts: email addresses and long tokens (reset links, invitations).
  function currentPage() {
    return clean(location.pathname.split('/').map(function (part) {
      return hasEmail(part) || /^(?=.*\d)[A-Za-z0-9_]{20,}$/.test(part) ? '[hidden]' : part;
    }).join('/'), 120) || '/';
  }
  function within(host, domain) { return host === domain || host.slice(-domain.length - 1) === '.' + domain; }
  function anyOf(host, domains) { return domains.some(function (d) { return within(host, d); }); }

  function readCookie(name) {
    var hit = document.cookie.split('; ').filter(function (c) { return c.indexOf(name + '=') === 0; })[0];
    return hit ? hit.slice(name.length + 1) : '';
  }
  function writeCookie(name, value, domain, seconds) {
    document.cookie = name + '=' + value + '; path=/; max-age=' + seconds + '; samesite=lax' +
      (domain ? '; domain=' + domain : '') + (location.protocol === 'https:' ? '; secure' : '');
  }

  // The widest domain the browser accepts, so www, blog and app share one cookie.
  // Probing writes a cookie, so it only runs once storing is allowed.
  var root = null;
  function rootDomain() {
    if (root !== null) return root;
    var parts = location.hostname.split('.');
    root = '';
    if (/^[\d.]+$/.test(location.hostname)) return root;
    for (var i = 2; i <= parts.length; i++) {
      var candidate = parts.slice(-i).join('.');
      writeCookie('lead_attribution_probe', '1', candidate, 5);
      if (readCookie('lead_attribution_probe')) {
        writeCookie('lead_attribution_probe', '', candidate, 0);
        root = candidate;
        break;
      }
    }
    return root;
  }
  // Same site or not, without writing anything: compares the last labels of both hosts.
  function sameSite(host) {
    var here = location.hostname.replace(/^www\./, ''), there = host.replace(/^www\./, '');
    if (within(there, here) || within(here, there)) return true;
    var a = here.split('.'), b = there.split('.'), n = 0;
    while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
    if (n < 2) return false;
    // Two shared labels can be a public suffix (co.uk, com.au) or a hosting platform (github.io).
    var first = a[a.length - n], last = a[a.length - 1];
    if (n === 2 && last.length === 2 && /^(co|com|net|org|gov|edu|ac|or|ne|gob|gouv)$/.test(first)) return false;
    return !/^(github|gitlab|netlify|vercel|pages|workers|web|firebaseapp|herokuapp|onrender|webflow|framer|myshopify|wixsite|wixstudio|lovable|base44|replit|bolt|notion|carrd|wordpress|blogspot)$/.test(first);
  }

  /* ---------- source of this visit ---------- */

  // [host pattern, source, medium]. Order matters: Gemini and Gmail before Google.
  var REFERRERS = [
    [/(^|\.)(chatgpt\.com|chat\.openai\.com)$/, 'chatgpt', 'ai-assistant'],
    [/(^|\.)perplexity\.ai$/, 'perplexity', 'ai-assistant'],
    [/(^|\.)claude\.ai$/, 'claude', 'ai-assistant'],
    [/^gemini\.google\.com$/, 'gemini', 'ai-assistant'],
    [/^copilot\.(microsoft\.com|cloud\.microsoft)$/, 'copilot', 'ai-assistant'],
    [/(^|\.)(grok\.com|deepseek\.com|mistral\.ai|meta\.ai|you\.com)$/, '', 'ai-assistant'],
    [/^(mail\.google\.com|outlook\.(live|office|office365)\.com|mail\.yahoo\.com|com\.google\.android\.gm)$/, 'email', 'email'],
    [/^com\.google\.android\.googlequicksearchbox$/, 'google', 'organic'],
    [/^(www\.|m\.)?google\.(com|cat|[a-z]{2}|com?\.[a-z]{2})$/, 'google', 'organic'],
    [/(^|\.)bing\.com$/, 'bing', 'organic'],
    [/(^|\.)duckduckgo\.com$/, 'duckduckgo', 'organic'],
    [/(^|\.)(ecosia\.org|qwant\.com|search\.brave\.com|search\.yahoo\.com|yandex\.[a-z.]+|baidu\.com)$/, '', 'organic'],
    [/(^|\.)instagram\.com$/, 'instagram', 'social'],
    [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook', 'social'],
    [/(^|\.)(linkedin\.com|lnkd\.in)$|^com\.linkedin\.android$/, 'linkedin', 'social'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube', 'social'],
    [/^(www\.|mobile\.)?(x\.com|twitter\.com|t\.co)$/, 'x', 'social'],
    [/(^|\.)tiktok\.com$/, 'tiktok', 'social'],
    [/(^|\.)(reddit\.com|pinterest\.[a-z.]+|threads\.(net|com))$/, '', 'social']
  ];
  // Only identifiers that exist on paid clicks. fbclid is absent on purpose: Meta adds it to unpaid links too.
  var PAID_IDS = { gclid: 'google', gbraid: 'google', wbraid: 'google', msclkid: 'bing', ttclid: 'tiktok' };

  var query = new URLSearchParams(location.search);
  var page = currentPage();

  function refHost() {
    try { return document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) { return ''; }
  }
  function fromHost(host) {
    for (var i = 0; i < REFERRERS.length; i++) {
      if (REFERRERS[i][0].test(host)) {
        var name = host.match(/(?:^|\.)(ecosia|qwant|brave|yahoo|yandex|baidu|grok|deepseek|mistral|meta|you|reddit|pinterest|threads)\./);
        return [REFERRERS[i][1] || (name ? name[1] : host), REFERRERS[i][2]];
      }
    }
    return null;
  }

  function currentVisit() {
    var v = {
      s: clean(query.get('utm_source')).toLowerCase(), m: clean(query.get('utm_medium')).toLowerCase(),
      c: clean(query.get('utm_campaign')), o: clean(query.get('utm_content')), t: clean(query.get('utm_term')),
      p: page, d: new Date().toISOString().slice(0, 10)
    };
    var host = refHost(), external = !!host && !sameSite(host) && !anyOf(host, IGNORE) && !anyOf(host, DOMAINS), known;
    if (external) v.r = clean(host, 80);
    for (var id in PAID_IDS) {
      if (query.get(id)) {
        v.k = id + '=' + clean(query.get(id), 150);
        if (!v.s) { v.s = PAID_IDS[id]; v.m = v.m || 'cpc'; }
        break;
      }
    }
    if (v.s) {
      // ChatGPT tags its own links with utm_source=chatgpt.com: same name as its referrer.
      known = fromHost(v.s);
      if (known) { v.s = known[0]; v.m = v.m || known[1]; }
      v.m = v.m || '(not set)';
    } else if (external) {
      known = fromHost(host) || [host.replace(/^www\./, ''), 'referral'];
      v.s = known[0]; v.m = known[1];
    }
    for (var k in v) if (!v[k]) delete v[k];
    return v;
  }

  /* ---------- memory: f = first contact, l = last known source, b = last button, h = pages ---------- */

  function load() {
    try {
      var saved = JSON.parse(decodeURIComponent(readCookie(COOKIE)));
      return saved.f && saved.f.s && saved.l && saved.l.s ? saved : {};
    } catch (e) { return {}; }
  }
  function save() {
    if (!mayStore) return;
    var value = encodeURIComponent(JSON.stringify(state));
    // Browsers refuse a cookie above about 4 KB: drop old pages first, then the least useful details.
    var extra = [['l', 't'], ['f', 't'], ['l', 'o'], ['f', 'o'], ['l', 'k'], ['f', 'k'], ['l', 'c'], ['f', 'c'], ['l', 'p'], ['f', 'p']];
    while (value.length > 3600 && (state.h.length > 1 || extra.length)) {
      if (state.h.length > 1) state.h.shift();
      else { var cut = extra.shift(); delete state[cut[0]][cut[1]]; }
      value = encodeURIComponent(JSON.stringify(state));
    }
    writeCookie(COOKIE, value, rootDomain(), DAYS * 86400);
  }

  var visit = currentVisit();
  var state = {};
  function merge(previous) {
    state = previous;
    if (!state.f) {
      state.f = visit.s ? visit : { s: 'direct', m: 'none', p: visit.p, d: visit.d };
      state.l = state.f;
    } else if (visit.s) {
      state.l = visit; // a direct visit never erases a known source
    }
    state.h = state.h || [];
    if (state.h[state.h.length - 1] !== page) state.h.push(page);
    state.h = state.h.slice(-8);
  }
  // The cookie only exists after a grant: on the next pages it proves the consent. revoke() deletes it.
  if (readCookie(COOKIE)) mayStore = true;
  merge(mayStore ? load() : {});
  save();

  /* ---------- buttons ---------- */

  function labelOf(el) {
    return clean(el.getAttribute('data-cta') || el.getAttribute('aria-label') || el.textContent || el.value || el.id, 60);
  }
  // Not what brought the visitor to the form: the form's own buttons, menus, the consent banner.
  var CONSENT_UI = /cookie-?bot|onetrust|axeptio|tarteaucitron|didomi|cmplz|cky-|cookies?[-_]?(banner|bar|notice|consent|popup|modal|law|dialog)|consent[-_]?(banner|bar|popup|modal|dialog|manager)/i;
  function inConsentBanner(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.hasAttribute('data-no-cta') || CONSENT_UI.test(el.id + ' ' + (el.getAttribute('class') || ''))) return true;
    }
    return false;
  }
  function isCta(el, label) {
    if (el.hasAttribute('data-cta')) return true;
    if (el.form || el.closest('form') || el.hasAttribute('aria-expanded')) return false;
    if (/^(menu|open menu|close|fermer|ok|x|accept|accept all|accepter|tout accepter|reject all|refuser|tout refuser|decline|(next|previous|prev|go to)( slide.*)?|slide \d+|suivant|précédent)$/i.test(label)) return false;
    return !inConsentBanner(el);
  }
  // Stripe silently drops UTM values that hold anything but letters, digits, hyphens and underscores.
  function slug(text) {
    var s = String(text || '');
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.toLowerCase().replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '');
  }
  var written = typeof WeakMap === 'function' ? new WeakMap() : null; // link: [address before, address after]
  function decorate(a) {
    var url, past = written && written.get(a);
    try { url = new URL(past && past[1] === a.href ? past[0] : a.href, location.href); } catch (e) { return; }
    if (!/^https?:$/.test(url.protocol) || !anyOf(url.hostname.toLowerCase(), DOMAINS)) return;
    if (url.searchParams.get('utm_source')) return; // a tag written by hand wins
    var src = state.l, before = url.toString();
    var tags = { source: src.s, medium: src.m, campaign: src.c, term: src.t };
    for (var k in tags) if (slug(tags[k])) url.searchParams.set('utm_' + k, slug(tags[k]));
    // page and button: "pricing--book-a-call"
    url.searchParams.set('utm_content', ((slug(page) || 'home') + '--' + (slug(labelOf(a)) || 'link')).slice(0, 120));
    a.href = url.toString();
    if (written) written.set(a, [before, a.href]);
  }
  function onClick(event) {
    var el = event.target && event.target.closest && event.target.closest('a[href], button, [role="button"], input[type="button"], [data-cta]');
    if (!el) return;
    var label = labelOf(el);
    if (label && isCta(el, label)) { state.b = { n: label, p: page }; save(); }
    if (el.tagName === 'A') decorate(el);
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  /* ---------- forms ---------- */

  function values() {
    var f = state.f, l = state.l, b = state.b || {}, out = {};
    var raw = [f.s, f.m, f.c, f.o, f.t, f.p, f.r, f.d, l.s, l.m, l.c, l.o, l.t, l.p, l.d,
      page, b.n, b.p, state.h.join(' > '), l.k || f.k];
    raw.forEach(function (v, i) { out[FIELDS[i]] = v || ''; });
    function touch(t) { return t.s + ' / ' + t.m + (t.c ? ' / ' + t.c : '') + ', landed on ' + t.p + ' (' + t.d + ')'; }
    out.attr_summary = 'First contact: ' + touch(f) + '. Last source: ' + touch(l) + '. Form sent from: ' + page +
      (b.n ? '. Last button: "' + b.n + '" on ' + b.p : '') + '. Pages: ' + state.h.join(' > ');
    return out;
  }
  var LOGIN = /log-?_?in\b|\blog in|sign-?_?in\b|\bsign in|connexion|se connecter|forgot|mot de passe oubli/i;
  function isLeadForm(form) {
    var choice = form.getAttribute('data-attribution');
    if (choice) return choice !== 'off';
    // A GET form with a real action would show the fields in the address bar: searches, filters.
    var action = form.getAttribute('action');
    if (form.method === 'get' && action && action !== '#') return false;
    if (form.getAttribute('role') === 'search') return false;
    // A login is not a lead; a sign-up is.
    var password = form.querySelector('input[type="password"]');
    if (password && !form.querySelector('input[autocomplete="new-password"]')) {
      var about = [action, form.id, form.getAttribute('class'), form.getAttribute('name'), form.textContent].join(' ');
      if (password.getAttribute('autocomplete') === 'current-password' || LOGIN.test(about)) return false;
    }
    return !!form.querySelector('input[type="email"], input[type="tel"], input[name*="mail" i], textarea');
  }
  // Form builders rename fields: look for the key as name, id, then class (on the field or its wrapper).
  function findField(form, key) {
    var direct = form.querySelector('[name="' + key + '"], [name$="[' + key + ']"], input[id="' + key + '"], input.' + key);
    return direct || form.querySelector('.' + key + ' input, .' + key + ' textarea');
  }
  function fillForm(form) {
    if (!isLeadForm(form)) return;
    var v = values();
    FIELDS.forEach(function (key) {
      var input = findField(form, key);
      if (!input) {
        if (!ADD) return;
        input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        form.appendChild(input);
      }
      if (input.value !== v[key]) {
        input.value = v[key];
        if (input.type !== 'hidden') input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }
  function fillAll() { Array.prototype.forEach.call(document.forms, fillForm); }

  // Filled when it appears, refreshed when touched and just before it is sent.
  document.addEventListener('focusin', function (e) { if (e.target && e.target.form) fillForm(e.target.form); }, true);
  document.addEventListener('submit', function (e) { if (e.target && e.target.tagName === 'FORM') fillForm(e.target); }, true);
  function start() {
    fillAll();
    if (!window.MutationObserver) return;
    var waiting = false;
    new MutationObserver(function () {
      if (waiting) return;
      waiting = true;
      setTimeout(function () { waiting = false; fillAll(); }, 300);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // Single-page apps change the address without loading a page.
  function moved() {
    var now = currentPage();
    if (now === page) return;
    page = now;
    state.h.push(page);
    state.h = state.h.slice(-8);
    save();
    fillAll();
  }
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    history[name] = function () { var r = original.apply(this, arguments); moved(); return r; };
  });
  window.addEventListener('popstate', moved);

  /* ---------- consent and API ---------- */

  window.leadAttribution = {
    get: values,
    fill: fillAll,
    grant: function () {
      if (mayStore) return;
      mayStore = true;
      var button = state.b, seen = state.h;
      var previous = load();
      merge(JSON.parse(JSON.stringify(previous)));
      if (button) state.b = button;
      state.h = (previous.h || []).slice(0, -1).concat(previous.h && previous.h[previous.h.length - 1] !== seen[0] ? previous.h.slice(-1) : [], seen).slice(-8);
      save();
      fillAll();
    },
    revoke: function () {
      mayStore = false;
      writeCookie(COOKIE, '', '', 0);
      var parts = location.hostname.split('.');
      for (var i = 2; i <= parts.length; i++) writeCookie(COOKIE, '', parts.slice(-i).join('.'), 0);
      root = null;
      state = {};
      merge({});
      fillAll();
    }
  };
  document.dispatchEvent(new CustomEvent('leadattribution:ready'));
})();
