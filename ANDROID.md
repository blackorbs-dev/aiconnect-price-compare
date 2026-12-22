# Android test of the AI Connect hand-over

This file records a test of AI Connect's Android path on a real phone: Chrome and other browsers handing the page over to the TensorPass app (Use TensorPass), coming back, and answering a price question with the page's tools. Every case is listed, including the ones that worked.

**Status: not run yet.** The "What happened" column is empty until the sheet is run on a phone.

## Device and versions

| | |
| --- | --- |
| Date of the run | |
| Phone | |
| Android version | |
| Chrome version (`chrome://version`) | |
| TensorPass app version (Settings, Apps, TensorPass) | |
| Other browsers tried, with versions | |
| AI account connected in the app | |
| Site | (deployed URL) |
| SDK | `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react` 0.1.26; AI Connect `main` at 9d8e164 |

## How to watch the page and the app

### The page's console, from a Mac

1. On the phone: Settings, About phone, tap Build number seven times. Then Settings, System, Developer options, turn on USB debugging.
2. Connect the phone by USB and accept the "Allow USB debugging?" prompt. `adb devices` on the Mac lists the phone as `device`.
3. On the Mac, open `chrome://inspect/#devices` in desktop Chrome, with "Discover USB devices" checked. The phone's Chrome tabs and Custom Tabs appear under its name. Click **inspect** under the demo's tab.
4. In the DevTools console, check **Preserve log** (the gear icon), so the landing's reload keeps the lines before it, and filter on `[price-compare]`.
5. The page writes one line per change of the connection, for example:
   `[price-compare] 2026-12-22T10:00:00.000Z state {"status":"connected","provider":"ChatGPT","walletHost":"local","route":"androidApp","androidBrowser":"chromium","localAccess":"granted"}`
   It also logs `visibility:hidden`, `visibility:visible`, `freeze` and `resume`. Right-click in the console, **Save as...**, to keep the whole log.
6. Without a Mac at hand, the page's "Connection details, for testing" panel (under "How the assistant works") shows the same facts.

A landing opens as a new page, often in a Custom Tab over the TensorPass app: it shows up as a separate entry in `chrome://inspect`. Inspect it too.

### The TensorPass app's log

```bash
adb logcat -c                                           # clear old lines before a case
adb logcat -v threadtime > ~/aiconnect-logcat.txt       # keep everything while the case runs; Ctrl+C to stop
grep -iE "tensorpass|aiwallet|loopback|websocket|PriceCompareShell" ~/aiconnect-logcat.txt
```

`adb shell pidof app.tensorpass.aiwallet` gives the app's process id while it runs; `adb logcat --pid=<id>` keeps only its lines, until the app is restarted. Keep the raw logs outside the repo and read them before pasting an excerpt here, since a log can hold an account's email address.

## Test sheet

What the README says comes from AI Connect's README at 9d8e164, section "Supported AI accounts and providers", unless another source is named. The ask in every case is: **"Which store is cheapest for the Pixel 9?"** The answer should name Cartwheel at $689.99, and the chat should show the "Searching the catalog" and "Reading store prices" rows with a check mark.

| # | Case | What to tap | What should happen | What happened |
| --- | --- | --- | --- | --- |
| 1 | Chrome, first visit | In Chrome, open the site with nothing stored for it. Open the assistant, tap **Use TensorPass**. In the app, approve the site; if the app offers **Open it here** or **Stay in Chrome**, pick **Stay in Chrome**. Then ask the question. | Chrome asks once whether the site may access other apps and services on the device; tap Allow. The app returns through a landing: it opens the site's **home page** with `#tensorpass-bind=` in the fragment, in a Custom Tab over the app where the browser offers them. The home page proves the code, the fragment disappears from the address bar, and the page connects with `walletHost: "local"`. The answer streams with the tool rows. **Note:** the docs' Phones page says instead that the app "sends the visitor back to Chrome, where the page is still as the visitor left it", and does not mention the landing. Record which one happens, and where the visitor ends up (the original tab or the landing page). | |
| 2 | Chrome, second visit | Close the tab. Open the site again in a new tab, open the assistant, tap **Use TensorPass**, ask the question. | "Each later Use TensorPass of the site in that browser proves the binding and comes straight back to the tab, with no landing and no question." No new `#tensorpass-bind=` in the address bar. | |
| 2b | Chrome, reload | With the page connected, reload it. | "again after a reload while the app keeps the session": the page reconnects on its own, with no tap. | |
| 3a | Chrome's prompt: Allow | Covered in case 1. Note the prompt's exact words and when it appeared (before leaving for the app, or on coming back). | Before Chrome asks, the connect step says "When the browser asks to let this site access other apps and services on this device, tap Allow." | |
| 3b | Chrome's prompt: Block, then allow | In Chrome, Settings, Site settings, All sites, the demo's domain: delete its data and reset its permissions. Open the site, tap **Use TensorPass**, and tap **Block** on Chrome's prompt. Then follow the page's instructions to allow the site again. | After Block, `localAccess` reads `denied` (Chrome 145 and later). The step reads "Allow this site to reach the TensorPass app" and tells the visitor to tap More, Site controls, Permissions, and allow Apps on device; it shows no Use TensorPass button, and `handOverToApp` keeps the visitor on the page. Once allowed, Use TensorPass comes back without a reload (`client.onLocalAccessChange`). | |
| 4 | Link opened from another app (Custom Tab) | Send yourself the site's link by email. In Gmail, tap it: it opens in a Custom Tab over Gmail. Open the assistant, tap **Use TensorPass**, ask the question. Repeat once with the site's data reset (as in 3b), so the landing is needed. | Not covered by the README or the docs. A Custom Tab sends Chrome's user agent, so the route is `androidApp` and Use TensorPass is offered. Record where the app returns the visitor (the Custom Tab, Chrome, or a landing), and whether the Custom Tab connects. | |
| 5a | TensorPass app force-stopped mid-answer | Ask a question that takes a while ("Compare the two cheapest laptops under $900."). While it streams, run `adb shell am force-stop app.tensorpass.aiwallet`. Then open TensorPass again, return to Chrome, and tap Try again. | The socket closes and the waiting request fails with `wallet_stopped` (`packages/core/src/localConnection/localWallet.ts`); the chat shows "TensorPass stopped answering on this phone. Open TensorPass, then try again." The docs' Phones page says "the session also ends when the wallet locks and when the app closes", so Try again may need Use TensorPass again. Record what Try again does. | |
| 5b | Chrome sent to the background mid-answer | Ask the question, and while it streams press Home. Come back after about 10 seconds. Repeat, coming back after more than a minute. | Under a minute: the answer finishes. Over a minute: "Chrome freezes a tab hidden for a minute, which closes its socket"; a request still waiting then fails with `wallet_stopped`, and "the page connects again once Chrome resumes the tab" (docs, Phones page). The console shows `freeze` and `resume`. | |
| 6 | Samsung Internet, or another Chromium browser | Repeat case 1 in Samsung Internet (or Edge, Brave, Opera). If Chrome is the phone's default browser, note it. | Use TensorPass is offered, as in Chrome (README's browser table). Not covered: which browser the first visit's landing opens in. The hand-over leaves the session in the site's `localStorage` "for 5 minutes, where the landing page takes it", and that storage belongs to the browser that handed over, so a landing in a different browser may not find it. | |
| 7 | Firefox for Android | Install AI Wallet from Firefox Add-ons in Firefox for Android and connect an account. Open the site, open the assistant, connect, ask the question. | Firefox for Android gets "Add to Firefox", and with the add-on the page connects with `walletHost: "extension"`, as on a computer. | |
| 8 | Open it here (optional) | In case 1, pick **Open it here** in the app instead. | The page opens in the app's own browser with `walletHost: "app"`, and the module's TensorPass credit is left out (docs, Phones page; README, "Interface modules"). | |

## Android containers (shell app)

The shell app in [`android/`](android/) opens the live site three ways. Build it with `cd android && ./gradlew installDebug` (set `demoUrl` in `android/gradle.properties` to the deployed site first, or edit the address on the app's screen). Its WebView sends the page's console to logcat under the tag `PriceCompareShell`.

| Container | What to tap | What should happen | What happened |
| --- | --- | --- | --- |
| WebView | **Open in a WebView**, open the assistant. | The SDK reads `; wv)` in the user agent and gives the install route: "Install AI Wallet", which opens https://tensorpass.app/wallet (README's browser table). No Use TensorPass. The page's own line says to open the site in Chrome. | |
| Custom Tab | **Open in a Custom Tab**, then cases 1 and 2. | As case 4. | |
| Trusted Web Activity | **Open in a Trusted Web Activity**, then cases 1 and 2. | No address bar once Chrome verified `/.well-known/assetlinks.json` (an address bar means it fell back to a Custom Tab). Nothing in the README or the issues covers a Trusted Web Activity: record what happens, including "it works". | |

## Findings

(Summarize here what did not match the README or the docs, with the console or logcat excerpt that shows it.)
