# Friction log

What was unclear, missing or surprising while building this demo with AI Connect 0.1.26 (`main` at 9d8e164, read on 22 December 2026). Android items first. Each item names the page or file, what I expected and what I found. I searched the repository's open and closed issues for each one; none of them is reported yet unless an issue number is given.

The items below come from reading the SDK and the docs, from building and deploying the page, and from the Android run on a real phone, which is in [ANDROID.md](ANDROID.md) and was cut short by item 3.

## Android

### 1. The docs' Phones page and the README describe different first visits

- **Where:** https://tensorpass.app/docs/phones (section on Android and "Stay in Chrome") against the README, section "Supported AI accounts and providers".
- **README:** the first time a site reaches the app from a browser, "the app returns the visitor through a landing: it opens the site's home page with a one time code in its fragment (`#tensorpass-bind=`)", and "the site's home page must build the client as it loads, or the landing finds no client to take its code." The source agrees (`packages/core/src/localConnection/landing.ts`, `originBinding.ts`).
- **Phones page:** "The app then sends the visitor back to Chrome, where the page is still as the visitor left it." It says "Your site needs no change for phones", does not mention the landing, the home page or `#tensorpass-bind=`, and describes the app's check of the site as reading "the Origin header Chrome sets", not the origin binding.
- **Why it matters:** the home-page rule decides where a site can be hosted. A GitHub Pages project site (`user.github.io/repo/`), or a site whose home page does not load the SDK (a chat only on `/shop`), would break the first Android connection. I found the rule in one sentence of the README, and not in the docs pages I read (the introduction, the React quickstart, Interface modules, Phones) or in the `aiconnect-integrate` skill. This demo deploys at the root of a domain because of it.
- **Issues searched:** "landing", "tensorpass-bind", "home page", "Stay in Chrome", "phones page". Nothing found.

### 2. Where the app returns a visitor who did not start in the default Chrome is not documented

- **Where:** the README's Android paragraph and the Phones page.
- **Expected:** writing the Android test sheet, I wanted the expected result for Use TensorPass from a Custom Tab (a link opened in Gmail) and from Samsung Internet when Chrome is the default browser.
- **Found:** neither page says where the app sends the visitor back, or which browser opens the first visit's landing. The source keeps the handed-over session in the site's `localStorage` "for 5 minutes, where the landing page takes it" (`localSession.ts`). That storage belongs to the browser that handed over, so a landing opened in another browser could not take it. ANDROID.md cases 4 and 6 test this.

### 3. The TensorPass app crashes when it approves the site

- **Where:** TensorPass for Android 0.2.5 from Google Play, on two phones: an Infinix HOT 60i with Android 15 and Chrome 159.0.8154.107, and a Samsung Galaxy A34 5G with Android 16 and Chrome 143.0.7499.192. Found on 23 December 2026, in [ANDROID.md](ANDROID.md#1-the-tensorpass-app-crashes-when-it-approves-the-site).
- **What happened:** Use TensorPass opened the app's approval screen. On **Approve**, the app asked to show notifications and then crashed. Every later try from Chrome ended the same way, on both phones. The page found nothing listening on `127.0.0.1:47760` to `47769` and stayed `noWallet`, so the Android path stops at approval, and the landing in item 1 could not be checked.
- **Found:** the same `NullPointerException` ("Attempt to invoke virtual method 'java.lang.Class java.lang.Object.getClass()' on a null object reference") ten times, six on the Infinix and four on the Galaxy, through the same frames of the app's code. On each phone the first came from `MainActivity.onRequestPermissionsResult`, after the notifications prompt; the others came from the app's WebView, `onPostMessage`. The stacks are obfuscated, with `r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd`. Opened from the home screen, the app works. On the Galaxy, Samsung's Device Care then offered to uninstall the WebView updates, blaming WebView for the crash because WebView appears in the stack; the exception is thrown in the app's own code, so that would most likely not help.
- **Issues searched:** "crash", "NullPointerException", "crashes approve", "onRequestPermissionsResult", "notification permission", "Android app crash", "crashed", "onPostMessage", "app stops", "0.2.5 android", "Use TensorPass", "approve", "foreground service", "ERR_CONNECTION_REFUSED", "Infinix", "notifications", "app closes", "stopped answering". The closest is [#244](https://github.com/tensorpass/aiconnect/issues/244) (closed: repeated Use TensorPass taps showed duplicate notifications and left the chat disconnected), with no crash. Reported as [#1245](https://github.com/tensorpass/aiconnect/issues/1245).
- **What triggers it (27 December 2026):** the `binding` parameter that the SDK's hand-over carries since 0.1.25. On the Galaxy, a page on SDK 0.1.24 connects, and the same page with only a `binding` added crashes the app; SDK 0.1.27 crashes it, and with only the `binding` removed it does not. The app 0.2.6 still crashes. The table is in [ANDROID.md](ANDROID.md#what-triggers-it-27-december-2026), and the finding is [on the issue](https://github.com/tensorpass/aiconnect/issues/1245#issuecomment-8113991489).

### 4. The install link for other browsers opens a page of Markdown

- **Where:** `walletInstallUrl('other')` in `packages/core/src/visitorBrowser.ts`, which gives https://tensorpass.app/wallet to every browser the SDK does not know, an Android WebView included. Found on 23 December 2026, in [ANDROID.md](ANDROID.md#2-the-install-link-for-other-browsers-opens-a-page-of-markdown).
- **What happened:** in the shell app's WebView, the chat offered **Install AI Wallet**, as the README says. The link opened a page of plain text: the Markdown source of the wallet page.
- **Found:** the bare address answers every request with `content-type: text/markdown`, rewritten by the site's middleware to `/llms.mdx/pages/wallet/content.md`, with `cf-cache-status: HIT` and `cache-control: s-maxage=31536000`. It does so whatever the browser and its `Accept` header, while `/wallet?browser=safari` (the Safari link) and any other query string answer HTML. Cloudflare seems to hold the Markdown copy, kept for agents that ask for `text/markdown`, as the page for everyone: it does not key its cache on `Vary: Accept`.
- **A smaller thing:** in a WebView, the step above the link says "Add AI Wallet to your browser". A visitor inside another app has no browser of their own to add it to.
- **Issues searched:** "markdown", "text/markdown", "/wallet", "llms.mdx", "Install AI Wallet", "raw markdown", "wallet page". Related but different: [#857](https://github.com/tensorpass/aiconnect/issues/857) (open: the docs give Safari's link as the bare `/wallet`, but it is `/wallet?browser=safari`) and [#802](https://github.com/tensorpass/aiconnect/issues/802) (open: in Instagram's in-app browser on an iPhone, the buttons do nothing). Reported as [#1246](https://github.com/tensorpass/aiconnect/issues/1246). On 27 December 2026 the address answered browsers with HTML again.

## Other

### 5. "Every site needs its site key", but a page without one works

- **Where:** the README ("Every site that uses AI Connect needs its site key"), https://tensorpass.app/docs/quickstart/react ("Every site needs its site key"), and the `aiconnect-integrate` skill ("Do not skip this step").
- **Found:** `siteKey` is optional in the code. Without it the SDK logs a warning (`packages/core/src/missingSiteKey.ts`), and the wallet, the TensorPass app on Android and Sign in with OpenRouter all work. The key turns on four extras: free answers, Sign in with TensorPass, Explore and the connector. For a demo or a staging site I could not tell from the docs whether leaving the key out was supported, or only tolerated. The warning's own comment says the docs called the key optional before 17 December 2026. Saying in one line what a site without a key keeps would settle it.

### 6. The modules page's `main.tsx` does not compile as shown

- **Where:** https://tensorpass.app/docs/modules, the `src/main.tsx` snippet.
- **Found:** it calls `createRoot(...)` and renders `<App />` without importing either. The README's React quickstart has both imports.

### 7. The `aiconnect-integrate` skill lists three languages

- **Where:** `integrations/claude-code/skills/aiconnect-integrate/SKILL.md`, step 4: "The provider's `locale` (`en`, `fr`, `he`) sets their language."
- **Found:** the React package ships five, `en`, `fr`, `he`, `ar` and `zh` (`packages/react/src/pickerMessages.ts`, `builtInMessages`), as the README's "Languages and right to left" says.

### 8. The popup's button and the popup cannot be moved out of the bottom corner

- **Where:** https://tensorpass.app/docs/modules/popup, the token table on https://tensorpass.app/docs/modules, and `packages/react/src/modules/styles/launchers.css` (`.aic-fab`) and `forms.css` (`.aic-popup`). Found on 23 December 2026, after deploying.
- **What happened:** on Netlify's free plan, every page carries a "Powered by Netlify" badge in the bottom right corner, in a 202 x 64 px frame that takes every tap, and the switch that turns it off is locked on that plan. The popup's button sits 20 px from the same corner, so the badge covered the lower 44 of its 58 px, on a computer and at 375 px wide. Taps there went to the badge, not the chat. Any other widget fixed in that corner, such as a cookie notice or a support chat, would do the same.
- **Found:** the place is fixed in the CSS. The button is at `right: 20px; bottom: max(20px, env(safe-area-inset-bottom))`, and the popup's bottom edge is 74 px above the button's. The tokens set the popup's size (`--aic-popup-width`, `--aic-popup-height`) and the button's stacking level (`--aic-layer`), not where they sit, and the docs say nothing about a corner that is already taken. The documented way out is `hideLauncher` with the site's own button, but the popup still opens in its fixed corner, over a button raised to clear the badge. This demo fades its own button out while the chat is open ([src/components/ChatLauncher.tsx](src/components/ChatLauncher.tsx)). Overriding `.aic-fab` would also work, but the docs never name that class.
- **Two smaller things on the way:** to match the module's button I drew the wave mark from `@tensorpass/aiconnect-react/launcher` (`WAVE_ARCS`, `WAVE_STROKE_WIDTH`), which the package exports but the README and the docs pages I read do not mention. And a site's own button removed with `hidden` while the chat is open loses the focus before the module notes which element opened it, so closing the chat did not give the focus back to it. Fading the button out instead keeps the focus working.
- **What would help:** a token or a prop for the button's distance from the corner, with the popup following the button, or a line on the popup page about what to do when the corner is taken.
- **Issues searched:** "launcher position", "floating button", "fab", "button position", "popup position", "corner", "offset", "hideLauncher", "bottom right", "badge", "overlap", "launcher". Two are close but cover other cases: [#1073](https://github.com/tensorpass/aiconnect/issues/1073) (open: on tensorpass.app, the pinned "Ask TensorPass" button covers text on a phone) and [#47](https://github.com/tensorpass/aiconnect/issues/47) (closed, fixed in [#50](https://github.com/tensorpass/aiconnect/pull/50): the floating button over an open panel).

## What worked without friction

- A tool source without an MCP server is a plain object with `listTools` and `callTool`. `ToolSource`, `ToolDefinition` and `toolError` were enough, and the tools are testable in Node with no wallet ([src/tools.test.ts](src/tools.test.ts)).
- The chat module draws the connection steps itself: the install link named after the browser (seen in Chrome without the wallet), and, from its source (`packages/react/src/modules/parts/ConnectNote.tsx`), Use TensorPass on Android, Chrome's blocked prompt, approval, refusal and failures. The page added only a line of its own.
- The module's `ref` handle (`ask`) and `open`/`onOpenChange` let the page's own buttons open the chat and ask about a product.
