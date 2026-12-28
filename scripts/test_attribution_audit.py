#!/usr/bin/env python3
"""Offline fixtures for skills/seo-lead-attribution/scripts/attribution_audit.py.

Usage: python3 scripts/test_attribution_audit.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "skills/seo-lead-attribution/scripts"))
import attribution_audit as A  # noqa: E402

URL = "https://www.example.com/pricing"
GRANT = "<script>whenReady(function () { window.leadAttribution.grant() })</script>"
TAG = GRANT + '<script src="/attribution.js" defer data-domains="calendly.com"></script>'
GTM = '<script src="https://www.googletagmanager.com/gtm.js?id=GTM-1"></script>'
DECLARED = "".join(f'<input type="hidden" name="{k}">' for k in A.KEY_FIELDS)
WRAPPED = "".join(f'<div class="field {k}"><input type="hidden" name="input_1"></div>' for k in A.KEY_FIELDS)
LOGIN = '<form method="post"><input type="email"><input type="password" autocomplete="current-password"></form>'


def form(extra=""):
    return f'<form method="post" action="/send" id="quote"><input type="email" name="email">{extra}</form>'


def ids(html):
    return {(f["level"], f["id"]) for f in A.audit_page(URL, html)["findings"]}


CASES = [
    ("bare form, no script", ids(form()), {("PRIORITY", "ATT-01"), ("BLOCKER", "ATT-05")}),
    ("script and declared fields", ids(TAG + form(DECLARED)), set()),
    ("script, fields not declared", ids(TAG + form()), {("WATCH", "ATT-05")}),
    ("fields declared by wrapper class", ids(TAG + form(WRAPPED)), set()),
    ("UTM on an internal link", ids(TAG + '<a href="/contact?utm_source=site">Go</a>'), {("BLOCKER", "ATT-03")}),
    ("UTM on a subdomain link", ids(TAG + '<a href="https://app.example.com/?utm_source=site">Go</a>'), {("BLOCKER", "ATT-03")}),
    ("booking link, tool listed", ids(TAG + '<a href="https://calendly.com/me">Book</a>'), set()),
    ("booking link, tool not listed", ids(GRANT + '<script src="/attribution.js"></script><a href="https://calendly.com/me">Book</a>'),
     {("PRIORITY", "ATT-07")}),
    ("host that only looks like a tool", ids(TAG + '<a href="https://local.com/x">Local</a>'), set()),
    ("a Google Doc is not a form", ids(TAG + '<a href="https://docs.google.com/document/d/1">Doc</a>'), set()),
    ("embedded form", ids(TAG + '<iframe src="https://tally.so/embed/abc"></iframe>'), {("PRIORITY", "ATT-07")}),
    ("search and login forms ignored", ids(TAG + '<form action="/s"><input type="email"></form>' + LOGIN), set()),
    ("same label, two targets", ids(TAG + '<a href="/a">Learn more</a><a href="/b">Learn more</a>'), {("MINOR", "ATT-04")}),
    ("same label, data-cta", ids(TAG + '<a href="/a" data-cta="a">Learn more</a><a href="/b" data-cta="b">Learn more</a>'), set()),
    ("malformed address", ids(TAG + '<a href="http://[bad">x</a>'), set()),
    ("consent waived", ids('<script src="/attribution.js" data-consent="not-required"></script>'), {("WATCH", "ATT-10")}),
    ("consent code alone is not the script", ids(GRANT + form()), {("PRIORITY", "ATT-01"), ("BLOCKER", "ATT-05")}),
    ("another file with attribution in its name", ids('<script src="https://x.com/marketing-attribution.js"></script>'), {("PRIORITY", "ATT-01")}),
    ("hashed file name", ids(GRANT + '<script src="/js/attribution.a1b2c3.js"></script>'), set()),
    ("no grant call", ids('<script src="/attribution.js"></script>'), {("WATCH", "ATT-10")}),
    ("tag manager", ids(GTM + form(DECLARED)), {("WATCH", "ATT-01")}),
    ("settings in leadAttributionConfig", ids(GRANT + "<script>window.leadAttributionConfig = { consent: 'required', domains: 'calendly.com' }</script>"
                                              '<script src="/attribution.js"></script><a href="https://calendly.com/me">Book</a>'), set()),
    ("recipes of form-tools.md", ids(TAG + '<a href="https://x.typeform.com/to/a" data-attribution-link>Q</a><iframe src="https://calendly.com/me?utm_source=x"></iframe>'), set()),
    ("malformed iframe", ids(TAG + '<iframe src="https://[bad"></iframe>'), set()),
    ("Calendly widget", ids(TAG + '<div class="calendly-inline-widget" data-url="https://calendly.com/me"></div>'), {("PRIORITY", "ATT-07")}),
    ("Calendly popup", ids(TAG + "<script>Calendly.initPopupWidget({url:'x'})</script>"), {("PRIORITY", "ATT-07")}),
    ("UTM in onclick", ids(TAG + '''<button onclick="location.href='/a?utm_source=site'">Go</button>'''), {("BLOCKER", "ATT-03")}),
    ("UTM in a form action", ids(TAG + '<form method="post" action="/s?utm_source=site"></form>'), {("BLOCKER", "ATT-03")}),
    ("email in a page address", ids(TAG + '<a href="/thanks?email=a@b.com">x</a>'), {("BLOCKER", "ATT-09")}),
    ("login without autocomplete", ids(TAG + '<form method="post"><input type="email"><input type="password"><button>Log in</button></form>'), set()),
    ("same page with and without anchor", ids(TAG + '<a href="/c">Contact</a><a href="/c#f">Contact</a><a href="/c/">Contact</a>'), set()),
    ("sibling subdomains are one site", A.same_site("blog.e.com", "app.e.com") and not A.same_site("a.co.uk", "b.co.uk")
     and not A.same_site("a.github.io", "b.github.io"), True),
    ("clean link", A.naming_issues("https://e.com/?utm_source=linkedin&utm_medium=social&utm_campaign=launch"), []),
    ("dirty link", len(A.naming_issues("https://e.com/?utm_source=LinkedIn&utm_medium=post&utm_content=a@b.com")), 4),
]

failed = 0
for name, got, want in CASES:
    ok = got == want
    failed += not ok
    print(("ok    " if ok else "FAIL  ") + name + ("" if ok else f"\n      got  {got}\n      want {want}"))
print(f"\n{len(CASES)} cases, {failed} failed")
sys.exit(1 if failed else 0)
