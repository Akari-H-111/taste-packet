# Taste Gate

Taste Gate is a WebMCP demo built on the existing Project `.taste` decoder.
An agent can inspect a live page's packet-derived previews and write an
explainable proposed queue; a person still selects cards and triggers content
reveal through the ordinary page UI.

**Judge path:** [live WebMCP demo](https://akari-h-111.github.io/taste-packet/Taste%20Gate/) ·
[2:21 public demo video](https://www.youtube.com/watch?v=qomIBB4FiMo) ·
[Devpost submission](https://devpost.com/software/taste-gate)

The public demo voiceover is generated with macOS text-to-speech (Samantha).

## Judge path

1. Open the live URL in ChatGPT's in-app browser.
2. Ask for a preview-only two-card queue.
3. Inspect the four discovered Site tools and the visible proposed queue.
4. Select cards yourself and press **Reveal my selected stories**.

The agent can propose and explain; only the person can choose a reveal.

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
