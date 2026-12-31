# Using these skills outside Claude Code

Every skill in this repository is plain markdown that follows the open Agent Skills format (https://agentskills.io). Nothing here depends on Claude Code internals, so the same files work in any agent that can read instructions from disk.

## Claude Code

Install as a plugin (recommended):

```
/plugin marketplace add Thibaultbm/seo-geo-aeo
/plugin install seo-geo-aeo@sorank
```

Or copy skills manually:

```
git clone --depth 1 https://github.com/Thibaultbm/seo-geo-aeo.git
cp -r seo-geo-aeo/skills/* ~/.claude/skills/
```

## Cursor, Codex, Gemini CLI, Cline, Aider and others

1. Clone the repository somewhere stable.
2. Point your agent at the skill you need: paste the relevant `SKILL.md` into context, or reference its path in your rules file (`.cursorrules`, `AGENTS.md`, `GEMINI.md`, etc).
3. The `references/` files inside each skill are meant to be loaded on demand: load them when the SKILL.md says so, not upfront.
4. The executables in the repository are `skills/seo-geo-audit/scripts/seo_audit.py`, `skills/seo-geo-audit/scripts/page_benchmark.py`, `skills/seo-page-sections/scripts/section_audit.py`, `skills/seo-internal-linking/scripts/site_crawl.py`, `skills/seo-traffic-drop/scripts/content_decay.py`, `skills/seo-ai-site-builders/scripts/render_check.py`, `skills/seo-traffic-drop/scripts/gsc_diff.py`, `skills/seo-audit-pdf/scripts/render_pdf.py`, `skills/seo-sitemap/scripts/sitemap_audit.py`, `skills/seo-competitor-analysis/scripts/competitor_sitemaps.py`, `skills/seo-content-data-study/scripts/data_study.py`, `skills/seo-content-comparison-hub/scripts/hub_check.py`, `skills/seo-lead-attribution/scripts/attribution_audit.py`, and `skills/youtube-description/scripts/youtube_check.py`. All are pure Python standard library (Python 3.9+), no packages to install, no API keys. After a change to the structured data gap detector of `seo_audit.py`, run `python3 scripts/test_schema_gaps.py` (offline fixtures, also run by CI). After a change to `seo-lead-attribution`, run `python3 scripts/test_attribution_audit.py` and `node scripts/test_attribution_js.js` (the second needs `npm i --no-save jsdom`); the browser script itself, `skills/seo-lead-attribution/assets/attribution.js`, has no dependency.

## Skill map

| Skill | Use it for |
|---|---|
| seo-traffic-drop | Diagnose a traffic or ranking loss: is it real, when did it start, where is it, what caused it |
| seo-geo-audit | Full site audit (SEO + AI visibility), prioritized action plan |
| seo-audit-pdf | The audit as a client-ready PDF (fixed layout, nothing cut across pages, no dates or delays) |
| seo-technical | Crawlability, indexation, speed, JS rendering, AI crawler access |
| seo-sitemap | Sitemaps clean for robots and elegant for people: pretty-printed raw XML (no stylesheet), sitemap index, honest lastmod |
| seo-competitor-analysis | Market analysis from every competitor sitemap: page models, topics and pace you lack (asks for 5 competitors first, or finds them) |
| seo-content-data-study | Data studies, statistics and case study pages from anonymized proprietary data, with charts |
| seo-keyword-research | Keywords, search intent, AI prompt research |
| seo-content-blog | Blog articles that rank and get cited, plus the article and blog hub templates |
| seo-content-product-page | E-commerce product pages |
| seo-content-homepage | Homepage and flagship offer (sales) page |
| seo-content-service-page | Service and landing pages |
| seo-content-collection-page | E-commerce category and collection pages |
| seo-content-comparison-page | Comparison, alternatives, best-for and customer segment pages |
| seo-content-comparison-hub | The ideal structure of a "best {category}" ranking hub, section by section |
| seo-page-sections | Which sections a page is missing, and the content to fill each gap |
| seo-ai-site-builders | Sites built by AI generators (Lovable, Base44, Bolt, v0, Bubble and others): turn the JavaScript app into served HTML so it can be indexed and cited |
| seo-internal-linking | Internal links, silos, orphan pages |
| seo-schema-markup | Structured data that still matters in 2026 |
| seo-backlinks | Link building, ninja linking, brand mentions |
| seo-local | Google Business Profile, branch pages, citations, the overall local plan |
| seo-google-reviews | Get, answer and report Google reviews within Google's rules |
| seo-city-pages | One page per city served, only where the content is truly local |
| social-amplification | Repurpose and distribute content to drive branded search and feed AI citation surfaces |
| youtube-title | YouTube titles that are found and clicked, paired with the thumbnail hook |
| youtube-description | YouTube descriptions and chapters written from the transcript |
| youtube-thumbnail | YouTube thumbnails readable at phone size, in the brand's colors |
| geo-visibility | Getting cited by ChatGPT, Perplexity, AI Overviews |
| geo-tracking | Measuring AI traffic, citations and share of voice |
| seo-lead-attribution | Where each customer comes from: UTM plan, source, page and button written into every form |
