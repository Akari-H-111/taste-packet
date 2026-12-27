# Taste Gate

Use Node.js 22 or later. Run `npm start` from the repository root, or double-click `Launch.command` on macOS. Open [the inbox](http://127.0.0.1:8911/Taste%20Gate/). To choose another port, set `PORT` before starting the server.

## Review a selection

1. Choose **Suggest two**. This local rule picks bookmarked previews. If a filter hides a suggestion, choose **Show all suggested previews**. Dismiss the proposal to leave the selection intact.
2. Select 03, then 01. Change filters. The selection keeps its order even if a selected card leaves the list.
3. Open the two stories. Changing the selection invalidates the previous batch. An interrupted request leaves the selection available for retry.
4. Choose **Back to inbox**. Select the artwork of a preview. In the inspector, open **Explore the 16 bytes** and choose byte 13 to inspect the interaction flags.

The artwork comes from a small set of patterns keyed by palette seeds. Text length and activity are packet fields. The five fictional stories are public fixtures. The shared sample image illustrates delivery. It does not encode the source video or audio.

## Two delivery modes

`npm start` serves the same-origin application described in [P1](P1-HYDRATION-BOUNDARY.md). The server exposes an explicit list of public assets. It reads the story data separately. The browser sends a POST to `/api/reveals` with a JSON object such as `{"cardIds":["gate-03","gate-01"]}`. A successful response contains one ordered `stories` array. Empty, repeated, unknown or ineligible IDs fail as a unit. All responses use `no-store`.

For a static demonstration, serve the repository root on localhost and open `/Taste%20Gate/`. The loader fetches one public JSON file per chosen ID. Both the original fixture and these files are public in that mode. A static file server cannot supply the P1 route. Use public test content in either mode. The local app has no account system and cannot establish who operates the browser.

## Site tools

| Method | Effect |
| --- | --- |
| `get_gate_state` | Reads gate metadata and proposed order |
| `list_previews` | Lists eligible packet fields |
| `explain_preview` | Explains the signals in one eligible preview |
| `set_proposed_queue` | Replaces the suggestion with a validated order and optional rationale |

Tool registration depends on the browser host. The ordinary interface also works in manual mode. Refreshing the page starts a new review. A tool cannot invoke a reveal through any of these four handlers. The browser can still call the local application directly.

## Verify

```sh
npm run setup
npm test
npm run verify:formal
```

The final command needs Lean 4.34.1 through Elan. [MODEL.md](../formal/MODEL.md) gives the proof statements and the exact relationship between the model and the JavaScript implementation.
