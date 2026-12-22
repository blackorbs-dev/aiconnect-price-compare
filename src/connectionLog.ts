// One console line per change of the connection, for testing on a phone through chrome://inspect: when the page
// connected, through which wallet host, and what the browser said about reaching apps on the device. It logs the
// state's status and names only, never a session or a conversation.

import { androidBrowserOf } from '@tensorpass/aiconnect';
import type { AiConnect, ConnectionState } from '@tensorpass/aiconnect';

const PREFIX = '[price-compare]';

export function describeState(state: ConnectionState): Record<string, unknown> {
  switch (state.status) {
    case 'connected':
      return { status: state.status, provider: state.providerName, model: state.model, account: state.account };
    case 'error':
      return { status: state.status, code: state.code, reason: state.reason, message: state.message };
    case 'noWallet':
      return { status: state.status, signInFailure: state.signInFailure?.reason };
    case 'signingIn':
      return { status: state.status, account: state.account };
    default:
      return { status: state.status };
  }
}

export function connectionFacts(client: AiConnect): Record<string, unknown> {
  return {
    walletHost: client.walletHost,
    route: client.walletRoute.kind,
    // chromium, firefox, webview or other on Android, null elsewhere: how the SDK sorts this browser.
    androidBrowser: androidBrowserOf(navigator.userAgent, navigator.platform),
    localAccess: client.localAccess,
  };
}

export function logConnection(client: AiConnect): void {
  const log = (event: string) => {
    // One line of text, so a line copied from a remote console keeps every field.
    const facts = JSON.stringify({ ...describeState(client.state), ...connectionFacts(client) });
    console.info(`${PREFIX} ${new Date().toISOString()} ${event} ${facts}`);
  };
  log('load');
  client.subscribe(() => log('state'));
  client.onLocalAccessChange(() => log('localAccess'));
  document.addEventListener('visibilitychange', () => log(`visibility:${document.visibilityState}`));
  // Chrome freezes a tab hidden for a minute, which closes the socket to the TensorPass app, and resumes it later.
  document.addEventListener('freeze', () => log('freeze'));
  document.addEventListener('resume', () => log('resume'));
}
