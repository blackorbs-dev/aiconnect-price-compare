# Price Compare Assistant

A small price-comparison page whose chat assistant runs on **the visitor's own AI account**, built with [AI Connect](https://github.com/tensorpass/aiconnect), TensorPass's open source SDK. On a computer the account sits in AI Wallet, a browser extension; on Android, Chrome hands the page over to the TensorPass app. The site holds no AI provider key and pays nothing per answer.

The assistant answers from the page's own catalog through three tools, so it quotes the page's prices instead of guessing. **All the data is invented sample data**: the product models are real, but every store, price, shipping cost and stock level is made up.

**Live demo:** https://aiconnect-price-compare.netlify.app · **Android test:** [ANDROID.md](ANDROID.md) · **SDK feedback:** [FRICTION.md](FRICTION.md)

![The page with the assistant open, before an AI account is connected](docs/screenshot-no-wallet.jpg)

## What it does

- Lists 12 products with 3 or 4 store offers each: price, shipping, total, stock and delivery time, cheapest available offer first.
- Opens AI Connect's chat popup, which connects the visitor's AI, streams each answer and shows each tool call as it runs.
- Gives the model three read-only tools, served from the page with no MCP server:

| Tool | What it answers |
| --- | --- |
| `search_products` | Products matching words of a name or brand, a category and a top price, each with its cheapest available total and the stores that ship it free |
| `get_prices` | Every store's offer for one product, sorted by total |
| `compare_products` | 2 to 4 products side by side, and which is cheapest by how much |

Questions to try: "Which store is cheapest for the Pixel 9?", "Compare the two cheapest laptops under $900.", "Is shipping included anywhere?"

## What it uses from AI Connect

All from `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react` 0.1.26, installed from npm:

- `AiConnect` and `AiConnectProvider`: one client, built as the home page loads ([src/main.tsx](src/main.tsx)).
- `AiChatPopup` with `system`, `tools`, `guards` (`scope`), `toolLabels`, `suggestions`, `footer` and `credit`, opened from the page's own buttons through `open`/`onOpenChange` and the module's `ref` handle (`ask`) ([src/App.tsx](src/App.tsx)). `hideLauncher` replaces the popup's floating button with the site's own, drawn with the wave mark from `@tensorpass/aiconnect-react/launcher` ([src/components/ChatLauncher.tsx](src/components/ChatLauncher.tsx)); the Deploy section says why.
- A `ToolSource` (`listTools` and `callTool`) with `readOnlyHint` annotations, and `toolError` for failures the model should read and correct ([src/tools.ts](src/tools.ts)).
- The module's own connection steps: install AI Wallet, Use TensorPass on Android, approve the site, try again after a refusal, and Sign in with OpenRouter for a visitor without the wallet. The page adds only a line saying what the visitor needs, and the connection's facts for testing ([src/components/Connection.tsx](src/components/Connection.tsx)).
- `client.walletRoute`, `walletHost`, `localAccess`, `onLocalAccessChange` and `androidBrowserOf`, logged to the console for the Android test ([src/connectionLog.ts](src/connectionLog.ts)).
- A sign-in return page that calls `finishSignIn` ([callback.html](callback.html), [src/callback.ts](src/callback.ts)).

### No site key

AI Connect's site key (`tpk_...`) is public, not a secret, but this demo does not use one: creating it needs the site owner's TensorPass sign in, and the key is what lists a site in the TensorPass app's suggestions. Without it, the SDK writes this warning to the browser console on every load, and a visitor with no wallet gets no free answers and no Sign in with TensorPass:

> AI Connect: this page has no TensorPass site key. Without the key, a visitor who has neither AI Wallet nor a signed in account gets no free answers and no Sign in with TensorPass, …

Everything this demo is for works without the key: AI Wallet on a computer, the TensorPass app on Android, and Sign in with OpenRouter.

## Run it

Node 24 or later.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # the catalog and the tools, with Node's test runner
npm run typecheck
npm run build      # static site in dist/
```

To ask the assistant a question on a computer:

1. Add **AI Wallet** to desktop Chrome from the [Chrome Web Store](https://chromewebstore.google.com/detail/ai-wallet/gkmgamdkmlidbjfmheeghkcjdofdafge) (or to Firefox from [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/ai-wallet/)), and connect an AI account in it: ChatGPT, Claude, Gemini or another.
2. Open http://localhost:5173, click **Open the assistant**, then **Connect your AI**, and approve the site in AI Wallet's window.
3. Ask "Which store is cheapest for the Pixel 9?". The chat shows "Searching the catalog" and "Reading store prices" with a check mark each, then answers Cartwheel at $689.99 (the cheaper Volt & Co offer is out of stock).

## Deploy

The site is static (`dist/`). [netlify.toml](netlify.toml) builds it on Netlify; Vercel detects Vite on its own. Deploy it **at the root of a domain**, not on a GitHub Pages project site (`user.github.io/repo/`): the first time a site reaches the TensorPass app from an Android browser, the app returns through the site's home page with a one-time code in the address's fragment (`#tensorpass-bind=…`), and that home page must build the AI Connect client as it loads (AI Connect README, "Supported AI accounts and providers"). On a project site the home page is `user.github.io/`, which is not this app.

On Netlify's free plan every page carries a "Powered by Netlify" badge in the bottom right corner, where the popup's own button sits, and it took taps meant for the button. So the page hides that button and floats its own 12px above the badge.

The site sends no Content-Security-Policy. A policy must allow the TensorPass app's loopback ports (`ws://127.0.0.1:47760` to `47769`), or Android connects to nothing with no visible error (AI Connect README, "Content Security Policy").

## Android

[ANDROID.md](ANDROID.md) holds the test of the Android path on a real phone: Use TensorPass in Chrome, the first visit's landing, the second visit, Chrome's prompt to access apps on the device, a Custom Tab opened from another app, the app killed and Chrome backgrounded mid-answer, and other browsers, each with what the README says should happen and what did.

[android/](android/) is a small Kotlin and Jetpack Compose app that opens the live site in a WebView, a Custom Tab and a Trusted Web Activity, to run the same cases in each. `public/.well-known/assetlinks.json` lists its debug signing certificate for the Trusted Web Activity.

## Where it was tested

| Platform | Browser and wallet | Result |
| --- | --- | --- |
| macOS 27.2.1, desktop Chrome 159.0.8154.113 | AI Wallet 0.2.5, ChatGPT (gpt-6-luna) | Works, 23 December 2026: connects through the extension, and "Which store is cheapest for the Pixel 9?" answers Cartwheel, $689.99, and "Compare the two cheapest laptops under $900" answers the Acer Swift Go 14 ($699, Pixelhaus) and the Lenovo IdeaPad Slim 5 ($739.99, Volt & Co), $40.99 apart. On the first try the model sent `maxPrice: 0` on every search, found nothing and said the Pixel 9 was not in the catalog; `search_products` now reads 0 as any price. |
| Android 15, Infinix HOT 60i; Android 16, Samsung Galaxy A34 5G | Chrome 159.0.8154.107 and 143.0.7499.192 with TensorPass 0.2.5 | Blocked, 23 December 2026: on both phones the TensorPass app crashed each time it approved the site, so the page never connected. Blocking and then allowing Chrome's prompt works as the SDK says. In the shell app on the Infinix, a WebView gets the install route, and a Custom Tab and a Trusted Web Activity get Use TensorPass, the Trusted Web Activity with no address bar. On 27 December 2026, on the Galaxy, the crash was traced to one parameter of the SDK's hand-over, `binding`, and the app 0.2.6 still has it; a build of this page on SDK 0.1.24, which does not send it, connects. See [ANDROID.md](ANDROID.md). |

## Layout

| Path | What it holds |
| --- | --- |
| `src/data/products.json` | The sample catalog |
| `src/catalog.ts` | Search, prices and comparison over the catalog, with argument checks the model reads |
| `src/tools.ts` | The three tools as an AI Connect `ToolSource` |
| `src/assistant.ts` | The assistant's instructions, guard scope, tool labels and suggestions |
| `src/App.tsx`, `src/components/` | The page and the chat module |
| `android/` | The Android shell app |

## Built with Claude Code

This project was built with the help of [Claude Code](https://claude.com/claude-code), Anthropic's coding agent, which read the SDK, wrote the code and drafted the docs with me. I reviewed every line and can explain it.
