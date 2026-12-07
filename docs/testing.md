# V1 verification

Local verification: TypeScript, ESLint, Vitest (6/6) and production build passed. Playwright desktop/mobile scenarios are defined but browser launch was blocked by the execution environment (Chromium socket permission). No UI end-to-end result or visual screenshot is claimed. Run `npx playwright install chromium` then `npm run e2e` on a supported environment.

Video rendering tests are deferred until the video renderer is implemented.

## V2 verification

- Deterministic evaluator matrix: 6 templates × 4 viewport presets × 5 frame rates = 120 combinations; loop boundary, geometry, repeatability and timing checked.
- Additional unit tests for seed, serialization, migration, input validation, frame indexing and SVG dimensions.
- DOM integration tests for timeline stepping, aspect ratio, FPS, and matching preview/export geometry.
- Local result: TypeScript, ESLint, build and 16/16 tests passed (13 core and 3 DOM integration tests).
- Development dependencies updated to Vitest 5.1.2 and Playwright 1.55.1; local npm audit reported zero known vulnerabilities at verification time.
- Browser tests can run on supported GitHub Actions runners; local browser sandbox remains a limitation.
