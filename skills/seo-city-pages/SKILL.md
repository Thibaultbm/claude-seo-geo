---
name: seo-city-pages
description: "Decide, write and check the pages a business publishes for each city or area it serves ('{service} {city}'), without creating doorway pages. Input: the services, the base, the list of cities, and the real jobs, reviews and constraints in each one. Output: a go or no-go decision per city, a region page plus the city pages that deserve to exist, a brief and copy built on facts true only in that city, metadata, Service or LocalBusiness JSON-LD, internal links, a side-by-side test and a plan for merging pages that are copies. Use when the user wants a page per city, town, neighborhood or service area, serves several cities from one base, has city pages that do not rank or are not indexed, has find-and-replace or AI-generated city pages, or asks how many city pages to create. For the page of a real branch and its Google Business Profile, use seo-local."
license: MIT
metadata:
  author: "Sorank (https://sorank.com)"
  version: "1.0.0"
---

# City pages: one page per city, only when the city gives it something to say

A plumber based in Lyon who works in twelve towns wants to appear in all twelve. The usual answer is one text copied twelve times with the name of the town replaced. Google has a name for it, doorway abuse, and the visitor learns nothing. This skill starts from the opposite question: what does the business know, do or prove in this city that is not true in the next one? The answer decides whether the page exists.

Evidence levels: **official** (Google documentation, in Sources), **field heuristic** (observed in 1100+ real agency audits over the last 7 years, not lab-measured), **field rule** (a working rule of this skill).

## When to use this skill

| Situation | Skill |
|---|---|
| Pages for cities or areas served, with or without an office there | This skill |
| The page of a real, staffed branch, its Google Business Profile, Maps, citations | seo-local |
| The main service page, not tied to a city | seo-content-service-page |
| Which "{service} {city}" queries people type | seo-keyword-research |
| Collecting reviews in each city | seo-google-reviews |
| JSON-LD details | seo-schema-markup |
| Linking the whole site | seo-internal-linking |

**Branch page or city page?** A branch page describes a place the customer can visit: address, hours, map, one profile. A city page describes a service delivered in a city. If the business has a staffed branch in the city, the branch page is the city page: build one, with seo-local, never two competing for the same query.

## Google's rule

Google's spam policies define doorway abuse as pages created to rank for specific, similar queries that lead users to intermediate pages less useful than the final destination. Two of its examples describe bad city pages: pages targeted at specific regions or cities that funnel users to one page, and substantially similar pages that are closer to search results than a clearly defined, browseable hierarchy. Mass-producing pages without adding value for users falls under scaled content abuse, whatever the tool (official).

City pages are therefore not forbidden. Interchangeable ones are. Tell the user before planning: twelve cities does not mean twelve pages.

## Phase 1. The spec

Common requirements C-01 to C-28 (title, meta, H1, canonical, images, discovery and the rest): skills/seo-geo-audit/references/common-page-spec.md. The service copy itself follows seo-content-service-page. The rows below add what a city page needs, and detail LOC-15 of seo-local and SVC-24 of seo-content-service-page.

| ID | Requirement | Threshold | Verified by | Why |
|---|---|---|---|---|
| CITY-01 | The page passed the go or no-go test | Demand, real service and local material, all three | manual (Step 1) | A page without material is a doorway page |
| CITY-02 | Local material on the page | 1+ job done in the city with a real photo, 1+ review from a customer there, and 2+ other facts true only there | manual, section_audit "reviews", "images" | The difference between a page and a copy (field heuristic) |
| CITY-03 | The first paragraph could not be moved to another city | Fails if it still reads true with another city name | manual, side-by-side test | Visitors and engines decide early |
| CITY-04 | "{service} {city}" in its places | Title, H1, URL, meta, first paragraph, 1+ image alt | kw_placement_low, kw_not_in_intro, manual | The placement matrix applied to the place |
| CITY-05 | Honest presence | No address, map pin or "our office in {city}" where there is none; the page says where the team comes from | manual | False information, and a Business Profile risk if repeated there |
| CITY-06 | Practical facts as sentences | Areas covered, travel or response time, price or range, travel cost, opening hours | section_audit "price_in_text", manual | What the customer asks, and what an assistant can quote |
| CITY-07 | The visitor can act on the page | Phone, form or booking on the page itself, not a link to a general page | section_audit "cta" | A page that only passes visitors on is the doorway pattern |
| CITY-08 | Local questions | 3+ questions asked by customers of this city | section_audit "faq" | Permits, parking, building types, delays |
| CITY-09 | A visible hierarchy | Linked from the region page and its service page, links back to both, and to 2 or 3 neighboring cities | section_audit "internal_links", site_crawl.py orphans | "Clearly defined, browseable hierarchy" is Google's own wording |
| CITY-10 | One page per service and city pair | No second page on the same query | site_crawl.py cannibalization | Two pages compete and neither wins |
| CITY-11 | Correct markup | Service with `areaServed` when there is no premises; LocalBusiness subtype only for a real establishment | jsonld_invalid, schema_fields, manual | Markup must describe what exists |
| CITY-12 | A named owner and a review date | Facts checked at least once a year (field rule) | manual | Prices, delays and teams change |

## Phase 2. Audit the existing pages

Run these scripts before any manual download of the pages: they crawl the site, read the sitemap and compare titles on their own. The commands start from the folder that contains `skills/`. Once installed, that folder is usually elsewhere: `.claude/skills/` in the project, `~/.claude/skills/` for the user, or the plugin folder. Find it from the path of this file and replace `skills/` with it. If a script is missing or not allowed to run, say so, read the pages directly and mark the rows it covers "Not verifiable": never report a script result that was not produced.

```
python3 skills/seo-internal-linking/scripts/site_crawl.py https://example.com --out crawl.json
python3 skills/seo-geo-audit/scripts/seo_audit.py https://example.com/plumber-villeurbanne/ https://example.com/plumber-bron/
python3 skills/seo-page-sections/scripts/section_audit.py --type location https://example.com/plumber-villeurbanne/
```

| Output | Row |
|---|---|
| Orphans, weak inbound links | CITY-09 |
| Duplicate titles, meta and H1, cannibalization candidates | CITY-03, CITY-10 |
| thin_content | CITY-02 |
| kw_placement_low, kw_not_in_intro | CITY-04 |
| jsonld_invalid, schema_fields | CITY-11 |
| section_audit: reviews, images, price_in_text, faq, cta, internal_links | CITY-02, CITY-06 to CITY-09 |

`--type location` expects an address, hours and a map. On a page for a city without premises, `contact_details`, `opening_hours` and `map_embed` may be reported missing: mark them not applicable and do not add a false address to satisfy the script.

**The side-by-side test**, which no script here performs. Open two city pages next to each other and strike out the city names, then everything identical. Read what is left:

| What is left | Verdict |
|---|---|
| Nothing, or a population figure and a paragraph on the city's history | Doorway page: enrich or merge |
| One review or one photo | Weak: complete the material within the review cycle, otherwise merge |
| Jobs, reviews, constraints, delays, prices of this city | Real page: keep and improve |

Search Console, when the user gives access: clicks and impressions per city page over 12 months, and the indexing status. Without access, write "not verified".

## Phase 3. Benchmark

Search "{service} {city}" from inside the city when possible, and take 3 to 5 local businesses that rank, not directories.

```
python3 skills/seo-geo-audit/scripts/page_benchmark.py --type location https://client.com/plumber-villeurbanne/ https://rival1.com/villeurbanne/ https://rival2.com/plombier-villeurbanne/ https://rival3.com/
```

Note the blocks that half of them have and the client does not, then the information gain: what the client can prove in this city and nobody shows. If only directories and national brands rank, the local proof is the opening. If the results are the same as for the neighboring big city, one page for both is enough.

## Phase 4. Build

### Step 1. Go or no-go, city by city

Ask the owner for the raw material before writing a line. The collection sheet is in `references/city-page-template.md`.

| Question | Go | No-go |
|---|---|---|
| Do people search for this service in this city? | Queries seen in Search Console, autocomplete or a keyword tool | No trace of demand |
| Does the business really work there? | Jobs done, a stated travel time | "We could go" |
| Is there something true only here? | The material of CITY-02 is available | Only the name changes |

- Three go: a page.
- Demand and real service, but no material yet: a paragraph on the region page now. The page comes when the first jobs and reviews exist.
- Anything else: the city is named in the list on the region page, nothing more.

**When the user asks for many pages with the same text** ("40 cities, just change the name"): say no to that version in one sentence, with the reason, then deliver what can be published now, the region page. Do not write the copies "as drafts", and do not write a city page whose local facts are all `{to confirm}`: hand over the collection sheet instead.

**The list of cities comes from the owner or from the site.** Never complete it from a map or from general knowledge to reach the number asked for: a city where nobody goes is a false promise. If the user names five cities and says "etc.", write the five, marked `{to confirm}`, and ask for the rest.

Publish in small groups, starting with the cities that have the most material, and look at Search Console before the next group (field rule). There is no safe or forbidden number of pages: the limit is the material available.

### Step 2. The architecture

```
/plumber/                       main service page
/plumber/lyon-area/             region page: map of the area, every city served, shared proof
/plumber/villeurbanne/          city page (go)
/plumber/bron/                  city page (go)
                                other cities: named on the region page, no page
```

Keep the URL pattern the site already uses. The region page targets "{service} {region}", lists every city the owner confirmed, links to those that have a page, and explains how the area is covered: base, travel times, teams. It must be useful without the city pages.

### Step 3. Write the page

Order of the blocks, with the fill-in template in `references/city-page-template.md`:

1. H1 "{service} in {city}", first paragraph with a fact from this city, call to action.
2. Recent jobs in the city: problem, neighborhood, result, photo, date.
3. What is specific here: housing, network, access, parking, local rules or permits. Each statement is sourced or comes from the owner.
4. Services and prices, travel cost included.
5. Areas covered and response time, with the place the team starts from.
6. Reviews from customers of this city, exact words.
7. Questions asked here, 3 or more.
8. Contact on the page, links to the region page, the service page and 2 or 3 neighboring cities.

```
Title:            {service} in {city} | {brand}                     (50-60 characters)
URL:              follow the existing pattern, one city per URL
H1:               {service} in {city}
Meta description: {promise in this city}. {local proof}. {action}.   (160 characters maximum)
```

What does not count as local content: the city's history, its population, a list of monuments, the weather, a paragraph rewritten by an AI with the same meaning. They are true and useless to a person looking for a plumber.

Shared text is acceptable for what is really the same everywhere (guarantee, method, certifications). Keep it short and link to the service page for the detail.

**With AI or a spreadsheet.** Producing pages from data is acceptable when each line of the data contains real local facts, and forbidden in practice when the only variable is the city. An empty cell means the block disappears or the page is not published; the model never fills it. Every job, review, delay and price comes from the owner, otherwise `{to confirm}`.

### Step 4. Markup

Without premises in the city: `Service` with `serviceType`, `areaServed` (the city) and `provider` pointing by `@id` to the business defined once on the site. With a real establishment: the LocalBusiness subtype, handled by seo-local. In both cases a BreadcrumbList, and no `aggregateRating` of the business about itself. Skeleton in the reference; details in seo-schema-markup.

### Step 5. Repair a set of copied pages

1. List all city pages with clicks, impressions, inbound links and the result of the side-by-side test.
2. Sort them: **keep** (real material), **enrich** (demand, and material the owner can supply now), **merge** (the rest).
3. Merge: move anything useful to the region page, redirect with a 301 to the region page or the nearest real page, fix internal links and take the URL out of the sitemap.
4. Never delete or redirect without the owner's agreement and a copy of the list of URLs. A page that brings leads is handled last.

## GEO layer

- "Best {trade} in {city}" is answered with a short list of names. The page contributes when facts stand alone: "We reach Villeurbanne in {to confirm} minutes from our workshop in Lyon 3."
- Use the same name, phone and service area on the page, the Business Profile and the directories (seo-local, CIT-02).
- The text must be in the HTML sent by the server and AI search bots must be allowed (seo-technical).
- Follow whether assistants name the business, city by city, with geo-tracking.

## Acceptance test

1. The scripts of Phase 2 run again: no high or critical finding, no orphan, no cannibalization pair among the city pages.
2. Side-by-side test against the closest city page: jobs, reviews and practical facts are all different.
3. Remove the city name from the first paragraph: a reader can still tell which city it is about, or at least that it is not the others.
4. Every local fact has a source: the owner, a photo, a dated review, an official page. No `{to confirm}` left online.
5. No address or map suggests an office that does not exist.
6. The page is reached in a click from the region page and is in the sitemap.

## Common mistakes

| Mistake | Consequence | Correct move |
|---|---|---|
| One text, 40 cities | Doorway abuse, pages ignored or a manual action | Go or no-go, then real material |
| A rented address or a virtual office to "be" in a city | Business Profile suspension risk | Service area, honest page |
| A branch page and a city page on the same query | They compete with each other | One page |
| City pages linked only from the footer or the sitemap | No hierarchy, orphan pages | Region page and neighboring links |
| Local color as padding (history, population) | Nothing for the customer | Jobs, prices, delays, rules |
| A review from another city moved to this page | False proof | No review yet: ask for one (seo-google-reviews) |
| Every page redirects the visitor to one contact page | The doorway pattern itself | Contact on the page |
| Deleting weak pages without a redirect | Links and history lost | Merge with a 301 |

## Deliverable

```markdown
## 1. Decision per city
| City | Demand (source) | Real service | Local material | Decision (page / region paragraph / list) |

## 2. Spec scorecard and audit
| ID | Requirement | Status (Pass / Fail / Not verifiable) | Evidence |

## 3. Benchmark
Competitor table for each priority city, information gain chosen

## 4. Build
Architecture, region page, then for each city: metadata, copy block by block, JSON-LD, internal links; pages to merge and redirects

## 5. Acceptance
Side-by-side result, scripts re-run, facts still {to confirm}
```

## References

- `references/city-page-template.md`: collection sheet for the owner, page template, JSON-LD, worked comparison of a copied paragraph and a real one. Load it when collecting material or writing.

## Sources

- Google, spam policies (doorway abuse, scaled content abuse): https://developers.google.com/search/docs/essentials/spam-policies
- Google Business Profile guidelines (real locations, service areas): https://support.google.com/business/answer/3038177
- Google, LocalBusiness structured data: https://developers.google.com/search/docs/appearance/structured-data/local-business
- Google, structured data policies (markup matches visible content): https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- Field heuristics: 1100+ real agency audits over the last 7 years, observational
