# Declaring the attribution fields in each tool

The script fills a field it recognizes by `name`, by `id`, by the end of a bracketed name (`contact[attr_summary]`), or by a CSS class placed on the field or on its wrapper. If it finds none, it adds a hidden field to the page, which many tools discard on reception.

Start with these five fields everywhere: `attr_summary`, `attr_first_source`, `attr_last_source`, `attr_form_page`, `attr_button`. Add the others when the CRM can use them.

Menus change from one version to the next: follow the principle, then prove it with a test lead. That lead, opened where the owner reads it, is the only acceptance.

## Forms inside the page

| Tool | How to declare a field |
|---|---|
| Plain HTML, own server | Nothing to declare in the page. The server must read and store the `attr_` fields it receives |
| WordPress, Contact Form 7 | In the form: `[hidden attr_summary]`. In the Mail tab: `[attr_summary]` |
| WordPress, Elementor | Add a Hidden field and set its ID (Advanced tab) to `attr_summary`. The page name becomes `form_fields[attr_summary]`, which the script recognizes |
| WordPress, Gravity Forms | Add a single line text field, custom CSS class `attr_summary`, visibility Hidden |
| WordPress, WPForms | Add a field with the CSS class `attr_summary`, hidden by a CSS rule on that class if the plan has no Hidden field |
| Webflow | Inside the form block, an Embed element containing `<input type="hidden" name="attr_summary" data-name="attr_summary">` |
| Shopify contact form | In the form's Liquid section: `<input type="hidden" name="contact[attr_summary]">`. Shopify drops names outside `contact[...]` |
| Netlify Forms | The hidden inputs must be in the HTML at build time |
| Framer, Wix, Squarespace | Use the builder's own hidden field when there is one, named `attr_summary`. Otherwise use a custom HTML form, or a hosted tool from the next section |

A strict server or an outside service that rejects unknown fields: declare the fields it accepts, then set `data-add-fields="no"` on the script. It fills what exists and adds nothing.

## Forms sent by code (React, Next.js, Vue, AI site builders)

The page never submits a real form, so the hidden fields are not read. Merge the values into the request:

```js
await fetch('/api/lead', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ...formValues, ...(window.leadAttribution?.get() || {}) }),
});
```

Then store them on the server: one text column per field, or one JSON column plus `attr_summary`. Check that the validation schema accepts the new keys: many remove unknown keys without an error. Treat the values as text typed by a stranger: limit the length and escape them wherever they are displayed.

## Tools on another domain, opened by a link

Calendly and Stripe payment links accept UTM parameters in their address. List them in `data-domains`. At the click, the script adds the last known source, medium, campaign and term, plus `utm_content` with the page and the button (`pricing--book-a-call`). A UTM written by hand on the link is left as it is.

- Calendly keeps them with the booking.
- Stripe copies them to the address of the page shown after payment, when the payment link redirects to your site. Set that redirect, and read them there. Stripe silently drops a value that contains anything but letters, digits, hyphens and underscores: the script already writes them that way.

For a tool that reads its own parameters instead of UTM, build the link:

```html
<a href="https://tool.example/form/abc" data-attribution-link>Request a quote</a>
<script>
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-attribution-link]');
    if (!link || !window.leadAttribution) return;
    var values = leadAttribution.get(), url = new URL(link.href);
    ['attr_summary', 'attr_first_source', 'attr_last_source', 'attr_form_page', 'attr_button'].forEach(function (key) {
      url.searchParams.set(key, values[key]);
    });
    link.href = url;
  }, true);
</script>
```

Typeform, Tally and Jotform: create hidden fields with the same names in the tool. HubSpot: create contact properties, add them to the form as hidden fields, and use the internal property names as parameters.

Here `attr_form_page` is the page of the button, which is the useful information: the form itself sits elsewhere.

## Tools embedded in the page (iframe)

A page cannot write inside an iframe from another domain. Pass the values in the iframe address, before it loads:

```html
<iframe data-attribution-src="https://tool.example/embed/abc" title="Quote request"></iframe>
<script>
  function loadFrames() {
    var values = leadAttribution.get();
    document.querySelectorAll('iframe[data-attribution-src]').forEach(function (frame) {
      var url = new URL(frame.dataset.attributionSrc);
      ['attr_summary', 'attr_first_source', 'attr_last_source', 'attr_form_page', 'attr_button'].forEach(function (key) {
        url.searchParams.set(key, values[key]);
      });
      frame.src = url;
      frame.removeAttribute('data-attribution-src');
    });
  }
  if (window.leadAttribution) loadFrames();
  else document.addEventListener('leadattribution:ready', loadFrames);
</script>
```

- Calendly inline widget or popup: pass the source with Calendly's own `utm` option, in the code that opens it:

```js
var v = leadAttribution.get();
Calendly.initPopupWidget({ // or initInlineWidget, with its parentElement
  url: 'https://calendly.com/your-name/30min',
  utm: { utmSource: v.attr_last_source, utmMedium: v.attr_last_medium, utmCampaign: v.attr_last_campaign, utmContent: v.attr_form_page }
});
```
- Typeform embed: declare the hidden fields in the form, then pass them with `data-tf-hidden="attr_first_source=...,attr_form_page=..."` set by code before the widget loads.
- The values are frozen when the frame loads. That is correct for the source and the page.

## Phone calls and messages

A call leaves no form. Two honest options: a different number per channel (call tracking service), or the question "How did you hear about us?" asked by the person who answers and written in the CRM. For a WhatsApp button, prefill the message with the page: `https://wa.me/33600000000?text=Hello%2C%20I%20am%20writing%20from%20your%20pricing%20page`.

## Consent banners

Call `leadAttribution.grant()` when the visitor accepts the marketing or statistics purpose where the owner filed this cookie, on every page where consent is already given, and `leadAttribution.revoke()` when they withdraw it.

Cookiebot (its event also fires on later pages when consent was given earlier):

```html
<script>
  function whenReady(run) { // the banner can answer before the script is loaded
    if (window.leadAttribution) run();
    else document.addEventListener('leadattribution:ready', run, { once: true });
  }
  window.addEventListener('CookiebotOnAccept', function () {
    whenReady(function () {
      if (Cookiebot.consent.marketing) leadAttribution.grant(); else leadAttribution.revoke();
    });
  });
  window.addEventListener('CookiebotOnDecline', function () {
    whenReady(function () { leadAttribution.revoke(); });
  });
</script>
```

Any other banner: find in its documentation the callback that runs on acceptance and on each page load with consent, and call `whenReady(function () { leadAttribution.grant(); })` there, with the same `whenReady` function.

Check both paths in a private window: accept, then `document.cookie` contains `lead_attribution`; refuse, and it does not.

## Several domains

Subdomains of one domain share the cookie: nothing to do. Two different domains (`brand.com` and `brand-shop.com`) do not. List the second one in `data-domains` on the first, and install the script on both: the second site reads the UTM as the source of the visit. If both domains report to the same Google Analytics property, configure cross-domain measurement there first, and compare one week before and after, because these UTM are read by analytics too.
