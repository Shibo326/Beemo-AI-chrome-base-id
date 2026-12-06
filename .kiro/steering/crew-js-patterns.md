---
inclusion: fileMatch
fileMatchPattern: ["**/*.ts", "**/*.js"]
---

# Beemo Crew JavaScript / TypeScript Pattern Notes

When explaining findings in TypeScript or JavaScript files, keep these in mind.

## Auth patterns

- `express.Router()` routes with only one callback argument (no middleware before the handler) are flagged by the `no-auth-route-handler` rule.
- Routes with a middleware array `[authMiddleware, handler]` are intentionally excluded.
- Next.js API routes in `pages/api/` and `app/api/` may carry auth in a wrapper HOF — flag with confidence medium and note the false-positive risk.

## Rate limit patterns

- POST routes matching login/auth/token paths without a rate-limiter middleware argument are flagged by `no-rate-limit-sensitive-endpoint`.
- Rate limiting applied at a reverse-proxy layer is not visible at the route level — flag with confidence medium.

## Hardcoded credentials

- Variable names matching `key|secret|password|token|credential|api_key|apikey` with a string literal value ≥ 8 chars are flagged by `hardcoded-credentials-in-config`.
- Test fixtures and obviously placeholder strings are false positives — confidence medium.

## Confidence and evidence

All our rules emit confidence **medium**. Always present the evidence excerpt (already redacted) alongside the finding. Never upgrade confidence unilaterally.
