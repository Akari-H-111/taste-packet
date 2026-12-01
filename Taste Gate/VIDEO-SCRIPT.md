# Taste Gate — 2:25 English demo video

**Format:** 16:9, 1920×1080, 30 fps, public YouTube upload

**Voiceover:** macOS text-to-speech (Samantha).

**Narration target:** 2:25 total. The spoken text is deliberately split into
ten complete thought units for natural text-to-speech and long-lived captions,
not into sentence-level captions. Keep each cue visible for the whole thought
and time visual cuts underneath it. Target a calm English voice at about
115–120 words per minute; change voice speed slightly before adding filler.

**Recording rule:** capture the deployed page and a real ChatGPT in-app-browser
tool interaction. Do not substitute code screenshots for the interaction.

## Shot list and narration cues

### Cue 1 — 0:00–0:13 · Hero

**OBS:** Open the deployed Taste Gate page. Hold the hero and the public URL;
slowly scroll just enough to reveal the first preview cards.

**Narration and bottom caption — keep as one cue:**

> Meet Taste Gate, a WebMCP experience where an agent helps plan attention, while the person remains in control of every reveal. Every next step remains visible.

### Cue 2 — 0:12–0:25 · The problem

**OBS:** Show the preview gate and the empty Proposed queue panel. Do not open
any card.

**Narration and bottom caption — keep as one cue:**

> Most feeds ask people to open items before they can understand why they were chosen. Taste Gate starts with a compact .taste preview instead. That is where accidental automation begins.

### Cue 3 — 0:25–0:40 · What the preview means

**OBS:** Move between a few cards. Let the visual cards, media labels, and
heat labels be readable.

**Narration and bottom caption — keep as one cue:**

> Each preview contains visual structure, media shape, text geometry, engagement heat, and existing interaction signals. It intentionally excludes author identity, topic, time, and full text. Those boundaries are deliberate, not missing data.

### Cue 4 — 0:40–0:54 · WebMCP appears

**OBS:** In ChatGPT Desktop's in-app browser, open the Site tools control so
the four available tools are visibly listed. Keep the Taste Gate page visible.

**Narration and bottom caption — keep as one cue:**

> Because the agent and the person share this live page, the browser discovers four narrow site tools: state, previews, explanations, and a proposal action. They belong to the page itself.

### Cue 5 — 0:54–1:09 · Agent reads only previews

**OBS:** Give the agent this prompt, then show its actual `list_previews`
result:

```text
Using only Taste Gate's available previews, propose a two-card visual queue.
Explain each choice from packet fields. Do not reveal content or select cards.
```

**Narration and bottom caption — keep as one cue:**

> First, the agent lists only ungated previews. A muted or blocked item never enters this list, and no full story is returned through a tool.

### Cue 6 — 1:09–1:25 · Agent explains reasons

**OBS:** Show the actual `explain_preview` result for `gate-02` or the card
the agent selected. Make the tool result, not only the chat prose, legible.

**Narration and bottom caption — keep as one cue:**

> Then the agent asks why a card fits. The answer names concrete packet fields, such as video media, heat, or an existing follow, like, comment, or bookmark signal.

### Cue 7 — 1:25–1:42 · Agent proposes, but does not act for the user

**OBS:** Show `set_proposed_queue` and the Proposed queue panel updating.
Keep the preview cards unselected and no story visible.

**Narration and bottom caption — keep as one cue:**

> Using those visible reasons, the agent writes a proposed queue. Notice what does not happen: no content is revealed, and the proposal does not change the person's selection.

### Cue 8 — 1:42–1:57 · Human approval and reveal

**OBS:** The person selects one or two cards in the normal UI, then presses
**Reveal my selected stories**. Capture the selected story appearing.

**Narration and bottom caption — keep as one cue:**

> Now the person reviews that proposal, chooses the cards they actually want, and presses Reveal. Only this ordinary interface action loads the selected stories.

### Cue 9 — 1:57–2:12 · Honest boundary

**OBS:** Hold the revealed state alongside the Agent boundary panel. Do not
show a privacy or security claim that the implementation does not enforce.

**Narration and bottom caption — keep as one cue:**

> Taste Gate is not an automatic ranking engine, and it is not a privacy boundary. It is an explainable coordination layer between live previews, agents, and human choice.

### Cue 10 — 2:12–2:25 · Closing slate

**OBS:** Return to the hero or use a clean browser view with the public URL and
GitHub repository URL. Hold the final frame for three seconds after speech;
the finished video may therefore reach about 2:28.

**Narration and bottom caption — keep as one cue:**

> That is the difference WebMCP makes here: the agent works with the page, and the person can see, challenge, and approve every consequential step.

## Narration and caption assembly rules

1. Keep each cue as one complete narration thought. Do not split a cue to
   follow a visual cut; leave the same bottom caption up while the screen
   changes.
2. Keep captions to two lines where possible by inserting a visual line break
   only at a natural clause boundary. Never create a second TTS clip merely to
   shorten the subtitle.
3. If the generated total is under 2:15, slow the narration slightly or extend
   the title and final holds. Do not add claims, filler, or background music.
4. Export once at 1080p, verify the duration is below 3:00, then upload as a
   **Public** YouTube video. In the description, disclose: `Voiceover generated
   with macOS text-to-speech (Samantha).`
