// One product with every store's offer, cheapest total first. The offers are a list rather than a table so a
// phone's narrow screen reads each store on its own lines.

import { cheapestAvailable, offersByTotal, offerTotal, storeName } from '../catalog.ts';
import type { Product } from '../catalog.ts';
import { CATEGORY_NAMES, deliveryLabel, money, stockLabel } from '../format.ts';

interface ProductCardProps {
  product: Product;
  onAsk: (product: Product) => void;
}

export function ProductCard({ product, onAsk }: ProductCardProps) {
  const best = cheapestAvailable(product);
  const titleId = `product-${product.id}`;
  return (
    <article className="product" aria-labelledby={titleId}>
      <header className="product-head">
        <span className="product-category">{CATEGORY_NAMES[product.category]}</span>
        <h3 id={titleId}>{product.name}</h3>
        <p className="product-best">
          {best ? (
            <>From <strong>{money(offerTotal(best))}</strong> at {storeName(best.store)}, shipping included</>
          ) : 'Out of stock everywhere'}
        </p>
      </header>
      <ul className="offers">
        {offersByTotal(product).map((offer) => (
          <li key={offer.store} className="offer" data-best={offer === best || undefined}
            data-stock={offer.stock}>
            <span className="offer-store">{storeName(offer.store)}</span>
            <span className="offer-total">{money(offerTotal(offer))}</span>
            <span className="offer-detail">
              {money(offer.price)} + {offer.shipping === 0 ? 'free shipping' : `${money(offer.shipping)} shipping`}
            </span>
            <span className="offer-stock">{stockLabel(offer)} · {deliveryLabel(offer.deliveryDays)}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="ask-button" onClick={() => onAsk(product)}
        aria-label={`Ask the assistant about the ${product.name}`}>
        Ask the assistant about this
      </button>
    </article>
  );
}
