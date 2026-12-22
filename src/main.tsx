// The site's entry, and the home page: it builds the one AiConnect client as it loads. On Android that matters: the
// first time this site reaches the TensorPass app from a browser, the app returns through the site's home page with a
// one time code in the fragment (`#tensorpass-bind=`), and the client built here takes it (README, "Supported AI
// accounts and providers").
//
// No site key: the key is public, but creating one needs the owner's TensorPass sign in and lists the site in the
// TensorPass app's suggestions. Without it the SDK logs a console warning, and a visitor with no wallet gets no free
// answers and no Sign in with TensorPass; the wallet, the TensorPass app on Android and Sign in with OpenRouter work.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';
import './styles.css';
import { App } from './App.tsx';
import { logConnection } from './connectionLog.ts';

// A web sign in (OpenRouter, for a visitor without the wallet) returns to callback.html, which loads nothing else.
const client = new AiConnect({ signInCallback: '/callback.html' });
logConnection(client);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AiConnectProvider client={client} locale="en">
      <App />
    </AiConnectProvider>
  </StrictMode>,
);
