// The return page of a web sign in, the client's `signInCallback`: it hands the provider's answer to the page that
// opened the sign in and closes, with nothing else of the site (README, "Visitors without AI Wallet: web accounts").

import { finishSignIn } from '@tensorpass/aiconnect/callback';

finishSignIn();
