# Taste Gate 1.2.0-rc.1

The review state owns selection order and the pending request. Changing a proposal must leave them intact. The older page rebuilt the preview list on each choice, lost keyboard focus and kept a stale result visible. Its first reveal fetched every story.

## Design review

The checks below use a fixed five-story public catalogue and the v1 decoder. X means that a change can affect the measured requirement. A zero means the check does not read that parameter in this scope.

| Requirement | Packet mapping | Review state | Delivery service | Page bindings |
| --- | --- | --- | --- | --- |
| Return only the eligible preview fields | X | 0 | 0 | 0 |
| Preserve the order and independence of selections with a fixture loader | X | X | 0 | 0 |
| Return one ordered batch for a direct eligible request | X | 0 | X | 0 |
| Select, open, cancel and retry in a browser | X | X | X | X |

The decoder and the eligibility table come first. The state and delivery tests can then run independently. Browser checks come last. The coverage includes the normal API and a separate static file loader. The table describes control dependencies. No representative traffic sample was available to estimate joint success probability or information content.

## Replay

From the repository root, run the following commands with Node.js 22 or later. The browser checks use Chrome and Puppeteer. Lean runs separately from the ordinary test suite.

```sh
npm run setup
npm test
npm run verify:formal
npm run benchmark
npm ci --prefix qa
npm test --prefix qa
```

For the static fallback test, start `npm start` in a separate terminal and run `node qa/mobile.mjs`. That test uses the static page and the five file fixtures while serving the shared assets over localhost.

- The protocol test checked the packet vectors, boundary values and bitmasks. Twelve Node tests passed. The delivery test used all 31 nonempty subsets in reverse order and checked invalid batches and response headers.
- Lean 4.34.1 reported no axiom dependencies for the 14 named theorems in [Gate.lean](formal/Gate.lean). The [model guide](formal/MODEL.md) lists its assumptions. The implementation comparison matched 106,276 ordered selection and proposal pairs, plus 1,625 cancellation and retry traces.
- Chrome exercised search by filter, sorting, inspector bytes, dismissal, selection order, an interrupted load, a simulated 503, retry and reopening. A 320-pixel test checked keyboard visibility and focus after removing a filtered card. The four WebMCP methods ran through a registration stub.
- The synthetic 100-post example used 48,542 bytes of JSON and 1,600 bytes of preview packets. Media, later story loads, transport and service costs fall outside that comparison. The SDK package remained at 1.1.1 and accepted a packet after an isolated npm install.

## Keyboard and recovery checks

The [Chrome suite](qa/browser.mjs) filters out one suggestion, restores both and checks that focus lands on the hidden choice without selecting it. In a 568 × 320 viewport, activating a preview moves focus to a visible byte inspector. Returning from opened stories moves focus to the inbox heading. Tab reaches **Suggest two**. While a batch is pending, **Opened** stays disabled so that a failure and its retry action remain visible.

## Operating limits

The Node app binds to the local loopback address. It preloads a fixed set of assets and fictional stories. An API call accepts at most 4,096 bytes. The browser keeps state in memory and makes no automatic retry. If a request fails, a person can retry the whole selection. Static mode has publicly readable files. A future service for private content needs its own authenticated delivery design. Neither mode proves that a human made a request.

A production decision needs representative traffic and content, a retention policy, independent review of the delivery service and measured latency and failure targets. No real high-volume traffic, native WebMCP client or physical phone was used in this acceptance run. Retain the previous release and revert the page, decoder and delivery contract together if a release fails its browser checks.
