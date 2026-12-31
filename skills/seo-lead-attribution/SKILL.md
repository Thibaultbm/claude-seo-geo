---
name: seo-lead-attribution
description: "Know where every customer comes from: source (Google, ChatGPT, LinkedIn, ads, email), landing page, page of the form and button clicked, written inside each form submission. Input: a site, its forms, and the links published elsewhere. Output: a UTM plan for every link and button that leads to the site, a script that remembers the first and last source and fills hidden fields in every form, tagged links to booking and payment tools, an audit by attribution_audit.py, and a real test lead as proof. Use when the user asks where leads or sales come from, wants UTMs on buttons or links, hidden fields in forms, the source of a contact in the CRM, the page that converts, first touch or last touch attribution, or says that everything shows up as direct."
license: MIT
metadata:
  author: "Sorank (https://sorank.com)"
  version: "1.0.0"
---

# Lead attribution: where each customer comes from

Analytics says "40 visits from ChatGPT". It does not say that the client who signed on Tuesday was one of them. This skill closes that gap: every form submission arrives with its own history, readable by anyone.

```
Email: jane@company.com
Message: I would like a quote.
attr_summary: First contact: google / organic, landed on /blog/roof-cost (2026-12-02).
  Last source: chatgpt / ai-assistant, landed on /pricing (2026-12-20).
  Form sent from: /contact. Last button: "Get a quote" on /pricing.
  Pages: /blog/roof-cost > /pricing > /contact
```

It has three parts, and each one fails alone:

| Part | Answers | Without it |
|---|---|---|
| Tagged links outside the site | Which post, email, ad or profile sent the visitor? | Emails and apps arrive as "direct" |
| Memory on the site | What was the source, three pages or three weeks ago? | The source is lost at the first internal click |
| Fields in the form | Which source goes with this person? | Statistics, but no name next to a source |

## The rule about buttons

"Put UTMs on all the buttons" is the usual request. It is right for half of the buttons and harmful for the other half.

| The button or link | What to do | Why |
|---|---|---|
| Is outside the site and leads to it (post, bio, email, ad, video description, business profile, QR code, partner page) | UTM parameters | It is the only way to name the source |
| Is on the site and leads to another page of the site, subdomains included | **Never a UTM.** A `data-cta` name | A UTM says "the visitor comes from here". On an internal button it replaces Google or LinkedIn with your own site, in the form fields and in analytics events |
| Is on the site and leads to an outside tool where the lead is created (Calendly, Stripe) | UTM added at the click by the script | The tool sits on another domain and cannot read the site's memory |

The user still gets what they asked for: the script records every button click with its label and its page, so each lead says which button and which page. Explain this in one sentence, then do it.

## When to use this skill

| Situation | Skill |
|---|---|
| Where does each lead or customer come from, on which page | This skill |
| How many visits AI assistants send, share of voice, prompt panel | geo-tracking |
| Links in YouTube descriptions | youtube-description, with the naming of this skill |
| Links in social posts | social-amplification, with the naming of this skill |
| Traffic fell | seo-traffic-drop |
| The form or page itself converts badly | The page skill of that page type |

## Phase 1. The spec

| ID | Requirement | Verified by | Source |
|---|---|---|---|
| ATT-01 | The attribution script is on every page, landing pages and blog included, not only on the contact page | `attribution_audit.py` | Field rule |
| ATT-02 | Every link published outside the site carries `utm_source`, `utm_medium` and `utm_campaign`, in lowercase, from the closed list below | `--links` | Google: values are case sensitive, a missing parameter reads (not set) |
| ATT-03 | No UTM on any internal link, subdomains included | `attribution_audit.py` | Field rule |
| ATT-04 | Buttons with the same label and different targets carry a distinct `data-cta` | `attribution_audit.py` | Field rule |
| ATT-05 | Every lead form stores at least `attr_first_source`, `attr_last_source`, `attr_form_page`, `attr_button` and `attr_summary` | Script, then test lead | Field rule |
| ATT-06 | The first source is written once and never overwritten; a direct visit never erases a known source | Test journey | Field rule |
| ATT-07 | Booking, payment and hosted form tools receive the source | `attribution_audit.py`, then test lead | Calendly and Stripe document UTM support |
| ATT-08 | UTM parameters survive every redirect (http to https, www, language, short links) | `--links` | Field rule |
| ATT-09 | No personal data in a UTM or in a page address: no email, name or phone | `attribution_audit.py` | Google Analytics policy |
| ATT-10 | Nothing is stored before consent where the law requires it | Browser test | CNIL: measuring acquisition channels is outside the consent exemption |
| ATT-11 | The source reaches the place where sales are recorded (CRM, spreadsheet, notification email), and is copied to the customer when the lead signs | Manual | Field rule |

## Phase 2. Audit

List the pages that matter: homepage, pricing, contact, each landing page, two blog articles. Or feed a crawl.

**Script paths.** The commands below start from the folder that contains `skills/`. Once installed, that folder is usually elsewhere: `.claude/skills/` in the project, `~/.claude/skills/` for the user, or the plugin folder. Find it from the path of this file and replace `skills/` with it. If a script is missing or not allowed to run, say so and never report a result it did not produce.

```
python3 skills/seo-lead-attribution/scripts/attribution_audit.py https://example.com/ https://example.com/contact https://example.com/pricing
python3 skills/seo-internal-linking/scripts/site_crawl.py https://example.com --out crawl.json
python3 skills/seo-lead-attribution/scripts/attribution_audit.py --crawl crawl.json --max-pages 40
```

Then the links published elsewhere. Ask for them, or collect them from the social bios, the last emails, the business profile and the video descriptions, one per line in `links.txt`:

```
python3 skills/seo-lead-attribution/scripts/attribution_audit.py --links links.txt
```

The script reads the HTML sent by the server. It cannot see a form that JavaScript adds, nor a tag loaded by a tag manager: the browser test of Phase 4 covers both. It never submits a form.

Ask the owner four questions before building. The answers are not in the HTML:

1. Which tool receives the forms, and where do you read the leads (email, CRM, spreadsheet)?
2. Where are sales recorded, and can a lead be matched to a sale?
3. Which consent banner is installed?
4. Is an attribution script already running (a CRM or an ad platform often ships one)? Keep one system, never two.

## Phase 3. The UTM plan

Each parameter answers one question.

| Parameter | Question | Example |
|---|---|---|
| `utm_source` | Which platform? | `linkedin` |
| `utm_medium` | By which kind of contact? | `social` |
| `utm_campaign` | For which operation? | `spring-offer-202703` |
| `utm_content` | Which exact post, email, button or creative? | `post-roof-cost` |
| `utm_term` | Which keyword or audience? (paid search) | `roof-repair-lyon` |

Closed list. Copy it, adapt it once, then never improvise a value: `linkedin`, `LinkedIn` and `linked-in` are three sources in every report.

| Link placed in | utm_source | utm_medium |
|---|---|---|
| LinkedIn, Instagram, Facebook, X, TikTok: posts, bios, messages | `linkedin`, `instagram`, `facebook`, `x`, `tiktok` | `social` |
| YouTube descriptions and pinned comments | `youtube` | `social` |
| Newsletter, automatic emails, signature | `newsletter`, `crm`, `signature` | `email` |
| Google Ads, Microsoft Ads | `google`, `bing` | `cpc` |
| Meta, LinkedIn or TikTok ads | `facebook`, `instagram`, `linkedin`, `tiktok` | `cpc` |
| Google Business Profile | `google` | `organic`, with `utm_campaign=business-profile` |
| Partner or directory | the partner's name | `referral` |
| Affiliate | the affiliate's name | `affiliate` |
| WhatsApp or SMS | `whatsapp`, `sms` | `sms` |
| Flyer, van, shop window (QR code) | `flyer`, `van`, `shop` | `referral`, with `utm_campaign=qr-code` |

These mediums match the default channel rules of Google Analytics. An invented medium (`post`, `bio`, `dm`) lands in "Unassigned": put that detail in `utm_content`.

Rules:

1. Lowercase, no accent, hyphens instead of spaces.
2. No tag on links you do not control (Google results, ChatGPT answers): the script reads the referrer. ChatGPT often adds its own `utm_source=chatgpt.com`, which the script files under `chatgpt`.
3. No UTM in canonical tags, sitemaps, hreflang or structured data.
4. No email, name or phone in a parameter.
5. Google Ads: keep auto-tagging on (`gclid`) and add the UTM as well.

Deliver the plan as a table the team can copy from: where the link sits, the full tagged link, the owner.

## Phase 4. Build

### 1. Install the script

Copy `skills/seo-lead-attribution/assets/attribution.js` to the site and load it in the shared `<head>`:

```html
<script src="/attribution.js" defer
  data-consent="required"
  data-domains="calendly.com,buy.stripe.com"></script>
```

First-party, no dependency, no call to any server. What it does:

1. Finds the source of the visit: UTM, then paid click identifier, then referrer (search engines, AI assistants, social networks, webmail, other sites). Meta's `fbclid` is not counted as an ad, because Meta adds it to unpaid links too.
2. Keeps the first contact and the last known source in one cookie shared by the domain and its subdomains, 390 days.
3. Records the last button clicked, with its page. It ignores menu toggles, carousel arrows, consent banners and everything inside a form.
4. Fills the fields in every form that has an email field, a phone field or a textarea, including forms added later and single-page apps. It leaves searches and logins alone, and never copies an email address or a long token found in an address.
5. Adds the source, the page and the button to links toward the tools listed in `data-domains`.

Prefer the site's own `<head>` to a tag manager: tag managers and script optimizers may strip the `data-` attributes. If there is no other way, set the same options just before the script: `window.leadAttributionConfig = { consent: 'required', domains: 'calendly.com,buy.stripe.com' }`.

### 2. Consent

Default: `data-consent="required"`. Nothing is stored until the banner calls `leadAttribution.grant()`; on the next pages the script resumes by itself. `leadAttribution.revoke()` deletes the cookie. Before consent, the form still receives the source of the current page, held in memory only. The wiring for common banners is in `references/form-tools.md`.

In the European Union, treat attribution as marketing measurement and ask for consent. `data-consent="not-required"` is the owner's written decision, never the installer's. Add the cookie and the form fields to the privacy policy. This is a technical default, not legal advice.

### 3. Name the buttons

Add `data-cta` to the buttons that sell, and wherever a label repeats. Name the position and the action:

```html
<a href="/contact" data-cta="pricing-pro-quote">Get a quote</a>
```

Without `data-cta`, the script uses the visible label. That is enough for a unique label.

### 4. Make the form tool keep the fields

The script adds the fields to the page. **Many form tools discard any field that was not declared in their editor.** Open `references/form-tools.md`, find the tool, and declare the hidden fields.

| Field | Content |
|---|---|
| `attr_summary` | The whole story in one readable line |
| `attr_first_source`, `attr_first_medium`, `attr_first_campaign`, `attr_first_content`, `attr_first_term` | First contact |
| `attr_first_page`, `attr_first_referrer`, `attr_first_date` | Entry page, referring site, date |
| `attr_last_source`, `attr_last_medium`, `attr_last_campaign`, `attr_last_content`, `attr_last_term`, `attr_last_page`, `attr_last_date` | Last known source |
| `attr_form_page` | Page where the form was sent |
| `attr_button`, `attr_button_page` | Last button clicked before the form, and its page |
| `attr_pages` | Last 8 pages, in order |
| `attr_click_id` | Paid click identifier, to send conversions back to the ad platform |

If the tool allows only one hidden field, use `attr_summary`. Put it in the notification email too: the person who calls the lead back reads it first.

### 5. Ask as well

Add one optional field: "How did you hear about us?", free text. Word of mouth, podcasts and many AI apps leave no technical trace. When the answer and the tracking disagree, keep both: the tracking says how the visitor arrived, the person says what convinced them.

### 6. Follow the lead to the sale

Copy the fields to the CRM contact, then to the customer. Report monthly by first source, with a second view by last source:

| First source | Leads | Qualified | Customers | Revenue | Best entry page |
|---|---|---|---|---|---|

First source tells which channel finds customers. Last source tells which channel closes them. Decide budgets on customers and revenue, never on leads alone. Under about 30 leads for a source, call it a trend, not a result (field heuristic).

## Acceptance

Do it in a private window, on the live site, and keep the received lead as proof.

1. Open `https://example.com/?utm_source=test&utm_medium=referral&utm_campaign=attribution-check` and accept the banner.
2. Click to another page, then click the main button to reach the form.
3. In the console, `leadAttribution.get()` shows `attr_first_source: "test"`, the right form page and the right button.
4. With the owner's agreement, send the form with the message "attribution test, please ignore".
5. **Open the received lead where the owner reads it** (email, CRM). The fields are there and filled. A script that works with a form tool that drops the fields is a failure, and only this step shows it.
6. Repeat for each form tool, booking tool and payment tool.
7. New private window, refuse the banner: `document.cookie` contains no `lead_attribution`.
8. `attribution_audit.py` shows no BLOCKER and no PRIORITY; every remaining WATCH was checked by hand.

## Limits to state in the report

1. Safari deletes cookies written by JavaScript after 7 days, sooner on some links from ad platforms. A Safari user who returns after three weeks looks new. A cookie set by the site's own server avoids it.
2. One person on a phone and then on a computer is two visitors.
3. Apps and some messaging tools send no referrer: "direct" means "unknown", not "typed the address".
4. A visitor who refuses consent is known for the current page only.
5. Nothing is retroactive. Write down the installation date and compare from there.

## Common mistakes

| Mistake | Consequence | Correct move |
|---|---|---|
| UTM on the site's own buttons | Every lead seems to come from your own site | `data-cta` on internal buttons |
| Reading the UTM only on the form page | Empty as soon as the visitor changes page | Script on every page |
| Fields added to the page but not to the form tool | The lead arrives without them | Declare them, send a test lead |
| Only the last source is kept | Google and ChatGPT find the client, "direct" gets the credit | Keep first and last |
| Free naming | Ten spellings of the same source | The closed list |
| Two attribution scripts | Two answers for one lead | Keep one |

## Deliverable

```markdown
## 1. Scorecard
| ID | Requirement | Status (Pass / Fail / Not verifiable) | Evidence |

## 2. UTM plan
| Where the link sits | Full tagged link | Owner |

## 3. Installed
Script (address, attributes), consent wiring, buttons named, form tools and fields declared

## 4. Proof
The test lead as received, for each form and tool

## 5. Limits and start date
```

## References

- `references/form-tools.md`: declaring the fields in each form, booking and payment tool, consent banner wiring, forms sent by code.
- `assets/attribution.js`: the script, options documented at the top.

## Sources

- Google Analytics, campaign parameters and naming: https://support.google.com/analytics/answer/10917952
- Google Analytics, default channel group rules: https://support.google.com/analytics/answer/9756891
- Google Analytics, avoiding personal data: https://support.google.com/analytics/answer/6366371
- WebKit, 7-day cap on script-written storage: https://webkit.org/tracking-prevention/
- CNIL, self-assessment for audience measurement (July 2025), which excludes the measurement of acquisition channels from the consent exemption: https://cnil.fr/sites/default/files/2025-07/outil_d_auto-evaluation_mesure_d_audience.pdf
- Calendly, UTM parameters: https://calendly.com/help/how-to-track-conversions-with-utm-parameters
- Stripe, tracking a payment link: https://docs.stripe.com/payment-links/url-parameters
