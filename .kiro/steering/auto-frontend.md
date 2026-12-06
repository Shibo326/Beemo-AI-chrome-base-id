---
inclusion: fileMatch
fileMatchPattern: ["apps/web/**/*.ts", "apps/web/**/*.tsx", "apps/web/**/*.css", "apps/web/**/*.html"]
---

# Frontend Context

You are working in Beemo Crew frontend territory (apps/web — static site only in Phase 1). The active agent for this context is:

- **@frontend-builder** — build the report viewer, scripted demo, agent roster, install page.

Design rules active here: 8px spacing scale, one accent color, max 2–3 typefaces, 44px touch targets, dark mode from start, semantic HTML, no animating layout properties, prefers-reduced-motion respected. No purple-blue gradient template look.

Honest wording is enforced in code: the words "secure", "safe", "protected", "no vulnerabilities", "all clear", "passed security" must never appear in rendered output. Zero findings = "No findings from the checks run" + what was checked.

Consume report fixtures from packages/schemas/fixtures/ during development. Never call a backend API — this is a static file-based viewer.
