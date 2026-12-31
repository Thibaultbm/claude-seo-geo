# City page template

For a city served without premises. For a staffed branch, use seo-local/references/location-page-template.md. IDs refer to the spec in SKILL.md.

## 1. Collection sheet (one per city, filled in by the owner)

Send it before writing. An empty line stays empty: nothing is deduced or invented.

| Question | Answer | Proof |
|---|---|---|
| Last 3 jobs in this city: what, which neighborhood, when, result | | Photos, with the customer's agreement |
| Customers here who left a review | | Link to each review |
| Where does the team start from, and how long does it take? | | |
| Travel cost and minimum price for this city | | Price list |
| What is different here (buildings, access, parking, water, networks)? | | |
| Local rules or permits that change the work | | Official page |
| Questions customers from this city ask on the phone | | |
| Neighborhoods or nearby towns covered, and those refused | | |
| Local partners, suppliers, sites, events | | |

Decision: fewer than 1 job, 1 review and 2 other facts (CITY-02) means no page yet. Put the city on the region page.

## 2. Page

```
Title:   {service} in {city} | {brand}
H1:      {service} in {city}

[Intro]  {service} in {city}: {one fact true only here}. {response time from base}. {price from}.
         [Call or book]

H2: Our latest jobs in {city}
         {neighborhood}, {month year}: {problem}. {what was done}. {result}. [real photo]
         (2 or 3 jobs)

H2: What changes in {city}
         {building type / access / permit}: {what it means for the customer}. [source if it is a rule]

H2: Prices in {city}
         Table: service, price or range, travel cost

H2: Where we work and how fast
         {neighborhoods}. We leave from {base}: {time}. We do not cover {areas}.

H2: What customers in {city} say
         "{exact words}", {first name}, {date}, [link to the review]

H2: Questions from {city}
         3 or more, answer first

[Contact on the page]
Links: region page, {service} page, 2 or 3 neighboring cities
```

## 3. A copied paragraph and a real one

Fictional example, to show the difference. Do not reuse its facts.

Copied: "Looking for a plumber in Villeurbanne? Our team of experienced professionals offers quality plumbing services in Villeurbanne and its surroundings. Contact us today." Replace the name of the city: still true. No page.

Real: "Plumber in Villeurbanne: in the towers of the Gratte-Ciel district the water shut-off is often shared by the whole column, so we call the building manager before we come. We leave from Lyon 3, and travel is included." Replace the name of the city: false. This paragraph justifies a page.

## 4. JSON-LD, city without premises (CITY-11)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": "https://example.com/plumber/villeurbanne/#service",
      "name": "Plumber in Villeurbanne",
      "serviceType": "Plumbing",
      "url": "https://example.com/plumber/villeurbanne/",
      "areaServed": { "@type": "City", "name": "Villeurbanne" },
      "provider": { "@id": "https://example.com/#business" }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Plumber", "item": "https://example.com/plumber/" },
        { "@type": "ListItem", "position": 2, "name": "Lyon area", "item": "https://example.com/plumber/lyon-area/" },
        { "@type": "ListItem", "position": 3, "name": "Villeurbanne" }
      ]
    }
  ]
}
```

`https://example.com/#business` must exist on the site: the business entity, defined once on the homepage. Add `offers` only when the price is visible on the page. Validate with seo-schema-markup.

## 5. Before publishing

- [ ] The three go answers are written down (CITY-01)
- [ ] The first paragraph becomes false when the city changes (CITY-03)
- [ ] Every job, photo and review comes from this city (CITY-02)
- [ ] No suggested office, address or map pin (CITY-05)
- [ ] The customer can call or book without leaving the page (CITY-07)
- [ ] Linked from the region page, links back, in the sitemap (CITY-09)
- [ ] No `{to confirm}`, no em dash, no en dash
