#!/usr/bin/env node
/* Offline test of skills/seo-lead-attribution/assets/attribution.js. Needs jsdom: npm i --no-save jsdom
 * Usage: node scripts/test_attribution_js.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM, CookieJar } = require('jsdom');
const code = fs.readFileSync(path.join(__dirname, '../skills/seo-lead-attribution/assets/attribution.js'), 'utf8');
const FORM = '<form id="f" method="post" action="/send"><input type="email" name="email"></form>';

function open(url, { referrer, jar, attrs = 'data-consent="not-required"', body = FORM, config } = {}) {
  const dom = new JSDOM(`<!doctype html><html><head></head><body>${body}</body></html>`,
    { url, referrer, cookieJar: jar || new CookieJar(), runScripts: 'outside-only' });
  const s = dom.window.document.createElement('script');
  attrs.replace(/([\w-]+)="([^"]*)"/g, (_, k, v) => s.setAttribute(k, v));
  Object.defineProperty(dom.window.document, 'currentScript', { value: s, configurable: true });
  if (config) dom.window.leadAttributionConfig = config;
  dom.window.eval(code);
  dom.window.document.addEventListener('click', e => e.preventDefault());
  dom.window.leadAttribution.fill(); // jsdom is still 'loading' here: a browser fills on DOMContentLoaded
  return dom.window;
}
const click = (w, sel) => w.document.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
const submit = (w, sel = 'form') => w.document.querySelector(sel).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
const field = (w, n) => { const i = w.document.querySelector(`[name="${n}"]`); return i && i.value; };
const tests = {
  'journey: first source, last source, form page and button survive navigation'() {
    const jar = new CookieJar();
    open('https://www.example.com/blog/guide?x=1', { jar, referrer: 'https://www.google.com/' });
    open('https://www.example.com/pricing?utm_source=LinkedIn&utm_medium=social&utm_campaign=launch', { jar });
    const p = open('https://www.example.com/pricing', { jar, referrer: 'https://www.example.com/', body: '<a id="b" href="/contact">Get a quote</a>' });
    click(p, '#b');
    const w = open('https://www.example.com/contact', { jar, referrer: 'https://www.example.com/pricing' });
    submit(w);
    assert.equal(field(w, 'attr_first_source'), 'google');
    assert.equal(field(w, 'attr_first_medium'), 'organic');
    assert.equal(field(w, 'attr_first_page'), '/blog/guide');
    assert.equal(field(w, 'attr_last_source'), 'linkedin');
    assert.equal(field(w, 'attr_last_campaign'), 'launch');
    assert.equal(field(w, 'attr_form_page'), '/contact');
    assert.equal(field(w, 'attr_button'), 'Get a quote');
    assert.equal(field(w, 'attr_button_page'), '/pricing');
    assert.equal(field(w, 'attr_pages'), '/blog/guide > /pricing > /contact');
  },
  'subdomains share one cookie'() {
    const jar = new CookieJar();
    open('https://www.example.com/', { jar, referrer: 'https://chatgpt.com/' });
    const w = open('https://app.example.com/signup', { jar, referrer: 'https://www.example.com/' });
    assert.equal(field(w, 'attr_first_source'), 'chatgpt');
    assert.equal(field(w, 'attr_last_source'), 'chatgpt');
  },
  'public suffixes are not the same site'() {
    const w = open('https://shop.co.uk/', { referrer: 'https://partner.co.uk/' });
    assert.equal(field(w, 'attr_first_source'), 'partner.co.uk');
    assert.equal(field(open('https://www.shop.co.uk/', { referrer: 'https://blog.shop.co.uk/' }), 'attr_first_source'), 'direct');
    assert.equal(field(open('https://www.abc.com/', { referrer: 'https://blog.abc.com/' }), 'attr_first_source'), 'direct');
  },
  'referrers: AI assistants, Gmail, payment return, unknown site, direct'() {
    const src = (r, u = 'https://example.com/') => { const w = open(u, { referrer: r }); return field(w, 'attr_first_source') + '/' + field(w, 'attr_first_medium'); };
    assert.equal(src('https://chatgpt.com/'), 'chatgpt/ai-assistant');
    assert.equal(src('https://chatgpt.com/', 'https://example.com/?utm_source=chatgpt.com'), 'chatgpt/ai-assistant');
    assert.equal(src('https://www.perplexity.ai/'), 'perplexity/ai-assistant');
    assert.equal(src('https://gemini.google.com/'), 'gemini/ai-assistant');
    assert.equal(src('https://mail.google.com/'), 'email/email');
    assert.equal(src('https://www.google.co.uk/'), 'google/organic');
    assert.equal(src('https://checkout.stripe.com/'), 'direct/none');
    assert.equal(src('https://blog.partner.org/post'), 'blog.partner.org/referral');
    assert.equal(src(undefined), 'direct/none');
  },
  'click ids: gclid is paid, fbclid alone is not'() {
    const g = open('https://example.com/?gclid=abc');
    assert.equal(field(g, 'attr_first_medium'), 'cpc');
    assert.equal(field(g, 'attr_click_id'), 'gclid=abc');
    assert.equal(field(open('https://example.com/?fbclid=abc', { referrer: 'https://l.facebook.com/' }), 'attr_first_medium'), 'social');
  },
  'an email address never enters a field'() {
    const w = open('https://example.com/?utm_source=crm&utm_medium=email&utm_content=jane@mail.com');
    assert.equal(field(w, 'attr_first_content'), '');
    assert.ok(!w.document.cookie.includes('jane'));
  },
  'consent required: nothing stored before grant, stored after, removed on revoke'() {
    const jar = new CookieJar();
    const w = open('https://example.com/a?utm_source=x&utm_medium=social', { jar, attrs: '' });
    assert.equal(w.document.cookie, '');
    assert.equal(field(w, 'attr_first_source'), 'x');
    w.leadAttribution.grant();
    assert.ok(w.document.cookie.includes('lead_attribution='));
    const n = open('https://example.com/b', { jar, attrs: '' });
    assert.equal(field(n, 'attr_first_source'), 'x'); // no second grant needed on the next page
    assert.equal(field(n, 'attr_first_page'), '/a');
    n.leadAttribution.revoke();
    assert.equal(n.document.cookie, '');
    assert.equal(field(n, 'attr_first_source'), 'direct');
  },
  'declared fields are filled, not duplicated (name, bracket name, wrapper class)'() {
    const w = open('https://example.com/?utm_source=x', { body: '<form method="post" action="/s"><input type="email"><input type="hidden" name="contact[attr_first_source]"><div class="attr_form_page"><input type="hidden" name="input_7"></div></form>' });
    assert.equal(field(w, 'contact[attr_first_source]'), 'x');
    assert.equal(field(w, 'input_7'), '/');
    assert.equal(field(w, 'attr_first_source'), null);
  },
  'search, login and opted-out forms are left alone; data-add-fields="no" adds nothing'() {
    for (const body of ['<form action="/s"><input type="email"></form>', '<form method="post" role="search"><textarea></textarea></form>',
      '<form method="post"><input type="email"><input type="password" autocomplete="current-password"></form>',
      '<form method="post" data-attribution="off"><input type="email"></form>'])
      assert.equal(field(open('https://example.com/', { body }), 'attr_first_source'), null, body);
    assert.equal(field(open('https://example.com/', { attrs: 'data-consent="not-required" data-add-fields="no"' }), 'attr_first_source'), null);
  },
  'links to listed tools get the source, page and button; internal links never do'() {
    const w = open('https://example.com/pricing?utm_source=x&utm_medium=social', { attrs: 'data-consent="not-required" data-domains="calendly.com"',
      body: '<a id="c" href="https://calendly.com/me/30min?month=1">Book a call</a><a id="i" href="/contact">Contact</a><a id="t" href="https://calendly.com/me?utm_source=manual">Mine</a>' });
    ['#c', '#i', '#t'].forEach(s => click(w, s));
    const u = new URL(w.document.querySelector('#c').href);
    assert.equal(u.searchParams.get('utm_source'), 'x');
    assert.equal(u.searchParams.get('utm_content'), 'pricing--book-a-call');
    assert.equal(u.searchParams.get('month'), '1');
    assert.equal(w.document.querySelector('#i').href, 'https://example.com/contact');
    assert.ok(w.document.querySelector('#t').href.endsWith('utm_source=manual'));
  },
  'consent banner, menus and form buttons are not the last button'() {
    const w = open('https://example.com/', { body: `<a id="a" href="#f">See prices</a><div class="cookie-banner"><button id="k">I agree</button></div><button id="m" aria-expanded="false">Products</button>${FORM.replace('</form>', '<button id="s">Send</button></form>')}` });
    ['#a', '#k', '#m', '#s'].forEach(s => click(w, s));
    submit(w);
    assert.equal(field(w, 'attr_button'), 'See prices');
  },
  async 'a form added later is filled'() {
    const w = open('https://example.com/?utm_source=x', { body: '<div id="r"></div>' });
    w.document.querySelector('#r').innerHTML = FORM;
    await new Promise(r => setTimeout(r, 450));
    assert.equal(field(w, 'attr_first_source'), 'x');
  },
  'single-page app: the form page follows the address'() {
    const w = open('https://example.com/a');
    w.history.pushState({}, '', '/b');
    assert.equal(field(w, 'attr_form_page'), '/b');
    assert.equal(field(w, 'attr_first_page'), '/a');
  },
  'single-page app: a tool link is rewritten for each page'() {
    const w = open('https://example.com/a', { attrs: 'data-domains="calendly.com"', body: '<a id="c" href="https://calendly.com/me">Book</a>' });
    click(w, '#c'); w.history.pushState({}, '', '/b'); click(w, '#c');
    assert.equal(new URL(w.document.querySelector('#c').href).searchParams.get('utm_content'), 'b--book');
  },
  'coming back from a listed tool is not a new source'() {
    const jar = new CookieJar(), attrs = 'data-consent="not-required" data-domains="calendly.com"';
    open('https://example.com/', { jar, attrs, referrer: 'https://www.google.com/' });
    assert.equal(field(open('https://example.com/thanks', { jar, attrs, referrer: 'https://calendly.com/' }), 'attr_last_source'), 'google');
  },
  'private parts of an address and spreadsheet formulas are removed'() {
    const w = open('https://example.com/u/jane%40mail.com/a1b2c3d4e5f6a7b8c9d0e1?utm_source=x&utm_campaign=%3DHYPERLINK(1)&utm_content=jane%252540mail.com');
    assert.equal(field(w, 'attr_form_page'), '/u/[hidden]/[hidden]');
    assert.equal(field(w, 'attr_first_campaign'), 'HYPERLINK(1)');
    assert.equal(field(w, 'attr_first_content'), '');
  },
  'a login without autocomplete is skipped, a sign-up is filled'() {
    const f = t => field(open('https://example.com/', { body: `<form method="post"><input type="email"><input type="password"><button>${t}</button></form>` }), 'attr_first_source');
    assert.equal(f('Log in'), null);
    assert.equal(f('Create my account'), 'direct');
  },
  'privacy link in the form and carousel arrows are not the last button; a cookie shop is'() {
    const w = open('https://example.com/', { body: `<div class="cookies-shop"><a id="a" href="#f">Buy cookies</a></div><button id="n">Next slide</button><form method="post"><input type="email"><a id="p" href="/privacy">Privacy</a></form>` });
    ['#a', '#n', '#p'].forEach(s => click(w, s)); submit(w);
    assert.equal(field(w, 'attr_button'), 'Buy cookies');
  },
  'settings can come from window.leadAttributionConfig; a damaged cookie is ignored'() {
    const jar = new CookieJar();
    jar.setCookieSync('lead_attribution=' + encodeURIComponent('{"f":{"s":"a"}}'), 'https://example.com/');
    const w = open('https://example.com/', { jar, attrs: '', config: { consent: 'not-required' } });
    assert.equal(field(w, 'attr_first_source'), 'direct');
    assert.ok(w.document.cookie.includes('direct'));
  },
  'late consent keeps the earlier and the current pages'() {
    const jar = new CookieJar();
    open('https://example.com/one', { jar });
    const w = open('https://example.com/two', { jar, attrs: '' });
    w.history.pushState({}, '', '/three');
    w.leadAttribution.grant();
    assert.equal(field(w, 'attr_pages'), '/one > /two > /three');
  },
  'source names: yandex, pinterest, a fake google, hosting platforms'() {
    const src = (r, u = 'https://example.com/') => field(open(u, { referrer: r }), 'attr_first_source');
    assert.equal(src('https://yandex.com.tr/'), 'yandex');
    assert.equal(src('https://www.pinterest.co.uk/'), 'pinterest');
    assert.equal(src('https://google.evil.com/'), 'google.evil.com');
    assert.equal(src('https://a.framer.website/', 'https://b.framer.website/'), 'a.framer.website');
  },
  'the cookie stays under the browser limit, non-Latin text included'() {
    const zh = encodeURIComponent('漢'.repeat(100)), c = open(`https://example.com/?utm_source=${zh}&utm_campaign=${zh}&utm_content=${zh}&utm_term=${zh}`);
    assert.ok(c.document.cookie.length < 4000 && c.document.cookie.length > 100);
    const jar = new CookieJar(), long = 'e'.repeat(300);
    for (let i = 0; i < 12; i++) open(`https://example.com/${i}${long}?utm_source=${long}&utm_medium=${long}&utm_campaign=${long}&utm_content=${long}&utm_term=${long}&gclid=${long}`, { jar });
    const w = open('https://example.com/end', { jar });
    assert.ok(w.document.cookie.length < 4000 && w.document.cookie.length > 100);
  },
};
(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log('ok    ' + name); } catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.message.split('\n').slice(0, 6).join('\n      ')); }
  }
  console.log(`\n${Object.keys(tests).length} tests, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
