# Taste Gate review model

Run these commands from the repository root with Node.js 22 or later and Lean 4.34.1 installed through elan.

```sh
node --test 'Taste Gate/gate-core.test.js' 'Taste Gate/review.test.js'
lean +leanprover/lean4:v4.34.1 formal/Gate.lean
node formal/compare.mjs
```

The comparison runs Lean again. It checks the axiom report for every theorem before it compares the two implementations.

## What the caller controls

The page calls `toggle(id)` for a person's choice and `reveal()` to open that selection. A tool can call `propose(ids)` through the page. The page must keep the other methods out of the tool handlers. The model takes the source of these actions as an assumption. It cannot identify who operated a browser.

| Call | Effect |
| --- | --- |
| `createReview()` | Start empty. On reveal, request one relative file per selected ID from `./stories/`. |
| `createReview({ load })` | Use `load(ids, signal)` instead. It receives a frozen array in selection order and an AbortSignal. |
| `toggle(id)` | Append a new choice or remove an existing choice. Cancel pending work and reset stories and errors. |
| `propose(ids)` | Replace the proposal. Pass `[]` to dismiss it. The tool still requires a nonempty queue. |
| `clear()` | Cancel pending work and reset both lists, stories and errors. |
| `snapshot()` | Return a frozen object with `selected`, `proposed`, `stories`, `loading` and `error`. The first two lists contain IDs. |
| `reveal()` | Return a promise for a snapshot. Repeated calls share the pending promise. Empty or already opened selections need no request. |

The three edit methods return nothing. Invalid IDs and repeated proposal entries throw before the edit. The loader returns an array or a promise for one. Each story has `id`, `name`, `handle`, `text` and an optional `image`. Each value must be a nonblank string. The IDs must match the selection in order.

A failed request leaves the selection intact. The promise resolves with a nonempty error string. Call `reveal()` again to retry. A selection edit resolves the old promise immediately with a snapshot of the edit. Read `snapshot()` again after awaiting if other actions may have occurred.

## Lean proofs

`Gate.lean` maps the five eligible IDs in order to `Fin 5`. A state holds two ordered lists, a phase and a serial number. The serial stands for the identity of the pending JavaScript request. A failed load or malformed record maps to `none`. A parsed batch maps to its ordered IDs.

| Theorem | Result |
| --- | --- |
| `from_empty` | After any finite trace, neither list has duplicates. A pending or failed selection is nonempty. Open stories match the whole nonempty selection in order. |
| `erase_proposals` | Removing every proposal from any trace preserves the selection, phase, opened IDs and serial. |
| `request_exact` | Every nonempty request contains exactly the selected IDs in order. |
| `commit_iff` | During a load, a completion opens stories exactly when the serial and ordered IDs match. |
| `selection_invalidates` | After a toggle or clear, any later completion for the old serial leaves the state unchanged. This holds even after reselecting the same cards. |
| `repeat_reveal` | A second reveal during a load or after success leaves the state unchanged. |

## Executable checks

The two programs enumerate all 326 ordered lists without repeats, including the empty list. They compare all 106,276 selection and proposal pairs before, during and after a reveal. They also compare the requested IDs. Another 1,625 traces cover each nonempty selection and each possible card edit. Each trace toggles twice, receives a stale result, fails the current request, retries and clears.

These comparisons cover finite traces of JavaScript. The proofs cover the Lean transitions. JavaScript tests separately exercise field validation, frozen data, cancellation and file loading with local fixtures. The model omits packet decoding, browser events, network delivery and server behavior. Static story files remain public.
