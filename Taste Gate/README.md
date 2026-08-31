# Taste Gate

Taste Gate is a WebMCP demo built on the existing Project `.taste` decoder.
An agent can inspect a live page's packet-derived previews and write an
explainable proposed queue; a person still selects cards and triggers content
reveal through the ordinary page UI.

## Run locally

```bash
npm run build
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173/Taste%20Gate/` in the ChatGPT desktop browser.
Ask the agent to make a preview-only queue, for example: "Prioritize visual
cards where I already have an interaction signal, then explain the queue."

## Site tools

- `get_gate_state` reads the current boundary and proposal state.
- `list_previews` returns only packet-derived fields for ungated cards.
- `explain_preview` gives field-based reasons without inferring identity,
  topic, time, or text.
- `set_proposed_queue` writes a proposal for human review; it neither reveals
  content nor changes the human selection.

`content.json` is fetched by this demo only after the person uses **Reveal my
selected stories**. This is a coordination contract for the demo, not a
server-enforced privacy boundary.

## Verify

```bash
npm test
node --test 'Taste Gate/gate-core.test.js'
```
