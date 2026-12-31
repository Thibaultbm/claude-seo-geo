---
name: seo-google-reviews
description: "Get more Google reviews, answer them, and stay inside Google's rules. Input: a Google Business Profile, its review history, and the way customers are served. Output: a scorecard, the review gap against the 3 local pack leaders, a monthly target, the ask routine (who, when, which channel) with ready messages, reply templates for positive, negative and suspected fake reviews, and the reporting procedure for reviews that break the rules. Never bought reviews, never a gift for a review, never a filter that sends only happy customers to Google. Use when the user asks how to get more Google reviews, wants a review request message or QR code, needs a reply to a bad or fake review, has reviews that disappeared or came in bursts, or has a rating below competitors. For the whole Google Business Profile, categories, citations or Maps ranking, use seo-local."
license: MIT
metadata:
  author: "Sorank (https://sorank.com)"
  version: "1.0.0"
---

# Google reviews: get them, answer them, keep them

A business with good work and few reviews rarely has a quality problem. It has no routine: nobody asks, or somebody asks once a year and twenty reviews land in a week. This skill builds the routine, writes the messages and the replies, and keeps the profile clear of the practices that get reviews removed.

Evidence levels, labeled throughout:

- **Official**: written in Google's policy or help pages, or in a regulator's rule, linked in Sources.
- **Measured**: an industry survey, linked in Sources.
- **Field heuristic**: observed in 1100+ real agency audits over the last 7 years, not lab-measured.

## When to use this skill

| Situation | Skill |
|---|---|
| Get more Google reviews, answer them, deal with fake or missing ones | This skill |
| Google Business Profile categories, services, photos, suspension, Maps ranking, directories | seo-local |
| Put reviews on a page of the site | The skill of that page type (seo-city-pages, seo-content-service-page, seo-content-product-page) |
| Review stars in search results, review markup | seo-schema-markup |
| Links and mentions on other sites | seo-backlinks |
| Whether AI assistants recommend the business | geo-tracking |

## The rules come first

Read this table to the user before building anything. Several habits sold as "review strategy" are forbidden.

| Practice | Status | Do this instead |
|---|---|---|
| Paying for reviews, or giving a discount, a gift, a free service or a prize draw entry for one | Forbidden (official) | Ask, thank, offer nothing |
| Offering something so that a customer changes or deletes a bad review | Forbidden (official) | Fix the problem, reply, leave the decision to them |
| Asking only happy customers, or sending unhappy ones to a private form first (review gating) | Forbidden: Google bans soliciting positive reviews selectively (official) | Send the same link to every customer |
| Discouraging or prohibiting negative reviews, in a contract or in person | Forbidden (official) | Reply to them |
| Asking for specific content: a keyword, a city, the name of an employee | Forbidden (official) | Ask an open question, or nothing at all |
| Setting employees a number of reviews to collect | Forbidden (official) | Track asks sent, as a habit of the team |
| Pressing the customer to write the review on the premises | Forbidden (official) | Display the QR code, send the link, let them choose |
| Reviews by the owner, employees, family or competitors; swaps between businesses | Forbidden: fake engagement or conflict of interest (official) | Real customers only |
| Displaying a QR code, printing it on receipts, sending the link by email or chat | Allowed, and suggested by Google (official) | This is the routine below |

The penalty is not only the removal of the reviews. Google can block new reviews on the profile for a period and unpublish the existing ones (official). Fake reviews and undisclosed incentivized ones are also illegal in several markets, including under the US FTC rule (official). If the user asks for one of these practices, refuse it, say why in one sentence, and give the replacement.

## Phase 1. The spec

REV-01 to REV-07 carry the same meaning as in seo-local, which lists them in short form. REV-08 to REV-12 exist only here.

| ID | Requirement | Threshold | Verified by | Evidence |
|---|---|---|---|---|
| REV-01 | A monthly target sized from the gap, owned by the business and never handed to staff as a quota | (leader count minus current count) / 12, plus the leader's monthly pace | Phase 2 table | Field heuristic; quota ban official |
| REV-02 | Steady flow | Some reviews every week, no burst after months of silence | Dates of the last 20 reviews | Field heuristic; unusual volumes or patterns are a removal ground (official) |
| REV-03 | Every customer is asked, at the moment the work is finished | Same day | Ask log | Field heuristic for timing; "every" is official |
| REV-04 | A path of one tap | The profile's own review link and QR code, tested on a phone without the owner's account | Manual test | Field heuristic |
| REV-05 | Every review gets a reply, written for that review | 100%, negatives first | Reply count on the profile | Field heuristic |
| REV-06 | The request does not say what to write | No rating, keyword, city or employee name requested | Reading the messages | Official |
| REV-07 | No bought, rewarded, filtered, swapped or fake review | 0 | Owner interview | Official |
| REV-08 | No private information in a reply | No full name, address, invoice, health or case detail | Reading the replies | Official |
| REV-09 | One person is responsible, with a backup | Named | Owner interview | Field rule |
| REV-10 | Reviews that break a policy are reported, never the ones that are only unpleasant | Each report names the policy broken | Reviews Management Tool | Official |
| REV-11 | Causes repeated in the reviews are fixed at the source | One operational action per repeated complaint | Monthly review | Field rule |
| REV-12 | Reviews shown on the site are real and traceable | Exact words, first name, date, link to the profile | Page check | Field rule |

## Phase 2. Audit and gap

Everything here is read by hand on the public profile. No script in this pack reads Google reviews: never present a figure that was not read on the screen, and date it.

**1. The history.** Total, rating, dates of the last 20 reviews, share with a reply, tone of the replies, complaints that come back.

**2. The leaders.** Search "{service} {city}" from inside the area served (distance changes the results) and note the 3 businesses of the local pack.

| Signal | Client | Leader A | Leader B | Leader C |
|---|---|---|---|---|
| Reviews, total | | | | |
| Average rating | | | | |
| Reviews in the last 30 days | | | | |
| Reviews in the last 90 days | | | | |
| Date of the latest review | | | | |
| Share of the last 20 with a reply | | | | |

**3. The target (REV-01).** Worked example: the leader has 240 reviews and gains 6 a month, the client has 12. (240 - 12) / 12 + 6 = 25 new reviews a month to catch up in a year. Then compare with the number of customers served each month:

- Target well below the number of customers: realistic, start the routine.
- Target close to or above it: not realistic. Say so. Compete on recency, on the detail customers give of their own accord, and on replies, and set the goal on asks sent (100% of customers) rather than on the count.

Not every ask becomes a review. After the first month, divide reviews received by asks sent, and use the business's own rate. Do not quote a general conversion rate.

**4. Five questions to the owner.** They are not on the profile:

1. How many customers do you serve per month, and at what moment is the work finished?
2. Who sees the customer at that moment, and what do they have in hand (invoice, tablet, phone)?
3. Which channel do customers already answer: SMS, WhatsApp, email? Did they agree to be contacted there?
4. Has anyone ever offered something for a review, or used a tool that sorts customers by satisfaction? If yes, stop it today.
5. Who will answer reviews, and who replaces them?

## Phase 3. The ask routine

1. **Get the link and the QR code** from the profile: Read reviews, then Get more reviews (from a computer for the QR code). Test both on a phone.
2. **Choose the moment**: the job is done, the result is visible, the order is delivered. A request sent days later converts far less (field heuristic).
3. **Choose one main channel** according to the trade:

| Trade | Moment | Channel |
|---|---|---|
| Home services (plumber, electrician, cleaner) | End of the visit | SMS the same day, QR code on the invoice |
| Restaurant, shop, salon | After payment | QR code on the receipt or at the exit; staff never stand over the customer |
| Clinic, dentist, therapist | After the appointment | Neutral message with no mention of the care received; check the rules of the profession first |
| Lawyer, accountant, agency | File closed or milestone delivered | Personal email from the person in charge |
| Online store with a physical point | Order delivered or collected | Follow-up email |

4. **Send it to everyone**: same message, same link, whatever the customer's mood. That is what separates a routine from gating.
5. **One reminder at most**, a few days later, then stop (field rule).
6. **Keep a log**: date, customer reference, channel, asked yes or no. It gives the real conversion rate and shows weeks without asks.
7. **Do not clear a backlog in one day.** Past customers can be asked, in small weekly groups, starting with the most recent.

Messages for each channel, first request and reminder: `references/templates.md`.

**Detail without a script.** Reviews that name the service and the place help readers, and give Google and AI assistants something to quote (field heuristic). The customer must bring that detail alone. What is allowed is a message that recalls the job as a fact ("thank you for trusting us with your bathroom in Croix-Rousse"). What is not: "please mention the bathroom and Croix-Rousse".

## Phase 4. Replies

Replies are public and Google reviews them against its content policies before publication (official). Write for the next person who reads the page, not for the author of the review.

| Review | Reply |
|---|---|
| Positive with detail | Thank by first name if it is displayed, pick up one detail of the review, add one useful fact |
| Positive, no text | One short sentence; vary it |
| Negative, justified | Acknowledge the fact, apologize, state what was corrected, give a direct contact |
| Negative, partly wrong | Acknowledge the experience, correct one fact calmly, no debate, direct contact |
| Suspected fake | "We find no trace of this visit" plus a contact, then report it if it breaks a policy |
| Rating with an insult or private data | Report it; reply only if it stays online, in one neutral sentence |

Rules for all of them:

1. Short, polite, conversational; no promotion and no offer in a reply (official guidance).
2. Never the same text pasted twice. Google itself advises replies that add something over a repeated "thank you" (official). If time is short, answer negatives and questions first, then the rest.
3. The service or the city once when the sentence needs it, never as a keyword. The customer's own words count more than the owner's (field heuristic).
4. Nothing private, not even to prove the reviewer wrong. In health, law and finance, do not even confirm that the person is a client.
5. Never accuse the author. Never offer compensation in public, and never tie compensation to the review in private.
6. Prepare drafts, and let the owner publish. Facts the owner has not confirmed stay as `{to confirm}`.

### Report a review

1. Check that it breaks a policy: spam, conflict of interest, insult, off topic, private information. Being unfair or unpleasant is not a ground, and Google does not arbitrate disputes between a business and a customer (official).
2. Report it from the profile or from the Reviews Management Tool. The evaluation usually takes several days (official).
3. If it is refused, one appeal is possible, in the same tool (official). Prepare it: policy concerned, evidence, no emotion.
4. A demand for money against the removal of bad reviews is extortion. Pay nothing, keep the messages, use Google's dedicated report form.

### Reviews that disappeared

Google removes the reviews it identifies as spam with automated detection (official). It does not tell the business which signal was used, so check the likely causes in this order (field heuristic): a recent burst, an incentive, several reviews written from the business's own premises, reviews from employees or family. Fix the cause. Do not ask customers to post the same review again.

## Where reviews also work

- **Local pack.** Google documents relevance, distance and prominence as its local factors, and the Whitespark survey places review signals among the top groups (official, then measured). No review count guarantees a position. The other levers are in seo-local.
- **The site.** Show reviews on the page they concern, by service and by city (seo-content-service-page, seo-city-pages). Reviews of a business on its own site do not produce stars in Google, whatever the markup (seo-schema-markup).
- **AI assistants.** For "best {trade} in {city}", assistants draw on profiles and review platforms. Precise reviews and factual replies give them sentences to quote (field heuristic). Measure it with geo-tracking.

## Acceptance test

1. The link and the QR code open the review window on a phone that does not belong to the business.
2. The messages pass REV-06 when read aloud: no rating, no keyword, no name, no reward, no sorting of customers.
3. The last 20 reviews all have a reply, and no two replies are identical.
4. The log exists, the person responsible is named, and the first week of asks is recorded.
5. Next check set in one month: reviews gained, asks sent, conversion rate, gap with the 3 leaders.

## Common mistakes

| Mistake | Consequence | Correct move |
|---|---|---|
| "10% off for a review" | Reviews removed, profile restricted | Ask with nothing in exchange |
| "Satisfied? Google. Unhappy? This form." | Selective solicitation, forbidden | One link for all |
| Asking 300 past customers on the same day | A burst that looks manipulated | Small weekly groups |
| "Mention our emergency service in Lyon" | Specific content requested, forbidden | Recall the job, ask an open question |
| A bonus for the employee named most often | Staff quota and requested names, forbidden | Team habit, asks logged |
| Arguing with a one-star review | The next reader sees the tone, not the facts | Fact, correction, contact |
| Reporting every bad review | Refused, time lost | Report only policy violations |
| Aiming for a perfect 5.0 | Pushes toward filtering; Google notes that a mix often feels more trustworthy | Aim for recent, real, answered |

## Deliverable

```markdown
## 1. Scorecard
| ID | Requirement | Status (Pass / Fail / Not verifiable) | Evidence |

## 2. Gap with the 3 leaders
Table with the date of reading, monthly target and its calculation, realistic or not

## 3. Ask routine
Moment, channel, person responsible, link and QR code locations, messages, log

## 4. Replies
Drafts for the reviews without a reply, templates for the next ones, reviews to report and the policy broken

## 5. Acceptance and next check
```

## References

- `references/templates.md`: request messages by channel, reply templates, appeal text, log format. Load it when writing messages or replies.

## Sources

- Google, prohibited and restricted content (incentives, selective solicitation, specific content, staff quotas, conflict of interest): https://support.google.com/contributionpolicy/answer/7400114
- Google, tips to get more reviews and write better replies: https://support.google.com/business/answer/3474122
- Google, create a link or QR code to request reviews: https://support.google.com/business/answer/16816815
- Google, manage customer reviews: https://support.google.com/business/answer/3474050
- Google, report inappropriate reviews, one-time appeal: https://support.google.com/business/answer/4596773
- Google, Business Profile restrictions for policy violations: https://support.google.com/business/answer/14114287
- Google, how local ranking works: https://support.google.com/business/answer/7091
- US FTC, final rule banning fake reviews and testimonials (16 CFR Part 465): https://ftc.gov/news-events/news/press-releases/2024/08/ftc-announces-final-rule-banning-fake-reviews-testimonials
- Whitespark, Local Search Ranking Factors (industry expert survey): https://whitespark.ca/local-search-ranking-factors
- Field heuristics: 1100+ real agency audits over the last 7 years, observational
