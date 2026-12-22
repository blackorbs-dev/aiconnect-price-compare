// What the page itself says about the visitor's AI, beside the chat module, which runs every connect step on its own
// (install, Use TensorPass on Android, approve the site, try again after a refusal). The page adds three things the
// module does not: a line in the page's opening that says what the visitor needs before they open the chat, the
// account that answers in the header, and the connection's facts for someone testing the page on a phone.

import { useCallback, useSyncExternalStore } from 'react';
import { androidBrowserOf } from '@tensorpass/aiconnect';
import type { AiConnect, ConnectionState, WalletRoute } from '@tensorpass/aiconnect';
import { useAiConnect } from '@tensorpass/aiconnect-react';
import { connectionFacts, describeState } from '../connectionLog.ts';

// The connection's facts, kept current: `localAccess` changes outside the connection state, as when the visitor
// allows the site again in Chrome's settings.
function useLocalAccess(client: AiConnect) {
  const subscribe = useCallback((listener: () => void) => client.onLocalAccessChange(listener), [client]);
  return useSyncExternalStore(subscribe, () => client.localAccess, () => 'unknown');
}

function needs(route: WalletRoute): string {
  switch (route.kind) {
    case 'androidApp':
      return 'On this phone, the assistant answers through the TensorPass app from Google Play. Open the assistant '
        + 'and tap Use TensorPass.';
    case 'iphoneSafari':
    case 'iphoneBrowser':
      return 'On an iPhone or iPad, the assistant answers through the TensorPass app and its AI Wallet for Safari. '
        + 'Open the assistant to see how.';
    case 'install':
      // A web view inside another app gets the install route, whose link leads to the AI Wallet page, but no wallet
      // runs there (README, "Which browsers does AI Wallet support?"): a browser can.
      return inWebView()
        ? 'This page is open inside another app, which cannot reach an AI wallet. Open it in Chrome to use the '
          + 'assistant.'
        : 'The assistant answers on your own AI account, held in the AI Wallet browser extension. Open the '
          + 'assistant to add it, or to sign in with OpenRouter instead.';
  }
}

function inWebView(): boolean {
  return androidBrowserOf(navigator.userAgent, navigator.platform) === 'webview';
}

function hintOf(state: ConnectionState, route: WalletRoute): string | null {
  switch (state.status) {
    case 'checking':
      return null;
    case 'connected':
      return `Your assistant answers with ${state.providerName}${state.model ? ` (${state.model})` : ''}.`;
    case 'noWallet':
      return needs(route);
    case 'error':
      return 'The last connection did not go through. Open the assistant to try again.';
    default:
      return 'Open the assistant and connect your AI to ask about these prices.';
  }
}

export function AssistantHint({ onOpen }: { onOpen: () => void }) {
  const { state, client } = useAiConnect();
  const hint = hintOf(state, client.walletRoute);
  return (
    <div className="assistant-hint" role="status">
      {hint ? <p>{hint}</p> : <p aria-hidden="true">&nbsp;</p>}
      <button type="button" className="primary-button" onClick={onOpen}>Open the assistant</button>
    </div>
  );
}

export function ConnectionBadge() {
  const { state, client } = useAiConnect();
  if (state.status !== 'connected') {
    return null;
  }
  return (
    <p className="connection-badge">
      <span className="connection-dot" aria-hidden="true" />
      <span>{state.providerName}</span>
      <button type="button" className="link-button" onClick={() => void client.disconnect()}>
        {state.account ? 'Sign out' : 'Disconnect'}
      </button>
    </p>
  );
}

// For testing on a phone without a console: the same facts the console line gives.
export function ConnectionDetails() {
  const { state, client } = useAiConnect();
  const localAccess = useLocalAccess(client);
  const facts = { ...describeState(state), ...connectionFacts(client), localAccess };
  return (
    <details className="connection-details">
      <summary>Connection details, for testing</summary>
      <dl>
        {Object.entries(facts).filter(([, value]) => value !== undefined).map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value === null ? 'none' : String(value)}</dd>
          </div>
        ))}
        <div>
          <dt>userAgent</dt>
          <dd>{navigator.userAgent}</dd>
        </div>
      </dl>
    </details>
  );
}
