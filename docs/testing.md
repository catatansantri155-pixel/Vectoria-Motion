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

## V3 verification

- 24 presets × 4 viewport presets × 5 frame rates = 480 deterministic combinations, plus generator matrix, boundary/mode tests, and per-parameter output tests.
- Validation asserts supported ranges, steps, enums, hex colors, migration from V2 and valid scene roundtrips.
- DOM tests cover filter/pagination, preset selection, wave control/reset, and gradient preview/export parity.
- Browser E2E scenarios include preset search, editing and reopening a saved V3 project, on desktop/mobile.

## V4 verification

- 256 mixed-generator compositions (8 × 8 × 4 viewport ratios), plus 480 existing preset combinations.
- Core tests for layer visibility/order, unique gradient IDs, transform and color interpolation, hold/smooth easing, keyframe retiming, V3 migration, validation limits, and undo/redo.
- DOM tests for layer add/transform/lock/hide/duplicate/delete, grouping/reorder, keyframe editing and interpolation, RGB color, and view-only guides.
- Browser scenarios cover multi-layer creation, keyframes, undo, autosave recovery on reload and responsive viewport.

## V5 verification

- Unit tests cover output parameter limits, codec args, Adobe Stock presets, sequential queue, progress, queued/active cancellation, retry and failure.
- Real render checks validate installed codecs, Full HD 1920×1080 (5 seconds, 120 frames), UHD 3840×2160 (1 second, 24 frames), WebM VP9 and MOV ProRes.
- Browser E2E covers real render queue, ffprobe validation and file download using a small native resolution, on desktop and mobile.
- Chromium capture is performed on the supported runner; local environment may restrict launching Chromium.
