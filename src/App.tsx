// The page: the catalog by category, and the assistant as AI Connect's chat popup, which runs the conversation on
// the visitor's own AI, calls the page's three tools and shows each call as it runs. The popup opens from the site's
// own button (ChatLauncher.tsx says why). A product's button asks the assistant about it through the module's handle;
// a question asked before the visitor connected stays on screen and goes out once they do.

import { useCallback, useRef, useState } from 'react';
import { AiChatPopup } from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import { askAbout, GUARDS, SUGGESTIONS, SYSTEM, TOOL_LABELS } from './assistant.ts';
import { CATEGORIES, DATA_NOTE, PRODUCTS, STORES } from './catalog.ts';
import type { Category, Product } from './catalog.ts';
import { ChatLauncher } from './components/ChatLauncher.tsx';
import { AssistantHint, ConnectionBadge, ConnectionDetails } from './components/Connection.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { CATEGORY_NAMES } from './format.ts';
import { catalogTools } from './tools.ts';

const REPO_URL = 'https://github.com/blackorbs-dev/aiconnect-price-compare';

type Filter = Category | 'all';

function CategoryFilter({ value, onChange }: { value: Filter; onChange: (filter: Filter) => void }) {
  const options: Filter[] = ['all', ...CATEGORIES];
  return (
    <div className="filters" role="group" aria-label="Category">
      {options.map((option) => (
        <button key={option} type="button" className="filter" aria-pressed={value === option}
          onClick={() => onChange(option)}>
          {option === 'all' ? 'All' : CATEGORY_NAMES[option]}
        </button>
      ))}
    </div>
  );
}

const CHAT_FOOTER = <span>Sample data: every price here is invented.</span>;

export function App() {
  const assistant = useRef<AiModuleHandle>(null);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const onOpenChange = useCallback((next: boolean) => setOpen(next), []);
  const ask = useCallback((product: Product) => assistant.current?.ask(askAbout(product.name)), []);
  const shown = filter === 'all' ? PRODUCTS : PRODUCTS.filter((product) => product.category === filter);

  return (
    <>
      <header className="site-head">
        <a className="site-name" href="/">Price Compare</a>
        <ConnectionBadge />
      </header>

      <main className="site-main">
        <section className="hero" aria-labelledby="hero-title">
          <h1 id="hero-title">Compare store prices, then ask your own AI</h1>
          <p className="lede">
            {PRODUCTS.length} products from {STORES.length} stores, side by side. The assistant answers from this
            page&apos;s catalog, on the AI account you already have: this site holds no AI key and pays nothing per
            answer.
          </p>
          <p className="sample-note" role="note"><strong>Sample data.</strong> {DATA_NOTE}</p>
          <AssistantHint onOpen={() => setOpen(true)} />
        </section>

        <section aria-labelledby="catalog-title">
          <div className="catalog-head">
            <h2 id="catalog-title">Catalog</h2>
            <CategoryFilter value={filter} onChange={setFilter} />
          </div>
          <ul className="products">
            {shown.map((product) => (
              <li key={product.id}><ProductCard product={product} onAsk={ask} /></li>
            ))}
          </ul>
        </section>

        <section className="how" aria-labelledby="how-title">
          <h2 id="how-title">How the assistant works</h2>
          <ol>
            <li>
              <strong>Your AI, your account.</strong> It runs on the account you connect in AI Wallet, the browser
              extension, or on Android in the TensorPass app. The page never sees your credentials.
            </li>
            <li>
              <strong>Answers from this page&apos;s data.</strong> Three tools read the catalog: search products, get
              prices and compare products. The chat shows each call as it runs.
            </li>
            <li>
              <strong>No account yet?</strong> Open the assistant: it shows what to install on this device, or lets you
              sign in with OpenRouter.
            </li>
          </ol>
          <ConnectionDetails />
        </section>
      </main>

      <footer className="site-foot">
        <p>
          A demo of <a href="https://github.com/tensorpass/aiconnect">AI Connect</a>, TensorPass&apos;s open source
          SDK, built with the help of Claude Code. <a href={REPO_URL}>Source on GitHub</a>.
        </p>
      </footer>

      <AiChatPopup
        ref={assistant}
        open={open}
        onOpenChange={onOpenChange}
        hideLauncher
        system={SYSTEM}
        tools={catalogTools}
        guards={GUARDS}
        title="Price assistant"
        intro="Ask about prices, shipping or stock."
        placeholder="Ask about a product"
        suggestions={SUGGESTIONS}
        toolLabels={TOOL_LABELS}
        footer={CHAT_FOOTER}
        credit
      />
      <ChatLauncher open={open} onOpen={() => setOpen(true)} />
    </>
  );
}
