// The catalog's answers on the questions the page suggests, and on the arguments a model gets wrong.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareProducts, findProduct, getPrices, offerTotal, PRODUCTS, searchProducts, STORES } from './catalog.ts';

test('the sample catalog has about 12 products with 3 or 4 known stores each', () => {
  assert.equal(PRODUCTS.length, 12);
  const stores = new Set(STORES.map((store) => store.id));
  for (const product of PRODUCTS) {
    assert.ok(product.offers.length >= 3 && product.offers.length <= 4, product.id);
    assert.ok(product.offers.every((offer) => stores.has(offer.store)), product.id);
  }
});

test('totals add shipping in whole cents', () => {
  assert.equal(offerTotal({ store: 'x', price: 679, shipping: 12.5, stock: 'in_stock', deliveryDays: 1 }), 691.5);
  assert.equal(offerTotal({ store: 'x', price: 0.1, shipping: 0.2, stock: 'in_stock', deliveryDays: 1 }), 0.3);
});

test('"pixel 9" finds the Pixel 9 alone, and its cheapest offer skips the store out of stock', () => {
  const search = searchProducts({ query: 'pixel 9' });
  assert.ok(!('error' in search));
  assert.deepEqual(search.products.map((product) => product.id), ['pixel-9']);
  // Volt & Co lists it at 673.99 but has none; Cartwheel's 689.99 with free shipping is the cheapest in stock.
  assert.deepEqual(search.products[0]?.cheapest, { store: 'Cartwheel', total: 689.99, stock: 'low_stock', left: 2 });
});

test('"phone" finds the phones and not the headphones', () => {
  const search = searchProducts({ query: 'phone' });
  assert.ok(!('error' in search));
  assert.ok(search.products.every((product) => product.category === 'phones'));
  assert.equal(search.count, 3);
});

test('the two cheapest laptops under $900 come first, cheapest first', () => {
  const search = searchProducts({ category: 'laptops', maxPrice: '900' });
  assert.ok(!('error' in search));
  assert.deepEqual(search.products.map((product) => product.id), ['swift-go-14', 'ideapad-slim-5', 'zenbook-14-oled']);
});

test('a search with no match says so and what to try', () => {
  const search = searchProducts({ query: 'toaster' });
  assert.ok(!('error' in search));
  assert.equal(search.count, 0);
  assert.match(search.hint ?? '', /No product name or brand matches "toaster"/);
});

// A model that fills in every field sends maxPrice 0 when the visitor named no budget.
test('maxPrice 0 reads as any price', () => {
  const search = searchProducts({ query: 'Pixel 9', category: 'phones', maxPrice: 0 });
  assert.ok(!('error' in search));
  assert.deepEqual(search.products.map((product) => product.id), ['pixel-9']);
});

test('an empty result names the filter that left nothing', () => {
  const byPrice = searchProducts({ query: 'pixel 9', maxPrice: 500 });
  assert.ok(!('error' in byPrice));
  assert.equal(byPrice.count, 0);
  assert.match(byPrice.hint ?? '', /Leave maxPrice out/);
  const byCategory = searchProducts({ query: 'pixel 9', category: 'laptops' });
  assert.ok(!('error' in byCategory));
  assert.match(byCategory.hint ?? '', /none of them in laptops\. Leave category out/);
});

test('a wrong argument is an error the model reads', () => {
  assert.ok('error' in searchProducts({ category: 'cameras' }));
  assert.ok('error' in searchProducts({ maxPrice: 'cheap' }));
  assert.ok('error' in getPrices({}));
  assert.ok('error' in compareProducts({ productIds: ['pixel-9'] }));
  assert.ok('error' in compareProducts({ productIds: ['pixel-9', 'pixel-9'] }));
});

test('a product is found by id, or by a name only one product matches', () => {
  assert.ok('product' in findProduct('pixel-9'));
  assert.ok('product' in findProduct('Galaxy S25'));
  const several = findProduct('galaxy');
  assert.ok('error' in several);
  assert.match(several.error, /several products/);
});

test('get_prices lists every offer by total, with free shipping marked', () => {
  const prices = getPrices({ productId: 'sony-wh-1000xm5' });
  assert.ok(!('error' in prices));
  assert.deepEqual(prices.offers.map((offer) => offer.total), [295, 306.5, 309, 329]);
  assert.deepEqual(prices.offers.filter((offer) => offer.freeShipping).map((offer) => offer.store),
    ['Cartwheel', 'Northgate Electronics']);
});

test('the cheapest offer says when it is low on stock', () => {
  const comparison = compareProducts({ productIds: ['swift-go-14', 'ideapad-slim-5'] });
  assert.ok(!('error' in comparison));
  // Volt & Co has 4 IdeaPads left at 739.99, its cheapest total in stock.
  assert.deepEqual(comparison.products[1]?.cheapest, { store: 'Volt & Co', total: 739.99, stock: 'low_stock', left: 4 });
  assert.deepEqual(comparison.products[0]?.cheapest, { store: 'Pixelhaus', total: 699, stock: 'in_stock' });
});

test('compare_products names the cheapest and the gap to the next', () => {
  const comparison = compareProducts({ productIds: ['swift-go-14', 'ideapad-slim-5'] });
  assert.ok(!('error' in comparison));
  // Swift Go 14 at 699 (Pixelhaus, free shipping) against IdeaPad Slim 5 at 739.99 (Volt & Co, low stock).
  assert.deepEqual(comparison.cheapest, { id: 'swift-go-14', savesOverNext: 40.99 });
});
