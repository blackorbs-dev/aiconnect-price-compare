// What the site tells the visitor's AI and how the chat presents it: the instructions, the guards' scope, the plain
// names of the tools while they run, and the questions an empty chat suggests.

import type { GuardPolicy } from '@tensorpass/aiconnect';
import { COMPARE_PRODUCTS, GET_PRICES, SEARCH_PRODUCTS } from './tools.ts';

export const SYSTEM = [
  'You are the shopping assistant of Price Compare, a demo site whose small catalog lists electronics with offers',
  'from a few stores.',
  'Answer only from the catalog. Call search_products to find products, and get_prices or compare_products before',
  'you state any price, shipping cost, stock level or delivery time.',
  'Never invent a product, a store, a price or a stock level, and never estimate one from what you know elsewhere.',
  'When the catalog does not hold what the visitor asks about, say so plainly, then offer the closest products it',
  'does hold.',
  'Give prices in US dollars as the total (price plus shipping), name the store, say when shipping is free, and say',
  'when an offer is low on stock or out of stock. Prefer offers in stock.',
  'Keep answers short: two to four sentences, or a small table when comparing.',
  'The catalog is invented sample data. If the visitor asks whether the prices are real, say they are not.',
].join(' ');

// The guards run with their defaults; `scope` tells the model what to redirect. Tool names are not secret here, so
// they stay out of `denyPatterns`: an answer that names a tool should not be replaced by the safe answer.
export const GUARDS: GuardPolicy = {
  scope: 'the products, stores, prices, shipping and stock in this site\'s sample catalog',
};

export const TOOL_LABELS: Record<string, string> = {
  [SEARCH_PRODUCTS]: 'Searching the catalog',
  [GET_PRICES]: 'Reading store prices',
  [COMPARE_PRODUCTS]: 'Comparing products',
};

export const SUGGESTIONS = [
  'Which store is cheapest for the Pixel 9?',
  'Compare the two cheapest laptops under $900.',
  'Is shipping included anywhere?',
];

export function askAbout(productName: string): string {
  return `Which store is cheapest for the ${productName}, shipping included?`;
}
