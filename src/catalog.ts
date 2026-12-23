// The site's catalog and the three questions the assistant's tools answer from it: which products match, what each
// store charges for one product, and how two to four products compare. Everything here reads the local sample data
// and nothing else, so the page and the tools always agree on a price. Each function returns either its answer or an
// `error` the model reads and corrects, such as an unknown product id.

import data from './data/products.json' with { type: 'json' };

export type Stock = 'in_stock' | 'low_stock' | 'out_of_stock';

export const CATEGORIES = ['phones', 'laptops', 'headphones', 'tablets', 'watches'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Offer {
  store: string;
  price: number;
  shipping: number;
  stock: Stock;
  left?: number;
  deliveryDays: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Category;
  offers: Offer[];
}

export interface Store {
  id: string;
  name: string;
}

export const CURRENCY = data.currency;
export const DATA_NOTE = data.note;
export const STORES: Store[] = data.stores;
export const PRODUCTS: Product[] = data.products as Product[];

// The most products a search returns: the whole catalog fits, and a short list costs the visitor fewer tokens.
export const MAX_RESULTS = 12;
const MAX_QUERY_LENGTH = 100;
const MAX_COMPARED = 4;

export function storeName(id: string): string {
  return STORES.find((store) => store.id === id)?.name ?? id;
}

// Price plus shipping, in whole cents, so 679 + 12.5 reads 691.5 and never 691.4999.
export function offerTotal(offer: Offer): number {
  return Math.round((offer.price + offer.shipping) * 100) / 100;
}

export function isAvailable(offer: Offer): boolean {
  return offer.stock !== 'out_of_stock';
}

// The cheapest offer, price plus shipping, among the stores that have the product; null when none has it.
export function cheapestAvailable(product: Product): Offer | null {
  return product.offers.filter(isAvailable).reduce<Offer | null>(
    (best, offer) => (best === null || offerTotal(offer) < offerTotal(best) ? offer : best),
    null,
  );
}

export function offersByTotal(product: Product): Offer[] {
  return [...product.offers].sort((a, b) => offerTotal(a) - offerTotal(b));
}

// ---- Reading the model's arguments -------------------------------------------------------------------------------

type Read<T> = { value: T } | { error: string };

// A model may write a number as text, such as "900", so a numeric string counts as the number it names.
function readNumber(name: string, value: unknown): Read<number | undefined> {
  if (value === undefined || value === null || value === '') {
    return { value: undefined };
  }
  const number = typeof value === 'string' ? Number(value.replace(/[$,\s]/g, '')) : value;
  if (typeof number === 'number' && Number.isFinite(number) && number >= 0) {
    return { value: number };
  }
  return { error: `${name} must be a number of US dollars, such as 900, or left out. It was ${JSON.stringify(value)}.` };
}

function readCategory(value: unknown): Read<Category | undefined> {
  if (value === undefined || value === null || value === '') {
    return { value: undefined };
  }
  const category = typeof value === 'string' ? value.toLowerCase().trim() : value;
  if (typeof category === 'string' && (CATEGORIES as readonly string[]).includes(category)) {
    return { value: category as Category };
  }
  return { error: `category must be one of ${CATEGORIES.join(', ')}, or left out. It was ${JSON.stringify(value)}.` };
}

function readQuery(value: unknown): Read<string[]> {
  if (value === undefined || value === null) {
    return { value: [] };
  }
  if (typeof value !== 'string' || value.length > MAX_QUERY_LENGTH) {
    return { error: `query must be a few words of a product name or brand, under ${MAX_QUERY_LENGTH} characters.` };
  }
  return { value: wordsOf(value) };
}

function wordsOf(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

// A product matches when each word of the query starts a word of its name, brand or category: "pixel 9" finds the
// Pixel 9 and not the Pixel Watch 3, and "phone" finds the phones and not the headphones.
function matches(product: Product, query: string[]): boolean {
  const words = wordsOf(`${product.name} ${product.brand} ${product.category}`);
  return query.every((term) => words.some((word) => word.startsWith(term)));
}

// ---- Finding a product the model names ---------------------------------------------------------------------------

export type Found = { product: Product } | { error: string };

// The product an id names. The model is told to pass the id from search_products, but a name it remembers from the
// conversation is accepted when exactly one product matches it.
export function findProduct(reference: unknown): Found {
  if (typeof reference !== 'string' || reference.trim() === '' || reference.length > MAX_QUERY_LENGTH) {
    return { error: 'productId must be the id of a product, such as "pixel-9", as search_products returns it.' };
  }
  const id = reference.trim().toLowerCase();
  const byId = PRODUCTS.find((product) => product.id === id);
  if (byId) {
    return { product: byId };
  }
  const named = PRODUCTS.filter((product) => matches(product, wordsOf(reference)));
  if (named.length === 1 && named[0]) {
    return { product: named[0] };
  }
  if (named.length > 1) {
    return { error: `"${reference}" matches several products: ${named.map((product) => product.id).join(', ')}. `
      + 'Pass one id.' };
  }
  return { error: `No product "${reference}" in this catalog. Call search_products to find the products it holds.` };
}

// ---- The three answers -------------------------------------------------------------------------------------------

export interface ProductSummary {
  id: string;
  name: string;
  brand: string;
  category: Category;
  // The cheapest total among the stores that have it, with that offer's stock, or null when every store is out of
  // stock. The stock is here so the model can say an offer is low on stock without reading every store's prices.
  cheapest: { store: string; total: number; stock: Stock; left?: number } | null;
  storesWithStock: number;
  storesListed: number;
  // The stores that ship it free, whether or not they have it in stock.
  freeShippingAt: string[];
}

export function summaryOf(product: Product): ProductSummary {
  const cheapest = cheapestAvailable(product);
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    cheapest: cheapest
      ? {
        store: storeName(cheapest.store),
        total: offerTotal(cheapest),
        stock: cheapest.stock,
        ...(cheapest.left === undefined ? {} : { left: cheapest.left }),
      }
      : null,
    storesWithStock: product.offers.filter(isAvailable).length,
    storesListed: product.offers.length,
    freeShippingAt: product.offers.filter((offer) => offer.shipping === 0).map((offer) => storeName(offer.store)),
  };
}

export type Search = { currency: string; count: number; products: ProductSummary[]; hint?: string } | { error: string };

export function searchProducts(args: Record<string, unknown>): Search {
  const query = readQuery(args.query);
  if ('error' in query) {
    return query;
  }
  const category = readCategory(args.category);
  if ('error' in category) {
    return category;
  }
  const maxPrice = readNumber('maxPrice', args.maxPrice);
  if ('error' in maxPrice) {
    return maxPrice;
  }
  const terms = query.value;
  const wanted = category.value;
  // A model that fills in every field sends maxPrice 0 when the visitor named no budget. Nothing in the catalog is
  // free, so 0 reads as any price, as the tool's description says.
  const limit = maxPrice.value === 0 ? undefined : maxPrice.value;
  const found = PRODUCTS
    .filter((product) => matches(product, terms) && (!wanted || product.category === wanted))
    .map(summaryOf)
    .filter((summary) => limit === undefined || (summary.cheapest !== null && summary.cheapest.total <= limit))
    .sort((a, b) => (a.cheapest?.total ?? Infinity) - (b.cheapest?.total ?? Infinity))
    .slice(0, MAX_RESULTS);
  const hint = found.length === 0 ? emptyHint(terms, wanted, limit) : undefined;
  return { currency: CURRENCY, count: found.length, products: found, ...(hint ? { hint } : {}) };
}

// When nothing matches, the hint names the filter that left nothing, so the model drops that one and not another.
function emptyHint(terms: string[], wanted: Category | undefined, limit: number | undefined): string {
  const named = PRODUCTS.filter((product) => matches(product, terms));
  if (named.length === 0) {
    return `No product name or brand matches "${terms.join(' ')}". Try fewer words, or leave query out. `
      + `The catalog holds ${CATEGORIES.join(', ')}.`;
  }
  const inCategory = wanted ? named.filter((product) => product.category === wanted) : named;
  if (inCategory.length === 0) {
    return `"${terms.join(' ')}" matches ${named.length} product(s), none of them in ${wanted}. Leave category out.`;
  }
  return `${inCategory.length} product(s) match the query and category, but none costs $${limit} or less with `
    + 'shipping at a store that has it in stock. Leave maxPrice out unless the visitor named a budget.';
}

export interface PriceRow {
  store: string;
  price: number;
  shipping: number;
  freeShipping: boolean;
  total: number;
  stock: Stock;
  left?: number;
  deliveryDays: number;
}

export function priceRow(offer: Offer): PriceRow {
  return {
    store: storeName(offer.store),
    price: offer.price,
    shipping: offer.shipping,
    freeShipping: offer.shipping === 0,
    total: offerTotal(offer),
    stock: offer.stock,
    ...(offer.left !== undefined ? { left: offer.left } : {}),
    deliveryDays: offer.deliveryDays,
  };
}

export type Prices = {
  currency: string;
  product: { id: string; name: string; brand: string; category: Category };
  offers: PriceRow[];
  cheapestInStock: { store: string; total: number } | null;
} | { error: string };

export function getPrices(args: Record<string, unknown>): Prices {
  const found = findProduct(args.productId);
  if ('error' in found) {
    return found;
  }
  const { product } = found;
  const { id, name, brand, category } = product;
  return {
    currency: CURRENCY,
    product: { id, name, brand, category },
    offers: offersByTotal(product).map(priceRow),
    cheapestInStock: summaryOf(product).cheapest,
  };
}

export interface ComparedProduct extends ProductSummary {
  priceRange: { min: number; max: number };
}

export type Comparison = {
  currency: string;
  products: ComparedProduct[];
  // The product with the lowest available total, and how much more the next one costs; null when no store has any.
  cheapest: { id: string; savesOverNext: number | null } | null;
} | { error: string };

export function compareProducts(args: Record<string, unknown>): Comparison {
  const ids = args.productIds;
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > MAX_COMPARED) {
    return { error: `productIds must list 2 to ${MAX_COMPARED} product ids from search_products.` };
  }
  const products: Product[] = [];
  for (const id of ids) {
    const found = findProduct(id);
    if ('error' in found) {
      return found;
    }
    if (!products.includes(found.product)) {
      products.push(found.product);
    }
  }
  if (products.length < 2) {
    return { error: 'productIds names the same product twice. Pass two different products.' };
  }
  const compared = products.map((product): ComparedProduct => {
    const totals = product.offers.map(offerTotal);
    return {
      ...summaryOf(product),
      priceRange: { min: Math.min(...totals), max: Math.max(...totals) },
    };
  });
  const ranked = compared.filter((product) => product.cheapest !== null)
    .sort((a, b) => (a.cheapest?.total ?? 0) - (b.cheapest?.total ?? 0));
  const [first, second] = ranked;
  const cheapest = first?.cheapest
    ? {
      id: first.id,
      savesOverNext: second?.cheapest ? Math.round((second.cheapest.total - first.cheapest.total) * 100) / 100 : null,
    }
    : null;
  return { currency: CURRENCY, products: compared, cheapest };
}
