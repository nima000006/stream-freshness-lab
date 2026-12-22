# Stream Freshness Lab

An isolated test bench for dashboards where an open transport must not be mistaken for recent data. React + TypeScript frontend, real Node.js HTTP server with Server-Sent Events, Playwright checks, and a standalone offline replay of measured events.

## Quick start (Windows / Linux)

Install Node.js 24 and npm. From this directory:

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm run build
npm test
npm run build
npm run test:offline
npm start
```

Open http://127.0.0.1:4179 and choose a scenario. Playwright starts and stops its own server, so don't run npm start during tests. Stop the live server with Ctrl+C. The source requires no API key or remote endpoint. On Linux CI, optionally use `LAB_BUNDLED_CHROMIUM=1 npm test` to launch the pinned serverless Chromium distribution; on Windows use normal Playwright Chromium.

After running tests and building again, open `dist/Stream-Freshness-Lab.html` in Chrome without a server or internet connection. This is a replay of the captured local timeline in `evidence/capture.json`, not a live SSE or simulated claim about real network behavior. It retains timestamps recorded from the run, replays event intervals, and finishes when the recording ends.

## Scenarios

- Healthy: an open real EventSource followed by samples about every 250 ms.
- Silence: connection opens immediately, first sample is delayed 1.4 seconds, then a 1.2 second gap. UI transitions Waiting for data → Live → Stale → Live.
- Reconnect: connection closes, EventSource reconnects automatically, and the next sample is delayed for 1.3 seconds. Freshness resets on the replacement connection.
- A 650 ms local receive-age threshold is deliberately configurable in source and is not a universal freshness SLA. It does not prove that the server generated new underlying data. Server send and browser arrival timestamps use the same local machine clock, not a distributed clock measurement.

## Verification

Node.js 24.24.0, Playwright 1.66.1, Chromium 158.0.8127.0 (Linux). TypeScript check and build passed. Four browser tests passed (all three stream scenarios with real sockets plus 320/390 px responsive layout). A separate file:// test verified offline replay transitions, no HTTP(S) requests, zero page errors, and 320/390 px widths. Tests capture the timestamps presented in the timeline.

Negative control: in Linux `LAB_FAULTY=1 LAB_BUNDLED_CHROMIUM=1 npm test -- --grep 'connected while waiting'` (PowerShell: `$env:LAB_FAULTY='1'; npm test -- --grep 'connected while waiting'; Remove-Item Env:LAB_FAULTY`). The intentionally flawed version marks the connection Live too soon; the assertion fails with expected Waiting for data, received Live. This failure is expected and should not be run as the normal passing suite.

Windows instructions are provided but not executed; no Safari, Firefox, real deployment, proxy/compression behavior, screen-reader or external network tests were run. Data is synthetic, and this lab does not reproduce or assert a bug in any upstream project.

Background: [Next.js #102264](https://github.com/vercel/next.js/issues/102264) illustrates potential streaming delays; [MSW SSE documentation](https://source.mswjs.io/docs/sse/) describes stream mocking. This project focuses on the rendered freshness state and browser arrival timestamps instead.

AI assistance: Codex assisted with implementation, documentation and tests.
