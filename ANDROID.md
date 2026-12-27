# Android test of the AI Connect hand-over

This file records a test of AI Connect's Android path on a real phone: Chrome and other browsers handing the page over to the TensorPass app (Use TensorPass), coming back, and answering a price question with the page's tools. Every case is listed, including the ones that worked.

**Status: partly run, 23 December 2026, on two phones.** Use TensorPass could not connect on either: the TensorPass app crashed each time it approved the site ([Findings 1](#1-the-tensorpass-app-crashes-when-it-approves-the-site)), so the cases that need a connection are blocked. Chrome's prompt (3a, 3b) and the three containers were run on the Infinix. On 27 December 2026 a second test on the Galaxy found what triggers the crash, the `binding` parameter of the hand-over, and that the app 0.2.6 still has it ([What triggers it](#what-triggers-it-27-december-2026)). Times are UTC, as in the page's console lines.

## Device and versions

| | Phone 1 | Phone 2 |
| --- | --- | --- |
| Date of the run | 23 December 2026 | 23 December 2026 |
| Phone | Infinix HOT 60i (X6728B) | Samsung Galaxy A34 5G (SM-A346E) |
| Android version | 15 (build X6728B-15.1.2.195SP11) | 16, One UI 8.5 (build BP4A.251205.006.A346EXXSGFZJ4) |
| Chrome version (`chrome://version`) | 159.0.8154.107; Android System WebView 159.0.8154.107 | 143.0.7499.192; Android System WebView 159.0.8154.107 |
| TensorPass app version (Settings, Apps, TensorPass) | 0.2.5, from Google Play | 0.2.5, from Google Play |
| Other browsers tried, with versions | None yet. Phoenix 22.6.4, the phone maker's browser, is installed; no default browser is set. | None |
| AI account connected in the app | ChatGPT | Not recorded |
| What was run | The test sheet up to the crash, and the containers | Case 1, up to the crash |
| Site | https://aiconnect-price-compare.netlify.app | Same |
| SDK | `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react` 0.1.26; AI Connect `main` at 9d8e164 | Same |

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

When the app crashes, `adb shell dumpsys dropbox --print data_app_crash` keeps each crash's full stack, after logcat has rotated past it.

### Over Wi-Fi, and without desktop Chrome

- Wireless debugging (Developer options): `adb pair <address>:<pairing port>` once with the code the phone shows, then `adb connect <address>:<port>`. If `adb connect` says "No route to host" while the phone answers `ping`, the running adb server was started by a process macOS keeps off the local network: `adb kill-server`, then connect again from Terminal.
- `adb forward tcp:9333 localabstract:chrome_devtools_remote` serves the phone's Chrome DevTools at http://127.0.0.1:9333/json/list, so any DevTools Protocol client can read the page's console. A debug build of the shell app serves its WebView the same way, as `webview_devtools_remote_<pid>`.

## Test sheet

What the README says comes from AI Connect's README at 9d8e164, section "Supported AI accounts and providers", unless another source is named. The ask in every case is: **"Which store is cheapest for the Pixel 9?"** The answer should name Cartwheel at $689.99, and the chat should show the "Searching the catalog" and "Reading store prices" rows with a check mark.

| # | Case | What to tap | What should happen | What happened |
| --- | --- | --- | --- | --- |
| 1 | Chrome, first visit | In Chrome, open the site with nothing stored for it. Open the assistant, tap **Use TensorPass**. In the app, approve the site; if the app offers **Open it here** or **Stay in Chrome**, pick **Stay in Chrome**. Then ask the question. | Chrome asks once whether the site may access other apps and services on the device; tap Allow. The app returns through a landing: it opens the site's **home page** with `#tensorpass-bind=` in the fragment, in a Custom Tab over the app where the browser offers them. The home page proves the code, the fragment disappears from the address bar, and the page connects with `walletHost: "local"`. The answer streams with the tool rows. **Note:** the docs' Phones page says instead that the app "sends the visitor back to Chrome, where the page is still as the visitor left it", and does not mention the landing. Record which one happens, and where the visitor ends up (the original tab or the landing page). | Blocked by a crash of the app. **Use TensorPass** (16:44:15) opened the app's approval screen: "aiconnect-price-compare.netlify.app wants to use your AI", the ChatGPT account, **Approve** and **Decline**. On Approve the app asked to show notifications; once that was allowed, it crashed (16:45:00, a `NullPointerException` from `MainActivity.onRequestPermissionsResult`, [Findings 1](#1-the-tensorpass-app-crashes-when-it-approves-the-site)). Android showed the same Chrome tab again: no landing, no `#tensorpass-bind=`. The page then tried the app at `ws://127.0.0.1:47760` to `47769`, and every port refused the connection; Chrome's prompt appeared at that moment (3a). After Allow, `localAccess` read `granted` (16:45:14) and the state stayed `noWallet`. Five later tries, from 16:45:51 to 17:36:43, ended the same way, the app crashing from its WebView's `onPostMessage`. Opened from the home screen, TensorPass works. The Galaxy A34 crashed the same way. Which first return is right, the landing or the same tab, is still open. |
| 2 | Chrome, second visit | Close the tab. Open the site again in a new tab, open the assistant, tap **Use TensorPass**, ask the question. | "Each later Use TensorPass of the site in that browser proves the binding and comes straight back to the tab, with no landing and no question." No new `#tensorpass-bind=` in the address bar. | Not run: needs a connection (case 1). |
| 2b | Chrome, reload | With the page connected, reload it. | "again after a reload while the app keeps the session": the page reconnects on its own, with no tap. | Not run: needs a connection (case 1). |
| 3a | Chrome's prompt: Allow | Covered in case 1. Note the prompt's exact words and when it appeared (before leaving for the app, or on coming back). | Before Chrome asks, the connect step says "When the browser asks to let this site access other apps and services on this device, tap Allow." | "aiconnect-price-compare.netlify.app wants to access other apps and services on this device", with **Block** and **Allow**. It appeared on coming back from the app, when the page first tried to reach it (16:45:02), not before leaving. The connect step's line about the prompt was on screen behind it. After Allow, `localAccess` changed from `prompt` to `granted` without a reload. |
| 3b | Chrome's prompt: Block, then allow | In Chrome, Settings, Site settings, All sites, the demo's domain: delete its data and reset its permissions. Open the site, tap **Use TensorPass**, and tap **Block** on Chrome's prompt. Then follow the page's instructions to allow the site again. | After Block, `localAccess` reads `denied` (Chrome 145 and later). The step reads "Allow this site to reach the TensorPass app" and tells the visitor to tap More, Site controls, Permissions, and allow Apps on device; it shows no Use TensorPass button, and `handOverToApp` keeps the visitor on the page. Once allowed, Use TensorPass comes back without a reload (`client.onLocalAccessChange`). | As described, on the Infinix (21:10 to 21:12). After Reset permissions in Site controls, `localAccess` went from `granted` to `prompt` without a reload. With the site's data deleted, **Use TensorPass** opened TensorPass, which asked for the wallet's password; Back, without unlocking, returned to Chrome, where the prompt appeared as the page tried the app. After **Block**: `localAccess: "denied"` at once, in both of the site's tabs; the address bar's site icon shows a crossed-out device; the step reads "Allow this site to reach the TensorPass app. This browser blocks this site from apps on this phone. In Chrome, tap More, then Site controls, then Permissions, and allow Apps on device…", with no Use TensorPass button. Following those words: Chrome's More menu has **Site controls**, which shows "Permissions, Apps on device blocked"; its switch turned on gave `localAccess: "granted"` (21:12:32), and Use TensorPass came back with no reload. |
| 4 | Link opened from another app (Custom Tab) | Send yourself the site's link by email. In Gmail, tap it: it opens in a Custom Tab over Gmail. Open the assistant, tap **Use TensorPass**, ask the question. Repeat once with the site's data reset (as in 3b), so the landing is needed. | Not covered by the README or the docs. A Custom Tab sends Chrome's user agent, so the route is `androidApp` and Use TensorPass is offered. Record where the app returns the visitor (the Custom Tab, Chrome, or a landing), and whether the Custom Tab connects. | Not run: needs a connection (case 1). |
| 5a | TensorPass app force-stopped mid-answer | Ask a question that takes a while ("Compare the two cheapest laptops under $900."). While it streams, run `adb shell am force-stop app.tensorpass.aiwallet`. Then open TensorPass again, return to Chrome, and tap Try again. | The socket closes and the waiting request fails with `wallet_stopped` (`packages/core/src/localConnection/localWallet.ts`); the chat shows "TensorPass stopped answering on this phone. Open TensorPass, then try again." The docs' Phones page says "the session also ends when the wallet locks and when the app closes", so Try again may need Use TensorPass again. Record what Try again does. | Not run: needs a connection (case 1). |
| 5b | Chrome sent to the background mid-answer | Ask the question, and while it streams press Home. Come back after about 10 seconds. Repeat, coming back after more than a minute. | Under a minute: the answer finishes. Over a minute: "Chrome freezes a tab hidden for a minute, which closes its socket"; a request still waiting then fails with `wallet_stopped`, and "the page connects again once Chrome resumes the tab" (docs, Phones page). The console shows `freeze` and `resume`. | Not run: needs a connection (case 1). |
| 6 | Samsung Internet, or another Chromium browser | Repeat case 1 in Samsung Internet (or Edge, Brave, Opera). If Chrome is the phone's default browser, note it. | Use TensorPass is offered, as in Chrome (README's browser table). Not covered: which browser the first visit's landing opens in. The hand-over leaves the session in the site's `localStorage` "for 5 minutes, where the landing page takes it", and that storage belongs to the browser that handed over, so a landing in a different browser may not find it. | Not run yet. Phoenix 22.6.4 is on the phone. |
| 7 | Firefox for Android | Install AI Wallet from Firefox Add-ons in Firefox for Android and connect an account. Open the site, open the assistant, connect, ask the question. | Firefox for Android gets "Add to Firefox", and with the add-on the page connects with `walletHost: "extension"`, as on a computer. | Not run: no Firefox on the phone. |
| 8 | Open it here (optional) | In case 1, pick **Open it here** in the app instead. | The page opens in the app's own browser with `walletHost: "app"`, and the module's TensorPass credit is left out (docs, Phones page; README, "Interface modules"). | Not reached: the app crashed before it offered the choice. |

## Android containers (shell app)

The shell app in [`android/`](android/) opens the live site three ways. Build it with `cd android && ./gradlew installDebug` (set `demoUrl` in `android/gradle.properties` to the deployed site first, or edit the address on the app's screen). Its WebView sends the page's console to logcat under the tag `PriceCompareShell`.

| Container | What to tap | What should happen | What happened |
| --- | --- | --- | --- |
| WebView | **Open in a WebView**, open the assistant. | The SDK reads `; wv)` in the user agent and gives the install route: "Install AI Wallet", which opens https://tensorpass.app/wallet (README's browser table). No Use TensorPass. The page's own line says to open the site in Chrome. | As expected, with a problem one tap later. `route: "install"`, `androidBrowser: "webview"`. The chat offered **Install AI Wallet** and **Sign in with OpenRouter**, no Use TensorPass, and the page's own line said to open the site in Chrome. The step's text says "Add AI Wallet to your browser", which a visitor inside an app cannot do. **Install AI Wallet** opened https://tensorpass.app/wallet in the WebView, and the WebView showed that page's Markdown source as plain text ([Findings 2](#2-the-install-link-for-other-browsers-opens-a-page-of-markdown)). The shell's first build drew the page under the status bar, which covered the chat's close button; it now insets a frame around the WebView. |
| Custom Tab | **Open in a Custom Tab**, then cases 1 and 2. | As case 4. | Opens in Chrome's Custom Tab, with its toolbar (close, address, share, menu). `route: "androidApp"`; Chrome's permission for the site carries over (`localAccess: "granted"`), and Use TensorPass is offered. Cases 1 and 2 are blocked by the crash. |
| Trusted Web Activity | **Open in a Trusted Web Activity**, then cases 1 and 2. | No address bar once Chrome verified `/.well-known/assetlinks.json` (an address bar means it fell back to a Custom Tab). Nothing in the README or the issues covers a Trusted Web Activity: record what happens, including "it works". | No address bar: Chrome verified `assetlinks.json` for the debug build (signing certificate SHA-256 `f5e8d829…cf2316`), and the status bar takes the site's green. `route: "androidApp"`, `localAccess: "granted"`, Use TensorPass offered. Cases 1 and 2 are blocked by the crash. |

## Findings

### 1. The TensorPass app crashes when it approves the site

Reported as [#1245](https://github.com/tensorpass/aiconnect/issues/1245).

The app crashed every time the site was approved from Chrome, on both phones, and the page never connected: six times on the Infinix (Android 15, Chrome 159) and four on the Galaxy A34 (Android 16, Chrome 143), from 16:45 to 20:43. Each crash is the same `NullPointerException` through the same frames. On each phone, the first came from the answer to the notifications prompt that follows **Approve**, and the later ones came from the app's WebView (`onPostMessage`). The desktop extension of the same version, AI Wallet 0.2.5, connects this page ([README](README.md#where-it-was-tested)).

On the Galaxy, Samsung's Device Care (`com.samsung.android.lool`) answered the crash with its own dialog: "Uninstall WebView updates? The installed version of WebView caused TensorPass to crash. Uninstall the WebView updates, then restart TensorPass." Its log reads `Dc.IafdService: handleWebView error` and `webview version 815410703`, the WebView build in the stack's `WV.vy2.run` frame. The exception is thrown in the app's own code, and the first crash of each phone has no WebView frame at all, so uninstalling the WebView updates would most likely not help. It would also take every app on the phone back to its factory WebView, so the dialog was cancelled.

The first crash, from `adb shell dumpsys dropbox --print data_app_crash` (16:45:00):

```text
java.lang.NullPointerException: Attempt to invoke virtual method 'java.lang.Class java.lang.Object.getClass()' on a null object reference
	at w3.a(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:168)
	at hk2.getValue(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:20)
	at v71.b(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:488)
	at u71.t(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:13)
	at qk.i(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:8)
	at n33.A(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:50)
	at zr.r(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:91)
	at zr.D(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:41)
	at zr.i(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:16)
	at t71.g(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:30)
	at t91.a(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:18)
	at pw.a(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:49)
	at rw.onRequestPermissionsResult(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:27)
	at app.tensorpass.aiwallet.MainActivity.onRequestPermissionsResult(r8-map-id-09168f3808c5ffd9a15c3b65fff726c16f6e8c741e47813374361a51abcbb5fd:6)
	at android.app.Activity.onRequestPermissionsResult(Activity.java:5790)
	...
	Suppressed: e60: [jg2{Cancelling}@7f693d9, Dispatchers.Main.immediate]
```

The five later crashes share the first nine frames, then go `r12.n`, `sy0.J`, `sy0.h0`, `sy0.W`, `vj.a`, `e03.onPostMessage`, and Android System WebView's `WV.vy2.run`. Meanwhile the page's console showed only refused connections, one per port:

```text
[price-compare] 2026-12-23T16:44:01.328Z state {"status":"noWallet","walletHost":null,"route":"androidApp","androidBrowser":"chromium","localAccess":"prompt"}
[price-compare] 2026-12-23T16:44:15.253Z visibility:hidden {...}
[price-compare] 2026-12-23T16:45:01.199Z visibility:visible {...}
WebSocket connection to 'ws://127.0.0.1:47760/tensorpass?session=…' failed: Error in connection establishment: net::ERR_CONNECTION_REFUSED
… the same for 47761 to 47769 …
[price-compare] 2026-12-23T16:45:14.039Z localAccess {"status":"noWallet","walletHost":null,"route":"androidApp","androidBrowser":"chromium","localAccess":"granted"}
```

#### What triggers it, 27 December 2026

The crash follows the `binding` parameter of the hand-over, which the SDK sends since 0.1.25. A page on SDK 0.1.24 connects, as the author of [#1463](https://github.com/tensorpass/aiconnect/issues/1463) had noticed. The app had received nothing from the crashing page but the intent, since the page had not opened a socket yet, and `&binding=<id>` is the only thing 0.1.25 added to that intent (`handOverAddress` in `packages/core/src/localConnection/localSession.ts`).

To check it, four builds of this page were served on `localhost` (`adb reverse`) to the Galaxy A34, one run per cell. Two of them differ from a released SDK by that one parameter:

| Page | `&binding=` in the intent | App 0.2.5 | App 0.2.6 |
| --- | --- | --- | --- |
| SDK 0.1.24 | no | Connects, `walletHost: "local"` | Connects, `walletHost: "local"` |
| SDK 0.1.24, with only `&binding=<16 random bytes>` added | yes | Not run | Crashes |
| SDK 0.1.27 | yes | Crashes | Crashes |
| SDK 0.1.27, with only `&binding=` removed | no | No crash; the app listens on 47760 but does not take the page | The same |

- The three crashes are the `NullPointerException` above, through the same frames (0.2.6 has other obfuscated names, `r8-map-id-77875df6…`).
- Leaving the parameter out is not a workaround. The page still proves its origin, and the app "closes a socket whose ready frame carries a proof it cannot check" (AI Connect's README).
- The crash ends other sites' sessions too: on 0.2.5, the 0.1.24 page was connected when the 0.1.27 page crashed the app.
- The 0.1.24 page connects through a transition the README ends with "the first releases after 28 December 2026".

Posted on [#1245](https://github.com/tensorpass/aiconnect/issues/1245#issuecomment-8113991489). The live site runs SDK 0.1.26, so it still meets the crash.

### 2. The install link for other browsers opens a page of Markdown

Reported as [#1246](https://github.com/tensorpass/aiconnect/issues/1246). On 27 December 2026 the same request got `text/html`, with `cf-cache-status: BYPASS`: the page works again.

The SDK gives every browser it does not know, an Android WebView included, the install link `https://tensorpass.app/wallet` (`walletInstallUrl('other')` in `packages/core/src/visitorBrowser.ts`). On 23 December 2026 that address answered browsers with the page's Markdown copy, and the WebView showed it as text. It is not the WebView: a request from desktop Chrome's user agent asking for HTML gets the same answer.

```text
$ curl -sI -H 'Accept: text/html,application/xhtml+xml,*/*;q=0.8' https://tensorpass.app/wallet   (17:42:40 UTC)
content-type: text/markdown; charset=utf-8
cache-control: s-maxage=31536000
vary: Accept, rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
x-middleware-rewrite: /llms.mdx/pages/wallet/content.md
x-nextjs-cache: HIT
cf-cache-status: HIT
age: 23972
last-modified: Wed, 23 Dec 2026 11:03:07 GMT
```

The same page with any query string (`/wallet?browser=safari`, `/wallet?v=1`) and tensorpass.app's other pages (`/`, `/docs`) answer `text/html`. This looks like Cloudflare holding the Markdown copy, kept for a year by `s-maxage`, under the bare address for every request, since Cloudflare does not key its cache on `Vary: Accept`.

### 3. What matched the README

- The SDK sorts each container as the README's browser table says: `androidApp` in Chrome, its Custom Tab and the Trusted Web Activity, and `install` in a WebView.
- Chrome's prompt and the page's steps about it behaved as the source describes: the prompt came when the page first reached for the app, `localAccess` followed every answer and every change in Site controls without a reload, and after Block the page's path (More, Site controls, Permissions, Apps on device) matches Chrome 159's menus word for word.
