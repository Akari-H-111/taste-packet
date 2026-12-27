# Taste Gate

Choose which stories to load from a feed of 16-byte previews. Each packet describes the layout, palette and activity of one post. Open a selection to load the story text and a sample image where available.

**[Try the public inbox](https://akari-h-111.github.io/taste-packet/Taste%20Gate/)** · [Run locally](#run-locally) · [TypeScript SDK](SDK.md) · [Protocol v1](PROTOCOL.md)

[![Two selected previews and one unselected video in the Taste Gate inbox](assets/inbox.png)](assets/gate-workspace.png)

## Try one selection

1. Choose **Suggest two**. The inbox marks two saved previews and leaves your selection empty.
2. Select **03**, then **01**. Switch to **Saved**. Preview 03 drops out of the list but stays first in your selection.
3. Choose **Open 2 stories**. Check the order, then go **Back to inbox**. Select a preview’s artwork and open **Explore the 16 bytes** to see what the browser knew before it loaded the story.

The five stories are public samples. The [static demo](https://akari-h-111.github.io/taste-packet/Taste%20Gate/) fetches one file per chosen story. The local server accepts a single ordered request and rejects the entire batch if any ID is invalid. Neither mode provides private access.

## Run locally

Use Node.js 22 or later. The repository includes the compiled decoder.

```sh
git clone https://github.com/Akari-H-111/taste-packet.git
cd taste-packet
npm start
```

Open [the local inbox](http://127.0.0.1:8911/Taste%20Gate/). On macOS you can also double-click `Launch.command`. See the [app guide](<Taste Gate/README.md>) for the delivery modes, WebMCP tools and retry behavior.

## Add previews to your feed

```sh
npm install xtaste-client-sdk
```

Use `TasteEncoder` alongside your existing API and `TasteDecoder` in the client. Your application still delivers the posts. In the [100-post fixture](tests/simulate_twitter_api.js), the packets total 1,600 bytes. That count excludes the posts, media and transport overhead.

[Encoder and decoder example](SDK.md#use) · [Packet layout](SDK.md#packet) · [SDK demo](https://akari-h-111.github.io/taste-packet/tests/demo.html) · [Challenge presentation](https://www.youtube.com/watch?v=qomIBB4FiMo)

## Check the behavior

```sh
npm run setup
npm test
npm run benchmark
npm run verify:formal
```

The last command requires Lean 4.34.1 through Elan. Lean proves properties of the review model, including that a proposal preserves the selection. A separate finite check compares that model with JavaScript. Browser tests cover the actual buttons and requests.

[Proof scope](formal/MODEL.md) · [Browser checks](ACCEPTANCE.md) · [CI](https://github.com/Akari-H-111/taste-packet/actions/workflows/ci.yml) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
