# Dependency License Table

Frontend direct dependencies for `apps/web`:

| Package | Pinned version | License | Role |
| --- | ---: | --- | --- |
| `react` | `19.3.1` | MIT | UI runtime |
| `react-dom` | `19.3.1` | MIT | Browser renderer |
| `vite` | `8.3.8` | MIT | Dev server and static build |
| `@vitejs/plugin-react` | `6.3.0` | MIT | React Fast Refresh and JSX integration |
| `typescript` | `7.0.2` | Apache-2.0 | Type checking |
| `@types/react` | `19.3.0` | MIT | React type definitions |
| `@types/react-dom` | `19.3.0` | MIT | React DOM type definitions |

Frontend transitive build dependency overrides for `apps/web`:

| Package | Pinned version | Published | License | Role |
| --- | ---: | --- | --- | --- |
| `postcss` | `8.5.32` | 2026-10-26 | MIT | CSS transformation dependency |
| `source-map-js` | `1.2.4` | 2026-11-19 | BSD-3-Clause | Source map dependency used by PostCSS |

Version and license metadata was checked against the package registry before installation. Transitive dependency licenses are recorded in the generated lockfile review.

Backend direct dependencies for the npm-workspaces monorepo (packages/schemas, packages/core, packages/mcp-server, root dev tooling). All publish dates and licenses verified live against registry.npmjs.org on 2026-12-05; every pin is published >14 days before that date:

| Package | Pinned version | Published | License | Source |
| --- | ---: | --- | --- | --- |
| `zod` | `4.6.7` | 2026-10-12 | MIT | registry.npmjs.org/zod |
| `@modelcontextprotocol/server` | `2.4.0` | 2026-10-23 | Apache-2.0 | registry.npmjs.org/@modelcontextprotocol/server |
| `typescript` | `7.0.2` | 2026-07-08 | Apache-2.0 | registry.npmjs.org/typescript |
| `vitest` | `5.1.1` | 2026-11-18 | MIT | registry.npmjs.org/vitest |
| `@types/node` | `26.6.6` | 2026-10-28 | MIT | registry.npmjs.org/@types/node |
| `express` | `5.1.0` | 2025-03-31 | MIT | registry.npmjs.org/express |
| `lodash` | `4.17.15` | 2019-07-19 | MIT | registry.npmjs.org/lodash |

Note: `express@5.1.0` and `lodash@4.17.15` are root devDependencies used only by the B2 test-set boot test (testset apps declare the same pins). `lodash@4.17.15` is deliberately the old version carrying advisory GHSA-29mw-wpgm-hmrw; it exists only inside the test set, is never imported by backend package code, and is not shipped.

Scanner tools (vendored binaries, not npm packages):

| Tool | Pinned version | License | Source |
| --- | ---: | --- | --- |
| gitleaks | `8.30.1` | MIT | api.github.com/repos/gitleaks/gitleaks/license (spdx_id: MIT) |
| opengrep | `2.0.0` | LGPL-2.1 | github.com/opengrep/opengrep/blob/main/LICENSE |

Dev-only CLI tool (not installed, run via npx on demand): `@modelcontextprotocol/inspector@2.16.0` (published 2026-11-18), license "SEE LICENSE IN LICENSE" — MIT transitioning to Apache-2.0 per the package's LICENSE file (unpkg.com/@modelcontextprotocol/inspector@2.16.0/LICENSE). Source: registry.npmjs.org/@modelcontextprotocol/inspector.
