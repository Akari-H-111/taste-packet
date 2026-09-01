# Taste Gate P1 — application-controlled hydration boundary

## Decision

P1 moves full-story data out of the static GitHub Pages deployment and into an
application-controlled same-origin endpoint. The existing packet-derived
preview contract and all four WebMCP tools remain unchanged.

This establishes a content-delivery boundary: site tools do not receive or
invoke the full-content endpoint. It does **not** prove that a browser action
was performed by a human. A shared browser session cannot make that distinction
without an authenticated, trusted confirmation mechanism.

## Why the current demo is not a server boundary

`content.json` is a public static asset. Deferring its fetch until the Reveal
button is pressed makes the demo interaction legible, but anyone with the URL
can retrieve the file. P1 removes that false implication without changing the
demo's preview-first interaction.

## P1 boundary

| Surface | May contain full story data? | Notes |
| --- | --- | --- |
| Static page, JavaScript bundle, `.taste` packets, and WebMCP tool results | No | The current preview schema is retained. |
| `GET /api/previews` (only if previews later become dynamic) | No | Its response must match the packet-derived preview schema. |
| `POST /api/reveals` | Yes, for requested eligible cards only | Called by the ordinary Reveal UI; never by a registered site tool. |
| Rendered story panel | Yes | It receives only the response to the user's current selected-card request. |

The P1 page and full-content store must be deployed on the same application
origin so that `/api/reveals` is a real same-origin route. GitHub Pages can
remain as this repository's preview-only demo, but it cannot host the P1
hydration UI or provide the server-enforced route itself.

## Endpoint contract

`POST /api/reveals` accepts a JSON body:

```json
{ "cardIds": ["gate-01", "gate-03"] }
```

The handler must:

1. require an authenticated browser session if the source content is not public;
2. require same-origin requests and CSRF protection for cookie-based sessions;
3. reject an empty, repeated, unknown, muted, or blocked selection;
4. return only the selected records, in request order; and
5. send `Cache-Control: no-store`.

The handler must not accept a proposal, rationale, or any model-supplied
authorization field. `set_proposed_queue` remains a separate page-local action
that can neither call this endpoint nor alter the selected-card set.

For P1's public demo content, an anonymous same-origin session can be used.
That reduces passive static-file exposure and keeps tool/data paths separate,
but it is **not** access control against someone who can operate that browser.

## Explicit non-goals

- No claim that a click proves a human was present.
- No identity, topic, timestamp, or full text in WebMCP output.
- No model-facing endpoint for content hydration.
- No recommendation score, automatic reveal, or proposal-to-selection coupling.
- No new framework, database, or hosting provider decision in this design.

If the product later needs a human-authority security claim, it requires a
separate P2 decision: authenticated user identity plus a trusted confirmation
step. That work must define its threat model before implementation.

## Required implementation checks

Before calling P1 complete, verify all of the following:

1. A production build contains none of the current full-story names, handles,
   or text from the server-side content store.
2. `get_gate_state`, `list_previews`, `explain_preview`, and
   `set_proposed_queue` serialize no full-story fields and do not make network
   requests to `/api/reveals`.
3. The Reveal UI sends only the currently selected, unique eligible card IDs;
   unselected cards are absent from the request and response.
4. The endpoint rejects invalid selections and returns `Cache-Control: no-store`.
5. A tool proposal changes neither the selected-card set nor the ability to
   hydrate content without the ordinary Reveal UI action.

These checks extend the existing `gate-core.test.js` invariants; the endpoint
and browser-interaction checks should be introduced with the implementation,
not mocked into this static demo.
