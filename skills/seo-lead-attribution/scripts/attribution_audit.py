#!/usr/bin/env python3
"""Audit lead attribution: can this site tell where each lead comes from, on which page, after which button?

Reads the HTML the server sends (forms injected later by JavaScript are not visible: test those in a browser).
Pure standard library, Python 3.9+, read only, no API key. It never submits a form.

Usage:
  python3 attribution_audit.py https://example.com/ https://example.com/contact https://example.com/pricing
  python3 attribution_audit.py --crawl crawl.json --max-pages 40
      (crawl.json from seo-internal-linking/scripts/site_crawl.py --out)
  python3 attribution_audit.py --links links.txt
      (the links you publish elsewhere, one per line: naming, and whether the UTM survive the redirects)
  python3 attribution_audit.py page.html --base https://example.com/page --json report.json

Exit code 1 when a BLOCKER or a PRIORITY remains, or when no page could be read.
"""

import argparse
import collections
import concurrent.futures
import json
import os
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from urllib.parse import parse_qsl, urljoin, urlparse

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0 Safari/537.36 attribution-audit"
KEY_FIELDS = ("attr_summary", "attr_first_source", "attr_last_source", "attr_form_page", "attr_button")
# Outside tools where a lead is created: (host, label, reads UTM parameters from its address).
TOOLS = (
    ("calendly.com", "Calendly", True), ("cal.com", "Cal.com", False), ("tidycal.com", "TidyCal", False),
    ("meetings.hubspot.com", "HubSpot Meetings", False), ("hsforms.com", "HubSpot form", False),
    ("typeform.com", "Typeform", False), ("tally.so", "Tally", False), ("jotform.com", "Jotform", False),
    ("docs.google.com/forms", "Google Forms", False), ("buy.stripe.com", "Stripe payment link", True),
    ("airtable.com", "Airtable form", False),
)
MEDIUMS = {"social", "email", "cpc", "referral", "organic", "affiliate", "sms", "display", "video", "audio",
           "paid_social", "paid-social", "cpm", "ai-assistant"}
EMAIL_RE = re.compile(r"[^\s@/=&]+(?:@|%40)[^\s@/=&]+\.[a-z]{2,}", re.I)
LOGIN_RE = re.compile(r"log-?_?in\b|\blog in|sign-?_?in\b|\bsign in|connexion|se connecter|forgot|mot de passe oubli", re.I)
GRANT_RE = re.compile(r"leadAttribution\??\.grant|grantAttribution")
# Second-level public suffixes and hosting platforms: a.co.uk and b.co.uk are two sites, so are a.github.io and b.github.io.
SUFFIX2 = {"co", "com", "net", "org", "gov", "edu", "ac", "or", "ne", "gob", "gouv"}
PLATFORMS = {"github", "gitlab", "netlify", "vercel", "pages", "workers", "web", "firebaseapp", "herokuapp", "onrender", "webflow",
             "framer", "myshopify", "wixsite", "wixstudio", "lovable", "base44", "replit", "bolt", "notion", "carrd", "wordpress", "blogspot"}
ORDER = ("BLOCKER", "PRIORITY", "FIX", "WATCH", "MINOR")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.forms, self.frames, self.scripts = [], [], [], []
        self.form = self.link = None
        self.inline = False
        self.hidden_utm = []

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "form":
            self.form = {"attrs": a, "inputs": [], "classes": "", "text": ""}
            self.forms.append(self.form)
        elif tag in ("input", "textarea", "select") and self.form is not None:
            self.form["inputs"].append({**a, "tag": tag})
        elif tag == "a" and a.get("href"):
            self.link = {"href": a["href"].strip(), "text": "", "cta": a.get("data-cta", ""), "aria": a.get("aria-label", ""),
                         "handled": "data-attribution-link" in a}
            self.links.append(self.link)
        elif tag == "iframe":
            self.frames.append(a.get("src") or a.get("data-src") or "")
        if "calendly-inline-widget" in a.get("class", ""):
            self.frames.append(a.get("data-url") or "https://calendly.com/")
        if re.search(r"[?&]utm_[a-z]+=", a.get("onclick", "") + (a.get("action", "") if tag == "form" else "")):
            self.hidden_utm.append(a.get("action") or a.get("onclick"))
        elif tag == "script":
            self.scripts.append({"src": a.get("src", ""), "attrs": a, "code": ""})
            self.inline = True
        if self.form is not None:
            self.form["classes"] += " " + a.get("class", "")

    def handle_endtag(self, tag):
        if tag == "form":
            self.form = None
        elif tag == "a":
            self.link = None
        elif tag == "script":
            self.inline = False

    def handle_data(self, data):
        if self.inline and self.scripts:
            self.scripts[-1]["code"] += data
            return
        if self.form is not None:
            self.form["text"] += " " + data
        if self.link is not None:
            self.link["text"] = (self.link["text"] + " " + data.strip()).strip()


def fetch(url, timeout=25):
    """Return (status, final url, body). Status 0 means no answer."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.geturl(), r.read(4_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.geturl() or url, ""
    except Exception as e:  # DNS, TLS, timeout
        return 0, url, str(e)


def host_of(url):
    h = (urlparse(url).hostname or "").lower()
    return h[4:] if h.startswith("www.") else h


def same_site(a, b):
    if a == b or a.endswith("." + b) or b.endswith("." + a):
        return True
    x, y = a.split(".")[::-1], b.split(".")[::-1]
    n = 0
    while n < min(len(x), len(y)) and x[n] == y[n]:
        n += 1
    if n < 2 or x[n - 1] in PLATFORMS:
        return False
    return not (n == 2 and len(x[0]) == 2 and x[1] in SUFFIX2)


def utm_of(url):
    return {k: v for k, v in parse_qsl(urlparse(url).query, keep_blank_values=True) if k.lower().startswith("utm_")}


def tool_of(url):
    host, path = host_of(url), urlparse(url).path
    for key, label, native in TOOLS:
        domain, _, prefix = key.partition("/")
        if (host == domain or host.endswith("." + domain)) and path.startswith("/" + prefix):
            return domain, label, native
    return None


def naming_issues(url):
    """Problems in the UTM values of one link."""
    utm, out = utm_of(url), []
    for key in ("utm_source", "utm_medium", "utm_campaign"):
        if not utm.get(key):
            out.append(f"{key} missing")
    for k, v in utm.items():
        if k != k.lower():
            out.append(f"{k}: parameter names are lowercase")
        if v != v.lower():
            out.append(f"{k}={v}: use lowercase")
        if re.search(r"\s", v):
            out.append(f"{k}={v}: use hyphens, not spaces")
        if EMAIL_RE.search(v):
            out.append(f"{k}: contains an email address, remove it")
    m = utm.get("utm_medium", "").lower()
    if m and m not in MEDIUMS:
        out.append(f"utm_medium={m}: not in the medium list, analytics may file it under Unassigned")
    return out


def is_lead_form(form):
    a, inputs = form["attrs"], form["inputs"]
    if a.get("role") == "search" or a.get("data-attribution") == "off":
        return False
    passwords = [i for i in inputs if i.get("type", "").lower() == "password"]
    if passwords and not any(i.get("autocomplete") == "new-password" for i in passwords):
        about = " ".join([a.get(k, "") for k in ("action", "id", "class", "name")] + [form["text"]])
        if passwords[0].get("autocomplete") == "current-password" or LOGIN_RE.search(about):
            return False
    if a.get("method", "get").lower() == "get" and a.get("action", "") not in ("", "#"):
        return False
    return any(i["tag"] == "textarea" or i.get("type", "").lower() in ("email", "tel")
               or "mail" in i.get("name", "").lower() for i in inputs)


def form_fields(form):
    """The key fields present in the HTML: by name, id, or class (on the field or its wrapper)."""
    names = " ".join(i.get("name", "") + " " + i.get("id", "") for i in form["inputs"]) + form["classes"]
    return [k for k in KEY_FIELDS if re.search(r"(?<![\w-])" + k + r"(?![\w-])", names)]


def find_script(page):
    """The script itself, not the consent code that calls it."""
    for s in page.scripts:
        if (re.search(r"(^|/)attribution([.-][\w-]+)?\.js(\?|$)", s["src"]) or "data-lead-attribution" in s["attrs"]
                or re.search(r"window\.leadAttribution\s*=(?!=)", s["code"])):
            return s
    return None


def setting(page, tag, name):
    """A setting of the script: window.leadAttributionConfig first, then the data- attribute."""
    for s in page.scripts:
        m = re.search(r"leadAttributionConfig\s*=\s*\{[^}]*?\b" + name + r"['\"]?\s*:\s*['\"]([^'\"]*)", s["code"])
        if m:
            return m.group(1)
    return tag["attrs"].get("data-" + name, "") if tag else ""


def audit_page(url, body):
    p = Page()
    p.feed(body)
    here, found = host_of(url), []

    def add(level, spec, msg):
        found.append({"level": level, "id": spec, "page": url, "msg": msg})

    tag = find_script(p)
    leads = [f for f in p.forms if is_lead_form(f)]
    managed = not tag and "gtm.js" in "".join(s["src"] + s["code"] for s in p.scripts)
    domains = setting(p, tag, "domains")
    if managed:
        add("WATCH", "ATT-01", "the attribution script is not in the HTML, but a tag manager is: check in a browser that "
            "leadAttribution.get() answers")
    elif not tag:
        add("PRIORITY", "ATT-01", "the attribution script is not in the HTML")
    elif setting(p, tag, "consent") == "not-required":
        add("WATCH", "ATT-10", 'consent "not-required": the site owner must have decided this in writing')
    elif not GRANT_RE.search(body):
        add("WATCH", "ATT-10", "no call to leadAttribution.grant() in the HTML: unless an outside file makes it, "
            "nothing is remembered from one page to the next")
    for where in p.hidden_utm:
        if same_site(host_of(urljoin(url, where)) or here, here) or "location" in where:
            add("BLOCKER", "ATT-03", f"UTM inside a form action or an onclick: {where[:80]}")

    seen, targets = set(), collections.defaultdict(set)
    for l in p.links:
        try:
            full = urljoin(url, l["href"])
            host = host_of(full)
        except ValueError:  # malformed address in the page
            continue
        if not full.startswith("http"):
            continue
        if l["text"] and not l["cta"]:
            targets[l["text"].lower()].add(full.split("#")[0].rstrip("/"))
        if full in seen:
            continue
        seen.add(full)
        text = (l["text"] or l["aria"] or "(no text)")[:50]
        utm = utm_of(full)
        if same_site(host, here):
            if EMAIL_RE.search(urlparse(full).query):
                add("BLOCKER", "ATT-09", f'link "{text}" carries an email address in the page address')
            if utm:
                add("BLOCKER", "ATT-03", f'internal link "{text}" carries {", ".join(sorted(utm))}: '
                    "it erases the real source. Remove the UTM, name the button with data-cta")
            continue
        if any(EMAIL_RE.search(v) for v in utm.values()):
            add("BLOCKER", "ATT-09", f'link "{text}" sends an email address in its UTM')
        tool = tool_of(full)
        listed = tool and (tool[0] in domains or managed or l["handled"])
        if tool and not utm and not listed:
            how = f"add {tool[0]} to data-domains" if tool[2] else "pass the source with the recipe in references/form-tools.md"
            add("PRIORITY", "ATT-07", f'"{text}" sends the lead to {tool[1]} with no source: {how}')
    for src in p.frames:
        try:
            src = urljoin(url, src)
            tool = tool_of(src)
        except ValueError:
            continue
        if tool and not re.search(r"[?&#](utm_source|attr_\w+)=", src):
            add("PRIORITY", "ATT-07", f"{tool[1]} is embedded in an iframe: the script cannot fill it, "
                "use the recipe in references/form-tools.md")
    if "Calendly.initPopupWidget" in body and "utmSource" not in body:
        add("PRIORITY", "ATT-07", "the Calendly popup opens with no source: pass its utm option (references/form-tools.md)")
    for text, urls in targets.items():
        if len(urls) > 1:
            add("MINOR", "ATT-04", f'the label "{text[:40]}" leads to {len(urls)} different pages: give each link a data-cta')

    forms = []
    for i, f in enumerate(leads, 1):
        have = form_fields(f)
        name = f["attrs"].get("id") or f["attrs"].get("name") or f"form {i}"
        forms.append({"form": name, "fields": have})
        missing = [k for k in KEY_FIELDS if k not in have]
        if not tag and not managed and not have:
            add("BLOCKER", "ATT-05", f'lead form "{name}": nothing records the source or the page')
        elif missing:
            add("WATCH", "ATT-05", f'lead form "{name}": {", ".join(missing)} not declared in the HTML. The script adds '
                "them in the browser; confirm with a test lead that the form tool stores them")
    return {"url": url, "script": bool(tag), "lead_forms": forms, "links": len(p.links), "findings": found}


def audit_link(url):
    issues = [("BLOCKER", "ATT-09", m) if "email address" in m else ("FIX", "ATT-02", m) for m in naming_issues(url)]
    status, final, _ = fetch(url)
    lost = [k for k in utm_of(url) if k not in utm_of(final)]
    if status == 0:
        issues.append(("PRIORITY", "ATT-08", "no answer from this address"))
    elif status in (401, 403, 405, 429):
        issues.append(("WATCH", "ATT-08", f"HTTP {status}: the site refuses this script, check the link by hand"))
    elif status >= 400:
        issues.append(("PRIORITY", "ATT-08", f"HTTP {status}"))
    elif lost:
        issues.append(("PRIORITY", "ATT-08", f"{', '.join(lost)} lost in the redirect to {final}"))
    return [{"level": lv, "id": i, "page": url, "msg": m} for lv, i, m in issues]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pages", nargs="*", help="page URLs, or local HTML files with --base")
    ap.add_argument("--crawl", help="crawl.json written by site_crawl.py --out")
    ap.add_argument("--links", help="text file: the links published outside the site, one per line")
    ap.add_argument("--base", default="https://example.com/", help="address of a local HTML file")
    ap.add_argument("--max-pages", type=int, default=40)
    ap.add_argument("--json", help="write the full report to this file")
    args = ap.parse_args()

    urls = list(args.pages)
    if args.crawl:
        with open(args.crawl, encoding="utf-8") as fh:
            pages = [p for p in json.load(fh)["pages"] if p.get("status") == 200 and not p.get("redirects")]
        urls += [p["url"] for p in sorted(pages, key=lambda p: -p.get("inbound", 0))]
    urls = list(dict.fromkeys(urls))
    if len(urls) > args.max_pages:
        print(f"NOTE: {len(urls)} pages given, {args.max_pages} read (--max-pages). Add the form pages by hand if they are not in the list")
        urls = urls[:args.max_pages]
    links = []
    if args.links:
        with open(args.links, encoding="utf-8") as fh:
            for line in fh:
                word = re.search(r"(https?://\S+|(?:[\w-]+\.)+[a-z]{2,}(?:[/?]\S*)?)", line, re.I)
                if word:
                    links.append(word.group(1) if word.group(1).lower().startswith("http") else "https://" + word.group(1))
                elif line.strip():
                    print(f"NOTE: no link found in this line, ignored: {line.strip()[:80]}")
    if not urls and not links:
        ap.error("give at least one page, --crawl or --links")

    def one(u):
        if os.path.isfile(u):
            with open(u, encoding="utf-8", errors="replace") as fh:
                return audit_page(args.base, fh.read())
        status, final, body = fetch(u)
        if status != 200:
            return {"url": u, "script": False, "lead_forms": [], "links": 0, "unread": True,
                    "findings": [{"level": "WATCH", "id": "READ", "page": u, "msg": f"page not read (HTTP {status}): not audited"}]}
        return audit_page(final, body)

    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        results = list(pool.map(one, urls))
        link_findings = [f for fs in pool.map(audit_link, links) for f in fs]

    read = [r for r in results if not r.get("unread")]
    if urls:
        print(f"PAGES read {len(read)}/{len(urls)}  script on {sum(r['script'] for r in read)}/{len(read)}  "
              f"lead forms {sum(len(r['lead_forms']) for r in read)}")
        if not any(r["lead_forms"] for r in read):
            print("NOTE: no lead form in the HTML. If the site has one, JavaScript adds it: run the browser test of Phase 4.")
    if links:
        bad = {f["page"] for f in link_findings if f["level"] != "WATCH"}
        print(f"LINKS checked {len(links)}  clean {len(links) - len(bad)}")

    grouped = {}
    for f in [f for r in results for f in r["findings"]] + link_findings:
        grouped.setdefault((f["level"], f["id"], f["msg"]), []).append(f["page"])
    print("\nFINDINGS" if grouped else "\nNo finding")
    for (level, spec, msg), pages in sorted(grouped.items(), key=lambda x: (ORDER.index(x[0][0]), x[0][1])):
        more = f" (+{len(pages) - 1} pages)" if len(pages) > 1 else ""
        print(f"  {level:<8} {spec:<6} {msg}\n                  {pages[0]}{more}")
    if args.json:
        with open(args.json, "w", encoding="utf-8") as fh:
            json.dump({"pages": results, "links": link_findings}, fh, indent=2, ensure_ascii=False)
    serious = any(k[0] in ("BLOCKER", "PRIORITY") for k in grouped)
    return 1 if serious or (urls and not read) else 0


if __name__ == "__main__":
    sys.exit(main())
