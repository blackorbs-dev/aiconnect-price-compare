// How the page writes prices, stock and categories.

import type { Category, Offer } from './catalog.ts';

const MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function money(amount: number): string {
  return MONEY.format(amount);
}

export function stockLabel(offer: Offer): string {
  switch (offer.stock) {
    case 'in_stock':
      return 'In stock';
    case 'low_stock':
      return offer.left === undefined ? 'Low stock' : `Only ${offer.left} left`;
    case 'out_of_stock':
      return 'Out of stock';
  }
}

export const CATEGORY_NAMES: Record<Category, string> = {
  phones: 'Phones',
  laptops: 'Laptops',
  headphones: 'Headphones',
  tablets: 'Tablets',
  watches: 'Watches',
};

export function deliveryLabel(days: number): string {
  return days === 1 ? '1 day' : `${days} days`;
}
