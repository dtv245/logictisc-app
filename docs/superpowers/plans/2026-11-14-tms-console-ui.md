# TMS console and UI investigation — 2026-11-14

## Scope and evidence

Inspect `/tms`, `/tms/dispatch`, `/tms/approvals`, and `/tms/live-tracking` with Chromium and the existing E2E fixture. The user's Firefox session is inaccessible, so Firefox-only findings must be labeled as such. Keep the seven pre-existing auth/health changes and backend data untouched. GitNexus impact returns `UNKNOWN` because index version 42 exceeds reader version 40; confirm call sites by source search.

## 1. Repair the browser regression gate

File: `e2e/tms-pages-review.spec.ts`.

Run `npx playwright test e2e/tms-pages-review.spec.ts --project=chromium --grep 'TMS deep links render'`. Replace the obsolete `/tms` marker with the rendered `.tms-dashboard-page` route container. Rerun the same test; inspect any subsequent failing route before another change.

## 2. Prevent notification sound autoplay

Files: `src/features/notifications/utils/notificationSound.ts`, `src/tests/features/NotificationHeaderIcon.test.tsx`.

Write a failing fake-AudioContext test proving that an early notification constructs no context; after a pointer or keyboard gesture, a later notification plays two notes. Run `npm test -- src/tests/features/NotificationHeaderIcon.test.tsx` for red. Register one-time gesture handlers, create/resume one context during the gesture, and skip earlier sounds. Rerun the focused test for green.

## 3. Classify remaining browser warnings

Inspect `src/utils/mapboxContext.ts`, `src/components/map/MapShell.tsx`, `src/components/tms-flow/MapboxDispatchMapCanvas.tsx`, `src/components/dashboard/NetworkRouteMap.tsx`, `src/features/operations/components/VehicleTrackingMap.tsx`, and active TMS forms. Capture map canvas count, console warnings, failed tile URLs, response status and content type while navigating. Treat cleanup `WEBGL_lose_context` as expected only if the map is being removed. Replace a tile source only after a non-image response and a working alternate provider are verified. Change a form only after the warning reproduces on a named route or action and a focused mounted-form test fails.

## Verification

Run the focused Vitest tests, TMS browser smoke, `npm run build`, `npm run lint`, `npx vitest run`, and `git diff --check`. Report fixture, live backend, and Firefox evidence separately; no real Lark session is available to the browser runner.
